from sentence_transformers import SentenceTransformer

# Load the embedding model once when the backend starts
model = SentenceTransformer("all-MiniLM-L6-v2")


def generate_embedding(text: str) -> list:
    """
    Generate a local embedding for document text.
    """

    embedding = model.encode(text)

    return embedding.tolist()
