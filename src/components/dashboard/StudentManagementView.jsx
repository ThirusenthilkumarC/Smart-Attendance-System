import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  Search,
  ScanFace,
  ShieldCheck,
  Trash2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { faceService } from '../../services/faceService';

export default function StudentManagementView({
  isAdminAuthorized,
  onRequireAuth,
  onStartFaceScanForStudent,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await faceService.getAllFaceStatuses();
      setStudents(res.statuses || []);
    } catch (err) {
      setError(err.message || 'Could not load students from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    faceService
      .getAllFaceStatuses()
      .then((res) => {
        if (active) setStudents(res.statuses || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load students from backend.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDeleteFaceData = async (student) => {
    if (!isAdminAuthorized) {
      onRequireAuth(`Sign in as an authorized administrator to delete face data for ${student.student_id}.`);
      return;
    }
    if (!window.confirm(`Delete face data for ${student.name} (${student.student_id})?`)) {
      return;
    }
    setFeedback('');
    try {
      const res = await faceService.deleteStudentFace(student.student_id);
      setFeedback(res.message);
      loadStudents();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onRequireAuth('Administrator authorization required to delete face data.');
      }
      setError(err.message);
    }
  };

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (s.department || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Student Directory &amp; Biometric Profiles</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Live SQLite student directory, facial registration status, rescan, and biometric deletion controls
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartFaceScanForStudent && onStartFaceScanForStudent(null)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-sm cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Student Face</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#22C55E]/40 text-xs text-[#16A34A] font-medium">
          {feedback}
        </div>
      )}

      {/* Directory Table */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search enrolled students..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              {filtered.length} students
            </span>
            <button
              type="button"
              onClick={loadStudents}
              className="p-2 rounded-lg border border-[#E5E7EB] text-slate-500 hover:bg-slate-50 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F172A]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3">Student ID</th>
                <th className="px-6 py-3">Student Name</th>
                <th className="px-6 py-3">Face Registered</th>
                <th className="px-6 py-3">Registration Date</th>
                <th className="px-6 py-3">Face Scan Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((student) => (
                <tr key={student.student_id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs font-bold text-slate-600">
                    {student.student_id}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-[#0F172A]">{student.name}</div>
                    <div className="text-xs text-slate-400">{student.department}</div>
                  </td>
                  <td className="px-6 py-4">
                    {student.face_registered ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Yes
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        No
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {student.registration_date
                      ? new Date(student.registration_date.replace(' ', 'T') + 'Z').toLocaleString()
                      : '—'}
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold">
                    <span className={student.face_registered ? 'text-[#16A34A]' : 'text-slate-500'}>
                      {student.face_scan_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartFaceScanForStudent && onStartFaceScanForStudent(student)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#16A34A] bg-[#DCFCE7]/60 hover:bg-[#DCFCE7] border border-[#22C55E]/30 flex items-center gap-1 cursor-pointer"
                      >
                        <ScanFace className="w-3.5 h-3.5" />
                        <span>{student.face_registered ? 'Rescan Face' : 'Scan Face'}</span>
                      </button>

                      {student.face_registered && (
                        <button
                          type="button"
                          onClick={() => handleDeleteFaceData(student)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-xs text-slate-400">
                    No students found in the database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
