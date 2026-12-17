from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash
import datetime
import secrets
from config import SESSION_TTL_HOURS
from database.db import get_db_connection
from utils.auth_middleware import extract_bearer_token, get_authenticated_session

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email_or_user = data.get("email") or data.get("username")
    password = data.get("password")

    if not email_or_user or not password:
        return jsonify({"success": False, "error": "Email/Username and Password are required."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT * FROM admin WHERE email = ? OR username = ?",
        (email_or_user.strip(), email_or_user.strip())
    )
    admin = cursor.fetchone()

    if not admin:
        conn.close()
        return jsonify({"success": False, "error": "Invalid credentials. Admin account not found."}), 401

    if not check_password_hash(admin["password_hash"], password):
        conn.close()
        return jsonify({"success": False, "error": "Incorrect password. Please verify your credentials."}), 401

    # Generate secure auth session token and persist in SQLite
    token = f"fa_tok_{secrets.token_urlsafe(32)}"
    expires_at = (
        datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=SESSION_TTL_HOURS)
    ).isoformat()

    cursor.execute("""
    INSERT INTO auth_sessions (token, user_id, username, email, name, role, expires_at)
    VALUES (?, ?, ?, ?, ?, 'admin', ?)
    """, (token, admin["id"], admin["username"], admin["email"], admin["name"], expires_at))
    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "token": token,
        "expires_at": expires_at,
        "user": {
            "id": admin["id"],
            "username": admin["username"],
            "email": admin["email"],
            "name": admin["name"],
            "role": "admin"
        },
        "message": "Welcome back! Login successful."
    })

@auth_bp.route("/logout", methods=["POST"])
def logout():
    token = extract_bearer_token()
    if token:
        conn = get_db_connection()
        conn.execute("DELETE FROM auth_sessions WHERE token = ?", (token,))
        conn.commit()
        conn.close()
    return jsonify({"success": True, "message": "Logged out successfully."})

@auth_bp.route("/verify", methods=["GET"])
def verify_session():
    token = extract_bearer_token()
    session = get_authenticated_session(token)
    if not session:
        return jsonify({"success": False, "authenticated": False}), 401
    return jsonify({
        "success": True,
        "authenticated": True,
        "user": {
            "id": session["user_id"],
            "username": session["username"],
            "email": session["email"],
            "name": session["name"],
            "role": session["role"],
        }
    })

@auth_bp.route("/profile", methods=["GET"])
def profile():
    conn = get_db_connection()
    admin = conn.execute("SELECT id, username, email, name, created_at FROM admin LIMIT 1").fetchone()
    conn.close()
    if admin:
        return jsonify({"success": True, "user": dict(admin)})
    return jsonify({"success": False, "error": "User not found"}), 404
