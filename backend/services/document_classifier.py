import json
import os
import re

from google import genai

from dotenv import load_dotenv
from google.genai import types
from models.document import DocumentMetadata

load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY"),
    http_options=types.HttpOptions(
        timeout=30_000,
        retry_options=types.HttpRetryOptions(
            attempts=2,
            initial_delay=1.0,
            max_delay=2.0,
            http_status_codes=[408, 429, 500, 502, 503, 504, 529],
        ),
    ),
)


# ---------------------------------------------------------
# RULE-BASED CLASSIFICATION FOR OBVIOUS DOCUMENTS
# ---------------------------------------------------------


def detect_obvious_document(text: str, filename: str) -> dict | None:
    """
    Detect common document types using filename and extracted text.

    Filename-based signals are checked first because filenames such as
    "Anvi_Pardhi_Resume.pdf" are strong indicators of the document type.
    """

    normalized = re.sub(r"[^a-z0-9]+", " ", text.lower())
    filename_normalized = re.sub(r"[^a-z0-9]+", " ", filename.lower())

    # =========================================================
    # 1. RESUME / CV — FILENAME HAS HIGHEST PRIORITY
    # =========================================================

    resume_filename_keywords = [
        "resume",
        "curriculum vitae",
        "cv",
    ]

    if any(keyword in filename_normalized for keyword in resume_filename_keywords):
        return {
            "document_type": "resume",
            "category": "Employment",
            "confidence": 0.99,
            "reason": "The filename explicitly indicates that this is a resume or CV.",
        }

    # =========================================================
    # 2. PAN CARD — FILENAME / TEXT
    # =========================================================

    pan_filename_keywords = [
        "pan card",
        "pancard",
    ]

    pan_text_keywords = [
        "permanent account number",
        "income tax department",
        "income tax",
    ]

    pan_number_pattern = re.search(
        r"\b[A-Z]{5}[0-9]{4}[A-Z]\b",
        text.upper(),
    )

    if (
        any(keyword in filename_normalized for keyword in pan_filename_keywords)
        or any(keyword in normalized for keyword in pan_text_keywords)
        or pan_number_pattern
    ):
        return {
            "document_type": "pan_card",
            "category": "Identity",
            "confidence": 0.99,
            "reason": "Detected PAN card indicators in the filename or document text.",
        }

    # =========================================================
    # 3. AADHAAR — FILENAME / TEXT
    # =========================================================

    aadhaar_keywords = [
        "aadhaar",
        "aadhar",
        "unique identification authority",
        "uidai",
    ]

    if any(keyword in filename_normalized for keyword in aadhaar_keywords):
        return {
            "document_type": "aadhaar_card",
            "category": "Identity",
            "confidence": 0.99,
            "reason": "Detected Aadhaar card indicators in the filename.",
        }

    if any(keyword in normalized for keyword in aadhaar_keywords):
        return {
            "document_type": "aadhaar_card",
            "category": "Identity",
            "confidence": 0.99,
            "reason": "Detected Aadhaar card indicators in the document text.",
        }

    # =========================================================
    # 4. PASSPORT — ONLY AFTER RESUME CHECK
    # =========================================================

    passport_keywords = [
        "passport",
        "passport no",
        "passport number",
        "republic of india",
    ]

    if any(keyword in filename_normalized for keyword in passport_keywords):
        return {
            "document_type": "passport",
            "category": "Travel",
            "confidence": 0.98,
            "reason": "The filename indicates that this is a passport.",
        }

    if any(keyword in normalized for keyword in passport_keywords):
        return {
            "document_type": "passport",
            "category": "Travel",
            "confidence": 0.98,
            "reason": "Detected passport indicators in the document text.",
        }

    # =========================================================
    # 5. DRIVING LICENSE
    # =========================================================

    driving_keywords = [
        "driving licence",
        "driving license",
        "driver license",
        "drivers license",
        "dl no",
    ]

    if any(keyword in filename_normalized for keyword in driving_keywords):
        return {
            "document_type": "driving_license",
            "category": "Identity",
            "confidence": 0.98,
            "reason": "The filename indicates that this is a driving licence.",
        }

    if any(keyword in normalized for keyword in driving_keywords):
        return {
            "document_type": "driving_license",
            "category": "Identity",
            "confidence": 0.98,
            "reason": "Detected driving licence indicators in the document text.",
        }

    # =========================================================
    # 6. RESUME — TEXT FALLBACK
    # =========================================================

    resume_text_keywords = [
        "curriculum vitae",
        "career objective",
        "professional summary",
    ]

    if any(keyword in normalized for keyword in resume_text_keywords):
        return {
            "document_type": "resume",
            "category": "Employment",
            "confidence": 0.97,
            "reason": "Detected resume indicators in the document text.",
        }

    # Nothing obvious detected
    return None


# ---------------------------------------------------------
# GEMINI CLASSIFICATION
# ---------------------------------------------------------


def classify_document(text: str, filename: str) -> dict:

    # First try deterministic detection
    obvious_result = detect_obvious_document(text, filename)

    if obvious_result:
        metadata = DocumentMetadata(
            filename=filename,
            document_type=obvious_result["document_type"],
            category=obvious_result["category"],
            confidence=obvious_result["confidence"],
        )

        return {
            **metadata.model_dump(),
            "reason": obvious_result["reason"],
        }

    # -----------------------------------------------------
    # FALLBACK TO GEMINI
    # -----------------------------------------------------

    prompt = f"""
You are an intelligent document classification system.

Analyze the document text and classify it into the most appropriate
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

IMPORTANT CLASSIFICATION RULES:

1. PAN cards MUST use:
   document_type = "pan_card"
   category = "Identity"

2. Aadhaar cards MUST use:
   document_type = "aadhaar_card"
   category = "Identity"

3. Passports MUST use:
   document_type = "passport"
   category = "Travel"

4. Driving licences MUST use:
   document_type = "driving_license"
   category = "Identity"

5. Resumes/CVs MUST use:
   document_type = "resume"
   category = "Employment"

6. Do not classify a document as "other" when there is enough
   evidence to identify its document type.

7. Use the filename as an additional classification signal.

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
- document_type must be one of the listed document types.
- Do not include markdown.
- Do not include ```json.
- Do not include any text outside the JSON object.

FILENAME:

{filename}

DOCUMENT TEXT:

{text}
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
        )

        response_text = (response.text or "").strip()

        result = json.loads(response_text)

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

    except Exception as exc:
        print(f"[WARNING] Gemini classification failed: {type(exc).__name__}")

        # Safe fallback when Gemini is unavailable
        metadata = DocumentMetadata(
            filename=filename,
            document_type="other",
            category="Other",
            confidence=0.0,
        )

        return {
            **metadata.model_dump(),
            "reason": "Gemini was unavailable. Document assigned to the Other category.",
        }
