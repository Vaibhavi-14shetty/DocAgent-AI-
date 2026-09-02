import pytesseract
import fitz
from PIL import Image
import io


pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"


def extract_text_with_ocr(file_path: str) -> str:
    """
    Extract text from scanned or image-based PDF documents using OCR.
    """

    pdf_document = fitz.open(file_path)

    extracted_text = []

    for page in pdf_document:
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))

        image_bytes = pix.tobytes("png")

        image = Image.open(io.BytesIO(image_bytes))

        text = pytesseract.image_to_string(image)

        extracted_text.append(text)

    pdf_document.close()

    return "\n".join(extracted_text).strip()
