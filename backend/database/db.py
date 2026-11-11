import sqlite3
import os
import sys

# Ensure backend root is on sys.path
backend_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_root not in sys.path:
    sys.path.insert(0, backend_root)

from werkzeug.security import generate_password_hash
from config import DATABASE_PATH, DEFAULT_ADMIN_USER, DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASS

def get_db_connection():
    """Returns a SQLite connection with Row factory enabled."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def init_db():
    """Initializes SQLite schema and creates default tables and admin user."""
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Admin Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admin (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT DEFAULT 'System Administrator',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 2. Students Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        department TEXT NOT NULL,
        year TEXT NOT NULL,
        phone TEXT,
        photo_path TEXT,
        face_encoding TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 3. Attendance Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT NOT NULL,
        attendance_date TEXT NOT NULL,
        check_in TEXT NOT NULL,
        check_out TEXT,
        status TEXT NOT NULL,
        recognition_method TEXT DEFAULT 'Face Recognition',
        confidence REAL DEFAULT 0.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE,
        UNIQUE(student_id, attendance_date)
    );
    """)

    # 4. Settings Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        late_time TEXT DEFAULT '09:15',
        min_confidence REAL DEFAULT 0.65,
        auto_checkout_time TEXT DEFAULT '17:00',
        camera_device_index INTEGER DEFAULT 0,
        system_name TEXT DEFAULT 'FaceAttend Smart Attendance System',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # Seed Default Admin if none exists
    cursor.execute("SELECT id FROM admin WHERE username = ?", (DEFAULT_ADMIN_USER,))
    if not cursor.fetchone():
        hashed = generate_password_hash(DEFAULT_ADMIN_PASS)
        cursor.execute(
            "INSERT INTO admin (username, email, password_hash, name) VALUES (?, ?, ?, ?)",
            (DEFAULT_ADMIN_USER, DEFAULT_ADMIN_EMAIL, hashed, "Administrator")
        )

    # Seed Default Settings if none exists
    cursor.execute("SELECT id FROM settings WHERE id = 1")
    if not cursor.fetchone():
        cursor.execute(
            "INSERT INTO settings (id, late_time, min_confidence, auto_checkout_time, system_name) VALUES (1, '09:15', 0.65, '17:00', 'FaceAttend Smart Attendance System')"
        )

    conn.commit()
    conn.close()
    print("[DB] SQLite database initialized successfully at:", DATABASE_PATH)

if __name__ == "__main__":
    init_db()
