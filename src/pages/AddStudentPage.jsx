import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentService } from '../services/studentService';
import { 
  UserPlus, 
  Camera, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  ArrowLeft,
  Upload,
  Loader2
} from 'lucide-react';

export default function AddStudentPage() {
  const navigate = useNavigate();

  // Form Fields
  const [formData, setFormData] = useState({
    student_id: '',
    name: '',
    email: '',
    department: 'Computer Science',
    year: '1st Year',
    phone: '',
  });

  // Camera & Photo State
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [consentChecked, setConsentChecked] = useState(true);

  // Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraActive(true);
      }
    } catch (_err) {
      setCameraError('Unable to access webcam. Please check browser permissions or upload a photo file below.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    startCamera();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedPhoto(reader.result);
        stopCamera();
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!formData.student_id.trim() || !formData.name.trim() || !formData.email.trim()) {
      setStatusMessage({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    if (!consentChecked) {
      setStatusMessage({ type: 'error', text: 'Biometric consent confirmation is required to register facial attendance.' });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        photo: capturedPhoto,
      };

      const res = await studentService.addStudent(payload);
      setIsSubmitting(false);

      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: `Student ${formData.name} (${formData.student_id}) enrolled successfully with biometric template.`,
        });
        setTimeout(() => {
          navigate('/students');
        }, 1200);
      }
    } catch (err) {
      setIsSubmitting(false);
      const errMsg = err.response?.data?.error || err.message || 'Failed to enroll student.';
      setStatusMessage({ type: 'error', text: errMsg });
    }
  };

  const departments = [
    'Computer Science',
    'Electrical Eng.',
    'Mechanical Eng.',
    'Information Tech.',
    'Civil Engineering',
    'Biotechnology',
    'Electronics & Comm.',
  ];

  const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-2">
        <button
          type="button"
          onClick={() => navigate('/students')}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Students Directory</span>
        </button>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#E5E7EB] shadow-xs">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-[#E5E7EB]">
          <div className="w-11 h-11 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              Register Student & Enroll Biometrics
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Input student academic information and capture front-facing facial photo for automated terminal verification.
            </p>
          </div>
        </div>

        {/* Status Messages */}
        {statusMessage && (
          <div
            className={`mb-6 p-4 rounded-2xl flex items-start gap-2.5 text-xs sm:text-sm font-medium ${
              statusMessage.type === 'success'
                ? 'bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#22C55E]" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left: Academic & Personal Form Fields */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Student Information
              </h3>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                  Student ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.student_id}
                  onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                  placeholder="e.g. STU-2026-101"
                  className="w-full p-3 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Alex Morgan"
                  className="w-full p-3 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                  Campus Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="alex.m@campus.edu"
                  className="w-full p-3 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                    Department
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full p-3 text-xs sm:text-sm font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#22C55E] cursor-pointer"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                    Academic Year
                  </label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full p-3 text-xs sm:text-sm font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#22C55E] cursor-pointer"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="w-full p-3 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
                />
              </div>
            </div>

            {/* Right: Facial Biometric Enrollment Viewport */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>2. Biometric Facial Capture</span>
                <span className="text-[10px] text-[#16A34A] font-semibold lowercase">OpenCV neural detector</span>
              </h3>

              {/* Viewport Box */}
              <div className="relative aspect-4/3 w-full bg-slate-900 rounded-2xl overflow-hidden border-2 border-[#E5E7EB] flex items-center justify-center shadow-inner">
                {capturedPhoto ? (
                  <div className="relative w-full h-full">
                    <img
                      src={capturedPhoto}
                      alt="Captured Face"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 right-2 px-3 py-1.5 bg-black/60 backdrop-blur-xs text-white rounded-xl text-xs flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[#22C55E]">
                        <CheckCircle2 className="w-4 h-4" />
                        Face Image Captured
                      </span>
                      <button
                        type="button"
                        onClick={handleRetake}
                        className="underline hover:text-white text-slate-300 font-semibold cursor-pointer"
                      >
                        Retake
                      </button>
                    </div>
                  </div>
                ) : cameraActive ? (
                  <div className="relative w-full h-full">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover transform scale-x-[-1]"
                    />
                    <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
                      <div className="flex justify-between">
                        <div className="w-6 h-6 border-t-2 border-l-2 border-[#22C55E]" />
                        <div className="w-6 h-6 border-t-2 border-r-2 border-[#22C55E]" />
                      </div>
                      <div className="flex justify-between">
                        <div className="w-6 h-6 border-b-2 border-l-2 border-[#22C55E]" />
                        <div className="w-6 h-6 border-b-2 border-r-2 border-[#22C55E]" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-400 flex flex-col items-center">
                    <Camera className="w-12 h-12 text-slate-600 mb-2 stroke-[1.5]" />
                    <p className="text-xs text-slate-300 max-w-xs mb-3">
                      {cameraError || 'Activate camera or upload photo to register biometric template.'}
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors cursor-pointer"
                    >
                      Start Camera
                    </button>
                  </div>
                )}
              </div>

              {/* Camera Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {cameraActive && (
                  <button
                    type="button"
                    onClick={handleCapture}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Face Photo</span>
                  </button>
                )}

                <label className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-[#E5E7EB]">
                  <Upload className="w-4 h-4 text-slate-500" />
                  <span>Upload Image File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Consent Notice */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-[#E5E7EB] space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 accent-[#22C55E]"
                  />
                  <span className="text-[11px] text-slate-600 leading-relaxed">
                    <strong>Biometric Consent:</strong> Student authorizes the capture and secure storage of facial geometric embeddings solely for university attendance recording. Biometric hashes may be deleted at any time upon request.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="pt-6 border-t border-[#E5E7EB] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/students')}
              className="py-3 px-5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="py-3 px-6 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Extracting Features & Enrolling...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Complete Student Registration</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
