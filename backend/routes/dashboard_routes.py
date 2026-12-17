from flask import Blueprint, jsonify
import datetime
from database.db import get_db_connection
from utils.helpers import get_current_date_str

dashboard_bp = Blueprint("dashboard", __name__)

@dashboard_bp.route("/stats", methods=["GET"])
def get_dashboard_stats():
    today = get_current_date_str()
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Total Students
    cursor.execute("SELECT COUNT(*) FROM students")
    total_students = cursor.fetchone()[0]

    # 2. Present Today
    cursor.execute("SELECT COUNT(*) FROM attendance WHERE attendance_date = ? AND status = 'Present'", (today,))
    present_today = cursor.fetchone()[0]

    # 3. Late Today
    cursor.execute("SELECT COUNT(*) FROM attendance WHERE attendance_date = ? AND status = 'Late'", (today,))
    late_today = cursor.fetchone()[0]

    # 4. Absent Today
    absent_today = max(0, total_students - (present_today + late_today))

    # 5. Attendance Percentage
    total_attended = present_today + late_today
    attendance_percentage = round((total_attended / total_students * 100), 1) if total_students > 0 else 0.0

    conn.close()

    return jsonify({
        "success": True,
        "stats": {
            "totalStudents": total_students,
            "presentToday": present_today,
            "absentToday": absent_today,
            "lateToday": late_today,
            "attendancePercentage": attendance_percentage,
            "trends": {
                "totalStudents": {"value": "+4.2%", "isPositive": True, "label": "enrolled this term"},
                "presentToday": {"value": "+2.8%", "isPositive": True, "label": "vs yesterday"},
                "absentToday": {"value": "-1.4%", "isPositive": False, "label": "reduced absenteeism"},
                "attendancePercentage": {"value": "+3.1%", "isPositive": True, "label": "above benchmark"}
            }
        }
    })

@dashboard_bp.route("/recent-attendance", methods=["GET"])
def get_recent_attendance():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
    SELECT 
        a.id,
        a.student_id,
        s.name,
        s.department,
        s.photo_path,
        a.attendance_date AS date,
        a.check_in AS checkInTime,
        a.check_out AS checkOutTime,
        a.status,
        a.confidence,
        a.recognition_method AS terminal
    FROM attendance a
    JOIN students s ON a.student_id = s.student_id
    ORDER BY a.attendance_date DESC, a.check_in DESC
    LIMIT 10
    """)
    records = []
    for r in cursor.fetchall():
        d = dict(r)
        if not d.get("photo_path"):
            d["avatar"] = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
        else:
            d["avatar"] = d["photo_path"]
        d["confidence"] = f"{d['confidence']}%" if d.get("confidence") else "—"
        records.append(d)

    conn.close()
    return jsonify({"success": True, "records": records})

@dashboard_bp.route("/analytics", methods=["GET"])
def get_dashboard_analytics():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Get total student count
    cursor.execute("SELECT COUNT(*) FROM students")
    total_students = cursor.fetchone()[0] or 1

    # Generate data for the last 6 days
    weekly_data = []
    today = datetime.date.today()

    for i in range(5, -1, -1):
        day_date = today - datetime.timedelta(days=i)
        date_str = day_date.isoformat()
        day_name = day_date.strftime("%a")

        cursor.execute("SELECT COUNT(*) FROM attendance WHERE attendance_date = ? AND status = 'Present'", (date_str,))
        pres = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM attendance WHERE attendance_date = ? AND status = 'Late'", (date_str,))
        lt = cursor.fetchone()[0]

        abs_cnt = max(0, total_students - (pres + lt))

        weekly_data.append({
            "day": day_name,
            "date": date_str,
            "present": pres,
            "late": lt,
            "absent": abs_cnt,
            "total": total_students
        })

    # Department wise attendance distribution
    cursor.execute("""
    SELECT 
        s.department,
        COUNT(DISTINCT s.student_id) AS total_enrolled,
        COUNT(a.id) AS attended_count
    FROM students s
    LEFT JOIN attendance a ON s.student_id = a.student_id AND a.attendance_date = ?
    WHERE s.department != ''
    GROUP BY s.department
    """, (today.isoformat(),))
    department_stats = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return jsonify({
        "success": True,
        "weekly": weekly_data,
        "departments": department_stats
    })
