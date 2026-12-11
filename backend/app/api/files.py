import hashlib
import mimetypes
import os
import uuid
from typing import List, Optional

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import sanitize_filename
from app.models.file import FileItem, FileVersion
from app.models.folder import Folder
from app.models.user import User
from app.schemas.file import FileDetailOut, FileOut, FileUpdate, FileVersionOut
from app.services.ingestion import process_file_ingestion
from app.services.storage import get_storage

router = APIRouter(prefix="/api/files", tags=["Files"])
settings = get_settings()


def _schedule_ingestion(file_id: str, background_tasks: BackgroundTasks) -> None:
    if settings.USE_CELERY:
        try:
            from app.tasks.ingestion_tasks import ingest_file_task

            ingest_file_task.delay(file_id)
            return
        except Exception as exc:
            print(f"[Ingestion] Celery unavailable ({exc}), falling back to FastAPI BackgroundTasks")
    background_tasks.add_task(process_file_ingestion, file_id)


@router.get("", response_model=List[FileOut])
async def list_files(
    folder_id: Optional[str] = Query(default=None),
    all_files: bool = Query(default=False),
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(FileItem).where(FileItem.user_id == current_user.id)
    if search:
        stmt = stmt.where(FileItem.name.ilike(f"%{search.strip()}%"))
    elif not all_files:
        if folder_id:
            stmt = stmt.where(FileItem.folder_id == folder_id)
        else:
            stmt = stmt.where(FileItem.folder_id.is_(None))
    stmt = stmt.order_by(FileItem.updated_at.desc())
    rows = (await db.execute(stmt)).scalars().all()
    return list(rows)


@router.post("/upload", response_model=FileOut, status_code=status.HTTP_201_CREATED)
async def upload_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    folder_id: Optional[str] = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    safe_name = sanitize_filename(file.filename or "untitled.txt")
    ext = os.path.splitext(safe_name.lower())[1]
    if ext and ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type '{ext}' is not permitted.",
        )

    data = await file.read()
    size = len(data)
    if size == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot upload an empty file")
    if size > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB} MB",
        )

    if current_user.storage_used_bytes + size > current_user.storage_quota_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Storage quota exceeded. Delete old files or increase quota.",
        )

    target_folder_id = folder_id or None
    if target_folder_id:
        folder = (
            await db.execute(
                select(Folder).where(Folder.id == target_folder_id, Folder.user_id == current_user.id)
            )
        ).scalar_one_or_none()
        if not folder:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target folder not found")

    guessed_mime, _ = mimetypes.guess_type(safe_name)
    mime_type = file.content_type if file.content_type and file.content_type != "application/octet-stream" else (guessed_mime or "application/octet-stream")
    digest = hashlib.sha256(data).hexdigest()
    storage = get_storage()

    # Check if a file with the same name exists in this folder -> create a new version!
    existing_stmt = select(FileItem).where(
        FileItem.user_id == current_user.id,
        FileItem.name == safe_name,
        FileItem.folder_id == target_folder_id if target_folder_id else FileItem.folder_id.is_(None),
    )
    existing_file = (await db.execute(existing_stmt)).scalar_one_or_none()

    if existing_file:
        next_version = existing_file.current_version + 1
        storage_key = f"{current_user.id}/{existing_file.id}/v{next_version}_{safe_name}"
        storage.put_bytes(storage_key, data, content_type=mime_type)

        existing_file.current_version = next_version
        existing_file.size_bytes = size
        existing_file.mime_type = mime_type
        existing_file.storage_key = storage_key
        existing_file.index_status = "pending"

        db.add(
            FileVersion(
                file_id=existing_file.id,
                version_number=next_version,
                storage_key=storage_key,
                size_bytes=size,
                sha256=digest,
            )
        )
        current_user.storage_used_bytes += size
        await db.commit()
        await db.refresh(existing_file)
        _schedule_ingestion(existing_file.id, background_tasks)
        return existing_file

    new_file_id = str(uuid.uuid4())
    storage_key = f"{current_user.id}/{new_file_id}/v1_{safe_name}"
    storage.put_bytes(storage_key, data, content_type=mime_type)

    new_file = FileItem(
        id=new_file_id,
        user_id=current_user.id,
        folder_id=target_folder_id,
        name=safe_name,
        mime_type=mime_type,
        size_bytes=size,
        current_version=1,
        storage_key=storage_key,
        index_status="pending",
    )
    db.add(new_file)
    db.add(
        FileVersion(
            file_id=new_file_id,
            version_number=1,
            storage_key=storage_key,
            size_bytes=size,
            sha256=digest,
        )
    )
    current_user.storage_used_bytes += size
    await db.commit()
    await db.refresh(new_file)

    _schedule_ingestion(new_file.id, background_tasks)
    return new_file


@router.get("/{file_id}", response_model=FileDetailOut)
async def get_file_detail(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(FileItem)
        .options(selectinload(FileItem.versions))
        .where(FileItem.id == file_id, FileItem.user_id == current_user.id)
    )
    item = (await db.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    return FileDetailOut(
        id=item.id,
        user_id=item.user_id,
        folder_id=item.folder_id,
        name=item.name,
        mime_type=item.mime_type,
        size_bytes=item.size_bytes,
        current_version=item.current_version,
        index_status=item.index_status,
        created_at=item.created_at,
        updated_at=item.updated_at,
        extracted_text_preview=(item.extracted_text[:2000] if item.extracted_text else None),
        versions=[FileVersionOut.model_validate(v) for v in item.versions],
    )


@router.get("/{file_id}/download")
async def download_file(
    file_id: str,
    version: Optional[int] = Query(default=None),
    inline: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(FileItem)
        .options(selectinload(FileItem.versions))
        .where(FileItem.id == file_id, FileItem.user_id == current_user.id)
    )
    item = (await db.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    storage_key = item.storage_key
    if version is not None:
        ver = next((v for v in item.versions if v.version_number == version), None)
        if not ver:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Version not found")
        storage_key = ver.storage_key

    try:
        data = get_storage().get_bytes(storage_key)
    except FileNotFoundError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file binary not found")

    disposition = "inline" if inline else "attachment"
    return Response(
        content=data,
        media_type=item.mime_type,
        headers={"Content-Disposition": f'{disposition}; filename="{item.name}"'},
    )


@router.patch("/{file_id}", response_model=FileOut)
async def update_file(
    file_id: str,
    payload: FileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = (
        await db.execute(select(FileItem).where(FileItem.id == file_id, FileItem.user_id == current_user.id))
    ).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    if payload.name is not None:
        item.name = sanitize_filename(payload.name)

    if payload.move_to_root:
        item.folder_id = None
    elif payload.folder_id is not None:
        folder = (
            await db.execute(
                select(Folder).where(Folder.id == payload.folder_id, Folder.user_id == current_user.id)
            )
        ).scalar_one_or_none()
        if not folder:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Destination folder not found")
        item.folder_id = payload.folder_id

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(FileItem)
        .options(selectinload(FileItem.versions))
        .where(FileItem.id == file_id, FileItem.user_id == current_user.id)
    )
    item = (await db.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    storage = get_storage()
    total_reclaimed = 0
    for ver in item.versions:
        storage.delete_object(ver.storage_key)
        total_reclaimed += ver.size_bytes
    storage.delete_object(item.storage_key)

    current_user.storage_used_bytes = max(0, current_user.storage_used_bytes - max(total_reclaimed, item.size_bytes))
    await db.delete(item)
    await db.commit()


@router.get("/{file_id}/versions", response_model=List[FileVersionOut])
async def list_versions(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(FileItem)
        .options(selectinload(FileItem.versions))
        .where(FileItem.id == file_id, FileItem.user_id == current_user.id)
    )
    item = (await db.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")
    return [FileVersionOut.model_validate(v) for v in item.versions]


@router.post("/{file_id}/reindex", response_model=FileOut)
async def reindex_file(
    file_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = (
        await db.execute(select(FileItem).where(FileItem.id == file_id, FileItem.user_id == current_user.id))
    ).scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    item.index_status = "pending"
    await db.commit()
    await db.refresh(item)
    _schedule_ingestion(item.id, background_tasks)
    return item
