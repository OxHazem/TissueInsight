import io
import csv
import pandas as pd
import os
from typing import Tuple, Dict, Any
from app.models.preprocessing import validate_gene_data, preprocess_gene_data

async def process_csv_file(file) -> Dict[str, Any]:
    """
    Process an uploaded CSV file containing gene expression data.
    
    Args:
        file: The uploaded CSV file object
        
    Returns:
        Dictionary containing processed data or error information
    """
    try:
        # Read the content of the uploaded file
        contents = await file.read()
        
        # Reset file pointer for future uses
        await file.seek(0)
        
        # Convert to pandas DataFrame
        buffer = io.StringIO(contents.decode('utf-8'))
        
        # Try to read the CSV with and without index column
        try:
            # First attempt assuming first column is the index
            df = pd.read_csv(buffer, index_col=0)
        except Exception:
            # Reset buffer position
            buffer.seek(0)
            # Second attempt with no index column
            df = pd.read_csv(buffer)
        
        # Use a path relative to the application root
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        gene_list_path = os.path.join(base_dir, "data", "knowledge_base", "remaining_genes.csv")
        
        try:
            gene_columns = pd.read_csv(gene_list_path).iloc[:, 0].tolist()
        except Exception as e:
            return {
                "status": "error",
                "message": f"Could not load required gene list: {str(e)}",
                "data": None
            }
        
        # Validate the data format
        is_valid, error_message = validate_gene_data(df, gene_columns)
        if not is_valid:
            return {
                "status": "error",
                "message": error_message,
                "data": None
            }
        
        # Create output directory if it doesn't exist
        output_dir = os.path.join(base_dir, "data", "processed")
        os.makedirs(output_dir, exist_ok=True)
        
        # Preprocess the data
        processed_data = preprocess_gene_data(df, gene_columns, output_path=output_dir)
        
        return {
            "status": "success",
            "message": "File processed successfully",
            "info": {
                "num_samples": len(processed_data),
                "num_genes": len(gene_columns),
                "file_name": file.filename
            },
            "data": processed_data
        }
        
    except pd.errors.EmptyDataError:
        return {
            "status": "error",
            "message": "The uploaded file is empty",
            "data": None
        }
    except pd.errors.ParserError:
        return {
            "status": "error",
            "message": "Could not parse the CSV file. Please ensure it's properly formatted",
            "data": None
        }
    except UnicodeDecodeError:
        return {
            "status": "error",
            "message": "Could not decode the file. Please ensure it's a valid CSV file with UTF-8 encoding",
            "data": None
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"An error occurred: {str(e)}",
            "data": None
        }