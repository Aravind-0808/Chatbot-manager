"""
MongoDB database configuration and connection management
"""
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from typing import Optional
from app.core.config import settings

class MongoDB:
    """MongoDB connection manager"""
    client: Optional[AsyncIOMotorClient] = None
    db = None

mongodb = MongoDB()

async def connect_to_mongo():
    """Connect to MongoDB"""
    mongodb.client = AsyncIOMotorClient(settings.MONGO_URL)
    mongodb.db = mongodb.client[settings.MONGO_DB_NAME]
    print(f"✅ Connected to MongoDB: {settings.MONGO_DB_NAME}")

async def close_mongo_connection():
    """Close MongoDB connection"""
    if mongodb.client:
        mongodb.client.close()
        print("🔒 MongoDB connection closed")

def get_db():
    """Get MongoDB database instance"""
    return mongodb.db

def get_client():
    """Get MongoDB client instance"""
    return mongodb.client

# Collections
def get_users_collection():
    """Get users collection"""
    return mongodb.db.users

def get_chatbots_collection():
    """Get chatbots collection"""
    return mongodb.db.chatbots

def get_documents_collection():
    """Get documents collection"""
    return mongodb.db.documents

def get_conversations_collection():
    """Get conversations collection"""
    return mongodb.db.conversations

def get_messages_collection():
    """Get messages collection"""
    return mongodb.db.messages

def get_document_chunks_collection():
    """Get document chunks collection for embeddings"""
    return mongodb.db.document_chunks
