from typing import Dict, Any

class ResponseGenerator:
    """Generate natural language responses based on model predictions and retrieved information."""
    
    def generate_response(self, prediction_result: Dict[str, Any], 
                          retrieved_info: Dict[str, str]) -> str:
        """
        Generate a natural language response based on prediction results and retrieved information.
        
        Args:
            prediction_result: Dictionary containing prediction data
            retrieved_info: Dictionary containing retrieved medical information
            
        Returns:
            Formatted response string
        """
        if prediction_result.get("status") == "error":
            return self._generate_error_response(prediction_result.get("error_message", "Unknown error"))
        
        # Get prediction details
        prediction = prediction_result.get("prediction")
        confidence = prediction_result.get("confidence", 0)
        
        # Create response intro
        response_parts = []
        
        # Add prediction result
        if prediction is True:
            response_parts.append(f"Based on the gene expression data you provided, the model has detected patterns that may indicate cancer with {confidence:.1f}% confidence.")
        else:
            response_parts.append(f"Based on the gene expression data you provided, the model did not detect patterns typically associated with cancer. The confidence in this assessment is {confidence:.1f}%.")
        
        # Add retrieved information sections
        response_parts.append(retrieved_info.get("result_info", "").strip())
        response_parts.append(retrieved_info.get("confidence_info", "").strip())
        
        # Add disclaimer
        response_parts.append("\nIMPORTANT DISCLAIMER: This analysis is based on computational predictions and should not be considered a medical diagnosis. Please consult with healthcare professionals for proper medical advice and diagnosis.")
        
        # Add general advice
        response_parts.append("\nGeneral Advice:")
        response_parts.append(retrieved_info.get("general_advice", "").strip())
        
        # Combine all parts
        return "\n\n".join(response_parts)
    
    def _generate_error_response(self, error_message: str) -> str:
        """Generate a response for when an error occurs."""
        return f"I encountered an error while processing your gene expression data: {error_message}\n\nPlease ensure your CSV file contains properly formatted gene expression data and try again."