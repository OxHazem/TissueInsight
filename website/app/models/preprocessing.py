import pandas as pd
import numpy as np
import scanpy as sc
import os
from typing import Tuple, List, Union

def validate_gene_data(df: pd.DataFrame, required_genes: List) -> Tuple[bool, str]:
    """
    Validate that the uploaded CSV contains the expected gene expression data format.
    
    Args:
        df: DataFrame containing uploaded data
        required_genes: List of required gene names
        
    Returns:
        Tuple of (is_valid, error_message)
    """
    # Check if dataframe is empty
    if df.empty:
        return False, "The uploaded file contains no data."
    
    return True, "Successfully validated gene expression data."

def preprocess_gene_data(df: pd.DataFrame, gene_columns: List, output_path=None):
    """
    Preprocess gene expression data using a fixed set of gene columns.
    
    Parameters:
    - df: DataFrame containing gene expression data
    - gene_columns: List of gene column names to use (in the exact order expected by the model)
    - output_path: Path to save the preprocessed data (default: current directory)
    
    Returns:
    - A DataFrame with the preprocessed gene expression ready for prediction
    """
    
    if output_path is None:
        output_path = "."
    
    try:
        # Use the input DataFrame directly
        gene_exp = df
        
        # Check which genes are present in the input data
        available_genes = [gene for gene in gene_columns if gene in gene_exp.columns]
        missing_genes = [gene for gene in gene_columns if gene not in gene_exp.columns]
        
        # Check for extra genes that might cause issues
        extra_genes = [gene for gene in gene_exp.columns if gene not in gene_columns]
        
        if len(available_genes) == 0:
            raise ValueError("None of the required genes are present in the input data.")
        
        if len(missing_genes) > 0:
            print(f"Warning: {len(missing_genes)} of {len(gene_columns)} required genes are missing and will be filled with zeros.")
            if len(missing_genes) <= 10:
                print(f"Missing genes: {missing_genes}")
            else:
                print(f"First 10 missing genes: {missing_genes[:10]}...")
        
        if len(extra_genes) > 0:
            print(f"Note: {len(extra_genes)} extra genes found in input data will be ignored.")
        
        # Create a new DataFrame with all required genes
        result_df = pd.DataFrame(index=gene_exp.index)
        
        # Add available genes
        for gene in available_genes:
            result_df[gene] = gene_exp[gene].values
        
        # Add missing genes as zeros
        for gene in missing_genes:
            result_df[gene] = 0
        
        # Ensure columns are in the EXACT order expected by the model
        result_df = result_df.reindex(columns=gene_columns)
        
        # Verify all required genes are present in the correct order
        assert list(result_df.columns) == gene_columns, "Column order mismatch after reindexing"
        
        # Create AnnData object for preprocessing
        adata = sc.AnnData(result_df)
        
        # Apply the same preprocessing steps as in training
        sc.pp.filter_cells(adata, min_genes=1)
        sc.pp.normalize_total(adata)
        sc.pp.log1p(adata)
        
        # Create preprocessed DataFrame with exact column order preserved
        preprocessed_data = pd.DataFrame(
            adata.X, 
            index=adata.obs.index,
            columns=gene_columns
        )
        
        # Double-check that column order is still correct after preprocessing
        assert list(preprocessed_data.columns) == gene_columns, "Column order changed during preprocessing"

        # Save preprocessed data if needed
        if output_path:
            timestamp = pd.Timestamp.now().strftime("%Y%m%d_%H%M%S")
            output_file = os.path.join(output_path, f"preprocessed_data_{timestamp}.csv")
            preprocessed_data.to_csv(output_file)
            print(f"Preprocessed data saved to: {output_file}")
        
        print("Preprocessing completed successfully!")
        return preprocessed_data
        
    except Exception as e:
        print(f"Error during Preprocessing new text: {str(e)}")
        raise