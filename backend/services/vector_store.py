import chromadb


# Create a persistent ChromaDB client
client = chromadb.PersistentClient(path="vector_database")


# Create or access the documents collection
collection = client.get_or_create_collection(name="documents")


def get_collection():
    return collection


def add_document(
    document_id: str,
    embedding: list,
    text: str,
    metadata: dict,
):
    collection.add(
        ids=[document_id],
        embeddings=[embedding],
        documents=[text],
        metadatas=[metadata],
    )


def delete_document(document_id):
    collection.delete(ids=[document_id])
