import React, { useState } from 'react';
import {
  ShieldCheck,
  ScanFace,
  Trash2,
  RefreshCw,
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import { faceService } from '../../../services/faceService';

export default function FaceRegistrationStatusPanel({
  statuses,
  loading,
  imageRetentionEnabled,
  isAdminAuthorized,
  onRequireAuth,
  onRefresh,
  onRescanStudent,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState('');
  const [deletingAll, setDeletingAll] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const filtered = statuses.filter((s) => {
    const q = searchTerm.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q) ||
      (s.department || '').toLowerCase().includes(q)
    );
  });

  const handleDeleteOne = async (student) => {
    if (!isAdminAuthorized) {
      onRequireAuth(`Sign in as an authorized administrator to delete face data for ${student.student_id}.`);
      return;
    }

    if (!window.confirm(`Delete all stored face embeddings and images for ${student.name} (${student.student_id})?`)) {
      return;
    }

    setBusyId(student.student_id);
    setFeedback(null);
    try {
      const res = await faceService.deleteStudentFace(student.student_id);
      setFeedback({ type: 'success', text: res.message });
      onRefresh();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onRequireAuth('Administrator authorization required to delete biometric data.');
      }
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteAll = async () => {
    if (!isAdminAuthorized) {
      setConfirmDeleteAll(false);
      onRequireAuth('Sign in as an authorized administrator to delete all stored face data.');
      return;
    }

    setDeletingAll(true);
    setFeedback(null);
    try {
      const res = await faceService.deleteAllFaceData();
      setFeedback({ type: 'success', text: res.message });
      setConfirmDeleteAll(false);
      onRefresh();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onRequireAuth('Administrator authorization required to delete all biometric data.');
      }
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setDeletingAll(false);
    }
  };

  const registeredCount = statuses.filter((s) => s.face_registered).length;

  return (
    <div className="space-y-5">
      {/* Top Status Summary & Security Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Registered Face Profiles</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
            {registeredCount} <span className="text-sm font-medium text-slate-400">/ {statuses.length} Students</span>
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Protected Image Retention</p>
          <p className={`text-lg font-extrabold mt-1 ${imageRetentionEnabled ? 'text-[#16A34A]' : 'text-slate-600'}`}>
            {imageRetentionEnabled ? 'Enabled (Protected Storage)' : 'Disabled (Embeddings Only)'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">Biometric Data Purge</p>
            <p className="text-xs text-slate-400 mt-0.5">Delete all stored embeddings &amp; photos</p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmDeleteAll(true)}
            disabled={registeredCount === 0}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete All Face Data</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#DCFCE7] border-[#22C55E]/40 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Confirmation Banner for Delete All */}
      {confirmDeleteAll && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900">
              <p className="font-bold text-sm">Confirm Deletion of All Face Data</p>
              <p className="mt-0.5">
                This will permanently remove all encrypted facial embeddings and all retained face images from SQLite and protected storage.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDeleteAll(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-rose-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={deletingAll}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {deletingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              <span>Confirm Delete All</span>
            </button>
          </div>
        </div>
      )}

      {/* Registration Status Table */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Student ID or Name..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#374151] bg-slate-50 border border-[#E5E7EB] hover:bg-slate-100 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F172A]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Face Registered</th>
                <th className="px-5 py-3">Registration Date</th>
                <th className="px-5 py-3">Face Scan Status</th>
                <th className="px-5 py-3 text-right">Options</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((st) => (
                <tr key={st.student_id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#0F172A]">{st.name}</div>
                    <div className="text-xs font-mono text-slate-500">
                      {st.student_id} · {st.department}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    {st.face_registered ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Yes
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-[#E5E7EB]">
                        No
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {st.registration_date
                      ? new Date(st.registration_date.replace(' ', 'T') + 'Z').toLocaleString()
                      : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <span
                      className={`font-semibold ${
                        st.face_registered ? 'text-[#16A34A]' : 'text-amber-700'
                      }`}
                    >
                      {st.face_scan_status}
                    </span>
                    {st.face_registered && st.sample_count > 0 && (
                      <span className="block text-[11px] text-slate-400">
                        {st.sample_count} sample{st.sample_count > 1 ? 's' : ''} ·{' '}
                        {st.image_retained ? 'Protected photo retained' : 'Embedding only'}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRescanStudent(st)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#16A34A] bg-[#DCFCE7]/70 hover:bg-[#DCFCE7] border border-[#22C55E]/30 flex items-center gap-1 cursor-pointer"
                      >
                        <ScanFace className="w-3.5 h-3.5" />
                        <span>{st.face_registered ? 'Rescan Face' : 'Scan Face'}</span>
                      </button>

                      {st.face_registered && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOne(st)}
                          disabled={busyId === st.student_id}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {busyId === st.student_id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>Delete Face Data</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-400">
                    No student records found. Register a student face in the Scan &amp; Registration tab.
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
