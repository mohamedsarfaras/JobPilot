from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import ProfileOut, ProfilePatch
from ..security import get_current_user

router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.get("", response_model=ProfileOut)
def get_profile(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    prof = db.query(models.Profile).filter(models.Profile.user_id == current.id).first()
    if not prof:
        prof = models.Profile(user_id=current.id)
        db.add(prof); db.commit(); db.refresh(prof)
    return prof


@router.patch("", response_model=ProfileOut)
def patch_profile(payload: ProfilePatch, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    prof = db.query(models.Profile).filter(models.Profile.user_id == current.id).first()
    if not prof:
        prof = models.Profile(user_id=current.id)
        db.add(prof); db.commit(); db.refresh(prof)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(prof, k, v)
    db.commit(); db.refresh(prof)
    return prof