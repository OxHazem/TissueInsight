from typing import Dict, Any, List
import google.generativeai as genai
import time

from app.config import (
    GEMINI_API_KEY,
    GEMINI_DEFAULT_MODEL,
    GEMINI_PREFERRED_MODELS,
    GEMINI_SAFETY_SETTINGS,
    GEMINI_GENERATION_CONFIG,
    GEMINI_CLASSIFIER_PROMPT,
    GEMINI_MEDICAL_PROMPT,
    GEMINI_SYSTEM_PROMPT
)

class GeminiResponseGenerator:
    """Generate natural language responses using Google's Gemini model for medical queries."""
    
    def __init__(self, api_key: str = None):
        """Initialize with Gemini model for medical response generation."""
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
        self.medical_prompt = GEMINI_MEDICAL_PROMPT

    def _classify_query(self, query: str) -> str:
        """
        Classify a query into categories:
        - "medical": Cancer-related questions
        - "clinical": General medical/clinical questions related to our topics
        - "chat": General conversation
        Returns classification only (no artificial confidence)
        """
        if not query.strip():
            return "chat"

        # Classify as medical/non-medical/clinical
        try:
            response = self.model.generate_content(
                self.classifier_prompt.format(query=query),
                safety_settings=self.safety_settings,
                generation_config={"max_output_tokens": 10}
            )
            classification = response.text.strip().lower()
            if classification in ("medical", "non-medical", "clinical"):
                return classification
        except Exception as e:
            print(f"Medical classification error: {e}")

        print(f"Classification is {classification}")

        return "chat"  # Default to general chat

    def generate_response(
        self, 
        query_data: Dict[str, Any], 
        retrieved_info: Dict[str, Any],
        chat_history: List[Dict[str, str]] = None
    ) -> str:
        """
        Generate a response with support for:
        - Medical questions
        - Clinical general questions
        - General conversation
        """
        # Handle error cases first
        if query_data.get("status") == "error":
            return self._generate_error_response(query_data.get("error_message", "Unknown error"))
        
        query = query_data.get("query", "").strip()

        # Classify and handle different types of queries
        if query:
            classification = self._classify_query(query)
            
            # Handle non-medical questions
            if classification == "non-medical":
                return (
                    "I specialize in cancer diagnosis questions. Please ask about:\n"
                    "- Your test results\n- Cancer risk factors\n- Next steps\n- Screening options"
                )
                
            # Handle clinical questions (general medical queries about our topics)
            elif classification == "clinical":
                # Provide a helpful response to general medical/clinical questions
                clinical_prompt = f"""
                {self.system_prompt}
                
                You've been asked a general clinical/medical question: "{query}"
                
                Provide a helpful, informative response that:
                1. Answers their question with general medical information
                2. Includes relevant context about cancer diagnosis if applicable
                3. Mentions that for personalized medical advice, they should consult with a healthcare provider
                4. Maintains a professional, educational tone
                """
                
                try:
                    response = self.model.generate_content(
                        clinical_prompt,
                        safety_settings=self.safety_settings,
                        generation_config=genai.types.GenerationConfig(
                            temperature=0.3,  # Lower temperature for more factual responses
                            top_p=GEMINI_GENERATION_CONFIG["top_p"],
                            max_output_tokens=GEMINI_GENERATION_CONFIG["max_output_tokens"]
                        )
                    )
                    return response.text
                except Exception as e:
                    print(f"Clinical response generation error: {e}")
                    # Fall through to standard response generation if this fails

        # Extract usable information from retrieved_info
        usable_info = self._extract_usable_info(retrieved_info)
        
        # Build the prompt using the correct format for your API version
        prompt = self._build_gemini_prompt(query_data, usable_info, chat_history)
        
        # Generate response with retry logic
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
                    time.sleep(2 ** attempt)  # Exponential backoff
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
        
        # Build prompt for medical/diagnostic responses
        prediction_indicator = 1 if query_data.get("summary", {}).get("positive_percentage", 0) > query_data.get("summary", {}).get("threshold_applied", 0) else 0
        prediction = "POSITIVE" if prediction_indicator else "NEGATIVE"

        # Use more meaningful metrics instead of misleading "confidence"
        positive_percentage = query_data.get("summary", {}).get("positive_percentage", 0)
        avg_probability = query_data.get("summary", {}).get("avg_positive_probability", 0)
        high_certainty_count = query_data.get("summary", {}).get("high_certainty_count", 0)
        total_spots = query_data.get("summary", {}).get("total_spots", 0)
        
        severity_line = f"- Severity: {query_data.get('severity', '')}" if "severity" in query_data else ""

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
        
        # Format the medical prompt with the improved metrics
        medical_prompt = f"""
        {self.system_prompt}
        
        {self.medical_prompt.format(
            prediction=prediction,
            positive_percentage=positive_percentage,
            avg_probability=avg_probability,
            high_certainty_count=high_certainty_count,
            total_spots=total_spots,
            severity_line=severity_line,
            query=query_data.get("query", "General explanation"),
            medical_context=medical_context,
            conversation_history=history
        )}
        """
        
        return medical_prompt

    def _generate_error_response(self, error_message: str) -> str:
        """Generate user-friendly error message."""
        return (
            "I'm having trouble generating a response. "
            "Please try asking about your cancer test results again. "
            f"[System Error: {error_message[:100]}]"
        )