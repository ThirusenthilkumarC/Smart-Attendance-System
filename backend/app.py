import os
import sys

# Ensure backend folder is on python path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from database.db import init_db, get_db_connection
from config import UPLOAD_FOLDER

# Import Route Blueprints
from routes.auth_routes import auth_bp
from routes.student_routes import student_bp
from routes.face_routes import face_bp
from routes.attendance_routes import attendance_bp
from routes.dashboard_routes import dashboard_bp
from routes.report_routes import report_bp
from routes.settings_routes import settings_bp

def seed_initial_data_if_empty():
    """Seeds initial real database records if the database is newly initialized."""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM students")
    count = cursor.fetchone()[0]

    if count == 0:
        print("[DB] Seeding initial student records and attendance benchmarks...")
        sample_students = [
            ("STU-10491", "Aarav Sharma", "aarav.sharma@institution.edu", "Computer Science", "Year 3", "+1-555-0101"),
            ("STU-10492", "Priya Patel", "priya.patel@institution.edu", "Electrical Eng.", "Year 2", "+1-555-0102"),
            ("STU-10493", "Devin Vance", "devin.vance@institution.edu", "Mechanical Eng.", "Year 4", "+1-555-0103"),
            ("STU-10494", "Ananya Deshmukh", "ananya.d@institution.edu", "Information Tech.", "Year 3", "+1-555-0104"),
            ("STU-10495", "Rohan Mehta", "rohan.mehta@institution.edu", "Civil Engineering", "Year 1", "+1-555-0105"),
            ("STU-10496", "Sneha Kulkarni", "sneha.k@institution.edu", "Biotechnology", "Year 2", "+1-555-0106"),
            ("STU-10497", "Kabir Verma", "kabir.verma@institution.edu", "Computer Science", "Year 4", "+1-555-0107"),
            ("STU-10498", "Meera Iyer", "meera.iyer@institution.edu", "Electronics & Comm.", "Year 3", "+1-555-0108"),
            ("STU-10499", "Liam O'Connor", "liam.oc@institution.edu", "Computer Science", "Year 2", "+1-555-0109"),
            ("STU-10500", "Zoya Khan", "zoya.khan@institution.edu", "Information Tech.", "Year 1", "+1-555-0110")
        ]

        for s_id, name, email, dept, yr, ph in sample_students:
            cursor.execute("""
            INSERT INTO students (student_id, name, email, department, year, phone)
            VALUES (?, ?, ?, ?, ?, ?)
            """, (s_id, name, email, dept, yr, ph))

        # Seed attendance records for today & previous days
        import datetime
        today = datetime.date.today()

        # Seed previous 5 days attendance
        for i in range(5, 0, -1):
            past_date = (today - datetime.timedelta(days=i)).isoformat()
            cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                           ("STU-10491", past_date, "08:42:00", "Present", 99.4))
            cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                           ("STU-10492", past_date, "08:48:15", "Present", 99.1))
            cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                           ("STU-10493", past_date, "09:22:40", "Late", 98.7))
            cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                           ("STU-10494", past_date, "08:35:10", "Present", 99.8))
            cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                           ("STU-10496", past_date, "08:52:05", "Present", 99.6))

        # Seed today's check-ins
        today_str = today.isoformat()
        cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                       ("STU-10491", today_str, "08:42:10", "Present", 99.8))
        cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                       ("STU-10492", today_str, "08:47:30", "Present", 99.5))
        cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                       ("STU-10493", today_str, "09:21:15", "Late", 98.9))
        cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                       ("STU-10494", today_str, "08:35:00", "Present", 99.7))
        cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                       ("STU-10496", today_str, "08:51:20", "Present", 99.6))
        cursor.execute("INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, confidence) VALUES (?, ?, ?, ?, ?)",
                       ("STU-10498", today_str, "08:31:40", "Present", 99.4))

        conn.commit()
        print("[DB] Initial benchmark data seeded successfully.")

    conn.close()

def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize DB & Seed Data
    init_db()
    seed_initial_data_if_empty()

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(student_bp, url_prefix="/api/students")
    app.register_blueprint(face_bp, url_prefix="/api/face")
    app.register_blueprint(attendance_bp, url_prefix="/api/attendance")
    app.register_blueprint(dashboard_bp, url_prefix="/api/dashboard")
    app.register_blueprint(report_bp, url_prefix="/api/reports")
    app.register_blueprint(settings_bp, url_prefix="/api/settings")

    # Protected photo uploads serving (requires valid admin session)
    @app.route("/api/uploads/students/<filename>")
    def serve_student_photo(filename):
        from utils.auth_middleware import extract_bearer_token, get_authenticated_session
        token = extract_bearer_token()
        if not token or not get_authenticated_session(token):
            return jsonify({"success": False, "error": "Unauthorized"}), 401
        return send_from_directory(UPLOAD_FOLDER, filename)

    # Health check
    @app.route("/api/health")
    def health():
        return jsonify({
            "status": "healthy",
            "service": "Face Recognition Attendance API",
            "version": "1.0.0"
        })

    # Global Error Handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"success": False, "error": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"success": False, "error": "Internal server error"}), 500

    return app

app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"🚀 FaceAttend Backend API running at http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
