import React, { useState } from 'react';
import { 
  ScanFace, 
  Cpu
} from 'lucide-react';
import BiometricIllustration from '../BiometricIllustration';

export default function FaceRecognitionView() {
  const [activeTerminal, setActiveTerminal] = useState('TERMINAL_01');

  const terminals = [
    { id: 'TERMINAL_01', name: 'Main Campus Entrance - Terminal A', status: 'Online', fps: '30 FPS', latency: '180ms', matchRate: '99.8%' },
    { id: 'TERMINAL_02', name: 'Science Block - Terminal B', status: 'Online', fps: '28 FPS', latency: '210ms', matchRate: '99.5%' },
    { id: 'TERMINAL_03', name: 'Engineering Block - Gate 1', status: 'Online', fps: '30 FPS', latency: '165ms', matchRate: '99.9%' },
    { id: 'TERMINAL_04', name: 'Library & Auditorium Gate', status: 'Standby', fps: '0 FPS', latency: '—', matchRate: '99.7%' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <ScanFace className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Face Recognition Terminals & Telemetry</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time optical feed, 3D anti-spoofing engine, and hardware edge nodes
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-[#DCFCE7] text-[#16A34A] text-xs font-bold flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] animate-ping" />
            3 Terminals Active
          </span>
        </div>
      </div>

      {/* Grid: Live Feed Simulation + Terminal Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Terminal Live Biometric Feed */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5E7EB]">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Live Biometric Viewport</span>
              <p className="text-sm font-bold text-[#0F172A]">AI Landmark Target Lock</p>
            </div>
            <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded">
              ISO/IEC 19794-5
            </span>
          </div>

          <div className="py-4 flex justify-center">
            <BiometricIllustration />
          </div>

          <div className="pt-4 mt-2 border-t border-[#E5E7EB] grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block text-[10px]">Liveness</span>
              <span className="font-bold text-[#16A34A]">3D Verified</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block text-[10px]">Processing</span>
              <span className="font-bold text-[#0F172A]">Edge Neural v4</span>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block text-[10px]">Confidence</span>
              <span className="font-bold text-[#16A34A]">99.8% Match</span>
            </div>
          </div>
        </div>

        {/* Terminals List */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
              Registered Biometric Terminals
            </h3>
            <div className="space-y-3">
              {terminals.map((term) => (
                <div
                  key={term.id}
                  onClick={() => setActiveTerminal(term.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    activeTerminal === term.id
                      ? 'border-[#22C55E] bg-[#DCFCE7]/20 shadow-xs'
                      : 'border-[#E5E7EB] bg-slate-50 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-bold text-[#0F172A]">{term.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      term.status === 'Online'
                        ? 'bg-[#DCFCE7] text-[#16A34A]'
                        : 'bg-slate-200 text-slate-600'
                    }`}>
                      {term.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                    <span>Frame: {term.fps}</span>
                    <span>Ping: {term.latency}</span>
                    <span className="text-[#16A34A] font-semibold">{term.matchRate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-[#DCFCE7]/50 border border-[#22C55E]/30 text-xs text-slate-600 flex items-start gap-2.5">
            <Cpu className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
            <p>
              Hardware acceleration active on 3 edge nodes. Real-time encryption secures captured biometric hashes before database sync.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
