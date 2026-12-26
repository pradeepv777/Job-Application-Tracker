import logging
import os
import re
import uuid
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from fastapi.responses import FileResponse
from pypdf import PdfReader
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.application import Application
from app.config import settings

router = APIRouter(
    prefix="/resume",
    tags=["Resume"]
)

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
MAX_ATS_PAGES = 20
MAX_ATS_CHARS = 100_000


def get_upload_dir() -> str:
    return os.path.abspath(settings.UPLOAD_DIR)


def safe_path(filename: str) -> str:
    """
    Given a stored relative path (e.g. 'app_14/Pradeep_Pediredla.pdf'),
    resolve the absolute path and ensure it stays within UPLOAD_DIR.
    """
    upload_dir = get_upload_dir()
    resolved = os.path.abspath(os.path.join(upload_dir, filename))
    if os.path.commonpath([upload_dir, resolved]) != upload_dir:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file path"
        )
    return resolved


def sanitize_pdf_filename(raw_name: str | None) -> str:
    """Keep a header-safe PDF filename while stripping directory traversal."""
    base = os.path.basename((raw_name or "").strip())
    if not base or not base.lower().endswith(".pdf"):
        return "resume.pdf"
    stem = re.sub(r"[^A-Za-z0-9._ -]", "_", base[:-4]).strip(" .")
    return f"{stem}.pdf" if stem else "resume.pdf"


def _read_pdf_upload(file: UploadFile) -> bytes:
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are allowed"
        )

    contents = file.file.read(MAX_FILE_SIZE + 1)
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="File too large. Maximum allowed size is 5 MB"
        )
    if not contents.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file"
        )
    return contents


def _delete_stored_file(rel_path: str | None) -> None:
    if not rel_path:
        return
    try:
        abs_path = safe_path(rel_path)
        if os.path.exists(abs_path):
            os.remove(abs_path)
    except Exception as exc:
        logger.warning("Failed to delete stored file %s: %s", rel_path, exc)


@router.post("/upload", summary="Upload resume", status_code=status.HTTP_201_CREATED)
def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contents = _read_pdf_upload(file)

    upload_dir = get_upload_dir()
    os.makedirs(upload_dir, exist_ok=True)

    # Write new file first and commit before deleting the old one to prevent data loss
    old_path = current_user.resume_path
    filename = f"{current_user.id}_{uuid.uuid4().hex}.pdf"
    abs_path = os.path.join(upload_dir, filename)
    with open(abs_path, "wb") as buffer:
        buffer.write(contents)

    current_user.resume_path = filename
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_stored_file(filename)
        raise
    db.refresh(current_user)
    _delete_stored_file(old_path)

    return {
        "message": "Resume uploaded successfully",
        "filename": filename
    }


@router.delete("", summary="Delete resume", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.resume_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded"
        )

    _delete_stored_file(current_user.resume_path)

    current_user.resume_path = None
    db.commit()


@router.get("", summary="Get resume metadata")
def get_resume(
    current_user: User = Depends(get_current_user)
):
    if not current_user.resume_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded"
        )

    return {
        "filename": current_user.resume_path
    }


@router.get("/download", summary="Download or preview master resume file")
def download_resume(
    inline: bool = False,
    current_user: User = Depends(get_current_user)
):
    if not current_user.resume_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded"
        )

    abs_path = safe_path(current_user.resume_path)

    if not os.path.exists(abs_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume file not found on server"
        )

    display_name = os.path.basename(current_user.resume_path)
    if inline:
        return FileResponse(
            path=abs_path,
            media_type="application/pdf",
            headers={"Content-Disposition": f'inline; filename="{display_name}"'},
        )

    return FileResponse(
        path=abs_path,
        media_type="application/pdf",
        filename=display_name
    )


def _get_owned_application(
    application_id: int,
    db: Session,
    current_user: User,
) -> Application:
    """Fetch an application and verify ownership."""
    application = (
        db.query(Application)
        .filter(Application.id == application_id)
        .first()
    )
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    if application.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized"
        )
    return application


@router.post(
    "/application/{application_id}/upload",
    summary="Upload resume for a specific application",
    status_code=status.HTTP_201_CREATED,
)
def upload_application_resume(
    application_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    application = _get_owned_application(application_id, db, current_user)
    contents = _read_pdf_upload(file)

    upload_dir = get_upload_dir()
    app_subdir = f"app_{application.id}"
    target_dir = os.path.join(upload_dir, app_subdir)
    os.makedirs(target_dir, exist_ok=True)

    old_path = application.resume_path
    original_name = sanitize_pdf_filename(file.filename)
    stored_name = f"{uuid.uuid4().hex[:8]}_{original_name}"
    rel_path = f"{app_subdir}/{stored_name}"
    abs_path = safe_path(rel_path)
    with open(abs_path, "wb") as buffer:
        buffer.write(contents)

    application.resume_path = rel_path
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_stored_file(rel_path)
        raise
    db.refresh(application)
    _delete_stored_file(old_path)

    return {
        "message": "Application resume uploaded successfully",
        "filename": original_name,
        "resume_path": rel_path,
    }


@router.get(
    "/application/{application_id}/download",
    summary="Download or preview resume for a specific application",
)
def download_application_resume(
    application_id: int,
    inline: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    application = _get_owned_application(application_id, db, current_user)

    if not application.resume_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded for this application"
        )

    abs_path = safe_path(application.resume_path)
    if not os.path.exists(abs_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume file not found on server"
        )

    base_name = re.sub(r"^[0-9a-f]{8}_", "", os.path.basename(application.resume_path))
    display_name = sanitize_pdf_filename(base_name)
    if inline:
        return FileResponse(
            path=abs_path,
            media_type="application/pdf",
            headers={"Content-Disposition": f'inline; filename="{display_name}"'},
        )

    return FileResponse(
        path=abs_path,
        media_type="application/pdf",
        filename=display_name,
    )


@router.delete(
    "/application/{application_id}",
    summary="Delete resume for a specific application",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_application_resume(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    application = _get_owned_application(application_id, db, current_user)

    if not application.resume_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded for this application"
        )

    _delete_stored_file(application.resume_path)

    application.resume_path = None
    db.commit()


_STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "you", "your", "are",
    "was", "were", "will", "have", "has", "had", "not", "but", "can", "all",
    "our", "out", "use", "who", "what", "when", "where", "how", "why", "into",
    "about", "more", "than", "other", "such", "their", "them", "they", "been",
    "being", "also", "able", "work", "working", "team", "experience", "years",
    "year", "role", "position", "company", "skills", "required", "preferred",
    "strong", "good", "great", "including", "across", "using", "build", "building",
    "looking", "join", "help", "make", "new", "well", "must", "should", "would",
}


def _extract_keywords(text: str) -> list[str]:
    tokens = re.findall(r"[a-zA-Z][a-zA-Z0-9+#.\-]{1,}", text.lower())
    seen: list[str] = []
    for tok in tokens:
        clean = tok.strip(".-")
        if len(clean) < 2 or clean in _STOP_WORDS:
            continue
        if clean not in seen:
            seen.append(clean)
    return seen


@router.get(
    "/application/{application_id}/ats-match",
    summary="Compute ATS keyword match between application resume and job description",
)
def get_application_ats_match(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    application = _get_owned_application(application_id, db, current_user)

    if not application.resume_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a resume PDF for this application first."
        )
    if not application.job_description or not application.job_description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add a job description to compute ATS keyword match."
        )

    abs_path = safe_path(application.resume_path)
    if not os.path.exists(abs_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume file not found on server"
        )

    try:
        reader = PdfReader(abs_path)
        chunks: list[str] = []
        total_chars = 0
        for page in reader.pages[:MAX_ATS_PAGES]:
            text = page.extract_text() or ""
            remaining = MAX_ATS_CHARS - total_chars
            if remaining <= 0:
                break
            chunks.append(text[:remaining])
            total_chars += len(chunks[-1])
        resume_text = "\n".join(chunks).lower()
    except Exception as exc:
        logger.warning("Failed to parse PDF %s for ATS match: %s", abs_path, exc)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not read PDF text. Ensure the file is a valid, unencrypted PDF."
        )
    resume_tokens = set(_extract_keywords(resume_text))

    jd_keywords = _extract_keywords(application.job_description)[:40]
    if not jd_keywords:
        return {
            "match_score": 0,
            "matched_keywords": [],
            "missing_keywords": [],
            "total_keywords": 0,
        }

    matched = [kw for kw in jd_keywords if kw in resume_tokens or kw in resume_text]
    missing = [kw for kw in jd_keywords if kw not in matched]
    score = round((len(matched) / len(jd_keywords)) * 100)

    return {
        "match_score": score,
        "matched_keywords": matched[:20],
        "missing_keywords": missing[:20],
        "total_keywords": len(jd_keywords),
    }
