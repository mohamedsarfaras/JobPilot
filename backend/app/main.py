from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .config import settings
from .db import engine, Base
from . import models  # noqa: F401
from .routers import auth as auth_router
from .routers import profile as profile_router
from .routers import preferences as preferences_router
from .routers import categories as categories_router
from .routers import applications as applications_router
from .routers import contacts as contacts_router
from .routers import tasks as tasks_router
from .routers import daily_notes as daily_notes_router
from .routers import career_roles as career_roles_router
from .routers import data_io as data_io_router
from .routers import bootstrap as bootstrap_router

Base.metadata.create_all(bind=engine)

# --- idempotent migration: categories.position (for ordering) ---
from sqlalchemy import text as _sql_text
try:
    with engine.begin() as _conn:
        _conn.execute(_sql_text("ALTER TABLE categories ADD COLUMN IF NOT EXISTS position INTEGER NOT NULL DEFAULT 0"))
        # backfill only when the column was just added (all rows still 0): assign stable order per user+kind, "Other" last
        _conn.execute(_sql_text("""
            WITH ranked AS (
              SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id, kind ORDER BY (name = 'Other'), name) AS rn
              FROM categories
            )
            UPDATE categories c SET position = ranked.rn - 1
            FROM ranked
            WHERE c.id = ranked.id AND c.position = 0 AND ranked.rn > 1
        """))
except Exception as _e:
    print("categories.position migration skipped:", _e)

app = FastAPI(title="JobPilot API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(profile_router.router)
app.include_router(preferences_router.router)
app.include_router(categories_router.router)
app.include_router(applications_router.router)
app.include_router(contacts_router.router)
app.include_router(tasks_router.router)
app.include_router(daily_notes_router.router)
app.include_router(career_roles_router.router)
app.include_router(data_io_router.router)
app.include_router(bootstrap_router.router)


@app.get("/api/health")
def health():
    db_ok = False
    db_error = None
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception as e:
        db_error = str(e)
    return {"ok": True, "db": db_ok, "error": db_error}