import os

from services.vector_store import get_collection, delete_document


def get_all_documents(user_id: str):
    collection = get_collection()

    results = collection.get(
        where={"user_id": user_id},
        include=["metadatas"],
    )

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


def get_documents_by_category(category: str, user_id: str):
    collection = get_collection()

    results = collection.get(
        where={
            "$and": [
                {"category": category},
                {"user_id": user_id},
            ]
        },
        include=["metadatas"],
    )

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


def delete_document_by_id(document_id: str, user_id: str):
    collection = get_collection()

    # Get only this user's document
    result = collection.get(
        ids=[document_id],
        where={"user_id": user_id},
        include=["metadatas"],
    )

    # Check whether the document exists for this user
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


def get_document_by_id(document_id: str, user_id: str):
    collection = get_collection()

    results = collection.get(
        ids=[document_id],
        where={"user_id": user_id},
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


def find_document_by_filename(filename: str, user_id: str):
    collection = get_collection()

    results = collection.get(
        where={
            "$and": [
                {"filename": filename},
                {"user_id": user_id},
            ]
        },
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


def move_document_to_category(
    document_id: str,
    new_category: str,
    user_id: str,
):
    collection = get_collection()

    # Get the document
    result = collection.get(
        ids=[document_id],
        where={"user_id": user_id},
        include=["metadatas"],
    )

    if not result["ids"]:
        return {
            "success": False,
            "message": "Document not found",
        }

    metadata = result["metadatas"][0]
    old_path = metadata.get("organized_path")
    filename = metadata.get("filename")

    # Create the new category folder
    new_category_dir = os.path.join("organized_documents", new_category)
    os.makedirs(new_category_dir, exist_ok=True)

    # Define the new file path
    new_path = os.path.join(new_category_dir, filename)

    # Move the physical file
    if old_path and os.path.exists(old_path):
        os.replace(old_path, new_path)

    # Update metadata
    metadata["category"] = new_category
    metadata["organized_path"] = new_path

    # Update the document in ChromaDB
    collection.update(
        ids=[document_id],
        metadatas=[metadata],
    )

    return {
        "success": True,
        "message": "Document moved successfully",
        "document_id": document_id,
        "category": new_category,
        "organized_path": new_path,
    }
