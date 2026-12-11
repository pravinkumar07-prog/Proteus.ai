from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class FileVersionOut(BaseModel):
    id: str
    version_number: int
    size_bytes: int
    sha256: str
    created_at: datetime

    model_config = {"from_attributes": True}


class FileOut(BaseModel):
    id: str
    user_id: str
    folder_id: Optional[str]
    name: str
    mime_type: str
    size_bytes: int
    current_version: int
    index_status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class FileDetailOut(FileOut):
    extracted_text_preview: Optional[str] = None
    versions: List[FileVersionOut] = []


class FileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    folder_id: Optional[str] = None
    move_to_root: bool = False
