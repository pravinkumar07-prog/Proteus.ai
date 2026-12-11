from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ShareCreate(BaseModel):
    file_id: str
    expires_in_hours: Optional[int] = Field(default=24, ge=1, le=24 * 365)
    max_downloads: Optional[int] = Field(default=None, ge=1, le=10000)


class ShareOut(BaseModel):
    id: str
    file_id: str
    file_name: Optional[str] = None
    mime_type: Optional[str] = None
    size_bytes: Optional[int] = None
    token: str
    expires_at: Optional[datetime]
    max_downloads: Optional[int]
    download_count: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PublicShareInfo(BaseModel):
    token: str
    file_name: str
    mime_type: str
    size_bytes: int
    expires_at: Optional[datetime]
    download_count: int
    max_downloads: Optional[int]
