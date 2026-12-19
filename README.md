# Chatbot Manager

A full-stack chatbot management application built with React, Vite, FastAPI, MongoDB, and Google Gemini.

## Features

- JWT-based authentication
- Role-based user management
- Chatbot creation and configuration
- Streaming AI chat
- Conversation history
- Document uploads
- Dashboard analytics
- Light and dark themes

## Technology Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Python, FastAPI, MongoDB Motor, Google Gemini
- **Database:** MongoDB
- **Authentication:** JWT

## Setup

### Backend

```bash
cd server
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python run.py
```

Configure `server/.env`:

```dotenv
MONGO_URL=mongodb://localhost:27017
MONGO_DB_NAME=eighthex_chatbot
SECRET_KEY=replace-with-a-random-secret
GOOGLE_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-1.5-flash
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

API documentation: `http://localhost:8000/api/docs`

### Frontend

```bash
cd client
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Project Structure

```text
client/  # React and Vite application
server/  # FastAPI application
  app/
    api/v1/     # API routes
    core/       # Configuration and integrations
    models/     # MongoDB models
    schemas/    # Pydantic schemas
```

## Commands

```bash
npm run dev
npm run build
npm run lint
```

```bash
python run.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
