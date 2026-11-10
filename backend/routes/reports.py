from flask import Blueprint, request, jsonify, Response
from database.db import get_db_connection
from datetime import date, timedelta
import csv
import io

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('/daily', methods=['GET'])
def daily_report():
    target_date = request.args.get('date', date.today().strftime('%Y-%m-%d'))
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        SELECT 
            s.student_id,
            s.name,
            s.department,
            COALESCE(a.check_in, '—') as check_in,
            COALESCE(a.check_out, '—') as check_out,
            COALESCE(a.status, 'Absent') as status
        FROM students s
        LEFT JOIN attendance a ON s.student_id = a.student_id AND a.attendance_date = ?
        ORDER BY s.department, s.name
    ''', (target_date,))
    rows = [dict(r) for r in cursor.fetchall()]

    total = len(rows)
    present = sum(1 for r in rows if r['status'] == 'Present')
    late = sum(1 for r in rows if r['status'] == 'Late')
    absent = sum(1 for r in rows if r['status'] == 'Absent')
    rate = round(((present + late) / total * 100), 1) if total > 0 else 0.0

    conn.close()

    return jsonify({
        'success': True,
        'date': target_date,
        'summary': {'total': total, 'present': present, 'late': late, 'absent': absent, 'rate': f'{rate}%'},
        'records': rows
    }), 200

@reports_bp.route('/weekly', methods=['GET'])
def weekly_report():
    today = date.today()
    start_of_week = today - timedelta(days=6)
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        SELECT 
            attendance_date,
            status,
            COUNT(*) as count
        FROM attendance
        WHERE attendance_date >= ? AND attendance_date <= ?
        GROUP BY attendance_date, status
        ORDER BY attendance_date ASC
    ''', (start_of_week.strftime('%Y-%m-%d'), today.strftime('%Y-%m-%d')))
    
    rows = cursor.fetchall()
    conn.close()

    daily_map = {}
    for r in rows:
        d = r['attendance_date']
        if d not in daily_map:
            daily_map[d] = {'date': d, 'Present': 0, 'Late': 0}
        daily_map[d][r['status']] = r['count']

    return jsonify({'success': True, 'data': list(daily_map.values())}), 200

@reports_bp.route('/export', methods=['GET'])
def export_csv():
    dept = request.args.get('department', '')
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')

    conn = get_db_connection()
    cursor = conn.cursor()

    query = '''
        SELECT 
            a.attendance_date as Date,
            a.student_id as Student_ID,
            s.name as Student_Name,
            s.department as Department,
            s.year as Academic_Year,
            a.check_in as Check_In_Time,
            COALESCE(a.check_out, 'N/A') as Check_Out_Time,
            a.status as Attendance_Status,
            a.recognition_method as Verification_Method
        FROM attendance a
        JOIN students s ON a.student_id = s.student_id
        WHERE 1=1
    '''
    params = []

    if dept and dept != 'All':
        query += ' AND s.department = ?'
        params.append(dept)
    if start_date:
        query += ' AND a.attendance_date >= ?'
        params.append(start_date)
    if end_date:
        query += ' AND a.attendance_date <= ?'
        params.append(end_date)

    query += ' ORDER BY a.attendance_date DESC, a.check_in DESC'
    cursor.execute(query, params)
    records = cursor.fetchall()
    conn.close()

    # Generate CSV stream
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        'Date', 'Student ID', 'Student Name', 'Department', 'Academic Year',
        'Check-In Time', 'Check-Out Time', 'Attendance Status', 'Verification Method'
    ])

    for row in records:
        writer.writerow(list(row))

    output.seek(0)
    return Response(
        output.getvalue(),
        mimetype='text/csv',
        headers={'Content-Disposition': 'attachment; filename=attendance_records_export.csv'}
    )
