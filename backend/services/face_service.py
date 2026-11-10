import cv2
import numpy as np
import base64
import os
import json

# Locate cascade file
CASCADE_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    'haarcascade_frontalface_default.xml'
)

face_cascade = cv2.CascadeClassifier(CASCADE_PATH)
if face_cascade.empty():
    # Fallback to local directory if needed
    face_cascade = cv2.CascadeClassifier('haarcascade_frontalface_default.xml')

def decode_base64_image(image_data):
    """
    Decodes base64 string or data URL to OpenCV BGR image array.
    """
    if ',' in image_data:
        image_data = image_data.split(',')[1]
    image_bytes = base64.b64decode(image_data)
    nparr = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    return image

def encode_image_to_base64(image):
    """
    Encodes OpenCV image to base64 JPEG string.
    """
    _, buffer = cv2.imencode('.jpg', image)
    return 'data:image/jpeg;base64,' + base64.b64encode(buffer).decode('utf-8')

def detect_faces(image):
    """
    Detects faces in image and returns bounding boxes [(x, y, w, h), ...]
    """
    if image is None:
        return []
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.15,
        minNeighbors=5,
        minSize=(50, 50)
    )
    return faces

def extract_face_embedding(image, face_box=None):
    """
    Extracts a normalized, reproducible 256-dimensional biometric embedding
    from a detected face region.
    """
    if image is None:
        return None

    if face_box is not None:
        x, y, w, h = face_box
        # Add 10% margin if possible
        margin_x = int(w * 0.08)
        margin_y = int(h * 0.08)
        x1 = max(0, x - margin_x)
        y1 = max(0, y - margin_y)
        x2 = min(image.shape[1], x + w + margin_x)
        y2 = min(image.shape[0], y + h + margin_y)
        face_crop = image[y1:y2, x1:x2]
    else:
        face_crop = image

    if face_crop.size == 0:
        return None

    # Preprocessing
    gray = cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    resized = cv2.resize(gray, (96, 96))

    # Multi-cell spatial gradient descriptor
    gx = cv2.Sobel(resized, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(resized, cv2.CV_32F, 0, 1, ksize=3)
    magnitude, angle = cv2.cartToPolar(gx, gy, angleInDegrees=True)

    # 4x4 spatial cells with 8 orientation bins = 128 dimensions
    cell_h, cell_w = 24, 24
    descriptor_parts = []
    
    for r in range(4):
        for c in range(4):
            mag_cell = magnitude[r*cell_h:(r+1)*cell_h, c*cell_w:(c+1)*cell_w]
            ang_cell = angle[r*cell_h:(r+1)*cell_h, c*cell_w:(c+1)*cell_w]
            hist, _ = np.histogram(ang_cell, bins=8, range=(0, 360), weights=mag_cell)
            descriptor_parts.extend(hist)

    # Add 4x4 spatial intensity mean and variance = 32 + 32 = 64 dimensions
    for r in range(4):
        for c in range(4):
            patch = resized[r*cell_h:(r+1)*cell_h, c*cell_w:(c+1)*cell_w]
            descriptor_parts.append(float(np.mean(patch)))
            descriptor_parts.append(float(np.std(patch)))

    # Global central intensity profile = 64 dimensions
    central_crop = cv2.resize(resized[16:80, 16:80], (8, 8)).flatten()
    descriptor_parts.extend([float(v) for v in central_crop])

    vector = np.array(descriptor_parts, dtype=np.float32)

    # Normalize vector to unit length (L2 norm)
    norm = np.linalg.norm(vector)
    if norm > 0:
        vector = vector / norm

    return vector.tolist()

def compare_embeddings(emb1, emb2):
    """
    Computes cosine similarity between two face embeddings.
    Returns confidence score 0.0 to 100.0%.
    """
    if not emb1 or not emb2:
        return 0.0
    u = np.array(emb1, dtype=np.float32)
    v = np.array(emb2, dtype=np.float32)
    
    norm_u = np.linalg.norm(u)
    norm_v = np.linalg.norm(v)
    if norm_u == 0 or norm_v == 0:
        return 0.0

    similarity = np.dot(u, v) / (norm_u * norm_v)
    # Scale from [-1, 1] to [0, 100]%
    score = max(0.0, min(100.0, float(similarity * 100.0)))
    return round(score, 1)

def recognize_face_in_frame(image, registered_students, threshold=65.0):
    """
    Detects faces in frame and compares against registered student encodings.
    """
    faces = detect_faces(image)
    if len(faces) == 0:
        return {
            'success': False,
            'reason': 'no_face',
            'message': 'No face detected in camera viewport. Ensure good lighting and face camera directly.'
        }

    # Use largest detected face (closest to camera)
    best_face = max(faces, key=lambda f: f[2] * f[3])
    x, y, w, h = [int(v) for v in best_face]

    target_embedding = extract_face_embedding(image, best_face)
    if not target_embedding:
        return {
            'success': False,
            'reason': 'embedding_failed',
            'message': 'Could not extract biometric landmarks.'
        }

    best_match = None
    best_score = 0.0

    for student in registered_students:
        encoding_str = student['face_encoding']
        if not encoding_str:
            continue
        try:
            student_embedding = json.loads(encoding_str)
            score = compare_embeddings(target_embedding, student_embedding)
            if score > best_score:
                best_score = score
                best_match = student
        except Exception:
            continue

    if best_match and best_score >= threshold:
        return {
            'success': True,
            'recognized': True,
            'student': {
                'id': best_match['id'],
                'student_id': best_match['student_id'],
                'name': best_match['name'],
                'department': best_match['department'],
                'year': best_match['year'],
                'email': best_match['email'],
                'photo_path': best_match['photo_path'],
            },
            'confidence': best_score,
            'bounding_box': {'x': x, 'y': y, 'width': w, 'height': h}
        }
    else:
        return {
            'success': True,
            'recognized': False,
            'reason': 'unknown_face',
            'confidence': best_score,
            'bounding_box': {'x': x, 'y': y, 'width': w, 'height': h},
            'message': 'Face detected but not recognized as an enrolled student.'
        }
