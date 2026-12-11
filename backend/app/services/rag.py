import asyncio
import json
import math
import re
from typing import AsyncGenerator, List, Optional

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.embedding import DocumentChunk
from app.models.file import FileItem
from app.schemas.chat import ChatHistoryItem, CitationSource
from app.services.embeddings import embed_text

settings = get_settings()
WORD_RE = re.compile(r"[a-zA-Z0-9_]{2,}")


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


def _keyword_score(query_tokens: set[str], text: str, filename: str) -> float:
    if not query_tokens:
        return 0.0
    text_tokens = set(WORD_RE.findall((text or "").lower()))
    name_tokens = set(WORD_RE.findall((filename or "").lower()))
    overlap_text = len(query_tokens & text_tokens) / len(query_tokens)
    overlap_name = len(query_tokens & name_tokens) / len(query_tokens)
    return min(1.0, overlap_text * 0.65 + overlap_name * 0.85)


async def hybrid_search(
    db: AsyncSession,
    user_id: str,
    query: str,
    top_k: int = 6,
    file_id: Optional[str] = None,
) -> List[CitationSource]:
    """Semantic search using pgvector (or cosine in Python on SQLite) + keyword fallback."""
    query_vec = await embed_text(query)
    query_tokens = set(WORD_RE.findall((query or "").lower()))

    scored_items: list[tuple[float, FileItem, str]] = []

    if settings.is_postgres:
        # pgvector cosine distance search
        stmt = (
            select(
                DocumentChunk,
                FileItem,
                (1 - DocumentChunk.embedding.cosine_distance(query_vec)).label("sim"),
            )
            .join(FileItem, FileItem.id == DocumentChunk.file_id)
            .where(DocumentChunk.user_id == user_id)
        )
        if file_id:
            stmt = stmt.where(DocumentChunk.file_id == file_id)
        stmt = stmt.order_by(DocumentChunk.embedding.cosine_distance(query_vec)).limit(top_k * 3)
        rows = (await db.execute(stmt)).all()
        for chunk, file_item, sim in rows:
            kw = _keyword_score(query_tokens, chunk.content, file_item.name)
            combined = float(sim or 0.0) * 0.65 + kw * 0.35
            scored_items.append((combined, file_item, chunk.content))
    else:
        stmt = (
            select(DocumentChunk, FileItem)
            .join(FileItem, FileItem.id == DocumentChunk.file_id)
            .where(DocumentChunk.user_id == user_id)
        )
        if file_id:
            stmt = stmt.where(DocumentChunk.file_id == file_id)
        rows = (await db.execute(stmt)).all()
        for chunk, file_item in rows:
            emb = chunk.embedding if isinstance(chunk.embedding, list) else []
            sim = _cosine_similarity(query_vec, emb)
            kw = _keyword_score(query_tokens, chunk.content, file_item.name)
            combined = sim * 0.6 + kw * 0.4
            scored_items.append((combined, file_item, chunk.content))

    # Keyword fallback across filenames if no chunks exist yet or low recall
    if not scored_items:
        f_stmt = select(FileItem).where(FileItem.user_id == user_id)
        if file_id:
            f_stmt = f_stmt.where(FileItem.id == file_id)
        files = (await db.execute(f_stmt)).scalars().all()
        for f in files:
            kw = _keyword_score(query_tokens, f.extracted_text or "", f.name)
            if kw > 0 or file_id:
                snippet = (f.extracted_text or f"File: {f.name}")[:320]
                scored_items.append((max(kw, 0.1), f, snippet))

    scored_items.sort(key=lambda x: x[0], reverse=True)

    # Deduplicate by file while keeping highest-scoring snippet
    results: List[CitationSource] = []
    seen_snippets: set[tuple[str, str]] = set()
    for score, file_item, content in scored_items:
        key = (file_item.id, content[:80])
        if key in seen_snippets:
            continue
        seen_snippets.add(key)
        results.append(
            CitationSource(
                file_id=file_item.id,
                file_name=file_item.name,
                mime_type=file_item.mime_type,
                snippet=content[:360],
                score=round(max(0.0, min(1.0, score)), 4),
            )
        )
        if len(results) >= top_k:
            break

    return results


def _build_rag_prompt(query: str, sources: List[CitationSource]) -> str:
    if not sources:
        return (
            "You are Proteus, a helpful personal cloud assistant. "
            "The user asked a question, but no matching files were found in their cloud storage. "
            "Politely let them know no matching uploaded files were found and suggest uploading relevant documents.\n\n"
            f"User question: {query}"
        )

    context_blocks = []
    for idx, src in enumerate(sources, start=1):
        context_blocks.append(f"[{idx}] File: {src.file_name} (score: {src.score})\n{src.snippet}")
    context_str = "\n\n".join(context_blocks)

    return (
        "You are Proteus, an intelligent personal cloud assistant.\n"
        "Answer the user's question accurately using ONLY the provided file excerpts.\n"
        "Always cite the source filenames inline like `[filename]`.\n"
        "If the user asks to find files, list the matching files clearly with a brief summary of each.\n"
        "If the user asks for a summary, provide concise bullet points.\n\n"
        f"--- USER FILES CONTEXT ---\n{context_str}\n--- END CONTEXT ---\n\n"
        f"User question: {query}"
    )


async def _stream_gemini(prompt: str, history: List[ChatHistoryItem]) -> AsyncGenerator[str, None]:
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:streamGenerateContent?alt=sse&key={settings.GEMINI_API_KEY}"
    )
    contents = []
    for msg in history[-6:]:
        role = "user" if msg.role == "user" else "model"
        contents.append({"role": role, "parts": [{"text": msg.content}]})
    contents.append({"role": "user", "parts": [{"text": prompt}]})

    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream("POST", url, json={"contents": contents}) as resp:
            if resp.status_code != 200:
                raise RuntimeError(f"Gemini API error {resp.status_code}")
            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                payload = line[6:].strip()
                if not payload or payload == "[DONE]":
                    continue
                try:
                    data = json.loads(payload)
                    candidates = data.get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        for p in parts:
                            text = p.get("text")
                            if text:
                                yield text
                except json.JSONDecodeError:
                    continue


async def _stream_openai(prompt: str, history: List[ChatHistoryItem]) -> AsyncGenerator[str, None]:
    url = f"{settings.OPENAI_BASE_URL.rstrip('/')}/chat/completions"
    messages = [{"role": "system", "content": "You are Proteus, a personal cloud RAG assistant."}]
    for msg in history[-6:]:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": prompt})

    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream(
            "POST",
            url,
            headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
            json={"model": settings.OPENAI_MODEL, "messages": messages, "stream": True},
        ) as resp:
            if resp.status_code != 200:
                raise RuntimeError(f"OpenAI API error {resp.status_code}")
            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                payload = line[6:].strip()
                if not payload or payload == "[DONE]":
                    continue
                try:
                    data = json.loads(payload)
                    delta = data["choices"][0].get("delta", {}).get("content")
                    if delta:
                        yield delta
                except Exception:
                    continue


async def _stream_local_fallback(query: str, sources: List[CitationSource]) -> AsyncGenerator[str, None]:
    """Extractive local RAG response when no external LLM API key is configured."""
    if not sources:
        reply = (
            "I searched your Proteus vault, but I couldn't find any indexed files matching "
            f"**\"{query}\"** yet.\n\n"
            "Try uploading a PDF, DOCX, text file, or image to your dashboard — I'll automatically "
            "extract and index its contents so you can search and chat with it!"
        )
    else:
        lines = [f"Here is what I found in your Proteus files for **\"{query}\"**:\n"]
        seen_files = set()
        for src in sources[:4]:
            if src.file_id in seen_files:
                continue
            seen_files.add(src.file_id)
            clean_snip = src.snippet.replace(f"Filename: {src.file_name}", "").strip()
            if len(clean_snip) > 220:
                clean_snip = clean_snip[:220].rsplit(" ", 1)[0] + "..."
            lines.append(f"- **[{src.file_name}]** *(match {int(src.score * 100)}%)*: {clean_snip}")
        lines.append(
            "\n*Tip: Configure `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env` for full generative AI synthesis.*"
        )
        reply = "\n".join(lines)

    # Stream smoothly word by word for realistic typing animation
    tokens = reply.split(" ")
    for i, tok in enumerate(tokens):
        yield tok + (" " if i < len(tokens) - 1 else "")
        await asyncio.sleep(0.015)


async def stream_rag_answer(
    db: AsyncSession,
    user_id: str,
    query: str,
    history: List[ChatHistoryItem],
    top_k: int = 6,
    file_id: Optional[str] = None,
) -> AsyncGenerator[str, None]:
    """Yields SSE-formatted events: sources -> token* -> done."""
    sources = await hybrid_search(db, user_id, query, top_k=top_k, file_id=file_id)

    # Deduplicate cited files for citation chips
    unique_sources: List[dict] = []
    seen: set[str] = set()
    for s in sources:
        if s.file_id not in seen:
            seen.add(s.file_id)
            unique_sources.append(s.model_dump())

    yield f"event: sources\ndata: {json.dumps(unique_sources)}\n\n"

    prompt = _build_rag_prompt(query, sources)
    provider = settings.LLM_PROVIDER.lower()

    streamed = False
    if provider == "gemini" and settings.GEMINI_API_KEY:
        try:
            async for chunk in _stream_gemini(prompt, history):
                streamed = True
                yield f"event: token\ndata: {json.dumps({'text': chunk})}\n\n"
        except Exception as exc:
            print(f"[RAG] Gemini stream failed, falling back to local: {exc}")

    elif provider == "openai" and settings.OPENAI_API_KEY:
        try:
            async for chunk in _stream_openai(prompt, history):
                streamed = True
                yield f"event: token\ndata: {json.dumps({'text': chunk})}\n\n"
        except Exception as exc:
            print(f"[RAG] OpenAI stream failed, falling back to local: {exc}")

    if not streamed:
        async for chunk in _stream_local_fallback(query, sources):
            yield f"event: token\ndata: {json.dumps({'text': chunk})}\n\n"

    yield "event: done\ndata: {}\n\n"
