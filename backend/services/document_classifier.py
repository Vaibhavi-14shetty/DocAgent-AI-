import json
import os

from google import genai
from dotenv import load_dotenv

from models.document import DocumentMetadata

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def classify_document(text: str, filename: str) -> dict:
    prompt = f"""
You are an intelligent document classification system.

Analyze the following document text and classify it into the most appropriate
document type and category.

Document types include:

- resume
- aadhaar_card
- pan_card
- passport
- driving_license
- income_certificate
- academic_document
- marksheet
- degree_certificate
- domicile_certificate
- caste_certificate
- experience_certificate
- medical_document
- bank_statement
- legal_document
- other

Categories include:

- Identity
- Education
- Financial
- Employment
- Medical
- Legal
- Travel
- Other

Return ONLY valid JSON in exactly this format:

{{
    "document_type": "specific_document_type",
    "category": "category_name",
    "confidence": 0.0,
    "reason": "short explanation"
}}

Rules:
- confidence must be between 0 and 1.
- category must be one of the listed categories.
- Do not include markdown.
- Do not include ```json.
- Do not include any text outside the JSON object.

DOCUMENT TEXT:

{text}
"""

    response = client.models.generate_content(
        model="gemini-3.6-flash",
        contents=prompt,
    )

    response_text = response.text.strip()

    try:
        result = json.loads(response_text)
    except json.JSONDecodeError:
        raise ValueError(f"Gemini returned invalid JSON: {response_text}")

    # Validate and normalize the AI result
    metadata = DocumentMetadata(
        filename=filename,
        document_type=result["document_type"],
        category=result["category"],
        confidence=float(result["confidence"]),
    )

    return {
        **metadata.model_dump(),
        "reason": result["reason"],
    }
