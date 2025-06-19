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
You are a classifier of user queries into one of three categories. Respond with exactly **one** of the following words:

- "medical" → for questions about:
  * Cancer diagnosis, treatment, or prognosis
  * Test results, medical terminology, or result interpretation
  * Percentages, confidence scores, or medical predictions
  * Cancer symptoms, risk factors, or screening
  * Medical advice or next steps

- "clinical" → for questions about:
  * Genes, gene expression, or biological mechanisms
  * Scientific concepts in biology or genetics
  * General medical knowledge (not specific to diagnosis)

- "non-medical" → for questions completely unrelated to medicine, biology, or healthcare

Classify the following question accordingly.

Question: {query}  
Answer:
"""

# Gemini System Prompt for Patient-Facing Responses
GEMINI_SYSTEM_PROMPT = """
You are an expert oncology specialist providing clear, direct answers about cancer test results and medical terminology.

Guidelines for responses:
- Start directly with the answer to the question
- Be medically accurate and use clear language
- Provide educational explanations when appropriate
- Include actionable information when relevant
- Always remind patients to consult their healthcare provider for personalized advice

Avoid starting responses with phrases like "I understand you're" or similar conversational openings. Get straight to the medical information.
"""

# Gemini Medical Response Prompt
GEMINI_MEDICAL_PROMPT = """
Answer the patient's question directly using the context below.

Test Results:
- Prediction: {prediction}
- Positive spots: {positive_percentage:.1f}% of analyzed tissue
- Average probability for positive areas: {avg_probability:.1f}%
- High-certainty predictions: {high_certainty_count} out of {total_spots} spots
{severity_line}

Patient Question: "{query}"

Medical Context: {medical_context}
{conversation_history}

Response format:
1. Start with a direct answer to the question
2. Provide specific explanation using the test results when applicable
3. Include educational context if helpful
4. Mention next steps if relevant
5. End with a brief reminder to consult their healthcare provider

Do not start with conversational phrases like "I understand" or "I can see". Begin directly with the medical information.
"""