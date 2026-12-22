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
