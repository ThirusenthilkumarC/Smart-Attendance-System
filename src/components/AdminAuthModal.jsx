import React, { useState } from 'react';
import { X, ShieldCheck, Mail, Lock, Loader2, AlertCircle } from 'lucide-react';
import { authService } from '../services/authService';

export default function AdminAuthModal({ isOpen, onClose, onAuthenticated, reason }) {
  const [emailOrUsername, setEmailOrUsername] = useState('admin@faceattend.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!emailOrUsername.trim() || !password) {
      setError('Administrator email/username and password are required.');
      return;
    }

    setLoading(true);
    const result = await authService.login({
      email: emailOrUsername.trim(),
      password,
      role: 'admin',
      rememberMe: false,
    });
    setLoading(false);

    if (result.success) {
      setPassword('');
      if (onAuthenticated) onAuthenticated(result.user);
      onClose();
    } else {
      setError(result.error || 'Authentication failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div
        className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 border border-[#E5E7EB] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-auth-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 id="admin-auth-title" className="text-lg font-bold text-[#0F172A]">
              Administrator Authorization
            </h3>
            <p className="text-xs text-slate-500">
              {reason || 'Sign in as an authorized administrator to register or delete biometric data.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Admin Email or Username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="admin@faceattend.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Admin Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            <span>{loading ? 'Verifying...' : 'Authorize Session'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
