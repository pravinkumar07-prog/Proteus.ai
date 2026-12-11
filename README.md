# Proteus

> **Self-hosted personal cloud storage platform with a 3D cyberpunk UI and a streaming RAG AI chatbot that searches, summarizes, and cites your uploaded files.**

---

## Features

- **3D Cyberpunk Frontend (React + Vite + TypeScript + Tailwind + Framer Motion + Three.js / R3F + Drei)**
  - Full-screen 3D Landing Page with floating rotating cloud/data-node core, particle field, and mouse parallax.
  - **3D Spatial File Explorer**: Folders render as floating glowing neon cubes and files as orbiting holographic cards — plus instant **Grid** and **List** view toggles.
  - **Drag-and-Drop Upload** with an animated neon SVG progress ring.
  - **Floating AI Chat Widget** with live SSE streaming, typing animation, and clickable source file citations.
  - **File Viewer** for PDFs, images, text, and code, plus version history and one-click AI summarization.
  - **Shared Files** manager with expiring public links (`/s/:token`) and download counters.
  - **Responsive & Lightweight Fallback**: Automatically switches to reduced 3D mode on mobile or low-end devices (also toggleable in the navbar & Settings).

- **Async FastAPI Backend + PostgreSQL (`pgvector`) + MinIO + Celery + Redis**
  - JWT access + refresh tokens, `bcrypt` password hashing, and strict per-user data isolation.
  - Upload, download, rename, delete, nested folders, automatic **file versioning**, storage quota enforcement, and expiring share links.
  - Background ingestion pipeline (Celery + Redis): extracts text from **PDF, DOCX, TXT/Markdown/Code, and Images (OCR via Tesseract)**, chunks it, embeds it, and stores 768-dim vectors in `pgvector`.
  - **Hybrid RAG Search**: Combines `pgvector` cosine similarity with keyword fallback, configurable via `.env` for **Gemini**, **OpenAI-compatible** providers, or zero-key **local extractive fallback**.
  - Security: CORS, sliding-window rate limiting, file type/size validation, and filename/input sanitization.

---

## Architecture

```mermaid
flowchart LR
    U[Browser\nReact + R3F + Tailwind] -->|HTTP / SSE| FE[Nginx Frontend :3000]
    FE -->|/api/*| API[FastAPI Backend :8000]
    API --> PG[(PostgreSQL 16\n+ pgvector)]
    API --> S3[(MinIO S3 :9000)]
    API --> RD[(Redis :6379)]
    RD --> W[Celery Worker\nOCR / PDF / DOCX / Embed]
    W --> S3
    W --> PG
    W --> LLM[Gemini / OpenAI-compatible\nLLM & Embeddings]
    API --> LLM
```

---

## Quick Start (Docker Compose)

1. **Create your `.env` file** from the template:
   ```bash
   cp .env.example .env
   ```
   *(Optional)* Add your `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env` (never hardcode keys). If left blank, Proteus automatically runs in local semantic-hash + extractive RAG mode!

2. **Start the entire stack**:
   ```bash
   docker compose up --build
   ```

3. **Open the app**:
   - **Frontend UI**: http://localhost:3000
   - **FastAPI OpenAPI Docs**: http://localhost:8000/docs
   - **MinIO Console**: http://localhost:9001 (`minioadmin` / `minioadmin123`)

---

## Sign in with Google Setup (Optional)

1. Open **Google Cloud Console → APIs & Services → Credentials → Create Credentials → OAuth client ID (Web application)**.
2. Add your frontend origins under **Authorized JavaScript origins** (e.g., `http://localhost:5173` for dev, `http://localhost:3000` for Docker).
3. Copy the Client ID into `.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
4. Restart the backend — the frontend automatically detects `GOOGLE_CLIENT_ID` via `GET /api/auth/providers` and renders the Google Sign-In button on `/auth`.

---

## Local Development (Without Docker)

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
*(In local dev without Postgres/MinIO/Redis, the backend automatically uses SQLite, local filesystem storage, and FastAPI background tasks.)*

### Run Backend Unit Tests
```bash
cd backend
pytest -v
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

---

## Screenshots

| View | Description |
| :--- | :--- |
| **Landing Page (3D)** | Full-screen Three.js neon data-cloud core with particle field, mouse parallax, and glowing "Get Started" CTA. |
| **3D Spatial Dashboard** | Floating neon folder cubes, orbiting holographic file cards, drag-and-drop upload progress ring, and Grid/List toggle. |
| **Streaming AI Chat** | Floating cyberpunk glass panel with live SSE token streaming and clickable source file citations. |
| **File Viewer & Versions** | Inline PDF/Image/Text preview, version history downloads, and one-click AI document summarization. |

*(Add your own screenshots in `docs/screenshots/` after launching the app.)*
