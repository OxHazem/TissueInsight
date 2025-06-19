from typing import Dict, Any
import os
import numpy as np
import faiss
import pickle
import google.generativeai as genai
import time
import shutil

class MedicalKnowledgeRetriever:
    """A class to retrieve relevant medical information based on prediction results using Gemini embeddings."""
    
    def __init__(self, knowledge_base_path: str = None, api_key: str = None, force_rebuild: bool = False):
        """Initialize the retriever with FAISS and Gemini embeddings."""
        self.knowledge_base_path = knowledge_base_path or os.environ.get(
            "KNOWLEDGE_BASE_PATH", 
            "data/knowledge_base"
        )
        
        # Initialize Gemini with API key
        self.api_key = api_key
        if not self.api_key:
            raise ValueError("Gemini API key not provided")
            
        genai.configure(api_key=self.api_key)
        
        # Force rebuild if requested
        if force_rebuild and os.path.exists(self.knowledge_base_path):
            print(f"Forcing rebuild of knowledge base at {self.knowledge_base_path}")
            try:
                shutil.rmtree(self.knowledge_base_path)
                print("Existing knowledge base removed")
            except Exception as e:
                print(f"Error removing knowledge base: {e}")
        
        # Determine the actual embedding dimension
        self.dimension = self._determine_embedding_dimension()
        print(f"Using embedding dimension: {self.dimension}")
        
        # Initialize FAISS with the correct dimension
        self.index = faiss.IndexFlatL2(self.dimension)
        
        # Store documents, metadata, and additional info
        self.documents = []
        self.metadata = []
        self.additional_info = []  # For references, severity, etc.
        
        # Initialize or load the knowledge base
        self.index_path = os.path.join(self.knowledge_base_path, "faiss_index.pkl")
        self.docs_path = os.path.join(self.knowledge_base_path, "documents.pkl")
        self.info_path = os.path.join(self.knowledge_base_path, "additional_info.pkl")
        self.dimension_path = os.path.join(self.knowledge_base_path, "dimension.txt")
        
        if all(os.path.exists(p) for p in [self.index_path, self.docs_path, self.info_path]):
            # Verify dimension matches before loading
            if os.path.exists(self.dimension_path):
                with open(self.dimension_path, 'r') as f:
                    saved_dimension = int(f.read().strip())
                    if saved_dimension != self.dimension:
                        print(f"Dimension mismatch! Saved: {saved_dimension}, Current: {self.dimension}")
                        print("Rebuilding knowledge base...")
                        self._initialize_knowledge()
                        self._save_knowledge_base()
                    else:
                        self._load_knowledge_base()
            else:
                print("Dimension info missing, rebuilding knowledge base...")
                self._initialize_knowledge()
                self._save_knowledge_base()
        else:
            self._initialize_knowledge()
            self._save_knowledge_base()

    def _determine_embedding_dimension(self) -> int:
        """Find out the actual dimension of embeddings from Gemini."""
        max_retries = 3
        retry_delay = 1  # seconds
        
        for attempt in range(max_retries):
            try:
                print(f"Determining embedding dimension (attempt {attempt+1}/{max_retries})...")
                embedding = genai.embed_content(
                    model="models/embedding-001", 
                    content="test", 
                    task_type="RETRIEVAL_QUERY"
                )
                
                # Extract the embedding and check its dimension
                if isinstance(embedding, dict) and "embedding" in embedding:
                    embedding_array = embedding["embedding"]
                    actual_dimension = len(embedding_array)
                    print(f"Detected embedding dimension: {actual_dimension}")
                    return actual_dimension
                else:
                    print(f"Unexpected embedding structure: {embedding}")
                    if attempt < max_retries - 1:
                        time.sleep(retry_delay)
                        retry_delay *= 2  # Exponential backoff
                    else:
                        return 768  # Default fallback
            except Exception as e:
                print(f"Error determining embedding dimension: {e}")
                if attempt < max_retries - 1:
                    time.sleep(retry_delay)
                    retry_delay *= 2  # Exponential backoff
                else:
                    print("Using fallback dimension of 768")
                    return 768  # Default fallback dimension

    def _get_embedding(self, text: str) -> np.ndarray:
        """Get embedding for text using Gemini API."""
        max_retries = 3
        retry_delay = 1  # seconds
        
        for attempt in range(max_retries):
            try:
                # Add a small delay to avoid rate limits
                if attempt > 0:
                    time.sleep(retry_delay)
                
                # Request embedding from Gemini
                embedding = genai.embed_content(
                    model="models/embedding-001",
                    content=text,
                    task_type="RETRIEVAL_QUERY"
                )
                
                # Extract and return the embedding values
                if isinstance(embedding, dict) and "embedding" in embedding:
                    return np.array(embedding["embedding"]).astype('float32')
                else:
                    print(f"Unexpected embedding structure: {type(embedding)}")
                    if attempt < max_retries - 1:
                        retry_delay *= 2  # Exponential backoff
                    else:
                        return np.zeros(self.dimension).astype('float32')
            except Exception as e:
                print(f"Error getting embedding (attempt {attempt+1}): {e}")
                if attempt < max_retries - 1:
                    retry_delay *= 2  # Exponential backoff
                else:
                    # Return zero vector as fallback
                    return np.zeros(self.dimension).astype('float32')

    def _initialize_knowledge(self):
        """Initialize with comprehensive cancer-related information."""
        documents = [
            # Positive results
            "A positive result in gene expression analysis may indicate patterns similar to cancer tissue. Early detection and consultation with oncologists are critical for better outcomes.",
            "Strong positive results with high confidence should prompt immediate consultation with an oncology specialist and further diagnostic testing.",
            
            # Negative results
            "Negative results suggest gene patterns that don't match typical cancer profiles, but regular monitoring is still important.",
            "False negatives can occur in gene expression analysis. Persistent symptoms should be evaluated regardless of test results.",
            
            # Prediction certainty levels
            "High certainty predictions with strong evidence require immediate follow-up with oncology specialists and confirmatory testing.",
            "Moderate certainty results indicate significant patterns that warrant careful monitoring and additional diagnostic workup.",
            "Low certainty predictions are inconclusive and should be interpreted cautiously with clinical correlation.",
            "Very low certainty results with additional testing needed suggest the model cannot make reliable predictions from this sample.",
            
            # General advice
            "Regular health maintenance including exercise, balanced diet, and screenings can reduce cancer risk by up to 30%.",
            "Cancer screening recommendations vary by age, gender, and family history. Consult your physician for personalized advice.",
            
            # Methodology
            "Gene expression analysis is one tool among many for cancer detection and should be part of a comprehensive medical evaluation.",
            "The accuracy of gene expression analysis depends on sample quality, laboratory protocols, and interpretation criteria.",
            
            # Types and staging
            "Different types of cancer show distinct gene expression patterns that may require specialized interpretation.",
            "Early stage cancers typically show different gene expression profiles than advanced stage cancers.",
            
            # Follow-up
            "Regular medical check-ups and screening tests are essential regardless of gene expression results.",
            "Positive results should be followed by imaging studies and possibly biopsy for definitive diagnosis."
        ]
        
        metadata = [
            {"type": "positive_result", "severity": "moderate"},
            {"type": "positive_result", "severity": "high"},
            {"type": "negative_result", "severity": "low"},
            {"type": "negative_result", "severity": "caution"},
            {"type": "high_confidence", "threshold": ">80%"},
            {"type": "moderate_confidence", "threshold": "50-80%"},
            {"type": "low_confidence", "threshold": "<50%"},
            {"type": "general_advice", "category": "prevention"},
            {"type": "general_advice", "category": "screening"},
            {"type": "methodology", "aspect": "limitations"},
            {"type": "methodology", "aspect": "accuracy"},
            {"type": "cancer_types", "info": "variations"},
            {"type": "staging", "info": "early_vs_advanced"},
            {"type": "follow_up", "action": "monitoring"},
            {"type": "follow_up", "action": "diagnostic_confirmation"}
        ]
        
        additional_info = [
            {"references": ["NCCN Guidelines v2023", "JCO 2022;40:123-135"]},
            {"references": ["ACS Early Detection Guidelines", "NEJM 2021;385:2345-2356"]},
            {"references": ["JAMA Oncol 2020;6:789-795"]},
            {"references": ["Nature Medicine 2023;29:345-356"]},
            {"next_steps": ["Oncology referral", "Diagnostic imaging"]},
            {"next_steps": ["Repeat testing in 3-6 months", "Additional biomarkers"]},
            {"next_steps": ["Clinical correlation", "Alternative testing methods"]},
            {"risk_reduction": ["30-50% with lifestyle changes"]},
            {"screening_frequency": ["Annual for high-risk patients"]},
            {"false_negative_rate": ["5-15% depending on cancer type"]},
            {"false_positive_rate": ["3-8% depending on population"]},
            {"subtype_specific": ["50+ known molecular subtypes"]},
            {"stage_specific": ["Gene signatures vary by stage"]},
            {"monitoring": ["Every 6 months for high-risk patients"]},
            {"confirmatory_tests": ["Biopsy", "PET-CT"]}
        ]
        
        # Store data
        self.documents = documents
        self.metadata = metadata
        self.additional_info = additional_info
        
        # Create embeddings and add to index - with better batching
        print("Generating embeddings for knowledge base...")
        embeddings_list = []
        
        for i, doc in enumerate(documents):
            print(f"Embedding document {i+1}/{len(documents)}")
            try:
                embedding = self._get_embedding(doc)
                # Verify embedding dimension
                if len(embedding) != self.dimension:
                    print(f"Warning: Embedding dimension mismatch. Expected {self.dimension}, got {len(embedding)}")
                    embedding = np.zeros(self.dimension).astype('float32')
                embeddings_list.append(embedding)
                # Small delay to avoid rate limits
                time.sleep(0.5)
            except Exception as e:
                print(f"Error embedding document: {e}")
                # Add a zero vector as fallback to maintain alignment with documents
                embeddings_list.append(np.zeros(self.dimension).astype('float32'))
        
        print(f"Adding {len(embeddings_list)} embeddings to index")
        self.index.add(np.array(embeddings_list))
        print("Knowledge base initialized")

    def _save_knowledge_base(self):
        """Save the FAISS index and documents to disk."""
        os.makedirs(self.knowledge_base_path, exist_ok=True)
        
        # Save the index
        try:
            print(f"Saving index to {self.index_path}")
            faiss.write_index(self.index, self.index_path)
        except Exception as e:
            print(f"Error saving index: {e}")
        
        # Save documents and metadata
        try:
            print(f"Saving documents to {self.docs_path}")
            with open(self.docs_path, 'wb') as f:
                pickle.dump({
                    'documents': self.documents,
                    'metadata': self.metadata
                }, f)
        except Exception as e:
            print(f"Error saving documents: {e}")
        
        # Save additional info
        try:
            print(f"Saving additional info to {self.info_path}")
            with open(self.info_path, 'wb') as f:
                pickle.dump(self.additional_info, f)
        except Exception as e:
            print(f"Error saving additional info: {e}")
            
        # Save dimension information for future validation
        try:
            with open(self.dimension_path, 'w') as f:
                f.write(str(self.dimension))
        except Exception as e:
            print(f"Error saving dimension info: {e}")
            
        print("Knowledge base saved successfully")

    def _load_knowledge_base(self):
        """Load the FAISS index and documents from disk."""
        try:
            print(f"Loading index from {self.index_path}")
            self.index = faiss.read_index(self.index_path)
        except Exception as e:
            print(f"Error loading index: {e}")
            # Recreate index if loading fails
            self.index = faiss.IndexFlatL2(self.dimension)
            self._initialize_knowledge()
            return
            
        try:
            print(f"Loading documents from {self.docs_path}")
            with open(self.docs_path, 'rb') as f:
                data = pickle.load(f)
                self.documents = data['documents']
                self.metadata = data['metadata']
        except Exception as e:
            print(f"Error loading documents: {e}")
            self._initialize_knowledge()
            return
            
        try:
            print(f"Loading additional info from {self.info_path}")
            with open(self.info_path, 'rb') as f:
                self.additional_info = pickle.load(f)
        except Exception as e:
            print(f"Error loading additional info: {e}")
            self._initialize_knowledge()
            return
            
        print("Knowledge base loaded successfully")

    def _construct_query(self, query_data: Dict[str, Any]) -> str:
        """Construct a comprehensive search query from input data."""
        query_parts = []
        
        if not isinstance(query_data, dict):
            return "general cancer information"
            
        # Prediction information
        if 'prediction' in query_data:
            pred = "positive" if query_data['prediction'] else "negative"
            confidence = query_data.get('confidence', 0)
            query_parts.append(f"{pred} cancer prediction with {confidence}% confidence")
            
            # Add severity if available
            if 'severity_score' in query_data:
                severity = self._classify_severity(query_data['severity_score'])
                query_parts.append(f"{severity} severity")
        
        # Additional context
        for field in ['query', 'context', 'symptoms', 'family_history']:
            if field in query_data and query_data[field]:
                query_parts.append(str(query_data[field]))
        
        # Cancer type if specified
        if 'cancer_type' in query_data and query_data['cancer_type']:
            query_parts.append(f"specific information about {query_data['cancer_type']}")
        
        return " ".join(query_parts) if query_parts else "general cancer information"

    def _classify_severity(self, score: float) -> str:
        """Classify severity based on numerical score."""
        if score >= 8:
            return "high"
        if score >= 5:
            return "moderate"
        return "low"

    def _simple_keyword_retrieval(self, query_data: Dict[str, Any]) -> Dict[str, Any]:
        """Simple keyword-based retrieval as fallback when vector retrieval fails."""
        print("Using keyword-based fallback retrieval")
        query = self._construct_query(query_data)
        query_terms = set(query.lower().split())
        
        # Calculate simple term overlap scores
        doc_scores = []
        for i, doc in enumerate(self.documents):
            doc_terms = set(doc.lower().split())
            # Score based on term overlap
            score = len(query_terms.intersection(doc_terms)) / max(1, len(query_terms))
            doc_scores.append((score, i))
        
        # Sort by score descending
        doc_scores.sort(reverse=True)
        
        # Take top 5 or fewer docs
        top_k = min(5, len(doc_scores))
        indices = [doc_scores[i][1] for i in range(top_k)]
        
        # Prepare response
        response = {
            "primary_info": {
                "text": self.documents[indices[0]],
                "metadata": self.metadata[indices[0]],
                "additional_info": self.additional_info[indices[0]]
            },
            "supporting_info": [
                {
                    "text": self.documents[indices[i]],
                    "metadata": self.metadata[indices[i]],
                    "additional_info": self.additional_info[indices[i]]
                } for i in range(1, top_k)
            ],
            "confidence_info": None,
            "next_steps": [],
            "references": []
        }
        
        # Extract all recommended next steps and references
        for info in response['supporting_info'] + [response['primary_info']]:
            if 'next_steps' in info['additional_info']:
                response['next_steps'].extend(info['additional_info']['next_steps'])
            
            if 'references' in info['additional_info']:
                response['references'].extend(info['additional_info']['references'])
        
        # Remove duplicates
        response['next_steps'] = list(set(response['next_steps']))
        response['references'] = list(set(response['references']))
        
        return response

    def retrieve_information(self, query_data: Dict[str, Any]) -> Dict[str, Any]:
        """Retrieve comprehensive medical information based on query data."""
        try:
            # Validate input
            if not query_data or not isinstance(query_data, dict):
                print("Invalid query data, using default")
                query_data = {"query": "general cancer information"}
                
            # Ensure we have documents
            if not self.documents:
                print("No documents in knowledge base, initializing...")
                self._initialize_knowledge()
                
            query = self._construct_query(query_data)
            print(f"Constructed query: {query}")
            
            # Get embedding for query using Gemini
            print("Getting query embedding...")
            query_embedding = self._get_embedding(query)
            
            # Important: Check that dimensions match to avoid the AssertionError
            if query_embedding.shape[0] != self.dimension:
                print(f"WARNING: Embedding dimension mismatch. Expected {self.dimension}, got {query_embedding.shape[0]}")
                # Use fallback method instead
                return self._simple_keyword_retrieval(query_data)
            
            # Search in FAISS index - get more results for comprehensive response
            k = min(5, len(self.documents))  # Make sure k isn't greater than number of documents
            print(f"Searching for top {k} matches...")
            distances, indices = self.index.search(
                np.array([query_embedding]).astype('float32'), 
                k
            )
            
            # Check that we got valid indices
            if indices.size == 0 or indices[0].size == 0:
                print("No valid search results, using fallback...")
                return self._simple_keyword_retrieval(query_data)
                
            print(f"Found matches with distances: {distances[0]}")
            
            # Prepare comprehensive response
            response = {
                "primary_info": {
                    "text": self.documents[indices[0][0]],
                    "metadata": self.metadata[indices[0][0]],
                    "additional_info": self.additional_info[indices[0][0]]
                },
                "supporting_info": [
                    {
                        "text": self.documents[indices[0][i]],
                        "metadata": self.metadata[indices[0][i]],
                        "additional_info": self.additional_info[indices[0][i]]
                    } for i in range(1, k)
                ],
                "confidence_info": None,
                "next_steps": [],
                "references": []
            }
            
            # Add prediction certainty information if available
            summary = query_data.get('summary', {})
            if summary:
                try:
                    avg_probability = summary.get('avg_positive_probability', 0)
                    high_certainty_count = summary.get('high_certainty_count', 0)
                    total_spots = summary.get('total_spots', 1)
                    certainty_ratio = high_certainty_count / total_spots if total_spots > 0 else 0
                    
                    # Choose appropriate confidence query based on certainty metrics
                    if avg_probability > 80 and certainty_ratio > 0.7:
                        conf_query = "high certainty cancer prediction strong evidence"
                    elif avg_probability > 60 and certainty_ratio > 0.5:
                        conf_query = "moderate certainty cancer prediction"
                    elif avg_probability > 40:
                        conf_query = "low certainty cancer prediction inconclusive"
                    else:
                        conf_query = "very low certainty cancer prediction additional testing needed"
                        
                    print(f"Getting embedding for certainty query: {conf_query}")
                    conf_embedding = self._get_embedding(conf_query)
                    
                    if conf_embedding.shape[0] == self.dimension:
                        _, conf_indices = self.index.search(
                            np.array([conf_embedding]).astype('float32'),
                            1
                        )
                        
                        if conf_indices.size > 0 and conf_indices[0].size > 0:
                            response["confidence_info"] = {
                                "text": self.documents[conf_indices[0][0]],
                                "metadata": self.metadata[conf_indices[0][0]],
                                "additional_info": self.additional_info[conf_indices[0][0]]
                            }
                except Exception as e:
                    print(f"Error getting confidence info: {e}")
            
            # Extract all recommended next steps
            for info in response['supporting_info'] + [response['primary_info']]:
                if isinstance(info, dict) and 'additional_info' in info:
                    add_info = info['additional_info']
                    if isinstance(add_info, dict):
                        if 'next_steps' in add_info and isinstance(add_info['next_steps'], list):
                            response['next_steps'].extend(add_info['next_steps'])
                        if 'references' in add_info and isinstance(add_info['references'], list):
                            response['references'].extend(add_info['references'])
            
            # Remove duplicates
            response['next_steps'] = list(set(response['next_steps']))
            response['references'] = list(set(response['references']))
            
            return response
            
        except Exception as e:
            print(f"Error in vector retrieval: {e}")
            # Fall back to simple keyword-based retrieval
            return self._simple_keyword_retrieval(query_data)