"""
Ollama client for local LLM integration
"""
import ollama
import asyncio
from typing import List, Dict, Optional, AsyncGenerator
from app.core.config import settings

class OllamaClient:
    """Client for interacting with local Ollama instance"""
    
    def __init__(self):
        self.host = settings.OLLAMA_HOST
        self.model = settings.OLLAMA_MODEL
        self.timeout = settings.OLLAMA_TIMEOUT
        self.client = ollama.AsyncClient(host=self.host)
    
    async def test_connection(self) -> bool:
        """Test connection to Ollama server"""
        try:
            models = await self.client.list()
            return True
        except Exception as e:
            raise Exception(f"Failed to connect to Ollama: {str(e)}")
    
    async def list_models(self) -> List[Dict]:
        """List available models"""
        try:
            response = await self.client.list()
            return response.get('models', [])
        except Exception as e:
            raise Exception(f"Failed to list models: {str(e)}")
    
    async def pull_model(self, model_name: str) -> Dict:
        """Pull a model from Ollama"""
        try:
            response = await self.client.pull(model_name)
            return {"status": "success", "model": model_name}
        except Exception as e:
            raise Exception(f"Failed to pull model: {str(e)}")
    
    async def generate_response(
        self,
        prompt: str,
        model: Optional[str] = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> str:
        """Generate a response from the LLM"""
        try:
            model_name = model or self.model
            
            messages = []
            if system_prompt:
                messages.append({
                    "role": "system",
                    "content": system_prompt
                })
            
            messages.append({
                "role": "user",
                "content": prompt
            })
            
            response = await self.client.chat(
                model=model_name,
                messages=messages,
                options={
                    "temperature": temperature,
                    "num_predict": max_tokens
                }
            )
            
            return response['message']['content']
        except Exception as e:
            raise Exception(f"Failed to generate response: {str(e)}")
    
    async def generate_stream(
        self,
        prompt: str,
        model: Optional[str] = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """Generate streaming response from the LLM"""
        try:
            model_name = model or self.model
            
            messages = []
            if system_prompt:
                messages.append({
                    "role": "system",
                    "content": system_prompt
                })
            
            messages.append({
                "role": "user",
                "content": prompt
            })
            
            # await returns an AsyncIterator that we can iterate over
            stream = await self.client.chat(
                model=model_name,
                messages=messages,
                stream=True,
                options={"temperature": temperature}
            )
            
            async for chunk in stream:
                if 'message' in chunk and 'content' in chunk['message']:
                    yield chunk['message']['content']
        except Exception as e:
            yield f"Error: {str(e)}"
    
    async def chat_with_context(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7
    ) -> str:
        """Chat with conversation context"""
        try:
            model_name = model or self.model
            
            print(f"🔄 Calling Ollama with model: {model_name}")
            
            response = await asyncio.wait_for(
                self.client.chat(
                    model=model_name,
                    messages=messages,
                    options={
                        "temperature": temperature,
                        "num_predict": 512,  # Reasonable limit for quality responses
                        "num_ctx": 4096,  # Standard context window
                        "top_k": 40,
                        "top_p": 0.9
                    }
                ),
                timeout=60.0  # 1 minute timeout
            )
            
            content = response['message']['content']
            print(f"✅ Ollama response received: {len(content)} chars")
            return content
        except asyncio.TimeoutError:
            print("⏱️ Ollama timeout after 120 seconds")
            raise Exception("Ollama request timed out after 120 seconds")
        except Exception as e:
            print(f"❌ Ollama error: {type(e).__name__}: {str(e)}")
            raise Exception(f"Failed to chat with context: {str(e)}")
    
    async def get_embeddings(self, text: str, model: str = "llama2") -> List[float]:
        """Get text embeddings"""
        try:
            response = await self.client.embeddings(
                model=model,
                prompt=text
            )
            return response.get('embedding', [])
        except Exception as e:
            raise Exception(f"Failed to get embeddings: {str(e)}")
    
    async def chat_stream(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """Stream chat response with conversation context"""
        try:
            model_name = model or self.model
            
            # await returns an AsyncIterator that we can iterate over
            stream = await self.client.chat(
                model=model_name,
                messages=messages,
                stream=True,
                options={
                    "temperature": temperature,
                    "num_predict": 512,  # Reasonable limit for quality responses
                    "num_ctx": 4096,  # Standard context window
                    "top_k": 40,
                    "top_p": 0.9
                }
            )
            
            async for chunk in stream:
                if 'message' in chunk and 'content' in chunk['message']:
                    yield chunk['message']['content']
        except Exception as e:
            print(f"❌ Streaming error in chat_stream: {type(e).__name__}: {str(e)}")
            import traceback
            traceback.print_exc()
            yield f"Error: {str(e)}"

# Global Ollama client instance
ollama_client = OllamaClient()
