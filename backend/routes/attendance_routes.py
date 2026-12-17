from flask import Blueprint, request, jsonify
from database.db import get_db_connection
from utils.helpers import get_current_date_str, get_current_time_str, is_time_late

attendance_bp = Blueprint("attendance", __name__)

@attendance_bp.route("", methods=["GET"])
def get_attendance():
    date = request.args.get("date", "").strip()
    status = request.args.get("status", "").strip()
    department = request.args.get("department", "").strip()
    search = request.args.get("search", "").strip()
    page = int(request.args.get("page", 1))
    limit = int(request.args.get("limit", 25))
    offset = (page - 1) * limit

    conn = get_db_connection()
    cursor = conn.cursor()

    query = """
    SELECT 
        a.id,
        a.student_id,
        s.name AS student_name,
        s.department,
        s.photo_path,
        a.attendance_date,
        a.check_in,
        a.check_out,
        a.status,
        a.recognition_method,
        a.confidence,
        a.created_at
    FROM attendance a
    JOIN students s ON a.student_id = s.student_id
    WHERE 1=1
    """
    params = []

    if date:
        query += " AND a.attendance_date = ?"
        params.append(date)

    if status and status != "ALL":
        query += " AND a.status = ?"
        params.append(status)

    if department and department != "ALL":
        query += " AND s.department = ?"
        params.append(department)

    if search:
        query += " AND (s.name LIKE ? OR a.student_id LIKE ?)"
        wildcard = f"%{search}%"
        params.extend([wildcard, wildcard])

    # Count total matching
    count_query = f"SELECT COUNT(*) FROM ({query})"
    cursor.execute(count_query, params)
    total_count = cursor.fetchone()[0]

    # Order and paginate
    query += " ORDER BY a.attendance_date DESC, a.check_in DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    cursor.execute(query, params)
    records = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return jsonify({
        "success": True,
        "records": records,
        "total": total_count,
        "page": page,
        "limit": limit
    })

@attendance_bp.route("/check-in", methods=["POST"])
def manual_check_in():
    data = request.get_json() or {}
    student_id = data.get("student_id", "").strip().upper()
    status = data.get("status", "Present")
    attendance_date = data.get("attendance_date", get_current_date_str())
    check_in = data.get("check_in", get_current_time_str())

    if not student_id:
        return jsonify({"success": False, "error": "student_id is required."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT name FROM students WHERE student_id = ?", (student_id,))
    student = cursor.fetchone()
    if not student:
        conn.close()
        return jsonify({"success": False, "error": f"Student '{student_id}' does not exist."}), 404

    # Check duplicate
    cursor.execute(
        "SELECT id FROM attendance WHERE student_id = ? AND attendance_date = ?",
        (student_id, attendance_date)
    )
    if cursor.fetchone():
        conn.close()
        return jsonify({"success": False, "error": f"Attendance already recorded for {student_id} on {attendance_date}."}), 409

    cursor.execute("""
    INSERT INTO attendance (student_id, attendance_date, check_in, status, recognition_method, confidence)
    VALUES (?, ?, ?, ?, 'Manual / Admin', 100.0)
    """, (student_id, attendance_date, check_in, status))

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Manual attendance recorded for {student['name']} as '{status}'."
    })

@attendance_bp.route("/check-out", methods=["PUT"])
def record_check_out():
    data = request.get_json() or {}
    student_id = data.get("student_id", "").strip().upper()
    attendance_date = data.get("attendance_date", get_current_date_str())
    check_out_time = data.get("check_out", get_current_time_str())

    if not student_id:
        return jsonify({"success": False, "error": "student_id is required."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT id FROM attendance WHERE student_id = ? AND attendance_date = ?",
        (student_id, attendance_date)
    )
    rec = cursor.fetchone()
    if not rec:
        conn.close()
        return jsonify({"success": False, "error": f"No check-in record found for {student_id} on {attendance_date}."}), 404

    cursor.execute(
        "UPDATE attendance SET check_out = ? WHERE id = ?",
        (check_out_time, rec["id"])
    )
    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Check-out time recorded at {check_out_time} for {student_id}."
    })

@attendance_bp.route("/today", methods=["GET"])
def get_today_attendance():
    today = get_current_date_str()
    conn = get_db_connection()
    cursor = conn.cursor()

    # Total enrolled
    cursor.execute("SELECT COUNT(*) FROM students")
    total_students = cursor.fetchone()[0]

    # Present today
    cursor.execute("SELECT COUNT(*) FROM attendance WHERE attendance_date = ? AND status = 'Present'", (today,))
    present_count = cursor.fetchone()[0]

    # Late today
    cursor.execute("SELECT COUNT(*) FROM attendance WHERE attendance_date = ? AND status = 'Late'", (today,))
    late_count = cursor.fetchone()[0]

    # Absent today
    absent_count = max(0, total_students - (present_count + late_count))

    # Rate
    rate = round(((present_count + late_count) / total_students * 100), 1) if total_students > 0 else 0.0

    # Today's check-in records
    cursor.execute("""
    SELECT 
        a.id,
        a.student_id,
        s.name AS student_name,
        s.department,
        s.photo_path,
        a.check_in,
        a.check_out,
        a.status,
        a.confidence,
        a.recognition_method
    FROM attendance a
    JOIN students s ON a.student_id = s.student_id
    WHERE a.attendance_date = ?
    ORDER BY a.check_in DESC
    """, (today,))
    today_records = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return jsonify({
        "success": True,
        "date": today,
        "total_students": total_students,
        "present_count": present_count,
        "late_count": late_count,
        "absent_count": absent_count,
        "attendance_rate": rate,
        "records": today_records
    })
