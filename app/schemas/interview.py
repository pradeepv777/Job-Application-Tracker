from datetime import date, time
from pydantic import BaseModel, Field
from app.enums import InterviewResult


class InterviewCreate(BaseModel):
    application_id: int
    round: str = Field(min_length=2)
    date: date
    time: time
    interviewer: str
    notes: str
    result: InterviewResult


class InterviewRead(BaseModel):
    id: int
    application_id: int
    round: str
    date: date
    time: time
    interviewer: str
    notes: str
    result: InterviewResult

    class Config:
        from_attributes = True


class InterviewWithAppRead(InterviewRead):
    company: str
    role: str


class InterviewUpdate(BaseModel):
    round: str = Field(min_length=2)
    date: date
    time: time
    interviewer: str
    notes: str
    result: InterviewResult
