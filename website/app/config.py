from dotenv import load_dotenv
import os

load_dotenv()


# API keys
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# App configuration
APP_TITLE = "Cancer Prediction RAG Application"
APP_DESCRIPTION = "An application that predicts cancer likelihood from gene expression data and provides contextual information."
APP_VERSION = "1.0.0"

# CORS settings
ALLOWED_ORIGINS = ["http://localhost:3000"]
ALLOW_CREDENTIALS = True
ALLOW_METHODS = ["*"]
ALLOW_HEADERS = ["*"]

# GEMINI_PREFERRED_MODELS = ["gemini-1.5-pro", "gemini-pro"]
GEMINI_DEFAULT_MODEL = "gemini-1.5-flash"
GEMINI_PREFERRED_MODELS = ["gemini-1.5-flash"]

# Gemini safety settings
GEMINI_SAFETY_SETTINGS = {
    'HARASSMENT': 'block_none',
    'HATE_SPEECH': 'block_none',
    'SEXUAL': 'block_none',
    'DANGEROUS': 'block_none'
}

# Gemini generation config
GEMINI_GENERATION_CONFIG = {
    "temperature": 0.3,
    "top_p": 0.9,
    "max_output_tokens": 500
}

# Prompt templates
GEMINI_CLASSIFIER_PROMPT = """You are a medical query classifier. For each question, respond with exactly one word: 
'medical' if about cancer diagnosis/treatment, or 'non-medical' otherwise.
Question: {query}
Answer:"""

GEMINI_SYSTEM_PROMPT = """You are an oncology specialist explaining cancer test results. Use this context:

Test Results:
- Prediction: {prediction}
- Confidence: {confidence}%
{severity_line}

Patient Question: "{query}"

Medical Context: {medical_context}
{conversation_history}

Respond with:
1. A 2-3 sentence summary of what this means
2. 1-2 most important next steps
3. A disclaimer about consulting a doctor
Use compassionate, clear language for a patient."""
