from datetime import date, datetime, timedelta, timezone

TERMINAL_APP_STATUSES = {"Selected", "Rejected", "Withdrawn", "No Response"}
CONTACT_STATUSES = ["Not Contacted", "Message Sent", "In Conversation", "Follow-up", "No Response"]
CONTACT_TERMINAL = {"No Response"}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def today_iso() -> str:
    return date.today().isoformat()


def to_iso_date(v) -> str:
    if not v:
        return ""
    return str(v).split("T")[0]


def add_days(iso: str, days: int) -> str:
    if not iso:
        return ""
    d = date.fromisoformat(to_iso_date(iso))
    return (d + timedelta(days=days)).isoformat()


def _days_since(iso_ts: str) -> int | None:
    if not iso_ts:
        return None
    try:
        d = date.fromisoformat(to_iso_date(iso_ts))
    except ValueError:
        return None
    return (date.today() - d).days


# ---------- applications ----------
def calc_follow_up(status: str, base_date: str | None) -> str:
    if status in TERMINAL_APP_STATUSES:
        return ""
    if status == "Follow-up":
        return today_iso()
    base = to_iso_date(base_date) if base_date else today_iso()
    return add_days(base, 5)


def run_applications_engine(applications: list) -> bool:
    changed = False
    today = today_iso()
    for app in applications:
        if app.status in TERMINAL_APP_STATUSES:
            continue
        history = list(app.status_history or [])
        if app.status == "Follow-up":
            entered_at = None
            for h in reversed(history):
                if isinstance(h, dict) and h.get("to") == "Follow-up":
                    entered_at = h.get("at")
                    break
            days = _days_since(entered_at) if entered_at else None
            if days is not None and days >= 3:
                history.append({"from": "Follow-up", "to": "No Response", "at": now_iso(), "note": "Auto-updated"})
                app.status = "No Response"
                app.follow_up_date = ""
                app.status_history = history
                changed = True
            continue
        if app.follow_up_date and app.follow_up_date <= today:
            history.append({"from": app.status, "to": "Follow-up", "at": now_iso(), "note": "Auto-updated"})
            app.status = "Follow-up"
            app.follow_up_date = today
            app.status_history = history
            changed = True
    return changed


# ---------- contacts ----------
def normalize_contact_status(s: str | None) -> str:
    if s in CONTACT_STATUSES:
        return s
    if s == "Replied":
        return "In Conversation"
    if s == "Seen":
        return "Message Sent"
    return "Not Contacted"


def calc_contact_follow_up(status: str, base_date: str | None) -> str:
    if status == "No Response":
        return ""
    if status == "Follow-up":
        return today_iso()
    if status == "Not Contacted":
        return ""
    base = to_iso_date(base_date) if base_date else today_iso()
    return add_days(base, 3)


def _days_since_contact_follow_up(started: str | None) -> int | None:
    return _days_since(started) if started else None


def run_contacts_engine(contacts: list) -> bool:
    changed = False
    today = today_iso()
    for c in contacts:
        # normalize old statuses
        normalized = normalize_contact_status(c.response_status)
        if normalized != c.response_status:
            c.response_status = normalized
            changed = True

        if c.response_status in CONTACT_TERMINAL:
            continue

        if c.response_status == "Follow-up":
            days = _days_since_contact_follow_up(c.follow_up_started_at)
            if days is not None and days >= 3:
                c.response_status = "No Response"
                c.next_follow_up = ""
                c.follow_up_started_at = ""
                changed = True
            continue

        if c.response_status == "Not Contacted":
            continue

        if c.next_follow_up and c.next_follow_up <= today:
            c.response_status = "Follow-up"
            c.next_follow_up = today
            c.follow_up_started_at = now_iso()
            changed = True

    return changed