import React, { useState } from 'react';
import { X, Server, CheckCircle2, AlertTriangle, RefreshCw, Globe, Key } from 'lucide-react';
import { authService } from '../services/authService';

export default function ApiConfigModal({ isOpen, onClose, onUrlUpdated }) {
  const [apiUrl, setApiUrl] = useState(authService.getApiUrl());
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    authService.setApiUrl(apiUrl);
    setSavedSuccess(true);
    if (onUrlUpdated) onUrlUpdated(apiUrl);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);

    // Temporarily test the entered URL
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      
      const response = await fetch(apiUrl, {
        method: 'OPTIONS',
        signal: controller.signal,
      }).catch(async () => {
        return await fetch(apiUrl, { method: 'GET', signal: controller.signal });
      });

      clearTimeout(timeoutId);
      setTestResult({
        success: true,
        message: `Endpoint responded with status ${response.status}. Server is active!`,
      });
    } catch (err) {
      setTestResult({
        success: false,
        message: `Unable to connect: ${err.message}. Make sure your backend API server is running with CORS enabled.`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleResetDefault = () => {
    authService.setApiUrl('');
    const def = authService.getApiUrl();
    setApiUrl(def);
    if (onUrlUpdated) onUrlUpdated(def);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E5E7EB]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-config-title"
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-[#9CA3AF] hover:text-[#374151] hover:bg-[#F3F4F6] transition-colors"
          aria-label="Close API configuration"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h2 id="api-config-title" className="text-xl font-bold text-[#374151]">
              Backend Authentication API
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Configure endpoint for live face attendance authentication
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5 uppercase tracking-wide">
              Auth Endpoint URL
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                required
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:5000/api/auth/login"
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-mono bg-white border border-[#E5E7EB] rounded-xl text-[#374151] placeholder-[#9CA3AF] focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#9CA3AF]">
              Default: <code className="text-[#16A34A] bg-[#DCFCE7]/60 px-1 py-0.5 rounded">http://localhost:5000/api/auth/login</code>
            </p>
          </div>

          {/* Test connection result display */}
          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                testResult.success
                  ? 'bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#22C55E] mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              )}
              <span className="leading-relaxed">{testResult.message}</span>
            </div>
          )}

          {/* Payload schema reference */}
          <div className="p-3 bg-[#F9FAFB] rounded-xl border border-[#E5E7EB] text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-[#374151] mb-1.5">
              <Key className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Expected POST Request Schema:</span>
            </div>
            <pre className="text-[11px] font-mono text-[#374151] bg-white p-2 rounded-lg border border-[#E5E7EB] overflow-x-auto">
{`{
  "email": "user@faceattend.com",
  "password": "string",
  "role": "operator" | "admin"
}`}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="py-2 px-3 rounded-xl text-xs font-semibold text-[#374151] bg-[#F3F4F6] hover:bg-[#E5E7EB] transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                {isTesting ? 'Testing...' : 'Test Connection'}
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="py-2 px-3 rounded-xl text-xs font-medium text-[#9CA3AF] hover:text-[#374151] transition-colors"
              >
                Reset Default
              </button>
            </div>

            <button
              type="submit"
              className="py-2.5 px-5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all"
            >
              {savedSuccess ? 'Saved!' : 'Save Endpoint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
