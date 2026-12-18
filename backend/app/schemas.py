from datetime import date, datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, ConfigDict

class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)
    phone: Optional[str] = None
    role: str = "STUDENT"

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: str
    is_active: bool

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class StudentProfileIn(BaseModel):
    college_name: str
    degree: Optional[str] = None
    branch: Optional[str] = None
    cgpa: Optional[float] = Field(default=None, ge=0, le=10)
    graduation_year: Optional[int] = None
    skills: List[str] = []

class CompanyIn(BaseModel):
    company_name: str
    email: Optional[EmailStr] = None
    website: Optional[str] = None
    description: Optional[str] = None
    industry: Optional[str] = None
    location: Optional[str] = None

class JobIn(BaseModel):
    company_id: int
    job_title: str
    job_type: str
    job_description: str
    required_skills: List[str] = []
    eligible_branches: List[str] = []
    minimum_cgpa: float = Field(default=0, ge=0, le=10)
    eligible_graduation_year: Optional[int] = None
    salary_min: Optional[Decimal] = None
    salary_max: Optional[Decimal] = None
    job_location: Optional[str] = None
    application_deadline: Optional[date] = None

class ApplicationStatusIn(BaseModel):
    status: str

class InterviewIn(BaseModel):
    application_id: int
    interview_round: Optional[str] = None
    interview_date: datetime
    interview_mode: str
    meeting_link: Optional[str] = None
    interview_location: Optional[str] = None

class InterviewStatusIn(BaseModel):
    status: str
    feedback: Optional[str] = None
