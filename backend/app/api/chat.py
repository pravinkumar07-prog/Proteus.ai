from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.chat import ChatRequest, SearchRequest, SearchResponse
from app.services.rag import hybrid_search, stream_rag_answer

router = APIRouter(prefix="/api/chat", tags=["AI RAG Chat"])


@router.post("/search", response_model=SearchResponse)
async def semantic_search(
    payload: SearchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    results = await hybrid_search(db, current_user.id, payload.query, top_k=payload.top_k)
    return SearchResponse(query=payload.query, results=results)


@router.post("/stream")
async def chat_stream(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    generator = stream_rag_answer(
        db=db,
        user_id=current_user.id,
        query=payload.query,
        history=payload.history,
        top_k=payload.top_k,
        file_id=payload.file_id,
    )
    return StreamingResponse(
        generator,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
