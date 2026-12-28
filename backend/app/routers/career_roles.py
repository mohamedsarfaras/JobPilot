from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import CareerRoleOut, CareerRoleCreate, CareerRolePatch
from ..security import get_current_user

router = APIRouter(prefix="/api/career-roles", tags=["career-roles"])


def _enforce_single_primary(db: Session, user_id: str, keep_id: str | None = None) -> None:
    roles = db.query(models.CareerRole).filter(models.CareerRole.user_id == user_id).all()
    primaries = [r for r in roles if r.is_primary]
    if len(primaries) <= 1:
        if not primaries and roles:
            roles[0].is_primary = True
        return
    kept = False
    for r in roles:
        if r.is_primary and (keep_id is None or r.id == keep_id) and not kept:
            kept = True
        elif r.is_primary:
            r.is_primary = False


@router.get("", response_model=list[CareerRoleOut])
def list_roles(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.CareerRole).filter(models.CareerRole.user_id == current.id).order_by(models.CareerRole.created_at.asc()).all()


@router.post("", response_model=CareerRoleOut, status_code=status.HTTP_201_CREATED)
def create_role(payload: CareerRoleCreate, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    data = payload.model_dump()
    rid = data.pop("id", None) or models.new_id("role")
    existing_count = db.query(models.CareerRole).filter(models.CareerRole.user_id == current.id).count()
    make_primary = bool(data.get("is_primary")) or existing_count == 0
    if make_primary:
        db.query(models.CareerRole).filter(models.CareerRole.user_id == current.id).update({"is_primary": False})
    role = models.CareerRole(
        id=rid, user_id=current.id,
        title=data.get("title") or "", about_me=data.get("about_me") or "",
        resume_url=data.get("resume_url") or "", portfolio_url=data.get("portfolio_url") or "",
        skills=data.get("skills") or [], projects=data.get("projects") or [],
        is_primary=make_primary,
    )
    db.add(role); db.commit(); db.refresh(role)
    return role


@router.patch("/{role_id}", response_model=CareerRoleOut)
def update_role(role_id: str, payload: CareerRolePatch, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    role = db.query(models.CareerRole).filter(models.CareerRole.id == role_id, models.CareerRole.user_id == current.id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    updates = payload.model_dump(exclude_unset=True)
    make_primary = updates.get("is_primary")
    for k, v in updates.items():
        setattr(role, k, v)
    if make_primary is True:
        db.query(models.CareerRole).filter(
            models.CareerRole.user_id == current.id, models.CareerRole.id != role_id
        ).update({"is_primary": False})
    role.updated_at = models.now_utc()
    db.commit(); db.refresh(role)
    return role


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(role_id: str, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    role = db.query(models.CareerRole).filter(models.CareerRole.id == role_id, models.CareerRole.user_id == current.id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    was_primary = role.is_primary
    db.delete(role); db.flush()
    if was_primary:
        remaining = db.query(models.CareerRole).filter(models.CareerRole.user_id == current.id).order_by(models.CareerRole.created_at.asc()).all()
        if remaining:
            remaining[0].is_primary = True
    db.commit()
    return None