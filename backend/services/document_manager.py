import os

from services.vector_store import get_collection, delete_document


def get_all_documents(user_id: str):
    collection = get_collection()

    results = collection.get(
        where={"user_id": user_id},
        include=["metadatas"],
    )

    documents = {}

    for index, record_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        # Get original document ID for chunked documents
        document_id = metadata.get(
            "parent_document_id",
            record_id,
        )

        # Add each original document only once
        if document_id not in documents:
            documents[document_id] = {
                "document_id": document_id,
                "filename": metadata.get("filename"),
                "category": metadata.get("category"),
                "document_type": metadata.get("document_type"),
                "organized_path": metadata.get("organized_path"),
            }

    return list(documents.values())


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

    documents = {}

    for index, record_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        document_id = metadata.get(
            "parent_document_id",
            record_id,
        )

        if document_id not in documents:
            documents[document_id] = {
                "document_id": document_id,
                "filename": metadata.get("filename"),
                "category": metadata.get("category"),
                "document_type": metadata.get("document_type"),
                "organized_path": metadata.get("organized_path"),
            }

    return list(documents.values())


def delete_document_by_id(document_id: str, user_id: str):
    collection = get_collection()

    # Find all records belonging to this user
    results = collection.get(
        where={"user_id": user_id},
        include=["metadatas"],
    )

    document_metadata = None

    for index, record_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        parent_id = metadata.get("parent_document_id", record_id)

        if parent_id == document_id:
            document_metadata = metadata
            break

    if document_metadata is None:
        return {
            "success": False,
            "message": "Document not found",
        }

    organized_path = document_metadata.get("organized_path")

    # Delete the actual organized file
    if organized_path and os.path.exists(organized_path):
        os.remove(organized_path)

    # Delete all chunks belonging to this document
    delete_document(document_id)

    return {
        "success": True,
        "message": "Document deleted successfully",
        "document_id": document_id,
    }


def get_document_by_id(document_id: str, user_id: str):
    collection = get_collection()

    # Find all records belonging to this user
    results = collection.get(
        where={"user_id": user_id},
        include=["metadatas"],
    )

    for index, record_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        parent_id = metadata.get("parent_document_id", record_id)

        if parent_id == document_id:
            return {
                "document_id": document_id,
                "filename": metadata.get("filename"),
                "organized_path": metadata.get("organized_path"),
            }

    return None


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
    record_id = results["ids"][0]

    document_id = metadata.get(
        "parent_document_id",
        record_id,
    )

    return {
        "document_id": document_id,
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

    # Find all records belonging to this user
    results = collection.get(
        where={"user_id": user_id},
        include=["metadatas"],
    )

    matching_ids = []
    matching_metadatas = []

    for index, record_id in enumerate(results["ids"]):
        metadata = results["metadatas"][index]

        parent_id = metadata.get("parent_document_id", record_id)

        if parent_id == document_id:
            matching_ids.append(record_id)
            matching_metadatas.append(metadata)

    if not matching_ids:
        return {
            "success": False,
            "message": "Document not found",
        }

    # Get original document metadata
    metadata = matching_metadatas[0]
    old_path = metadata.get("organized_path")
    filename = metadata.get("filename")

    # Create the new category folder
    new_category_dir = os.path.join(
        "organized_documents",
        new_category,
    )
    os.makedirs(new_category_dir, exist_ok=True)

    # Define new file path
    new_path = os.path.join(new_category_dir, filename)

    # Move the physical file
    if old_path and os.path.exists(old_path):
        os.replace(old_path, new_path)

    # Update metadata for every chunk
    for chunk_metadata in matching_metadatas:
        chunk_metadata["category"] = new_category
        chunk_metadata["organized_path"] = new_path

    collection.update(
        ids=matching_ids,
        metadatas=matching_metadatas,
    )

    return {
        "success": True,
        "message": "Document moved successfully",
        "document_id": document_id,
        "category": new_category,
        "organized_path": new_path,
    }
