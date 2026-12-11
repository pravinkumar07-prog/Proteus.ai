from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, chat, files, folders, shares
from app.core.config import get_settings
from app.core.database import init_db
from app.core.rate_limit import RateLimitMiddleware

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Self-hosted personal cloud storage platform with RAG AI chatbot.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware)

app.include_router(auth.router)
app.include_router(folders.router)
app.include_router(files.router)
app.include_router(shares.router)
app.include_router(chat.router)


@app.get("/api/health", tags=["Health"])
async def health_check():
    provider = settings.LLM_PROVIDER.lower()
    llm_configured = (
        (provider == "gemini" and bool(settings.GEMINI_API_KEY))
        or (provider == "openai" and bool(settings.OPENAI_API_KEY))
    )
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "storage_backend": settings.STORAGE_BACKEND,
        "database": "postgresql+pgvector" if settings.is_postgres else "sqlite",
        "llm_provider": provider if llm_configured else "local-extractive-fallback",
        "llm_configured": llm_configured,
    }
