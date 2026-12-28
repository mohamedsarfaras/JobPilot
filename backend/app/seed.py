from sqlalchemy.orm import Session

from . import models

DEFAULT_SOURCES = ["LinkedIn", "Naukri", "Emails", "Referral", "Company Website", "Other"]
DEFAULT_CONTACT_TYPES = ["Recruiter", "HR", "Employee", "Developer", "Alumni", "Other"]
DEFAULT_TASK_CATEGORIES = ["Job Applications", "Recruiter Outreach", "Interview Preparation", "Technical Learning", "Project Development", "Other"]


def seed_user_defaults(db: Session, user_id: str) -> None:
    """Insert default profile, preferences, and categories for a new user."""
    db.add(models.Profile(user_id=user_id))
    db.add(models.Preference(user_id=user_id))
    for i, name in enumerate(DEFAULT_SOURCES):
        db.add(models.Category(user_id=user_id, kind="sources", name=name, position=i))
    for i, name in enumerate(DEFAULT_CONTACT_TYPES):
        db.add(models.Category(user_id=user_id, kind="contactTypes", name=name, position=i))
    for i, name in enumerate(DEFAULT_TASK_CATEGORIES):
        db.add(models.Category(user_id=user_id, kind="taskCategories", name=name, position=i))
    db.commit()