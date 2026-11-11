from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
import jwt
import datetime
from database.db import get_db_connection
from config import SECRET_KEY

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
    conn.close()

    if not admin:
        return jsonify({"success": False, "error": "Invalid credentials. Admin account not found."}), 401

    if not check_password_hash(admin["password_hash"], password):
        return jsonify({"success": False, "error": "Incorrect password. Please verify your credentials."}), 401

    # Generate JWT token
    token = jwt.encode(
        {
            "id": admin["id"],
            "username": admin["username"],
            "email": admin["email"],
            "role": "admin",
            "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7),
        },
        SECRET_KEY,
        algorithm="HS256"
    )

    return jsonify({
        "success": True,
        "token": token,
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
    return jsonify({"success": True, "message": "Logged out successfully."})

@auth_bp.route("/profile", methods=["GET"])
def profile():
    # In a full app with token auth, or fallback to default admin info
    conn = get_db_connection()
    admin = conn.execute("SELECT id, username, email, name, created_at FROM admin LIMIT 1").fetchone()
    conn.close()
    if admin:
        return jsonify({"success": True, "user": dict(admin)})
    return jsonify({"success": False, "error": "User not found"}), 404
