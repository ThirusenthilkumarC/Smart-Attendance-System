import React, { useState } from 'react';
import { 
  Settings, 
  Camera, 
  Save, 
  Server
} from 'lucide-react';
import { authService } from '../../services/authService';

export default function SettingsView() {
  const [matchThreshold, setMatchThreshold] = useState(90);
  const [lateThreshold, setLateThreshold] = useState(15);
  const [antiSpoofing, setAntiSpoofing] = useState(true);
  const [apiUrl, setApiUrl] = useState(() => authService.getApiUrl());
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    authService.setApiUrl(apiUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">System Settings & Terminal Calibration</h2>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Configure facial recognition algorithm parameters, grace periods, and backend synchronization
        </p>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Biometric Parameters */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#16A34A]" />
            Biometric Recognition Parameters
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Minimum Match Confidence Threshold ({matchThreshold}%)
              </label>
              <input
                type="range"
                min="75"
                max="99"
                value={matchThreshold}
                onChange={(e) => setMatchThreshold(Number(e.target.value))}
                className="w-full accent-[#22C55E]"
              />
              <span className="text-[11px] text-slate-400">
                Recommended 90% or above for high-security campus gates
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Late Arrival Grace Period ({lateThreshold} Minutes)
              </label>
              <input
                type="range"
                min="5"
                max="45"
                step="5"
                value={lateThreshold}
                onChange={(e) => setLateThreshold(Number(e.target.value))}
                className="w-full accent-[#22C55E]"
              />
              <span className="text-[11px] text-slate-400">
                Arrivals after this grace window will be classified as 'Late'
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-[#0F172A] block">Enforce 3D Anti-Spoofing</span>
              <span className="text-xs text-slate-400">Blocks digital photo and video playback spoof attacks</span>
            </div>
            <button
              type="button"
              onClick={() => setAntiSpoofing(!antiSpoofing)}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                antiSpoofing ? 'bg-[#22C55E]' : 'bg-slate-300'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                antiSpoofing ? 'left-7' : 'left-1'
              }`} />
            </button>
          </div>
        </div>

        {/* Backend API Configuration */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-2">
            <Server className="w-4 h-4 text-[#16A34A]" />
            Backend Sync Endpoint
          </h3>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Attendance API Base URL
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="http://localhost:5000/api/auth/login"
              className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saved ? 'Settings Saved!' : 'Save System Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
