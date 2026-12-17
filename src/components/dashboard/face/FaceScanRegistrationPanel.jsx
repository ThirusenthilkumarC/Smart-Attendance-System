import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  CheckCircle2,
  RotateCcw,
  Save,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ScanFace,
  Sparkles,
  Lock,
  UserCheck,
} from 'lucide-react';
import WebcamFaceCanvas from './WebcamFaceCanvas';
import { captureVideoFrame } from '../../../utils/cameraUtils';
import { faceService } from '../../../services/faceService';

const GUIDED_STEPS = [
  {
    key: 'straight',
    instruction: 'Keep your face straight.',
    detail: 'Center your face inside the detection frame.',
  },
  {
    key: 'camera',
    instruction: 'Look directly at the camera.',
    detail: 'Hold steady for frontal biometric capture.',
  },
  {
    key: 'left',
    instruction: 'Move slightly left.',
    detail: 'Turn your head gently to the left while staying visible.',
  },
  {
    key: 'right',
    instruction: 'Move slightly right.',
    detail: 'Turn your head gently to the right while staying visible.',
  },
  {
    key: 'up_down',
    instruction: 'Look up and down.',
    detail: 'Tilt your chin slightly up then down for depth coverage.',
  },
];

export default function FaceScanRegistrationPanel({
  isAdminAuthorized,
  onRequireAuth,
  prefillStudent,
  onClearPrefill,
  imageRetentionEnabled,
  onRegistrationComplete,
  onGoToRecognize,
}) {
  const [consentGiven, setConsentGiven] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | scanning | preview | saved
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Live detection & guided multi-angle scan state
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [capturedSamples, setCapturedSamples] = useState([]);
  const [faceDetected, setFaceDetected] = useState(false);
  const [detectedBbox, setDetectedBbox] = useState(null);
  const [frameSize, setFrameSize] = useState(null);
  const [detectionHint, setDetectionHint] = useState('');

  // Registration form fields (populated after scan or via Rescan prefill)
  const [studentId, setStudentId] = useState(prefillStudent?.student_id || '');
  const [studentName, setStudentName] = useState(prefillStudent?.name || '');
  const [department, setDepartment] = useState(prefillStudent?.department || '');
  const [email, setEmail] = useState(prefillStudent?.email || '');

  // Save state
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedRegistration, setSavedRegistration] = useState(null);

  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const stepHoldCountRef = useRef(0);
  const isDetectingRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startWebcamAndScan = async () => {
    setErrorMsg('');
    setCameraError('');

    if (!consentGiven) {
      setErrorMsg('Please confirm explicit biometric consent before starting the face scan.');
      return;
    }

    if (!isAdminAuthorized) {
      onRequireAuth('Sign in as an authorized administrator to register a student face.');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser camera access (getUserMedia) is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setStreamActive(true);
      setPhase('scanning');
      setCurrentStepIdx(0);
      setCapturedSamples([]);
      setDetectedBbox(null);
      setFaceDetected(false);
      setSavedRegistration(null);
      stepHoldCountRef.current = 0;

      // Attach stream after render
      setTimeout(() => {
        if (videoRef.current && mediaStreamRef.current) {
          videoRef.current.srcObject = mediaStreamRef.current;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch (err) {
      setStreamActive(false);
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Please allow webcam access in your browser settings and try again.'
          : 'Unable to access webcam. Ensure a camera is connected and not used by another application.'
      );
    }
  };

  // Multi-angle automatic face detection & sample capture loop
  useEffect(() => {
    if (phase !== 'scanning' || !streamActive) return;

    const interval = setInterval(async () => {
      if (isDetectingRef.current) return;
      const captured = captureVideoFrame(videoRef.current);
      if (!captured) return;

      isDetectingRef.current = true;
      try {
        const res = await faceService.detectFace(captured.base64);
        setFrameSize({
          width: res.frame_width || captured.width,
          height: res.frame_height || captured.height,
        });

        if (res.detected && res.bbox) {
          setFaceDetected(true);
          setDetectedBbox(res.bbox);
          const qualityOk = res.quality?.ok !== false;
          setDetectionHint(
            qualityOk ? 'Face aligned — capturing sample...' : res.quality?.reason || 'Adjust lighting'
          );

          if (qualityOk) {
            stepHoldCountRef.current += 1;
            // Require 2 consecutive verified detections (~0.9s) per instruction step
            if (stepHoldCountRef.current >= 2) {
              stepHoldCountRef.current = 0;
              const stepMeta = GUIDED_STEPS[currentStepIdx];
              const newSample = {
                stepKey: stepMeta.key,
                instruction: stepMeta.instruction,
                imageBase64: captured.base64,
                timestamp: new Date().toLocaleTimeString(),
              };

              setCapturedSamples((prev) => {
                const updated = [...prev, newSample];
                if (updated.length >= GUIDED_STEPS.length) {
                  // All multi-angle samples collected -> move to Preview & Confirmation (never auto-save!)
                  setTimeout(() => {
                    stopCamera();
                    setPhase('preview');
                  }, 150);
                } else {
                  setCurrentStepIdx(updated.length);
                }
                return updated;
              });
            }
          }
        } else {
          setFaceDetected(false);
          setDetectedBbox(null);
          setDetectionHint('No face detected — look towards the camera frame.');
          stepHoldCountRef.current = 0;
        }
      } catch (err) {
        setDetectionHint(err.message || 'Connecting to face detection backend...');
      } finally {
        isDetectingRef.current = false;
      }
    }, 450);

    return () => clearInterval(interval);
  }, [phase, streamActive, currentStepIdx, stopCamera]);

  const handleRetake = () => {
    setCapturedSamples([]);
    setSavedRegistration(null);
    setErrorMsg('');
    startWebcamAndScan();
  };

  const handleCancelScan = () => {
    stopCamera();
    setPhase('idle');
    setCapturedSamples([]);
    setCurrentStepIdx(0);
    setFaceDetected(false);
    setDetectedBbox(null);
  };

  const handleSaveFace = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isAdminAuthorized) {
      onRequireAuth('Administrator sign-in is required to save biometric face registration.');
      return;
    }

    if (!consentGiven) {
      setErrorMsg('Explicit biometric consent is required before saving face data.');
      return;
    }

    if (!studentId.trim() || !studentName.trim()) {
      setErrorMsg('Please enter both Student ID and Student Name before saving.');
      return;
    }

    if (capturedSamples.length === 0) {
      setErrorMsg('No captured face samples available. Please retake the face scan.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await faceService.registerFace({
        studentId: studentId.trim().toUpperCase(),
        name: studentName.trim(),
        department: department.trim() || undefined,
        email: email.trim() || undefined,
        consentGiven: true,
        samples: capturedSamples.map((s) => s.imageBase64),
      });

      setSavedRegistration(response.registration);
      setPhase('saved');
      if (onClearPrefill) onClearPrefill();
      if (onRegistrationComplete) onRegistrationComplete(response.registration);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onRequireAuth('Your session expired or lacks administrator privileges. Please sign in.');
      }
      setErrorMsg(err.message || 'Failed to save face registration.');
    } finally {
      setIsSaving(false);
    }
  };

  const progressPct =
    phase === 'preview' || phase === 'saved'
      ? 100
      : Math.round((capturedSamples.length / GUIDED_STEPS.length) * 100);

  const activeInstruction = GUIDED_STEPS[Math.min(currentStepIdx, GUIDED_STEPS.length - 1)];
  // Best frontal sample is step 2 ("Look directly at the camera.") or step 1
  const primaryPreview = capturedSamples[1]?.imageBase64 || capturedSamples[0]?.imageBase64;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Live Webcam Scanner / Captured Face Preview */}
      <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Guided Biometric Scanner
            </span>
            <h3 className="text-base font-bold text-[#0F172A]">
              {phase === 'preview'
                ? 'Captured Face Preview'
                : phase === 'saved'
                ? 'Face Registration Confirmed'
                : 'Multi-Angle Webcam Face Capture'}
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#16A34A]">
            {progressPct}% Complete
          </span>
        </div>

        {/* Viewport: Webcam during idle/scanning OR Preview image during preview/saved */}
        {phase === 'preview' || phase === 'saved' ? (
          <div className="space-y-4">
            <div className="relative aspect-4/3 w-full bg-slate-50 rounded-2xl overflow-hidden border-2 border-[#22C55E] flex items-center justify-center">
              {primaryPreview && (
                <img
                  src={primaryPreview}
                  alt="Captured face preview"
                  className="w-full h-full object-cover transform scale-x-[-1]"
                />
              )}
              <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#16A34A] text-xs font-bold border border-[#22C55E]/40 flex items-center gap-1.5 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{capturedSamples.length} Multi-Angle Samples Captured</span>
              </div>
            </div>

            {/* Thumbnail Strip of All Angles */}
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">Captured Angle Samples</p>
              <div className="grid grid-cols-5 gap-2">
                {capturedSamples.map((sample, idx) => (
                  <div
                    key={sample.stepKey}
                    className="rounded-xl overflow-hidden border border-[#E5E7EB] bg-slate-50"
                  >
                    <img
                      src={sample.imageBase64}
                      alt={sample.instruction}
                      className="w-full aspect-square object-cover transform scale-x-[-1]"
                    />
                    <p className="text-[10px] font-medium text-slate-600 px-1.5 py-1 truncate text-center">
                      #{idx + 1} {sample.stepKey.replace('_', '/')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <WebcamFaceCanvas
            videoRef={videoRef}
            streamActive={streamActive}
            cameraError={cameraError}
            detectedBbox={detectedBbox}
            frameSize={frameSize}
            faceDetected={faceDetected}
            isScanning={phase === 'scanning'}
            overlayTopText={
              phase === 'scanning'
                ? `Sample ${Math.min(capturedSamples.length + 1, GUIDED_STEPS.length)} of ${GUIDED_STEPS.length}`
                : null
            }
          />
        )}

        {/* Scanning Progress Bar & Instruction Banner */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#374151] mb-1.5">
              <span>Scanning Progress</span>
              <span className="text-[#16A34A]">
                {capturedSamples.length} / {GUIDED_STEPS.length} Angles Captured
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-[#E5E7EB]">
              <div
                className="h-full bg-[#22C55E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {phase === 'scanning' && (
            <div className="p-4 rounded-2xl bg-[#DCFCE7]/50 border border-[#22C55E]/40 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
                  Current Instruction
                </p>
                <p className="text-base font-extrabold text-[#0F172A] mt-0.5">
                  {activeInstruction.instruction}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {detectionHint || activeInstruction.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelScan}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-[#E5E7EB] hover:bg-slate-50 cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Checklist of All Guided Instructions */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {GUIDED_STEPS.map((step, index) => {
              const done = index < capturedSamples.length || phase === 'preview' || phase === 'saved';
              const active = phase === 'scanning' && index === currentStepIdx;
              return (
                <div
                  key={step.key}
                  className={`p-2.5 rounded-xl border text-xs transition-all ${
                    done
                      ? 'bg-[#DCFCE7]/60 border-[#22C55E]/50 text-[#16A34A]'
                      : active
                      ? 'bg-white border-[#22C55E] text-[#0F172A] shadow-xs ring-2 ring-[#DCFCE7]'
                      : 'bg-slate-50 border-[#E5E7EB] text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold">Step {index + 1}</span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />}
                  </div>
                  <p className="text-[11px] font-medium leading-snug">{step.instruction}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Consent, Confirmation, Student Details & Save Controls */}
      <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between space-y-5">
        <div className="space-y-5">
          <div className="border-b border-[#E5E7EB] pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Step 2 · Verification & Storage
            </span>
            <h3 className="text-base font-bold text-[#0F172A]">
              Face Registration & Biometric Consent
            </h3>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Explicit Biometric Consent Box */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-[#E5E7EB] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
              <Lock className="w-4 h-4 text-[#16A34A]" />
              <span>Explicit Biometric Data Consent</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Facial embeddings are computed on the Python backend and encrypted inside SQLite.
              {imageRetentionEnabled
                ? ' Face image retention is enabled: your primary face image is stored in protected backend storage.'
                : ' Face image retention is disabled: only the encrypted mathematical embedding is stored.'}
            </p>
            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#22C55E] rounded cursor-pointer"
              />
              <span className="text-xs font-semibold text-[#374151]">
                I give explicit consent to scan and store biometric face data for attendance verification.
              </span>
            </label>
          </div>

          {/* Idle State: Start Camera Scan CTA */}
          {phase === 'idle' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={startWebcamAndScan}
                disabled={!consentGiven}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-4 h-4" />
                <span>Open Camera & Start Face Scan</span>
              </button>
              {!isAdminAuthorized && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  Administrator sign-in is required to register faces. You will be prompted to authorize when starting.
                </p>
              )}
            </div>
          )}

          {/* Preview State: Confirmation Message + Student ID & Name + Retake / Save Face */}
          {phase === 'preview' && (
            <form onSubmit={handleSaveFace} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#22C55E]/40 text-xs text-[#16A34A] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Face scan completed — confirmation required</p>
                  <p className="mt-0.5">
                    Review your captured face preview, enter the Student ID and Name, and click Save Face to store in SQLite.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Student ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value.toUpperCase())}
                  placeholder="e.g. STU-10501"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Student Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Alex Rivera"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Department (Optional)
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#22C55E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@edu"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#22C55E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRetake}
                  disabled={isSaving}
                  className="py-2.5 px-4 rounded-xl text-sm font-semibold text-[#374151] bg-white border border-[#E5E7EB] hover:bg-slate-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake</span>
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !consentGiven}
                  className="py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{isSaving ? 'Saving...' : 'Save Face'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Saved Confirmation State */}
          {phase === 'saved' && savedRegistration && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#DCFCE7] border border-[#22C55E]/50 space-y-2">
                <div className="flex items-center gap-2 text-[#16A34A] font-bold text-sm">
                  <UserCheck className="w-5 h-5" />
                  <span>Face Data Stored Securely in SQLite</span>
                </div>
                <div className="text-xs text-[#0F172A] space-y-1 pt-1">
                  <p><strong>Student ID:</strong> {savedRegistration.student_id}</p>
                  <p><strong>Name:</strong> {savedRegistration.name}</p>
                  <p><strong>Face Registered:</strong> Yes</p>
                  <p><strong>Face Scan Status:</strong> {savedRegistration.face_scan_status}</p>
                  <p><strong>Samples Encoded:</strong> {savedRegistration.sample_count}</p>
                  <p><strong>Image Retention:</strong> {savedRegistration.image_retained ? 'Saved to protected storage' : 'Disabled (embedding only)'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onGoToRecognize}
                  className="py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Recognize Face</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhase('idle');
                    setCapturedSamples([]);
                    setSavedRegistration(null);
                    setStudentId('');
                    setStudentName('');
                  }}
                  className="py-2.5 px-4 rounded-xl text-sm font-semibold text-[#374151] bg-white border border-[#E5E7EB] hover:bg-slate-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ScanFace className="w-4 h-4" />
                  <span>Register Another</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-[#E5E7EB] text-[11px] text-slate-500 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
          <span>
            Embeddings are encrypted at rest and never exposed in API responses. Faces are never saved without your explicit confirmation.
          </span>
        </div>
      </div>
    </div>
  );
}
