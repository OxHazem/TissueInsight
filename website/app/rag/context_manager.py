from typing import Dict, List, Optional, Any
import time

class ConversationContext:
    """Manage conversation context and history."""
    
    def __init__(self):
        self.history = []
        self.prediction_results = None
        self.last_file_upload = None
        self.user_info = {}
    
    def add_message(self, role: str, content: str):
        """Add a message to the conversation history."""
        self.history.append({
            "role": role,
            "content": content,
            "timestamp": time.time()
        })
    
    def store_prediction_results(self, results: Dict[str, Any]):
        """Store prediction results for reference in the conversation."""
        self.prediction_results = results
        self.last_file_upload = time.time()
    
    def get_recent_history(self, messages: int = 5) -> List[Dict[str, Any]]:
        """Get the most recent messages from history."""
        return self.history[-messages:] if len(self.history) > 0 else []
    
    def has_recent_prediction(self, max_age_seconds: int = 300) -> bool:
        """Check if there's a recent prediction to reference in the conversation."""
        if not self.last_file_upload:
            return False
        
        age = time.time() - self.last_file_upload
        return age <= max_age_seconds