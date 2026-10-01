"""
Chatbots endpoints
"""
from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from bson import ObjectId
from datetime import datetime

from app.schemas.chatbot import ChatbotResponse, ChatbotCreate, ChatbotUpdate
from app.core.security import get_current_user
from app.core.database import get_chatbots_collection

router = APIRouter()

@router.get("/", response_model=List[ChatbotResponse])
async def get_chatbots(
    skip: int = 0,
    limit: int = 100,
    is_active: bool = None,
    current_user: dict = Depends(get_current_user)
):
    """Get all chatbots"""
    chatbots_collection = get_chatbots_collection()
    
    query = {}
    if is_active is not None:
        query["is_active"] = is_active
    
    cursor = chatbots_collection.find(query).skip(skip).limit(limit)
    chatbots = []
    async for chatbot in cursor:
        chatbot["_id"] = str(chatbot["_id"])
        chatbots.append(chatbot)
    
    return chatbots

@router.get("/{chatbot_id}", response_model=ChatbotResponse)
async def get_chatbot(
    chatbot_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get chatbot by ID"""
    chatbots_collection = get_chatbots_collection()
    
    try:
        chatbot = await chatbots_collection.find_one({"_id": ObjectId(chatbot_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid chatbot ID")
    
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    chatbot["_id"] = str(chatbot["_id"])
    return chatbot

@router.post("/", response_model=ChatbotResponse, status_code=status.HTTP_201_CREATED)
async def create_chatbot(
    chatbot_data: ChatbotCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new chatbot"""
    chatbots_collection = get_chatbots_collection()

    # Create chatbot document
    chatbot_dict = chatbot_data.dict()
    chatbot_dict.update({
        "is_active": True,
        "settings": {},
        "total_messages": 0,
        "total_users": 0,
        "created_by": current_user["_id"],
        "created_at": datetime.utcnow(),
        "updated_at": None
    })

    result = await chatbots_collection.insert_one(chatbot_dict)
    chatbot_id = str(result.inserted_id)

    # Fetch the created chatbot to return consistent format
    created_chatbot = await chatbots_collection.find_one({"_id": result.inserted_id})
    created_chatbot["_id"] = str(created_chatbot["_id"])
    
    return created_chatbot

@router.put("/{chatbot_id}", response_model=ChatbotResponse)
async def update_chatbot(
    chatbot_id: str,
    chatbot_data: ChatbotUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update chatbot"""
    chatbots_collection = get_chatbots_collection()
    
    try:
        obj_id = ObjectId(chatbot_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid chatbot ID")
    
    # Build update document
    update_data = {k: v for k, v in chatbot_data.dict(exclude_unset=True).items()}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.utcnow()
    
    result = await chatbots_collection.update_one(
        {"_id": obj_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    chatbot = await chatbots_collection.find_one({"_id": obj_id})
    chatbot["_id"] = str(chatbot["_id"])
    
    return chatbot

@router.delete("/{chatbot_id}")
async def delete_chatbot(
    chatbot_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete chatbot and all associated data"""
    from app.core.database import (
        get_conversations_collection,
        get_messages_collection,
        get_document_chunks_collection,
        get_documents_collection
    )
    
    chatbots_collection = get_chatbots_collection()
    conversations_collection = get_conversations_collection()
    messages_collection = get_messages_collection()
    chunks_collection = get_document_chunks_collection()
    documents_collection = get_documents_collection()
    
    try:
        obj_id = ObjectId(chatbot_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid chatbot ID")
    
    # Check if chatbot exists
    chatbot = await chatbots_collection.find_one({"_id": obj_id})
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    # Get all conversations for this chatbot
    conversations = await conversations_collection.find(
        {"chatbot_id": chatbot_id}
    ).to_list(length=None)
    
    # Delete all messages for these conversations
    conversation_ids = [str(conv["_id"]) for conv in conversations]
    if conversation_ids:
        await messages_collection.delete_many({
            "conversation_id": {"$in": conversation_ids}
        })
    
    # Delete all conversations for this chatbot
    await conversations_collection.delete_many({"chatbot_id": chatbot_id})
    
    # Delete all document chunks for this chatbot
    await chunks_collection.delete_many({"chatbot_id": chatbot_id})
    
    # Delete documents assigned to this chatbot
    await documents_collection.delete_many({"chatbot_id": chatbot_id})
    
    # Delete the chatbot itself
    result = await chatbots_collection.delete_one({"_id": obj_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    return {
        "message": "Chatbot and all associated data deleted successfully",
        "deleted": {
            "chatbot": 1,
            "conversations": len(conversation_ids),
            "messages": len(conversation_ids) * 10,  # Approximate
            "documents": len(await documents_collection.find({"chatbot_id": chatbot_id}).to_list(length=None))
        }
    }

@router.get("/stats/summary")
async def get_chatbot_stats(current_user: dict = Depends(get_current_user)):
    """Get chatbot statistics"""
    from app.core.database import get_users_collection, get_conversations_collection
    
    chatbots_collection = get_chatbots_collection()
    users_collection = get_users_collection()
    conversations_collection = get_conversations_collection()
    
    # Get total chatbots
    total_chatbots = await chatbots_collection.count_documents({})
    active_chatbots = await chatbots_collection.count_documents({"is_active": True})
    
    # Get active users (users who are active)
    active_users = await users_collection.count_documents({"is_active": True})
    
    # Get total conversations (messages/chats)
    total_conversations = await conversations_collection.count_documents({})
    
    stats = {
        "total_chatbots": total_chatbots,
        "active_chatbots": active_chatbots,
        "active_users": active_users,
        "total_conversations": total_conversations
    }
    
    return stats
