import api from './api';

export const attendanceService = {
  getAttendance: async (params = {}) => {
    const res = await api.get('/attendance', { params });
    return res.data;
  },

  getTodayAttendance: async () => {
    const res = await api.get('/attendance/today');
    return res.data;
  },

  checkIn: async (data) => {
    const res = await api.post('/attendance/check-in', data);
    return res.data;
  },

  checkOut: async (studentId) => {
    const res = await api.put('/attendance/check-out', { student_id: studentId });
    return res.data;
  },

  getDashboardStats: async () => {
    const res = await api.get('/dashboard/stats');
    return res.data;
  },

  getRecentAttendance: async () => {
    const res = await api.get('/dashboard/recent-attendance');
    return res.data;
  },

  getAnalytics: async () => {
    const res = await api.get('/dashboard/analytics');
    return res.data;
  },
};
