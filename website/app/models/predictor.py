import os
import pickle
import joblib
import numpy as np
import pandas as pd
import scanpy as sc
from typing import Tuple, Dict, Any, List

class CancerPredictionModel:
    def __init__(self, model_path: str = None):
        """Initialize the cancer prediction model."""
        self.model = self._load_model(model_path)
        self.feature_names = self._get_feature_names()
        print(f"Model loaded with {len(self.feature_names)} features")
        
    def _load_model(self, model_path: str):
        """Load the trained model from disk."""
        if not model_path:
            # Path to your saved model file
            model_path = os.environ.get(
                "MODEL_PATH", 
                "data/model_artifacts/best_lightgbm_model.joblib"
            )
            
        print(f"Loading model from {model_path}...")
        # Load your trained model
        try:
            model = joblib.load(model_path)

            print(f"Model loaded Successfully from {model_path}")
            return model
        except Exception as e:
            print(f"Error loading model: {e}")
            # Return a simple dummy model for testing
            from sklearn.ensemble import RandomForestClassifier
            return RandomForestClassifier()
    
    def _get_feature_names(self) -> List[str]:
        """Extract feature names from the loaded model."""
        try:
            # For XGBoost models
            if hasattr(self.model, 'feature_names'):
                return self.model.feature_names
            
            # For scikit-learn models
            elif hasattr(self.model, 'feature_names_in_'):
                return self.model.feature_names_in_.tolist()
            
            # For pipeline models
            elif hasattr(self.model, 'steps') and hasattr(self.model.steps[-1][1], 'feature_names_in_'):
                return self.model.steps[-1][1].feature_names_in_.tolist()
            
            # If we can't determine feature names, return empty list
            print("Warning: Could not determine feature names from model")
            return []
        except Exception as e:
            print(f"Error getting feature names: {e}")
            return []
    
    def preprocess_input(self, input_data: pd.DataFrame, output_path: str = None) -> pd.DataFrame:
        """
        Ensure input data has exactly the expected features in the correct order.
        
        Args:
            input_data: Raw input data
            output_path: Optional path to save preprocessed data
            
        Returns:
            Preprocessed data with exact features the model requires
        """
        if not self.feature_names:
            print("Warning: No feature names available, skipping preprocessing")
            return input_data
            
        try:
            # Check which genes are present in the input data
            available_genes = [gene for gene in self.feature_names if gene in input_data.columns]
            missing_genes = [gene for gene in self.feature_names if gene not in input_data.columns]
            extra_genes = [gene for gene in input_data.columns if gene not in self.feature_names]
            
            if len(available_genes) == 0:
                raise ValueError("None of the required genes are present in the input data")
            
            if len(missing_genes) > 0:
                print(f"Warning: {len(missing_genes)} of {len(self.feature_names)} required genes are missing")
                if len(missing_genes) <= 10:
                    print(f"Missing genes: {missing_genes}")
                else:
                    print(f"First 10 missing genes: {missing_genes[:10]}...")
            
            if len(extra_genes) > 0:
                print(f"Note: {len(extra_genes)} extra genes in input data will be ignored")
            
            # Create a new DataFrame with all required genes
            result_df = pd.DataFrame(index=input_data.index)
            
            # Add available genes
            for gene in available_genes:
                result_df[gene] = input_data[gene].values
            
            # Add missing genes as zeros
            for gene in missing_genes:
                result_df[gene] = 0
            
            # Ensure columns are in the EXACT order expected by the model
            result_df = result_df.reindex(columns=self.feature_names)
            
            # Create AnnData object for preprocessing
            adata = sc.AnnData(result_df)
            
            # Apply preprocessing steps
            sc.pp.filter_cells(adata, min_genes=1)
            sc.pp.normalize_total(adata)
            sc.pp.log1p(adata)
            
            # Create preprocessed DataFrame with exact column order
            preprocessed_data = pd.DataFrame(
                adata.X, 
                index=adata.obs.index,
                columns=self.feature_names
            )

            # Load scaler
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            scaler_path = os.path.join(base_dir, "data", "model_artifacts", "scaler.joblib")

            import joblib
            print(f"Loading scaler from {scaler_path}...")
            scaler = joblib.load(scaler_path)
            print("Scaler loaded successfully!")

            # IMPORTANT: Get the feature names that the scaler was trained with
            # We need to make sure our preprocessed_data has exactly these features in the same order
            if hasattr(scaler, 'feature_names_in_'):
                scaler_features = scaler.feature_names_in_
                print(f"Scaler was trained with {len(scaler_features)} features")
                
                # Check for any mismatches between our features and what the scaler expects
                missing_from_scaler = [f for f in self.feature_names if f not in scaler_features]
                missing_from_data = [f for f in scaler_features if f not in self.feature_names]
                
                if missing_from_scaler or missing_from_data:
                    print(f"Feature mismatch detected!")
                    if missing_from_scaler:
                        print(f"{len(missing_from_scaler)} features in our data not in scaler")
                    if missing_from_data:
                        print(f"{len(missing_from_data)} features in scaler not in our data")
                    
                    # Create a new DataFrame with exactly the columns the scaler expects
                    scaler_ready_df = pd.DataFrame(index=preprocessed_data.index)
                    
                    # Add available columns from preprocessed_data
                    for col in scaler_features:
                        if col in preprocessed_data.columns:
                            scaler_ready_df[col] = preprocessed_data[col]
                        else:
                            # Add zeros for missing columns
                            scaler_ready_df[col] = 0
                    
                    # Ensure exact column order
                    scaler_ready_df = scaler_ready_df.reindex(columns=scaler_features)
                    
                    # Replace our preprocessed_data with the scaler-compatible version
                    preprocessed_data = scaler_ready_df
            
            # Now apply the scaler
            scaled_array = scaler.transform(preprocessed_data)
            preprocessed_data = pd.DataFrame(
                scaled_array,
                index=preprocessed_data.index,
                columns=preprocessed_data.columns
            )
            
            # Ensure the output has exactly the features the model expects
            # Need to handle case where scaler features != model features
            model_ready_df = pd.DataFrame(index=preprocessed_data.index)
            for feature in self.feature_names:
                if feature in preprocessed_data.columns:
                    model_ready_df[feature] = preprocessed_data[feature]
                else:
                    # This should be rare after our checks
                    model_ready_df[feature] = 0
            
            # Final reindexing to ensure exact order
            model_ready_df = model_ready_df.reindex(columns=self.feature_names)
            
            print("Preprocessing and scaling completed successfully!")
            
            # Save preprocessed data if path provided
            if output_path:
                timestamp = pd.Timestamp.now().strftime("%Y%m%d_%H%M%S")
                output_file = os.path.join(output_path, f"preprocessed_data_{timestamp}.csv")
                model_ready_df.to_csv(output_file)
                print(f"Preprocessed data saved to: {output_file}")
            
            return model_ready_df
            
        except Exception as e:
            print(f"Error during preprocessing: {str(e)}")
            raise
    
    def predict(self, input_data: pd.DataFrame, threshold: float = 0.3) -> Dict[str, Any]:
        """
        Predict cancer likelihood from gene expression data for multiple spots.
        
        Args:
            input_data: DataFrame containing gene expression data for multiple spots
            threshold: Confidence threshold (0.0-1.0) to classify a spot as positive
            
        Returns:
            Dictionary with prediction results and metadata for all spots
        """
        try:
            # Check if input data needs preprocessing to match model features
            if self.feature_names:
                # Check if columns match exactly both in content and order
                if list(input_data.columns) != self.feature_names:
                    print("Input features don't match model expectations. Preprocessing...")
                    input_data = self.preprocess_input(input_data)
            
            # Make prediction for all spots
            prediction_classes = self.model.predict(input_data)
            prediction_probas = self.model.predict_proba(input_data)
            
            # Create result objects for each spot
            spot_results = []
            
            for idx, (pred_class, pred_proba) in enumerate(zip(prediction_classes, prediction_probas)):
                confidence = float(max(pred_proba) * 100)
                spot_id = input_data.index[idx] if not input_data.index.equals(pd.RangeIndex(len(input_data))) else f"spot_{idx}"
                
                # Apply threshold to prediction
                thresholded_class = int(pred_class) if max(pred_proba) >= threshold else 0
                
                spot_results.append({
                    "spot_id": spot_id,
                    "prediction": bool(thresholded_class),
                    "raw_prediction": bool(pred_class),  # original prediction without threshold
                    "confidence": confidence,
                    "prediction_class": int(thresholded_class),
                    "class_probabilities": pred_proba.tolist()
                })
            
            # Compute summary statistics
            positive_count = sum(1 for result in spot_results if result["prediction"])
            total_count = len(spot_results)
            positive_percentage = (positive_count / total_count * 100) if total_count > 0 else 0
            
            # High confidence spots (above threshold)
            high_confidence_spots = [r for r in spot_results if r["confidence"] >= threshold * 100]
            
            result = {
                "spot_predictions": spot_results,
                "summary": {
                    "positive_count": positive_count,
                    "total_spots": total_count,
                    "positive_percentage": positive_percentage,
                    "threshold_applied": threshold,
                    "high_confidence_count": len(high_confidence_spots)
                },
                "status": "success"
            }
            
            return result
        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"Prediction error: {str(e)}")
            print(error_trace)
            return {
                "status": "error",
                "error_message": str(e),
                "traceback": error_trace
            }