from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, EmailStr, Field, ConfigDict
from pydantic.alias_generators import to_camel


def _camel_model(**kwargs):
    return ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
        extra="ignore",
        **kwargs,
    )


# ---------- auth ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = _camel_model()
    id: str
    email: str
    created_at: datetime


# ---------- profile ----------
class ProfileOut(BaseModel):
    model_config = _camel_model()
    user_id: str
    first_name: str = ""
    last_name: str = ""
    name: str = ""
    email: str = ""
    phone: str = ""
    linkedin: str = ""
    github: str = ""
    profile_pic: str = ""


class ProfilePatch(BaseModel):
    model_config = _camel_model()
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    profile_pic: Optional[str] = None


# ---------- preferences ----------
class PreferenceOut(BaseModel):
    model_config = _camel_model()
    theme: str = "light"
    recommend_apps: int = 10
    recommend_contacts: int = 5
    show_recommendations: bool = True
    show_motivational_pics: bool = True


class PreferencePatch(BaseModel):
    model_config = _camel_model()
    theme: Optional[str] = None
    recommend_apps: Optional[int] = None
    recommend_contacts: Optional[int] = None
    show_recommendations: Optional[bool] = None
    show_motivational_pics: Optional[bool] = None


# ---------- categories ----------
class CategoriesOut(BaseModel):
    model_config = _camel_model()
    sources: list[str] = []
    contactTypes: list[str] = []
    taskCategories: list[str] = []


class CategoryAdd(BaseModel):
    model_config = _camel_model()
    kind: str
    name: str


class CategoryMove(BaseModel):
    model_config = _camel_model()
    kind: str
    target_category: str
    item_ids: list[str] = []


# ---------- applications ----------
class ApplicationOut(BaseModel):
    model_config = _camel_model()
    id: str
    company: str = ""
    job_title: str = ""
    location: str = ""
    employment_type: str = ""
    work_mode: str = ""
    applied_date: str = ""
    job_url: str = ""
    source: str = ""
    recruiter_name: str = ""
    salary: str = ""
    status: str = "Applied"
    follow_up_date: str = ""
    notes: str = ""
    status_history: list[Any] = []
    created_at: datetime
    updated_at: datetime


class ApplicationCreate(BaseModel):
    model_config = _camel_model()
    id: Optional[str] = None
    company: str
    job_title: str
    location: str = ""
    employment_type: str = ""
    work_mode: str = ""
    applied_date: str = ""
    job_url: str = ""
    source: str = ""
    recruiter_name: str = ""
    salary: str = ""
    status: str = "Applied"
    notes: str = ""
    status_history: Optional[list[Any]] = None


class ApplicationPatch(BaseModel):
    model_config = _camel_model()
    company: Optional[str] = None
    job_title: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    work_mode: Optional[str] = None
    applied_date: Optional[str] = None
    job_url: Optional[str] = None
    source: Optional[str] = None
    recruiter_name: Optional[str] = None
    salary: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


# ---------- contacts ----------
class ContactOut(BaseModel):
    model_config = _camel_model()
    id: str
    full_name: str = ""
    company: str = ""
    designation: str = ""
    contact_type: str = ""
    linkedin_url: str = ""
    email: str = ""
    first_contacted: str = ""
    response_status: str = "Not Contacted"
    referral_status: str = "Not Requested"
    next_follow_up: str = ""
    follow_up_started_at: Optional[str] = None
    notes: str = ""
    conversation_history: list[Any] = []
    linked_application_ids: list[Any] = []
    created_at: datetime
    updated_at: datetime


class ContactCreate(BaseModel):
    model_config = _camel_model()
    id: Optional[str] = None
    full_name: str
    company: str = ""
    designation: str = ""
    contact_type: str = ""
    linkedin_url: str = ""
    email: str = ""
    first_contacted: str = ""
    response_status: str = "Not Contacted"
    referral_status: str = "Not Requested"
    notes: str = ""
    conversation_history: Optional[list[Any]] = None
    linked_application_ids: Optional[list[Any]] = None


class ContactPatch(BaseModel):
    model_config = _camel_model()
    full_name: Optional[str] = None
    company: Optional[str] = None
    designation: Optional[str] = None
    contact_type: Optional[str] = None
    linkedin_url: Optional[str] = None
    email: Optional[str] = None
    first_contacted: Optional[str] = None
    response_status: Optional[str] = None
    referral_status: Optional[str] = None
    notes: Optional[str] = None
    conversation_history: Optional[list[Any]] = None
    linked_application_ids: Optional[list[Any]] = None


# ---------- tasks ----------
class TaskOut(BaseModel):
    model_config = _camel_model()
    id: str
    title: str = ""
    description: str = ""
    date: str = ""
    category: str = ""
    priority: str = "Medium"
    completed: bool = False
    completed_at: Optional[str] = ""
    created_at: datetime
    updated_at: datetime


class TaskCreate(BaseModel):
    model_config = _camel_model()
    id: Optional[str] = None
    title: str
    description: str = ""
    date: str = ""
    category: str = ""
    priority: str = "Medium"
    completed: bool = False
    completed_at: Optional[str] = ""


class TaskPatch(BaseModel):
    model_config = _camel_model()
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    completed: Optional[bool] = None
    completed_at: Optional[str] = None


# ---------- daily notes ----------
class DailyNoteOut(BaseModel):
    model_config = _camel_model()
    id: str
    date: str
    accomplished: str = ""
    problems: str = ""
    tomorrow: str = ""
    other_notes: str = ""
    created_at: datetime
    updated_at: datetime


class DailyNoteUpsert(BaseModel):
    model_config = _camel_model()
    accomplished: str = ""
    problems: str = ""
    tomorrow: str = ""
    other_notes: str = ""


# ---------- career roles ----------
class CareerRoleOut(BaseModel):
    model_config = _camel_model()
    id: str
    title: str = ""
    about_me: str = ""
    resume_url: str = ""
    portfolio_url: str = ""
    skills: list[Any] = []
    projects: list[Any] = []
    is_primary: bool = False
    created_at: datetime
    updated_at: datetime


class CareerRoleCreate(BaseModel):
    model_config = _camel_model()
    id: Optional[str] = None
    title: str
    about_me: str = ""
    resume_url: str = ""
    portfolio_url: str = ""
    skills: Optional[list[Any]] = None
    projects: Optional[list[Any]] = None
    is_primary: bool = False


class CareerRolePatch(BaseModel):
    model_config = _camel_model()
    title: Optional[str] = None
    about_me: Optional[str] = None
    resume_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    skills: Optional[list[Any]] = None
    projects: Optional[list[Any]] = None
    is_primary: Optional[bool] = None