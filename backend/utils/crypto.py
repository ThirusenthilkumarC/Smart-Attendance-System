import base64
import hashlib
import hmac
import json
import secrets
import time
from config import SECRET_KEY


def _derive_keys(nonce: bytes):
    """Derive independent encryption and MAC keys from SECRET_KEY and nonce."""
    secret_bytes = SECRET_KEY.encode("utf-8")
    enc_key = hashlib.sha256(secret_bytes + b":enc:" + nonce).digest()
    mac_key = hashlib.sha256(secret_bytes + b":mac:" + nonce).digest()
    return enc_key, mac_key


def _keystream(enc_key: bytes, length: int) -> bytes:
    """Generate deterministic CTR-mode SHA-256 keystream of requested length."""
    blocks = []
    counter = 0
    generated = 0
    while generated < length:
        block = hashlib.sha256(enc_key + counter.to_bytes(4, "big")).digest()
        blocks.append(block)
        generated += len(block)
        counter += 1
    return b"".join(blocks)[:length]


def encrypt_embedding(payload) -> str:
    """
    Encrypts a biometric embedding structure (dict/list/str) using
    authenticated symmetric encryption (nonce + SHA256-CTR + HMAC-SHA256).
    """
    if isinstance(payload, str):
        plaintext = payload.encode("utf-8")
    else:
        plaintext = json.dumps(payload, separators=(",", ":")).encode("utf-8")

    nonce = secrets.token_bytes(16)
    enc_key, mac_key = _derive_keys(nonce)
    stream = _keystream(enc_key, len(plaintext))
    ciphertext = bytes(a ^ b for a, b in zip(plaintext, stream))
    tag = hmac.new(mac_key, nonce + ciphertext, hashlib.sha256).digest()
    blob = base64.urlsafe_b64encode(nonce + tag + ciphertext).decode("ascii")
    return f"enc_v1:{blob}"


def decrypt_embedding(stored_value: str):
    """
    Decrypts an 'enc_v1:' embedding string and verifies its HMAC tag.
    Also safely handles legacy plain JSON embeddings if present.
    """
    if not stored_value:
        return None

    if not stored_value.startswith("enc_v1:"):
        return json.loads(stored_value)

    raw = base64.urlsafe_b64decode(stored_value[len("enc_v1:"):].encode("ascii"))
    if len(raw) < 48:
        raise ValueError("Corrupted encrypted biometric payload.")

    nonce = raw[:16]
    tag = raw[16:48]
    ciphertext = raw[48:]

    enc_key, mac_key = _derive_keys(nonce)
    expected_tag = hmac.new(mac_key, nonce + ciphertext, hashlib.sha256).digest()
    if not hmac.compare_digest(tag, expected_tag):
        raise ValueError("Biometric template integrity verification failed.")

    stream = _keystream(enc_key, len(ciphertext))
    plaintext = bytes(a ^ b for a, b in zip(ciphertext, stream)).decode("utf-8")
    return json.loads(plaintext)


def create_photo_token(student_id: str, ttl_seconds: int = 300) -> str:
    """Creates a short-lived HMAC-signed token for authorized photo retrieval."""
    exp = int(time.time()) + ttl_seconds
    msg = f"{student_id}:{exp}".encode("utf-8")
    sig = hmac.new(SECRET_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    return f"{exp}.{sig}"


def verify_photo_token(token: str, student_id: str) -> bool:
    """Verifies a short-lived photo access token."""
    try:
        exp_str, sig = token.split(".", 1)
        if int(exp_str) < int(time.time()):
            return False
        msg = f"{student_id}:{exp_str}".encode("utf-8")
        expected = hmac.new(SECRET_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()
        return hmac.compare_digest(sig, expected)
    except Exception:
        return False
