from services.embedding_service import generate_embedding
from services.vector_store import get_collection


def search_documents(query: str, n_results: int = 5) -> list:
    """
    Search documents using semantic similarity.
    """

    collection = get_collection()

    # Generate embedding for the user's search query
    query_embedding = generate_embedding(query)

    # Search ChromaDB
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results,
    )

    documents = []

    # Convert ChromaDB response into a cleaner format
    if results["ids"] and results["ids"][0]:
        for i in range(len(results["ids"][0])):
            documents.append(
                {
                    "document_id": results["ids"][0][i],
                    "document_text": results["documents"][0][i],
                    "metadata": results["metadatas"][0][i],
                    "distance": results["distances"][0][i],
                }
            )

    return documents
