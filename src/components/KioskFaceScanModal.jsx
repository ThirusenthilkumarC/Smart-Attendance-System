import React, { useState, useEffect, useRef } from 'react';
import { X, Camera, CheckCircle2, XCircle, Shield, Sparkles, Loader2 } from 'lucide-react';
import { faceService } from '../services/faceService';
import { captureVideoFrame } from '../utils/cameraUtils';

export default function KioskFaceScanModal({ isOpen, onClose, onFaceVerified }) {
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const videoRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    let stream = null;
    let active = true;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      Promise.resolve().then(() => {
        if (active) setCameraError('Browser camera access is not available on this device.');
      });
      return () => {
        active = false;
      };
    }

    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      .then((mediaStream) => {
        if (!active) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = mediaStream;
        setResult(null);
        setErrorMsg('');
        setCameraError(null);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
          setStreamActive(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setCameraError('Webcam access was denied or no camera was found. Camera access is required for real face recognition.');
        setStreamActive(false);
      });

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      setStreamActive(false);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStartScan = async () => {
    if (!streamActive || !videoRef.current) return;
    const frame = captureVideoFrame(videoRef.current);
    if (!frame) {
      setErrorMsg('Camera feed is still initializing. Please try again.');
      return;
    }

    setIsScanning(true);
    setErrorMsg('');
    setResult(null);

    try {
      const res = await faceService.recognizeFace(frame.base64, true);
      setResult(res);
    } catch (err) {
      setErrorMsg(err.message || 'Could not connect to face recognition backend.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleConfirmLogin = () => {
    if (onFaceVerified && result?.recognized && result.student) {
      onFaceVerified({
        name: result.student.name,
        department: result.student.department,
        id: result.student.student_id,
        matchScore: `${result.confidence}%`,
        timestamp: result.check_in_time || new Date().toLocaleTimeString(),
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E5E7EB] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="face-kiosk-title"
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-[#9CA3AF] hover:text-[#374151] hover:bg-[#F3F4F6] transition-colors z-20 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 id="face-kiosk-title" className="text-lg font-bold text-[#374151]">
              Biometric Face Verification
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Real-time OpenCV face recognition terminal
            </p>
          </div>
        </div>

        {/* Video / Scanning Viewport */}
        <div className="relative aspect-4/3 w-full bg-slate-900 rounded-2xl overflow-hidden border-2 border-[#E5E7EB] flex items-center justify-center mb-4">
          {streamActive ? (
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover transform scale-x-[-1]"
            />
          ) : (
            <div className="text-center p-6 text-white flex flex-col items-center">
              <Camera className="w-12 h-12 text-[#22C55E] mb-2 stroke-[1.5]" />
              <p className="text-xs text-slate-300 max-w-xs">
                {cameraError || 'Position face within the frame to verify attendance'}
              </p>
            </div>
          )}

          {/* Scanner Overlay UI */}
          <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
            <div className="flex justify-between">
              <div className="w-6 h-6 border-t-2 border-l-2 border-[#22C55E] rounded-tl" />
              <div className="w-6 h-6 border-t-2 border-r-2 border-[#22C55E] rounded-tr" />
            </div>

            {isScanning && (
              <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent shadow-[0_0_15px_#22C55E] animate-scan-line" />
            )}

            <div className="flex justify-between">
              <div className="w-6 h-6 border-b-2 border-l-2 border-[#22C55E] rounded-bl" />
              <div className="w-6 h-6 border-b-2 border-r-2 border-[#22C55E] rounded-br" />
            </div>
          </div>

          {/* Recognized Result Overlay */}
          {result?.recognized && result.student && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-xs p-5 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center mb-3">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A] mb-1">
                Face Recognized Successfully
              </p>
              <h3 className="text-lg font-bold text-[#374151]">{result.student.name}</h3>
              <p className="text-xs text-[#9CA3AF] mb-3 font-mono">
                {result.student.student_id} · {result.student.department}
              </p>
              <div className="flex items-center gap-3 text-xs bg-[#F9FAFB] border border-[#E5E7EB] py-1.5 px-3 rounded-xl mb-4">
                <span className="text-[#374151] font-medium">Confidence: <strong>{result.confidence}%</strong></span>
                <span className="text-[#9CA3AF]">|</span>
                <span className="text-[#374151]">{result.status || 'Verified'}</span>
              </div>
              <button
                type="button"
                onClick={handleConfirmLogin}
                className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md transition-all cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {result && !result.recognized && (
          <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>
              <strong>{result.detected ? 'Unknown Face' : 'No Face Detected'}</strong> —{' '}
              {result.detected
                ? `No matching registered template (${result.confidence || 0}% match).`
                : 'Position your face clearly inside the frame.'}
            </span>
          </div>
        )}

        {!result?.recognized && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleStartScan}
              disabled={!streamActive || isScanning}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isScanning ? 'Scanning Face...' : 'Scan Face for Attendance'}</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#9CA3AF]">
              <Shield className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Real OpenCV biometric matching against encrypted SQLite templates</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
