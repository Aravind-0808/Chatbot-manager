"""
Dashboard endpoints for analytics and statistics
"""
from fastapi import APIRouter, Depends
from datetime import datetime, timedelta
from app.core.security import get_current_user
from app.core.database import (
    get_chatbots_collection,
    get_users_collection,
    get_documents_collection,
    get_messages_collection,
    get_conversations_collection
)

router = APIRouter()

@router.get("/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    """Get dashboard statistics"""
    chatbots_collection = get_chatbots_collection()
    users_collection = get_users_collection()
    documents_collection = get_documents_collection()
    messages_collection = get_messages_collection()
    conversations_collection = get_conversations_collection()
    
    # Get current counts
    total_chatbots = await chatbots_collection.count_documents({})
    total_documents = await documents_collection.count_documents({"status": "indexed"})
    total_users = await users_collection.count_documents({"is_active": True})
    total_chats = await conversations_collection.count_documents({})
    
    # Get today's chats
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_chats = await conversations_collection.count_documents({
        "created_at": {"$gte": today_start}
    })
    
    # Calculate last week's data for growth comparison
    week_ago = datetime.utcnow() - timedelta(days=7)
    
    # Chatbots growth
    last_week_chatbots = await chatbots_collection.count_documents({
        "created_at": {"$lt": week_ago}
    })
    chatbot_growth = calculate_growth(total_chatbots, last_week_chatbots)
    
    # Documents growth
    last_week_docs = await documents_collection.count_documents({
        "status": "indexed",
        "created_at": {"$lt": week_ago}
    })
    document_growth = calculate_growth(total_documents, last_week_docs)
    
    # Users growth
    last_week_users = await users_collection.count_documents({
        "is_active": True,
        "created_at": {"$lt": week_ago}
    })
    user_growth = calculate_growth(total_users, last_week_users)
    
    return {
        "stats": [
            {
                "label": "Total Chatbots",
                "value": str(total_chatbots),
                "change": chatbot_growth,
                "trend": "up" if not chatbot_growth.startswith("-") else "down"
            },
            {
                "label": "Documents Indexed",
                "value": str(total_documents),
                "change": document_growth,
                "trend": "up" if not document_growth.startswith("-") else "down"
            },
            {
                "label": "Total Chats",
                "value": f"{total_chats / 1000:.1f}k" if total_chats >= 1000 else str(total_chats),
                "change": f"+ {today_chats} today",
                "trend": "up"
            },
            {
                "label": "Active Users",
                "value": str(total_users),
                "change": user_growth,
                "trend": "up" if not user_growth.startswith("-") else "down"
            }
        ]
    }

def calculate_growth(current: int, previous: int) -> str:
    """Calculate growth percentage"""
    if previous == 0:
        return "+ 100 %" if current > 0 else "0 %"
    
    growth = ((current - previous) / previous) * 100
    sign = "+" if growth >= 0 else ""
    return f"{sign} {abs(growth):.1f} %"

@router.get("/chat-activity")
async def get_chat_activity(current_user: dict = Depends(get_current_user)):
    """Get chat activity for the last 12 days"""
    messages_collection = get_messages_collection()
    
    # Get messages from last 12 days
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=12)
    
    pipeline = [
        {
            "$match": {
                "created_at": {"$gte": start_date, "$lte": end_date},
                "role": "user"
            }
        },
        {
            "$group": {
                "_id": {
                    "$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}
                },
                "count": {"$sum": 1}
            }
        },
        {
            "$sort": {"_id": 1}
        }
    ]
    
    cursor = messages_collection.aggregate(pipeline)
    daily_counts = {}
    async for doc in cursor:
        daily_counts[doc["_id"]] = doc["count"]
    
    # Format for frontend
    chart_data = []
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    for i in range(12):
        date = end_date - timedelta(days=11 - i)
        date_str = date.strftime("%Y-%m-%d")
        day_name = days[date.weekday()]
        
        chart_data.append({
            "name": day_name,
            "chats": daily_counts.get(date_str, 0)
        })
    
    return {"data": chart_data}

@router.get("/bot-distribution")
async def get_bot_distribution(current_user: dict = Depends(get_current_user)):
    """Get chatbot usage distribution"""
    chatbots_collection = get_chatbots_collection()
    conversations_collection = get_conversations_collection()
    
    # Get all active chatbots
    cursor = chatbots_collection.find({"is_active": True})
    chatbots = await cursor.to_list(length=None)
    
    # Count conversations for each chatbot
    bot_usage = []
    for bot in chatbots:
        bot_id = str(bot["_id"])
        count = await conversations_collection.count_documents({"chatbot_id": bot_id})
        bot_usage.append({
            "name": bot.get("name", "Unknown"),
            "count": count
        })
    
    # Sort by usage and take top 5
    bot_usage.sort(key=lambda x: x["count"], reverse=True)
    top_bots = bot_usage[:5]
    
    # Calculate total for percentages
    total_conversations = sum(bot["count"] for bot in top_bots)
    
    # If no conversations yet, return empty data
    if total_conversations == 0:
        return {"data": []}
    
    distribution = []
    colors = [
        "oklch(54.6% 0.245 262.881)",
        "oklch(60% 0.2 262.881)",
        "oklch(70% 0.15 262.881)",
        "oklch(80% 0.1 262.881)",
        "#cbd5e1"
    ]
    
    for i, bot in enumerate(top_bots):
        count = bot["count"]
        percentage = round((count / total_conversations * 100) if total_conversations > 0 else 0)
        if percentage > 0:  # Only include bots with usage
            distribution.append({
                "name": bot["name"],
                "value": percentage,
                "color": colors[i] if i < len(colors) else colors[-1]
            })
    
    return {"data": distribution}

@router.get("/recent-activity")
async def get_recent_activity(
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """Get recent activity"""
    conversations_collection = get_conversations_collection()
    messages_collection = get_messages_collection()
    users_collection = get_users_collection()
    chatbots_collection = get_chatbots_collection()
    
    # Get recent conversations
    cursor = conversations_collection.find().sort("updated_at", -1).limit(limit)
    
    activities = []
    async for conv in cursor:
        # Get user
        user = await users_collection.find_one({"_id": conv["user_id"]})
        # Get chatbot
        chatbot = await chatbots_collection.find_one({"_id": conv["chatbot_id"]})
        # Get last message
        last_message = await messages_collection.find_one(
            {"conversation_id": str(conv["_id"])},
            sort=[("created_at", -1)]
        )
        
        if user and chatbot and last_message:
            activities.append({
                "user": user.get("full_name", "Unknown"),
                "chatbot": chatbot.get("name", "Unknown"),
                "message": last_message.get("content", "")[:50] + "...",
                "time": conv.get("updated_at", conv.get("created_at")).isoformat()
            })
    
    return {"activities": activities}
