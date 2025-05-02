from typing import Dict, Any, List, Tuple
import google.generativeai as genai
import os
import time

from app.config import (
    GEMINI_API_KEY,
    GEMINI_DEFAULT_MODEL,
    GEMINI_PREFERRED_MODELS,
    GEMINI_SAFETY_SETTINGS,
    GEMINI_GENERATION_CONFIG,
    GEMINI_CLASSIFIER_PROMPT,
    GEMINI_SYSTEM_PROMPT
)

class GeminiResponseGenerator:
    """Generate natural language responses using Google's Gemini model."""
    
    def __init__(self, api_key: str = None):
        """Initialize with Gemini model."""
        self.api_key = api_key or GEMINI_API_KEY
        if not self.api_key:
            raise ValueError("Gemini API key not provided")
            
        genai.configure(api_key=self.api_key)
        
        # Validate model availability and API key
        try:
            models = genai.list_models()
            available_models = [m.name for m in models]
            
            # Choose the best available model from preferred models
            self.model_name = GEMINI_DEFAULT_MODEL
            for model in GEMINI_PREFERRED_MODELS:
                if f"models/{model}" in available_models:
                    self.model_name = model
                    break
                
            print(f"Using model: {self.model_name}")
            self.model = genai.GenerativeModel(self.model_name)
        except Exception as e:
            print(f"Error initializing Gemini: {e}")
            # Fallback to default model
            self.model_name = GEMINI_DEFAULT_MODEL
            self.model = genai.GenerativeModel(self.model_name)
            
        # Safety settings for content generation
        self.safety_settings = GEMINI_SAFETY_SETTINGS
        
        # Prompt templates
        self.classifier_prompt = GEMINI_CLASSIFIER_PROMPT
        self.system_prompt = GEMINI_SYSTEM_PROMPT

    def _classify_query(self, query: str) -> Tuple[bool, float]:
        """Classify if a query is medical using Gemini."""
        if not query.strip():
            return True, 1.0
            
        try:
            response = self.model.generate_content(
                self.classifier_prompt.format(query=query),
                safety_settings=self.safety_settings
            )
            classification = response.text.strip().lower()
            is_medical = 'non-medical' not in classification
            # Use simple confidence based on response clarity
            confidence = 0.9 if response.text.strip() in ['medical', 'non-medical'] else 0.6
            return is_medical, confidence
        except Exception as e:
            print(f"Classification error: {e}")
            return True, 0.5  # Default to medical if classification fails

    def generate_response(
        self, 
        query_data: Dict[str, Any], 
        retrieved_info: Dict[str, Any],  # Changed from Dict[str, str] to handle complex structure
        chat_history: List[Dict[str, str]] = None
    ) -> str:  # Changed return type to just string for simplicity
        """
        Generate a response using Gemini.
        Returns response text.
        """
        # Error handling

        # print("QUERY DATA: ", query_data)

        if query_data.get("status") == "error":
            return self._generate_error_response(query_data.get("error_message", "Unknown error"))
        
        query = query_data.get("query", "").strip()

        # print(f"Query: {query}")
        
        # Only classify if there's an actual query
        if query:
            is_medical, confidence = self._classify_query(query)
            
            # Handle non-medical questions
            if not is_medical and confidence > 0.7:
                return (
                    "I specialize in cancer diagnosis questions. Please ask about:\n"
                    "- Your test results\n- Cancer risk factors\n- Next steps\n- Screening options"
                )
        
        # Extract usable information from retrieved_info
        usable_info = self._extract_usable_info(retrieved_info)
        
        # Build the prompt
        prompt = self._build_gemini_prompt(query_data, usable_info, chat_history)
        
        # Retry logic for API calls
        max_retries = 3
        for attempt in range(max_retries):
            try:
                response = self.model.generate_content(
                    prompt,
                    safety_settings=self.safety_settings,
                    generation_config=genai.types.GenerationConfig(
                        temperature=GEMINI_GENERATION_CONFIG["temperature"],
                        top_p=GEMINI_GENERATION_CONFIG["top_p"],
                        max_output_tokens=GEMINI_GENERATION_CONFIG["max_output_tokens"]
                    )
                )
                return response.text
                
            except Exception as e:
                print(f"Gemini API error (attempt {attempt+1}/{max_retries}): {e}")
                if attempt < max_retries - 1:
                    # Exponential backoff
                    wait_time = 2 ** attempt
                    print(f"Retrying in {wait_time} seconds...")
                    time.sleep(wait_time)
                else:
                    return self._generate_error_response(str(e))

    def _extract_usable_info(self, retrieved_info: Dict[str, Any]) -> Dict[str, str]:
        """Extract usable information from potentially complex retrieved_info structure."""
        usable_info = {}
        
        # Handle case where retrieved_info has primary_info, supporting_info structure
        if "primary_info" in retrieved_info:
            if isinstance(retrieved_info["primary_info"], dict) and "text" in retrieved_info["primary_info"]:
                usable_info["result_primary"] = retrieved_info["primary_info"]["text"]
                
            # Extract supporting info
            if "supporting_info" in retrieved_info and isinstance(retrieved_info["supporting_info"], list):
                for i, info in enumerate(retrieved_info["supporting_info"]):
                    if isinstance(info, dict) and "text" in info:
                        usable_info[f"result_supporting_{i+1}"] = info["text"]
                        
            # Extract next steps
            if "next_steps" in retrieved_info and isinstance(retrieved_info["next_steps"], list):
                usable_info["general_next_steps"] = "Next steps: " + ", ".join(retrieved_info["next_steps"])
                
        # Handle simple key-value pairs
        for key, value in retrieved_info.items():
            if isinstance(value, str):
                usable_info[key] = value
                
        return usable_info

    def _build_gemini_prompt(
        self,
        query_data: Dict[str, Any],
        retrieved_info: Dict[str, str],
        chat_history: List[Dict[str, str]] = None
    ) -> str:
        """Construct a structured prompt for Gemini."""
        # Prepare test results section
        prediction_indicator = 1 if query_data.get("summary", {}).get("positive_percentage", 0) > query_data.get("summary", {}).get("threshold_applied", 0) else 0
        prediction = "POSITIVE" if prediction_indicator else "NEGATIVE"

        confidence = query_data.get("summary", {}).get("positive_percentage", 0)
        severity_line = f"- Severity: {query_data.get('severity', '')}" if "severity" in query_data else ""

        print(f"Prediction: {prediction}, Confidence: {confidence}, Severity: {severity_line}")
        
        # Extract medical context
        medical_context_parts = [
            info for key, info in retrieved_info.items() 
            if info and (key.startswith(("result_", "confidence_", "general_")))
        ]
        medical_context = "\n".join(medical_context_parts) if medical_context_parts else "No specific medical context available."
        
        # Prepare conversation history
        history = ""
        if chat_history and len(chat_history) > 0:
            recent_history = chat_history[-min(2, len(chat_history)):]
            history = "Conversation Context:\n" + "\n".join(
                f"{msg.get('role', 'User').capitalize()}: {msg.get('content', '')[:100]}"
                for msg in recent_history
            )
        
        return self.system_prompt.format(
            prediction=prediction,
            confidence=confidence,
            severity_line=severity_line,
            query=query_data.get("query", "General explanation"),
            medical_context=medical_context,
            conversation_history=history
        )

    def _generate_error_response(self, error_message: str) -> str:
        """Generate user-friendly error message."""
        return (
            "I'm having trouble generating a response. "
            "Please try asking about your cancer test results again. "
            f"[System Error: {error_message[:100]}]"
        )