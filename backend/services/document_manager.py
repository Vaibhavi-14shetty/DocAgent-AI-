import os

from services.vector_store import get_collection, delete_document


def get_all_documents():
    collection = get_collection()

    results = collection.get(include=["metadatas"])

    documents = []

    for index, document_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        documents.append(
            {
                "document_id": document_id,
                "filename": metadata.get("filename"),
                "category": metadata.get("category"),
                "document_type": metadata.get("document_type"),
                "organized_path": metadata.get("organized_path"),
            }
        )

    return documents


def get_documents_by_category(category: str):
    collection = get_collection()

    results = collection.get(where={"category": category}, include=["metadatas"])

    documents = []

    for index, document_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        documents.append(
            {
                "document_id": document_id,
                "filename": metadata.get("filename"),
                "category": metadata.get("category"),
                "document_type": metadata.get("document_type"),
                "organized_path": metadata.get("organized_path"),
            }
        )

    return documents


def delete_document_by_id(document_id: str):
    collection = get_collection()

    # Get document metadata before deleting it
    result = collection.get(
        ids=[document_id],
        include=["metadatas"],
    )

    # Check whether the document exists
    if not result["ids"]:
        return {
            "success": False,
            "message": "Document not found",
        }

    metadata = result["metadatas"][0]
    organized_path = metadata.get("organized_path")

    # Delete the actual organized file
    if organized_path and os.path.exists(organized_path):
        os.remove(organized_path)

    # Delete document from ChromaDB
    delete_document(document_id)

    return {
        "success": True,
        "message": "Document deleted successfully",
        "document_id": document_id,
    }


def get_document_by_id(document_id: str):
    collection = get_collection()

    results = collection.get(
        ids=[document_id],
        include=["metadatas"],
    )

    if not results["ids"]:
        return None

    metadata = results["metadatas"][0]

    return {
        "document_id": results["ids"][0],
        "filename": metadata.get("filename"),
        "organized_path": metadata.get("organized_path"),
    }


def find_document_by_filename(filename: str):
    collection = get_collection()

    results = collection.get(
        where={"filename": filename},
        include=["metadatas"],
    )

    if not results["ids"]:
        return None

    metadata = results["metadatas"][0]

    return {
        "document_id": results["ids"][0],
        "filename": metadata.get("filename"),
        "category": metadata.get("category"),
        "document_type": metadata.get("document_type"),
    }
