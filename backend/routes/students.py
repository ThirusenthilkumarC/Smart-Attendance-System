from flask import Blueprint, request, jsonify
from database.db import get_db_connection, UPLOADS_DIR
from services.face_service import decode_base64_image, detect_faces, extract_face_embedding
import os
import json
import cv2

students_bp = Blueprint('students', __name__)

@students_bp.route('', methods=['GET'])
def get_students():
    search = request.args.get('search', '').strip().lower()
    department = request.args.get('department', '').strip()
    year = request.args.get('year', '').strip()

    conn = get_db_connection()
    cursor = conn.cursor()

    query = 'SELECT * FROM students WHERE 1=1'
    params = []

    if department and department != 'All':
        query += ' AND department = ?'
        params.append(department)

    if year and year != 'All':
        query += ' AND year = ?'
        params.append(year)

    if search:
        query += ' AND (LOWER(name) LIKE ? OR LOWER(student_id) LIKE ? OR LOWER(email) LIKE ?)'
        wildcard = f'%{search}%'
        params.extend([wildcard, wildcard, wildcard])

    query += ' ORDER BY id DESC'
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    students = []
    for r in rows:
        students.append({
            'id': r['id'],
            'student_id': r['student_id'],
            'name': r['name'],
            'email': r['email'],
            'department': r['department'],
            'year': r['year'],
            'phone': r['phone'],
            'photo_path': r['photo_path'],
            'face_registered': bool(r['face_encoding']),
            'created_at': r['created_at'],
        })

    return jsonify({'success': True, 'students': students, 'total': len(students)}), 200

@students_bp.route('', methods=['POST'])
def add_student():
    data = request.get_json() or {}
    student_id = data.get('student_id', '').strip()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    department = data.get('department', '').strip()
    year = data.get('year', '').strip()
    phone = data.get('phone', '').strip()
    photo_base64 = data.get('photo', '')

    if not student_id or not name or not email or not department or not year:
        return jsonify({'error': 'Student ID, Full Name, Email, Department, and Year are required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    # Check for unique student ID
    cursor.execute('SELECT id FROM students WHERE student_id = ?', (student_id,))
    if cursor.fetchone():
        conn.close()
        return jsonify({'error': f'Student ID "{student_id}" is already registered.'}), 409

    photo_path = None
    face_encoding_json = None

    if photo_base64:
        try:
            image = decode_base64_image(photo_base64)
            if image is not None:
                # Save photo to disk
                safe_filename = f'{student_id.replace("/", "_")}.jpg'
                file_dest = os.path.join(UPLOADS_DIR, safe_filename)
                cv2.imwrite(file_dest, image)
                photo_path = f'/uploads/students/{safe_filename}'

                # Detect and extract face embedding
                faces = detect_faces(image)
                if len(faces) > 0:
                    embedding = extract_face_embedding(image, faces[0])
                    if embedding:
                        face_encoding_json = json.dumps(embedding)
        except Exception as e:
            print(f'Error processing student photo: {e}')

    cursor.execute('''
        INSERT INTO students (student_id, name, email, department, year, phone, photo_path, face_encoding)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (student_id, name, email, department, year, phone, photo_path, face_encoding_json))

    conn.commit()
    new_id = cursor.lastrowid
    conn.close()

    return jsonify({
        'success': True,
        'message': f'Student "{name}" registered successfully.',
        'student': {
            'id': new_id,
            'student_id': student_id,
            'name': name,
            'email': email,
            'department': department,
            'year': year,
            'phone': phone,
            'photo_path': photo_path,
            'face_registered': bool(face_encoding_json)
        }
    }), 201

@students_bp.route('/<int:student_id>', methods=['GET'])
def get_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    s = cursor.fetchone()
    conn.close()

    if not s:
        return jsonify({'error': 'Student not found.'}), 404

    return jsonify({
        'success': True,
        'student': {
            'id': s['id'],
            'student_id': s['student_id'],
            'name': s['name'],
            'email': s['email'],
            'department': s['department'],
            'year': s['year'],
            'phone': s['phone'],
            'photo_path': s['photo_path'],
            'face_registered': bool(s['face_encoding']),
            'created_at': s['created_at']
        }
    }), 200

@students_bp.route('/<int:student_id>', methods=['PUT'])
def update_student(student_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    department = data.get('department', '').strip()
    year = data.get('year', '').strip()
    phone = data.get('phone', '').strip()
    photo_base64 = data.get('photo', '')

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    existing = cursor.fetchone()

    if not existing:
        conn.close()
        return jsonify({'error': 'Student not found.'}), 404

    photo_path = existing['photo_path']
    face_encoding = existing['face_encoding']

    if photo_base64:
        try:
            image = decode_base64_image(photo_base64)
            if image is not None:
                safe_filename = f'{existing["student_id"].replace("/", "_")}.jpg'
                file_dest = os.path.join(UPLOADS_DIR, safe_filename)
                cv2.imwrite(file_dest, image)
                photo_path = f'/uploads/students/{safe_filename}'

                faces = detect_faces(image)
                if len(faces) > 0:
                    embedding = extract_face_embedding(image, faces[0])
                    if embedding:
                        face_encoding = json.dumps(embedding)
        except Exception as e:
            print(f'Error updating photo: {e}')

    cursor.execute('''
        UPDATE students
        SET name = ?, email = ?, department = ?, year = ?, phone = ?, photo_path = ?, face_encoding = ?
        WHERE id = ?
    ''', (
        name or existing['name'],
        email or existing['email'],
        department or existing['department'],
        year or existing['year'],
        phone or existing['phone'],
        photo_path,
        face_encoding,
        student_id
    ))

    conn.commit()
    conn.close()

    return jsonify({'success': True, 'message': 'Student updated successfully.'}), 200

@students_bp.route('/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT student_id, photo_path FROM students WHERE id = ?', (student_id,))
    s = cursor.fetchone()

    if not s:
        conn.close()
        return jsonify({'error': 'Student not found.'}), 404

    # Remove student photo file if on disk
    if s['photo_path'] and s['photo_path'].startswith('/uploads/'):
        disk_path = os.path.join(UPLOADS_DIR, os.path.basename(s['photo_path']))
        if os.path.exists(disk_path):
            try:
                os.remove(disk_path)
            except Exception:
                pass

    # Delete attendance records
    cursor.execute('DELETE FROM attendance WHERE student_id = ?', (s['student_id'],))
    # Delete student
    cursor.execute('DELETE FROM students WHERE id = ?', (student_id,))

    conn.commit()
    conn.close()

    return jsonify({'success': True, 'message': 'Student and biometric profile deleted successfully.'}), 200
