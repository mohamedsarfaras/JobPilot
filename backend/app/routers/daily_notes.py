from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import DailyNoteOut, DailyNoteUpsert
from ..security import get_current_user

router = APIRouter(prefix="/api/daily-notes", tags=["daily-notes"])


@router.get("", response_model=list[DailyNoteOut])
def list_notes(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.DailyNote).filter(models.DailyNote.user_id == current.id).order_by(models.DailyNote.date.desc()).all()


@router.put("/{date}", response_model=DailyNoteOut)
def upsert_note(date: str, payload: DailyNoteUpsert, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    date = date.split("T")[0]
    note = db.query(models.DailyNote).filter(models.DailyNote.user_id == current.id, models.DailyNote.date == date).first()
    data = payload.model_dump()
    if note:
        for k, v in data.items():
            setattr(note, k, v)
        note.updated_at = models.now_utc()
    else:
        note = models.DailyNote(
            id=models.new_id("note"), user_id=current.id, date=date,
            accomplished=data.get("accomplished") or "",
            problems=data.get("problems") or "",
            tomorrow=data.get("tomorrow") or "",
            other_notes=data.get("other_notes") or "",
        )
        db.add(note)
    db.commit(); db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: str, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.query(models.DailyNote).filter(models.DailyNote.id == note_id, models.DailyNote.user_id == current.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Note not found")
    db.delete(n); db.commit()
    return None