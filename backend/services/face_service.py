import cv2
import numpy as np
import base64
import json
import os

class FaceRecognitionService:
    def __init__(self):
        # Load OpenCV Haar cascade classifiers
        cascade_path = os.path.join(cv2.data.haarcascades, 'haarcascade_frontalface_default.xml')
        self.face_cascade = cv2.CascadeClassifier(cascade_path)
        
        eye_cascade_path = os.path.join(cv2.data.haarcascades, 'haarcascade_eye.xml')
        self.eye_cascade = cv2.CascadeClassifier(eye_cascade_path)

        # CLAHE for contrast normalization across different webcams & ambient lighting
        self.clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))

    def decode_base64_image(self, base64_str):
        """Converts base64 data URI string or raw base64 string to OpenCV BGR image."""
        try:
            if not base64_str:
                return None
            if "," in base64_str:
                base64_str = base64_str.split(",")[1]
            img_bytes = base64.b64decode(base64_str)
            nparr = np.frombuffer(img_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            return img
        except Exception as e:
            print(f"[FaceService] Error decoding base64 image: {e}")
            return None

    def detect_faces(self, image):
        """Detects all faces in the image. Returns list of [x, y, w, h] bounding boxes."""
        if image is None:
            return []
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        # Apply gentle histogram equalization
        equalized = cv2.equalizeHist(gray)
        faces = self.face_cascade.detectMultiScale(
            equalized,
            scaleFactor=1.12,
            minNeighbors=4,
            minSize=(60, 60),
            flags=cv2.CASCADE_SCALE_IMAGE
        )
        return [[int(x), int(y), int(w), int(h)] for (x, y, w, h) in faces]

    def extract_face_crop(self, image, bbox):
        """Extracts normalized face crop with 15% margin and canonical size (128x128)."""
        x, y, w, h = bbox
        img_h, img_w = image.shape[:2]

        # Add 15% contextual padding
        pad_x = int(w * 0.15)
        pad_y = int(h * 0.15)

        x1 = max(0, x - pad_x)
        y1 = max(0, y - pad_y)
        x2 = min(img_w, x + w + pad_x)
        y2 = min(img_h, y + h + pad_y)

        face_roi = image[y1:y2, x1:x2]
        if face_roi.size == 0:
            return None

        # Resize to canonical standard 128x128
        resized = cv2.resize(face_roi, (128, 128), interpolation=cv2.INTER_AREA)
        return resized

    def compute_face_embedding(self, face_bgr):
        """
        Computes a 128-dimensional dense normalized biometric feature vector.
        Combines:
        1. Spatial multi-cell texture histogram (8x8 grid of 16x16 blocks).
        2. Low-frequency 2D DCT geometric coefficients (facial bone structure).
        """
        if face_bgr is None:
            return None

        gray = cv2.cvtColor(face_bgr, cv2.COLOR_BGR2GRAY)
        # Normalize lighting variations
        normalized_gray = self.clahe.apply(gray)
        normalized_float = normalized_gray.astype(np.float32) / 255.0

        # Feature Part A: Spatial multi-cell gradient / intensity features (64 dims)
        # Divide 128x128 into 4x4 spatial blocks (each 32x32)
        cell_features = []
        block_size = 32
        for r in range(0, 128, block_size):
            for c in range(0, 128, block_size):
                cell = normalized_float[r:r+block_size, c:c+block_size]
                # Mean and stddev of cell
                cell_mean = np.mean(cell)
                cell_std = np.std(cell)
                # Horizontal and vertical Sobel gradients
                gx = cv2.Sobel(cell, cv2.CV_32F, 1, 0, ksize=3)
                gy = cv2.Sobel(cell, cv2.CV_32F, 0, 1, ksize=3)
                mag = np.mean(np.sqrt(gx**2 + gy**2))
                grad_dir = np.mean(np.arctan2(gy, gx + 1e-6))
                cell_features.extend([cell_mean, cell_std, mag, grad_dir])

        # Feature Part B: 2D DCT low-frequency coefficients (64 dims)
        # Captures global holistic face morphology
        dct = cv2.dct(normalized_float)
        # Extract the top-left 8x8 low-frequency block
        dct_low = dct[:8, :8].flatten()

        # Combine into 128-dimensional vector
        embedding = np.concatenate([np.array(cell_features, dtype=np.float32), dct_low])
        
        # L2 Unit Normalization
        norm = np.linalg.norm(embedding)
        if norm > 0:
            embedding = embedding / norm

        return embedding.tolist()

    def compare_embeddings(self, emb1, emb2):
        """
        Computes cosine similarity between two 128D embeddings.
        Returns similarity score between 0.0 and 1.0.
        """
        if not emb1 or not emb2:
            return 0.0
        vec1 = np.array(emb1, dtype=np.float32)
        vec2 = np.array(emb2, dtype=np.float32)

        dot = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)

        if norm1 == 0 or norm2 == 0:
            return 0.0

        cos_sim = float(dot / (norm1 * norm2))
        # Clamp to [0.0, 1.0]
        return max(0.0, min(1.0, (cos_sim + 1.0) / 2.0))

    def find_match(self, query_embedding, registered_students, threshold=0.68):
        """
        Compares query embedding against all registered students.
        Returns:
            best_student: dict of matching student or None
            highest_score: float (0.0 to 1.0)
        """
        if not query_embedding or not registered_students:
            return None, 0.0

        best_student = None
        highest_score = 0.0

        for student in registered_students:
            encoding_json = student.get("face_encoding")
            if not encoding_json:
                continue

            try:
                if isinstance(encoding_json, str):
                    stored_emb = json.loads(encoding_json)
                else:
                    stored_emb = encoding_json
                
                score = self.compare_embeddings(query_embedding, stored_emb)
                if score > highest_score:
                    highest_score = score
                    best_student = student
            except Exception as e:
                print(f"[FaceService] Error comparing student {student.get('student_id')}: {e}")

        if highest_score >= threshold:
            return best_student, highest_score
        else:
            return None, highest_score

# Singleton instance
face_service = FaceRecognitionService()
