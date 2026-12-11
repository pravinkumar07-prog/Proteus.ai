import hashlib
import math
import re
from typing import List

import httpx

from app.core.config import get_settings

settings = get_settings()
TOKEN_RE = re.compile(r"[a-zA-Z0-9_]{2,}")


def _normalize_vector(vec: List[float], target_dim: int) -> List[float]:
    if len(vec) > target_dim:
        vec = vec[:target_dim]
    elif len(vec) < target_dim:
        vec = vec + [0.0] * (target_dim - len(vec))
    norm = math.sqrt(sum(x * x for x in vec))
    if norm > 0:
        return [x / norm for x in vec]
    return vec


def local_deterministic_embedding(text: str, dim: int = 768) -> List[float]:
    """
    Lightweight local embedding using hashed word + character 3-gram features.
    Enables semantic similarity search even without an external API key.
    """
    vec = [0.0] * dim
    lowered = (text or "").lower()
    tokens = TOKEN_RE.findall(lowered)
    features: List[tuple[str, float]] = []
    for tok in tokens:
        features.append((f"w:{tok}", 2.0))
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                features.append((f"g:{tok[i:i+3]}", 0.5))

    if not features:
        return vec

    for feat, weight in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        vec[idx] += sign * weight

    return _normalize_vector(vec, dim)


async def embed_text(text: str) -> List[float]:
    """Generate a 768-dim embedding via Gemini, OpenAI-compatible API, or local fallback."""
    dim = settings.EMBEDDING_DIM
    trimmed = (text or "").strip()[:8000]
    if not trimmed:
        return [0.0] * dim

    provider = settings.LLM_PROVIDER.lower()

    if provider == "gemini" and settings.GEMINI_API_KEY:
        try:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_EMBEDDING_MODEL}:embedContent?key={settings.GEMINI_API_KEY}"
            )
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    url,
                    json={"content": {"parts": [{"text": trimmed}]}},
                )
                if resp.status_code == 200:
                    values = resp.json().get("embedding", {}).get("values", [])
                    if values:
                        return _normalize_vector(values, dim)
        except Exception as exc:
            print(f"[Embeddings] Gemini embed fallback: {exc}")

    elif provider == "openai" and settings.OPENAI_API_KEY:
        try:
            url = f"{settings.OPENAI_BASE_URL.rstrip('/')}/embeddings"
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    url,
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={"model": settings.OPENAI_EMBEDDING_MODEL, "input": trimmed},
                )
                if resp.status_code == 200:
                    data = resp.json().get("data", [])
                    if data and data[0].get("embedding"):
                        return _normalize_vector(data[0]["embedding"], dim)
        except Exception as exc:
            print(f"[Embeddings] OpenAI embed fallback: {exc}")

    return local_deterministic_embedding(trimmed, dim)
