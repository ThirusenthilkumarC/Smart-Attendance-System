import React, { useState, useEffect } from 'react';
import {
  Settings,
  Camera,
  Save,
  Server,
  Shield,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { authService } from '../../services/authService';
import { faceService } from '../../services/faceService';

export default function SettingsView({ isAdminAuthorized, onRequireAuth }) {
  const [matchThreshold, setMatchThreshold] = useState(65);
  const [lateTime, setLateTime] = useState('09:15');
  const [imageRetentionEnabled, setImageRetentionEnabled] = useState(true);
  const [apiUrl, setApiUrl] = useState(() => authService.getApiUrl());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    faceService
      .getSettings()
      .then((res) => {
        if (res?.settings) {
          setMatchThreshold(Math.round((res.settings.min_confidence ?? 0.65) * 100));
          setLateTime(res.settings.late_time || '09:15');
          setImageRetentionEnabled(Boolean(res.settings.image_retention_enabled));
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    authService.setApiUrl(apiUrl);

    if (!isAdminAuthorized) {
      onRequireAuth('Administrator sign-in is required to update system biometric settings.');
      return;
    }

    setSaving(true);
    try {
      await faceService.updateSettings({
        min_confidence: Number((matchThreshold / 100).toFixed(2)),
        late_time: lateTime,
        image_retention_enabled: imageRetentionEnabled,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onRequireAuth('Administrator sign-in is required to save system settings.');
      }
      setError(err.message || 'Failed to update settings on backend.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">System Settings &amp; Biometric Privacy</h2>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Configure facial recognition match thresholds, image retention policy, and backend synchronization
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {saved && (
        <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#22C55E]/40 text-xs text-[#16A34A] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Settings saved to SQLite successfully.</span>
        </div>
      )}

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
                min="50"
                max="95"
                value={matchThreshold}
                onChange={(e) => setMatchThreshold(Number(e.target.value))}
                className="w-full accent-[#22C55E]"
              />
              <span className="text-[11px] text-slate-400">
                Recommended 65%–75% for multi-angle OpenCV cosine similarity matching
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Late Arrival Cutoff Time ({lateTime})
              </label>
              <input
                type="time"
                value={lateTime}
                onChange={(e) => setLateTime(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-[#E5E7EB] rounded-xl focus:bg-white focus:outline-none focus:border-[#22C55E]"
              />
              <span className="text-[11px] text-slate-400">
                Check-ins after this time are marked as &apos;Late&apos;
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" />
              <div>
                <span className="text-sm font-bold text-[#0F172A] block">
                  Retain Captured Face Image in Protected Storage
                </span>
                <span className="text-xs text-slate-400">
                  When enabled, the primary cropped face photo is stored in a protected backend folder. When disabled, only encrypted SQLite embeddings are stored.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setImageRetentionEnabled(!imageRetentionEnabled)}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                imageRetentionEnabled ? 'bg-[#22C55E]' : 'bg-slate-300'
              }`}
              aria-label="Toggle face image retention"
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                  imageRetentionEnabled ? 'left-7' : 'left-1'
                }`}
              />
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
              Attendance API Login URL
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
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-sm cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saved ? 'Settings Saved!' : 'Save System Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
