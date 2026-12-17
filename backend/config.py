import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "attendance.db")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads", "students")
PROTECTED_FACE_STORAGE = os.path.join(BASE_DIR, "protected_storage", "faces")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(PROTECTED_FACE_STORAGE, exist_ok=True)

SECRET_KEY = os.environ.get("SECRET_KEY", "faceattend-super-secret-key-2026")
SESSION_TTL_HOURS = int(os.environ.get("SESSION_TTL_HOURS", 24))
DEFAULT_ADMIN_USER = "admin"
DEFAULT_ADMIN_EMAIL = "admin@faceattend.com"
DEFAULT_ADMIN_PASS = "admin123"
