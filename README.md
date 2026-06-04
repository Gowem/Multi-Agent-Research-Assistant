# Multi-Agent Research Assistant

An AI-powered research workspace that turns a user question and optional uploaded documents into a structured, cited report. The backend uses FastAPI, LangGraph, LangChain, and pluggable LLM providers. The frontend is a Vite + React + TypeScript app with document upload, streaming research progress, and a polished report viewer.

## Features

- Multi-agent workflow: planner, researcher, and writer agents
- Streaming research responses over Server-Sent Events
- Document upload for `.pdf`, `.txt`, and `.md` files
- Local development vector storage for uploaded documents
- Web search through Tavily when configured, with DuckDuckGo fallback
- LLM provider support for Groq, Anthropic, and OpenAI
- React frontend with Tailwind CSS, Framer Motion, and Lucide icons
- Optional Docker Compose stack for backend, frontend, PostgreSQL, Redis, ChromaDB, and MLflow

## Tech Stack

| Layer | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | FastAPI, LangGraph, LangChain |
| LLMs | Groq, Anthropic, OpenAI |
| Search | Tavily, DuckDuckGo |
| Storage | Local JSON vector store for dev, ChromaDB for Docker/remote |
| Infra | Docker Compose, Redis, PostgreSQL, MLflow |

## Project Structure

```text
.
├── backend/
│   ├── agents/          # Planner, researcher, writer, orchestration graph
│   ├── api/             # FastAPI routes
│   ├── core/            # Settings, state, LLM provider selection
│   ├── services/        # Cache and vector store services
│   ├── main.py          # FastAPI app entrypoint
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   └── types/
│   └── package.json
├── docker-compose.yml
├── start-dev.ps1
└── start.bat
```

## Prerequisites

- Python 3.11+
- Node.js 18+
- At least one LLM API key:
  - `GROQ_API_KEY` is recommended for local development
  - `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` are also supported

## Environment Setup

Create a backend environment file:

```powershell
Copy-Item backend\.env.example backend\.env
```

Then edit `backend/.env` and add at least one provider key:

```env
GROQ_API_KEY=your_groq_key
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
TAVILY_API_KEY=
```

`TAVILY_API_KEY` is optional. If it is not configured, the app uses DuckDuckGo search.

## Run Locally

From the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-dev.ps1
```

This starts:

- Backend: `http://localhost:8000`
- Frontend: `http://localhost:3000`
- API docs: `http://localhost:8000/docs`

## Manual Development Start

Backend:

```powershell
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

## Docker Compose

To run the full stack:

```powershell
docker compose up --build
```

Services:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- ChromaDB: `http://localhost:8001`
- MLflow: `http://localhost:5001`

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/research` | Run a complete research request |
| `POST` | `/api/research/stream` | Stream agent progress and report tokens |
| `POST` | `/api/upload/{session_id}` | Upload `.pdf`, `.txt`, or `.md` documents for a session |

## Document Uploads

Uploaded documents are parsed, chunked, embedded, and stored for the current research session. Local development stores vectors under `data/local_vectors`, which is ignored by git. The Docker path can use ChromaDB through the configured `CHROMA_HOST` and `CHROMA_PORT`.

Supported upload types:

- PDF
- Plain text
- Markdown

Maximum file size: 10 MB.

## Useful Commands

Frontend production build:

```powershell
cd frontend
npm.cmd run build
```

Backend import and syntax check:

```powershell
python -m compileall backend
```

Health check:

```powershell
Invoke-RestMethod http://localhost:8000/api/health
```

## Notes

- Do not commit `backend/.env`; it is ignored by git.
- If a real API key was ever placed in an example file, rotate that key before publishing.
- On Windows PowerShell, prefer `npm.cmd` if `npm` is blocked by execution policy.
