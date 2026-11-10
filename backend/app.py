from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from database.db import init_db, UPLOADS_DIR
from routes.auth import auth_bp
from routes.students import students_bp
from routes.face import face_bp
from routes.attendance import attendance_bp
from routes.dashboard import dashboard_bp
from routes.reports import reports_bp
from routes.settings import settings_bp
import os

app = Flask(__name__)
# Enable CORS for all routes and origins
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# Register API blueprints
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(students_bp, url_prefix='/api/students')
app.register_blueprint(face_bp, url_prefix='/api/face')
app.register_blueprint(attendance_bp, url_prefix='/api/attendance')
app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
app.register_blueprint(reports_bp, url_prefix='/api/reports')
app.register_blueprint(settings_bp, url_prefix='/api/settings')

# Serve uploaded student photos
@app.route('/uploads/students/<filename>')
def serve_student_photo(filename):
    return send_from_directory(UPLOADS_DIR, filename)

@app.route('/api/health')
def health_check():
    return jsonify({
        'status': 'healthy',
        'service': 'Smart Attendance Biometric API',
        'version': '1.0.0',
        'engine': 'OpenCV Biometrics + SQLite'
    }), 200

# Initialize database on startup
with app.app_context():
    init_db()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"FaceAttend API Server running on http://127.0.0.1:{port}")
    app.run(host='0.0.0.0', port=port, debug=False)
