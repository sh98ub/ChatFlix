import hashlib
import hmac
import os
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator, Optional

from fastapi import Header, HTTPException

from app.models.auth import UserPublic

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "chatflix.db"
PASSWORD_ITERATIONS = 200_000
SESSION_DURATION_DAYS = 7


def _get_db_path() -> Path:
    configured = os.getenv("AUTH_DB_PATH", "").strip()
    return Path(configured) if configured else DEFAULT_DB_PATH


@contextmanager
def get_db_connection() -> Iterator[sqlite3.Connection]:
    db_path = _get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


_get_connection = get_db_connection


def init_auth_db() -> None:
    with _get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
            """
        )


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS,
    )
    return f"{salt.hex()}${derived.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, expected_hex = stored_hash.split("$", 1)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(expected_hex)
    except ValueError:
        return False

    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS,
    )
    return hmac.compare_digest(derived, expected)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _create_session(conn: sqlite3.Connection, user_id: int) -> str:
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=SESSION_DURATION_DAYS)
    raw_token = secrets.token_urlsafe(32)
    conn.execute(
        """
        INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
        VALUES (?, ?, ?, ?)
        """,
        (
            _hash_token(raw_token),
            user_id,
            now.isoformat(),
            expires_at.isoformat(),
        ),
    )
    return raw_token


def signup_user(full_name: str, email: str, password: str) -> tuple[str, UserPublic]:
    init_auth_db()
    normalized_email = email.strip().lower()
    cleaned_name = full_name.strip()
    now_iso = datetime.now(timezone.utc).isoformat()
    password_hash = _hash_password(password)

    with _get_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()
        if existing is not None:
            raise ValueError("An account with this email already exists.")

        try:
            cursor = conn.execute(
                """
                INSERT INTO users (full_name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (cleaned_name, normalized_email, password_hash, now_iso),
            )
        except sqlite3.IntegrityError as exc:
            raise ValueError("An account with this email already exists.") from exc

        user_id = int(cursor.lastrowid)
        token = _create_session(conn, user_id)

    return token, UserPublic(
        id=user_id,
        full_name=cleaned_name,
        email=normalized_email,
        created_at=now_iso,
    )


def login_user(email: str, password: str) -> tuple[str, UserPublic]:
    init_auth_db()
    normalized_email = email.strip().lower()

    with _get_connection() as conn:
        row = conn.execute(
            "SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()
        if row is None or not _verify_password(password, row["password_hash"]):
            raise ValueError("Invalid email or password.")

        token = _create_session(conn, int(row["id"]))

    return token, UserPublic(
        id=int(row["id"]),
        full_name=row["full_name"],
        email=row["email"],
        created_at=row["created_at"],
    )


def get_user_by_token(token: str) -> Optional[UserPublic]:
    init_auth_db()
    token_hash = _hash_token(token)
    now = datetime.now(timezone.utc)

    with _get_connection() as conn:
        row = conn.execute(
            """
            SELECT u.id, u.full_name, u.email, u.created_at, s.expires_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ?
            """,
            (token_hash,),
        ).fetchone()
        if row is None:
            return None

        expires_at = datetime.fromisoformat(row["expires_at"])
        if expires_at <= now:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
            return None

    return UserPublic(
        id=int(row["id"]),
        full_name=row["full_name"],
        email=row["email"],
        created_at=row["created_at"],
    )


def logout_token(token: str) -> None:
    init_auth_db()
    token_hash = _hash_token(token)
    with _get_connection() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))


def extract_bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


def get_current_user(
    authorization: Optional[str] = Header(default=None),
) -> UserPublic:
    token = extract_bearer_token(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required.")

    user = get_user_by_token(token)
    if user is None:
        raise HTTPException(status_code=401, detail="Session expired or invalid.")

    return user


def get_optional_current_user(
    authorization: Optional[str] = Header(default=None),
) -> Optional[UserPublic]:
    token = extract_bearer_token(authorization)
    if not token:
        return None
    return get_user_by_token(token)
