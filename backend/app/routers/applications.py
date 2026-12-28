from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import ApplicationOut, ApplicationCreate, ApplicationPatch
from ..security import get_current_user
from ..helpers import calc_follow_up, now_iso, to_iso_date

router = APIRouter(prefix="/api/applications", tags=["applications"])


@router.get("", response_model=list[ApplicationOut])
def list_apps(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Application).filter(models.Application.user_id == current.id).order_by(models.Application.created_at.desc()).all()


@router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def create_app(payload: ApplicationCreate, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    data = payload.model_dump()
    app_id = data.pop("id", None) or models.new_id("app")
    status_val = data.get("status") or "Applied"
    applied = to_iso_date(data.get("applied_date")) or None
    follow_up = calc_follow_up(status_val, applied)
    history = data.get("status_history") or [{"from": None, "to": status_val, "at": now_iso()}]
    now = now_iso()
    app = models.Application(
        id=app_id, user_id=current.id,
        company=data.get("company") or "", job_title=data.get("job_title") or "",
        location=data.get("location") or "", employment_type=data.get("employment_type") or "",
        work_mode=data.get("work_mode") or "", applied_date=to_iso_date(data.get("applied_date")),
        job_url=data.get("job_url") or "", source=data.get("source") or "",
        recruiter_name=data.get("recruiter_name") or "", salary=data.get("salary") or "",
        status=status_val, follow_up_date=follow_up, notes=data.get("notes") or "",
        status_history=history,
    )
    db.add(app); db.commit(); db.refresh(app)
    return app


@router.patch("/{app_id}", response_model=ApplicationOut)
def update_app(app_id: str, payload: ApplicationPatch, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = db.query(models.Application).filter(models.Application.id == app_id, models.Application.user_id == current.id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    updates = payload.model_dump(exclude_unset=True)
    old_status = app.status
    new_status = updates.get("status", old_status)
    status_changed = ("status" in updates) and (new_status != old_status)
    for k, v in updates.items():
        if k == "applied_date":
            v = to_iso_date(v)
        setattr(app, k, v)
    if status_changed:
        history = list(app.status_history or [])
        history.append({"from": old_status, "to": new_status, "at": now_iso()})
        app.status_history = history
        app.follow_up_date = calc_follow_up(new_status, None)
    app.updated_at = models.now_utc()
    db.commit(); db.refresh(app)
    return app


@router.delete("/{app_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_app(app_id: str, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = db.query(models.Application).filter(models.Application.id == app_id, models.Application.user_id == current.id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    db.delete(app); db.commit()
    return None