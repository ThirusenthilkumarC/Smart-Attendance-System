import cv2
import numpy as np
import base64
import json
import os
from utils.crypto import decrypt_embedding


class FaceRecognitionService:
    def __init__(self):
        # Load OpenCV Haar cascade classifiers
        frontal_default = os.path.join(cv2.data.haarcascades, 'haarcascade_frontalface_default.xml')
        frontal_alt2 = os.path.join(cv2.data.haarcascades, 'haarcascade_frontalface_alt2.xml')
        eye_cascade_path = os.path.join(cv2.data.haarcascades, 'haarcascade_eye.xml')

        self.face_cascade = cv2.CascadeClassifier(frontal_default)
        self.face_cascade_alt = cv2.CascadeClassifier(frontal_alt2)
        self.eye_cascade = cv2.CascadeClassifier(eye_cascade_path)

        # CLAHE for contrast normalization across different webcams & ambient lighting
        self.clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))

    def decode_base64_image(self, base64_str):
        """Converts base64 data URI string or raw base64 string to OpenCV BGR image."""
        try:
            if not base64_str:
                return None
            if "," in base64_str:
                base64_str = base64_str.split(",", 1)[1]
            img_bytes = base64.b64decode(base64_str)
            nparr = np.frombuffer(img_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            return img
        except Exception as e:
            print(f"[FaceService] Error decoding base64 image: {e}")
            return None

    def detect_faces(self, image):
        """Detects faces in the image using OpenCV Haar cascades. Returns list of [x, y, w, h]."""
        if image is None or image.size == 0:
            return []

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        equalized = cv2.equalizeHist(gray)

        faces = self.face_cascade.detectMultiScale(
            equalized,
            scaleFactor=1.1,
            minNeighbors=4,
            minSize=(55, 55),
            flags=cv2.CASCADE_SCALE_IMAGE
        )
        if len(faces) == 0 and not self.face_cascade_alt.empty():
            faces = self.face_cascade_alt.detectMultiScale(
                equalized,
                scaleFactor=1.1,
                minNeighbors=4,
                minSize=(55, 55),
                flags=cv2.CASCADE_SCALE_IMAGE
            )

        return [[int(x), int(y), int(w), int(h)] for (x, y, w, h) in faces]

    def analyze_frame(self, image):
        """
        Analyzes a live camera frame for face detection, bounding box,
        visual quality (brightness/sharpness), and gentle pose guidance cues.
        """
        if image is None or image.size == 0:
            return {"detected": False, "face_count": 0, "faces": []}

        img_h, img_w = image.shape[:2]
        faces = self.detect_faces(image)
        if not faces:
            return {
                "detected": False,
                "face_count": 0,
                "faces": [],
                "frame_width": int(img_w),
                "frame_height": int(img_h),
                "quality": {"ok": False, "reason": "No face detected in frame"}
            }

        largest = max(faces, key=lambda f: f[2] * f[3])
        x, y, w, h = largest

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        roi_gray = gray[max(0, y):min(img_h, y + h), max(0, x):min(img_w, x + w)]

        brightness = float(np.mean(roi_gray)) if roi_gray.size > 0 else 0.0
        sharpness = float(cv2.Laplacian(roi_gray, cv2.CV_64F).var()) if roi_gray.size > 0 else 0.0
        size_ratio = float((w * h) / max(1, img_w * img_h))

        # Detect eyes in upper half of face ROI for alignment & frontal confirmation
        eyes_detected = 0
        if roi_gray.size > 0 and not self.eye_cascade.empty():
            upper_roi = roi_gray[: max(1, int(h * 0.65)), :]
            eyes = self.eye_cascade.detectMultiScale(
                upper_roi, scaleFactor=1.1, minNeighbors=3, minSize=(14, 14)
            )
            eyes_detected = int(len(eyes))

        # Normalized center offsets relative to frame center [-1, 1]
        face_cx = (x + w / 2.0) / max(1, img_w)
        face_cy = (y + h / 2.0) / max(1, img_h)
        offset_x = round(float(face_cx - 0.5), 3)
        offset_y = round(float(face_cy - 0.5), 3)

        quality_ok = brightness >= 35.0 and size_ratio >= 0.025
        reason = "Good"
        if brightness < 35.0:
            reason = "Low lighting — please face a light source"
        elif size_ratio < 0.025:
            reason = "Move closer to the camera"

        return {
            "detected": True,
            "face_count": len(faces),
            "faces": faces,
            "bbox": largest,
            "frame_width": int(img_w),
            "frame_height": int(img_h),
            "eyes_detected": eyes_detected,
            "pose": {
                "offset_x": offset_x,
                "offset_y": offset_y,
            },
            "quality": {
                "ok": quality_ok,
                "brightness": round(brightness, 1),
                "sharpness": round(sharpness, 1),
                "size_ratio": round(size_ratio, 4),
                "reason": reason,
            }
        }

    def extract_face_crop(self, image, bbox):
        """Extracts normalized face crop with tight facial framing and canonical size (128x128)."""
        x, y, w, h = bbox
        img_h, img_w = image.shape[:2]

        # Slight contextual padding (8%) to keep focus on facial landmarks
        pad_x = int(w * 0.08)
        pad_y = int(h * 0.08)

        x1 = max(0, x - pad_x)
        y1 = max(0, y - pad_y)
        x2 = min(img_w, x + w + pad_x)
        y2 = min(img_h, y + h + pad_y)

        face_roi = image[y1:y2, x1:x2]
        if face_roi.size == 0:
            return None

        resized = cv2.resize(face_roi, (128, 128), interpolation=cv2.INTER_AREA)
        return resized

    def compute_face_embedding(self, face_bgr):
        """
        Computes a discriminative L2-normalized biometric feature vector combining:
        1. Zero-mean 16x16 spatial facial intensity structure (256 dims).
        2. Zero-centered 4x4 spatial cell 8-bin gradient orientation histograms (128 dims).
        3. 2D DCT AC coefficients excluding oval DC/tilt terms (140 dims).
        """
        if face_bgr is None or face_bgr.size == 0:
            return None

        gray = cv2.cvtColor(face_bgr, cv2.COLOR_BGR2GRAY)
        normalized_gray = self.clahe.apply(gray).astype(np.float32)

        # Zero-mean, unit-variance illumination normalization
        mean_val = float(np.mean(normalized_gray))
        std_val = float(np.std(normalized_gray)) + 1e-6
        norm_img = (normalized_gray - mean_val) / std_val

        # Part A: Zero-mean 16x16 spatial facial map (256 dims)
        small = cv2.resize(norm_img, (16, 16), interpolation=cv2.INTER_AREA).flatten()
        small = small - np.mean(small)
        small_norm = np.linalg.norm(small)
        if small_norm > 0:
            small = small / small_norm

        # Part B: Zero-centered 4x4 spatial grid of 8-bin gradient orientation histograms (128 dims)
        gx = cv2.Sobel(norm_img, cv2.CV_32F, 1, 0, ksize=3)
        gy = cv2.Sobel(norm_img, cv2.CV_32F, 0, 1, ksize=3)
        mag = np.sqrt(gx ** 2 + gy ** 2)
        angle = (np.degrees(np.arctan2(gy, gx)) + 180.0) % 180.0

        hog_features = []
        cell_size = 32
        num_bins = 8
        bin_width = 180.0 / num_bins

        for r in range(0, 128, cell_size):
            for c in range(0, 128, cell_size):
                cell_mag = mag[r:r + cell_size, c:c + cell_size]
                cell_ang = angle[r:r + cell_size, c:c + cell_size]
                hist = np.zeros(num_bins, dtype=np.float32)
                bins = np.clip((cell_ang / bin_width).astype(np.int32), 0, num_bins - 1)
                for b in range(num_bins):
                    hist[b] = float(np.sum(cell_mag[bins == b]))
                hist = hist - np.mean(hist)
                h_norm = np.linalg.norm(hist) + 1e-6
                hog_features.extend((hist / h_norm).tolist())

        hog_vec = np.array(hog_features, dtype=np.float32)
        hog_norm = np.linalg.norm(hog_vec)
        if hog_norm > 0:
            hog_vec = hog_vec / hog_norm

        # Part C: 2D DCT AC coefficients (12x12 excluding top-left 2x2 DC/global tilt)
        dct = cv2.dct(norm_img)[:12, :12].copy()
        dct[:2, :2] = 0.0
        dct_vec = dct.flatten()
        dct_norm = np.linalg.norm(dct_vec)
        if dct_norm > 0:
            dct_vec = dct_vec / dct_norm

        embedding = np.concatenate([small * 0.30, hog_vec * 0.35, dct_vec * 0.35]).astype(np.float32)
        total_norm = np.linalg.norm(embedding)
        if total_norm > 0:
            embedding = embedding / total_norm

        return [round(float(v), 6) for v in embedding]

    def compute_multi_sample_embedding(self, face_crops):
        """
        Builds a multi-angle biometric template from multiple captured face crops.
        Returns dict {"centroid": [...], "samples": [[...], ...]}.
        """
        embeddings = []
        for crop in face_crops:
            emb = self.compute_face_embedding(crop)
            if emb:
                embeddings.append(emb)

        if not embeddings:
            return None

        mat = np.array(embeddings, dtype=np.float32)
        centroid = np.mean(mat, axis=0)
        norm = np.linalg.norm(centroid)
        if norm > 0:
            centroid = centroid / norm

        return {
            "centroid": [round(float(v), 6) for v in centroid],
            "samples": embeddings[:8]
        }

    def compare_embeddings(self, emb1, emb2):
        """
        Computes positive cosine similarity in [0.0, 1.0] between two embeddings.
        """
        if not emb1 or not emb2:
            return 0.0
        vec1 = np.array(emb1, dtype=np.float32)
        vec2 = np.array(emb2, dtype=np.float32)
        if vec1.shape != vec2.shape:
            return 0.0

        dot = float(np.dot(vec1, vec2))
        norm1 = float(np.linalg.norm(vec1))
        norm2 = float(np.linalg.norm(vec2))
        if norm1 == 0 or norm2 == 0:
            return 0.0

        cos_sim = max(0.0, min(1.0, dot / (norm1 * norm2)))
        return cos_sim ** 3

    def compare_with_template(self, query_embedding, template_data):
        """
        Compares query embedding against a multi-sample template dict
        (or legacy single list embedding).
        """
        if not query_embedding or not template_data:
            return 0.0

        if isinstance(template_data, list):
            return self.compare_embeddings(query_embedding, template_data)

        if isinstance(template_data, dict):
            centroid = template_data.get("centroid")
            samples = template_data.get("samples") or []

            centroid_score = self.compare_embeddings(query_embedding, centroid) if centroid else 0.0
            sample_scores = [self.compare_embeddings(query_embedding, s) for s in samples]
            max_sample_score = max(sample_scores) if sample_scores else centroid_score

            if centroid and sample_scores:
                return 0.5 * centroid_score + 0.5 * max_sample_score
            return max(centroid_score, max_sample_score)

        return 0.0

    def find_match(self, query_embedding, registered_records, threshold=0.65):
        """
        Compares query embedding against registered biometric templates.
        Supports encrypted templates ('embedding_encrypted') and legacy 'face_encoding'.
        """
        if not query_embedding or not registered_records:
            return None, 0.0

        best_student = None
        highest_score = 0.0

        for record in registered_records:
            raw_template = record.get("embedding_encrypted") or record.get("face_encoding")
            if not raw_template:
                continue

            try:
                if isinstance(raw_template, str):
                    stored_template = decrypt_embedding(raw_template)
                else:
                    stored_template = raw_template

                score = self.compare_with_template(query_embedding, stored_template)
                if score > highest_score:
                    highest_score = score
                    best_student = record
            except Exception as e:
                print(f"[FaceService] Error comparing student {record.get('student_id')}: {e}")

        if highest_score >= threshold:
            return best_student, highest_score
        return None, highest_score


# Singleton instance
face_service = FaceRecognitionService()
