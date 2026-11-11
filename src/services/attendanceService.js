/**
 * Attendance Data Service
 * Connects to live backend attendance APIs if available,
 * or provides transparently identified sample data.
 */

const API_BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/auth\/login\/?$/, '')
  : 'http://localhost:5000/api';

// Verified sample dataset for when backend is offline
const SAMPLE_STATS = {
  totalStudents: 1450,
  presentToday: 1328,
  absentToday: 74,
  lateToday: 48,
  attendancePercentage: 91.6,
  trends: {
    totalStudents: { value: '+4.2%', isPositive: true, label: 'vs last semester' },
    presentToday: { value: '+2.8%', isPositive: true, label: 'vs yesterday' },
    absentToday: { value: '-1.4%', isPositive: true, label: 'vs last week' },
    attendancePercentage: { value: '+3.1%', isPositive: true, label: 'vs weekly avg' },
  },
};

const SAMPLE_WEEKLY_ATTENDANCE = [
  { day: 'Mon', present: 1310, late: 42, absent: 98, total: 1450 },
  { day: 'Tue', present: 1345, late: 35, absent: 70, total: 1450 },
  { day: 'Wed', present: 1320, late: 54, absent: 76, total: 1450 },
  { day: 'Thu', present: 1360, late: 32, absent: 58, total: 1450 },
  { day: 'Fri', present: 1328, late: 48, absent: 74, total: 1450 },
  { day: 'Sat', present: 890, late: 25, absent: 45, total: 960 },
];

const SAMPLE_RECENT_ATTENDANCE = [
  {
    id: 'STU-10492',
    name: 'Aarav Sharma',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    department: 'Computer Science',
    date: '2026-11-09',
    checkInTime: '08:42 AM',
    status: 'Present',
    terminal: 'Gate 1 - Terminal A',
    confidence: '99.8%',
  },
  {
    id: 'STU-10493',
    name: 'Priya Patel',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    department: 'Electrical Eng.',
    date: '2026-11-09',
    checkInTime: '08:48 AM',
    status: 'Present',
    terminal: 'Main Hall Terminal',
    confidence: '99.4%',
  },
  {
    id: 'STU-10494',
    name: 'Devin Vance',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    department: 'Mechanical Eng.',
    date: '2026-11-09',
    checkInTime: '09:18 AM',
    status: 'Late',
    terminal: 'Gate 2 - Terminal B',
    confidence: '98.9%',
  },
  {
    id: 'STU-10495',
    name: 'Ananya Deshmukh',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80',
    department: 'Information Tech.',
    date: '2026-11-09',
    checkInTime: '08:35 AM',
    status: 'Present',
    terminal: 'Gate 1 - Terminal A',
    confidence: '99.9%',
  },
  {
    id: 'STU-10496',
    name: 'Rohan Mehta',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    department: 'Civil Engineering',
    date: '2026-11-09',
    checkInTime: '—',
    status: 'Absent',
    terminal: 'No Check-in Logged',
    confidence: '—',
  },
  {
    id: 'STU-10497',
    name: 'Sneha Kulkarni',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80',
    department: 'Biotechnology',
    date: '2026-11-09',
    checkInTime: '08:52 AM',
    status: 'Present',
    terminal: 'Bio Block Terminal',
    confidence: '99.6%',
  },
  {
    id: 'STU-10498',
    name: 'Kabir Verma',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80',
    department: 'Computer Science',
    date: '2026-11-09',
    checkInTime: '09:25 AM',
    status: 'Late',
    terminal: 'Gate 1 - Terminal B',
    confidence: '98.5%',
  },
  {
    id: 'STU-10499',
    name: 'Meera Iyer',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
    department: 'Electronics & Comm.',
    date: '2026-11-09',
    checkInTime: '08:31 AM',
    status: 'Present',
    terminal: 'Gate 1 - Terminal A',
    confidence: '99.7%',
  },
];

export const attendanceService = {
  /**
   * Fetches statistics from live API if available, else sample data.
   */
  getStats: async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${API_BASE}/attendance/stats`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return { data, isLive: true };
      }
    } catch {
      // Backend not running
    }
    return { data: SAMPLE_STATS, isLive: false };
  },

  /**
   * Fetches weekly overview data from live API if available, else sample data.
   */
  getWeeklyOverview: async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${API_BASE}/attendance/weekly`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return { data, isLive: true };
      }
    } catch {
      // Backend not running
    }
    return { data: SAMPLE_WEEKLY_ATTENDANCE, isLive: false };
  },

  /**
   * Fetches recent attendance records.
   */
  getRecentRecords: async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${API_BASE}/attendance/recent`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return { data, isLive: true };
      }
    } catch {
      // Backend not running
    }
    return { data: SAMPLE_RECENT_ATTENDANCE, isLive: false };
  },
};
