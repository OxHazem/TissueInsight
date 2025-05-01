import os
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse
from typing import Dict, Any, Optional

from app.models.predictor import CancerPredictionModel
from app.utils.file_handling import process_csv_file
from app.rag.retriever import MedicalKnowledgeRetriever
from app.rag.generator import ResponseGenerator
from app.rag.context_manager import ConversationContext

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
generator = ResponseGenerator()

# Store conversation contexts
contexts = {}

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
    
    # Generate natural language response
    response = generator.generate_response(prediction_result, retrieved_info)
    
    # Store in conversation history
    context.add_message("user", f"[Uploaded gene expression data: {file.filename}]")
    context.add_message("system", response)
    
    print(f"Prediction result: {prediction_result}")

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
    """
    Chat endpoint for follow-up questions after a prediction.
    
    Args:
        message: User's message
        session_id: Unique identifier for the user session
        
    Returns:
        System response
    """
    context = get_context(session_id)
    context.add_message("user", message)
    
    # Simple hardcoded response without using an LLM
    response = "I'm a simple chat system right now. For detailed cancer prediction analysis, please upload a gene expression CSV file using the upload endpoint."
    
    # If there's a recent prediction, reference it
    if context.has_recent_prediction():
        pred = context.prediction_results
        if pred["prediction"] is True:
            response = f"Based on your recently uploaded data, there was a positive cancer indication with {pred['confidence']:.1f}% confidence. Please consult with healthcare professionals for proper diagnosis and next steps."
        else:
            response = f"Based on your recently uploaded data, no cancer indicators were found (confidence: {pred['confidence']:.1f}%). If you have more questions or concerns, please consult with a healthcare professional."
    
    context.add_message("system", response)
    
    return {
        "status": "success",
        "response": response
    }

# If you want to add LLM support later, uncomment this version of the chat endpoint
# and make sure to install the required packages

"""
@app.post("/chat-with-llm/")
async def chat_with_llm(
    message: str = Form(...),
    session_id: str = Form(...)
):
    # This requires installing langchain and an LLM provider like OpenAI
    from langchain.llms import OpenAI
    
    context = get_context(session_id)
    context.add_message("user", message)
    
    # Create a prompt that includes conversation history and context
    history = context.get_recent_history()
    history_text = "\n".join([f"{msg['role']}: {msg['content']}" for msg in history])
    
    # Include prediction results if available
    prediction_context = ""
    if context.has_recent_prediction():
        pred = context.prediction_results
        prediction_context = f'''
        The user previously uploaded gene expression data with these results:
        - Cancer prediction: {'Positive' if pred['prediction'] else 'Negative'}
        - Confidence: {pred['confidence']:.1f}%
        
        Please reference this when answering their question.
        '''
    
    # Use langchain to generate a response
    prompt = f'''
    You are a helpful AI assistant for a cancer prediction system based on gene expression data.
    
    {prediction_context}
    
    Recent conversation history:
    {history_text}
    
    User's question: {message}
    
    Provide a helpful, informative, and compassionate response. Always clarify that you're not providing medical advice
    and serious health concerns should be discussed with healthcare professionals.
    '''
    
    llm = OpenAI(temperature=0.5)
    response = llm.generate([prompt])[0].text
    
    context.add_message("system", response)
    
    return {
        "status": "success",
        "response": response
    } 
"""