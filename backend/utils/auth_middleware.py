from functools import wraps
from flask import request, jsonify, g
import datetime
from database.db import get_db_connection


def extract_bearer_token():
    """Extracts Bearer token from Authorization or X-Auth-Token header."""
    auth_header = request.headers.get("Authorization", "").strip()
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    return request.headers.get("X-Auth-Token", "").strip() or None


def get_authenticated_session(token: str):
    """Looks up an active, non-expired session in SQLite."""
    if not token:
        return None
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT * FROM auth_sessions WHERE token = ?",
        (token,)
    )
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    session = dict(row)
    try:
        expires_at = datetime.datetime.fromisoformat(session["expires_at"])
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=datetime.timezone.utc)
        if expires_at < datetime.datetime.now(datetime.timezone.utc):
            cursor.execute("DELETE FROM auth_sessions WHERE token = ?", (token,))
            conn.commit()
            conn.close()
            return None
    except Exception:
        conn.close()
        return None

    conn.close()
    return session


def require_auth(roles=None):
    """
    Decorator enforcing valid backend session authentication and optional role check.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = extract_bearer_token()
            if not token:
                return jsonify({
                    "success": False,
                    "error": "Authorization required. Please sign in as an authorized administrator."
                }), 401

            session = get_authenticated_session(token)
            if not session:
                return jsonify({
                    "success": False,
                    "error": "Session expired or invalid. Please sign in again."
                }), 401

            if roles and session.get("role") not in roles:
                return jsonify({
                    "success": False,
                    "error": "Forbidden. Administrator privileges are required for this action."
                }), 403

            g.current_user = session
            return fn(*args, **kwargs)
        return wrapper
    return decorator
