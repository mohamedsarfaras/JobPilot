from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import TaskOut, TaskCreate, TaskPatch
from ..security import get_current_user
from ..helpers import now_iso, to_iso_date

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskOut])
def list_tasks(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Task).filter(models.Task.user_id == current.id).order_by(models.Task.created_at.desc()).all()


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    data = payload.model_dump()
    tid = data.pop("id", None) or models.new_id("task")
    t = models.Task(
        id=tid, user_id=current.id,
        title=data.get("title") or "", description=data.get("description") or "",
        date=to_iso_date(data.get("date")), category=data.get("category") or "",
        priority=data.get("priority") or "Medium",
        completed=bool(data.get("completed") or False),
        completed_at=data.get("completed_at") or (now_iso() if data.get("completed") else ""),
    )
    db.add(t); db.commit(); db.refresh(t)
    return t


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: str, payload: TaskPatch, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current.id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    updates = payload.model_dump(exclude_unset=True)
    if "date" in updates:
        updates["date"] = to_iso_date(updates["date"])
    if "completed" in updates:
        # mirror toggle behavior: set completedAt when completing, clear when un-completing
        if updates["completed"]:
            updates.setdefault("completed_at", now_iso())
        else:
            updates["completed_at"] = ""
    for k, v in updates.items():
        setattr(t, k, v)
    t.updated_at = models.now_utc()
    db.commit(); db.refresh(t)
    return t


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: str, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current.id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(t); db.commit()
    return None