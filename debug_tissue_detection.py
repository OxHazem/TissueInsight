#!/usr/bin/env python3
"""
Debug script to compare old vs new tissue detection methods
and help visualize why spots are being missed
"""

import os
import sys
import numpy as np
import cv2
import matplotlib.pyplot as plt
from PIL import Image
import pandas as pd

# Add the app directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'website', 'app'))

from models.predictor import TissueImagePreprocessor

class TissueDetectionDebugger:
    def __init__(self):
        # Original strict parameters
        self.original_processor = TissueImagePreprocessor(
            radius=7,
            stride=20,
            tissue_threshold=0.1,
            black_threshold=50,
            black_ratio_max=0.3
        )
        
        # Improved lenient parameters
        self.improved_processor = TissueImagePreprocessor(
            radius=7,
            stride=20,
            tissue_threshold=0.15,
            black_threshold=50,
            black_ratio_max=0.4
        )
    
    def original_contains_tissue(self, crop_array):
        """Original implementation for comparison"""
        if len(crop_array.shape) == 3:
            gray = cv2.cvtColor(crop_array, cv2.COLOR_RGB2GRAY)
        else:
            gray = crop_array
        
        black_pixels = np.sum(gray < 50)
        black_ratio = black_pixels / gray.size
        
        if black_ratio > 0.3:
            return False
        
        tissue_pixels = np.sum((gray < 230) & (gray > 50))
        total_pixels = gray.size
        
        return (tissue_pixels / total_pixels) > 0.1
    
    def analyze_crop_differences(self, crop_array):
        """Analyze why a crop might be accepted/rejected by different methods"""
        if len(crop_array.shape) == 3:
            gray = cv2.cvtColor(crop_array, cv2.COLOR_RGB2GRAY)
        else:
            gray = crop_array
        
        total_pixels = gray.size
        
        # Original method calculations
        black_pixels = np.sum(gray < 50)
        black_ratio = black_pixels / total_pixels
        tissue_pixels_orig = np.sum((gray < 230) & (gray > 50))
        tissue_ratio_orig = tissue_pixels_orig / total_pixels
        
        # Improved method calculations
        background_threshold = np.percentile(gray, 85)
        background_threshold = max(background_threshold, 180)
        tissue_pixels_new = np.sum((gray < background_threshold) & (gray > 50))
        tissue_ratio_new = tissue_pixels_new / total_pixels
        variance = np.var(gray)
        mean_intensity = np.mean(gray)
        edges = cv2.Canny(gray, 50, 150)
        edge_ratio = np.sum(edges > 0) / total_pixels
        
        # Decision results
        original_result = self.original_contains_tissue(crop_array)
        improved_result = self.improved_processor.contains_tissue(crop_array)
        
        return {
            'original_decision': original_result,
            'improved_decision': improved_result,
            'black_ratio': black_ratio,
            'tissue_ratio_orig': tissue_ratio_orig,
            'tissue_ratio_new': tissue_ratio_new,
            'background_threshold': background_threshold,
            'variance': variance,
            'mean_intensity': mean_intensity,
            'edge_ratio': edge_ratio,
            'agrees': original_result == improved_result
        }
    
    def debug_full_image(self, image_path, output_dir, sample_stride=40):
        """Debug tissue detection on a full image"""
        os.makedirs(output_dir, exist_ok=True)
        
        # Load image
        image = Image.open(image_path).convert('RGB')
        width, height = image.size
        image_name = os.path.splitext(os.path.basename(image_path))[0]
        
        print(f"Debugging image: {image_name}")
        print(f"Image dimensions: {width}x{height}")
        
        # Sample spots for comparison
        radius = 7
        border_margin = 20
        
        original_spots = []
        improved_spots = []
        analysis_data = []
        sample_crops = []
        
        for y in range(radius + border_margin, height - radius - border_margin, sample_stride):
            for x in range(radius + border_margin, width - radius - border_margin, sample_stride):
                crop = image.crop((x - radius, y - radius, x + radius, y + radius))
                crop_array = np.array(crop)
                
                # Analyze this crop
                analysis = self.analyze_crop_differences(crop_array)
                analysis['x'] = x
                analysis['y'] = y
                analysis_data.append(analysis)
                
                if analysis['original_decision']:
                    original_spots.append((x, y))
                if analysis['improved_decision']:
                    improved_spots.append((x, y))
                
                # Save interesting samples
                if not analysis['agrees'] or len(sample_crops) < 20:
                    sample_crops.append({
                        'crop': crop_array,
                        'x': x, 'y': y,
                        'analysis': analysis
                    })
        
        # Create comparison visualization
        fig, axes = plt.subplots(2, 2, figsize=(20, 20))
        
        # Original method
        axes[0,0].imshow(image)
        for x, y in original_spots:
            rect = plt.Rectangle((x-radius, y-radius), 2*radius, 2*radius, 
                               linewidth=1, edgecolor='red', alpha=0.6, facecolor='none')
            axes[0,0].add_patch(rect)
        axes[0,0].set_title(f"Original Method: {len(original_spots)} spots")
        axes[0,0].set_axis_off()
        
        # Improved method
        axes[0,1].imshow(image)
        for x, y in improved_spots:
            rect = plt.Rectangle((x-radius, y-radius), 2*radius, 2*radius, 
                               linewidth=1, edgecolor='lime', alpha=0.6, facecolor='none')
            axes[0,1].add_patch(rect)
        axes[0,1].set_title(f"Improved Method: {len(improved_spots)} spots")
        axes[0,1].set_axis_off()
        
        # Difference visualization
        axes[1,0].imshow(image)
        for analysis in analysis_data:
            x, y = analysis['x'], analysis['y']
            if analysis['improved_decision'] and not analysis['original_decision']:
                # New spots found by improved method
                rect = plt.Rectangle((x-radius, y-radius), 2*radius, 2*radius, 
                                   linewidth=2, edgecolor='green', alpha=0.8, facecolor='none')
                axes[1,0].add_patch(rect)
            elif analysis['original_decision'] and not analysis['improved_decision']:
                # Spots lost by improved method
                rect = plt.Rectangle((x-radius, y-radius), 2*radius, 2*radius, 
                                   linewidth=2, edgecolor='orange', alpha=0.8, facecolor='none')
                axes[1,0].add_patch(rect)
        
        axes[1,0].set_title("Differences: Green=New spots, Orange=Lost spots")
        axes[1,0].set_axis_off()
        
        # Statistics
        df = pd.DataFrame(analysis_data)
        improved_count = df['improved_decision'].sum()
        original_count = df['original_decision'].sum()
        new_spots = ((df['improved_decision']) & (~df['original_decision'])).sum()
        lost_spots = ((df['original_decision']) & (~df['improved_decision'])).sum()
        
        stats_text = f"""
        Original Method: {original_count} spots
        Improved Method: {improved_count} spots
        New Spots Found: {new_spots}
        Spots Lost: {lost_spots}
        Net Change: {improved_count - original_count}
        
        Average Background Threshold: {df['background_threshold'].mean():.1f}
        Average Variance: {df['variance'].mean():.1f}
        Average Edge Ratio: {df['edge_ratio'].mean():.3f}
        """
        
        axes[1,1].text(0.1, 0.5, stats_text, fontsize=12, verticalalignment='center')
        axes[1,1].set_title("Statistics")
        axes[1,1].axis('off')
        
        plt.tight_layout()
        plt.savefig(os.path.join(output_dir, f"{image_name}_comparison.png"), dpi=150, bbox_inches='tight')
        plt.show()
        
        # Save detailed analysis
        df.to_csv(os.path.join(output_dir, f"{image_name}_analysis.csv"), index=False)
        
        # Analyze sample crops in detail
        self.visualize_sample_crops(sample_crops[:16], output_dir, image_name)
        
        print(f"\nResults saved to: {output_dir}")
        print(f"Original: {original_count} spots, Improved: {improved_count} spots")
        print(f"Improvement: +{new_spots} new spots, -{lost_spots} lost spots")
        
        return df
    
    def visualize_sample_crops(self, sample_crops, output_dir, image_name):
        """Visualize sample crops with detailed analysis"""
        n_samples = len(sample_crops)
        cols = 4
        rows = (n_samples + cols - 1) // cols
        
        fig, axes = plt.subplots(rows, cols, figsize=(16, 4*rows))
        if rows == 1:
            axes = axes.reshape(1, -1)
        
        for i, sample in enumerate(sample_crops):
            row = i // cols
            col = i % cols
            
            if row < rows and col < cols:
                ax = axes[row, col] if rows > 1 else axes[col]
                ax.imshow(sample['crop'])
                
                analysis = sample['analysis']
                title = f"O:{analysis['original_decision']} I:{analysis['improved_decision']}\n"
                title += f"Var:{analysis['variance']:.0f} Edge:{analysis['edge_ratio']:.2f}"
                
                color = 'green' if analysis['improved_decision'] and not analysis['original_decision'] else 'red'
                if analysis['agrees']:
                    color = 'blue'
                
                ax.set_title(title, color=color, fontsize=8)
                ax.axis('off')
        
        # Hide empty subplots
        for i in range(n_samples, rows * cols):
            row = i // cols
            col = i % cols
            if row < rows and col < cols:
                ax = axes[row, col] if rows > 1 else axes[col]
                ax.axis('off')
        
        plt.tight_layout()
        plt.savefig(os.path.join(output_dir, f"{image_name}_sample_crops.png"), dpi=150, bbox_inches='tight')
        plt.show()

def main():
    """Main function to run tissue detection debugging"""
    
    # Image to debug
    image_path = "/home/amro/Desktop/TissueInsight/data/Visium/image/GSE179572_GSM5420749.png"
    output_dir = "/home/amro/Desktop/TissueInsight/test_outputs/tissue_detection_debug"
    
    if not os.path.exists(image_path):
        print(f"Image not found: {image_path}")
        return
    
    print("Starting tissue detection debugging...")
    print("="*50)
    
    debugger = TissueDetectionDebugger()
    analysis_df = debugger.debug_full_image(image_path, output_dir)
    
    print("\nDetailed Analysis:")
    print("-" * 30)
    
    # Show samples that disagree
    disagreements = analysis_df[~analysis_df['agrees']]
    if len(disagreements) > 0:
        print(f"\nFound {len(disagreements)} disagreements between methods:")
        for _, row in disagreements.head(10).iterrows():
            print(f"  Spot ({row['x']}, {row['y']}): Original={row['original_decision']}, "
                  f"Improved={row['improved_decision']}")
            print(f"    Background threshold: {row['background_threshold']:.1f}, "
                  f"Variance: {row['variance']:.1f}, Edge ratio: {row['edge_ratio']:.3f}")
    
    # Show statistics
    print(f"\nKey Statistics:")
    print(f"  Average background threshold: {analysis_df['background_threshold'].mean():.1f}")
    print(f"  Background threshold range: {analysis_df['background_threshold'].min():.1f} - {analysis_df['background_threshold'].max():.1f}")
    print(f"  Average variance: {analysis_df['variance'].mean():.1f}")
    print(f"  Average edge ratio: {analysis_df['edge_ratio'].mean():.3f}")
    
    print(f"\nFiles saved to: {output_dir}")

if __name__ == "__main__":
    main()
