import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import AddStudentPage from './pages/AddStudentPage';
import FaceRecognitionPage from './pages/FaceRecognitionPage';
import AttendanceRecordsPage from './pages/AttendanceRecordsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem('faceattend_user');
    return savedUser
      ? JSON.parse(savedUser)
      : {
          username: 'admin',
          name: 'System Administrator',
          email: 'admin@faceattend.com',
          role: 'admin',
        };
  });

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    localStorage.setItem('faceattend_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    localStorage.removeItem('faceattend_user');
    localStorage.removeItem('faceattend_token');
    sessionStorage.removeItem('faceattend_token');
    setCurrentUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Login Page */}
        <Route
          path="/login"
          element={<LoginPage onLoginSuccess={handleLoginSuccess} />}
        />

        {/* Protected Dashboard Layout & Pages */}
        <Route
          path="/"
          element={
            <DashboardLayout
              user={currentUser}
              onLogout={handleLogout}
            />
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="students/add" element={<AddStudentPage />} />
          <Route path="face-recognition" element={<FaceRecognitionPage />} />
          <Route path="attendance" element={<AttendanceRecordsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage onLogout={handleLogout} />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
