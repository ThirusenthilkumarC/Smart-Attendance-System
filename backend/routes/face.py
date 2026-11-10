from flask import Blueprint, request, jsonify
from database.db import get_db_connection, UPLOADS_DIR
from services.face_service import (
    decode_base64_image, 
    detect_faces, 
    extract_face_embedding, 
    recognize_face_in_frame
)
import os
import json
import cv2
from datetime import datetime, date

face_bp = Blueprint('face', __name__)

@face_bp.route('/register', methods=['POST'])
def register_face():
    data = request.get_json() or {}
    student_id = data.get('student_id', '').strip()
    image_base64 = data.get('image', '')

    if not student_id or not image_base64:
        return jsonify({'error': 'Student ID and image are required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM students WHERE student_id = ?', (student_id,))
    student = cursor.fetchone()

    if not student:
        conn.close()
        return jsonify({'error': f'Student with ID "{student_id}" does not exist.'}), 404

    try:
        image = decode_base64_image(image_base64)
    except Exception as e:
        conn.close()
        return jsonify({'error': f'Invalid image encoding: {str(e)}'}), 400

    faces = detect_faces(image)
    if len(faces) == 0:
        conn.close()
        return jsonify({
            'success': False,
            'error': 'No face detected in the image. Please center your face with good lighting and retry.'
        }), 422

    # Choose the most prominent face
    best_face = max(faces, key=lambda f: f[2] * f[3])
    embedding = extract_face_embedding(image, best_face)

    if not embedding:
        conn.close()
        return jsonify({'error': 'Failed to extract biometric features from face.'}), 422

    # Save photo to disk
    safe_filename = f'{student_id.replace("/", "_")}.jpg'
    photo_path_disk = os.path.join(UPLOADS_DIR, safe_filename)
    cv2.imwrite(photo_path_disk, image)
    web_photo_path = f'/uploads/students/{safe_filename}'

    # Store embedding in DB
    encoding_json = json.dumps(embedding)
    cursor.execute('''
        UPDATE students
        SET face_encoding = ?, photo_path = ?
        WHERE student_id = ?
    ''', (encoding_json, web_photo_path, student_id))

    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'message': f'Face biometric profile registered successfully for {student["name"]}.',
        'student_id': student_id,
        'photo_path': web_photo_path
    }), 200

@face_bp.route('/recognize', methods=['POST'])
def recognize_and_mark():
    data = request.get_json() or {}
    image_base64 = data.get('image', '')
    auto_check_in = data.get('auto_check_in', True)

    if not image_base64:
        return jsonify({'error': 'Camera frame image is required.'}), 400

    try:
        image = decode_base64_image(image_base64)
    except Exception as e:
        return jsonify({'error': f'Invalid frame: {str(e)}'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    # Get settings threshold
    cursor.execute('SELECT match_threshold, late_threshold FROM settings WHERE id = 1')
    settings = cursor.fetchone()
    match_threshold = float(settings['match_threshold']) if settings else 65.0
    late_threshold = settings['late_threshold'] if settings else '09:00'

    # Fetch all students with registered face encodings
    cursor.execute('SELECT * FROM students WHERE face_encoding IS NOT NULL')
    registered_students = [dict(r) for r in cursor.fetchall()]

    if len(registered_students) == 0:
        conn.close()
        return jsonify({
            'success': False,
            'status': 'no_registered_faces',
            'message': 'No registered student face profiles exist in the system yet. Please enroll students first.'
        }), 200

    # Perform facial detection and biometric matching
    result = recognize_face_in_frame(image, registered_students, threshold=match_threshold)

    if not result.get('success'):
        conn.close()
        return jsonify(result), 200

    if not result.get('recognized'):
        conn.close()
        return jsonify({
            'success': True,
            'status': 'unknown_face',
            'confidence': result.get('confidence', 0.0),
            'bounding_box': result.get('bounding_box'),
            'message': 'Unregistered Face: No matching enrolled student found.'
        }), 200

    # Face recognized!
    matched_student = result['student']
    confidence = result['confidence']
    bbox = result.get('bounding_box')
    today_str = date.today().strftime('%Y-%m-%d')
    now = datetime.now()
    current_time_str = now.strftime('%H:%M:%S')

    # Check if attendance is already recorded for today
    cursor.execute('''
        SELECT * FROM attendance
        WHERE student_id = ? AND attendance_date = ?
    ''', (matched_student['student_id'], today_str))
    existing_attendance = cursor.fetchone()

    if existing_attendance:
        conn.close()
        return jsonify({
            'success': True,
            'status': 'already_marked',
            'student': matched_student,
            'confidence': confidence,
            'bounding_box': bbox,
            'attendance': {
                'id': existing_attendance['id'],
                'check_in': existing_attendance['check_in'],
                'date': existing_attendance['attendance_date'],
                'status': existing_attendance['status']
            },
            'message': f"Attendance already logged for {matched_student['name']} today at {existing_attendance['check_in']}."
        }), 200

    if auto_check_in:
        # Determine attendance status: Late or Present
        # Compare current time against late_threshold (e.g. '09:00' or '09:00:00')
        threshold_time = late_threshold if len(late_threshold) == 8 else f"{late_threshold}:00"
        status = 'Late' if current_time_str > threshold_time else 'Present'

        cursor.execute('''
            INSERT INTO attendance (student_id, attendance_date, check_in, status, recognition_method)
            VALUES (?, ?, ?, ?, 'face_recognition')
        ''', (matched_student['student_id'], today_str, current_time_str, status))

        conn.commit()
        record_id = cursor.lastrowid
        conn.close()

        return jsonify({
            'success': True,
            'status': 'attendance_marked',
            'student': matched_student,
            'confidence': confidence,
            'bounding_box': bbox,
            'attendance': {
                'id': record_id,
                'check_in': current_time_str,
                'date': today_str,
                'status': status
            },
            'message': f"Biometric Match Verified! Attendance recorded as '{status}' for {matched_student['name']} ({confidence}% match)."
        }), 200
    else:
        conn.close()
        return jsonify({
            'success': True,
            'status': 'recognized_only',
            'student': matched_student,
            'confidence': confidence,
            'bounding_box': bbox,
            'message': f"Recognized {matched_student['name']} ({confidence}% match)."
        }), 200
