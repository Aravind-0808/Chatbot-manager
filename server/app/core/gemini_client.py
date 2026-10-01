"""
Google Gemini client for AI responses
"""
from google import genai
from google.genai import types
from typing import List, Dict, AsyncGenerator
from app.core.config import settings

class GeminiClient:
    """Client for interacting with Google Gemini API"""
    
    def __init__(self):
        self.api_key = settings.GOOGLE_API_KEY
        self.model_name = settings.GEMINI_MODEL
        self.client = genai.Client(api_key=self.api_key)
    
    async def test_connection(self) -> bool:
        """Test connection to Gemini API"""
        try:
            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents="Hi"
            )
            return True
        except Exception as e:
            raise Exception(f"Failed to connect to Gemini: {str(e)}")
    
    async def chat_stream(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """Stream chat response with conversation context"""
        try:
            # Convert messages to Gemini format
            contents = []
            system_instruction = None
            
            for msg in messages:
                role = msg.get("role")
                content = msg.get("content", "")
                
                if role == "system":
                    system_instruction = content
                elif role == "user":
                    contents.append(types.Content(
                        role="user",
                        parts=[types.Part(text=content)]
                    ))
                elif role == "assistant":
                    contents.append(types.Content(
                        role="model",
                        parts=[types.Part(text=content)]
                    ))
            
            # Generate with streaming
            config = types.GenerateContentConfig(
                temperature=temperature,
                max_output_tokens=512,
                system_instruction=system_instruction if system_instruction else None
            )
            
            response = await self.client.aio.models.generate_content_stream(
                model=self.model_name,
                contents=contents,
                config=config
            )
            
            # Stream response
            chunk_count = 0
            text_yielded = False
            async for chunk in response:
                chunk_count += 1
                if hasattr(chunk, 'text') and chunk.text:
                    yield chunk.text
                    text_yielded = True
                elif hasattr(chunk, 'candidates') and chunk.candidates:
                    for candidate in chunk.candidates:
                        if hasattr(candidate, 'content') and candidate.content:
                            # Check if parts exists and is not None
                            if hasattr(candidate.content, 'parts') and candidate.content.parts:
                                for part in candidate.content.parts:
                                    if hasattr(part, 'text') and part.text:
                                        yield part.text
                                        text_yielded = True
            
            if chunk_count == 0:
                yield "Sorry, I didn't receive a response. Please try again."
            elif not text_yielded:
                yield "Sorry, I received an empty response. Please try again."
                    
        except Exception as e:
            print(f"❌ Gemini streaming error: {type(e).__name__}: {str(e)}")
            import traceback
            traceback.print_exc()
            yield f"Error: {str(e)}"

# Global Gemini client instance
gemini_client = GeminiClient()
