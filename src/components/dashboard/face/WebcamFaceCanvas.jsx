import React, { useEffect, useRef } from 'react';
import { Camera, AlertCircle } from 'lucide-react';

/**
 * Reusable live webcam viewport with Emerald Green face detection frame
 * and real-time OpenCV bounding box overlay.
 */
export default function WebcamFaceCanvas({
  videoRef,
  streamActive,
  cameraError,
  detectedBbox,
  frameSize,
  faceDetected,
  isScanning,
  statusBadge,
  overlayTopText,
  children,
}) {
  const overlayCanvasRef = useRef(null);

  // Draw OpenCV face detection bounding box onto transparent overlay canvas
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    if (!streamActive || !detectedBbox || !frameSize?.width || !frameSize?.height) {
      return;
    }

    const [bx, by, bw, bh] = detectedBbox;
    const scaleX = cw / frameSize.width;
    const scaleY = ch / frameSize.height;

    // Mirror X coordinate because webcam preview video is CSS horizontally mirrored (-scale-x-100)
    const mirroredX = cw - (bx + bw) * scaleX;
    const drawY = by * scaleY;
    const drawW = bw * scaleX;
    const drawH = bh * scaleY;

    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(34, 197, 94, 0.55)';
    ctx.shadowBlur = 10;
    ctx.strokeRect(mirroredX, drawY, drawW, drawH);

    // Corner accents
    const corner = Math.min(18, drawW * 0.2, drawH * 0.2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(mirroredX, drawY + corner);
    ctx.lineTo(mirroredX, drawY);
    ctx.lineTo(mirroredX + corner, drawY);
    // Top-right
    ctx.moveTo(mirroredX + drawW - corner, drawY);
    ctx.lineTo(mirroredX + drawW, drawY);
    ctx.lineTo(mirroredX + drawW, drawY + corner);
    // Bottom-left
    ctx.moveTo(mirroredX, drawY + drawH - corner);
    ctx.lineTo(mirroredX, drawY + drawH);
    ctx.lineTo(mirroredX + corner, drawY + drawH);
    // Bottom-right
    ctx.moveTo(mirroredX + drawW - corner, drawY + drawH);
    ctx.lineTo(mirroredX + drawW, drawY + drawH);
    ctx.lineTo(mirroredX + drawW, drawY + drawH - corner);
    ctx.stroke();
  }, [detectedBbox, frameSize, streamActive]);

  return (
    <div className="relative aspect-4/3 w-full bg-slate-900 rounded-2xl overflow-hidden border-2 border-[#E5E7EB] flex items-center justify-center">
      {streamActive ? (
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="w-full h-full object-cover transform scale-x-[-1]"
        />
      ) : (
        <div className="text-center p-6 text-white flex flex-col items-center max-w-sm">
          {cameraError ? (
            <>
              <AlertCircle className="w-11 h-11 text-rose-400 mb-3" />
              <p className="text-sm font-semibold text-white mb-1">Camera Unavailable</p>
              <p className="text-xs text-slate-300 leading-relaxed">{cameraError}</p>
            </>
          ) : (
            <>
              <Camera className="w-12 h-12 text-[#22C55E] mb-3 stroke-[1.5]" />
              <p className="text-sm font-semibold text-white mb-1">Webcam Ready</p>
              <p className="text-xs text-slate-300">
                Click the start button below to open your webcam and position your face inside the detection frame.
              </p>
            </>
          )}
        </div>
      )}

      {/* Real-time OpenCV Bounding Box Canvas */}
      <canvas
        ref={overlayCanvasRef}
        width={640}
        height={480}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Face Detection Guide Frame Overlay */}
      {streamActive && (
        <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border ${
                faceDetected
                  ? 'bg-[#DCFCE7]/90 text-[#16A34A] border-[#22C55E]'
                  : 'bg-slate-900/75 text-amber-300 border-amber-400/50'
              }`}
            >
              {statusBadge || (faceDetected ? 'Face Detected' : 'Searching for face...')}
            </span>

            {overlayTopText && (
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-900/75 text-white border border-white/15 backdrop-blur-md">
                {overlayTopText}
              </span>
            )}
          </div>

          {/* Center oval face detection frame */}
          <div className="flex-1 flex items-center justify-center">
            <div
              className={`w-48 h-60 sm:w-56 sm:h-68 rounded-[46%] border-2 border-dashed transition-colors duration-300 ${
                faceDetected
                  ? 'border-[#22C55E] shadow-[0_0_25px_rgba(34,197,94,0.35)]'
                  : 'border-white/50'
              }`}
            />
          </div>

          {/* Corner brackets */}
          <div className="flex justify-between">
            <div className="w-6 h-6 border-b-2 border-l-2 border-[#22C55E] rounded-bl" />
            <div className="w-6 h-6 border-b-2 border-r-2 border-[#22C55E] rounded-br" />
          </div>

          {isScanning && (
            <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent shadow-[0_0_15px_#22C55E] animate-scan-line" />
          )}
        </div>
      )}

      {children}
    </div>
  );
}
