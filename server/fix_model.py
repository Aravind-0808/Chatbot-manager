"""
Quick fix: Update chatbot model from mistral to llama3
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

async def fix_chatbot_model():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client.eighthex_chatbot
    
    # Find chatbot with llama3 model
    chatbot = await db.chatbots.find_one({"model_name": "llama3"})
    
    if chatbot:
        chatbot_id = chatbot['_id']
        print(f"Found chatbot: {chatbot['name']} (ID: {chatbot_id})")
        print(f"Current model: {chatbot.get('model_name', 'N/A')}")
        
        # Update to phi3:mini
        result = await db.chatbots.update_one(
            {"_id": chatbot_id},
            {"$set": {"model_name": "phi3:mini"}}
        )
        
        if result.modified_count > 0:
            print(f"✅ Updated model to phi3:mini")
        else:
            print("⚠️  No changes made")
    else:
        print("No chatbot found with llama3 model")
        
        # Show all chatbots and their models
        print("\nAll chatbots:")
        async for bot in db.chatbots.find():
            print(f"  - {bot['name']}: {bot.get('model_name', 'N/A')}")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(fix_chatbot_model())
