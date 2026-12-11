from typing import List, Optional
from pydantic import BaseModel, Field


class ChatHistoryItem(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(max_length=4000)


class ChatRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    file_id: Optional[str] = None
    history: List[ChatHistoryItem] = []
    top_k: int = Field(default=6, ge=1, le=15)


class CitationSource(BaseModel):
    file_id: str
    file_name: str
    mime_type: str
    snippet: str
    score: float


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    top_k: int = Field(default=8, ge=1, le=25)


class SearchResponse(BaseModel):
    query: str
    results: List[CitationSource]
