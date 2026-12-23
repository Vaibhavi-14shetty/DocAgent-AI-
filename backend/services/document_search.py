import math
import re

from services.embedding_service import generate_embedding
from services.vector_store import get_collection


STOP_WORDS = {
    "the",
    "and",
    "for",
    "are",
    "was",
    "were",
    "with",
    "from",
    "that",
    "this",
    "have",
    "has",
    "had",
    "what",
    "which",
    "who",
    "where",
    "when",
    "how",
    "show",
    "find",
    "give",
    "me",
    "my",
    "is",
    "in",
    "of",
    "to",
    "a",
    "an",
    "on",
    "or",
    "by",
    "it",
    "be",
    "can",
    "do",
}


def extract_keywords(text: str) -> set:
    words = re.findall(r"[a-zA-Z0-9]+", text.lower())

    return {word for word in words if len(word) >= 3 and word not in STOP_WORDS}


def search_documents(
    query: str,
    user_id: str,
    n_results: int = 10,
    distance_threshold: float = 2.00,
) -> list:

    collection = get_collection()

    query = query.strip()

    if not query:
        return []

    normalized_query = query.lower()

    # STEP 1: Get only this user's stored records.
    stored_records = collection.get(
        where={"user_id": user_id},
        include=["documents", "metadatas"],
    )

    if not stored_records["ids"]:
        return []

    # STEP 2: Exact filename matching.
    filename_matches = {}

    for index, record_id in enumerate(stored_records["ids"]):
        metadata = stored_records["metadatas"][index] or {}
        filename = metadata.get("filename", "").lower()

        filename_without_extension = filename.rsplit(".", 1)[0]

        if normalized_query in filename_without_extension:
            document_id = metadata.get(
                "parent_document_id",
                record_id,
            )

            if document_id not in filename_matches:
                filename_matches[document_id] = {
                    "document_id": document_id,
                    "document_text": "",
                    "metadata": metadata,
                    "distance": 0.0,
                }

    if filename_matches:
        return list(filename_matches.values())

    # STEP 3: Extract meaningful query keywords.
    query_keywords = extract_keywords(query)

    if not query_keywords:
        return []

    # STEP 4: Combine text belonging to the same document.
    grouped_documents = {}

    for index, record_id in enumerate(stored_records["ids"]):
        metadata = stored_records["metadatas"][index] or {}
        document_text = stored_records["documents"][index] or ""

        document_id = metadata.get(
            "parent_document_id",
            record_id,
        )

        if document_id not in grouped_documents:
            grouped_documents[document_id] = {
                "document_id": document_id,
                "document_text": "",
                "metadata": metadata,
            }

        grouped_documents[document_id]["document_text"] += " " + document_text

    # STEP 5: Require meaningful keyword overlap.
    candidates = {}

    required_matches = max(
        1,
        math.ceil(len(query_keywords) * 0.5),
    )

    for document_id, document in grouped_documents.items():
        metadata = document["metadata"]

        searchable_text = " ".join(
            [
                document["document_text"],
                metadata.get("filename", ""),
                metadata.get("category", ""),
                metadata.get("document_type", ""),
            ]
        )

        document_keywords = extract_keywords(searchable_text)

        matched_keywords = query_keywords.intersection(document_keywords)

        if len(matched_keywords) >= required_matches:
            candidates[document_id] = {
                **document,
                "matched_keywords": len(matched_keywords),
                "distance": float("inf"),
            }

    if not candidates:
        return []

    # STEP 6: Use semantic similarity to rank relevant candidates.
    query_embedding = generate_embedding(query)

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=collection.count(),
        where={"user_id": user_id},
    )

    for index, record_id in enumerate(results["ids"][0]):
        metadata = results["metadatas"][0][index] or {}

        document_id = metadata.get(
            "parent_document_id",
            record_id,
        )

        if document_id not in candidates:
            continue

        distance = results["distances"][0][index]

        if distance < candidates[document_id]["distance"]:
            candidates[document_id]["distance"] = distance

    # STEP 7: Sort by keyword relevance, then semantic distance.
    final_results = [
        document
        for document in candidates.values()
        if document["distance"] <= distance_threshold
    ]

    final_results.sort(
        key=lambda item: (
            -item["matched_keywords"],
            item["distance"],
        )
    )

    return [
        {
            "document_id": item["document_id"],
            "document_text": item["document_text"],
            "metadata": item["metadata"],
            "distance": item["distance"],
        }
        for item in final_results[:n_results]
    ]
