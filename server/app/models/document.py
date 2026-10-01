"""
Document model for knowledge base
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, BigInteger
from sqlalchemy.sql import func
import enum
from app.core.database import Base

class DocumentStatus(str, enum.Enum):
    """Document processing status"""
    PENDING = "pending"
    SYNCING = "syncing"
    INDEXED = "indexed"
    FAILED = "failed"

class Document(Base):
    """Document model"""
    __tablename__ = "documents"
    
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_size = Column(BigInteger, nullable=False)  # in bytes
    mime_type = Column(String, nullable=False)
    status = Column(Enum(DocumentStatus), default=DocumentStatus.PENDING)
    
    # Associated chatbot
    chatbot_id = Column(Integer, ForeignKey("chatbots.id"), nullable=False)
    
    # Upload info
    uploaded_by = Column(Integer, ForeignKey("users.id"))
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)
    
    # Vector store info
    vector_ids = Column(String, nullable=True)  # Comma-separated vector IDs
    chunk_count = Column(Integer, default=0)
    
    def __repr__(self):
        return f"<Document {self.filename}>"
