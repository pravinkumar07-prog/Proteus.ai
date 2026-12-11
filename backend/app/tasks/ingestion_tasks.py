import asyncio

from app.tasks.celery_app import celery_app
from app.services.ingestion import process_file_ingestion


@celery_app.task(name="selfcloud.ingest_file", bind=True, max_retries=3)
def ingest_file_task(self, file_id: str) -> dict:
    """Celery background task: extract text, chunk, embed, and save to pgvector."""
    try:
        asyncio.run(process_file_ingestion(file_id))
        return {"status": "indexed", "file_id": file_id}
    except Exception as exc:
        raise self.retry(exc=exc, countdown=10)
