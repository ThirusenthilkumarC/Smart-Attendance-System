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
        face_registered_at TIMESTAMP,
        face_scan_status TEXT DEFAULT 'Not Registered',
        biometric_consent INTEGER DEFAULT 0,
        biometric_consent_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # Safely migrate existing students table columns if needed
    cursor.execute("PRAGMA table_info(students)")
    existing_student_cols = {row[1] for row in cursor.fetchall()}
    student_migrations = [
        ("face_registered_at", "TIMESTAMP"),
        ("face_scan_status", "TEXT DEFAULT 'Not Registered'"),
        ("biometric_consent", "INTEGER DEFAULT 0"),
        ("biometric_consent_at", "TIMESTAMP"),
    ]
    for col_name, col_type in student_migrations:
        if col_name not in existing_student_cols:
            cursor.execute(f"ALTER TABLE students ADD COLUMN {col_name} {col_type}")

    # 2b. Face Templates Table (Encrypted Biometric Storage)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS face_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT UNIQUE NOT NULL,
        embedding_encrypted TEXT NOT NULL,
        sample_count INTEGER DEFAULT 1,
        scan_status TEXT DEFAULT 'Registered & Verified',
        consent_given INTEGER NOT NULL DEFAULT 0,
        consent_timestamp TIMESTAMP,
        image_retained INTEGER DEFAULT 0,
        protected_image_filename TEXT,
        registered_by TEXT,
        registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE
    );
    """)

    # 2c. Auth Sessions Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS auth_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT UNIQUE NOT NULL,
        user_id INTEGER NOT NULL,
        username TEXT NOT NULL,
        email TEXT NOT NULL,
        name TEXT,
        role TEXT NOT NULL DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TEXT NOT NULL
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
        image_retention_enabled INTEGER DEFAULT 1,
        system_name TEXT DEFAULT 'FaceAttend Smart Attendance System',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # Safely migrate existing settings table columns if needed
    cursor.execute("PRAGMA table_info(settings)")
    existing_settings_cols = {row[1] for row in cursor.fetchall()}
    if "image_retention_enabled" not in existing_settings_cols:
        cursor.execute("ALTER TABLE settings ADD COLUMN image_retention_enabled INTEGER DEFAULT 1")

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
