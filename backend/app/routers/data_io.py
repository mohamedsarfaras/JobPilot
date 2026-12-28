from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..security import get_current_user
from ..schemas import (
    ApplicationOut, ContactOut, TaskOut, DailyNoteOut, CareerRoleOut,
    ProfileOut, PreferenceOut,
)

router = APIRouter(prefix="/api", tags=["data-io"])


def _dump(obj):
    return obj.model_dump(by_alias=True, mode="json") if obj else None


@router.get("/export")
def export_all(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    uid = current.id
    apps = db.query(models.Application).filter(models.Application.user_id == uid).all()
    contacts = db.query(models.Contact).filter(models.Contact.user_id == uid).all()
    tasks = db.query(models.Task).filter(models.Task.user_id == uid).all()
    notes = db.query(models.DailyNote).filter(models.DailyNote.user_id == uid).all()
    roles = db.query(models.CareerRole).filter(models.CareerRole.user_id == uid).all()
    prof = db.query(models.Profile).filter(models.Profile.user_id == uid).first()
    pref = db.query(models.Preference).filter(models.Preference.user_id == uid).first()
    cats = db.query(models.Category).filter(models.Category.user_id == uid).all()
    cat_map = {"sources": [], "contactTypes": [], "taskCategories": []}
    for c in cats:
        cat_map.setdefault(c.kind, []).append(c.name)
    return {
        "schemaVersion": 2,
        "applications": [_dump(ApplicationOut.model_validate(a)) for a in apps],
        "contacts": [_dump(ContactOut.model_validate(c)) for c in contacts],
        "tasks": [_dump(TaskOut.model_validate(t)) for t in tasks],
        "dailyNotes": [_dump(DailyNoteOut.model_validate(n)) for n in notes],
        "careerRoles": [_dump(CareerRoleOut.model_validate(r)) for r in roles],
        "profile": _dump(ProfileOut.model_validate(prof)) if prof else None,
        "preferences": _dump(PreferenceOut.model_validate(pref)) if pref else None,
        "categories": cat_map,
    }


@router.post("/import")
def import_all(payload: dict, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Replace ALL data for the current user with the incoming backup."""
    uid = current.id
    # wipe
    for M in (models.Application, models.Contact, models.Task, models.DailyNote, models.CareerRole, models.Category):
        db.query(M).filter(M.user_id == uid).delete()
    db.flush()

    # categories
    cats = payload.get("categories") or {}
    for kind in ("sources", "contactTypes", "taskCategories"):
        for name in (cats.get(kind) or []):
            db.add(models.Category(user_id=uid, kind=kind, name=name))

    # profile (accept camelCase from export AND snake_case)
    p = payload.get("profile") or {}
    prof = db.query(models.Profile).filter(models.Profile.user_id == uid).first()
    if not prof:
        prof = models.Profile(user_id=uid); db.add(prof)
    def _pick(d, *keys):
        for k in keys:
            if k in d and d[k] is not None:
                return d[k]
        return None
    prof.first_name  = _pick(p, "firstName", "first_name")  or ""
    prof.last_name   = _pick(p, "lastName",  "last_name")   or ""
    prof.name        = _pick(p, "name")                     or ""
    prof.email       = _pick(p, "email")                    or ""
    prof.phone       = _pick(p, "phone")                    or ""
    prof.linkedin    = _pick(p, "linkedin")                 or ""
    prof.github      = _pick(p, "github")                   or ""
    prof.profile_pic = _pick(p, "profilePic", "profile_pic") or ""
    # If firstName/lastName empty but name is set, derive them so Settings form shows them
    if not prof.first_name and not prof.last_name and prof.name:
        parts = prof.name.strip().split()
        prof.first_name = parts[0] if parts else ""
        prof.last_name = " ".join(parts[1:]) if len(parts) > 1 else ""

    # preferences (accept camelCase from export AND snake_case)
    pi = payload.get("preferences") or {}
    pref = db.query(models.Preference).filter(models.Preference.user_id == uid).first()
    if not pref:
        pref = models.Preference(user_id=uid); db.add(pref)
    def _pget(d, *keys, default=None):
        for k in keys:
            if k in d and d[k] is not None:
                return d[k]
        return default
    pref.theme = _pget(pi, "theme", default=pref.theme)
    if _pget(pi, "recommendApps", "recommend_apps") is not None:
        pref.recommend_apps = int(_pget(pi, "recommendApps", "recommend_apps"))
    if _pget(pi, "recommendContacts", "recommend_contacts") is not None:
        pref.recommend_contacts = int(_pget(pi, "recommendContacts", "recommend_contacts"))
    if _pget(pi, "showRecommendations", "show_recommendations") is not None:
        pref.show_recommendations = bool(_pget(pi, "showRecommendations", "show_recommendations"))
    if _pget(pi, "showMotivationalPics", "show_motivational_pics") is not None:
        pref.show_motivational_pics = bool(_pget(pi, "showMotivationalPics", "show_motivational_pics"))

    # applications
    for a in (payload.get("applications") or []):
        db.add(models.Application(
            id=a.get("id") or models.new_id("app"), user_id=uid,
            company=a.get("company") or "", job_title=a.get("jobTitle") or "",
            location=a.get("location") or "", employment_type=a.get("employmentType") or "",
            work_mode=a.get("workMode") or "", applied_date=(a.get("appliedDate") or "").split("T")[0],
            job_url=a.get("jobUrl") or "", source=a.get("source") or "",
            recruiter_name=a.get("recruiterName") or "", salary=a.get("salary") or "",
            status=a.get("status") or "Applied", follow_up_date=a.get("followUpDate") or "",
            notes=a.get("notes") or "", status_history=a.get("statusHistory") or [],
        ))

    # contacts
    for c in (payload.get("contacts") or []):
        db.add(models.Contact(
            id=c.get("id") or models.new_id("cnt"), user_id=uid,
            full_name=c.get("fullName") or "", company=c.get("company") or "",
            designation=c.get("designation") or "", contact_type=c.get("contactType") or "",
            linkedin_url=c.get("linkedinUrl") or "", email=c.get("email") or "",
            first_contacted=(c.get("firstContacted") or "").split("T")[0],
            response_status=c.get("responseStatus") or "Not Contacted",
            referral_status=c.get("referralStatus") or "Not Requested",
            next_follow_up=c.get("nextFollowUp") or "",
            follow_up_started_at=c.get("followUpStartedAt") or "",
            notes=c.get("notes") or "",
            conversation_history=c.get("conversationHistory") or [],
            linked_application_ids=c.get("linkedApplicationIds") or [],
        ))

    # tasks
    for t in (payload.get("tasks") or []):
        db.add(models.Task(
            id=t.get("id") or models.new_id("task"), user_id=uid,
            title=t.get("title") or "", description=t.get("description") or "",
            date=(t.get("date") or "").split("T")[0], category=t.get("category") or "",
            priority=t.get("priority") or "Medium",
            completed=bool(t.get("completed") or False),
            completed_at=t.get("completedAt") or "",
        ))

    # dailyNotes
    seen_dates = set()
    for n in (payload.get("dailyNotes") or []):
        d = (n.get("date") or "").split("T")[0]
        if not d or d in seen_dates:
            continue
        seen_dates.add(d)
        db.add(models.DailyNote(
            id=n.get("id") or models.new_id("note"), user_id=uid, date=d,
            accomplished=n.get("accomplished") or "", problems=n.get("problems") or "",
            tomorrow=n.get("tomorrow") or "", other_notes=n.get("otherNotes") or "",
        ))

    # careerRoles
    roles_in = payload.get("careerRoles") or []
    for i, r in enumerate(roles_in):
        db.add(models.CareerRole(
            id=r.get("id") or models.new_id("role"), user_id=uid,
            title=r.get("title") or "", about_me=r.get("aboutMe") or "",
            resume_url=r.get("resumeUrl") or "", portfolio_url=r.get("portfolioUrl") or "",
            skills=r.get("skills") or [], projects=r.get("projects") or [],
            is_primary=bool(r.get("isPrimary")) if i == 0 else bool(r.get("isPrimary")),
        ))

    db.commit()
    return {"ok": True}

@router.post("/data/clear")
def clear_all(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Delete all of the user's data and re-seed default profile/preferences/categories."""
    from .. import seed as seed_mod
    uid = current.id
    for M in (models.Application, models.Contact, models.Task, models.DailyNote, models.CareerRole, models.Category):
        db.query(M).filter(M.user_id == uid).delete()
    # reset profile/preferences to defaults (delete + reseed)
    db.query(models.Profile).filter(models.Profile.user_id == uid).delete()
    db.query(models.Preference).filter(models.Preference.user_id == uid).delete()
    db.flush()
    db.commit()
    seed_mod.seed_user_defaults(db, uid)
    return {"ok": True}
