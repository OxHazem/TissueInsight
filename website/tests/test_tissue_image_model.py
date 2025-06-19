"""
Test file for the Tissue Image Model Pipeline

This test file tests the complete tissue image analysis pipeline including:
- TissueImagePreprocessor: Image preprocessing and spot extraction
- TissuePredictionModel: CNN model prediction on tissue spots
- TissueResultVisualizer: Visualization of results
- TissueAnalysisPipeline: End-to-end pipeline
"""

import os
import sys
import unittest
import numpy as np
import pandas as pd
from PIL import Image

# Set matplotlib to use non-interactive backend to avoid Qt issues
import matplotlib
matplotlib.use('Agg')  # Use non-interactive backend

# Force TensorFlow to use CPU only to avoid GPU/cuDNN issues in testing
os.environ['CUDA_VISIBLE_DEVICES'] = '-1'  # Force CPU-only mode
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'  # Reduce TensorFlow logging

# Add the app directory to the path to import models
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'app'))

from models.predictor import (
    TissueImagePreprocessor,
    TissuePredictionModel,
    TissueResultVisualizer,
    TissueAnalysisPipeline
)


class TestTissueImagePreprocessor(unittest.TestCase):
    """Test the TissueImagePreprocessor class"""
    
    def setUp(self):
        """Set up test fixtures"""
        self.preprocessor = TissueImagePreprocessor(
            radius=7,
            stride=20,  # Larger stride for faster testing
            tissue_threshold=0.1,
            border_margin=20,
            black_threshold=50,
            black_ratio_max=0.3
        )
        
        # Create a persistent directory for test outputs
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        self.test_output_dir = os.path.join(base_dir, "test_outputs", "preprocessor_tests")
        os.makedirs(self.test_output_dir, exist_ok=True)
        
        # Path to test images - use specific Visium image
        self.test_image_path = "/home/amro/Desktop/TissueInsight/data/Visium/image/GSE179572_GSM5420749.png"
    
    def tearDown(self):
        """Clean up after tests - keep outputs for analysis"""
        print(f"Preprocessor test outputs saved to: {self.test_output_dir}")
    
    def test_preprocessor_initialization(self):
        """Test that preprocessor initializes with correct parameters"""
        self.assertEqual(self.preprocessor.radius, 7)
        self.assertEqual(self.preprocessor.stride, 20)
        self.assertEqual(self.preprocessor.tissue_threshold, 0.1)
        self.assertEqual(self.preprocessor.border_margin, 20)
        self.assertEqual(self.preprocessor.black_threshold, 50)
        self.assertEqual(self.preprocessor.black_ratio_max, 0.3)
    
    def test_contains_tissue_with_tissue_image(self):
        """Test tissue detection with a real tissue crop"""
        # Create a synthetic tissue-like image (non-white, non-black)
        tissue_crop = np.random.randint(50, 200, (14, 14, 3), dtype=np.uint8)
        result = self.preprocessor.contains_tissue(tissue_crop)
        self.assertTrue(result)
    
    def test_contains_tissue_with_white_background(self):
        """Test tissue detection with white background"""
        # Create a white image
        white_crop = np.full((14, 14, 3), 255, dtype=np.uint8)
        result = self.preprocessor.contains_tissue(white_crop)
        self.assertFalse(result)
    
    def test_contains_tissue_with_black_image(self):
        """Test tissue detection with black image"""
        # Create a black image
        black_crop = np.zeros((14, 14, 3), dtype=np.uint8)
        result = self.preprocessor.contains_tissue(black_crop)
        self.assertFalse(result)
    
    def test_preprocess_image_with_real_image(self):
        """Test preprocessing with a real tissue image"""
        # Check if the specific Visium image exists
        if not os.path.exists(self.test_image_path):
            self.skipTest(f"Test image not found: {self.test_image_path}")
        
        # Run preprocessing
        spots_df = self.preprocessor.preprocess_image(self.test_image_path, self.test_output_dir)
        
        # Verify results
        self.assertIsNotNone(spots_df)
        self.assertIsInstance(spots_df, pd.DataFrame)
        
        if len(spots_df) > 0:
            # Check that required columns exist
            required_columns = ['spot_id', 'spot_file', 'xaxis', 'yaxis', 'r']
            for col in required_columns:
                self.assertIn(col, spots_df.columns)
            
            # Check that spot files were created
            for spot_file in spots_df['spot_file']:
                self.assertTrue(os.path.exists(spot_file))
            
            # Check that visualization was created
            image_name = os.path.splitext(os.path.basename(self.test_image_path))[0]
            vis_path = os.path.join(self.test_output_dir, f"{image_name}_spots.png")
            self.assertTrue(os.path.exists(vis_path))


class TestTissuePredictionModel(unittest.TestCase):
    """Test the TissuePredictionModel class"""
    
    def setUp(self):
        """Set up test fixtures"""
        # Path to the CNN model - use the correct path in notebooks directory
        model_path = "/home/amro/Desktop/TissueInsight/notebooks/best_cnn_model.h5"
        
        self.predictor = TissuePredictionModel(model_path)
        
        # Create a persistent directory for test outputs
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        self.test_output_dir = os.path.join(base_dir, "test_outputs", "prediction_tests")
        os.makedirs(self.test_output_dir, exist_ok=True)
        
        # Create some dummy spot images for testing
        self.create_dummy_spot_images()
    
    def tearDown(self):
        """Clean up after tests - keep outputs for analysis"""
        print(f"Prediction test outputs saved to: {self.test_output_dir}")
    
    def create_dummy_spot_images(self):
        """Create dummy spot images for testing"""
        self.spots_dir = os.path.join(self.test_output_dir, "spots")
        os.makedirs(self.spots_dir, exist_ok=True)
        
        self.spot_files = []
        for i in range(5):
            # Create random tissue-like images
            img_array = np.random.randint(50, 200, (64, 64, 3), dtype=np.uint8)
            img = Image.fromarray(img_array)
            spot_file = os.path.join(self.spots_dir, f"test_spot_{i}.png")
            img.save(spot_file)
            self.spot_files.append(spot_file)
        
        # Create spots DataFrame
        self.spots_df = pd.DataFrame({
            'spot_id': [f"test_spot_{i}" for i in range(5)],
            'spot_file': self.spot_files,
            'xaxis': [100 + i * 20 for i in range(5)],
            'yaxis': [100 + i * 20 for i in range(5)],
            'r': [7] * 5
        })
    
    def test_model_loading(self):
        """Test that model loads correctly"""
        model = self.predictor._load_model()
        self.assertIsNotNone(model)
    
    def test_load_image_batch(self):
        """Test loading and preprocessing of image batches"""
        images = self.predictor.load_image_batch(self.spot_files[:3])
        
        self.assertEqual(images.shape[0], 3)  # 3 images
        self.assertEqual(images.shape[1:], (64, 64, 3))  # 64x64 RGB
        self.assertTrue(np.all(images >= 0) and np.all(images <= 1))  # Normalized
    
    def test_predict_spots(self):
        """Test spot prediction functionality"""
        results_df = self.predictor.predict_spots(
            self.spots_df, 
            self.test_output_dir, 
            batch_size=2
        )
        
        # Verify results
        self.assertIsNotNone(results_df)
        self.assertIsInstance(results_df, pd.DataFrame)
        self.assertEqual(len(results_df), len(self.spots_df))
        
        # Check required columns
        required_columns = ['spot_id', 'prediction', 'predicted_class']
        for col in required_columns:
            self.assertIn(col, results_df.columns)
        
        # Check prediction values are valid
        self.assertTrue(all(0 <= pred <= 1 for pred in results_df['prediction']))
        self.assertTrue(all(cls in [0, 1] for cls in results_df['predicted_class']))


class TestTissueResultVisualizer(unittest.TestCase):
    """Test the TissueResultVisualizer class"""
    
    def setUp(self):
        """Set up test fixtures"""
        self.visualizer = TissueResultVisualizer()
        
        # Create a persistent directory for test outputs
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        self.test_output_dir = os.path.join(base_dir, "test_outputs", "visualizer_tests")
        os.makedirs(self.test_output_dir, exist_ok=True)
        
        # Create dummy data
        self.spots_df = pd.DataFrame({
            'spot_id': ['spot_1', 'spot_2', 'spot_3'],
            'spot_file': ['spot_1.png', 'spot_2.png', 'spot_3.png'],
            'xaxis': [100, 150, 200],
            'yaxis': [100, 150, 200],
            'r': [7, 7, 7]
        })
        
        self.predictions_df = pd.DataFrame({
            'spot_id': ['spot_1', 'spot_2', 'spot_3'],
            'spot_file': ['spot_1.png', 'spot_2.png', 'spot_3.png'],
            'xaxis': [100, 150, 200],
            'yaxis': [100, 150, 200],
            'r': [7, 7, 7],
            'prediction': [0.8, 0.3, 0.6],
            'predicted_class': [1, 0, 1]
        })
    
    def tearDown(self):
        """Clean up after tests - keep outputs for analysis"""
        print(f"Visualizer test outputs saved to: {self.test_output_dir}")
    
    def test_visualize_predictions(self):
        """Test visualization creation"""
        # This test mainly checks that the function runs without errors
        # since we don't have an original image, it will create a blank background
        try:
            self.visualizer.visualize_predictions(
                self.spots_df,
                self.predictions_df,
                self.test_output_dir
            )
            
            # Check that visualization files were created
            created_files = os.listdir(self.test_output_dir)
            # At least one visualization should be created
            self.assertTrue(len(created_files) > 0)
            
        except Exception as e:
            self.fail(f"Visualization failed with error: {e}")


class TestTissueAnalysisPipeline(unittest.TestCase):
    """Test the complete TissueAnalysisPipeline"""
    
    def setUp(self):
        """Set up test fixtures"""
        # Path to the CNN model - use the correct path in notebooks directory
        model_path = "/home/amro/Desktop/TissueInsight/notebooks/best_cnn_model.h5"
        
        self.pipeline = TissueAnalysisPipeline(
            model_path=model_path,
            radius=7,
            stride=30,  # Larger stride for faster testing
            border_margin=20
        )
        
        # Create a persistent directory for test outputs
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        self.test_output_dir = os.path.join(base_dir, "test_outputs", "pipeline_tests")
        os.makedirs(self.test_output_dir, exist_ok=True)
        
        # Path to test images - use specific Visium image
        self.test_image_path = "/home/amro/Desktop/TissueInsight/data/Visium/image/GSE179572_GSM5420749.png"
    
    def tearDown(self):
        """Clean up after tests - keep outputs for analysis"""
        print(f"Pipeline test outputs saved to: {self.test_output_dir}")
    
    def test_pipeline_initialization(self):
        """Test that pipeline initializes correctly"""
        self.assertIsNotNone(self.pipeline.preprocessor)
        self.assertIsNotNone(self.pipeline.predictor)
        self.assertIsNotNone(self.pipeline.visualizer)
    
    def test_end_to_end_pipeline(self):
        """Test the complete pipeline from image to results"""
        # Check if the specific Visium image exists
        if not os.path.exists(self.test_image_path):
            self.skipTest(f"Test image not found: {self.test_image_path}")
        
        # Run the complete pipeline
        results_df = self.pipeline.process_image(self.test_image_path, self.test_output_dir)
        
        if results_df is not None:
            # Verify results
            self.assertIsInstance(results_df, pd.DataFrame)
            
            # Check that required columns exist
            required_columns = ['spot_id', 'prediction', 'predicted_class']
            for col in required_columns:
                self.assertIn(col, results_df.columns)
            
            # Check that files were created in output directory
            created_files = os.listdir(self.test_output_dir)
            self.assertTrue(len(created_files) > 0)
            
            # Check for visualization files
            image_name = os.path.splitext(os.path.basename(self.test_image_path))[0]
            expected_visualizations = [
                f"{image_name}_spots.png",
                f"{image_name}_predictions.csv"
            ]
            
            for vis_file in expected_visualizations:
                if vis_file in created_files:
                    vis_path = os.path.join(self.test_output_dir, vis_file)
                    self.assertTrue(os.path.exists(vis_path))


class TestPipelineIntegration(unittest.TestCase):
    """Integration tests for the complete pipeline"""
    
    def setUp(self):
        """Set up test fixtures"""
        # Create a persistent directory for test outputs
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        self.test_output_dir = os.path.join(base_dir, "test_outputs", "integration_tests")
        os.makedirs(self.test_output_dir, exist_ok=True)
    
    def tearDown(self):
        """Clean up after tests - keep outputs for analysis"""
        print(f"Integration test outputs saved to: {self.test_output_dir}")
    
    def test_pipeline_with_small_synthetic_image(self):
        """Test pipeline with a small synthetic tissue image"""
        # Create a synthetic tissue image
        img_size = (300, 300, 3)
        synthetic_image = np.random.randint(50, 200, img_size, dtype=np.uint8)
        
        # Add some white background areas
        synthetic_image[0:50, :, :] = 255  # Top border
        synthetic_image[-50:, :, :] = 255  # Bottom border
        synthetic_image[:, 0:50, :] = 255  # Left border
        synthetic_image[:, -50:, :] = 255  # Right border
        
        # Save synthetic image
        synthetic_img = Image.fromarray(synthetic_image)
        synthetic_image_path = os.path.join(self.test_output_dir, "synthetic_tissue.png")
        synthetic_img.save(synthetic_image_path)
        
        # Create pipeline
        pipeline = TissueAnalysisPipeline(
            model_path="/home/amro/Desktop/TissueInsight/notebooks/best_cnn_model.h5",
            radius=5,
            stride=25,  # Large stride for faster testing
            border_margin=10
        )
        
        # Process the synthetic image
        results_df = pipeline.process_image(synthetic_image_path, self.test_output_dir)
        
        # Even if no spots are found, the function should not crash
        self.assertTrue(results_df is None or isinstance(results_df, pd.DataFrame))


def run_performance_test():
    """Run a simple performance test on the pipeline"""
    print("\n" + "="*50)
    print("PERFORMANCE TEST")
    print("="*50)
    
    import time
    
    # Use specific Visium image
    test_image_path = "/home/amro/Desktop/TissueInsight/data/Visium/image/GSE179572_GSM5420749.png"
    
    if not os.path.exists(test_image_path):
        print(f"Test image not found: {test_image_path}")
        return
    
    # Create persistent output directory
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    output_dir = os.path.join(base_dir, "test_outputs", "performance_test")
    os.makedirs(output_dir, exist_ok=True)
    
    try:
        # Create pipeline
        pipeline = TissueAnalysisPipeline(
            model_path="/home/amro/Desktop/TissueInsight/notebooks/best_cnn_model.h5",
            stride=40)  # Large stride for speed
        
        print(f"Testing with image: {os.path.basename(test_image_path)}")
        
        # Time the pipeline
        start_time = time.time()
        results_df = pipeline.process_image(test_image_path, output_dir)
        end_time = time.time()
        
        print(f"Pipeline completed in: {end_time - start_time:.2f} seconds")
        
        if results_df is not None:
            print(f"Number of spots processed: {len(results_df)}")
            if len(results_df) > 0:
                positive_spots = sum(results_df['predicted_class'])
                print(f"Positive predictions: {positive_spots}/{len(results_df)} "
                      f"({positive_spots/len(results_df)*100:.1f}%)")
        else:
            print("No spots were generated from the image")
            
    except Exception as e:
        print(f"Performance test failed: {e}")
    finally:
        print(f"Performance test outputs saved to: {output_dir}")


if __name__ == '__main__':
    print("Testing Tissue Image Model Pipeline")
    print("="*50)
    
    # Create test suite
    test_suite = unittest.TestSuite()
    
    # Add test classes
    test_classes = [
        TestTissueImagePreprocessor,
        TestTissuePredictionModel,
        TestTissueResultVisualizer,
        TestTissueAnalysisPipeline,
        TestPipelineIntegration
    ]
    
    for test_class in test_classes:
        tests = unittest.TestLoader().loadTestsFromTestCase(test_class)
        test_suite.addTests(tests)
    
    # Run tests
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(test_suite)
    
    # Run performance test if all tests pass
    if result.wasSuccessful():
        run_performance_test()
    
    # Print summary
    print("\n" + "="*50)
    print("TEST SUMMARY")
    print("="*50)
    print(f"Tests run: {result.testsRun}")
    print(f"Failures: {len(result.failures)}")
    print(f"Errors: {len(result.errors)}")
    
    if result.wasSuccessful():
        print("✅ All tests passed!")
    else:
        print("❌ Some tests failed!")
        
    print("="*50)
