import argparse
from app.rag.retriever import MedicalKnowledgeRetriever
from app.rag.generator import ResponseGenerator
from app.utils.knowledge_manager import add_knowledge_entries, list_knowledge_entries, test_retrieval

def main():
    parser = argparse.ArgumentParser(description='Test the RAG system')
    parser.add_argument('--mode', choices=['add', 'list', 'test'], required=True,
                      help='Operation mode: add new entries, list entries, or test retrieval')
    parser.add_argument('--query', help='Query for testing retrieval')
    parser.add_argument('--text', help='Text content for new knowledge entry')
    parser.add_argument('--type', help='Type of knowledge entry (e.g., positive_result, methodology)')
    
    args = parser.parse_args()
    
    if args.mode == 'add' and args.text and args.type:
        entry = [{
            'text': args.text,
            'metadata': {'type': args.type}
        }]
        success = add_knowledge_entries(entry)
        print(f"Added entry: {'success' if success else 'failed'}")
        
    elif args.mode == 'list':
        entries = list_knowledge_entries()
        print("\nKnowledge Base Entries:")
        for i, entry in enumerate(entries, 1):
            print(f"\n{i}. Type: {entry['metadata'].get('type', 'unknown')}")
            print(f"   Text: {entry['text']}")
            
    elif args.mode == 'test' and args.query:
        retriever = MedicalKnowledgeRetriever()
        generator = ResponseGenerator()
        
        # Test retrieval
        print("\nRetrieving information...")
        retrieved_info = test_retrieval(args.query)
        
        # Test generation
        print("\nGenerating response...")
        response = generator.generate_response(
            {'query': args.query},
            retrieved_info
        )
        
        print("\nGenerated Response:")
        print("-" * 80)
        print(response)
        print("-" * 80)
    
    else:
        parser.print_help()

if __name__ == '__main__':
    main()