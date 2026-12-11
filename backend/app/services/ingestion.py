from typing import List

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.embedding import DocumentChunk
from app.models.file import FileItem
from app.services.embeddings import embed_text
from app.services.extractor import extract_text
from app.services.storage import get_storage


def chunk_text(text: str, chunk_size: int = 700, overlap: int = 120) -> List[str]:
    cleaned = " ".join((text or "").split())
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    chunks: List[str] = []
    start = 0
    while start < len(cleaned):
        end = min(start + chunk_size, len(cleaned))
        chunk = cleaned[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(cleaned):
            break
        start = max(end - overlap, start + 1)
    return chunks


async def process_file_ingestion(file_id: str, session: AsyncSession | None = None) -> None:
    """Extract text, chunk, embed, and store vectors for a given file."""
    owns_session = session is None
    db = session if session is not None else AsyncSessionLocal()

    try:
        result = await db.execute(select(FileItem).where(FileItem.id == file_id))
        file_item = result.scalar_one_or_none()
        if not file_item:
            return

        storage = get_storage()
        raw_bytes = storage.get_bytes(file_item.storage_key)
        extracted = extract_text(file_item.name, file_item.mime_type, raw_bytes)

        # Prepend filename context so queries like "find my OS notes" match strongly
        searchable_text = f"Filename: {file_item.name}\n\n{extracted}".strip()
        chunks = chunk_text(searchable_text)
        if not chunks:
            chunks = [f"Filename: {file_item.name} ({file_item.mime_type})"]

        await db.execute(delete(DocumentChunk).where(DocumentChunk.file_id == file_item.id))

        for idx, chunk_content in enumerate(chunks):
            vec = await embed_text(chunk_content)
            db.add(
                DocumentChunk(
                    file_id=file_item.id,
                    user_id=file_item.user_id,
                    chunk_index=idx,
                    content=chunk_content,
                    embedding=vec,
                )
            )

        file_item.extracted_text = extracted[:50000]
        file_item.index_status = "indexed"
        await db.commit()
    except Exception as exc:
        print(f"[Ingestion] Failed indexing file {file_id}: {exc}")
        try:
            result = await db.execute(select(FileItem).where(FileItem.id == file_id))
            file_item = result.scalar_one_or_none()
            if file_item:
                file_item.index_status = "failed"
                await db.commit()
        except Exception:
            pass
    finally:
        if owns_session:
            await db.close()
