import os
import tempfile
from pathlib import Path

# Configure isolated test environment BEFORE importing app modules
_tmp_dir = tempfile.mkdtemp(prefix="selfcloud_test_")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{Path(_tmp_dir, 'test.db').as_posix()}"
os.environ["SYNC_DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir, 'test.db').as_posix()}"
os.environ["STORAGE_BACKEND"] = "local"
os.environ["LOCAL_STORAGE_DIR"] = str(Path(_tmp_dir, "storage"))
os.environ["USE_CELERY"] = "false"
os.environ["LLM_PROVIDER"] = "local"
os.environ["RATE_LIMIT_REQUESTS"] = "1000"

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.database import Base, engine
from app.main import app


@pytest_asyncio.fixture(scope="function", autouse=True)
async def reset_database():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield


@pytest_asyncio.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac


async def register_and_get_headers(client: AsyncClient, email: str, username: str, password: str = "Secret123!") -> dict:
    resp = await client.post(
        "/api/auth/register",
        json={"email": email, "username": username, "password": password},
    )
    assert resp.status_code == 201, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
