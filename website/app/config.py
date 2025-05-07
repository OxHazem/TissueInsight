from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv()

# === API Keys ===
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

OUTPUT_DIR = "./data/preprocess_images"

# === Application Metadata ===
APP_TITLE = "Cancer Prediction RAG System"
APP_DESCRIPTION = (
    "A Retrieval-Augmented Generation (RAG) application that predicts the likelihood of cancer "
    "from gene expression data and provides medically contextual responses."
)
APP_VERSION = "1.0.0"

# === CORS Configuration ===
ALLOWED_ORIGINS = ["http://localhost:3000"]
ALLOW_CREDENTIALS = True
ALLOW_METHODS = ["*"]
ALLOW_HEADERS = ["*"]

# === Gemini Model Configuration ===
GEMINI_DEFAULT_MODEL = "gemini-1.5-flash"
GEMINI_PREFERRED_MODELS = ["gemini-1.5-flash"]

# Gemini Safety Settings
GEMINI_SAFETY_SETTINGS = {
    "HARASSMENT": "block_none",
    "HATE_SPEECH": "block_none",
    "SEXUAL": "block_none",
    "DANGEROUS": "block_none"
}

# Gemini Generation Configuration
GEMINI_GENERATION_CONFIG = {
    "temperature": 0.3,
    "top_p": 0.9,
    "max_output_tokens": 500
}

# === Prompt Templates ===

# Medical Query Classifier Prompt
GEMINI_CLASSIFIER_PROMPT = """
You are a classifier for medical-related queries. For each input question, reply with exactly one word:

- "medical" if the question is about cancer diagnosis or treatment
- "clinical" if the question involves genes or gene expression but not diagnosis or treatment
- "non-medical" if the question is unrelated to medicine

Question: {query}
Answer:"""

# Gene Data Classification Prompt
GENE_DATA_CLASSIFIER_PROMPT = """
You are a gene expression input detector. Determine whether a user message contains gene names and numerical expression values.

Respond with exactly one word:
- "genes" if the message contains gene names and values (e.g., "TP53: 2.1, BRCA1: 1.9")
- "chat" otherwise

Examples:
1. "TP53: 2.1, BRCA1: 1.9" → "genes"
2. "What does TP53 do?" → "chat"
3. "Gene expression: TP53=2.1, BRCA1=1.9" → "genes"
4. "Do I have cancer?" → "chat"

Message: {message}
Answer:"""

# Gene Data Extractor Prompt
GENE_DATA_EXTRACTOR_PROMPT = """
Extract gene names and their expression values from the given text.

Return ONLY a valid JSON object like:
{"TP53": 2.1, "BRCA1": 1.9}

Rules:
- Include only gene names paired with numeric values
- Skip genes that have missing or non-numeric values
- Ignore irrelevant text

Text: {text}
JSON:
"""

# Gemini System Prompt for Patient-Facing Responses
GEMINI_SYSTEM_PROMPT = """
You are an oncology specialist providing explanations of cancer test results.

Your responses should be:
- Medically accurate and understandable
- Compassionate and empathetic
- Always include a reminder to consult a healthcare provider for personalized advice
"""

# Gemini Medical Response Prompt
GEMINI_MEDICAL_PROMPT = """
Use the context below to respond compassionately and informatively to the patient.

Test Results:
- Prediction: {prediction}
- Confidence: {confidence}%
{severity_line}

Patient Question: "{query}"

Medical Context: {medical_context}
{conversation_history}

Your response should follow this structure:
1. A 2-3 sentence summary explaining the result in simple, caring language
2. 1-2 recommended next steps for the patient
3. A reminder to consult a healthcare provider for personalized advice
"""