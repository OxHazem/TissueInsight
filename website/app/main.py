import os
import time
import shutil
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from typing import Dict, Any, Optional, List

from app.models.predictor import CancerPredictionModel
from app.utils.file_handling import process_csv_file
from app.rag.retriever import MedicalKnowledgeRetriever
from app.rag.generator import GeminiResponseGenerator
from app.models.predictor import TissueAnalysisPipeline

from app.config import (
    GEMINI_API_KEY, 
    APP_TITLE, 
    APP_DESCRIPTION, 
    APP_VERSION,
    ALLOWED_ORIGINS,
    ALLOW_CREDENTIALS,
    ALLOW_METHODS,
    ALLOW_HEADERS,
    OUTPUT_DIR          # Directory for results
)

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"  # Force CPU mode
os.environ["TF_FORCE_GPU_ALLOW_GROWTH"] = "true"

# Ensure directory exist
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Initialize FastAPI app
app = FastAPI(
    title=APP_TITLE,
    description=APP_DESCRIPTION,
    version=APP_VERSION
)

# Add CORS middleware - Explicitly allow requests from your frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=ALLOW_CREDENTIALS,
    allow_methods=ALLOW_METHODS,
    allow_headers=ALLOW_HEADERS,
)

# Initialize components
model = CancerPredictionModel()
retriever = MedicalKnowledgeRetriever(api_key=GEMINI_API_KEY)
generator = GeminiResponseGenerator(api_key=GEMINI_API_KEY)
pipeline = TissueAnalysisPipeline(
            model_path=None
)

# Store conversation contexts
contexts = {}

class ConversationContext:
    def __init__(self):
        self.messages = []
        self.prediction_results = None
    
    def add_message(self, role: str, content: str):
        self.messages.append({"role": role, "content": content})
    
    def store_prediction_results(self, results: Dict[str, Any]):
        self.prediction_results = results
    
    def has_recent_prediction(self) -> bool:
        return self.prediction_results is not None
    
    def get_recent_history(self, limit: int = 5) -> list:
        return self.messages[-limit:] if self.messages else []

def get_context(session_id: str) -> ConversationContext:
    """Get or create a conversation context for a session."""
    if session_id not in contexts:
        contexts[session_id] = ConversationContext()
    return contexts[session_id]

@app.post("/upload-gene-data/")
async def upload_gene_data(
    file: UploadFile = File(...),
    session_id: str = Form("default"),  # Made session_id optional with default value
):
    """
    Upload a CSV file with gene expression data for cancer prediction.
    """
    # Validate file
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")
    
    # Get conversation context
    context = get_context(session_id)
    
    # Process the uploaded file
    processing_result = await process_csv_file(file)
    
    if processing_result["status"] == "error":
        context.add_message("system", f"Error processing file: {processing_result['message']}")
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": processing_result["message"]}
        )
    
    # Get prediction from the model
    gene_data = processing_result["data"]
    prediction_result = model.predict(gene_data)

    # print("PREDICTION: ", prediction_result)
    
    # Store prediction in context
    context.store_prediction_results(prediction_result)
    
    # Retrieve relevant medical information
    retrieved_info = retriever.retrieve_information(prediction_result)
    
    # Generate natural language response with chat history
    file_upload_message = f"[Uploaded gene expression data: {file.filename}]"
    context.add_message("user", file_upload_message)
    
    # Pass the chat history for context-aware response
    response = generator.generate_response(
        prediction_result, 
        retrieved_info,
        chat_history=context.messages
    )
    
    # Store the system response in conversation history
    context.add_message("system", response)

    return {
        "status": "success",
        "prediction": prediction_result,
        "message": response  # Changed to "message" to match frontend
    }

@app.post("/chat/")
async def chat(
    message: str = Form(...),
    session_id: str = Form("default")  # Made session_id optional with default value
):
    """Handle follow-up questions using the RAG system."""
    context = get_context(session_id)
    
    # Add the user message to the context before processing
    context.add_message("user", message)
    
    # Prepare query data with prediction results if available
    query_data = {
        "query": message,
    }
    
    # Include the prediction results directly in the query data
    if context.has_recent_prediction():
        pred = context.prediction_results
        
        # Copy all prediction results into query_data
        for key, value in pred.items():
            query_data[key] = value
            
        # Also create a formatted context string for retrieval
        query_context = f"""
        Recent prediction results:
        - Cancer indication: {'Positive' if pred.get('prediction', False) else 'Negative'}
        - Confidence: {pred.get('confidence', 0):.1f}%
        """
        query_data["context"] = query_context
    
    # Get recent conversation history for retrieval context
    history = context.get_recent_history()
    history_text = "\n".join([f"{msg['role']}: {msg['content']}" for msg in history[-3:]]) if history else ""
    
    # Retrieve relevant information based on the query, prediction results, and context
    retrieved_info = retriever.retrieve_information({
        "query": message,
        "prediction_results": context.prediction_results if context.has_recent_prediction() else None,
        "history": history_text
    })
    
    # Generate response using the LLM, passing the complete query data with prediction results
    response = generator.generate_response(
        query_data,
        retrieved_info,
        chat_history=context.messages
    )
    
    # Add the system response to the conversation history
    context.add_message("system", response)
    
    return {
        "status": "success",
        "message": response  # Changed to "message" to match frontend
    }

@app.post("/analyze-tissue-image/")
async def analyze_tissue_image(
    file: UploadFile = File(...)
):
    """
    Analyze a tissue image by detecting spots and running predictions.
    
    Parameters:
    - file: The tissue image file
    - radius: Radius for cropping spots (default: 7 for 14x14 crops)
    - stride: Distance between spot centers (default: 10)
    - tissue_threshold: Minimum percentage of non-white pixels to consider as tissue
    - border_margin: Number of pixels to exclude from image borders
    - black_threshold: Pixel value threshold to identify black pixels
    - black_ratio_max: Maximum allowed ratio of black pixels
    
    Returns:
    - status: Success or error
    - message: Response message
    - analysis_id: Unique ID for this analysis
    - spots: Information about detected and analyzed spots
    - visualizations: URLs to visualization images
    - summary: Summary statistics of the analysis
    """
    # Validate file
    if not file.filename.lower().endswith(('.png', '.jpg', '.jpeg', '.tif', '.tiff')):
        raise HTTPException(status_code=400, detail="Only image files are accepted")
    
    try:
        # Generate a unique analysis ID
        analysis_id = f"analysis_{int(time.time())}"
        
        # Create a directory for this analysis
        analysis_dir = os.path.join(OUTPUT_DIR, analysis_id)
        os.makedirs(analysis_dir, exist_ok=True)
        
        # Save the uploaded file
        image_path = os.path.join(analysis_dir, "original" + os.path.splitext(file.filename)[1])
        with open(image_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Process the image through the pipeline
        results_df = pipeline.process_image(image_path, analysis_dir)
        
        # Check if any spots were found
        if results_df is None or len(results_df) == 0:
            return JSONResponse(
                status_code=400,
                content={
                    "status": "error",
                    "message": "No valid tissue spots were found in the image.",
                    "analysis_id": analysis_id
                }
            )
        
        # Calculate summary statistics
        total_spots = len(results_df)
        positive_spots = results_df[results_df['predicted_class'] == 1].shape[0]
        positive_rate = positive_spots / total_spots if total_spots > 0 else 0
        avg_probability = results_df['prediction'].mean()
        
        # Find all result files
        visualization_urls = {}
        
        # Get all files in the analysis directory
        for file in os.listdir(analysis_dir):
            file_type = None
            
            # Categorize files by type
            if file.endswith("_spots.png"):
                file_type = "spots_visualization"
            elif file.endswith("_prediction_heatmap.png"):
                file_type = "heatmap"
            elif file.endswith("_class_predictions.png"):
                file_type = "class_predictions"
            elif file.endswith("_predictions.csv"):
                file_type = "predictions_csv"
            elif file == os.path.basename(image_path):
                file_type = "original_image"
                
            # Add file to results if it has a recognized type
            if file_type:
                visualization_urls[file_type] = f"/results/{analysis_id}/{file}"
        
        # Extract top positive and negative spots
        top_positive_spots = results_df[results_df['predicted_class'] == 1] \
            .sort_values('prediction', ascending=False) \
            .head(5)[['spot_id', 'xaxis', 'yaxis', 'prediction']] \
            .to_dict(orient='records')
            
        top_negative_spots = results_df[results_df['predicted_class'] == 0] \
            .sort_values('prediction') \
            .head(5)[['spot_id', 'xaxis', 'yaxis', 'prediction']] \
            .to_dict(orient='records')
        
        # Construct the response
        return {
            "status": "success",
            "message": f"Analysis complete. Found {total_spots} spots with {positive_spots} positive spots.",
            "analysis_id": analysis_id,
            "spots": {
                "total": total_spots,
                "positive": positive_spots,
                "negative": total_spots - positive_spots,
                "positive_rate": positive_rate,
                "average_probability": float(avg_probability)
            },
            "visualizations": visualization_urls,
            "top_spots": {
                "positive": top_positive_spots,
                "negative": top_negative_spots
            }
        }
        
    except Exception as e:
        # Log the error for debugging
        import traceback
        print(f"Error during tissue analysis: {str(e)}")
        print(traceback.format_exc())
        
        # Return error response
        return JSONResponse(
            status_code=500,
            content={
                "status": "error",
                "message": f"Error processing image: {str(e)}"
            }
        )

# Mount the results directory to serve the generated files
app.mount("/results", StaticFiles(directory=OUTPUT_DIR), name="results")