import os
import shutil
import uuid
import time

from fastapi import (
    FastAPI,
    File,
    HTTPException,
    UploadFile,
    Depends,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from text_chunker import chunk_text
from services.vector_store import (
    add_document_chunks,
    add_document,
)

from services.document_classifier import classify_document
from services.document_manager import (
    get_all_documents,
    get_documents_by_category,
    get_document_by_id,
    delete_document_by_id,
    move_document_to_category,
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

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)

from database import initialize_database
from fastapi import Form
from database import get_connection

app = FastAPI(
    title="DocAgent AI",
    description="Autonomous AI agent for intelligent document processing",
    version="0.1.0",
)
initialize_database()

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


class MoveDocumentRequest(BaseModel):
    new_category: str


class AIRequest(BaseModel):
    prompt: str


class AuthRequest(BaseModel):
    email: str
    password: str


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
def generate_ai_response(
    request: AIRequest,
    current_user: str = Depends(get_current_user),
):
    response = generate_response(request.prompt)

    return {"response": response}


@app.get("/documents/search")
def search_document(
    query: str,
    current_user: str = Depends(get_current_user),
):
    results = search_documents(query, current_user)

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
def list_documents(current_user: str = Depends(get_current_user)):
    documents = get_all_documents(current_user)

    return {
        "documents": documents,
        "total_documents": len(documents),
    }


@app.get("/documents/{document_id}/download")
def download_document(
    document_id: str,
    current_user: str = Depends(get_current_user),
):
    document = get_document_by_id(document_id, current_user)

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
        media_type="application/pdf",
        headers={
            "Content-Disposition": "inline",
        },
    )


@app.get("/documents/category/{category}")
def list_documents_by_category(
    category: str,
    current_user: str = Depends(get_current_user),
):
    documents = get_documents_by_category(category, current_user)

    return {
        "category": category,
        "documents": documents,
        "total_documents": len(documents),
    }


@app.get("/documents/{document_id}")
def get_document(
    document_id: str,
    current_user: str = Depends(get_current_user),
):
    document = get_document_by_id(document_id, current_user)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    return {"document": document}


@app.delete("/documents/{document_id}")
def delete_document(
    document_id: str,
    current_user: str = Depends(get_current_user),
):
    result = delete_document_by_id(document_id, current_user)

    return result


@app.patch("/documents/{document_id}/category")
def move_document(
    document_id: str,
    request: MoveDocumentRequest,
    current_user: str = Depends(get_current_user),
):
    result = move_document_to_category(
        document_id,
        request.new_category,
        current_user,
    )

    if not result["success"]:
        raise HTTPException(
            status_code=404,
            detail=result["message"],
        )

    return result


@app.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user: str = Depends(get_current_user),
):
    # Accept PDF files only
    original_filename = os.path.basename(file.filename or "document.pdf")

    if not original_filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported.",
        )

    # Verify that the file actually contains PDF data
    file_header = file.file.read(5)
    file.file.seek(0)

    if file_header != b"%PDF-":
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file.",
        )

    # Create a separate upload directory for each user
    user_upload_dir = os.path.join(
        "uploads",
        f"user_{current_user}",
    )
    os.makedirs(user_upload_dir, exist_ok=True)

    # Generate a unique server-side filename
    stored_filename = f"{uuid.uuid4().hex}.pdf"
    file_path = os.path.join(user_upload_dir, stored_filename)

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        total_start = time.perf_counter()
        stage_start = time.perf_counter()

        # Step 1: Extract PDF text
        extracted_text = extract_text_from_pdf(file_path)

        print(
            f"[TIMING] PDF text extraction: "
            f"{time.perf_counter() - stage_start:.2f} seconds"
        )

        extraction_method = "PDF text extraction"

        # Step 2: OCR fallback
        if not extracted_text.strip():
            stage_start = time.perf_counter()

            extracted_text = extract_text_with_ocr(file_path)
            extraction_method = "OCR"

            print(
                f"[TIMING] OCR extraction: "
                f"{time.perf_counter() - stage_start:.2f} seconds"
            )

        # Stop if no text was extracted
        if not extracted_text.strip():
            return {
                "filename": original_filename,
                "message": "Document uploaded, but no text could be extracted.",
            }

        # Step 3: Gemini document classification
        stage_start = time.perf_counter()

        classification = classify_document(
            extracted_text,
            original_filename,
        )

        print(
            f"[TIMING] Document classification: "
            f"{time.perf_counter() - stage_start:.2f} seconds"
        )

        # Organize the document inside the user's folder
        organized_path = organize_document(
            file_path,
            classification["category"],
            classification["document_type"],
            current_user,
        )

        # Step 4: Split extracted text into chunks
        stage_start = time.perf_counter()

        chunks = chunk_text(extracted_text)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="No text available for indexing.",
            )

        print(f"[INFO] Generated {len(chunks)} text chunks")

        # Step 5: Generate embeddings for each chunk
        embeddings = [generate_embedding(chunk) for chunk in chunks]

        print(
            f"[TIMING] Chunking and embedding generation: "
            f"{time.perf_counter() - stage_start:.2f} seconds"
        )

        document_id = str(uuid.uuid4())

        # Step 6: Store document chunks in ChromaDB
        stage_start = time.perf_counter()

        add_document_chunks(
            document_id=document_id,
            chunks=chunks,
            embeddings=embeddings,
            metadata={
                "filename": original_filename,
                "document_type": classification["document_type"],
                "category": classification["category"],
                "organized_path": organized_path,
                "user_id": current_user,
            },
        )

        print(
            f"[TIMING] ChromaDB indexing: "
            f"{time.perf_counter() - stage_start:.2f} seconds"
        )

        print(
            f"[TIMING] TOTAL PROCESSING TIME: "
            f"{time.perf_counter() - total_start:.2f} seconds"
        )

        return {
            "filename": original_filename,
            "document_id": document_id,
            "classification": classification,
            "organized_path": organized_path,
            "chunk_count": len(chunks),
            "extraction_method": extraction_method,
            "message": "Document uploaded and indexed successfully.",
        }

    except HTTPException:
        raise
    except Exception as exc:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process document: {exc}",
        )


@app.post("/documents/extract-text")
async def extract_document_text(
    file: UploadFile = File(...),
    current_user: str = Depends(get_current_user),
):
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
async def classify_uploaded_document(
    file: UploadFile = File(...),
    current_user: str = Depends(get_current_user),
):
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


@app.post("/auth/signup")
def signup(request: AuthRequest):
    email = request.email.strip().lower()

    if len(request.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters",
        )

    connection = get_connection()

    try:
        password_hash = hash_password(request.password)

        cursor = connection.execute(
            """
            INSERT INTO users (email, password_hash)
            VALUES (?, ?)
            """,
            (email, password_hash),
        )

        connection.commit()

        user_id = str(cursor.lastrowid)
        token = create_access_token(user_id)

        return {
            "message": "Signup successful",
            "access_token": token,
            "token_type": "bearer",
        }

    except Exception:
        connection.rollback()
        raise HTTPException(
            status_code=400,
            detail="Email already registered",
        )

    finally:
        connection.close()


@app.post("/auth/login")
def login(request: AuthRequest):
    email = request.email.strip().lower()

    connection = get_connection()

    user = connection.execute(
        """
        SELECT id, password_hash
        FROM users
        WHERE email = ?
        """,
        (email,),
    ).fetchone()

    connection.close()

    if not user or not verify_password(
        request.password,
        user["password_hash"],
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
        )

    token = create_access_token(str(user["id"]))

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
    }
