# EightHex Chatbot Manager - Backend API

FastAPI backend with MongoDB and Ollama (local LLM) integration.

## Features

- 🔐 JWT Authentication with role-based access control
- 🤖 Local LLM integration using Ollama
- 📊 MongoDB database for scalability
- 💬 Real-time chat with AI chatbots
- 📁 Document upload and knowledge base management
- 📈 Analytics and dashboard statistics
- 🔄 Streaming responses support

## Prerequisites

- Python 3.9+
- MongoDB (running locally or remote)
- Ollama (for local LLM)

## Installation

1. **Clone the repository and navigate to server directory**
```bash
cd server
```

2. **Create virtual environment**
```bash
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Set up environment variables**
```bash
copy .env.example .env
```

Edit `.env` and configure your settings:
- MongoDB connection string
- JWT secret key
- Ollama configuration

5. **Install and run Ollama**

Download from: https://ollama.ai

```bash
# Start Ollama server
ollama serve

# Pull a model (in another terminal)
ollama pull llama2
# or
ollama pull mistral
```

6. **Run MongoDB**

Make sure MongoDB is running on `mongodb://localhost:27017` or update your `.env` file.

## Running the Server

```bash
# Development mode with auto-reload
python run.py

# Or using uvicorn directly
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- API: http://localhost:8000
- Swagger Docs: http://localhost:8000/api/docs
- ReDoc: http://localhost:8000/api/redoc

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh token
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/logout` - Logout

### Users (Admin only)
- `GET /api/v1/users/` - List all users
- `GET /api/v1/users/{id}` - Get user by ID
- `POST /api/v1/users/` - Create user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user
- `GET /api/v1/users/stats/summary` - User statistics

### Chatbots
- `GET /api/v1/chatbots/` - List chatbots
- `GET /api/v1/chatbots/{id}` - Get chatbot
- `POST /api/v1/chatbots/` - Create chatbot
- `PUT /api/v1/chatbots/{id}` - Update chatbot
- `DELETE /api/v1/chatbots/{id}` - Delete chatbot
- `GET /api/v1/chatbots/stats/summary` - Chatbot stats

### Chat
- `POST /api/v1/chat/{chatbot_id}` - Chat with bot
- `POST /api/v1/chat/{chatbot_id}/stream` - Streaming chat
- `GET /api/v1/chat/conversations` - Get user conversations
- `GET /api/v1/chat/conversations/{id}/messages` - Get messages
- `DELETE /api/v1/chat/conversations/{id}` - Delete conversation

### Documents
- `GET /api/v1/documents/` - List documents
- `GET /api/v1/documents/{id}` - Get document
- `POST /api/v1/documents/upload` - Upload document
- `DELETE /api/v1/documents/{id}` - Delete document
- `GET /api/v1/documents/stats/summary` - Document stats

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/chat-activity` - Chat activity chart
- `GET /api/v1/dashboard/bot-distribution` - Bot usage distribution
- `GET /api/v1/dashboard/recent-activity` - Recent activity

## Project Structure

```
server/
├── main.py                 # FastAPI application entry point
├── run.py                  # Server run script
├── requirements.txt        # Python dependencies
├── .env.example           # Environment variables template
├── app/
│   ├── __init__.py
│   ├── api/               # API routes
│   │   └── v1/
│   │       ├── endpoints/ # Endpoint handlers
│   │       └── router.py  # Main router
│   ├── core/              # Core functionality
│   │   ├── config.py      # Configuration
│   │   ├── database.py    # MongoDB connection
│   │   ├── security.py    # Authentication
│   │   └── ollama_client.py # Ollama integration
│   ├── schemas/           # Pydantic schemas
│   └── models/            # (Legacy SQLAlchemy models)
└── uploads/               # Uploaded files
```

## Testing with cURL

**Register a user:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123","full_name":"Admin User"}'
```

**Login:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

**Create a chatbot:**
```bash
curl -X POST "http://localhost:8000/api/v1/chatbots/" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name":"Support Bot",
    "role":"Customer Service",
    "system_prompt":"You are a helpful customer support assistant.",
    "model_name":"llama2"
  }'
```

**Chat with bot:**
```bash
curl -X POST "http://localhost:8000/api/v1/chat/CHATBOT_ID" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello, how can you help me?"}'
```

## Available Ollama Models

- `llama2` - Meta's LLaMA 2
- `mistral` - Mistral 7B
- `codellama` - Code-specialized LLaMA
- `phi` - Microsoft Phi-2
- And many more at https://ollama.ai/library

Pull models with: `ollama pull <model-name>`

## MongoDB Collections

- `users` - User accounts
- `chatbots` - AI chatbot configurations
- `conversations` - Chat conversations
- `messages` - Individual chat messages
- `documents` - Uploaded knowledge base documents

## License

MIT
