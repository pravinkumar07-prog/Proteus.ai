import pytest


@pytest.mark.asyncio
async def test_health_endpoint(client):
    resp = await client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["app"] == "Proteus"


@pytest.mark.asyncio
async def test_register_login_refresh_and_me(client):
    # Register
    reg = await client.post(
        "/api/auth/register",
        json={"email": "neo@selfcloud.ai", "username": "Neo", "password": "CyberPassword1!"},
    )
    assert reg.status_code == 201
    tokens = reg.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens

    # Duplicate email rejected
    dup = await client.post(
        "/api/auth/register",
        json={"email": "neo@selfcloud.ai", "username": "Neo2", "password": "CyberPassword1!"},
    )
    assert dup.status_code == 409

    # Login wrong password
    bad = await client.post(
        "/api/auth/login",
        json={"email": "neo@selfcloud.ai", "password": "WrongPassword"},
    )
    assert bad.status_code == 401

    # Login success
    login = await client.post(
        "/api/auth/login",
        json={"email": "neo@selfcloud.ai", "password": "CyberPassword1!"},
    )
    assert login.status_code == 200
    access = login.json()["access_token"]
    refresh = login.json()["refresh_token"]

    # Profile (/me)
    me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {access}"})
    assert me.status_code == 200
    assert me.json()["email"] == "neo@selfcloud.ai"
    assert me.json()["username"] == "Neo"

    # Update username
    upd = await client.patch(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {access}"},
        json={"username": "NeoUpdated"},
    )
    assert upd.status_code == 200
    assert upd.json()["username"] == "NeoUpdated"

    # Refresh token exchange
    ref = await client.post("/api/auth/refresh", json={"refresh_token": refresh})
    assert ref.status_code == 200
    assert "access_token" in ref.json()

    # Unauthorized request rejected
    unauth = await client.get("/api/auth/me")
    assert unauth.status_code == 401


@pytest.mark.asyncio
async def test_google_auth_providers_and_login(client, monkeypatch):
    from app.api import auth as auth_api

    # Disabled by default when GOOGLE_CLIENT_ID is empty
    prov_off = await client.get("/api/auth/providers")
    assert prov_off.status_code == 200
    assert prov_off.json()["google_enabled"] is False

    # Enable and mock Google tokeninfo verification
    monkeypatch.setattr(auth_api.settings, "GOOGLE_CLIENT_ID", "test-google-client-id.apps.googleusercontent.com")

    async def fake_verify(id_token: str) -> dict:
        assert id_token == "mock-valid-google-id-token"
        return {
            "aud": "test-google-client-id.apps.googleusercontent.com",
            "email": "googleuser@selfcloud.ai",
            "email_verified": "true",
            "name": "Google Pilot",
        }

    monkeypatch.setattr(auth_api, "_verify_google_id_token", fake_verify)

    prov_on = await client.get("/api/auth/providers")
    assert prov_on.status_code == 200
    assert prov_on.json()["google_enabled"] is True

    g_resp = await client.post("/api/auth/google", json={"id_token": "mock-valid-google-id-token"})
    assert g_resp.status_code == 200, g_resp.text
    access = g_resp.json()["access_token"]

    me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {access}"})
    assert me.status_code == 200
    assert me.json()["email"] == "googleuser@selfcloud.ai"
    assert me.json()["username"] == "Google Pilot"
