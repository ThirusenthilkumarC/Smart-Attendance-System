import React, { useState, useEffect } from 'react';
import { settingsService } from '../services/settingsService';
import { 
  Settings, 
  Camera, 
  Clock, 
  Lock, 
  Building2, 
  ShieldCheck, 
  Save, 
  CheckCircle2, 
  LogOut,
  Loader2
} from 'lucide-react';

export default function SettingsPage({ onLogout }) {
  const [settings, setSettings] = useState({
    institution_name: 'FaceAttend Enterprise University',
    late_threshold: '09:00',
    match_threshold: 70.0,
    anti_spoofing: true,
    camera_device_id: 'default',
  });

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [statusMsg, setStatusMsg] = useState(null);
  const [pwStatusMsg, setPwStatusMsg] = useState(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await settingsService.getSettings();
        if (res.success && res.settings) {
          setSettings(res.settings);
        }
      } catch (err) {
        console.error('Failed to load settings from database:', err);
      }
    }
    loadSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setStatusMsg(null);
    try {
      const res = await settingsService.updateSettings(settings);
      if (res.success) {
        setStatusMsg({ type: 'success', text: 'System configuration saved to database successfully.' });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update settings.' });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwStatusMsg(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwStatusMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPwStatusMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }

    setIsChangingPw(true);
    try {
      const res = await settingsService.changePassword(
        passwordForm.oldPassword,
        passwordForm.newPassword
      );
      if (res.success) {
        setPwStatusMsg({ type: 'success', text: 'Admin password updated successfully.' });
        setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      setPwStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to change password.' });
    } finally {
      setIsChangingPw(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              System Settings & Configuration
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage attendance policies, camera thresholds, institution profile, and administrative security.
          </p>
        </div>

        <button
          onClick={onLogout}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        {statusMsg && (
          <div className={`p-4 rounded-2xl flex items-center gap-2.5 text-xs sm:text-sm ${
            statusMsg.type === 'success'
              ? 'bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}>
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* 1. Institution & Campus Details */}
        <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB]">
            <Building2 className="w-5 h-5 text-[#16A34A]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A]">
              Institution & Campus Setup
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
              Institution / Campus Name
            </label>
            <input
              type="text"
              required
              value={settings.institution_name}
              onChange={(e) => setSettings({ ...settings, institution_name: e.target.value })}
              className="w-full p-3 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#22C55E]"
            />
          </div>
        </div>

        {/* 2. Biometric & Camera Settings */}
        <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB]">
            <Camera className="w-5 h-5 text-[#16A34A]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A]">
              Facial Recognition & Attendance Policies
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
            {/* Match Threshold */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#0F172A] uppercase tracking-wide">
                  Recognition Match Threshold
                </label>
                <span className="text-xs font-bold text-[#16A34A] font-mono">
                  {settings.match_threshold}%
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="95"
                step="1"
                value={settings.match_threshold}
                onChange={(e) => setSettings({ ...settings, match_threshold: parseFloat(e.target.value) })}
                className="w-full accent-[#22C55E] cursor-pointer"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Cosine similarity threshold for OpenCV facial landmark verification (Recommended: 65% - 75%).
              </p>
            </div>

            {/* Late Arrival Threshold */}
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                Late Arrival Threshold Time (24-Hour)
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="time"
                  required
                  value={settings.late_threshold}
                  onChange={(e) => setSettings({ ...settings, late_threshold: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#22C55E] cursor-pointer font-mono font-bold"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Students checking in after this hour will automatically be marked as "Late".
              </p>
            </div>
          </div>

          {/* Anti-spoofing toggle */}
          <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-[#0F172A] block">3D Anti-Spoofing & Liveness Filter</span>
              <span className="text-xs text-slate-400">Verifies natural facial depth against static printed photos and replay screens.</span>
            </div>
            <button
              type="button"
              onClick={() => setSettings({ ...settings, anti_spoofing: !settings.anti_spoofing })}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                settings.anti_spoofing ? 'bg-[#22C55E]' : 'bg-slate-300'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                settings.anti_spoofing ? 'left-7' : 'left-1'
              }`} />
            </button>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all cursor-pointer"
            >
              {isSavingSettings ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Attendance Policy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* 3. Admin Password Change */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB]">
          <Lock className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A]">
            Administrative Credentials
          </h3>
        </div>

        {pwStatusMsg && (
          <div className={`p-4 rounded-2xl flex items-center gap-2.5 text-xs sm:text-sm ${
            pwStatusMsg.type === 'success'
              ? 'bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}>
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{pwStatusMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                placeholder="••••••••"
                className="w-full p-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                New Password
              </label>
              <input
                type="password"
                required
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder="Min 6 characters"
                className="w-full p-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5 uppercase tracking-wide">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="••••••••"
                className="w-full p-2.5 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isChangingPw}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all cursor-pointer"
            >
              {isChangingPw ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Update Admin Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
