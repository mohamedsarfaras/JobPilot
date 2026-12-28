from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import PreferenceOut, PreferencePatch
from ..security import get_current_user

router = APIRouter(prefix="/api/preferences", tags=["preferences"])


@router.get("", response_model=PreferenceOut)
def get_prefs(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(models.Preference).filter(models.Preference.user_id == current.id).first()
    if not p:
        p = models.Preference(user_id=current.id)
        db.add(p); db.commit(); db.refresh(p)
    return p


@router.patch("", response_model=PreferenceOut)
def patch_prefs(payload: PreferencePatch, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(models.Preference).filter(models.Preference.user_id == current.id).first()
    if not p:
        p = models.Preference(user_id=current.id)
        db.add(p); db.commit(); db.refresh(p)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit(); db.refresh(p)
    return p