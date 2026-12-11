from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import generate_share_token
from app.models.file import FileItem, ShareLink
from app.models.user import User
from app.schemas.share import PublicShareInfo, ShareCreate, ShareOut
from app.services.storage import get_storage

router = APIRouter(tags=["Sharing"])


def _is_expired(expires_at: datetime | None) -> bool:
    if expires_at is None:
        return False
    now = datetime.now(timezone.utc)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return now > expires_at


@router.get("/api/shares", response_model=List[ShareOut])
async def list_shares(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(ShareLink)
        .options(selectinload(ShareLink.file))
        .where(ShareLink.user_id == current_user.id)
        .order_by(ShareLink.created_at.desc())
    )
    links = (await db.execute(stmt)).scalars().all()
    return [
        ShareOut(
            id=link.id,
            file_id=link.file_id,
            file_name=link.file.name if link.file else None,
            mime_type=link.file.mime_type if link.file else None,
            size_bytes=link.file.size_bytes if link.file else None,
            token=link.token,
            expires_at=link.expires_at,
            max_downloads=link.max_downloads,
            download_count=link.download_count,
            is_active=link.is_active and not _is_expired(link.expires_at),
            created_at=link.created_at,
        )
        for link in links
    ]


@router.post("/api/shares", response_model=ShareOut, status_code=status.HTTP_201_CREATED)
async def create_share(
    payload: ShareCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    file_item = (
        await db.execute(
            select(FileItem).where(FileItem.id == payload.file_id, FileItem.user_id == current_user.id)
        )
    ).scalar_one_or_none()
    if not file_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    expires_at = (
        datetime.now(timezone.utc) + timedelta(hours=payload.expires_in_hours)
        if payload.expires_in_hours
        else None
    )

    link = ShareLink(
        file_id=file_item.id,
        user_id=current_user.id,
        token=generate_share_token(),
        expires_at=expires_at,
        max_downloads=payload.max_downloads,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)

    return ShareOut(
        id=link.id,
        file_id=link.file_id,
        file_name=file_item.name,
        mime_type=file_item.mime_type,
        size_bytes=file_item.size_bytes,
        token=link.token,
        expires_at=link.expires_at,
        max_downloads=link.max_downloads,
        download_count=link.download_count,
        is_active=link.is_active,
        created_at=link.created_at,
    )


@router.delete("/api/shares/{share_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_share(
    share_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    link = (
        await db.execute(
            select(ShareLink).where(ShareLink.id == share_id, ShareLink.user_id == current_user.id)
        )
    ).scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share link not found")
    await db.delete(link)
    await db.commit()


async def _resolve_valid_share(token: str, db: AsyncSession) -> ShareLink:
    stmt = select(ShareLink).options(selectinload(ShareLink.file)).where(ShareLink.token == token)
    link = (await db.execute(stmt)).scalar_one_or_none()
    if not link or not link.is_active or not link.file:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share link not found or revoked")
    if _is_expired(link.expires_at):
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="Share link has expired")
    if link.max_downloads is not None and link.download_count >= link.max_downloads:
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="Download limit reached")
    return link


@router.get("/api/public/share/{token}", response_model=PublicShareInfo)
async def get_public_share(token: str, db: AsyncSession = Depends(get_db)):
    link = await _resolve_valid_share(token, db)
    return PublicShareInfo(
        token=link.token,
        file_name=link.file.name,
        mime_type=link.file.mime_type,
        size_bytes=link.file.size_bytes,
        expires_at=link.expires_at,
        download_count=link.download_count,
        max_downloads=link.max_downloads,
    )


@router.get("/api/public/share/{token}/download")
async def download_public_share(
    token: str,
    inline: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
):
    link = await _resolve_valid_share(token, db)
    try:
        data = get_storage().get_bytes(link.file.storage_key)
    except FileNotFoundError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file not found")

    link.download_count += 1
    await db.commit()

    disposition = "inline" if inline else "attachment"
    return Response(
        content=data,
        media_type=link.file.mime_type,
        headers={"Content-Disposition": f'{disposition}; filename="{link.file.name}"'},
    )
