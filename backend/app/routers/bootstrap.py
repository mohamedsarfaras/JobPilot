from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..security import get_current_user
from ..helpers import run_applications_engine, run_contacts_engine
from ..schemas import (
    ApplicationOut, ContactOut, TaskOut, DailyNoteOut, CareerRoleOut,
    ProfileOut, PreferenceOut,
)

router = APIRouter(prefix="/api", tags=["bootstrap"])


@router.post("/engine/run")
def engine_run(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    uid = current.id
    apps = db.query(models.Application).filter(models.Application.user_id == uid).all()
    contacts = db.query(models.Contact).filter(models.Contact.user_id == uid).all()
    changed = run_applications_engine(apps)
    changed = run_contacts_engine(contacts) or changed
    if changed:
        db.commit()
    return {"ok": True, "changed": changed}


@router.get("/bootstrap")
def bootstrap(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    uid = current.id
    apps = db.query(models.Application).filter(models.Application.user_id == uid).all()
    contacts = db.query(models.Contact).filter(models.Contact.user_id == uid).all()
    changed = run_applications_engine(apps)
    changed = run_contacts_engine(contacts) or changed
    if changed:
        db.commit()

    tasks = db.query(models.Task).filter(models.Task.user_id == uid).all()
    notes = db.query(models.DailyNote).filter(models.DailyNote.user_id == uid).all()
    roles = db.query(models.CareerRole).filter(models.CareerRole.user_id == uid).all()
    prof = db.query(models.Profile).filter(models.Profile.user_id == uid).first()
    pref = db.query(models.Preference).filter(models.Preference.user_id == uid).first()
    cats = db.query(models.Category).filter(models.Category.user_id == uid).all()
    cat_map = {"sources": [], "contactTypes": [], "taskCategories": []}
    for c in cats:
        cat_map.setdefault(c.kind, []).append(c.name)

    def d(obj):
        return obj.model_dump(by_alias=True, mode="json") if obj else None

    return {
        "applications": [d(ApplicationOut.model_validate(a)) for a in apps],
        "contacts": [d(ContactOut.model_validate(c)) for c in contacts],
        "tasks": [d(TaskOut.model_validate(t)) for t in tasks],
        "dailyNotes": [d(DailyNoteOut.model_validate(n)) for n in notes],
        "careerRoles": [d(CareerRoleOut.model_validate(r)) for r in roles],
        "profile": d(ProfileOut.model_validate(prof)) if prof else None,
        "preferences": d(PreferenceOut.model_validate(pref)) if pref else None,
        "categories": cat_map,
    }