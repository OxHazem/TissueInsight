from typing import Dict, Any, List, Tuple
import google.generativeai as genai
import os
import time

class GeminiResponseGenerator:
    """Generate natural language responses using Google's Gemini model."""
    
    def __init__(self, api_key: str = None):
        """Initialize with Gemini model."""
        self.api_key = api_key or "AIzaSyDzRouCeH1sTA40CzqMZinm4mbIltj8A7Y"
        if not self.api_key:
            raise ValueError("Gemini API key not provided")
            
        genai.configure(api_key=self.api_key)
        
        # Validate model availability and API key
        try:
            models = genai.list_models()
            available_models = [m.name for m in models]
            # print(f"Available models: {available_models}")
            
            # Choose the best available model
            if "models/gemini-1.5-pro" in available_models:
                self.model_name = "gemini-1.5-pro"
            elif "models/gemini-pro" in available_models:
                self.model_name = "gemini-pro"
            else:
                self.model_name = available_models[0] if available_models else "gemini-pro"
                
            print(f"Using model: {self.model_name}")
            self.model = genai.GenerativeModel(self.model_name)
        except Exception as e:
            print(f"Error initializing Gemini: {e}")
            # Fallback to default model
            self.model_name = "gemini-pro"
            self.model = genai.GenerativeModel(self.model_name)
            
        # Safety settings for content generation
        self.safety_settings = {
            'HARASSMENT': 'block_none',
            'HATE_SPEECH': 'block_none',
            'SEXUAL': 'block_none',
            'DANGEROUS': 'block_none'
        }
        
        # Medical classification system prompt
        self.classifier_prompt = """You are a medical query classifier. For each question, respond with exactly one word: 
        'medical' if about cancer diagnosis/treatment, or 'non-medical' otherwise.
        Question: {query}
        Answer:"""
        
        # Main system prompt template
        self.system_prompt = """You are an oncology specialist explaining cancer test results. Use this context:
        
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
                        temperature=0.3,
                        top_p=0.9,
                        max_output_tokens=500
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