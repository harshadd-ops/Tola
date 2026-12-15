"""SQLAlchemy 2.0 database engine and session management (SQLite WAL mode)."""

from __future__ import annotations

from collections.abc import Generator
from typing import Any

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from tola_api.config import settings


class Base(DeclarativeBase):
    pass


def _build_engine(url: str) -> Engine:
    connect_args: dict[str, Any] = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
    eng = create_engine(url, connect_args=connect_args, future=True)
    if url.startswith("sqlite"):

        @event.listens_for(eng, "connect")
        def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.execute("PRAGMA synchronous=NORMAL;")
            cursor.execute("PRAGMA foreign_keys=ON;")
            cursor.execute("PRAGMA busy_timeout=5000;")
            cursor.close()

    return eng


engine: Engine = _build_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


_SQLITE_MIGRATIONS: tuple[tuple[str, str, str], ...] = (
    ("karigar_profiles", "gst_registered", "BOOLEAN DEFAULT 1"),
    ("karigar_profiles", "msme_udyam_id", "VARCHAR(32)"),
    ("orders", "returned_fineness", "INTEGER"),
    ("orders", "huid_lot_ref", "VARCHAR(32)"),
    ("orders", "lac_wax_mg", "INTEGER DEFAULT 0"),
    ("orders", "dori_mg", "INTEGER DEFAULT 0"),
    ("orders", "bare_shell_mg", "INTEGER"),
    ("orders", "solder_mg", "INTEGER DEFAULT 0"),
    ("orders", "solder_ppt", "INTEGER DEFAULT 918"),
    ("orders", "solder_type", "VARCHAR(24) DEFAULT 'IS3095_PLUMB'"),
    ("orders", "rate_contract_mode", "VARCHAR(24) DEFAULT 'METAL_FOR_METAL'"),
    ("event_signatures", "readback_sha256", "VARCHAR(64)"),
    ("event_signatures", "assurance_tier", "VARCHAR(32) DEFAULT 'device_key'"),
    ("event_signatures", "decision", "VARCHAR(16) DEFAULT 'approve'"),
    ("event_signatures", "reason", "TEXT"),
)


def ensure_sqlite_schema(eng: Engine) -> None:
    """Idempotently add new columns to existing SQLite demo databases."""
    if not str(eng.url).startswith("sqlite"):
        return
    with eng.begin() as conn:
        for table, column, ddl in _SQLITE_MIGRATIONS:
            exists = conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            if not exists:
                continue
            col_names = {row[1] for row in exists}
            if column not in col_names:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))
