"""
Chatbot model
"""
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, Float, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Chatbot(Base):
    """Chatbot model"""
    __tablename__ = "chatbots"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    role = Column(String, nullable=False)  # e.g., "Customer Service", "Sales Specialist"
    description = Column(Text, nullable=True)
    system_prompt = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    settings = Column(JSON, default={})  # Additional settings
    
    # Stats
    total_messages = Column(Integer, default=0)
    total_users = Column(Integer, default=0)
    
    # Relationships
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    def __repr__(self):
        return f"<Chatbot {self.name}>"
