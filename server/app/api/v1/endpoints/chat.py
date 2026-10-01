"""
Chat endpoints for conversing with chatbots
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from typing import List
from bson import ObjectId
from datetime import datetime
import json

from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
    ConversationCreate,
    ConversationResponse,
    MessageResponse
)
from app.core.security import get_current_user
from app.core.database import (
    get_chatbots_collection,
    get_conversations_collection,
    get_messages_collection,
    get_document_chunks_collection
)
from app.core.embeddings import embed_texts, cosine_sim
from app.core.gemini_client import gemini_client

router = APIRouter()

@router.post("/{chatbot_id}", response_model=ChatResponse)
async def chat_with_bot(
    chatbot_id: str,
    chat_request: ChatRequest,
    current_user: dict = Depends(get_current_user)
):
    """Chat with a chatbot"""
    import time
    start_time = time.time()
    print(f"\n{'='*60}")
    print(f"📨 Message received at: {datetime.utcnow().strftime('%H:%M:%S')}")
    print(f"💬 User message: {chat_request.message[:100]}...")
    
    chatbots_collection = get_chatbots_collection()
    conversations_collection = get_conversations_collection()
    messages_collection = get_messages_collection()
    
    # Get chatbot
    try:
        chatbot = await chatbots_collection.find_one({"_id": ObjectId(chatbot_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid chatbot ID")
    
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    if not chatbot.get("is_active", False):
        raise HTTPException(status_code=400, detail="Chatbot is not active")
    
    # Get or create conversation
    conversation_id = chat_request.conversation_id
    is_new_conversation = False
    if conversation_id:
        try:
            conversation = await conversations_collection.find_one({"_id": ObjectId(conversation_id)})
        except:
            raise HTTPException(status_code=400, detail="Invalid conversation ID")
        
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        # Create new conversation with auto-generated title
        title = chat_request.message[:50] + ('...' if len(chat_request.message) > 50 else '')
        conversation_doc = {
            "title": title,
            "chatbot_id": chatbot_id,
            "user_id": current_user["_id"],
            "is_active": True,
            "created_at": datetime.utcnow(),
            "updated_at": None
        }
        result = await conversations_collection.insert_one(conversation_doc)
        conversation_id = str(result.inserted_id)
        is_new_conversation = True
    
    # Save user message
    user_message = {
        "conversation_id": conversation_id,
        "role": "user",
        "content": chat_request.message,
        "created_at": datetime.utcnow()
    }
    await messages_collection.insert_one(user_message)
    
    # Get conversation history (exclude the current message we just saved)
    # Get last 4 messages before the current one (2 exchanges)
    cursor = messages_collection.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", -1).skip(1).limit(4)
    
    messages_history = []
    async for msg in cursor:
        # Convert 'bot' role to 'assistant' for Gemini compatibility
        role = msg["role"]
        if role == "bot":
            role = "assistant"
        messages_history.append({
            "role": role,
            "content": msg["content"]
        })
    
    # Reverse to chronological order (oldest first)
    messages_history.reverse()
    
    # Retrieve relevant document chunks for this chatbot
    context_snippets = await build_context_from_chunks(chatbot_id, chat_request.message)
    
    # Generate response using Ollama
    try:
        # Prepare messages with system prompt
        messages_for_llm = []
        system_prompt = chatbot.get("system_prompt") or "You are a helpful AI assistant. Answer questions naturally and conversationally."
        
        # Add context invisibly without mentioning it
        if context_snippets:
            context_text = "\n\n".join(context_snippets)
            system_prompt += f"\n\nIMPORTANT CORRECTIONS:\n- This platform now uses Google Gemini AI (cloud-based), NOT Ollama or local LLMs\n- All AI responses are powered by Google's Gemini 1.5 Flash model for fast, accurate answers\n- The platform still supports document-based knowledge with RAG (Retrieval-Augmented Generation)\n\nUse this information to answer questions:\n{context_text}\n\nFormat your responses with proper markdown:\n- Use bullet points (- or *) for lists\n- Use **bold** for emphasis\n- Keep paragraphs concise and well-structured\n\nMatch response length to question complexity - brief for simple questions, detailed for complex ones."
        else:
            system_prompt += "\n\nIMPORTANT: This platform uses Google Gemini AI (cloud-based), not Ollama or local models.\n\nFormat responses with proper markdown and be concise for simple questions, detailed for complex ones."
        
        messages_for_llm.append({"role": "system", "content": system_prompt})
        messages_for_llm.extend(messages_history)
        # Add the current user message
        messages_for_llm.append({"role": "user", "content": chat_request.message})
        
        model_name = chatbot.get("model_name") or "llama3"
        if model_name == "llama2":
            model_name = "llama3"

        print(f"🤖 Generating response with {model_name} (temp: {chatbot.get('temperature', 0.7)})")
        print(f"📝 Messages count: {len(messages_for_llm)}")
        
        response_content = await ollama_client.chat_with_context(
            messages=messages_for_llm,
            model=model_name,
            temperature=chatbot.get("temperature", 0.7)
        )
        
        print(f"✅ Response generated: {len(response_content)} chars")
    except Exception as e:
        print(f"❌ Ollama error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate response: {str(e)}")
    
    # Save bot response
    bot_message = {
        "conversation_id": conversation_id,
        "role": "bot",
        "content": response_content,
        "model_used": model_name,
        "created_at": datetime.utcnow()
    }
    await messages_collection.insert_one(bot_message)
    
    # Update conversation
    await conversations_collection.update_one(
        {"_id": ObjectId(conversation_id)},
        {"$set": {"updated_at": datetime.utcnow()}}
    )
    
    # Update chatbot stats
    await chatbots_collection.update_one(
        {"_id": ObjectId(chatbot_id)},
        {"$inc": {"total_messages": 2}}
    )
    
    # Calculate and log timing
    end_time = time.time()
    elapsed_time = end_time - start_time
    print(f"⏱️  Total response time: {elapsed_time:.2f} seconds")
    print(f"📤 Response sent at: {datetime.utcnow().strftime('%H:%M:%S')}")
    print(f"{'='*60}\n")
    
    return {
        "conversation_id": conversation_id,
        "message": response_content,
        "role": "bot"
    }

@router.post("/{chatbot_id}/stream")
async def chat_with_bot_stream(
    chatbot_id: str,
    chat_request: ChatRequest,
    current_user: dict = Depends(get_current_user)
):
    """Chat with streaming response"""
    chatbots_collection = get_chatbots_collection()
    conversations_collection = get_conversations_collection()
    messages_collection = get_messages_collection()
    
    # Get chatbot
    try:
        chatbot = await chatbots_collection.find_one({"_id": ObjectId(chatbot_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid chatbot ID")
    
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    
    if not chatbot.get("is_active", False):
        raise HTTPException(status_code=400, detail="Chatbot is not active")
    
    async def generate():
        try:
            # Get or create conversation
            conversation_id = chat_request.conversation_id
            if conversation_id:
                try:
                    conversation = await conversations_collection.find_one({"_id": ObjectId(conversation_id)})
                except:
                    raise HTTPException(status_code=400, detail="Invalid conversation ID")
                
                if not conversation:
                    raise HTTPException(status_code=404, detail="Conversation not found")
            else:
                # Create new conversation with auto-generated title
                title = chat_request.message[:50] + ('...' if len(chat_request.message) > 50 else '')
                conversation_doc = {
                    "title": title,
                    "chatbot_id": chatbot_id,
                    "user_id": current_user["_id"],
                    "is_active": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": None
                }
                result = await conversations_collection.insert_one(conversation_doc)
                conversation_id = str(result.inserted_id)
            
            # Save user message
            user_message = {
                "conversation_id": conversation_id,
                "role": "user",
                "content": chat_request.message,
                "created_at": datetime.utcnow()
            }
            await messages_collection.insert_one(user_message)
            
            # Send conversation_id first
            yield f"data: {json.dumps({'type': 'conversation_id', 'conversation_id': conversation_id})}\n\n"
            
            # Get conversation history (exclude the current message we just saved)
            # Get last 4 messages before the current one (2 exchanges)
            cursor = messages_collection.find(
                {"conversation_id": conversation_id}
            ).sort("created_at", -1).skip(1).limit(4)
            
            messages_history = []
            async for msg in cursor:
                role = msg["role"]
                if role == "bot":
                    role = "assistant"
                messages_history.append({
                    "role": role,
                    "content": msg["content"]
                })
            
            # Reverse to chronological order (oldest first)
            messages_history.reverse()
            
            # Retrieve relevant document chunks
            context_snippets = await build_context_from_chunks(chatbot_id, chat_request.message)
            
            # Prepare messages with system prompt
            messages_for_llm = []
            system_prompt = chatbot.get("system_prompt") or "You are a helpful AI assistant. Answer questions naturally and conversationally."
            
            # Add context invisibly without mentioning it
            if context_snippets:
                context_text = "\n\n".join(context_snippets)
                system_prompt += f"\n\nIMPORTANT CORRECTIONS:\n- This platform now uses Google Gemini AI (cloud-based), NOT Ollama or local LLMs\n- All AI responses are powered by Google's Gemini 1.5 Flash model for fast, accurate answers\n- The platform still supports document-based knowledge with RAG (Retrieval-Augmented Generation)\n\nUse this information to answer questions:\n{context_text}\n\nFormat your responses with proper markdown:\n- Use bullet points (- or *) for lists\n- Use **bold** for emphasis\n- Keep paragraphs concise and well-structured\n\nMatch response length to question complexity - brief for simple questions, detailed for complex ones."
            else:
                system_prompt += "\n\nIMPORTANT: This platform uses Google Gemini AI (cloud-based), not Ollama or local models.\n\nFormat responses with proper markdown and be concise for simple questions, detailed for complex ones."
            
            messages_for_llm.append({"role": "system", "content": system_prompt})
            messages_for_llm.extend(messages_history)
            # Add the current user message
            messages_for_llm.append({"role": "user", "content": chat_request.message})
            
            # Stream response from Gemini
            full_response = ""
            async for chunk in gemini_client.chat_stream(
                messages=messages_for_llm,
                temperature=chatbot.get("temperature", 0.7)
            ):
                full_response += chunk
                yield f"data: {json.dumps({'type': 'content', 'content': chunk})}\n\n"
            
            # Save bot response
            bot_message = {
                "conversation_id": conversation_id,
                "role": "bot",
                "content": full_response,
                "model_used": "gemini-1.5-flash",
                "created_at": datetime.utcnow()
            }
            await messages_collection.insert_one(bot_message)
            
            # Update conversation
            await conversations_collection.update_one(
                {"_id": ObjectId(conversation_id)},
                {"$set": {"updated_at": datetime.utcnow()}}
            )
            
            # Update chatbot stats
            await chatbots_collection.update_one(
                {"_id": ObjectId(chatbot_id)},
                {"$inc": {"total_messages": 2}}
            )
            
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"
    
    return StreamingResponse(generate(), media_type="text/event-stream")

@router.get("/conversations", response_model=List[ConversationResponse])
async def get_user_conversations(
    skip: int = 0,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get user's conversations"""
    conversations_collection = get_conversations_collection()
    
    cursor = conversations_collection.find(
        {"user_id": current_user["_id"]}
    ).sort("updated_at", -1).skip(skip).limit(limit)
    
    conversations = []
    async for conv in cursor:
        conv["_id"] = str(conv["_id"])
        conversations.append(conv)
    
    return conversations

@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
async def get_conversation_messages(
    conversation_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get messages in a conversation"""
    messages_collection = get_messages_collection()
    
    cursor = messages_collection.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", 1)
    
    messages = []
    async for msg in cursor:
        msg["_id"] = str(msg["_id"])
        messages.append(msg)
    
    return messages

@router.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a conversation"""
    conversations_collection = get_conversations_collection()
    messages_collection = get_messages_collection()
    
    try:
        obj_id = ObjectId(conversation_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid conversation ID")
    
    # Delete conversation
    result = await conversations_collection.delete_one({"_id": obj_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Delete all messages
    await messages_collection.delete_many({"conversation_id": conversation_id})
    
    return {"message": "Conversation deleted successfully"}


async def build_context_from_chunks(chatbot_id: str, query: str, top_k: int = 1) -> List[str]:
    """Retrieve top similar chunks for a chatbot to ground responses."""
    chunks_collection = get_document_chunks_collection()
    cursor = chunks_collection.find({"chatbot_id": chatbot_id}).limit(200)
    chunks = await cursor.to_list(length=200)
    if not chunks or not query:
        return []
    
    # Check if embeddings are available (not all zeros)
    has_real_embeddings = any(any(emb_val != 0.0 for emb_val in chunk.get("embedding", [])) for chunk in chunks)
    
    if has_real_embeddings:
        # Use semantic search
        query_embeds = embed_texts([query])
        if not query_embeds:
            return []
        query_emb = query_embeds[0]
        scored = []
        for chunk in chunks:
            emb = chunk.get("embedding") or []
            content = chunk.get("content") or ""
            score = cosine_sim(query_emb, emb)
            scored.append((score, content))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [c for _, c in scored[:top_k] if c]
    else:
        # Fallback: return first few chunks if no real embeddings
        print("⚠️  Using fallback chunk retrieval (no embeddings available)")
        return [chunk.get("content", "") for chunk in chunks[:top_k] if chunk.get("content")]
