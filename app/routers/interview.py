from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app import models
from app.schemas import (
    InterviewCreate,
    InterviewRead,
    InterviewWithAppRead,
    InterviewUpdate,
)

router = APIRouter(
    prefix="/interviews",
    tags=["Interviews"]
)


@router.get(
    "",
    response_model=list[InterviewWithAppRead],
    summary="Get all interviews for the current user",
    status_code=status.HTTP_200_OK
)
def get_all_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = (
        db.query(models.Interview, models.Application.company, models.Application.role)
        .join(models.Application, models.Interview.application_id == models.Application.id)
        .filter(models.Application.user_id == current_user.id)
        .order_by(models.Interview.date.desc(), models.Interview.time.desc())
        .all()
    )
    return [
        InterviewWithAppRead(
            id=inv.id,
            application_id=inv.application_id,
            round=inv.round,
            date=inv.date,
            time=inv.time,
            interviewer=inv.interviewer,
            notes=inv.notes,
            result=inv.result,
            company=company,
            role=role,
        )
        for inv, company, role in rows
    ]


@router.post(
    "",
    response_model=InterviewRead,
    summary="Create interview",
    status_code=status.HTTP_201_CREATED
)
def create_interview(
    interview: InterviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    application = (
        db.query(models.Application)
        .filter(models.Application.id == interview.application_id)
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

    db_interview = models.Interview(
        application_id=interview.application_id,
        round=interview.round,
        date=interview.date,
        time=interview.time,
        interviewer=interview.interviewer,
        notes=interview.notes,
        result=interview.result
    )

    db.add(db_interview)
    db.commit()
    db.refresh(db_interview)

    return db_interview


@router.get(
    "/application/{application_id}",
    response_model=list[InterviewRead],
    summary="Get interviews for application",
    status_code=status.HTTP_200_OK
)
def get_application_interviews(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    application = (
        db.query(models.Application)
        .filter(models.Application.id == application_id)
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

    return application.interviews


@router.put(
    "/{interview_id}",
    response_model=InterviewRead,
    summary="Update interview",
    status_code=status.HTTP_200_OK
)
def update_interview(
    interview_id: int,
    updated_interview: InterviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    interview = (
        db.query(models.Interview)
        .filter(models.Interview.id == interview_id)
        .first()
    )

    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    if interview.application.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized"
        )

    interview.round = updated_interview.round
    interview.date = updated_interview.date
    interview.time = updated_interview.time
    interview.interviewer = updated_interview.interviewer
    interview.notes = updated_interview.notes
    interview.result = updated_interview.result

    db.commit()
    db.refresh(interview)

    return interview


@router.delete(
    "/{interview_id}",
    summary="Delete interview",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_interview(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    interview = (
        db.query(models.Interview)
        .filter(models.Interview.id == interview_id)
        .first()
    )

    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    if interview.application.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized"
        )

    db.delete(interview)
    db.commit()
