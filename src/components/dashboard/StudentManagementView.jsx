import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  ScanFace, 
  MoreVertical, 
  ShieldCheck 
} from 'lucide-react';

export default function StudentManagementView({ students = [] }) {
  const [searchTerm, setSearchTerm] = useState('');

  const studentList = students.length > 0 ? students : [
    { id: 'STU-10492', name: 'Aarav Sharma', department: 'Computer Science', enrolledDate: '2025-08-12', faceEnrolled: true },
    { id: 'STU-10493', name: 'Priya Patel', department: 'Electrical Eng.', enrolledDate: '2025-08-14', faceEnrolled: true },
    { id: 'STU-10494', name: 'Devin Vance', department: 'Mechanical Eng.', enrolledDate: '2025-08-15', faceEnrolled: true },
    { id: 'STU-10495', name: 'Ananya Deshmukh', department: 'Information Tech.', enrolledDate: '2025-08-16', faceEnrolled: true },
    { id: 'STU-10496', name: 'Rohan Mehta', department: 'Civil Engineering', enrolledDate: '2025-08-18', faceEnrolled: false },
    { id: 'STU-10497', name: 'Sneha Kulkarni', department: 'Biotechnology', enrolledDate: '2025-08-20', faceEnrolled: true },
  ];

  const filtered = studentList.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.department.toLowerCase().includes(searchTerm.toLowerCase())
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
            <h2 className="text-xl font-bold text-[#0F172A]">Student Directory & Biometric Profiles</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage enrolled students, biometric facial profiles, and attendance permissions
          </p>
        </div>

        <button 
          type="button"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-sm cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Enroll New Student</span>
        </button>
      </div>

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
          <span className="text-xs text-slate-400">
            {filtered.length} students enrolled
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F172A]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3">Student ID</th>
                <th className="px-6 py-3">Student Name</th>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Face ID Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs font-bold text-slate-600">
                    {student.id}
                  </td>
                  <td className="px-6 py-4 font-semibold text-[#0F172A]">
                    {student.name}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {student.department}
                  </td>
                  <td className="px-6 py-4">
                    {student.faceEnrolled ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Biometric Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <ScanFace className="w-3.5 h-3.5" />
                        Pending Enrollment
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
