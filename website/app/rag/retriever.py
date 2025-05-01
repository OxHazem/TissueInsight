from typing import List, Dict, Any, Optional
import os
import numpy as np
import faiss
import pickle
from sentence_transformers import SentenceTransformer

class MedicalKnowledgeRetriever:
    """A class to retrieve relevant medical information based on prediction results."""
    
    def __init__(self, knowledge_base_path: str = None):
        """Initialize the retriever with FAISS and SBERT embeddings."""
        self.knowledge_base_path = knowledge_base_path or os.environ.get(
            "KNOWLEDGE_BASE_PATH", 
            "data/knowledge_base"
        )
        
        # Initialize sentence transformer model
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        
        # Initialize FAISS index
        self.dimension = 384  # all-MiniLM-L6-v2 embedding dimension
        self.index = faiss.IndexFlatL2(self.dimension)
        
        # Store documents and their metadata
        self.documents = []
        self.metadata = []
        
        # Initialize or load the knowledge base
        self.index_path = os.path.join(self.knowledge_base_path, "faiss_index.pkl")
        self.docs_path = os.path.join(self.knowledge_base_path, "documents.pkl")
        
        if os.path.exists(self.index_path) and os.path.exists(self.docs_path):
            self._load_knowledge_base()
        else:
            self._initialize_knowledge()
            self._save_knowledge_base()

    def _initialize_knowledge(self):
        """Initialize with basic cancer-related information."""
        documents = [
            "A positive result in gene expression analysis may indicate patterns similar to cancer tissue. Early detection and consultation with oncologists are critical for better outcomes.",
            "Negative results suggest gene patterns that don't match typical cancer profiles, but regular monitoring is still important.",
            "High confidence predictions are based on clear gene expression patterns but should be confirmed by healthcare professionals.",
            "Lower confidence results indicate less definitive gene patterns and require additional testing.",
            "Regular health maintenance including exercise, balanced diet, and screenings can reduce cancer risk.",
            "Gene expression analysis is one tool among many for cancer detection and should be part of a comprehensive medical evaluation.",
            "Different types of cancer show distinct gene expression patterns that may require specialized interpretation.",
            "Regular medical check-ups and screening tests are essential regardless of gene expression results."
        ]
        
        metadata = [
            {"type": "positive_result"},
            {"type": "negative_result"},
            {"type": "high_confidence"},
            {"type": "low_confidence"},
            {"type": "general_advice"},
            {"type": "methodology"},
            {"type": "cancer_types"},
            {"type": "screening"}
        ]
        
        # Store documents and metadata
        self.documents = documents
        self.metadata = metadata
        
        # Create embeddings and add to index
        embeddings = self.model.encode(documents)
        self.index.add(np.array(embeddings).astype('float32'))

    def _save_knowledge_base(self):
        """Save the FAISS index and documents to disk."""
        os.makedirs(self.knowledge_base_path, exist_ok=True)
        faiss.write_index(self.index, self.index_path)
        with open(self.docs_path, 'wb') as f:
            pickle.dump({
                'documents': self.documents,
                'metadata': self.metadata
            }, f)

    def _load_knowledge_base(self):
        """Load the FAISS index and documents from disk."""
        self.index = faiss.read_index(self.index_path)
        with open(self.docs_path, 'rb') as f:
            data = pickle.load(f)
            self.documents = data['documents']
            self.metadata = data['metadata']

    def retrieve_information(self, query_data: Dict[str, Any]) -> Dict[str, str]:
        """Retrieve relevant medical information based on query data."""
        # Construct query based on available information
        query_parts = []
        
        if isinstance(query_data, dict):
            # Handle prediction results
            if 'prediction' in query_data:
                prediction = query_data.get('prediction')
                confidence = query_data.get('confidence', 0)
                query_parts.append(
                    f"{'positive' if prediction else 'negative'} cancer prediction "
                    f"with {confidence}% confidence"
                )
            
            # Handle direct queries
            if 'query' in query_data:
                query_parts.append(query_data['query'])
            
            # Handle context
            if 'context' in query_data:
                query_parts.append(query_data['context'])

        query = " ".join(query_parts) if query_parts else "general cancer information"
        
        # Get embedding for query
        query_embedding = self.model.encode([query])[0]
        
        # Search in FAISS index
        k = 3  # Number of results to retrieve
        distances, indices = self.index.search(
            np.array([query_embedding]).astype('float32'), 
            k
        )
        
        # Prepare response
        retrieved_info = {
            "result_info": self.documents[indices[0][0]],
            "confidence_info": "",
            "general_advice": ""
        }
        
        # Add confidence-specific information if relevant
        if 'confidence' in query_data:
            confidence = query_data.get('confidence', 0)
            confidence_query = "high confidence" if confidence > 70 else "low confidence"
            confidence_embedding = self.model.encode([confidence_query])[0]
            _, conf_indices = self.index.search(
                np.array([confidence_embedding]).astype('float32'),
                1
            )
            retrieved_info["confidence_info"] = self.documents[conf_indices[0][0]]
        
        # Always include general advice
        advice_embedding = self.model.encode(["general cancer prevention advice"])[0]
        _, advice_indices = self.index.search(
            np.array([advice_embedding]).astype('float32'),
            1
        )
        retrieved_info["general_advice"] = self.documents[advice_indices[0][0]]
        
        return retrieved_info