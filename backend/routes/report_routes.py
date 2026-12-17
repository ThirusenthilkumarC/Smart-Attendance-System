from flask import Blueprint, request, jsonify, Response
import io
import csv
import datetime
from database.db import get_db_connection
from utils.helpers import get_current_date_str

report_bp = Blueprint("reports", __name__)

@report_bp.route("/daily", methods=["GET"])
def get_daily_report():
    date_str = request.args.get("date", get_current_date_str())
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM students")
    total_students = cursor.fetchone()[0]

    cursor.execute("""
    SELECT 
        a.id,
        a.student_id,
        s.name,
        s.department,
        a.check_in,
        a.check_out,
        a.status,
        a.confidence,
        a.recognition_method
    FROM attendance a
    JOIN students s ON a.student_id = s.student_id
    WHERE a.attendance_date = ?
    ORDER BY a.check_in ASC
    """, (date_str,))
    records = [dict(r) for r in cursor.fetchall()]

    present = sum(1 for r in records if r["status"] == "Present")
    late = sum(1 for r in records if r["status"] == "Late")
    absent = max(0, total_students - (present + late))

    conn.close()
    return jsonify({
        "success": True,
        "date": date_str,
        "summary": {
            "total_students": total_students,
            "present": present,
            "late": late,
            "absent": absent,
            "attendance_rate": round(((present + late) / total_students * 100), 1) if total_students > 0 else 0
        },
        "records": records
    })

@report_bp.route("/weekly", methods=["GET"])
def get_weekly_report():
    today = datetime.date.today()
    start_date = today - datetime.timedelta(days=6)

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
    SELECT 
        attendance_date,
        COUNT(CASE WHEN status = 'Present' THEN 1 END) as present_count,
        COUNT(CASE WHEN status = 'Late' THEN 1 END) as late_count
    FROM attendance
    WHERE attendance_date >= ? AND attendance_date <= ?
    GROUP BY attendance_date
    ORDER BY attendance_date ASC
    """, (start_date.isoformat(), today.isoformat()))

    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()

    return jsonify({
        "success": True,
        "start_date": start_date.isoformat(),
        "end_date": today.isoformat(),
        "daily_breakdown": rows
    })

@report_bp.route("/export", methods=["GET"])
def export_attendance_csv():
    """Generates and streams a CSV of attendance records."""
    date_filter = request.args.get("date", "").strip()
    status_filter = request.args.get("status", "").strip()
    dept_filter = request.args.get("department", "").strip()

    conn = get_db_connection()
    cursor = conn.cursor()

    query = """
    SELECT 
        a.attendance_date AS "Date",
        a.student_id AS "Student ID",
        s.name AS "Student Name",
        s.department AS "Department",
        s.year AS "Year",
        a.check_in AS "Check-In Time",
        COALESCE(a.check_out, '—') AS "Check-Out Time",
        a.status AS "Status",
        a.recognition_method AS "Method",
        COALESCE(a.confidence, 0.0) AS "Confidence (%)"
    FROM attendance a
    JOIN students s ON a.student_id = s.student_id
    WHERE 1=1
    """
    params = []

    if date_filter:
        query += " AND a.attendance_date = ?"
        params.append(date_filter)

    if status_filter and status_filter != "ALL":
        query += " AND a.status = ?"
        params.append(status_filter)

    if dept_filter and dept_filter != "ALL":
        query += " AND s.department = ?"
        params.append(dept_filter)

    query += " ORDER BY a.attendance_date DESC, a.check_in DESC"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    output = io.StringIO()
    writer = csv.writer(output)

    # Headers
    headers = ["Date", "Student ID", "Student Name", "Department", "Year", "Check-In Time", "Check-Out Time", "Status", "Method", "Confidence (%)"]
    writer.writerow(headers)

    for r in rows:
        writer.writerow(list(r))

    csv_data = output.getvalue()
    output.close()

    filename = f"attendance_report_{get_current_date_str()}.csv"
    return Response(
        csv_data,
        mimetype="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
