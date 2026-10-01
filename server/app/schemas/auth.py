"""
Authentication schemas
"""
from pydantic import BaseModel
from typing import Optional

class Token(BaseModel):
    """Token response schema"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    """Token data schema"""
    email: Optional[str] = None

class LoginRequest(BaseModel):
    """Login request schema"""
    email: str
    password: str

class RegisterRequest(BaseModel):
    """Registration request schema"""
    email: str
    password: str
    full_name: str

class RefreshTokenRequest(BaseModel):
    """Refresh token request schema"""
    refresh_token: str
