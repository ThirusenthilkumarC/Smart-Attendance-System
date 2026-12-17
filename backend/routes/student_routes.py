from flask import Blueprint, request, jsonify
import os
import cv2
from database.db import get_db_connection
from services.face_service import face_service
from config import UPLOAD_FOLDER, PROTECTED_FACE_STORAGE
from utils.auth_middleware import require_auth
from utils.crypto import encrypt_embedding
from utils.helpers import row_to_dict

student_bp = Blueprint("students", __name__)

@student_bp.route("", methods=["GET"])
def get_students():
    search = request.args.get("search", "").strip()
    department = request.args.get("department", "").strip()
    year = request.args.get("year", "").strip()
    page = int(request.args.get("page", 1))
    limit = int(request.args.get("limit", 50))
    offset = (page - 1) * limit

    conn = get_db_connection()
    cursor = conn.cursor()

    query = "SELECT * FROM students WHERE 1=1"
    params = []

    if search:
        query += " AND (name LIKE ? OR student_id LIKE ? OR email LIKE ?)"
        wildcard = f"%{search}%"
        params.extend([wildcard, wildcard, wildcard])

    if department and department != "ALL":
        query += " AND department = ?"
        params.append(department)

    if year and year != "ALL":
        query += " AND year = ?"
        params.append(year)

    # Get total count
    count_query = query.replace("SELECT *", "SELECT COUNT(*)", 1)
    cursor.execute(count_query, params)
    total_count = cursor.fetchone()[0]

    # Order and paginate
    query += " ORDER BY id DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    cursor.execute(query, params)
    rows = cursor.fetchall()

    students = []
    for r in rows:
        st = row_to_dict(r)
        is_reg = bool(r["face_encoding"])
        st["face_registered"] = is_reg
        st["face_scan_status"] = r["face_scan_status"] or ("Registered & Verified" if is_reg else "Not Registered")
        students.append(st)

    # Distinct departments & years for filters
    cursor.execute("SELECT DISTINCT department FROM students WHERE department != '' ORDER BY department ASC")
    departments = [d[0] for d in cursor.fetchall()]

    cursor.execute("SELECT DISTINCT year FROM students WHERE year != '' ORDER BY year ASC")
    years = [y[0] for y in cursor.fetchall()]

    conn.close()

    return jsonify({
        "success": True,
        "students": students,
        "total": total_count,
        "page": page,
        "limit": limit,
        "departments": departments,
        "years": years
    })

@student_bp.route("", methods=["POST"])
@require_auth(roles=["admin"])
def add_student():
    data = request.get_json() or {}
    student_id = data.get("student_id", "").strip().upper()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    department = data.get("department", "").strip()
    year = data.get("year", "").strip()
    phone = data.get("phone", "").strip()
    image_base64 = data.get("image_base64")
    consent_given = bool(data.get("consent_given"))

    if not student_id or not name:
        return jsonify({"success": False, "error": "Student ID and Name are required."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    # Check for existing student_id
    cursor.execute("SELECT id FROM students WHERE student_id = ?", (student_id,))
    if cursor.fetchone():
        conn.close()
        return jsonify({"success": False, "error": f"Student with ID '{student_id}' already exists."}), 409

    photo_path = None
    face_encoding_encrypted = None
    face_scan_status = "Not Registered"

    # Process face image only if explicit consent is given
    if image_base64:
        if not consent_given:
            conn.close()
            return jsonify({"success": False, "error": "Explicit biometric consent is required."}), 400

        img = face_service.decode_base64_image(image_base64)
        if img is None:
            conn.close()
            return jsonify({"success": False, "error": "Invalid image format. Could not decode photo."}), 400

        faces = face_service.detect_faces(img)
        if not faces:
            conn.close()
            return jsonify({
                "success": False,
                "error": "No face detected in the photo. Please look directly at the camera with clear lighting."
            }), 400

        largest_face = max(faces, key=lambda f: f[2] * f[3])
        face_crop = face_service.extract_face_crop(img, largest_face)

        if face_crop is None:
            conn.close()
            return jsonify({"success": False, "error": "Failed to crop face region."}), 400

        template = face_service.compute_multi_sample_embedding([face_crop])
        if not template:
            conn.close()
            return jsonify({"success": False, "error": "Failed to extract facial feature embedding."}), 400

        face_encoding_encrypted = encrypt_embedding(template)
        face_scan_status = "Registered & Verified"

        cursor.execute("SELECT image_retention_enabled FROM settings WHERE id = 1")
        s_row = cursor.fetchone()
        retention_enabled = bool(s_row["image_retention_enabled"]) if s_row else True
        if retention_enabled:
            filename = f"{student_id}.jpg"
            abs_path = os.path.join(PROTECTED_FACE_STORAGE, filename)
            cv2.imwrite(abs_path, face_crop)
            photo_path = f"/api/face/photo/{student_id}"

    cursor.execute("""
    INSERT INTO students (
        student_id, name, email, department, year, phone,
        photo_path, face_encoding, face_registered_at, face_scan_status,
        biometric_consent, biometric_consent_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? IS NOT NULL THEN CURRENT_TIMESTAMP ELSE NULL END, ?, ?, CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END)
    """, (
        student_id,
        name,
        email or f"{student_id.lower()}@student.local",
        department or "General",
        year or "Year 1",
        phone,
        photo_path,
        face_encoding_encrypted,
        face_encoding_encrypted,
        face_scan_status,
        1 if (face_encoding_encrypted and consent_given) else 0,
        1 if (face_encoding_encrypted and consent_given) else 0,
    ))

    conn.commit()
    new_id = cursor.lastrowid
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Student '{name}' registered successfully.",
        "student": {
            "id": new_id,
            "student_id": student_id,
            "name": name,
            "email": email or f"{student_id.lower()}@student.local",
            "department": department or "General",
            "year": year or "Year 1",
            "phone": phone,
            "photo_path": photo_path,
            "face_registered": bool(face_encoding_encrypted),
            "face_scan_status": face_scan_status
        }
    }), 201

@student_bp.route("/<student_id>", methods=["GET"])
def get_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM students WHERE student_id = ?", (student_id,))
    student = cursor.fetchone()

    if not student:
        conn.close()
        return jsonify({"success": False, "error": "Student not found."}), 404

    # Fetch recent attendance history for this student
    cursor.execute("""
    SELECT attendance_date, check_in, check_out, status, confidence, recognition_method 
    FROM attendance 
    WHERE student_id = ? 
    ORDER BY attendance_date DESC 
    LIMIT 20
    """, (student_id,))
    attendance_history = [dict(r) for r in cursor.fetchall()]

    conn.close()
    st_dict = row_to_dict(student)
    st_dict["face_registered"] = bool(student["face_encoding"])
    st_dict["attendance_history"] = attendance_history

    return jsonify({"success": True, "student": st_dict})

@student_bp.route("/<student_id>", methods=["PUT"])
@require_auth(roles=["admin"])
def update_student(student_id):
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    department = data.get("department", "").strip()
    year = data.get("year", "").strip()
    phone = data.get("phone", "").strip()

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM students WHERE student_id = ?", (student_id,))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return jsonify({"success": False, "error": "Student not found."}), 404

    cursor.execute("""
    UPDATE students
    SET name = ?, email = ?, department = ?, year = ?, phone = ?
    WHERE student_id = ?
    """, (name or existing["name"], email or existing["email"], department or existing["department"],
          year or existing["year"], phone or existing["phone"], student_id))

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Student details updated successfully.",
        "student": {
            "student_id": student_id,
            "name": name or existing["name"],
            "email": email or existing["email"],
            "department": department or existing["department"],
            "year": year or existing["year"],
            "phone": phone or existing["phone"],
            "face_registered": bool(existing["face_encoding"])
        }
    })

@student_bp.route("/<student_id>", methods=["DELETE"])
@require_auth(roles=["admin"])
def delete_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM students WHERE student_id = ?", (student_id,))
    student = cursor.fetchone()
    if not student:
        conn.close()
        return jsonify({"success": False, "error": "Student not found."}), 404

    for folder in (PROTECTED_FACE_STORAGE, UPLOAD_FOLDER):
        for ext in (".jpg", ".jpeg", ".png"):
            fpath = os.path.join(folder, f"{student_id}{ext}")
            if os.path.exists(fpath):
                try:
                    os.remove(fpath)
                except OSError:
                    pass

    # Delete records (foreign key cascade handles attendance & face_templates)
    cursor.execute("DELETE FROM face_templates WHERE student_id = ?", (student_id,))
    cursor.execute("DELETE FROM attendance WHERE student_id = ?", (student_id,))
    cursor.execute("DELETE FROM students WHERE student_id = ?", (student_id,))

    conn.commit()
    conn.close()

    return jsonify({"success": True, "message": f"Student '{student['name']}' ({student_id}) and biometric data deleted."})
