from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "Proteus"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "dev-secret-key-change-in-production-selfcloud-ai"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://localhost:8080"

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./selfcloud_dev.db"
    SYNC_DATABASE_URL: str = "sqlite:///./selfcloud_dev.db"

    # Redis & Celery
    REDIS_URL: str = "redis://localhost:6379/0"
    USE_CELERY: bool = False

    # Object Storage
    STORAGE_BACKEND: str = "local"  # "minio" or "local"
    MINIO_ENDPOINT: str = "minio:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin123"
    MINIO_BUCKET: str = "selfcloud-files"
    MINIO_SECURE: bool = False
    LOCAL_STORAGE_DIR: str = "./local_storage"

    # Quotas & Validation
    MAX_UPLOAD_SIZE_MB: int = 50
    DEFAULT_STORAGE_QUOTA_MB: int = 1024
    RATE_LIMIT_REQUESTS: int = 120
    RATE_LIMIT_WINDOW_SECONDS: int = 60

    ALLOWED_EXTENSIONS: set[str] = {
        ".pdf", ".docx", ".doc", ".txt", ".md", ".csv", ".json", ".xml", ".yaml", ".yml",
        ".py", ".js", ".ts", ".tsx", ".jsx", ".html", ".css", ".sql", ".sh",
        ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg",
        ".mp3", ".wav", ".mp4", ".webm", ".zip",
    }

    # OAuth (Google Sign-In — never hardcode credentials)
    GOOGLE_CLIENT_ID: str = ""

    # AI / LLM Provider (never hardcode keys)
    LLM_PROVIDER: str = "gemini"  # gemini | openai | local
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_EMBEDDING_MODEL: str = "gemini-embedding-001"

    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_EMBEDDING_MODEL: str = "text-embedding-3-small"

    EMBEDDING_DIM: int = 768

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def max_upload_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    @property
    def default_quota_bytes(self) -> int:
        return self.DEFAULT_STORAGE_QUOTA_MB * 1024 * 1024

    @property
    def is_postgres(self) -> bool:
        return self.DATABASE_URL.startswith("postgresql")


@lru_cache
def get_settings() -> Settings:
    return Settings()
