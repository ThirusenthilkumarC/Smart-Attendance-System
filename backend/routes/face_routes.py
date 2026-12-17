from flask import Blueprint, request, jsonify, g, send_from_directory
import os
import re
import cv2
from config import PROTECTED_FACE_STORAGE, UPLOAD_FOLDER
from database.db import get_db_connection
from services.face_service import face_service
from utils.auth_middleware import require_auth, extract_bearer_token, get_authenticated_session
from utils.crypto import encrypt_embedding, create_photo_token, verify_photo_token
from utils.helpers import get_current_date_str, get_current_time_str, is_time_late

face_bp = Blueprint("face", __name__)


def _sanitize_student_id(raw_id: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]", "", (raw_id or "").strip().upper())
    return cleaned


def _remove_student_face_files(student_id: str):
    """Deletes any stored face image files for a given student_id."""
    safe_id = _sanitize_student_id(student_id)
    if not safe_id:
        return
    for folder in (PROTECTED_FACE_STORAGE, UPLOAD_FOLDER):
        for ext in (".jpg", ".jpeg", ".png"):
            path = os.path.join(folder, f"{safe_id}{ext}")
            if os.path.exists(path):
                try:
                    os.remove(path)
                except OSError:
                    pass


@face_bp.route("/detect", methods=["POST"])
def detect_face():
    """Detects faces in a streamed webcam frame and returns bounding box & quality metrics."""
    data = request.get_json() or {}
    image_base64 = data.get("image_base64")
    if not image_base64:
        return jsonify({"success": False, "error": "Image data is required."}), 400

    img = face_service.decode_base64_image(image_base64)
    if img is None:
        return jsonify({"success": False, "error": "Could not decode image."}), 400

    analysis = face_service.analyze_frame(img)
    return jsonify({
        "success": True,
        **analysis
    })


@face_bp.route("/register", methods=["POST"])
@require_auth(roles=["admin"])
def register_face():
    """
    Protected Face Registration Endpoint:
    1. Requires explicit biometric consent and authenticated administrator.
    2. Validates real face detection in submitted webcam samples (multi-angle).
    3. Generates 227D multi-sample biometric embedding using Python/OpenCV.
    4. Encrypts and stores embedding in SQLite linked to student_id.
    5. Saves captured face image in protected storage ONLY if image retention is enabled.
    6. Never exposes face embeddings in response.
    """
    data = request.get_json() or {}
    student_id = _sanitize_student_id(data.get("student_id", ""))
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    department = (data.get("department") or "").strip()
    year = (data.get("year") or "").strip()
    phone = (data.get("phone") or "").strip()
    consent_given = bool(data.get("consent_given"))

    samples = data.get("samples")
    if not samples and data.get("image_base64"):
        samples = [data.get("image_base64")]

    if not consent_given:
        return jsonify({
            "success": False,
            "error": "Explicit biometric consent is required before collecting or saving face data."
        }), 400

    if not student_id or not name:
        return jsonify({
            "success": False,
            "error": "Student ID and Name are required to save face registration."
        }), 400

    if not samples or not isinstance(samples, list):
        return jsonify({
            "success": False,
            "error": "At least one scanned face sample is required."
        }), 400

    # Decode and verify every sample contains a real detected face
    face_crops = []
    for sample_b64 in samples[:8]:
        img = face_service.decode_base64_image(sample_b64)
        if img is None:
            continue
        faces = face_service.detect_faces(img)
        if not faces:
            continue
        largest_face = max(faces, key=lambda f: f[2] * f[3])
        crop = face_service.extract_face_crop(img, largest_face)
        if crop is not None:
            face_crops.append(crop)

    if not face_crops:
        return jsonify({
            "success": False,
            "error": "No valid face detected in the scanned samples. Please retake the scan with your face clearly visible."
        }), 400

    # Compute multi-angle biometric template on Python backend
    template = face_service.compute_multi_sample_embedding(face_crops)
    if not template:
        return jsonify({
            "success": False,
            "error": "Failed to extract facial embedding from scanned samples."
        }), 400

    encrypted_template = encrypt_embedding(template)

    conn = get_db_connection()
    cursor = conn.cursor()

    # Check image retention policy from settings
    cursor.execute("SELECT image_retention_enabled FROM settings WHERE id = 1")
    settings_row = cursor.fetchone()
    image_retention_enabled = bool(settings_row["image_retention_enabled"]) if settings_row else True

    protected_filename = None
    photo_path = None
    if image_retention_enabled:
        protected_filename = f"{student_id}.jpg"
        abs_path = os.path.join(PROTECTED_FACE_STORAGE, protected_filename)
        cv2.imwrite(abs_path, face_crops[0])
        photo_path = f"/api/face/photo/{student_id}"
    else:
        _remove_student_face_files(student_id)

    # Check if student exists
    cursor.execute("SELECT * FROM students WHERE student_id = ?", (student_id,))
    existing_student = cursor.fetchone()

    if existing_student:
        cursor.execute("""
        UPDATE students
        SET name = ?,
            email = ?,
            department = ?,
            year = ?,
            phone = ?,
            photo_path = ?,
            face_encoding = ?,
            face_registered_at = CURRENT_TIMESTAMP,
            face_scan_status = 'Registered & Verified',
            biometric_consent = 1,
            biometric_consent_at = CURRENT_TIMESTAMP
        WHERE student_id = ?
        """, (
            name or existing_student["name"],
            email or existing_student["email"],
            department or existing_student["department"],
            year or existing_student["year"],
            phone or existing_student["phone"],
            photo_path,
            encrypted_template,
            student_id,
        ))
    else:
        cursor.execute("""
        INSERT INTO students (
            student_id, name, email, department, year, phone,
            photo_path, face_encoding, face_registered_at, face_scan_status,
            biometric_consent, biometric_consent_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 'Registered & Verified', 1, CURRENT_TIMESTAMP)
        """, (
            student_id,
            name,
            email or f"{student_id.lower()}@student.local",
            department or "General",
            year or "Year 1",
            phone or "",
            photo_path,
            encrypted_template,
        ))

    admin_user = g.current_user.get("username", "admin")
    cursor.execute("""
    INSERT INTO face_templates (
        student_id, embedding_encrypted, sample_count, scan_status,
        consent_given, consent_timestamp, image_retained, protected_image_filename,
        registered_by, registered_at, updated_at
    )
    VALUES (?, ?, ?, 'Registered & Verified', 1, CURRENT_TIMESTAMP, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(student_id) DO UPDATE SET
        embedding_encrypted = excluded.embedding_encrypted,
        sample_count = excluded.sample_count,
        scan_status = 'Registered & Verified',
        consent_given = 1,
        consent_timestamp = CURRENT_TIMESTAMP,
        image_retained = excluded.image_retained,
        protected_image_filename = excluded.protected_image_filename,
        registered_by = excluded.registered_by,
        registered_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    """, (
        student_id,
        encrypted_template,
        len(face_crops),
        1 if image_retention_enabled else 0,
        protected_filename,
        admin_user,
    ))

    conn.commit()

    cursor.execute("""
    SELECT student_id, name, department, year, face_registered_at, face_scan_status, biometric_consent
    FROM students WHERE student_id = ?
    """, (student_id,))
    saved_student = dict(cursor.fetchone())
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Face registered successfully for {saved_student['name']} ({student_id}).",
        "registration": {
            "student_id": saved_student["student_id"],
            "name": saved_student["name"],
            "department": saved_student["department"],
            "face_registered": True,
            "registration_date": saved_student["face_registered_at"],
            "face_scan_status": saved_student["face_scan_status"],
            "sample_count": len(face_crops),
            "image_retained": image_retention_enabled,
            "consent_given": bool(saved_student["biometric_consent"]),
        }
    }), 201


@face_bp.route("/recognize", methods=["POST"])
def recognize_face():
    """
    Core Biometric Recognition Workflow:
    1. Detects face in incoming webcam frame.
    2. Extracts biometric feature embedding on Python backend.
    3. Compares against encrypted templates stored in SQLite.
    4. Returns 'Face Recognized Successfully' with Name & ID or 'Unknown Face'.
    5. Optionally records attendance with same-day duplicate prevention.
    """
    data = request.get_json() or {}
    image_base64 = data.get("image_base64")
    mark_attendance = data.get("mark_attendance", True)

    if not image_base64:
        return jsonify({"success": False, "error": "Camera frame image data is required."}), 400

    img = face_service.decode_base64_image(image_base64)
    if img is None:
        return jsonify({"success": False, "error": "Invalid frame image encoding."}), 400

    faces = face_service.detect_faces(img)
    if not faces:
        return jsonify({
            "success": True,
            "detected": False,
            "recognized": False,
            "message": "No face detected in camera viewport."
        })

    largest_face = max(faces, key=lambda f: f[2] * f[3])
    face_crop = face_service.extract_face_crop(img, largest_face)

    if face_crop is None:
        return jsonify({
            "success": True,
            "detected": False,
            "recognized": False,
            "message": "Failed to crop face region."
        })

    query_emb = face_service.compute_face_embedding(face_crop)
    if not query_emb:
        return jsonify({
            "success": True,
            "detected": False,
            "recognized": False,
            "message": "Failed to extract facial landmarks."
        })

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT late_time, min_confidence FROM settings WHERE id = 1")
    settings = cursor.fetchone()
    min_confidence = settings["min_confidence"] if settings else 0.65
    late_time = settings["late_time"] if settings else "09:15"

    cursor.execute("""
    SELECT s.student_id, s.name, s.department, s.year, s.email, s.face_encoding,
           ft.embedding_encrypted
    FROM students s
    LEFT JOIN face_templates ft ON s.student_id = ft.student_id
    WHERE (ft.embedding_encrypted IS NOT NULL AND ft.embedding_encrypted != '')
       OR (s.face_encoding IS NOT NULL AND s.face_encoding != '')
    """)
    registered_students = [dict(r) for r in cursor.fetchall()]

    if not registered_students:
        conn.close()
        return jsonify({
            "success": True,
            "detected": True,
            "recognized": False,
            "confidence": 0.0,
            "bbox": largest_face,
            "message": "Unknown Face"
        })

    matched_student, similarity = face_service.find_match(
        query_emb,
        registered_students,
        threshold=min_confidence
    )

    confidence_pct = round(similarity * 100, 1)

    if not matched_student:
        conn.close()
        return jsonify({
            "success": True,
            "detected": True,
            "recognized": False,
            "confidence": confidence_pct,
            "bbox": largest_face,
            "message": "Unknown Face"
        })

    student_id = matched_student["student_id"]
    student_name = matched_student["name"]

    # Never expose face_encoding / embedding_encrypted in clean_student
    clean_student = {
        "student_id": student_id,
        "name": student_name,
        "department": matched_student["department"],
        "year": matched_student["year"],
        "email": matched_student["email"],
    }

    if not mark_attendance:
        conn.close()
        return jsonify({
            "success": True,
            "detected": True,
            "recognized": True,
            "student": clean_student,
            "confidence": confidence_pct,
            "bbox": largest_face,
            "message": "Face Recognized Successfully"
        })

    today_date = get_current_date_str()
    current_time = get_current_time_str()

    cursor.execute(
        "SELECT * FROM attendance WHERE student_id = ? AND attendance_date = ?",
        (student_id, today_date)
    )
    existing_attendance = cursor.fetchone()

    if existing_attendance:
        conn.close()
        return jsonify({
            "success": True,
            "detected": True,
            "recognized": True,
            "already_marked": True,
            "student": clean_student,
            "confidence": confidence_pct,
            "check_in_time": existing_attendance["check_in"],
            "check_out_time": existing_attendance["check_out"],
            "status": existing_attendance["status"],
            "bbox": largest_face,
            "message": "Face Recognized Successfully",
            "attendance_detail": f"Attendance already recorded today at {existing_attendance['check_in']} ({existing_attendance['status']})."
        })

    is_late = is_time_late(current_time, late_time)
    attendance_status = "Late" if is_late else "Present"

    cursor.execute("""
    INSERT INTO attendance (student_id, attendance_date, check_in, status, recognition_method, confidence)
    VALUES (?, ?, ?, ?, 'Face Recognition', ?)
    """, (student_id, today_date, current_time, attendance_status, confidence_pct))

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "detected": True,
        "recognized": True,
        "newly_marked": True,
        "student": clean_student,
        "confidence": confidence_pct,
        "check_in_time": current_time,
        "status": attendance_status,
        "bbox": largest_face,
        "message": "Face Recognized Successfully",
        "attendance_detail": f"Attendance marked as '{attendance_status}' at {current_time}."
    })


@face_bp.route("/status", methods=["GET"])
def get_all_face_status():
    """Returns face registration status for all students without exposing any embeddings."""
    search = (request.args.get("search") or "").strip()
    conn = get_db_connection()
    cursor = conn.cursor()

    query = """
    SELECT
        s.student_id,
        s.name,
        s.department,
        s.year,
        s.face_registered_at,
        s.face_scan_status,
        s.biometric_consent,
        s.biometric_consent_at,
        CASE WHEN (ft.id IS NOT NULL OR (s.face_encoding IS NOT NULL AND s.face_encoding != '')) THEN 1 ELSE 0 END AS is_registered,
        COALESCE(ft.sample_count, CASE WHEN s.face_encoding IS NOT NULL AND s.face_encoding != '' THEN 1 ELSE 0 END) AS sample_count,
        COALESCE(ft.image_retained, 0) AS image_retained,
        ft.registered_at AS template_registered_at,
        ft.scan_status AS template_scan_status
    FROM students s
    LEFT JOIN face_templates ft ON s.student_id = ft.student_id
    WHERE 1=1
    """
    params = []
    if search:
        query += " AND (s.name LIKE ? OR s.student_id LIKE ? OR s.department LIKE ?)"
        w = f"%{search}%"
        params.extend([w, w, w])

    query += " ORDER BY is_registered DESC, s.id DESC"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    statuses = []
    for r in rows:
        is_reg = bool(r["is_registered"])
        reg_date = r["template_registered_at"] or r["face_registered_at"]
        scan_status = r["template_scan_status"] or r["face_scan_status"] or ("Registered & Verified" if is_reg else "Not Registered")
        statuses.append({
            "student_id": r["student_id"],
            "name": r["name"],
            "department": r["department"],
            "year": r["year"],
            "face_registered": is_reg,
            "registration_date": reg_date if is_reg else None,
            "face_scan_status": scan_status if is_reg else "Not Registered",
            "sample_count": int(r["sample_count"] or 0),
            "image_retained": bool(r["image_retained"]) if is_reg else False,
            "consent_given": bool(r["biometric_consent"]),
        })

    return jsonify({
        "success": True,
        "statuses": statuses,
        "total": len(statuses),
        "registered_count": sum(1 for s in statuses if s["face_registered"]),
    })


@face_bp.route("/status/<student_id>", methods=["GET"])
def get_student_face_status(student_id):
    """Returns biometric registration status for a single student."""
    safe_id = _sanitize_student_id(student_id)
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
    SELECT
        s.student_id, s.name, s.department, s.year, s.email,
        s.face_registered_at, s.face_scan_status, s.biometric_consent, s.face_encoding,
        ft.sample_count, ft.image_retained, ft.registered_at AS template_registered_at, ft.scan_status AS template_scan_status
    FROM students s
    LEFT JOIN face_templates ft ON s.student_id = ft.student_id
    WHERE s.student_id = ?
    """, (safe_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        return jsonify({"success": False, "error": "Student not found."}), 404

    is_reg = bool(row["template_registered_at"] or row["face_encoding"])
    return jsonify({
        "success": True,
        "status": {
            "student_id": row["student_id"],
            "name": row["name"],
            "department": row["department"],
            "year": row["year"],
            "email": row["email"],
            "face_registered": is_reg,
            "registration_date": (row["template_registered_at"] or row["face_registered_at"]) if is_reg else None,
            "face_scan_status": (row["template_scan_status"] or row["face_scan_status"] or "Registered & Verified") if is_reg else "Not Registered",
            "sample_count": int(row["sample_count"] or (1 if is_reg else 0)),
            "image_retained": bool(row["image_retained"]) if is_reg else False,
            "consent_given": bool(row["biometric_consent"]),
        }
    })


@face_bp.route("/student/<student_id>", methods=["DELETE"])
@require_auth(roles=["admin"])
def delete_student_face_data(student_id):
    """Deletes stored biometric embedding and protected face image for one student."""
    safe_id = _sanitize_student_id(student_id)
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT student_id, name FROM students WHERE student_id = ?", (safe_id,))
    student = cursor.fetchone()
    if not student:
        conn.close()
        return jsonify({"success": False, "error": f"Student '{safe_id}' not found."}), 404

    cursor.execute("DELETE FROM face_templates WHERE student_id = ?", (safe_id,))
    cursor.execute("""
    UPDATE students
    SET face_encoding = NULL,
        photo_path = NULL,
        face_registered_at = NULL,
        face_scan_status = 'Not Registered',
        biometric_consent = 0,
        biometric_consent_at = NULL
    WHERE student_id = ?
    """, (safe_id,))

    conn.commit()
    conn.close()

    _remove_student_face_files(safe_id)

    return jsonify({
        "success": True,
        "message": f"Face data deleted for {student['name']} ({safe_id})."
    })


@face_bp.route("/all", methods=["DELETE"])
@require_auth(roles=["admin"])
def delete_all_face_data():
    """Deletes all stored biometric templates and all protected face images."""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("DELETE FROM face_templates")
    cursor.execute("""
    UPDATE students
    SET face_encoding = NULL,
        photo_path = NULL,
        face_registered_at = NULL,
        face_scan_status = 'Not Registered',
        biometric_consent = 0,
        biometric_consent_at = NULL
    """)
    conn.commit()
    conn.close()

    removed_files = 0
    for folder in (PROTECTED_FACE_STORAGE, UPLOAD_FOLDER):
        if os.path.exists(folder):
            for fname in os.listdir(folder):
                fpath = os.path.join(folder, fname)
                if os.path.isfile(fpath):
                    try:
                        os.remove(fpath)
                        removed_files += 1
                    except OSError:
                        pass

    return jsonify({
        "success": True,
        "message": f"All stored face embeddings and {removed_files} stored face image(s) have been permanently deleted."
    })


@face_bp.route("/photo-token/<student_id>", methods=["GET"])
@require_auth(roles=["admin"])
def get_photo_access_token(student_id):
    """Issues a short-lived signed token for authorized viewing of a student's protected face image."""
    safe_id = _sanitize_student_id(student_id)
    token = create_photo_token(safe_id, ttl_seconds=300)
    return jsonify({
        "success": True,
        "photo_url": f"/api/face/photo/{safe_id}?token={token}"
    })


@face_bp.route("/photo/<student_id>", methods=["GET"])
def get_protected_face_photo(student_id):
    """Serves a student's stored face image only to authorized requests."""
    safe_id = _sanitize_student_id(student_id)

    bearer = extract_bearer_token()
    query_token = request.args.get("token", "").strip()

    authorized = False
    if bearer and get_authenticated_session(bearer):
        authorized = True
    elif query_token and verify_photo_token(query_token, safe_id):
        authorized = True

    if not authorized:
        return jsonify({"success": False, "error": "Unauthorized access to protected biometric image."}), 401

    filename = f"{safe_id}.jpg"
    file_path = os.path.join(PROTECTED_FACE_STORAGE, filename)
    if not os.path.exists(file_path):
        return jsonify({"success": False, "error": "No retained face image found for this student."}), 404

    response = send_from_directory(PROTECTED_FACE_STORAGE, filename)
    response.headers["Cache-Control"] = "no-store"
    return response
