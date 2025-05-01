import os
import pickle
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
                "data/model_artifacts/cancer_prediction_model.pkl"
            )
            
        # Load your trained model
        try:
            with open(model_path, 'rb') as f:
                model = pickle.load(f)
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
            
            # Save preprocessed data if path provided
            if output_path:
                timestamp = pd.Timestamp.now().strftime("%Y%m%d_%H%M%S")
                output_file = os.path.join(output_path, f"preprocessed_data_{timestamp}.csv")
                preprocessed_data.to_csv(output_file)
                print(f"Preprocessed data saved to: {output_file}")
            
            return preprocessed_data
            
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