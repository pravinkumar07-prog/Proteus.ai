import io
import os
from pathlib import Path

from app.core.config import get_settings

settings = get_settings()


class StorageService:
    """S3-compatible MinIO storage with transparent local filesystem fallback."""

    def __init__(self) -> None:
        self.backend = settings.STORAGE_BACKEND.lower()
        self.bucket = settings.MINIO_BUCKET
        self.local_dir = Path(settings.LOCAL_STORAGE_DIR).resolve()
        self._client = None

        if self.backend == "minio":
            try:
                from minio import Minio

                self._client = Minio(
                    settings.MINIO_ENDPOINT,
                    access_key=settings.MINIO_ACCESS_KEY,
                    secret_key=settings.MINIO_SECRET_KEY,
                    secure=settings.MINIO_SECURE,
                )
                if not self._client.bucket_exists(self.bucket):
                    self._client.make_bucket(self.bucket)
            except Exception as exc:
                print(f"[Storage] MinIO unavailable ({exc}), falling back to local storage.")
                self.backend = "local"

        if self.backend == "local":
            self.local_dir.mkdir(parents=True, exist_ok=True)

    def _local_path(self, key: str) -> Path:
        safe_rel = key.lstrip("/").replace("..", "_")
        full = (self.local_dir / safe_rel).resolve()
        if not str(full).startswith(str(self.local_dir)):
            raise ValueError("Invalid storage key")
        full.parent.mkdir(parents=True, exist_ok=True)
        return full

    def put_bytes(self, key: str, data: bytes, content_type: str = "application/octet-stream") -> None:
        if self.backend == "minio" and self._client is not None:
            self._client.put_object(
                self.bucket,
                key,
                io.BytesIO(data),
                length=len(data),
                content_type=content_type,
            )
            return
        path = self._local_path(key)
        path.write_bytes(data)

    def get_bytes(self, key: str) -> bytes:
        if self.backend == "minio" and self._client is not None:
            resp = self._client.get_object(self.bucket, key)
            try:
                return resp.read()
            finally:
                resp.close()
                resp.release_conn()
        path = self._local_path(key)
        if not path.exists():
            raise FileNotFoundError(f"Object not found: {key}")
        return path.read_bytes()

    def delete_object(self, key: str) -> None:
        if self.backend == "minio" and self._client is not None:
            try:
                self._client.remove_object(self.bucket, key)
            except Exception:
                pass
            return
        path = self._local_path(key)
        if path.exists():
            try:
                os.remove(path)
            except OSError:
                pass


_storage_instance: StorageService | None = None


def get_storage() -> StorageService:
    global _storage_instance
    if _storage_instance is None:
        _storage_instance = StorageService()
    return _storage_instance
