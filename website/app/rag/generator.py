from typing import Dict, Any, List
import re
import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

class ResponseGenerator:
    """Generate natural language responses based on model predictions and retrieved information."""
    
    def __init__(self):
        """Initialize with medical domain tuned model."""
        try:
            # First, try to use a medical-specific model - FLAN-T5-base has better medical knowledge than small
            self.model_name = "google/flan-t5-base"
            print(f"Loading model: {self.model_name}")
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            self.model = AutoModelForSeq2SeqLM.from_pretrained(self.model_name)
            print("Model loaded successfully.")
        except Exception as e:
            print(f"Error loading base model: {e}")
            # Fall back to small model if there are memory constraints
            self.model_name = "google/flan-t5-small"
            print(f"Falling back to smaller model: {self.model_name}")
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            self.model = AutoModelForSeq2SeqLM.from_pretrained(self.model_name)
        
        # Define medical keywords for filtering non-medical questions
        self.medical_keywords = [
            'cancer', 'tumor', 'gene', 'expression', 'biomarker', 'diagnosis', 'prognosis',
            'treatment', 'therapy', 'symptom', 'disease', 'patient', 'clinical', 'medical',
            'health', 'doctor', 'hospital', 'medicine', 'drug', 'pharmaceutical', 'biology',
            'genomic', 'oncology', 'pathology', 'screening', 'biopsy', 'remission', 'metastasis',
            'chemotherapy', 'radiation', 'surgery', 'cell', 'tissue', 'organ', 'immune', 'antibody',
            'mutation', 'malignant', 'benign', 'receptor', 'lymphocyte', 'marker', 'oncogene',
            'carcinoma', 'lymphoma', 'sarcoma', 'biopsy', 'histology', 'pathology'
        ]
        
    def is_medical_question(self, query: str) -> bool:
        """Determine if a query is medical in nature."""
        if not query:
            return True  # For initial responses after prediction
            
        query = query.lower()
        
        # Check for medical keywords
        for keyword in self.medical_keywords:
            if keyword in query:
                return True
                
        # Check for question about prediction results or test results
        if re.search(r'(prediction|result|test|analysis|diagnosis|what does (this|it) mean)', query):
            return True
            
        return False
        
    def generate_response(
        self, 
        query_data: Dict[str, Any], 
        retrieved_info: Dict[str, str],
        chat_history: List[Dict[str, str]] = None
    ) -> str:
        """
        Generate a natural language response using the LLM.
        
        Args:
            query_data: Current query information including prediction results if available
            retrieved_info: Retrieved relevant information
            chat_history: List of previous messages with 'role' and 'content' keys
        """
        # Check for error status
        if query_data.get("status") == "error":
            return self._generate_error_response(query_data.get("error_message", "Unknown error"))
        
        # Extract query if present
        query = query_data.get("query", "")
        
        # Check if this is a non-medical question
        if query and not self.is_medical_question(query):
            return (
                "I apologize, but I'm specialized in answering medical questions related to cancer "
                "diagnosis, gene expression analysis, and related medical topics. I'm not able to "
                "provide information or assistance on other subjects. Please feel free to ask any "
                "medical or health-related questions, particularly about cancer prediction or "
                "gene expression analysis, and I'll do my best to help you."
            )
        
        # Construct prompt for the model
        prompt_parts = []
        
        # Add conversation history in a condensed format
        if chat_history and len(chat_history) > 0:
            # Limit to most recent interactions to avoid token limit
            recent_history = chat_history[-4:] if len(chat_history) > 4 else chat_history
            history_text = "Previous conversation:\n"
            for msg in recent_history:
                role = "Patient" if msg["role"] == "user" else "Doctor"
                content = msg["content"]
                # Truncate long messages
                if len(content) > 150:
                    content = content[:147] + "..."
                history_text += f"{role}: {content}\n"
            prompt_parts.append(history_text)
        
        # Add prediction results in a structured way
        if "prediction" in query_data:
            is_positive = query_data.get("prediction", False)
            confidence = query_data.get("confidence", 0)
            
            prediction_text = "Test Results:\n"
            prediction_text += f"- Cancer Indicators: {'POSITIVE' if is_positive else 'NEGATIVE'}\n"
            prediction_text += f"- Confidence: {confidence}%\n"
            
            # Add any additional prediction details
            for key, value in query_data.items():
                if key not in ['query', 'prediction', 'confidence', 'context', 'status']:
                    prediction_text += f"- {key.replace('_', ' ').title()}: {value}\n"
            
            prompt_parts.append(prediction_text)
        
        # Add the current query
        if query:
            prompt_parts.append(f"Current Question: {query}")
            
        # Add retrieved medical information
        medical_info = "Medical Information:\n"
        if retrieved_info.get("result_info"):
            medical_info += f"- {retrieved_info['result_info']}\n"
        if retrieved_info.get("confidence_info"):
            medical_info += f"- {retrieved_info['confidence_info']}\n"
        if retrieved_info.get("general_advice"):
            medical_info += f"- {retrieved_info['general_advice']}\n"
        
        prompt_parts.append(medical_info)
            
        # Construct the final prompt
        prompt = "\n\n".join(prompt_parts)
        prompt += "\n\nTask: As a medical expert specializing in cancer genomics, provide a clear and accurate response that addresses the patient's question with reference to their test results. Use compassionate language and provide relevant medical context."
        
        try:
            # Generate response
            inputs = self.tokenizer(prompt, return_tensors="pt", max_length=768, truncation=True)
            
            outputs = self.model.generate(
                inputs.input_ids,
                max_length=512,
                min_length=100,
                temperature=0.7,
                do_sample=True,
                no_repeat_ngram_size=3,
                num_return_sequences=1
            )
            
            response = self.tokenizer.decode(outputs[0], skip_special_tokens=True)
            
            # Add disclaimer
            disclaimer = "\n\nIMPORTANT DISCLAIMER: This analysis is based on computational predictions and should not be considered a medical diagnosis. Please consult with healthcare professionals for proper medical advice and diagnosis."
            
            return response + disclaimer
            
        except Exception as e:
            print(f"Error generating response: {e}")
            return (
                "I apologize, but I encountered an issue while generating a response. "
                "Please try again with a more specific medical question related to your gene expression analysis results."
                + "\n\nIMPORTANT DISCLAIMER: This system provides informational content only and should not replace professional medical advice."
            )

    def _generate_error_response(self, error_message: str) -> str:
        """Generate a response for when an error occurs."""
        try:
            prompt = f"Generate a polite and clear error message explaining this issue: {error_message}"
            inputs = self.tokenizer(prompt, return_tensors="pt", max_length=256, truncation=True)
            
            outputs = self.model.generate(
                inputs.input_ids,
                max_length=200,
                temperature=0.7,
                do_sample=True
            )
            
            response = self.tokenizer.decode(outputs[0], skip_special_tokens=True)
            return response + "\n\nPlease try again or contact support if the issue persists."
        except Exception as e:
            print(f"Error generating error response: {e}")
            return f"An error occurred: {error_message}. Please try again or contact support if the issue persists."