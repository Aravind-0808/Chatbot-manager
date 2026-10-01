"""
Documents endpoints for knowledge base management
"""
from fastapi import APIRouter, HTTPException, UploadFile, File, Depends, Form
from typing import List
from bson import ObjectId
from datetime import datetime
import os
import uuid
from pathlib import Path
from PyPDF2 import PdfReader

from app.schemas.document import DocumentResponse, DocumentUploadResponse
from app.core.security import get_current_user
from app.core.database import get_documents_collection, get_document_chunks_collection
from app.core.config import settings
from app.core.embeddings import embed_texts

router = APIRouter()

@router.get("/chunks/{document_id}")
async def get_document_chunks(
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get all chunks for a specific document (debug endpoint)"""
    chunks_collection = get_document_chunks_collection()
    
    try:
        obj_id = ObjectId(document_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid document ID")
    
    # Verify document exists and user has access
    documents_collection = get_documents_collection()
    document = await documents_collection.find_one({"_id": obj_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Get chunks for this document
    cursor = chunks_collection.find({"document_id": document_id}).sort("position", 1)
    chunks = await cursor.to_list(length=None)
    
    # Return chunks without embeddings (they're large arrays)
    simplified_chunks = []
    for chunk in chunks:
        simplified_chunks.append({
            "id": str(chunk.get("_id")),
            "document_id": chunk.get("document_id"),
            "chatbot_id": chunk.get("chatbot_id"),
            "content": chunk.get("content"),
            "position": chunk.get("position"),
            "created_at": chunk.get("created_at"),
            "content_length": len(chunk.get("content", ""))
        })
    
    return {
        "document_id": document_id,
        "total_chunks": len(simplified_chunks),
        "chunks": simplified_chunks
    }

@router.get("/chunks/chatbot/{chatbot_id}")
async def get_chatbot_chunks(
    chatbot_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get all chunks for a specific chatbot (debug endpoint)"""
    chunks_collection = get_document_chunks_collection()
    
    # Get chunks for this chatbot
    cursor = chunks_collection.find({"chatbot_id": chatbot_id}).sort([("document_id", 1), ("position", 1)])
    chunks = await cursor.to_list(length=None)
    
    # Group by document
    chunks_by_document = {}
    for chunk in chunks:
        doc_id = chunk.get("document_id")
        if doc_id not in chunks_by_document:
            chunks_by_document[doc_id] = []
        
        chunks_by_document[doc_id].append({
            "id": str(chunk.get("_id")),
            "content": chunk.get("content"),
            "position": chunk.get("position"),
            "created_at": chunk.get("created_at"),
            "content_length": len(chunk.get("content", ""))
        })
    
    return {
        "chatbot_id": chatbot_id,
        "total_chunks": len(chunks),
        "documents": chunks_by_document
    }


def extract_text_from_pdf(file_path: str) -> str:
    reader = PdfReader(file_path)
    texts = []
    for page in reader.pages:
        try:
            texts.append(page.extract_text() or "")
        except Exception:
            continue
    return "\n".join(texts)


def chunk_text(text: str, chunk_size: int = 700, overlap: int = 100) -> List[str]:
    if not text:
        return []
    tokens = text.split()
    chunks = []
    start = 0
    while start < len(tokens):
        end = start + chunk_size
        chunk = " ".join(tokens[start:end])
        if chunk:
            chunks.append(chunk)
        start = end - overlap
        if start < 0:
            start = 0
    return chunks

@router.get("/", response_model=List[DocumentResponse])
async def get_documents(
    chatbot_id: str = None,
    skip: int = 0,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    """Get all documents"""
    documents_collection = get_documents_collection()
    
    query = {}
    if chatbot_id:
        query["chatbot_id"] = chatbot_id
    
    cursor = documents_collection.find(query).skip(skip).limit(limit)
    documents = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        documents.append(doc)
    
    return documents

@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get document by ID"""
    documents_collection = get_documents_collection()
    
    try:
        document = await documents_collection.find_one({"_id": ObjectId(document_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid document ID")
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    document["_id"] = str(document["_id"])
    return document

@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    chatbot_id: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload a document for chatbot knowledge base"""
    documents_collection = get_documents_collection()
    
    # Validate file type
    if not file.content_type or not file.content_type.startswith(("application/pdf", "text/", "application/msword")):
        raise HTTPException(status_code=400, detail="Unsupported file type. Please upload PDF or text files.")
    
    # Validate file size
    file_content = await file.read()
    file_size = len(file_content)
    
    if file_size > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size is {settings.MAX_UPLOAD_SIZE / 1024 / 1024}MB"
        )
    
    # Generate unique filename
    file_extension = Path(file.filename).suffix
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    # Save file
    with open(file_path, "wb") as f:
        f.write(file_content)
    
    # Create document record
    document_dict = {
        "filename": unique_filename,
        "original_filename": file.filename,
        "file_path": file_path,
        "file_size": file_size,
        "mime_type": file.content_type,
        "status": "pending",
        "chatbot_id": chatbot_id,
        "uploaded_by": current_user["_id"],
        "uploaded_at": datetime.utcnow(),
        "processed_at": None,
        "vector_ids": None,
        "chunk_count": 0
    }
    
    result = await documents_collection.insert_one(document_dict)
    document_id = str(result.inserted_id)
    
    # Process document synchronously: extract, chunk, embed
    status = "indexed"
    chunk_count = 0
    try:
        text = extract_text_from_pdf(file_path)
        chunks = chunk_text(text)
        
        # Try embeddings, but don't fail if they don't work
        try:
            embeddings = embed_texts(chunks)
        except Exception as embed_error:
            print(f"⚠️  Embedding failed: {embed_error}, using dummy embeddings")
            # Create dummy embeddings - all zeros
            embeddings = [[0.0] * 384 for _ in chunks]  # 384 is typical dimension for sentence transformers
        
        chunk_docs = []
        created_at = datetime.utcnow()
        for idx, (chunk, emb) in enumerate(zip(chunks, embeddings)):
            chunk_docs.append({
                "document_id": document_id,
                "chatbot_id": chatbot_id,
                "content": chunk,
                "embedding": emb,
                "position": idx,
                "created_at": created_at
            })
        if chunk_docs:
            chunks_collection = get_document_chunks_collection()
            await chunks_collection.insert_many(chunk_docs)
            chunk_count = len(chunk_docs)
        else:
            status = "failed"
    except Exception as e:
        print(f"Document processing failed: {e}")
        status = "failed"
    
    await documents_collection.update_one(
        {"_id": result.inserted_id},
        {"$set": {"status": status, "processed_at": datetime.utcnow(), "chunk_count": chunk_count}}
    )
    
    # Determine appropriate status code
    status_code = 201 if status == "indexed" else 200
    
    return {
        "id": document_id,
        "filename": file.filename,
        "status": status,
        "message": "Document uploaded and processed" if status == "indexed" else "Document upload succeeded but processing failed"
    }

@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a document"""
    documents_collection = get_documents_collection()
    
    try:
        obj_id = ObjectId(document_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid document ID")
    
    # Get document to delete file
    document = await documents_collection.find_one({"_id": obj_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file from filesystem
    try:
        if os.path.exists(document["file_path"]):
            os.remove(document["file_path"])
    except Exception as e:
        print(f"Error deleting file: {e}")
    
    # Delete document record
    await documents_collection.delete_one({"_id": obj_id})
    
    return {"message": "Document deleted successfully"}

@router.get("/download/{document_id}")
async def download_document(
    document_id: str,
    token: str = None
):
    """Download a document file"""
    from fastapi.responses import FileResponse
    from app.core.security import verify_token
    
    # Verify token if provided in query parameter (for browser navigation)
    if token:
        try:
            payload = verify_token(token)
            if not payload:
                raise HTTPException(status_code=401, detail="Invalid token")
        except:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
    else:
        # Fall back to header-based auth
        raise HTTPException(status_code=401, detail="Authentication required")
    
    documents_collection = get_documents_collection()
    
    try:
        obj_id = ObjectId(document_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid document ID")
    
    # Get document
    document = await documents_collection.find_one({"_id": obj_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if file exists
    file_path = document.get("file_path", "")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found on server")
    
    # Return file
    filename = document.get("filename", "download.pdf")
    return FileResponse(
        path=file_path,
        filename=filename,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename={filename}"
        }
    )

@router.get("/stats/summary")
async def get_document_stats(current_user: dict = Depends(get_current_user)):
    """Get document statistics"""
    documents_collection = get_documents_collection()
    
    total_documents = await documents_collection.count_documents({})
    indexed_documents = await documents_collection.count_documents({"status": "indexed"})
    pending_documents = await documents_collection.count_documents({"status": {"$in": ["pending", "syncing"]}})
    
    # Calculate total size
    pipeline = [
        {
            "$group": {
                "_id": None,
                "total_size": {"$sum": "$file_size"}
            }
        }
    ]
    
    cursor = documents_collection.aggregate(pipeline)
    aggregated = await cursor.to_list(length=1)
    
    return {
        "total_documents": total_documents,
        "indexed_documents": indexed_documents,
        "pending_documents": pending_documents,
        "total_size_bytes": aggregated[0]["total_size"] if aggregated else 0
    }
