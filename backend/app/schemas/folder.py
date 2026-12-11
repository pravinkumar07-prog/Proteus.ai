from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class FolderCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    parent_id: Optional[str] = None
    color: str = Field(default="#00f5ff", max_length=32)


class FolderUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    color: Optional[str] = Field(default=None, max_length=32)


class FolderOut(BaseModel):
    id: str
    user_id: str
    parent_id: Optional[str]
    name: str
    color: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
