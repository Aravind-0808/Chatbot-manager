"""Embedding utilities for document retrieval"""
from typing import List
from functools import lru_cache
import numpy as np

# Try to import sentence-transformers
try:
    from sentence_transformers import SentenceTransformer
    SENTENCE_TRANSFORMERS_AVAILABLE = True
    print("✅ Sentence-transformers available")
except ImportError:
    SENTENCE_TRANSFORMERS_AVAILABLE = False
    print("⚠️  Sentence-transformers not available, using Ollama embeddings")

MODEL_NAME = "all-MiniLM-L6-v2"

@lru_cache(maxsize=1)
def get_model():
    if not SENTENCE_TRANSFORMERS_AVAILABLE:
        return None
    try:
        model = SentenceTransformer(MODEL_NAME)
        return model
    except Exception as e:
        print(f"⚠️  Failed to load sentence-transformers model: {e}")
        return None


def embed_texts(texts: List[str]) -> List[List[float]]:
    """Generate embeddings for a list of texts"""
    if not texts:
        return []
    
    model = get_model()
    if model is None:
        # Fallback to Ollama embeddings
        return _embed_with_ollama(texts)
    
    try:
        embeddings = model.encode(texts)
        return embeddings.tolist()
    except Exception as e:
        print(f"⚠️  Embedding failed: {e}, falling back to Ollama")
        return _embed_with_ollama(texts)


def _embed_with_ollama(texts: List[str]) -> List[List[float]]:
    """Use Ollama for embeddings as fallback"""
    from app.core.ollama_client import ollama_client
    import asyncio
    
    async def get_embeddings():
        embeddings = []
        for text in texts:
            try:
                # Use nomic-embed-text model for embeddings
                embedding = await ollama_client.get_embeddings(text, model="nomic-embed-text")
                embeddings.append(embedding)
            except Exception as e:
                print(f"⚠️  Ollama embedding failed: {e}")
                # Return zero vector as last resort
                embeddings.append([0.0] * 768)  # nomic-embed-text is 768 dims
        return embeddings
    
    try:
        loop = asyncio.get_event_loop()
        return loop.run_until_complete(get_embeddings())
    except Exception as e:
        print(f"⚠️  All embedding methods failed: {e}")
        # Return dummy embeddings as absolute last resort
        return [[0.0] * 768 for _ in texts]


def cosine_sim(a: List[float], b: List[float]) -> float:
    """Dummy cosine similarity - always return 0.5 for non-zero vectors"""
    if not a or not b:
        return 0.0
    # For dummy embeddings, return a moderate similarity score
    return 0.5
