"""
Chat and conversation schemas
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime
from enum import Enum

class MessageRole(str, Enum):
    """Message role enum"""
    USER = "user"
    BOT = "bot"
    SYSTEM = "system"

class MessageCreate(BaseModel):
    """Schema for creating a message"""
    content: str

class MessageResponse(BaseModel):
    """Message response schema"""
    # Allow fields beginning with "model_" without protected-namespace warnings
    model_config = ConfigDict(
        protected_namespaces=(),
        populate_by_name=True,
        json_encoders={datetime: lambda v: v.isoformat()}
    )
    id: str = Field(alias="_id")
    conversation_id: str
    role: MessageRole
    content: str
    model_used: Optional[str] = None
    created_at: datetime

class ConversationCreate(BaseModel):
    """Schema for creating a conversation"""
    chatbot_id: str
    title: Optional[str] = None

class ConversationResponse(BaseModel):
    """Conversation response schema"""
    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={datetime: lambda v: v.isoformat()}
    )
    id: str = Field(alias="_id")
    title: Optional[str] = None
    chatbot_id: str
    user_id: str
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

class ChatRequest(BaseModel):
    """Chat request schema"""
    message: str
    conversation_id: Optional[str] = None
    stream: bool = False

class ChatResponse(BaseModel):
    """Chat response schema"""
    conversation_id: str
    message: str
    role: MessageRole = MessageRole.BOT
