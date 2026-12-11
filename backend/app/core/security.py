import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import bcrypt
from jose import JWTError, jwt

from app.core.config import get_settings

settings = get_settings()

FILENAME_UNSAFE_RE = re.compile(r"[^a-zA-Z0-9._\-\s()]")
CONTROL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]")


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(subject: str, extra: Optional[dict[str, Any]] = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload: dict[str, Any] = {"sub": subject, "type": "access", "exp": expire}
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(subject: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {"sub": subject, "type": "refresh", "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str, expected_type: str = "access") -> Optional[dict[str, Any]]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != expected_type:
            return None
        return payload
    except JWTError:
        return None


def sanitize_filename(filename: str) -> str:
    """Prevent path traversal and strip control/unsafe characters."""
    name = os.path.basename(filename or "untitled").strip()
    name = CONTROL_CHARS_RE.sub("", name)
    name = FILENAME_UNSAFE_RE.sub("_", name)
    name = name.lstrip(".")
    if not name:
        name = "untitled"
    return name[:200]


def sanitize_text_input(value: str, max_length: int = 255) -> str:
    cleaned = CONTROL_CHARS_RE.sub("", (value or "").strip())
    return cleaned[:max_length]


def generate_share_token() -> str:
    return secrets.token_urlsafe(24)
