import sqlite3
import os
import json
from werkzeug.security import generate_password_hash
from datetime import datetime, date, timedelta

DB_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(DB_DIR)
DB_PATH = os.path.join(BACKEND_DIR, 'attendance.db')
UPLOADS_DIR = os.path.join(BACKEND_DIR, 'uploads', 'students')

os.makedirs(UPLOADS_DIR, exist_ok=True)

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Admin table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS admin (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Students table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            department TEXT NOT NULL,
            year TEXT NOT NULL,
            phone TEXT NOT NULL,
            photo_path TEXT,
            face_encoding TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Attendance table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            attendance_date TEXT NOT NULL,
            check_in TEXT NOT NULL,
            check_out TEXT,
            status TEXT NOT NULL,
            recognition_method TEXT DEFAULT 'face_recognition',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(student_id, attendance_date)
        )
    ''')

    # Settings table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            late_threshold TEXT DEFAULT '09:00',
            match_threshold REAL DEFAULT 70.0,
            camera_device_id TEXT DEFAULT 'default',
            anti_spoofing INTEGER DEFAULT 1,
            institution_name TEXT DEFAULT 'Smart Attendance Campus',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Seed Default Admin if not exists
    cursor.execute('SELECT id FROM admin WHERE username = ?', ('admin',))
    if not cursor.fetchone():
        hashed_pw = generate_password_hash('adminpassword')
        cursor.execute(
            'INSERT INTO admin (username, email, password_hash) VALUES (?, ?, ?)',
            ('admin', 'admin@faceattend.com', hashed_pw)
        )

    # Seed Default Settings if not exists
    cursor.execute('SELECT id FROM settings WHERE id = 1')
    if not cursor.fetchone():
        cursor.execute(
            'INSERT INTO settings (id, late_threshold, match_threshold, institution_name) VALUES (1, ?, ?, ?)',
            ('09:00', 70.0, 'FaceAttend Enterprise University')
        )

    # Seed initial students and attendance if table is empty
    cursor.execute('SELECT COUNT(*) as count FROM students')
    if cursor.fetchone()['count'] == 0:
        initial_students = [
            ('STU-10492', 'Aarav Sharma', 'aarav.sharma@campus.edu', 'Computer Science', '3rd Year', '+1 555-0101', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'),
            ('STU-10493', 'Priya Patel', 'priya.patel@campus.edu', 'Electrical Eng.', '4th Year', '+1 555-0102', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80'),
            ('STU-10494', 'Devin Vance', 'devin.vance@campus.edu', 'Mechanical Eng.', '2nd Year', '+1 555-0103', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80'),
            ('STU-10495', 'Ananya Deshmukh', 'ananya.d@campus.edu', 'Information Tech.', '3rd Year', '+1 555-0104', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&auto=format&fit=crop&q=80'),
            ('STU-10496', 'Rohan Mehta', 'rohan.mehta@campus.edu', 'Civil Engineering', '1st Year', '+1 555-0105', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80'),
            ('STU-10497', 'Sneha Kulkarni', 'sneha.k@campus.edu', 'Biotechnology', '4th Year', '+1 555-0106', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80'),
            ('STU-10498', 'Kabir Verma', 'kabir.v@campus.edu', 'Computer Science', '2nd Year', '+1 555-0107', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&auto=format&fit=crop&q=80'),
            ('STU-10499', 'Meera Iyer', 'meera.iyer@campus.edu', 'Electronics & Comm.', '3rd Year', '+1 555-0108', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80'),
        ]

        for stu in initial_students:
            cursor.execute('''
                INSERT INTO students (student_id, name, email, department, year, phone, photo_path, face_encoding)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (stu[0], stu[1], stu[2], stu[3], stu[4], stu[5], stu[6], None))

        # Seed attendance records for past days
        today = date.today()
        # Seed records for the past 6 days
        for i in range(6, -1, -1):
            day_date = today - timedelta(days=i)
            day_str = day_date.strftime('%Y-%m-%d')
            
            # Aarav Sharma - Present
            cursor.execute('''
                INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                VALUES (?, ?, ?, ?, ?)
            ''', ('STU-10492', day_str, '08:42:15', 'Present', 'face_recognition'))

            # Priya Patel - Present
            cursor.execute('''
                INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                VALUES (?, ?, ?, ?, ?)
            ''', ('STU-10493', day_str, '08:48:30', 'Present', 'face_recognition'))

            # Devin Vance - Late
            cursor.execute('''
                INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                VALUES (?, ?, ?, ?, ?)
            ''', ('STU-10494', day_str, '09:18:22', 'Late', 'face_recognition'))

            # Ananya Deshmukh - Present
            cursor.execute('''
                INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                VALUES (?, ?, ?, ?, ?)
            ''', ('STU-10495', day_str, '08:35:10', 'Present', 'face_recognition'))

            # Sneha Kulkarni - Present (except 2 days ago)
            if i != 2:
                cursor.execute('''
                    INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                    VALUES (?, ?, ?, ?, ?)
                ''', ('STU-10497', day_str, '08:52:45', 'Present', 'face_recognition'))

            # Kabir Verma - Late (on some days)
            status_k = 'Late' if i % 2 == 0 else 'Present'
            time_k = '09:12:00' if status_k == 'Late' else '08:40:00'
            cursor.execute('''
                INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                VALUES (?, ?, ?, ?, ?)
            ''', ('STU-10498', day_str, time_k, status_k, 'face_recognition'))

            # Meera Iyer - Present
            cursor.execute('''
                INSERT OR IGNORE INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
                VALUES (?, ?, ?, ?, ?)
            ''', ('STU-10499', day_str, '08:31:00', 'Present', 'face_recognition'))

    conn.commit()
    conn.close()
