import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  CheckCircle2,
  XCircle,
  ScanFace,
  Loader2,
  Power,
  Sparkles,
} from 'lucide-react';
import WebcamFaceCanvas from './WebcamFaceCanvas';
import { captureVideoFrame } from '../../../utils/cameraUtils';
import { faceService } from '../../../services/faceService';

export default function LiveFaceRecognitionPanel() {
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [faceDetected, setFaceDetected] = useState(false);
  const [detectedBbox, setDetectedBbox] = useState(null);
  const [frameSize, setFrameSize] = useState(null);

  const [markAttendance, setMarkAttendance] = useState(true);
  const [autoScan, setAutoScan] = useState(false);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const busyRef = useRef(false);

  const stopCamera = useCallback(() => {
    setAutoScan(false);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamActive(false);
    setFaceDetected(false);
    setDetectedBbox(null);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError('');
    setErrorMsg('');
    setResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Webcam access (getUserMedia) is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setStreamActive(true);
      setTimeout(() => {
        if (videoRef.current && mediaStreamRef.current) {
          videoRef.current.srcObject = mediaStreamRef.current;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch (err) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow browser camera access to verify faces.'
          : 'Unable to open webcam.'
      );
    }
  };

  const runRecognition = useCallback(async () => {
    if (busyRef.current || !streamActive) return;
    const captured = captureVideoFrame(videoRef.current);
    if (!captured) return;

    busyRef.current = true;
    setIsRecognizing(true);
    setErrorMsg('');
    try {
      const res = await faceService.recognizeFace(captured.base64, markAttendance);
      setFrameSize({ width: captured.width, height: captured.height });
      setFaceDetected(Boolean(res.detected));
      setDetectedBbox(res.bbox || null);
      setResult(res);
    } catch (err) {
      setErrorMsg(err.message || 'Recognition request failed.');
    } finally {
      busyRef.current = false;
      setIsRecognizing(false);
    }
  }, [streamActive, markAttendance]);

  // Lightweight live face detection bounding box while camera is open
  useEffect(() => {
    if (!streamActive) return;

    const timer = setInterval(async () => {
      if (busyRef.current) return;
      if (autoScan) {
        await runRecognition();
        return;
      }
      const captured = captureVideoFrame(videoRef.current, 0.75);
      if (!captured) return;
      busyRef.current = true;
      try {
        const res = await faceService.detectFace(captured.base64);
        setFrameSize({
          width: res.frame_width || captured.width,
          height: res.frame_height || captured.height,
        });
        setFaceDetected(Boolean(res.detected));
        setDetectedBbox(res.bbox || null);
      } catch {
        // Ignore transient polling errors
      } finally {
        busyRef.current = false;
      }
    }, autoScan ? 1600 : 500);

    return () => clearInterval(timer);
  }, [streamActive, autoScan, runRecognition]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Live Camera Feed */}
      <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Real-Time Biometric Verification
            </span>
            <h3 className="text-base font-bold text-[#0F172A]">
              Webcam Face Recognition
            </h3>
          </div>

          {streamActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 flex items-center gap-1.5 cursor-pointer"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Stop Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Open Camera</span>
            </button>
          )}
        </div>

        <WebcamFaceCanvas
          videoRef={videoRef}
          streamActive={streamActive}
          cameraError={cameraError}
          detectedBbox={detectedBbox}
          frameSize={frameSize}
          faceDetected={faceDetected}
          isScanning={isRecognizing || autoScan}
          statusBadge={
            result?.recognized
              ? `Matched: ${result.student?.name}`
              : faceDetected
              ? 'Face Detected'
              : 'Position face in frame'
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={markAttendance}
                onChange={(e) => setMarkAttendance(e.target.checked)}
                className="w-4 h-4 accent-[#22C55E]"
              />
              <span>Log Attendance on Match</span>
            </label>

            {streamActive && (
              <label className="flex items-center gap-2 text-xs font-semibold text-[#374151] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoScan}
                  onChange={(e) => setAutoScan(e.target.checked)}
                  className="w-4 h-4 accent-[#22C55E]"
                />
                <span>Continuous Auto-Scan</span>
              </label>
            )}
          </div>

          {streamActive && (
            <button
              type="button"
              onClick={runRecognition}
              disabled={isRecognizing}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isRecognizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isRecognizing ? 'Comparing...' : 'Scan & Recognize Face'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Recognition Result Panel */}
      <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div className="border-b border-[#E5E7EB] pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Verification Result
            </span>
            <h3 className="text-base font-bold text-[#0F172A]">
              Identity Match Output
            </h3>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {!result && (
            <div className="p-8 rounded-2xl bg-slate-50 border border-[#E5E7EB] text-center space-y-2">
              <ScanFace className="w-10 h-10 text-[#22C55E] mx-auto" />
              <p className="text-sm font-bold text-[#0F172A]">Ready to Recognize</p>
              <p className="text-xs text-slate-500">
                Open your webcam and click <strong>Scan &amp; Recognize Face</strong> to compare against registered SQLite face embeddings.
              </p>
            </div>
          )}

          {result && result.recognized && (
            <div className="p-5 rounded-2xl bg-[#DCFCE7] border border-[#22C55E] space-y-3">
              <div className="flex items-center gap-2.5 text-[#16A34A]">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h4 className="text-base font-extrabold">Face Recognized Successfully</h4>
              </div>

              <div className="bg-white rounded-xl p-4 border border-[#22C55E]/30 space-y-1.5 text-sm">
                <p className="text-[#0F172A]">
                  <span className="text-xs font-semibold text-slate-500 block">Registered Student Name</span>
                  <strong className="text-base">{result.student?.name}</strong>
                </p>
                <p className="text-[#0F172A]">
                  <span className="text-xs font-semibold text-slate-500 block">Student ID</span>
                  <strong className="font-mono">{result.student?.student_id}</strong>
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">Match Confidence</span>
                  <span className="font-bold text-[#16A34A]">{result.confidence}%</span>
                </div>
                {result.attendance_detail && (
                  <p className="text-xs font-medium text-[#16A34A] pt-1">
                    {result.attendance_detail}
                  </p>
                )}
              </div>
            </div>
          )}

          {result && !result.recognized && result.detected && (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
              <div className="flex items-center gap-2.5 text-rose-700">
                <XCircle className="w-6 h-6 shrink-0" />
                <h4 className="text-base font-extrabold">Unknown Face</h4>
              </div>
              <p className="text-xs text-rose-700">
                The scanned face did not match any registered student embedding above the configured confidence threshold.
              </p>
              <p className="text-xs font-mono text-rose-600">
                Highest similarity score: {result.confidence ?? 0}%
              </p>
            </div>
          )}

          {result && !result.detected && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {result.message || 'No face detected in the camera viewport. Center your face and try again.'}
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-[#E5E7EB] text-[11px] text-slate-500">
          Real OpenCV embedding comparison against encrypted SQLite templates. No simulated or random matches.
        </div>
      </div>
    </div>
  );
}
