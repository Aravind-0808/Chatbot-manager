"""
Document schemas for MongoDB
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum

class DocumentStatus(str, Enum):
    """Document processing status"""
    PENDING = "pending"
    SYNCING = "syncing"
    INDEXED = "indexed"
    FAILED = "failed"

class DocumentResponse(BaseModel):
    """Document response schema"""
    id: str = Field(alias="_id")
    filename: str
    original_filename: str
    file_size: int
    mime_type: str
    status: DocumentStatus
    chatbot_id: str
    uploaded_by: str
    uploaded_at: datetime
    processed_at: Optional[datetime] = None
    chunk_count: int = 0
    
    class Config:
        populate_by_name = True
        json_encoders = {datetime: lambda v: v.isoformat()}

class DocumentUploadResponse(BaseModel):
    """Document upload response"""
    id: str
    filename: str
    status: DocumentStatus
    message: str
