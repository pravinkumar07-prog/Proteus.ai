from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import sanitize_text_input
from app.models.folder import Folder
from app.models.user import User
from app.schemas.folder import FolderCreate, FolderOut, FolderUpdate

router = APIRouter(prefix="/api/folders", tags=["Folders"])


@router.get("", response_model=List[FolderOut])
async def list_folders(
    parent_id: Optional[str] = Query(default=None),
    all_folders: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Folder).where(Folder.user_id == current_user.id)
    if not all_folders:
        if parent_id:
            stmt = stmt.where(Folder.parent_id == parent_id)
        else:
            stmt = stmt.where(Folder.parent_id.is_(None))
    stmt = stmt.order_by(Folder.name.asc())
    rows = (await db.execute(stmt)).scalars().all()
    return list(rows)


@router.post("", response_model=FolderOut, status_code=status.HTTP_201_CREATED)
async def create_folder(
    payload: FolderCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if payload.parent_id:
        parent = (
            await db.execute(
                select(Folder).where(Folder.id == payload.parent_id, Folder.user_id == current_user.id)
            )
        ).scalar_one_or_none()
        if not parent:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent folder not found")

    folder = Folder(
        user_id=current_user.id,
        parent_id=payload.parent_id,
        name=sanitize_text_input(payload.name, 120),
        color=sanitize_text_input(payload.color, 32) or "#00f5ff",
    )
    db.add(folder)
    await db.commit()
    await db.refresh(folder)
    return folder


@router.patch("/{folder_id}", response_model=FolderOut)
async def update_folder(
    folder_id: str,
    payload: FolderUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    folder = (
        await db.execute(select(Folder).where(Folder.id == folder_id, Folder.user_id == current_user.id))
    ).scalar_one_or_none()
    if not folder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Folder not found")

    if payload.name is not None:
        folder.name = sanitize_text_input(payload.name, 120)
    if payload.color is not None:
        folder.color = sanitize_text_input(payload.color, 32)

    await db.commit()
    await db.refresh(folder)
    return folder


@router.delete("/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_folder(
    folder_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    folder = (
        await db.execute(select(Folder).where(Folder.id == folder_id, Folder.user_id == current_user.id))
    ).scalar_one_or_none()
    if not folder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Folder not found")

    await db.delete(folder)
    await db.commit()
