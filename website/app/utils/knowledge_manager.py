import os
from typing import List, Dict, Any
import json
from app.rag.retriever import MedicalKnowledgeRetriever

def add_knowledge_entries(entries: List[Dict[str, str]]) -> bool:
    """
    Add new entries to the knowledge base.
    
    Args:
        entries: List of dictionaries containing text and metadata
    
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        retriever = MedicalKnowledgeRetriever()
        
        # Get existing documents and metadata
        existing_docs = retriever.documents
        existing_metadata = retriever.metadata
        
        # Add new entries
        for entry in entries:
            text = entry.get('text', '')
            metadata = entry.get('metadata', {})
            
            if text and metadata:
                existing_docs.append(text)
                existing_metadata.append(metadata)
        
        # Reinitialize the retriever with updated knowledge
        retriever.documents = existing_docs
        retriever.metadata = existing_metadata
        retriever._initialize_knowledge()
        retriever._save_knowledge_base()
        
        return True
    except Exception as e:
        print(f"Error adding knowledge entries: {str(e)}")
        return False

def list_knowledge_entries() -> List[Dict[str, Any]]:
    """List all entries in the knowledge base."""
    try:
        retriever = MedicalKnowledgeRetriever()
        entries = []
        
        for doc, meta in zip(retriever.documents, retriever.metadata):
            entries.append({
                'text': doc,
                'metadata': meta
            })
            
        return entries
    except Exception as e:
        print(f"Error listing knowledge entries: {str(e)}")
        return []

def test_retrieval(query: str) -> Dict[str, Any]:
    """
    Test the retrieval system with a query.
    
    Args:
        query: The query string to test
    
    Returns:
        Dict containing the retrieved information
    """
    try:
        retriever = MedicalKnowledgeRetriever()
        result = retriever.retrieve_information({'query': query})
        return result
    except Exception as e:
        print(f"Error testing retrieval: {str(e)}")
        return {}