"""
Configuration management using Pydantic Settings
"""
from pydantic_settings import BaseSettings
from typing import List
import os
from pathlib import Path

class Settings(BaseSettings):
    """Application settings"""
    
    # API Configuration
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    DEBUG: bool = True
    ENVIRONMENT: str = "development"
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Database (MongoDB)
    MONGO_URL: str = "mongodb://localhost:27017"
    MONGO_DB_NAME: str = "eighthex_chatbot"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Google Gemini Configuration
    GOOGLE_API_KEY: str = "your-google-api-key-here"
    GEMINI_MODEL: str = "gemini-1.5-flash"  # Fast, free model
    
    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Get CORS origins as a list"""
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
    
    # File Upload
    MAX_UPLOAD_SIZE: int = 10485760  # 10MB
    UPLOAD_DIR: str = "./uploads"
    
    # Vector Store
    VECTOR_STORE_PATH: str = "./vector_store"
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    
    class Config:
        env_file = ".env"
        case_sensitive = True

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # Create necessary directories
        Path(self.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
        Path(self.VECTOR_STORE_PATH).mkdir(parents=True, exist_ok=True)

settings = Settings()
