import datetime
import json

def get_current_date_str():
    """Returns today's date formatted as YYYY-MM-DD."""
    return datetime.date.today().isoformat()

def get_current_time_str():
    """Returns current local time as HH:MM:SS."""
    return datetime.datetime.now().strftime("%H:%M:%S")

def is_time_late(check_in_time_str, late_threshold_str="09:15"):
    """
    Compares check_in_time_str (HH:MM or HH:MM:SS) against late_threshold_str (HH:MM).
    Returns True if check_in is strictly after late_threshold.
    """
    try:
        check_parts = [int(p) for p in check_in_time_str.split(":")[:2]]
        late_parts = [int(p) for p in late_threshold_str.split(":")[:2]]

        check_minutes = check_parts[0] * 60 + check_parts[1]
        late_minutes = late_parts[0] * 60 + late_parts[1]

        return check_minutes > late_minutes
    except Exception:
        return False

def row_to_dict(row):
    """Converts a SQLite sqlite3.Row object to a standard python dict."""
    if row is None:
        return None
    d = dict(row)
    # Mask face_encoding from responses for performance & privacy
    if "face_encoding" in d and d["face_encoding"] is not None:
        d["has_face_encoding"] = True
        del d["face_encoding"]
    return d
