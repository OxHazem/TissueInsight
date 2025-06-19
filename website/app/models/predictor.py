import os
import pickle
import joblib
import numpy as np
import pandas as pd
import scanpy as sc
from typing import Tuple, Dict, Any, List
import matplotlib.pyplot as plt
from PIL import Image
import cv2
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import img_to_array
import tensorflow as tf
from matplotlib.cm import ScalarMappable
from matplotlib.colors import Normalize
from matplotlib.patches import Patch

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
                # Calculate more meaningful confidence metrics
                prob_positive = float(pred_proba[1])  # Probability of positive class
                prob_negative = float(pred_proba[0])  # Probability of negative class
                
                # Calculate prediction certainty (how far from 0.5 threshold)
                certainty = abs(prob_positive - 0.5) * 2  # 0 = uncertain, 1 = very certain
                
                spot_id = input_data.index[idx] if not input_data.index.equals(pd.RangeIndex(len(input_data))) else f"spot_{idx}"
                
                # Apply threshold to prediction
                thresholded_class = int(pred_class) if prob_positive >= threshold else 0
                
                spot_results.append({
                    "spot_id": spot_id,
                    "prediction": bool(thresholded_class),
                    "raw_prediction": bool(pred_class),  # original prediction without threshold
                    "probability_positive": prob_positive * 100,  # Clearer than "confidence"
                    "probability_negative": prob_negative * 100,
                    "prediction_certainty": certainty * 100,  # How certain the model is
                    "prediction_class": int(thresholded_class),
                    "class_probabilities": pred_proba.tolist()
                })
            
            # Compute summary statistics
            positive_count = sum(1 for result in spot_results if result["prediction"])
            total_count = len(spot_results)
            positive_percentage = (positive_count / total_count * 100) if total_count > 0 else 0
            
            # High certainty spots (certainty > 80%)
            high_certainty_spots = [r for r in spot_results if r["prediction_certainty"] >= 80]
            
            # Average probability for positive predictions
            positive_spots = [r for r in spot_results if r["prediction"]]
            avg_positive_probability = (
                sum(r["probability_positive"] for r in positive_spots) / len(positive_spots)
                if positive_spots else 0
            )
            
            result = {
                "spot_predictions": spot_results,
                "summary": {
                    "positive_count": positive_count,
                    "total_spots": total_count,
                    "positive_percentage": positive_percentage,
                    "threshold_applied": threshold,
                    "high_certainty_count": len(high_certainty_spots),
                    "avg_positive_probability": avg_positive_probability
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
        

class TissueImagePreprocessor:
    """
    Class for handling tissue image preprocessing
    """
    def __init__(self, radius=7, stride=10, tissue_threshold=0.15, 
                 border_margin=20, black_threshold=50, black_ratio_max=0.4, gray_threshold=20):
        """
        Initialize the tissue preprocessor with improved default parameters
        
        Parameters:
        radius: Radius of spots (default: 7 for 14x14 crops)
        stride: Distance between spot centers (smaller = more overlap)
        tissue_threshold: Minimum percentage of non-background pixels to consider as tissue (increased to 0.15)
        border_margin: Number of pixels to exclude from image borders
        black_threshold: Pixel value threshold to identify black pixels
        black_ratio_max: Maximum allowed ratio of black pixels (increased to 0.4)
        gray_threshold: Threshold for gray color exclusion (difference from average gray color)
        """
        self.radius = radius
        self.stride = stride
        self.tissue_threshold = tissue_threshold
        self.border_margin = border_margin
        self.black_threshold = black_threshold
        self.black_ratio_max = black_ratio_max
        self.gray_threshold = gray_threshold
        self.circle_hsv_range = ((0, 0, 150), (180, 50, 255))  # HSV range for gray/white exclusion
    
    def contains_tissue(self, crop_array):
        """
        Improved tissue detection that adapts to different image backgrounds
        
        Parameters:
        crop_array: Numpy array of the cropped image
        
        Returns:
        boolean: True if the crop contains sufficient tissue
        """
        if len(crop_array.shape) == 3:
            gray = cv2.cvtColor(crop_array, cv2.COLOR_RGB2GRAY)
        else:
            gray = crop_array
        
        total_pixels = gray.size
        
        # 1. Calculate adaptive background threshold using percentiles
        # Instead of assuming white=230, find the actual background
        background_threshold = np.percentile(gray, 85)  # Top 15% brightest pixels as background
        background_threshold = max(background_threshold, 180)  # Ensure minimum threshold
        
        # 2. More lenient black pixel check
        black_pixels = np.sum(gray < self.black_threshold)
        black_ratio = black_pixels / total_pixels
        
        # Allow more black pixels (up to 50% instead of 30%)
        if black_ratio > 0.5:
            return False
        
        # 3. Calculate tissue pixels using adaptive threshold
        tissue_pixels = np.sum((gray < background_threshold) & (gray > self.black_threshold))
        tissue_ratio = tissue_pixels / total_pixels
        
        # 4. Add texture/variance check - tissue should have structure
        variance = np.var(gray)
        has_texture = variance > 100  # Tissue should have some texture variation
        
        # 5. Check mean intensity - avoid completely uniform regions
        mean_intensity = np.mean(gray)
        reasonable_intensity = 30 < mean_intensity < 220
        
        # 6. Edge detection for tissue boundaries
        edges = cv2.Canny(gray, 50, 150)
        edge_ratio = np.sum(edges > 0) / total_pixels
        has_structure = edge_ratio > 0.05  # At least 5% edge pixels
        
        # Combined decision with multiple criteria
        sufficient_tissue = tissue_ratio > max(self.tissue_threshold, 0.1)
        
        return (sufficient_tissue and has_texture and reasonable_intensity and has_structure)
    
    def exclude_circle_colors(self, crop_array):
        """
        Exclude colors similar to specific gray and white colors in the image
        
        Parameters:
        crop_array: Numpy array of the cropped image
        
        Returns:
        boolean: True if the crop contains the colors to be excluded
        """
        # Convert to HSV and create a mask for gray/white colors
        hsv_image = cv2.cvtColor(crop_array, cv2.COLOR_RGB2HSV)
        
        lower_hsv = np.array(self.circle_hsv_range[0])
        upper_hsv = np.array(self.circle_hsv_range[1])
        mask = cv2.inRange(hsv_image, lower_hsv, upper_hsv)
        
        # Calculate the ratio of these colors to the whole crop
        excluded_ratio = np.sum(mask > 0) / crop_array.size
        
        return excluded_ratio > 0.1  # Exclude if a significant portion contains excluded colors
    
    def preprocess_image(self, image_path, output_dir):
        """
        Preprocess a tissue image for prediction
        
        Parameters:
        image_path: Path to the whole tissue image
        output_dir: Directory to save results and temp files
        
        Returns:
        spots_df: DataFrame with information about all valid spots
        """
        os.makedirs(output_dir, exist_ok=True)
        crop_dir = os.path.join(output_dir, "crops")
        os.makedirs(crop_dir, exist_ok=True)
        
        try:
            image = Image.open(image_path)
            image = image.convert('RGB')
            image_array = np.array(image)
            image_name = os.path.splitext(os.path.basename(image_path))[0]
            print(f"Processing image: {image_name}")
            print(f"Image dimensions: {image.size}")
        except Exception as e:
            print(f"Error loading image: {e}")
            return None
        
        width, height = image.size
        spots_data = []
        spot_count = 0
        
        fig, ax = plt.subplots(figsize=(12, 12))
        ax.imshow(image)
        
        for y in range(self.radius + self.border_margin, 
                       height - self.radius - self.border_margin, 
                       self.stride):
            for x in range(self.radius + self.border_margin, 
                           width - self.radius - self.border_margin, 
                           self.stride):
                crop = image.crop((x - self.radius, y - self.radius, 
                                   x + self.radius, y + self.radius))
                crop_array = np.array(crop)
                
                if (self.contains_tissue(crop_array) and not self.exclude_circle_colors(crop_array)):
                    spot_name = f"{image_name}_x{x}_y{y}"
                    crop_path = os.path.join(crop_dir, f"{spot_name}.png")
                    crop.save(crop_path)
                    
                    rect = plt.Rectangle((x-self.radius, y-self.radius), 
                                         2*self.radius, 2*self.radius, 
                                         linewidth=1, edgecolor='lime', alpha=0.5, 
                                         facecolor='none')
                    ax.add_patch(rect)
                    
                    spots_data.append({
                        'spot_id': spot_name,
                        'spot_file': crop_path,
                        'xaxis': x,
                        'yaxis': y,
                        'r': self.radius
                    })
                    
                    spot_count += 1
        
        ax.set_axis_off()
        plt.title(f"Generated Spots: {spot_count}")
        vis_path = os.path.join(output_dir, f"{image_name}_spots.png")
        plt.savefig(vis_path, dpi=150, bbox_inches='tight')
        plt.close(fig)
        
        spots_df = pd.DataFrame(spots_data)
        spots_df_path = os.path.join(output_dir, f"{image_name}_spots.csv")
        spots_df.to_csv(spots_df_path, index=False)
        
        print(f"Generated {spot_count} tissue-containing spots")
        print(f"Spots information saved to: {spots_df_path}")
        print(f"Visualization saved to: {vis_path}")
        
        return spots_df

class TissuePredictionModel:
    """
    Class for handling predictions on tissue spots
    """
    def __init__(self, model_path = None):
        """
        Initialize the prediction model
        
        Parameters:
        model_path: Path to the trained model
        """
        self.model_path = model_path
        self.model = None
    
    def _load_model(self):
        """Load the model if not already loaded"""
        if self.model is None:
            if not self.model_path:
                # Path to your saved model file
                self. model_path = os.environ.get(
                    "MODEL_PATH", 
                    "data/model_artifacts/best_cnn_model.h5"
                )
            self.model = load_model(self.model_path)
            print(f"Loaded model from: {self.model_path}")
        return self.model
    
    def load_image_batch(self, image_paths):
        """
        Load and preprocess a batch of images
        
        Parameters:
        image_paths: List of paths to the spot images
        
        Returns:
        images: Numpy array of preprocessed images
        """
        images = []
        for path in image_paths:
            # Load image and resize to 64x64 to match training process
            img = Image.open(path).resize((64, 64))
            img_array = img_to_array(img)
            img_array = img_array / 255.0  # Same rescaling as in training
            images.append(img_array)
        return np.array(images)
    
    def predict_spots(self, spots_df, output_dir, original_image_path=None, batch_size=32):
        """
        Run prediction on preprocessed spots from an image
        
        Parameters:
        spots_df: DataFrame with spot information
        output_dir: Directory to save results
        original_image_path: Optional path to the original image
        batch_size: Batch size for prediction
        
        Returns:
        results_df: DataFrame with prediction results
        """
        # Create output directory if it doesn't exist
        os.makedirs(output_dir, exist_ok=True)
        
        # Load model
        model = self._load_model()
        
        # Prepare for prediction
        n_spots = len(spots_df)
        print(f"Running prediction on {n_spots} spots...")
        
        # Process in batches
        results = []
        for i in range(0, n_spots, batch_size):
            batch_df = spots_df.iloc[i:min(i+batch_size, n_spots)]
            
            # Load and preprocess images
            batch_images = self.load_image_batch(batch_df['spot_file'])
            
            # Make predictions
            batch_predictions = model.predict(batch_images)
            
            # Store results
            for j, pred in enumerate(batch_predictions):
                idx = i + j
                if idx < n_spots:
                    spot_data = spots_df.iloc[idx].to_dict()
                    spot_data['prediction'] = float(pred[0])
                    spot_data['predicted_class'] = 1 if pred[0] >= 0.5 else 0
                    results.append(spot_data)
            
            print(f"Processed {min(i+batch_size, n_spots)}/{n_spots} spots")
        
        # Create results dataframe
        results_df = pd.DataFrame(results)
        
        # Save results
        img_name = os.path.splitext(os.path.basename(spots_df['spot_file'].iloc[0]))[0].split('_x')[0]
        results_path = os.path.join(output_dir, f"{img_name}_predictions.csv")
        results_df.to_csv(results_path, index=False)
        
        # Create visualization
        visualizer = TissueResultVisualizer()
        visualizer.visualize_predictions(spots_df, results_df, output_dir, original_image_path)
        
        print(f"Prediction results saved to: {results_path}")
        
        return results_df


class TissueResultVisualizer:
    """
    Class for visualizing tissue analysis results
    """
    def visualize_predictions(self, spots_df, predictions_df, output_dir, original_image_path=None):
        """
        Create visualizations of the predictions
        
        Parameters:
        spots_df: DataFrame with spot information
        predictions_df: DataFrame with prediction results
        output_dir: Directory to save visualizations
        original_image_path: Optional direct path to the original image
        """
        # Extract image name from the first spot file
        img_name = os.path.splitext(os.path.basename(spots_df['spot_file'].iloc[0]))[0].split('_x')[0]
        
        # Get image path - either provided directly or try to find it
        image_path = original_image_path
        
        if image_path is None:
            try:
                # Try to find the image in parent directory of the spots
                parent_dir = os.path.dirname(os.path.dirname(spots_df['spot_file'].iloc[0]))
                for file in os.listdir(parent_dir):
                    if file.endswith(('.png', '.jpg', '.tif')) and img_name in file and "_spots" not in file:
                        image_path = os.path.join(parent_dir, file)
                        break
            except Exception as e:
                print(f"Error finding original image: {e}")
        
        if image_path is None:
            print("Original image not found. Creating visualizations with blank background.")
            # Create a blank image as background
            max_x = predictions_df['xaxis'].max() + predictions_df['r'].max() + 50
            max_y = predictions_df['yaxis'].max() + predictions_df['r'].max() + 50
            image = Image.new('RGB', (int(max_x), int(max_y)), color='white')
        else:
            # Load the original image
            try:
                image = Image.open(image_path).convert('RGB')
                print(f"Using image: {image_path}")
            except Exception as e:
                print(f"Error loading image: {e}")
                # Create a blank image as backup
                max_x = predictions_df['xaxis'].max() + predictions_df['r'].max() + 50
                max_y = predictions_df['yaxis'].max() + predictions_df['r'].max() + 50
                image = Image.new('RGB', (int(max_x), int(max_y)), color='white')
        
        # Create heatmap visualization
        fig, ax = plt.subplots(figsize=(12, 12))
        ax.imshow(image)
        
        # Plot predictions as colored rectangles
        for _, row in predictions_df.iterrows():
            x, y = row['xaxis'], row['yaxis']
            r = row['r']
            pred = row['prediction']
            
            # Color based on prediction (red = high probability, blue = low probability)
            color = plt.cm.jet(pred)
            
            rect = plt.Rectangle((x-r, y-r), 2*r, 2*r, 
                               linewidth=1, edgecolor=color, alpha=0.7, 
                               facecolor='none')
            ax.add_patch(rect)
            
            # Add text for high confidence predictions
            if pred > 0.8 or pred < 0.2:
                ax.text(x, y, f"{pred:.2f}", ha='center', va='center', 
                       fontsize=8, color='white', fontweight='bold')
        
        ax.set_axis_off()
        plt.title(f"Predictions Heatmap for {img_name}")
        
        # Add colorbar
        norm = Normalize(vmin=0, vmax=1)
        sm = ScalarMappable(cmap=plt.cm.jet, norm=norm)
        sm.set_array([])
        cbar = plt.colorbar(sm, ax=ax)
        cbar.set_label('Prediction Probability')
        
        # Save visualization
        vis_path = os.path.join(output_dir, f"{img_name}_prediction_heatmap.png")
        plt.savefig(vis_path, dpi=150, bbox_inches='tight')
        plt.close(fig)
        
        # Create class prediction map (binary outcome)
        fig, ax = plt.subplots(figsize=(12, 12))
        ax.imshow(image)
        
        for _, row in predictions_df.iterrows():
            x, y = row['xaxis'], row['yaxis']
            r = row['r']
            pred_class = row['predicted_class']
            
            # Red for class 1, blue for class 0
            color = 'red' if pred_class == 1 else 'blue'
            
            rect = plt.Rectangle((x-r, y-r), 2*r, 2*r, 
                               linewidth=1, edgecolor=color, alpha=0.7, 
                               facecolor='none')
            ax.add_patch(rect)
        
        ax.set_axis_off()
        plt.title(f"Class Predictions for {img_name}")
        
        # Add legend
        legend_elements = [
            Patch(facecolor='none', edgecolor='red', label='Class 1'),
            Patch(facecolor='none', edgecolor='blue', label='Class 0')
        ]
        ax.legend(handles=legend_elements)
        
        # Save visualization
        vis_path = os.path.join(output_dir, f"{img_name}_class_predictions.png")
        plt.savefig(vis_path, dpi=150, bbox_inches='tight')
        plt.close(fig)
        
        print(f"Visualizations saved to: {output_dir}")


class TissueAnalysisPipeline:
    """
    Main class for the complete tissue analysis pipeline
    """
    def __init__(self, model_path = None, radius=7, stride=10, border_margin=20, 
                 black_threshold=50, black_ratio_max=0.3, tissue_threshold=0.1):
        """
        Initialize the pipeline with all components
        
        Parameters:
        model_path: Path to the trained model
        radius: Radius for cropping spots
        stride: Distance between spot centers
        border_margin: Number of pixels to exclude from image borders
        black_threshold: Pixel value threshold to identify black pixels
        black_ratio_max: Maximum allowed ratio of black pixels
        tissue_threshold: Minimum percentage of non-white pixels to consider as tissue
        """
        self.preprocessor = TissueImagePreprocessor(
            radius=radius,
            stride=stride,
            tissue_threshold=tissue_threshold,
            border_margin=border_margin,
            black_threshold=black_threshold,
            black_ratio_max=black_ratio_max
        )
        self.predictor = TissuePredictionModel(model_path)
        self.visualizer = TissueResultVisualizer()
    
    def process_image(self, image_path, output_dir):
        """
        Process a tissue image through the full pipeline
        
        Parameters:
        image_path: Path to the tissue image
        output_dir: Directory to save results
        
        Returns:
        results_df: DataFrame with prediction results
        """
        # Step 1: Preprocess the image
        spots_df = self.preprocessor.preprocess_image(image_path, output_dir)
        
        if spots_df is None or len(spots_df) == 0:
            print("No valid spots were found in the image.")
            return None
        
        # Step 2: Run predictions
        results_df = self.predictor.predict_spots(spots_df, output_dir, original_image_path=image_path)
        
        return results_df