import pytest

from tests.conftest import register_and_get_headers


@pytest.mark.asyncio
async def test_file_lifecycle_versioning_and_isolation(client):
    alice_headers = await register_and_get_headers(client, "alice@selfcloud.ai", "Alice")
    bob_headers = await register_and_get_headers(client, "bob@selfcloud.ai", "Bob")

    # Create a folder for Alice
    folder_resp = await client.post(
        "/api/folders",
        headers=alice_headers,
        json={"name": "OS Notes", "color": "#ff00e5"},
    )
    assert folder_resp.status_code == 201
    folder_id = folder_resp.json()["id"]

    # Upload v1 of a file into the folder
    v1_content = b"Operating Systems notes: virtual memory, paging, and semaphore deadlocks."
    up1 = await client.post(
        "/api/files/upload",
        headers=alice_headers,
        data={"folder_id": folder_id},
        files={"file": ("os_notes.txt", v1_content, "text/plain")},
    )
    assert up1.status_code == 201, up1.text
    file_data = up1.json()
    file_id = file_data["id"]
    assert file_data["current_version"] == 1
    assert file_data["name"] == "os_notes.txt"

    # Per-user isolation: Bob cannot see or download Alice's file
    bob_get = await client.get(f"/api/files/{file_id}", headers=bob_headers)
    assert bob_get.status_code == 404
    bob_dl = await client.get(f"/api/files/{file_id}/download", headers=bob_headers)
    assert bob_dl.status_code == 404

    # Re-upload same filename -> creates version 2
    v2_content = b"Operating Systems notes v2: added round-robin CPU scheduling and mutexes."
    up2 = await client.post(
        "/api/files/upload",
        headers=alice_headers,
        data={"folder_id": folder_id},
        files={"file": ("os_notes.txt", v2_content, "text/plain")},
    )
    assert up2.status_code == 201
    assert up2.json()["id"] == file_id
    assert up2.json()["current_version"] == 2

    # Download v1 and v2
    dl_v1 = await client.get(f"/api/files/{file_id}/download?version=1", headers=alice_headers)
    assert dl_v1.status_code == 200
    assert dl_v1.content == v1_content

    dl_v2 = await client.get(f"/api/files/{file_id}/download", headers=alice_headers)
    assert dl_v2.status_code == 200
    assert dl_v2.content == v2_content

    # Rename file
    ren = await client.patch(
        f"/api/files/{file_id}",
        headers=alice_headers,
        json={"name": "operating_systems_final.txt"},
    )
    assert ren.status_code == 200
    assert ren.json()["name"] == "operating_systems_final.txt"

    # Disallowed extension rejected
    bad_ext = await client.post(
        "/api/files/upload",
        headers=alice_headers,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    # Create expiring share link & test public download
    share_resp = await client.post(
        "/api/shares",
        headers=alice_headers,
        json={"file_id": file_id, "expires_in_hours": 12, "max_downloads": 2},
    )
    assert share_resp.status_code == 201
    token = share_resp.json()["token"]

    pub_info = await client.get(f"/api/public/share/{token}")
    assert pub_info.status_code == 200
    assert pub_info.json()["file_name"] == "operating_systems_final.txt"

    pub_dl = await client.get(f"/api/public/share/{token}/download")
    assert pub_dl.status_code == 200
    assert pub_dl.content == v2_content

    # Semantic search & streaming RAG chat
    search_resp = await client.post(
        "/api/chat/search",
        headers=alice_headers,
        json={"query": "round-robin CPU scheduling OS notes"},
    )
    assert search_resp.status_code == 200
    results = search_resp.json()["results"]
    assert len(results) >= 1
    assert results[0]["file_id"] == file_id

    chat_resp = await client.post(
        "/api/chat/stream",
        headers=alice_headers,
        json={"query": "Find my OS notes about scheduling"},
    )
    assert chat_resp.status_code == 200
    assert "event: sources" in chat_resp.text
    assert "operating_systems_final.txt" in chat_resp.text
    assert "event: done" in chat_resp.text

    # Delete file and verify quota reclaimed
    del_resp = await client.delete(f"/api/files/{file_id}", headers=alice_headers)
    assert del_resp.status_code == 204
    me = await client.get("/api/auth/me", headers=alice_headers)
    assert me.json()["storage_used_bytes"] == 0
