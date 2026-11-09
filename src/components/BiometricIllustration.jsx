import React from 'react';
import { CheckCircle2, ShieldCheck, Cpu, Zap, Activity } from 'lucide-react';

export default function BiometricIllustration() {
  return (
    <div className="relative w-full max-w-md mx-auto flex flex-col items-center select-none">
      {/* Subtle emerald ambient aura */}
      <div 
        className="absolute -top-10 -left-10 w-72 h-72 bg-[#DCFCE7]/60 rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div 
        className="absolute -bottom-8 -right-8 w-64 h-64 bg-[#22C55E]/10 rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* Main Biometric Viewport Card */}
      <div className="relative w-full bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_12px_40px_rgba(0,0,0,0.06)] p-6 overflow-hidden">
        {/* Subtle decorative dot grid background */}
        <div 
          className="absolute inset-0 opacity-[0.45] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#22C55E 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
          aria-hidden="true"
        />

        {/* Viewport Header */}
        <div className="relative flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C55E]"></span>
            </span>
            <span className="text-xs font-semibold tracking-wider uppercase text-[#374151]">
              Live Terminal Feed
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#DCFCE7] text-[#16A34A] rounded-full text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Anti-Spoofing 3D</span>
          </div>
        </div>

        {/* Biometric Scanning Area */}
        <div className="relative my-6 aspect-square max-w-[280px] mx-auto rounded-2xl bg-gradient-to-b from-white to-[#DCFCE7]/20 border border-[#E5E7EB] flex items-center justify-center overflow-hidden">
          {/* Animated Scanning Beam */}
          <div 
            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent shadow-[0_0_12px_#22C55E] z-20 animate-scan-line"
            aria-hidden="true"
          />

          {/* Viewfinder Target Corner Brackets */}
          <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-[#22C55E] rounded-tl-sm pointer-events-none z-10" />
          <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-[#22C55E] rounded-tr-sm pointer-events-none z-10" />
          <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-[#22C55E] rounded-bl-sm pointer-events-none z-10" />
          <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-[#22C55E] rounded-br-sm pointer-events-none z-10" />

          {/* Face Mesh Landmark SVG */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            <svg
              className="w-44 h-44 text-[#374151]"
              viewBox="0 0 160 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Head Outline Silhouette */}
              <path
                d="M80 20C55 20 40 40 40 70C40 98 52 120 72 134C76 136.5 84 136.5 88 134C108 120 120 98 120 70C120 40 105 20 80 20Z"
                stroke="#E5E7EB"
                strokeWidth="2"
                strokeDasharray="4 3"
              />

              {/* Facial Geometry Polygon Mesh */}
              {/* Forehead mesh */}
              <polygon points="80,32 60,48 100,48" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.4" fill="none" />
              {/* Eye bridge */}
              <polygon points="60,48 80,62 100,48" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.5" fill="#DCFCE7" fillOpacity="0.15" />
              {/* Left Eye & Cheek */}
              <polygon points="52,66 68,66 60,82" stroke="#22C55E" strokeWidth="1.5" strokeOpacity="0.7" fill="#DCFCE7" fillOpacity="0.3" />
              {/* Right Eye & Cheek */}
              <polygon points="92,66 108,66 100,82" stroke="#22C55E" strokeWidth="1.5" strokeOpacity="0.7" fill="#DCFCE7" fillOpacity="0.3" />
              {/* Nose Bridge & Apex */}
              <polygon points="80,62 74,90 86,90" stroke="#16A34A" strokeWidth="1.5" strokeOpacity="0.8" fill="#22C55E" fillOpacity="0.1" />
              {/* Mouth & Philtrum */}
              <polygon points="74,90 86,90 80,104" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
              <polygon points="70,106 90,106 80,118" stroke="#16A34A" strokeWidth="1.5" strokeOpacity="0.6" fill="#DCFCE7" fillOpacity="0.3" />
              {/* Jawline & Chin Structure */}
              <line x1="60" y1="82" x2="70" y2="106" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.4" />
              <line x1="100" y1="82" x2="90" y2="106" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.4" />
              <line x1="70" y1="106" x2="80" y2="128" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.4" />
              <line x1="90" y1="106" x2="80" y2="128" stroke="#22C55E" strokeWidth="1.2" strokeOpacity="0.4" />

              {/* Key Landmark Tracking Dots */}
              <circle cx="60" cy="66" r="3" fill="#22C55E" />
              <circle cx="100" cy="66" r="3" fill="#22C55E" />
              <circle cx="80" cy="88" r="2.5" fill="#16A34A" />
              <circle cx="70" cy="106" r="2" fill="#22C55E" />
              <circle cx="90" cy="106" r="2" fill="#22C55E" />
              <circle cx="80" cy="128" r="2.5" fill="#22C55E" />
              <circle cx="80" cy="32" r="2" fill="#22C55E" />
            </svg>

            {/* Target verification tag */}
            <div className="absolute -bottom-2 px-3 py-1 bg-white border border-[#22C55E] rounded-full shadow-sm flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
              <span className="text-[11px] font-bold text-[#16A34A] tracking-tight">
                MATCH CONFIRMED · 99.8%
              </span>
            </div>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#9CA3AF] font-medium leading-tight">Latency</p>
              <p className="text-xs font-bold text-[#374151]">&lt; 300ms Log</p>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#9CA3AF] font-medium leading-tight">Sync Health</p>
              <p className="text-xs font-bold text-[#374151]">Multi-Terminal</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Mini Badge Bottom Left */}
      <div className="hidden sm:flex items-center gap-2.5 absolute -bottom-4 -left-3 bg-white px-3.5 py-2 rounded-xl border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.06)] animate-float-soft">
        <div className="w-2 h-2 rounded-full bg-[#22C55E]" />
        <span className="text-xs font-medium text-[#374151]">
          Touchless Face Attendance
        </span>
      </div>

      {/* Floating Mini Badge Bottom Right */}
      <div 
        className="hidden sm:flex items-center gap-2.5 absolute -top-4 -right-3 bg-white px-3.5 py-2 rounded-xl border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
        style={{ animation: 'floatSoft 4s ease-in-out infinite 2s' }}
      >
        <Cpu className="w-3.5 h-3.5 text-[#16A34A]" />
        <span className="text-xs font-semibold text-[#16A34A]">
          Edge AI Verified
        </span>
      </div>
    </div>
  );
}
