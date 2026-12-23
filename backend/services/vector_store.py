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


def add_document_chunks(
    document_id: str,
    chunks: list,
    embeddings: list,
    metadata: dict,
):
    if not chunks:
        raise ValueError("No text chunks available.")

    if len(chunks) != len(embeddings):
        raise ValueError("Chunks and embeddings count must match.")

    chunk_ids = [f"{document_id}_chunk_{index}" for index in range(len(chunks))]

    chunk_metadatas = []

    for index in range(len(chunks)):
        chunk_metadata = metadata.copy()
        chunk_metadata["parent_document_id"] = document_id
        chunk_metadata["chunk_index"] = index

        chunk_metadatas.append(chunk_metadata)

    collection.add(
        ids=chunk_ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=chunk_metadatas,
    )


def delete_document(document_id: str):
    # Find all chunks belonging to this document
    results = collection.get(
        where={"parent_document_id": document_id},
        include=["metadatas"],
    )

    chunk_ids = results["ids"]

    # Delete all chunks
    if chunk_ids:
        collection.delete(ids=chunk_ids)

    # Also support older, non-chunked documents
    collection.delete(ids=[document_id])
