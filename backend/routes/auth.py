from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
from database.db import get_db_connection

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email_or_user = data.get('email', '').strip()
    password = data.get('password', '')

    if not email_or_user or not password:
        return jsonify({'error': 'Email/username and password are required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        'SELECT * FROM admin WHERE email = ? OR username = ?',
        (email_or_user, email_or_user)
    )
    admin = cursor.fetchone()
    conn.close()

    if not admin or not check_password_hash(admin['password_hash'], password):
        return jsonify({'error': 'Invalid credentials. Please verify your email/username and password.'}), 401

    # Return sanitized user data and dummy session token
    return jsonify({
        'success': True,
        'message': 'Authentication successful.',
        'token': f'session_token_{admin["id"]}_{admin["username"]}',
        'user': {
            'id': admin['id'],
            'username': admin['username'],
            'email': admin['email'],
            'role': 'admin',
            'name': 'System Administrator'
        }
    }), 200

@auth_bp.route('/logout', methods=['POST'])
def logout():
    return jsonify({'success': True, 'message': 'Logged out successfully.'}), 200

@auth_bp.route('/profile', methods=['GET'])
def get_profile():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, username, email, created_at FROM admin LIMIT 1')
    admin = cursor.fetchone()
    conn.close()

    if not admin:
        return jsonify({'error': 'Admin not found.'}), 404

    return jsonify({
        'id': admin['id'],
        'username': admin['username'],
        'email': admin['email'],
        'role': 'admin',
        'created_at': admin['created_at']
    }), 200

@auth_bp.route('/change-password', methods=['POST'])
def change_password():
    data = request.get_json() or {}
    old_password = data.get('old_password', '')
    new_password = data.get('new_password', '')

    if not old_password or not new_password:
        return jsonify({'error': 'Both old and new passwords are required.'}), 400

    if len(new_password) < 6:
        return jsonify({'error': 'New password must be at least 6 characters long.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM admin LIMIT 1')
    admin = cursor.fetchone()

    if not admin or not check_password_hash(admin['password_hash'], old_password):
        conn.close()
        return jsonify({'error': 'Current password is incorrect.'}), 401

    hashed = generate_password_hash(new_password)
    cursor.execute('UPDATE admin SET password_hash = ? WHERE id = ?', (hashed, admin['id']))
    conn.commit()
    conn.close()

    return jsonify({'success': True, 'message': 'Password changed successfully.'}), 200
