import React, { useState, useRef, useEffect, useCallback } from 'react';
import { faceService } from '../services/faceService';
import { attendanceService } from '../services/attendanceService';
import { 
  ScanFace, 
  Camera, 
  CameraOff, 
  CheckCircle2, 
  Sparkles, 
  UserCheck, 
  UserX,
  Volume2,
  VolumeX,
  Activity
} from 'lucide-react';

export default function FaceRecognitionPage() {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [autoScan, setAutoScan] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Recognition response state
  const [latestResult, setLatestResult] = useState(null);
  const [recentPunches, setRecentPunches] = useState([]);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);
  const isProcessingRef = useRef(false);

  // Audio tone generator for real verification chime
  const playChime = useCallback((type = 'success') => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.1); // A5
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      } else if (type === 'already') {
        osc.frequency.setValueAtTime(440.00, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
      } else {
        osc.frequency.setValueAtTime(220.00, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      }
    } catch {
      // AudioContext not supported
    }
  }, [soundEnabled]);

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
      setCameraError('Unable to access webcam. Please verify camera permissions in your browser.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setCameraActive(false);
  };

  // Capture frame from video to base64
  const captureCurrentFrame = () => {
    if (!videoRef.current || !cameraActive) return null;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  // Execute actual face recognition through the Python backend
  const executeRecognition = async () => {
    if (isProcessingRef.current || !cameraActive) return;
    const frameData = captureCurrentFrame();
    if (!frameData) return;

    isProcessingRef.current = true;
    setIsScanning(true);

    try {
      const res = await faceService.recognizeFace(frameData, true);

      if (res) {
        setLatestResult(res);

        if (res.status === 'attendance_marked') {
          playChime('success');
          setRecentPunches((prev) => [
            {
              id: res.student.student_id,
              name: res.student.name,
              department: res.student.department,
              time: res.attendance.check_in,
              status: res.attendance.status,
              confidence: `${res.confidence}%`,
            },
            ...prev.slice(0, 7),
          ]);
        } else if (res.status === 'already_marked') {
          playChime('already');
        } else if (res.status === 'unknown_face') {
          playChime('unknown');
        }
      }
    } catch (err) {
      console.error('Recognition error:', err);
    } finally {
      setIsScanning(false);
      isProcessingRef.current = false;
    }
  };

  // Continuous auto-scan cycle
  useEffect(() => {
    if (cameraActive && autoScan) {
      scanTimerRef.current = setInterval(() => {
        executeRecognition();
      }, 2000);
    } else if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    return () => {
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    };
  }, [cameraActive, autoScan]);

  // Initial data load for today's punches
  useEffect(() => {
    let isMounted = true;
    async function loadTodayPunches() {
      try {
        const res = await attendanceService.getRecentAttendance();
        if (isMounted && res.success && res.data) {
          setRecentPunches(res.data.slice(0, 6));
        }
      } catch (err) {
        console.error('Failed to load recent punches:', err);
      }
    }
    loadTodayPunches();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, []);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Live Facial Verification Node
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">
            Real-Time Touchless Attendance Scanner
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time biometric facial recognition attendance verified through the Python OpenCV engine.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
              soundEnabled
                ? 'border-[#22C55E]/40 bg-[#DCFCE7] text-[#16A34A]'
                : 'border-[#E5E7EB] bg-slate-50 text-slate-400'
            }`}
            title={soundEnabled ? 'Mute verification chime' : 'Enable verification chime'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span>Stop Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Start Camera</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Camera Scanner & Verification HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Camera Viewport */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-[#E5E7EB] shadow-xs">
            {/* Viewport Top Header */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                <span className="text-xs font-bold text-[#0F172A] uppercase tracking-wide">
                  Terminal 01 Viewport
                </span>
                {cameraActive && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    30 FPS
                  </span>
                )}
              </div>

              {/* Auto-scan switch */}
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-600">
                  <span>Continuous Auto Scan</span>
                  <input
                    type="checkbox"
                    checked={autoScan}
                    onChange={(e) => setAutoScan(e.target.checked)}
                    className="accent-[#22C55E] cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Video Viewport Container */}
            <div className="relative aspect-4/3 w-full bg-slate-950 rounded-2xl overflow-hidden border-2 border-[#E5E7EB] flex items-center justify-center shadow-inner">
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover transform scale-x-[-1]"
                  />

                  {/* Animated Biometric Scanning Line */}
                  {isScanning && (
                    <div 
                      className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent shadow-[0_0_15px_#22C55E] animate-scan-line pointer-events-none z-10"
                      aria-hidden="true"
                    />
                  )}

                  {/* Targeting HUD Overlay */}
                  <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between z-10">
                    <div className="flex justify-between">
                      <div className="w-8 h-8 border-t-4 border-l-4 border-[#22C55E] rounded-tl-lg" />
                      <div className="w-8 h-8 border-t-4 border-r-4 border-[#22C55E] rounded-tr-lg" />
                    </div>
                    <div className="flex justify-between">
                      <div className="w-8 h-8 border-b-4 border-l-4 border-[#22C55E] rounded-bl-lg" />
                      <div className="w-8 h-8 border-b-4 border-r-4 border-[#22C55E] rounded-br-lg" />
                    </div>
                  </div>

                  {/* Scanning Status Badge */}
                  <div className="absolute top-4 left-4 z-20 px-3 py-1 bg-black/60 backdrop-blur-xs rounded-full text-[11px] font-bold text-white flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${isScanning ? 'bg-[#22C55E] animate-ping' : 'bg-slate-400'}`} />
                    <span>{isScanning ? 'Analyzing Facial Geometry...' : 'Camera Ready'}</span>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-slate-400 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-3">
                    <ScanFace className="w-8 h-8 text-[#22C55E]" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-1">Camera Feed Inactive</h3>
                  <p className="text-xs text-slate-400 max-w-sm mb-4">
                    {cameraError || 'Activate camera to detect faces and automatically log attendance into the database.'}
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="py-2.5 px-5 rounded-xl text-xs font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors shadow-md cursor-pointer"
                  >
                    Start Camera Terminal
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Trigger Controls */}
            {cameraActive && (
              <div className="mt-4 pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  {autoScan ? 'Auto-checking every 2 seconds' : 'Manual scan mode'}
                </span>
                <button
                  type="button"
                  onClick={executeRecognition}
                  disabled={isScanning}
                  className="py-2 px-4 rounded-xl text-xs font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Scan Current Frame</span>
                </button>
              </div>
            )}
          </div>

          {/* Verification Result Card */}
          {latestResult && (
            <div className={`p-5 rounded-2xl border transition-all animate-in zoom-in-95 duration-150 ${
              latestResult.status === 'attendance_marked'
                ? 'bg-[#DCFCE7]/70 border-[#22C55E]/40 text-[#0F172A]'
                : latestResult.status === 'already_marked'
                ? 'bg-amber-50/80 border-amber-300 text-[#0F172A]'
                : latestResult.status === 'unknown_face'
                ? 'bg-rose-50/80 border-rose-300 text-[#0F172A]'
                : 'bg-slate-50 border-slate-200 text-[#0F172A]'
            }`}>
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  latestResult.status === 'attendance_marked'
                    ? 'bg-[#22C55E] text-white shadow-md'
                    : latestResult.status === 'already_marked'
                    ? 'bg-amber-500 text-white'
                    : latestResult.status === 'unknown_face'
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-300 text-slate-700'
                }`}>
                  {latestResult.status === 'attendance_marked' ? (
                    <UserCheck className="w-6 h-6 stroke-[2.5]" />
                  ) : latestResult.status === 'already_marked' ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : latestResult.status === 'unknown_face' ? (
                    <UserX className="w-6 h-6" />
                  ) : (
                    <ScanFace className="w-6 h-6" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      latestResult.status === 'attendance_marked'
                        ? 'bg-white text-[#16A34A] border border-[#22C55E]/30'
                        : latestResult.status === 'already_marked'
                        ? 'bg-white text-amber-700 border border-amber-200'
                        : latestResult.status === 'unknown_face'
                        ? 'bg-white text-rose-700 border border-rose-200'
                        : 'bg-white text-slate-700'
                    }`}>
                      {latestResult.status === 'attendance_marked'
                        ? `ATTENDANCE MARKED: ${latestResult.attendance?.status?.toUpperCase()}`
                        : latestResult.status === 'already_marked'
                        ? 'ALREADY RECORDED TODAY'
                        : latestResult.status === 'unknown_face'
                        ? 'UNREGISTERED FACE'
                        : 'NO FACE DETECTED'}
                    </span>

                    {latestResult.confidence !== undefined && (
                      <span className="text-xs font-bold text-[#16A34A] font-mono">
                        Similarity Score: {latestResult.confidence}%
                      </span>
                    )}
                  </div>

                  {latestResult.student ? (
                    <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-lg font-extrabold text-[#0F172A] leading-tight">
                          {latestResult.student.name}
                        </h4>
                        <p className="text-xs text-slate-600">
                          ID: <strong className="font-mono text-slate-900">{latestResult.student.student_id}</strong> · {latestResult.student.department} · {latestResult.student.year}
                        </p>
                      </div>

                      {latestResult.attendance && (
                        <div className="text-left sm:text-right">
                          <span className="text-xs text-slate-500 block">Check-in Timestamp</span>
                          <span className="text-sm font-mono font-bold text-[#0F172A] block">
                            {latestResult.attendance.check_in}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {latestResult.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column (4 cols): Live Feed */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#16A34A]" />
                  <h3 className="text-sm font-bold text-[#0F172A]">Recent Check-in Logs</h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A]">
                  Today
                </span>
              </div>

              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto space-y-1">
                {recentPunches.length > 0 ? (
                  recentPunches.map((punch, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-[#0F172A] block truncate">{punch.name}</span>
                        <span className="text-[11px] text-slate-400 block font-mono">{punch.id}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono font-bold text-slate-700 block">{punch.time || punch.checkInTime}</span>
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.2 rounded-full ${
                          punch.status === 'Late'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#DCFCE7] text-[#16A34A]'
                        }`}>
                          {punch.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No check-ins logged yet today.
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#E5E7EB] space-y-2 text-[11px] text-slate-500">
              <div className="flex items-center justify-between">
                <span>Recognition Engine</span>
                <span className="font-bold text-[#0F172A]">OpenCV Haar + Cosine</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Match Threshold</span>
                <span className="font-bold text-[#16A34A]">70.0% Confidence</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Duplicate Prevention</span>
                <span className="font-bold text-[#16A34A]">Enforced (1/day)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
