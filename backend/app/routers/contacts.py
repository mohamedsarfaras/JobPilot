from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models
from ..schemas import ContactOut, ContactCreate, ContactPatch
from ..security import get_current_user
from ..helpers import (
    normalize_contact_status, calc_contact_follow_up,
    now_iso, to_iso_date,
)

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactOut])
def list_contacts(current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Contact).filter(models.Contact.user_id == current.id).order_by(models.Contact.created_at.desc()).all()


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def create_contact(payload: ContactCreate, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    data = payload.model_dump()
    cid = data.pop("id", None) or models.new_id("cnt")
    status_val = normalize_contact_status(data.get("response_status"))
    first_contacted = to_iso_date(data.get("first_contacted"))
    base = first_contacted or None
    next_follow_up = calc_contact_follow_up(status_val, base)
    follow_up_started_at = now_iso() if status_val == "Follow-up" else ""
    c = models.Contact(
        id=cid, user_id=current.id,
        full_name=data.get("full_name") or "", company=data.get("company") or "",
        designation=data.get("designation") or "", contact_type=data.get("contact_type") or "",
        linkedin_url=data.get("linkedin_url") or "", email=data.get("email") or "",
        first_contacted=first_contacted, response_status=status_val,
        referral_status=data.get("referral_status") or "Not Requested",
        next_follow_up=next_follow_up, follow_up_started_at=follow_up_started_at,
        notes=data.get("notes") or "",
        conversation_history=data.get("conversation_history") or [],
        linked_application_ids=data.get("linked_application_ids") or [],
    )
    db.add(c); db.commit(); db.refresh(c)
    return c


@router.patch("/{contact_id}", response_model=ContactOut)
def update_contact(contact_id: str, payload: ContactPatch, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    c = db.query(models.Contact).filter(models.Contact.id == contact_id, models.Contact.user_id == current.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contact not found")
    updates = payload.model_dump(exclude_unset=True)
    old_status = c.response_status
    old_history_len = len(c.conversation_history or [])
    for k, v in updates.items():
        if k == "first_contacted":
            v = to_iso_date(v)
        setattr(c, k, v)
    history_changed = ("conversation_history" in updates) and (len(c.conversation_history or []) != old_history_len)
    status_changed = ("response_status" in updates) and (c.response_status != old_status)

    if history_changed:
        # Any new conversation log: status -> In Conversation, follow-up today + 3
        c.response_status = "In Conversation"
        c.next_follow_up = calc_contact_follow_up("In Conversation", None)
        c.follow_up_started_at = ""
    elif status_changed:
        c.response_status = normalize_contact_status(c.response_status)
        c.next_follow_up = calc_contact_follow_up(c.response_status, None)
        c.follow_up_started_at = now_iso() if c.response_status == "Follow-up" else ""

    c.updated_at = models.now_utc()
    db.commit(); db.refresh(c)
    return c


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: str, current: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    c = db.query(models.Contact).filter(models.Contact.id == contact_id, models.Contact.user_id == current.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(c); db.commit()
    return None