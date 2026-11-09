import React, { useState, useEffect, useRef } from 'react';
import { X, Camera, CheckCircle2, Shield, Sparkles } from 'lucide-react';

export default function KioskFaceScanModal({ isOpen, onClose, onFaceVerified }) {
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [verifiedEmployee, setVerifiedEmployee] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    let stream = null;

    // Attempt to access webcam for realistic touchless biometric demonstration
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      .then((mediaStream) => {
        stream = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play();
          setStreamActive(true);
        }
      })
      .catch(() => {
        setCameraError('Webcam access was not granted or is unavailable on this device. Simulation mode enabled.');
        setStreamActive(false);
      });

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStartScan = () => {
    setIsScanning(true);
    setScanProgress(0);
    setVerifiedEmployee(null);

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          setVerifiedEmployee({
            name: 'Dr. Sarah Mitchell',
            department: 'Computer Science & AI',
            id: 'EMP-9042',
            matchScore: '99.85%',
            timestamp: new Date().toLocaleTimeString(),
          });
          return 100;
        }
        return prev + 15;
      });
    }, 200);
  };

  const handleConfirmLogin = () => {
    if (onFaceVerified && verifiedEmployee) {
      onFaceVerified(verifiedEmployee);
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
          className="absolute top-5 right-5 p-2 rounded-full text-[#9CA3AF] hover:text-[#374151] hover:bg-[#F3F4F6] transition-colors z-20"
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
              Touchless attendance terminal authentication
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
            {/* Corner guide brackets */}
            <div className="flex justify-between">
              <div className="w-6 h-6 border-t-2 border-l-2 border-[#22C55E] rounded-tl" />
              <div className="w-6 h-6 border-t-2 border-r-2 border-[#22C55E] rounded-tr" />
            </div>

            {/* Scanning beam during active scan */}
            {isScanning && (
              <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent shadow-[0_0_15px_#22C55E] animate-scan-line" />
            )}

            <div className="flex justify-between">
              <div className="w-6 h-6 border-b-2 border-l-2 border-[#22C55E] rounded-bl" />
              <div className="w-6 h-6 border-b-2 border-r-2 border-[#22C55E] rounded-br" />
            </div>
          </div>

          {/* Verification Badge */}
          {verifiedEmployee && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-xs p-5 flex flex-col items-center justify-center text-center animate-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center mb-3">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A] mb-0.5">
                Biometric Match Verified
              </p>
              <h3 className="text-lg font-bold text-[#374151]">{verifiedEmployee.name}</h3>
              <p className="text-xs text-[#9CA3AF] mb-3">
                {verifiedEmployee.department} · {verifiedEmployee.id}
              </p>
              <div className="flex items-center gap-3 text-xs bg-[#F9FAFB] border border-[#E5E7EB] py-1.5 px-3 rounded-xl mb-4">
                <span className="text-[#374151] font-medium">Confidence: <strong>{verifiedEmployee.matchScore}</strong></span>
                <span className="text-[#9CA3AF]">|</span>
                <span className="text-[#374151]">Time: {verifiedEmployee.timestamp}</span>
              </div>
              <button
                type="button"
                onClick={handleConfirmLogin}
                className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md transition-all flex items-center justify-center gap-2"
              >
                Proceed to Dashboard
              </button>
            </div>
          )}
        </div>

        {/* Scan Actions */}
        {!verifiedEmployee && (
          <div className="space-y-3">
            {isScanning ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-[#374151]">
                  <span>Analyzing facial landmarks...</span>
                  <span className="text-[#16A34A]">{scanProgress}%</span>
                </div>
                <div className="w-full bg-[#E5E7EB] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#22C55E] h-full transition-all duration-200"
                    style={{ width: `${scanProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleStartScan}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Scan Face for Attendance
              </button>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#9CA3AF]">
              <Shield className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Encrypted biometric templates adhering to ISO/IEC 19794</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
