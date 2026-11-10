from flask import Blueprint, request, jsonify
from database.db import get_db_connection
from datetime import date, datetime

attendance_bp = Blueprint('attendance', __name__)

@attendance_bp.route('', methods=['GET'])
def get_attendance():
    date_filter = request.args.get('date', '').strip()
    status_filter = request.args.get('status', '').strip()
    dept_filter = request.args.get('department', '').strip()
    search = request.args.get('search', '').strip().lower()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))
    offset = (page - 1) * limit

    conn = get_db_connection()
    cursor = conn.cursor()

    base_query = '''
        FROM attendance a
        JOIN students s ON a.student_id = s.student_id
        WHERE 1=1
    '''
    params = []

    if date_filter:
        base_query += ' AND a.attendance_date = ?'
        params.append(date_filter)

    if status_filter and status_filter.upper() != 'ALL':
        base_query += ' AND UPPER(a.status) = ?'
        params.append(status_filter.upper())

    if dept_filter and dept_filter != 'All':
        base_query += ' AND s.department = ?'
        params.append(dept_filter)

    if search:
        base_query += ' AND (LOWER(s.name) LIKE ? OR LOWER(s.student_id) LIKE ?)'
        wildcard = f'%{search}%'
        params.extend([wildcard, wildcard])

    # Count total matching
    count_query = 'SELECT COUNT(*) as total ' + base_query
    cursor.execute(count_query, params)
    total_records = cursor.fetchone()['total']

    # Select paginated results
    select_query = '''
        SELECT 
            a.id,
            a.student_id,
            s.name,
            s.department,
            s.photo_path,
            a.attendance_date,
            a.check_in,
            a.check_out,
            a.status,
            a.recognition_method,
            a.created_at
    ''' + base_query + ' ORDER BY a.attendance_date DESC, a.check_in DESC LIMIT ? OFFSET ?'

    cursor.execute(select_query, params + [limit, offset])
    rows = cursor.fetchall()
    conn.close()

    records = []
    for r in rows:
        records.append({
            'id': r['id'],
            'student_id': r['student_id'],
            'name': r['name'],
            'department': r['department'],
            'photo_path': r['photo_path'],
            'date': r['attendance_date'],
            'check_in': r['check_in'],
            'check_out': r['check_out'] or '—',
            'status': r['status'],
            'recognition_method': r['recognition_method'],
            'created_at': r['created_at']
        })

    return jsonify({
        'success': True,
        'records': records,
        'total': total_records,
        'page': page,
        'limit': limit,
        'total_pages': max(1, (total_records + limit - 1) // limit)
    }), 200

@attendance_bp.route('/check-in', methods=['POST'])
def manual_check_in():
    data = request.get_json() or {}
    student_id = data.get('student_id', '').strip()
    attendance_date = data.get('date', date.today().strftime('%Y-%m-%d'))
    check_in_time = data.get('check_in', datetime.now().strftime('%H:%M:%S'))
    status = data.get('status', 'Present')

    if not student_id:
        return jsonify({'error': 'Student ID is required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT id, name FROM students WHERE student_id = ?', (student_id,))
    student = cursor.fetchone()
    if not student:
        conn.close()
        return jsonify({'error': f'Student ID "{student_id}" does not exist.'}), 404

    cursor.execute('SELECT id FROM attendance WHERE student_id = ? AND attendance_date = ?', (student_id, attendance_date))
    if cursor.fetchone():
        conn.close()
        return jsonify({'error': f'Attendance is already marked for student "{student_id}" on {attendance_date}.'}), 409

    cursor.execute('''
        INSERT INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
        VALUES (?, ?, ?, ?, 'manual_entry')
    ''', (student_id, attendance_date, check_in_time, status))

    conn.commit()
    new_id = cursor.lastrowid
    conn.close()

    return jsonify({
        'success': True,
        'message': f'Attendance logged for {student["name"]}.',
        'record_id': new_id
    }), 201

@attendance_bp.route('/check-out', methods=['PUT'])
def check_out():
    data = request.get_json() or {}
    student_id = data.get('student_id', '').strip()
    today_str = date.today().strftime('%Y-%m-%d')
    checkout_time = datetime.now().strftime('%H:%M:%S')

    if not student_id:
        return jsonify({'error': 'Student ID is required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        SELECT id FROM attendance
        WHERE student_id = ? AND attendance_date = ?
    ''', (student_id, today_str))
    record = cursor.fetchone()

    if not record:
        conn.close()
        return jsonify({'error': 'No check-in record found for this student today.'}), 404

    cursor.execute('UPDATE attendance SET check_out = ? WHERE id = ?', (checkout_time, record['id']))
    conn.commit()
    conn.close()

    return jsonify({'success': True, 'message': f'Check-out logged at {checkout_time}.', 'check_out': checkout_time}), 200

@attendance_bp.route('/today', methods=['GET'])
def today_attendance():
    today_str = date.today().strftime('%Y-%m-%d')
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT COUNT(*) as total_students FROM students')
    total_students = cursor.fetchone()['total_students']

    cursor.execute('''
        SELECT status, COUNT(*) as count 
        FROM attendance 
        WHERE attendance_date = ? 
        GROUP BY status
    ''', (today_str,))
    status_counts = {r['status']: r['count'] for r in cursor.fetchall()}

    present_count = status_counts.get('Present', 0)
    late_count = status_counts.get('Late', 0)
    attended_count = present_count + late_count
    absent_count = max(0, total_students - attended_count)
    percentage = round((attended_count / total_students * 100), 1) if total_students > 0 else 0.0

    conn.close()

    return jsonify({
        'success': True,
        'date': today_str,
        'total_students': total_students,
        'present': present_count,
        'late': late_count,
        'absent': absent_count,
        'attendance_percentage': percentage
    }), 200
