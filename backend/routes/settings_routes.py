from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
import os
from database.db import get_db_connection
from config import DATABASE_PATH
from utils.auth_middleware import require_auth

settings_bp = Blueprint("settings", __name__)

@settings_bp.route("", methods=["GET"])
def get_settings():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM settings WHERE id = 1")
    settings_row = cursor.fetchone()

    cursor.execute("SELECT username, email, name, created_at FROM admin LIMIT 1")
    admin_row = cursor.fetchone()

    cursor.execute("SELECT COUNT(*) FROM students")
    total_students = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM attendance")
    total_attendance_logs = cursor.fetchone()[0]

    conn.close()

    db_size = 0
    if os.path.exists(DATABASE_PATH):
        db_size = os.path.getsize(DATABASE_PATH) // 1024

    settings_dict = dict(settings_row) if settings_row else {
        "late_time": "09:15",
        "min_confidence": 0.65,
        "image_retention_enabled": 1,
        "system_name": "FaceAttend Smart Attendance System"
    }
    settings_dict["image_retention_enabled"] = bool(settings_dict.get("image_retention_enabled", 1))

    return jsonify({
        "success": True,
        "settings": settings_dict,
        "admin": dict(admin_row) if admin_row else {},
        "system_telemetry": {
            "db_size_kb": db_size,
            "total_students": total_students,
            "total_attendance_logs": total_attendance_logs,
            "biometric_model": "OpenCV Multi-Angle 2D-DCT & HOG 227D",
            "db_engine": "SQLite 3",
            "status": "Operational"
        }
    })

@settings_bp.route("", methods=["PUT"])
@require_auth(roles=["admin"])
def update_settings():
    data = request.get_json() or {}
    late_time = data.get("late_time")
    min_confidence = data.get("min_confidence")
    system_name = data.get("system_name")
    image_retention_enabled = data.get("image_retention_enabled")

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM settings WHERE id = 1")
    current = cursor.fetchone()

    new_late_time = late_time if late_time is not None else current["late_time"]
    new_confidence = float(min_confidence) if min_confidence is not None else current["min_confidence"]
    new_name = system_name if system_name is not None else current["system_name"]
    new_retention = (
        (1 if bool(image_retention_enabled) else 0)
        if image_retention_enabled is not None
        else current["image_retention_enabled"]
    )

    cursor.execute("""
    UPDATE settings 
    SET late_time = ?, min_confidence = ?, system_name = ?, image_retention_enabled = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
    """, (new_late_time, new_confidence, new_name, new_retention))

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "System settings updated successfully.",
        "settings": {
            "late_time": new_late_time,
            "min_confidence": new_confidence,
            "system_name": new_name,
            "image_retention_enabled": bool(new_retention),
        }
    })

@settings_bp.route("/change-password", methods=["POST"])
def change_password():
    data = request.get_json() or {}
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if not current_password or not new_password:
        return jsonify({"success": False, "error": "Both current and new password are required."}), 400

    if len(new_password) < 6:
        return jsonify({"success": False, "error": "New password must be at least 6 characters."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT id, password_hash FROM admin LIMIT 1")
    admin = cursor.fetchone()

    if not admin:
        conn.close()
        return jsonify({"success": False, "error": "Admin account not found."}), 404

    if not check_password_hash(admin["password_hash"], current_password):
        conn.close()
        return jsonify({"success": False, "error": "Current password is incorrect."}), 401

    new_hash = generate_password_hash(new_password)
    cursor.execute("UPDATE admin SET password_hash = ? WHERE id = ?", (new_hash, admin["id"]))
    conn.commit()
    conn.close()

    return jsonify({"success": True, "message": "Admin password updated successfully."})
