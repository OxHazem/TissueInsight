import os
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse
from typing import Dict, Any, Optional, List

from app.models.predictor import CancerPredictionModel
from app.utils.file_handling import process_csv_file
from app.rag.retriever import MedicalKnowledgeRetriever
# Change this import to use the Gemini response generator
from app.rag.generator import GeminiResponseGenerator  # Updated import

# Initialize FastAPI app
app = FastAPI(
    title="Cancer Prediction RAG Application",
    description="An application that predicts cancer likelihood from gene expression data and provides contextual information.",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve frontend files - note the leading slash in the path
try:
    app.mount("/frontend", StaticFiles(directory="frontend"), name="frontend")
except RuntimeError:
    print("Frontend directory not found. Make sure to create it.")

# Initialize components
model = CancerPredictionModel()
retriever = MedicalKnowledgeRetriever()
# Replace this with the Gemini-based generator
gemini_api_key = "AIzaSyDzRouCeH1sTA40CzqMZinm4mbIltj8A7Y"
generator = GeminiResponseGenerator(api_key=gemini_api_key)  # Initialize with API key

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

@app.get("/")
async def get_ui():
    """Serve the web UI."""
    try:
        return FileResponse("frontend/public/index.html")
    except:
        return {"error": "UI file not found. Create the static/index.html file first."}

@app.post("/upload-gene-data/")
async def upload_gene_data(
    file: UploadFile = File(...),
    session_id: str = Form(...),
):
    """
    Upload a CSV file with gene expression data for cancer prediction.
    
    Args:
        file: CSV file containing gene expression data
        session_id: Unique identifier for the user session
        
    Returns:
        Prediction results and contextual information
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
    
    # Store prediction in context
    context.store_prediction_results(prediction_result)
    
    # Retrieve relevant medical information
    retrieved_info = retriever.retrieve_information(prediction_result)
    
    # Generate natural language response with chat history
    file_upload_message = f"[Uploaded gene expression data: {file.filename}]"
    context.add_message("user", file_upload_message)  # Add this before generating response
    
    # Pass the chat history for context-aware response
    response = generator.generate_response(
        prediction_result, 
        retrieved_info,
        chat_history=context.messages
    )
    
    # Store the system response in conversation history
    context.add_message("system", response)
    
    # print(f"Prediction result: {prediction_result}")

    return {
        "status": "success",
        "prediction": prediction_result,
        "response": response
    }

@app.post("/chat/")
async def chat(
    message: str = Form(...),
    session_id: str = Form(...)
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
        chat_history=context.messages  # Pass the complete conversation history
    )
    
    # Add the system response to the conversation history
    context.add_message("system", response)
    
    return {
        "status": "success",
        "response": response
    }