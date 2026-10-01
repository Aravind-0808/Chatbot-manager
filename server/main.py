"""
EightHex Chatbot Manager - FastAPI Backend
Main application entry point
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import uvicorn

from app.core.config import settings
from app.api.v1.router import api_router
from app.core.database import connect_to_mongo, close_mongo_connection
from app.core.gemini_client import gemini_client

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan events for startup and shutdown"""
    # Startup
    print("🚀 Starting EightHex Chatbot Manager API...")
    
    # Connect to MongoDB
    await connect_to_mongo()
    
    # Test Gemini connection
    try:
        await gemini_client.test_connection()
        print("✅ Google Gemini API connected successfully")
    except Exception as e:
        print(f"⚠️  Gemini connection failed: {e}")
        print("    Set GOOGLE_API_KEY in .env file")
    
    yield
    
    # Shutdown
    await close_mongo_connection()
    print("🛑 Shutting down EightHex Chatbot Manager API...")

# Create FastAPI app
app = FastAPI(
    title="EightHex Chatbot Manager API",
    description="Backend API for managing AI chatbots with local Ollama integration",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api/v1")

# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "environment": settings.ENVIRONMENT,
        "ollama_host": settings.OLLAMA_HOST
    }

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Welcome to EightHex Chatbot Manager API",
        "docs": "/api/docs",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG
    )
