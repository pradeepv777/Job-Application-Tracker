from pydantic import BaseModel, Field
from app.enums import ApplicationStatus


class Application(BaseModel):
    company: str = Field(min_length=2, max_length=100)
    role: str = Field(min_length=3, max_length=100)
    salary: int = Field(gt=10000)
    status: ApplicationStatus = Field(default=ApplicationStatus.APPLIED)
    job_description: str | None = Field(default=None, max_length=15000)


class ApplicationResponse(BaseModel):
    id: int
    message: str
    company: str
    salary: int


class ApplicationRead(BaseModel):
    id: int
    company: str
    role: str
    salary: int
    status: ApplicationStatus
    resume_path: str | None = None
    job_description: str | None = None

    class Config:
        from_attributes = True  # Important for sqlalchemy to map to ORM


class ApplicationUpdate(BaseModel):
    company: str = Field(min_length=2, max_length=100)
    role: str = Field(min_length=3, max_length=100)
    salary: int = Field(gt=10000)
    status: ApplicationStatus
    job_description: str | None = Field(default=None, max_length=15000)

# used when GET /applications returns multiple applications, rather than one
class PaginatedApplicationResponse(BaseModel):
    page: int   
    limit: int
    total: int
    total_pages: int
    items: list[ApplicationRead]
