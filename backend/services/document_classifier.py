import json
import os

from google import genai
from dotenv import load_dotenv

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def classify_document(text: str) -> dict:
    prompt = f"""
You are an intelligent document classification system.

Analyze the following document text and classify it into the most appropriate
document category.

Possible categories include:

- resume
- identity_document
- income_certificate
- academic_document
- marksheet
- degree_certificate
- domicile_certificate
- caste_certificate
- experience_certificate
- medical_document
- bank_document
- legal_document
- other

Return ONLY valid JSON in exactly this format:

{{
    "document_type": "category_name",
    "confidence": 0.0,
    "reason": "short explanation"
}}

Rules:
- confidence must be between 0 and 1.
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

    return result
