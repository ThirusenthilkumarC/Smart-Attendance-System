from flask import Blueprint, request, jsonify
from database.db import get_db_connection

settings_bp = Blueprint('settings', __name__)

@settings_bp.route('', methods=['GET'])
def get_settings():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM settings WHERE id = 1')
    s = cursor.fetchone()
    conn.close()

    if not s:
        return jsonify({'error': 'Settings not initialized.'}), 404

    return jsonify({
        'success': True,
        'settings': {
            'late_threshold': s['late_threshold'],
            'match_threshold': s['match_threshold'],
            'institution_name': s['institution_name'],
            'anti_spoofing': bool(s['anti_spoofing']),
            'camera_device_id': s['camera_device_id'],
            'updated_at': s['updated_at']
        }
    }), 200

@settings_bp.route('', methods=['PUT'])
def update_settings():
    data = request.get_json() or {}
    late_threshold = data.get('late_threshold', '09:00')
    match_threshold = float(data.get('match_threshold', 70.0))
    institution_name = data.get('institution_name', 'Smart Attendance Campus')
    anti_spoofing = 1 if data.get('anti_spoofing', True) else 0
    camera_device_id = data.get('camera_device_id', 'default')

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE settings
        SET late_threshold = ?, match_threshold = ?, institution_name = ?,
            anti_spoofing = ?, camera_device_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
    ''', (late_threshold, match_threshold, institution_name, anti_spoofing, camera_device_id))
    conn.commit()
    conn.close()

    return jsonify({'success': True, 'message': 'System settings saved successfully.'}), 200
