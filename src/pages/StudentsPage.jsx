import React, { useState, useEffect } from 'react';
import { NavLink, useOutletContext } from 'react-router-dom';
import { studentService } from '../services/studentService';
import { 
  Users, 
  UserPlus, 
  Search, 
  ScanFace, 
  ShieldCheck, 
  Trash2, 
  Edit3, 
  Filter, 
  X, 
  Loader2
} from 'lucide-react';

export default function StudentsPage() {
  const { globalSearch } = useOutletContext() || {};
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(globalSearch || '');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');

  // Edit modal state
  const [editingStudent, setEditingStudent] = useState(null);
  const [editFormData, setEditFormData] = useState({ name: '', email: '', department: '', year: '', phone: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [notification, setNotification] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await studentService.getStudents({
        search: searchTerm,
        department: selectedDept,
        year: selectedYear,
      });
      if (res.success) {
        setStudents(res.students);
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [searchTerm, selectedDept, selectedYear]);

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setEditFormData({
      name: student.name,
      email: student.email,
      department: student.department,
      year: student.year,
      phone: student.phone,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    setIsSaving(true);
    try {
      const res = await studentService.updateStudent(editingStudent.id, editFormData);
      if (res.success) {
        setNotification({ type: 'success', message: 'Student updated successfully.' });
        setEditingStudent(null);
        fetchStudents();
      }
    } catch (err) {
      setNotification({ type: 'error', message: err.response?.data?.error || 'Failed to update student.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await studentService.deleteStudent(id);
      if (res.success) {
        setNotification({ type: 'success', message: 'Student and biometric data permanently deleted.' });
        setDeleteConfirmId(null);
        fetchStudents();
      }
    } catch (err) {
      setNotification({ type: 'error', message: 'Failed to delete student.' });
    }
  };

  const departments = ['All', 'Computer Science', 'Electrical Eng.', 'Mechanical Eng.', 'Information Tech.', 'Civil Engineering', 'Biotechnology', 'Electronics & Comm.'];
  const years = ['All', '1st Year', '2nd Year', '3rd Year', '4th Year'];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              Student Directory & Biometric Profiles
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage student records, enrolled facial recognition templates, and attendance history.
          </p>
        </div>

        <NavLink
          to="/students/add"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Enroll New Student</span>
        </NavLink>
      </div>

      {/* Notifications */}
      {notification && (
        <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 text-xs sm:text-sm ${
          notification.type === 'success' 
            ? 'bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30' 
            : 'bg-rose-50 text-rose-700 border border-rose-200'
        }`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-current hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name, ID, or email..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#22C55E]"
          />
        </div>

        {/* Filter dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#22C55E] cursor-pointer"
          >
            {departments.map((d) => (
              <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#22C55E] cursor-pointer"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y === 'All' ? 'All Years' : y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F172A]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Student ID</th>
                <th className="px-6 py-4">Department & Year</th>
                <th className="px-6 py-4">Contact Details</th>
                <th className="px-6 py-4">Face ID Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#22C55E] mb-2" />
                    <span>Loading student records from database...</span>
                  </td>
                </tr>
              ) : students.length > 0 ? (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Student Info */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            student.photo_path 
                              ? (student.photo_path.startsWith('http') ? student.photo_path : `http://127.0.0.1:5000${student.photo_path}`)
                              : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'
                          }
                          alt={student.name}
                          className="w-10 h-10 rounded-xl object-cover border border-[#E5E7EB]"
                        />
                        <div>
                          <span className="font-bold text-[#0F172A] block leading-tight">{student.name}</span>
                          <span className="text-xs text-slate-400 block">{student.email}</span>
                        </div>
                      </div>
                    </td>

                    {/* ID */}
                    <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-bold text-slate-600">
                      {student.student_id}
                    </td>

                    {/* Department & Year */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-xs font-bold text-[#0F172A] block">{student.department}</span>
                      <span className="text-[11px] text-slate-400 block">{student.year}</span>
                    </td>

                    {/* Phone */}
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                      {student.phone || '—'}
                    </td>

                    {/* Face Registration Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {student.face_registered ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30">
                          <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                          Enrolled (Active)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <ScanFace className="w-3.5 h-3.5 stroke-[2.5]" />
                          Pending Face Scan
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(student)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#16A34A] hover:bg-[#DCFCE7]/40 transition-colors cursor-pointer"
                        title="Edit student details"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(student.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete student and biometric profile"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No students found</p>
                    <p className="text-xs text-slate-400 mt-1">Try refining your search terms or filters</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#E5E7EB] shadow-2xl relative">
            <button
              onClick={() => setEditingStudent(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-[#0F172A] mb-1">Edit Student Profile</h3>
            <p className="text-xs text-slate-400 mb-5">
              Updating {editingStudent.name} ({editingStudent.student_id})
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full p-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  className="w-full p-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Department</label>
                  <select
                    value={editFormData.department}
                    onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                    className="w-full p-2.5 text-xs font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl"
                  >
                    {departments.filter(d => d !== 'All').map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Year</label>
                  <select
                    value={editFormData.year}
                    onChange={(e) => setEditFormData({ ...editFormData, year: e.target.value })}
                    className="w-full p-2.5 text-xs font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl"
                  >
                    {years.filter(y => y !== 'All').map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Phone</label>
                <input
                  type="tel"
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  className="w-full p-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all flex items-center justify-center gap-1.5"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full border border-[#E5E7EB] shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#0F172A]">Delete Student Profile?</h3>
            <p className="text-xs text-slate-400 mt-1 mb-6">
              This action will permanently delete the student's records, attendance history, and biometric facial template from the database.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
