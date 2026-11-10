import api from './api';

export const reportsService = {
  getDailyReport: async (date) => {
    const res = await api.get('/reports/daily', { params: { date } });
    return res.data;
  },

  getWeeklyReport: async () => {
    const res = await api.get('/reports/weekly');
    return res.data;
  },

  getExportUrl: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const baseUrl = api.defaults.baseURL || 'http://127.0.0.1:5000/api';
    return `${baseUrl}/reports/export?${query}`;
  },
};
