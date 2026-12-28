from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import CategoriesOut, CategoryAdd, CategoryMove
from ..security import get_current_user

router = APIRouter(prefix="/api/categories", tags=["categories"])

KINDS = {"sources", "contactTypes", "taskCategories"}


def _rows(db: Session, user_id: str, kind: str):
    return (
        db.query(models.Category)
        .filter(models.Category.user_id == user_id, models.Category.kind == kind)
        .order_by(models.Category.position.asc())
        .all()
    )


def _renumber(db: Session, user_id: str, kind: str) -> None:
    for i, r in enumerate(_rows(db, user_id, kind)):
        r.position = i
    db.flush()


def _load(db: Session, user_id: str) -> dict[str, list[str]]:
    out = {"sources": [], "contactTypes": [], "taskCategories": []}
    for kind in KINDS:
        for r in _rows(db, user_id, kind):
            out[kind].append(r.name)
    return out


@router.get("", response_model=CategoriesOut)
def get_categories(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _load(db, current.id)


@router.post("/add", response_model=CategoriesOut)
def add_category(payload: CategoryAdd, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.kind not in KINDS:
        raise HTTPException(status_code=400, detail="Invalid kind")
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name required")
    existing = db.query(models.Category).filter(
        models.Category.user_id == current.id, models.Category.kind == payload.kind, models.Category.name == name
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Category already exists")

    rows = _rows(db, current.id, payload.kind)
    other = next((r for r in rows if r.name == "Other"), None)
    insert_at = other.position if other is not None else len(rows)
    for r in rows:
        if r.position >= insert_at:
            r.position += 1
    db.add(models.Category(user_id=current.id, kind=payload.kind, name=name, position=insert_at))
    db.flush()
    _renumber(db, current.id, payload.kind)
    db.commit()
    return _load(db, current.id)


@router.post("/rename", response_model=CategoriesOut)
def rename_category(payload: dict, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    kind = payload.get("kind"); old = payload.get("oldName"); new = (payload.get("newName") or "").strip()
    if kind not in KINDS or not old or not new:
        raise HTTPException(status_code=400, detail="kind, oldName, newName required")
    if old == "Other":
        raise HTTPException(status_code=400, detail="Cannot rename 'Other'")
    row = db.query(models.Category).filter(
        models.Category.user_id == current.id, models.Category.kind == kind, models.Category.name == old
    ).first()
    if not row:
        raise HTTPException(status_code=404, detail="Category not found")
    dup = db.query(models.Category).filter(
        models.Category.user_id == current.id, models.Category.kind == kind, models.Category.name == new
    ).first()
    if dup:
        raise HTTPException(status_code=409, detail="Category already exists")
    row.name = new
    if kind == "sources":
        db.query(models.Application).filter(models.Application.user_id == current.id, models.Application.source == old).update({"source": new})
    elif kind == "contactTypes":
        db.query(models.Contact).filter(models.Contact.user_id == current.id, models.Contact.contact_type == old).update({"contact_type": new})
    elif kind == "taskCategories":
        db.query(models.Task).filter(models.Task.user_id == current.id, models.Task.category == old).update({"category": new})
    db.commit()
    return _load(db, current.id)


@router.post("/delete", response_model=CategoriesOut)
def delete_category(payload: dict, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    kind = payload.get("kind"); name = payload.get("name")
    if kind not in KINDS or not name:
        raise HTTPException(status_code=400, detail="kind and name required")
    if name == "Other":
        raise HTTPException(status_code=400, detail="Cannot delete 'Other'")
    row = db.query(models.Category).filter(
        models.Category.user_id == current.id, models.Category.kind == kind, models.Category.name == name
    ).first()
    if not row:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(row)
    db.flush()
    _renumber(db, current.id, kind)
    if kind == "sources":
        db.query(models.Application).filter(models.Application.user_id == current.id, models.Application.source == name).update({"source": "Other"})
    elif kind == "contactTypes":
        db.query(models.Contact).filter(models.Contact.user_id == current.id, models.Contact.contact_type == name).update({"contact_type": "Other"})
    elif kind == "taskCategories":
        db.query(models.Task).filter(models.Task.user_id == current.id, models.Task.category == name).update({"category": "Other"})
    db.commit()
    return _load(db, current.id)


@router.post("/reorder", response_model=CategoriesOut)
def reorder_categories(payload: dict, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Body: { kind, names: [ ... ] } — sets position = index for each listed name.
       Names not present in the DB are ignored; names present in the DB but missing from
       the list keep their relative order at the end."""
    kind = payload.get("kind")
    names = payload.get("names") or []
    if kind not in KINDS or not isinstance(names, list):
        raise HTTPException(status_code=400, detail="kind and names required")

    rows = _rows(db, current.id, kind)
    by_name = {r.name: r for r in rows}
    # Validate: every incoming name must be a current category for this kind; "Other" must remain last if present.
    for n in names:
        if n not in by_name:
            raise HTTPException(status_code=400, detail=f"Unknown category: {n}")

    # Apply requested order for the names provided, then remaining ones (shouldn't normally happen)
    idx = 0
    seen = set()
    for n in names:
        if n == "Other":
            # "Other" always goes last; defer it
            continue
        by_name[n].position = idx
        idx += 1
        seen.add(n)
    for r in rows:
        if r.name not in seen:
            r.position = idx
            idx += 1
    _renumber(db, current.id, kind)
    db.commit()
    return _load(db, current.id)


@router.post("/move", response_model=CategoriesOut)
def move_items(payload: CategoryMove, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.kind not in KINDS or not payload.target_category:
        raise HTTPException(status_code=400, detail="kind and targetCategory required")
    ids = payload.item_ids or []
    if payload.kind == "sources":
        db.query(models.Application).filter(models.Application.user_id == current.id, models.Application.id.in_(ids)).update({"source": payload.target_category})
    elif payload.kind == "contactTypes":
        db.query(models.Contact).filter(models.Contact.user_id == current.id, models.Contact.id.in_(ids)).update({"contact_type": payload.target_category})
    elif payload.kind == "taskCategories":
        db.query(models.Task).filter(models.Task.user_id == current.id, models.Task.id.in_(ids)).update({"category": payload.target_category})
    db.commit()
    return _load(db, current.id)