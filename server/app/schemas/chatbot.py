"""
Chatbot schemas for MongoDB
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime

class ChatbotBase(BaseModel):
    """Base chatbot schema"""
    name: str
    role: str
    description: Optional[str] = None
    system_prompt: str

class ChatbotCreate(ChatbotBase):
    """Schema for creating a chatbot"""
    pass

class ChatbotUpdate(BaseModel):
    """Schema for updating a chatbot"""
    name: Optional[str] = None
    role: Optional[str] = None
    description: Optional[str] = None
    system_prompt: Optional[str] = None
    is_active: Optional[bool] = None
    settings: Optional[Dict[str, Any]] = None

class ChatbotInDB(ChatbotBase):
    """Chatbot schema in database"""
    id: str = Field(alias="_id")
    is_active: bool = True
    settings: Dict[str, Any] = {}
    total_messages: int = 0
    total_users: int = 0
    created_by: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={datetime: lambda v: v.isoformat()}
    )

class ChatbotResponse(ChatbotBase):
    """Chatbot response schema"""
    id: str = Field(alias="_id")
    is_active: bool
    total_messages: int
    total_users: int
    created_at: datetime
    
    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={datetime: lambda v: v.isoformat()}
    )
