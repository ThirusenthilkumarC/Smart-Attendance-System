import { authService } from './authService';

async function apiRequest(path, options = {}) {
  const baseUrl = authService.getApiBase();
  const token = authService.getToken();

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || data.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const faceService = {
  detectFace: async (imageBase64) => {
    return apiRequest('/face/detect', {
      method: 'POST',
      body: JSON.stringify({ image_base64: imageBase64 }),
    });
  },

  registerFace: async ({ studentId, name, email, department, year, consentGiven, samples }) => {
    return apiRequest('/face/register', {
      method: 'POST',
      body: JSON.stringify({
        student_id: studentId,
        name,
        email,
        department,
        year,
        consent_given: consentGiven,
        samples,
      }),
    });
  },

  recognizeFace: async (imageBase64, markAttendance = true) => {
    return apiRequest('/face/recognize', {
      method: 'POST',
      body: JSON.stringify({
        image_base64: imageBase64,
        mark_attendance: markAttendance,
      }),
    });
  },

  getAllFaceStatuses: async (search = '') => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return apiRequest(`/face/status${qs}`);
  },

  getStudentFaceStatus: async (studentId) => {
    return apiRequest(`/face/status/${encodeURIComponent(studentId)}`);
  },

  deleteStudentFace: async (studentId) => {
    return apiRequest(`/face/student/${encodeURIComponent(studentId)}`, {
      method: 'DELETE',
    });
  },

  deleteAllFaceData: async () => {
    return apiRequest('/face/all', {
      method: 'DELETE',
    });
  },

  getProtectedPhotoUrl: async (studentId) => {
    const data = await apiRequest(`/face/photo-token/${encodeURIComponent(studentId)}`);
    const root = authService.getApiBase().replace(/\/api$/, '');
    return `${root}${data.photo_url}`;
  },

  getStudents: async (search = '') => {
    const qs = search ? `?search=${encodeURIComponent(search)}&limit=100` : '?limit=100';
    return apiRequest(`/students${qs}`);
  },

  getSettings: async () => {
    return apiRequest('/settings');
  },

  updateSettings: async (payload) => {
    return apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
