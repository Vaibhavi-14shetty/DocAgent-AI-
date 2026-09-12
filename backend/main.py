import os
import shutil
import uuid

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from services.document_classifier import classify_document
from services.document_manager import (
    get_all_documents,
    get_documents_by_category,
    get_document_by_id,
    delete_document_by_id,
)
from services.document_ocr import extract_text_with_ocr
from services.document_organizer import organize_document
from services.document_processor import extract_text_from_pdf
from services.document_search import search_documents
from services.embedding_service import generate_embedding
from services.llm import generate_response
from services.vector_store import add_document

from services.categories import (
    get_custom_categories,
    create_custom_category,
)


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


class CategoryRequest(BaseModel):
    name: str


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


@app.get("/documents/search")
def search_document(query: str):
    results = search_documents(query)

    clean_results = []

    for result in results:
        clean_results.append(
            {
                "document_id": result["document_id"],
                "filename": result["metadata"]["filename"],
                "category": result["metadata"]["category"],
                "document_type": result["metadata"]["document_type"],
                "organized_path": result["metadata"]["organized_path"],
                "distance": result["distance"],
            }
        )

    return {
        "query": query,
        "results": clean_results,
        "total_results": len(clean_results),
    }


@app.get("/categories")
def get_categories():
    categories = get_custom_categories()

    return {
        "categories": categories,
    }


@app.post("/categories")
def create_category(category: CategoryRequest):
    try:
        created_category = create_custom_category(category.name)

        return {
            "message": "Category created successfully",
            "category": created_category,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


@app.get("/documents")
def list_documents():
    documents = get_all_documents()

    return {
        "documents": documents,
        "total_documents": len(documents),
    }


@app.get("/documents/{document_id}/download")
def download_document(document_id: str):
    document = get_document_by_id(document_id)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    file_path = document["organized_path"]

    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=404,
            detail="Document file not found",
        )

    return FileResponse(
        path=file_path,
        filename=document["filename"],
        media_type="application/pdf",
    )


@app.get("/documents/category/{category}")
def list_documents_by_category(category: str):
    documents = get_documents_by_category(category)

    return {
        "category": category,
        "documents": documents,
        "total_documents": len(documents),
    }


@app.get("/documents/{document_id}")
def get_document(document_id: str):
    document = get_document_by_id(document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return {"document": document}


@app.delete("/documents/{document_id}")
def delete_document(document_id: str):
    result = delete_document_by_id(document_id)

    return result


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(upload_dir, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Try normal PDF text extraction first
    extracted_text = extract_text_from_pdf(file_path)
    extraction_method = "PDF text extraction"

    # If no text is found, use OCR for scanned documents
    if not extracted_text.strip():
        extracted_text = extract_text_with_ocr(file_path)
        extraction_method = "OCR"

    # If both methods fail
    if not extracted_text.strip():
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
        "extraction_method": extraction_method,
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
