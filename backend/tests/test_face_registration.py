import base64
import json
import os
import shutil
import sqlite3
import sys
import tempfile
import unittest
import cv2
import numpy as np

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


def make_test_face_image(variant=0, shift_x=0, shift_y=0, brightness_delta=0):
    """Creates a clear, OpenCV-Haar-detectable human-proportioned test face image."""
    img = np.full((320, 320, 3), 220, dtype=np.uint8)
    cx = 160 + shift_x
    cy = 160 + shift_y

    # Head oval
    cv2.ellipse(img, (cx, cy), (76, 96), 0, 0, 360, (185, 165, 150), -1)
    # Hair
    cv2.ellipse(img, (cx, cy - 68), (72, 42), 0, 180, 360, (35 + variant * 25, 30, 28), -1)
    # Eyebrows
    cv2.line(img, (cx - 42, cy - 42), (cx - 16, cy - 44), (35, 30, 28), 5)
    cv2.line(img, (cx + 16, cy - 44), (cx + 42, cy - 42), (35, 30, 28), 5)
    # Eye sockets & pupils
    cv2.ellipse(img, (cx - 29, cy - 28), (16, 10), 0, 0, 360, (118, 102, 92), -1)
    cv2.ellipse(img, (cx + 29, cy - 28), (16, 10), 0, 0, 360, (118, 102, 92), -1)
    cv2.circle(img, (cx - 29, cy - 28), 5, (25, 25, 25), -1)
    cv2.circle(img, (cx + 29, cy - 28), 5, (25, 25, 25), -1)
    # Nose bridge & base
    cv2.rectangle(img, (cx - 6, cy - 28), (cx + 6, cy + 12), (212, 196, 182), -1)
    cv2.ellipse(img, (cx, cy + 17), (14, 6), 0, 0, 360, (112, 94, 84), -1)
    # Mouth
    cv2.ellipse(img, (cx, cy + 44), (24, 8), 0, 0, 360, (92, 60, 60), -1)

    if variant == 1:
        # Distinct person features: thick glasses frames + beard + different cheek shading
        cv2.rectangle(img, (cx - 50, cy - 40), (cx - 10, cy - 16), (15, 15, 15), 4)
        cv2.rectangle(img, (cx + 10, cy - 40), (cx + 50, cy - 16), (15, 15, 15), 4)
        cv2.line(img, (cx - 10, cy - 28), (cx + 10, cy - 28), (15, 15, 15), 3)
        cv2.ellipse(img, (cx, cy + 58), (54, 34), 0, 0, 180, (48, 44, 42), -1)
        cv2.ellipse(img, (cx - 38, cy + 12), (14, 10), 0, 0, 360, (150, 130, 120), -1)
        cv2.ellipse(img, (cx + 38, cy + 12), (14, 10), 0, 0, 360, (150, 130, 120), -1)

    if brightness_delta != 0:
        img = np.clip(img.astype(np.int16) + brightness_delta, 0, 255).astype(np.uint8)

    img = cv2.GaussianBlur(img, (3, 3), 0.7)
    return img


def encode_b64(img):
    ok, buf = cv2.imencode(".jpg", img)
    assert ok
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode("ascii")


class FaceRegistrationFlowTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.mkdtemp(prefix="faceattend_test_")
        cls.test_db = os.path.join(cls.temp_dir, "test_attendance.db")
        cls.test_protected = os.path.join(cls.temp_dir, "protected_faces")
        cls.test_uploads = os.path.join(cls.temp_dir, "uploads_students")
        os.makedirs(cls.test_protected, exist_ok=True)
        os.makedirs(cls.test_uploads, exist_ok=True)

        import config
        import database.db as db_mod
        import routes.face_routes as face_routes_mod
        import routes.student_routes as student_routes_mod
        import routes.settings_routes as settings_routes_mod
        import app as app_mod

        # Point modules to isolated temp database & temp storage
        config.DATABASE_PATH = cls.test_db
        config.PROTECTED_FACE_STORAGE = cls.test_protected
        config.UPLOAD_FOLDER = cls.test_uploads
        db_mod.DATABASE_PATH = cls.test_db
        face_routes_mod.PROTECTED_FACE_STORAGE = cls.test_protected
        face_routes_mod.UPLOAD_FOLDER = cls.test_uploads
        student_routes_mod.PROTECTED_FACE_STORAGE = cls.test_protected
        student_routes_mod.UPLOAD_FOLDER = cls.test_uploads
        settings_routes_mod.DATABASE_PATH = cls.test_db
        app_mod.UPLOAD_FOLDER = cls.test_uploads

        cls.app = app_mod.create_app()
        cls.client = cls.app.test_client()

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.temp_dir, ignore_errors=True)

    def _login_admin(self):
        res = self.client.post("/api/auth/login", json={
            "email": "admin@faceattend.com",
            "password": "admin123"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        return data["token"]

    def test_01_security_and_consent_enforcement(self):
        face_b64 = encode_b64(make_test_face_image(variant=0))

        # Unauthenticated registration must be rejected (401)
        res = self.client.post("/api/face/register", json={
            "student_id": "STU-9001",
            "name": "Unauthorized User",
            "consent_given": True,
            "samples": [face_b64],
        })
        self.assertEqual(res.status_code, 401)

        # Unauthenticated deletion must be rejected (401)
        self.assertEqual(self.client.delete("/api/face/student/STU-10491").status_code, 401)
        self.assertEqual(self.client.delete("/api/face/all").status_code, 401)
        self.assertEqual(self.client.get("/api/face/photo/STU-9001").status_code, 401)

        token = self._login_admin()
        headers = {"Authorization": f"Bearer {token}"}

        # Missing consent must be rejected (400)
        res = self.client.post("/api/face/register", headers=headers, json={
            "student_id": "STU-9001",
            "name": "No Consent Student",
            "consent_given": False,
            "samples": [face_b64],
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn("consent", res.get_json()["error"].lower())

        # Blank / non-face image must be rejected (400)
        blank = np.full((240, 240, 3), 128, dtype=np.uint8)
        res = self.client.post("/api/face/register", headers=headers, json={
            "student_id": "STU-9001",
            "name": "Blank Image",
            "consent_given": True,
            "samples": [encode_b64(blank)],
        })
        self.assertEqual(res.status_code, 400)

    def test_02_complete_scan_register_verify_recognize_and_delete(self):
        token = self._login_admin()
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Detect face on multi-angle samples
        samples = [
            encode_b64(make_test_face_image(variant=0, shift_x=0, shift_y=0)),
            encode_b64(make_test_face_image(variant=0, shift_x=2, shift_y=0)),
            encode_b64(make_test_face_image(variant=0, shift_x=-8, shift_y=0)),
            encode_b64(make_test_face_image(variant=0, shift_x=8, shift_y=0)),
            encode_b64(make_test_face_image(variant=0, shift_x=0, shift_y=-6)),
        ]
        detect_res = self.client.post("/api/face/detect", json={"image_base64": samples[0]})
        self.assertEqual(detect_res.status_code, 200)
        detect_data = detect_res.get_json()
        self.assertTrue(detect_data["detected"])
        self.assertEqual(len(detect_data["bbox"]), 4)

        # 2. Register face with explicit consent + Student ID & Name
        reg_res = self.client.post("/api/face/register", headers=headers, json={
            "student_id": "STU-77701",
            "name": "Maya Lin",
            "department": "Computer Science",
            "consent_given": True,
            "samples": samples,
        })
        self.assertEqual(reg_res.status_code, 201)
        reg_json = reg_res.get_json()
        self.assertTrue(reg_json["success"])
        self.assertTrue(reg_json["registration"]["face_registered"])
        self.assertEqual(reg_json["registration"]["sample_count"], 5)
        self.assertTrue(reg_json["registration"]["image_retained"])

        # Ensure embeddings are NOT exposed in any API response
        reg_raw = json.dumps(reg_json)
        self.assertNotIn("embedding", reg_raw)
        self.assertNotIn("centroid", reg_raw)
        self.assertNotIn("face_encoding", reg_raw)

        # 3. Verify encrypted SQLite storage and protected file storage
        conn = sqlite3.connect(self.test_db)
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM face_templates WHERE student_id = ?", ("STU-77701",)).fetchone()
        self.assertIsNotNone(row)
        self.assertTrue(row["embedding_encrypted"].startswith("enc_v1:"))
        self.assertEqual(row["consent_given"], 1)
        self.assertEqual(row["sample_count"], 5)
        conn.close()

        from utils.crypto import decrypt_embedding
        decrypted = decrypt_embedding(row["embedding_encrypted"])
        self.assertIn("centroid", decrypted)
        self.assertEqual(len(decrypted["samples"]), 5)

        protected_img = os.path.join(self.test_protected, "STU-77701.jpg")
        self.assertTrue(os.path.exists(protected_img))

        # Protected image accessible with Bearer auth, rejected without auth
        self.assertEqual(self.client.get("/api/face/photo/STU-77701").status_code, 401)
        photo_resp = self.client.get("/api/face/photo/STU-77701", headers=headers)
        self.assertEqual(photo_resp.status_code, 200)
        photo_resp.close()

        # 4. Verify Registration Status API & no embedding exposure
        status_res = self.client.get("/api/face/status/STU-77701")
        self.assertEqual(status_res.status_code, 200)
        status_json = status_res.get_json()
        self.assertTrue(status_json["status"]["face_registered"])
        self.assertIsNotNone(status_json["status"]["registration_date"])
        self.assertEqual(status_json["status"]["face_scan_status"], "Registered & Verified")
        self.assertNotIn("embedding", json.dumps(status_json))

        students_res = self.client.get("/api/students")
        self.assertEqual(students_res.status_code, 200)
        students_json = students_res.get_json()
        for st in students_json["students"]:
            self.assertNotIn("face_encoding", st)
            self.assertNotIn("embedding_encrypted", st)
        self.assertNotIn("enc_v1:", json.dumps(students_json))

        # 5. Scan again & recognize the registered face (shifted + slight brightness change)
        probe_same = encode_b64(make_test_face_image(variant=0, shift_x=3, shift_y=2, brightness_delta=10))
        rec_res = self.client.post("/api/face/recognize", json={"image_base64": probe_same})
        self.assertEqual(rec_res.status_code, 200)
        rec_data = rec_res.get_json()
        self.assertTrue(rec_data["detected"])
        self.assertTrue(rec_data["recognized"])
        self.assertEqual(rec_data["message"], "Face Recognized Successfully")
        self.assertEqual(rec_data["student"]["student_id"], "STU-77701")
        self.assertEqual(rec_data["student"]["name"], "Maya Lin")
        self.assertNotIn("embedding", json.dumps(rec_data))

        # 6. Unknown face must return "Unknown Face"
        probe_other = encode_b64(make_test_face_image(variant=1))
        unk_res = self.client.post("/api/face/recognize", json={"image_base64": probe_other})
        self.assertEqual(unk_res.status_code, 200)
        unk_data = unk_res.get_json()
        self.assertTrue(unk_data["detected"])
        self.assertFalse(unk_data["recognized"])
        self.assertEqual(unk_data["message"], "Unknown Face")

        # 7. Delete individual face data
        del_res = self.client.delete("/api/face/student/STU-77701", headers=headers)
        self.assertEqual(del_res.status_code, 200)
        self.assertFalse(os.path.exists(protected_img))
        status_after = self.client.get("/api/face/status/STU-77701").get_json()
        self.assertFalse(status_after["status"]["face_registered"])

        # 8. Disable image retention, register again, verify NO image saved on disk
        set_res = self.client.put("/api/settings", headers=headers, json={"image_retention_enabled": False})
        self.assertEqual(set_res.status_code, 200)

        reg_no_img = self.client.post("/api/face/register", headers=headers, json={
            "student_id": "STU-77702",
            "name": "No Photo Student",
            "consent_given": True,
            "samples": samples[:3],
        })
        self.assertEqual(reg_no_img.status_code, 201)
        self.assertFalse(reg_no_img.get_json()["registration"]["image_retained"])
        self.assertFalse(os.path.exists(os.path.join(self.test_protected, "STU-77702.jpg")))

        # 9. Delete ALL face data
        del_all_res = self.client.delete("/api/face/all", headers=headers)
        self.assertEqual(del_all_res.status_code, 200)
        all_statuses = self.client.get("/api/face/status").get_json()
        self.assertEqual(all_statuses["registered_count"], 0)


if __name__ == "__main__":
    unittest.main()
