"""Tests for interviews, resume security, auth edge cases, dashboard, and analytics."""

import io
from fastapi import HTTPException
import pytest

from app.auth.jwt_handler import create_access_token
from app.routers.resume import MAX_FILE_SIZE, safe_path, sanitize_pdf_filename
from tests.conftest import SAMPLE_APPLICATION


def _create_app(client, auth_headers):
    resp = client.post("/applications", json=SAMPLE_APPLICATION, headers=auth_headers)
    assert resp.status_code == 201
    return resp.json()["id"]


def test_email_case_insensitive_register_and_login(client):
    reg = client.post(
        "/auth/register",
        json={"name": "Alice", "email": "Alice@Example.com", "password": "strongpassword1"},
    )
    assert reg.status_code == 201

    dup = client.post(
        "/auth/register",
        json={"name": "Alice2", "email": "alice@example.com", "password": "strongpassword1"},
    )
    assert dup.status_code == 400

    login = client.post(
        "/auth/login",
        data={"username": "ALICE@example.com", "password": "strongpassword1"},
    )
    assert login.status_code == 200


def test_non_numeric_jwt_sub_returns_401(client):
    token = create_access_token(data={"sub": "not-an-int"})
    resp = client.get("/applications", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401


def test_invalid_application_id_returns_404(client, auth_headers):
    assert client.get("/applications/0", headers=auth_headers).status_code == 404
    assert client.get("/applications/-5", headers=auth_headers).status_code == 404


def test_safe_path_blocks_sibling_prefix():
    with pytest.raises(HTTPException) as exc:
        safe_path("../resumes_evil/secret.pdf")
    assert exc.value.status_code == 400


def test_sanitize_pdf_filename_strips_header_chars():
    assert sanitize_pdf_filename('cv"; evil=1.pdf') == "cv__ evil_1.pdf"
    assert sanitize_pdf_filename("../../bad/my resume.pdf") == "my resume.pdf"
    assert sanitize_pdf_filename("notes.txt") == "resume.pdf"


def test_resume_rejects_fake_pdf_and_oversized_file(client, auth_headers):
    fake = io.BytesIO(b"not a real pdf")
    resp = client.post(
        "/resume/upload",
        files={"file": ("fake.pdf", fake, "application/pdf")},
        headers=auth_headers,
    )
    assert resp.status_code == 400

    big = io.BytesIO(b"%PDF-1.4\n" + b"0" * MAX_FILE_SIZE)
    resp = client.post(
        "/resume/upload",
        files={"file": ("big.pdf", big, "application/pdf")},
        headers=auth_headers,
    )
    assert resp.status_code == 413


def test_interviews_list_and_ownership(client, auth_headers, auth_headers_b):
    app_id = _create_app(client, auth_headers)
    payload = {
        "application_id": app_id,
        "round": "Technical 1",
        "date": "2027-01-15",
        "time": "10:00:00",
        "interviewer": "Sam",
        "notes": "Focus on SQL",
        "result": "Scheduled",
    }
    created = client.post("/interviews", json=payload, headers=auth_headers)
    assert created.status_code == 201
    inv_id = created.json()["id"]

    # User A sees the enriched interview via GET /interviews
    all_a = client.get("/interviews", headers=auth_headers)
    assert all_a.status_code == 200
    assert len(all_a.json()) == 1
    assert all_a.json()[0]["company"] == SAMPLE_APPLICATION["company"]

    # User B sees none and cannot read/delete User A's interview
    assert client.get("/interviews", headers=auth_headers_b).json() == []
    assert client.get(f"/interviews/application/{app_id}", headers=auth_headers_b).status_code == 403
    assert client.delete(f"/interviews/{inv_id}", headers=auth_headers_b).status_code == 403

    assert client.delete(f"/interviews/{inv_id}", headers=auth_headers).status_code == 204


def test_dashboard_and_analytics_smoke(client, auth_headers):
    _create_app(client, auth_headers)
    dash = client.get("/dashboard", headers=auth_headers)
    assert dash.status_code == 200
    assert dash.json()["total_applications"] == 1

    analytics = client.get("/analytics", headers=auth_headers)
    assert analytics.status_code == 200
    assert analytics.json()["applications"]["total"] == 1


def test_auth_me_returns_current_user(client, auth_headers):
    assert client.get("/auth/me").status_code == 401
    me = client.get("/auth/me", headers=auth_headers)
    assert me.status_code == 200
    assert me.json()["email"] == "usera@example.com"
    assert me.json()["name"] == "Test User"
    assert "hashed_password" not in me.json()


def test_password_max_bytes_and_blank_name_rejected(client):
    assert client.post(
        "/auth/register",
        json={"name": "   ", "email": "blank@example.com", "password": "strongpassword1"},
    ).status_code == 422

    too_long = "a" * 73
    assert client.post(
        "/auth/register",
        json={"name": "Long", "email": "long@example.com", "password": too_long},
    ).status_code == 422

    # Oversized login password must fail cleanly with 401, not 500
    assert client.post(
        "/auth/login",
        data={"username": "usera@example.com", "password": too_long},
    ).status_code == 401


def test_put_application_preserves_omitted_job_description(client, auth_headers):
    payload = {**SAMPLE_APPLICATION, "job_description": "Python FastAPI SQL"}
    app_id = client.post("/applications", json=payload, headers=auth_headers).json()["id"]

    # Omitting job_description must preserve existing text
    update_resp = client.put(
        f"/applications/{app_id}",
        json={**SAMPLE_APPLICATION, "status": "Interview"},
        headers=auth_headers,
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["job_description"] == "Python FastAPI SQL"
    assert update_resp.json()["status"] == "Interview"


def test_search_matches_role_escapes_wildcards_and_sorts_by_role(client, auth_headers):
    client.post(
        "/applications",
        json={**SAMPLE_APPLICATION, "company": "Beta Co", "role": "Backend Engineer"},
        headers=auth_headers,
    )
    client.post(
        "/applications",
        json={**SAMPLE_APPLICATION, "company": "Alpha Co", "role": "100% Data Analyst"},
        headers=auth_headers,
    )

    by_role = client.get("/applications?search=Backend", headers=auth_headers).json()
    assert by_role["total"] == 1
    assert by_role["items"][0]["company"] == "Beta Co"

    # Literal '%' must not match unrelated rows
    by_pct = client.get("/applications?search=%25", headers=auth_headers).json()
    assert by_pct["total"] == 1
    assert by_pct["items"][0]["company"] == "Alpha Co"

    sorted_apps = client.get("/applications?sort_by=role&order=asc", headers=auth_headers).json()
    assert sorted_apps["items"][0]["role"] == "100% Data Analyst"


def test_analytics_upcoming_only_counts_scheduled_future(client, auth_headers):
    app_id = _create_app(client, auth_headers)
    for round_name, result in [
        ("Future Scheduled", "Scheduled"),
        ("Future Completed", "Completed"),
        ("Future Cancelled", "Cancelled"),
    ]:
        client.post(
            "/interviews",
            json={
                "application_id": app_id,
                "round": round_name,
                "date": "2099-05-01",
                "time": "10:00:00",
                "interviewer": "Panel",
                "notes": "",
                "result": result,
            },
            headers=auth_headers,
        )

    analytics = client.get("/analytics", headers=auth_headers).json()
    assert analytics["interviews"]["total"] == 3
    assert analytics["interviews"]["upcoming"] == 1


def test_app_resume_ownership_and_corrupt_pdf_ats(client, auth_headers, auth_headers_b):
    payload = {**SAMPLE_APPLICATION, "job_description": "Python SQL"}
    app_id = client.post("/applications", json=payload, headers=auth_headers).json()["id"]

    corrupt = io.BytesIO(b"%PDF-1.4\nnot valid pdf body")
    up = client.post(
        f"/resume/application/{app_id}/upload",
        files={"file": ("bad.pdf", corrupt, "application/pdf")},
        headers=auth_headers,
    )
    assert up.status_code == 201

    # Other user cannot download or delete this resume
    assert client.get(f"/resume/application/{app_id}/download", headers=auth_headers_b).status_code == 403
    assert client.delete(f"/resume/application/{app_id}", headers=auth_headers_b).status_code == 403

    # Corrupt PDF returns 400, not 500
    ats = client.get(f"/resume/application/{app_id}/ats-match", headers=auth_headers)
    assert ats.status_code == 400


def test_config_rejects_disallowed_jwt_algorithm():
    from app.config import Settings

    with pytest.raises(ValueError):
        Settings(
            DATABASE_URL="postgresql+psycopg://u:p@localhost:5432/db",
            SECRET_KEY="x" * 32,
            ALGORITHM="none",
            ACCESS_TOKEN_EXPIRE_MINUTES=30,
        )
