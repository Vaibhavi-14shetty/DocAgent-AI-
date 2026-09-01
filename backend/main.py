import os
import shutil
import uuid

from fastapi import File, UploadFile

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from services.llm import generate_response
from services.document_processor import extract_text_from_pdf
from services.document_classifier import classify_document
from services.document_organizer import organize_document
from services.embedding_service import generate_embedding
from services.vector_store import add_document

app = FastAPI(
    title="DocAgent AI",
    description="Autonomous AI agent for intelligent document processing",
    version="0.1.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AIRequest(BaseModel):
    prompt: str


@app.get("/")
def root():
    return {
        "project": "DocAgent AI",
        "status": "running",
        "message": "DocAgent AI backend is online",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/ai/generate")
def generate_ai_response(request: AIRequest):
    response = generate_response(request.prompt)

    return {"response": response}


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(upload_dir, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Extract document text
    extracted_text = extract_text_from_pdf(file_path)

    if not extracted_text:
        return {
            "filename": file.filename,
            "message": "Document uploaded, but no text could be extracted.",
            "path": file_path,
        }

    # Classify document using AI
    classification = classify_document(
        extracted_text,
        file.filename,
    )

    # Organize document based on AI classification
    organized_path = organize_document(
        file_path,
        classification["category"],
        classification["document_type"],
    )

    # Generate embedding for semantic search
    embedding = generate_embedding(extracted_text)

    # Generate unique document ID
    document_id = str(uuid.uuid4())

    # Store document in vector database
    add_document(
        document_id=document_id,
        embedding=embedding,
        text=extracted_text,
        metadata={
            "filename": file.filename,
            "document_type": classification["document_type"],
            "category": classification["category"],
            "organized_path": organized_path,
        },
    )

    return {
        "document_id": document_id,
        "filename": file.filename,
        "message": "Document uploaded, organized, and indexed successfully",
        "classification": classification,
        "organized_path": organized_path,
    }


@app.post("/documents/extract-text")
async def extract_document_text(file: UploadFile = File(...)):
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(upload_dir, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    extracted_text = extract_text_from_pdf(file_path)

    return {
        "filename": file.filename,
        "text": extracted_text,
        "character_count": len(extracted_text),
    }


@app.post("/documents/classify")
async def classify_uploaded_document(file: UploadFile = File(...)):
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(upload_dir, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    extracted_text = extract_text_from_pdf(file_path)

    if not extracted_text:
        return {
            "filename": file.filename,
            "error": "No text could be extracted from this document.",
        }

    classification = classify_document(extracted_text, file.filename)

    return {"filename": file.filename, "classification": classification}
