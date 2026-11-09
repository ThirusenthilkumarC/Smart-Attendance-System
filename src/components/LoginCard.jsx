import React, { useState } from 'react';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Check, 
  ShieldAlert, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ShieldCheck, 
  Settings2, 
  Camera, 
  LockKeyhole 
} from 'lucide-react';
import { authService } from '../services/authService';
import ForgotPasswordModal from './ForgotPasswordModal';
import ApiConfigModal from './ApiConfigModal';
import KioskFaceScanModal from './KioskFaceScanModal';

const CURRENT_YEAR = new Date().getFullYear();

export default function LoginCard({ onLoginSuccess }) {
  // Form fields with lazy state initialization from localStorage
  const [email, setEmail] = useState(() => {
    return localStorage.getItem('faceattend_remembered_email') || '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    return Boolean(localStorage.getItem('faceattend_remembered_email'));
  });
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminKey, setAdminKey] = useState('');

  // Validation & status
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);
  const [apiUrl, setApiUrl] = useState(() => authService.getApiUrl());

  // Modal triggers
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [showKioskModal, setShowKioskModal] = useState(false);

  // Validate form fields
  const validateForm = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      newErrors.email = 'Please enter a valid workplace email format.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    if (isAdminMode && adminKey && adminKey.length < 4) {
      newErrors.adminKey = 'Security key must be at least 4 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle Form Submission with Real Backend Integration
  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authService.login({
        email,
        password,
        role: isAdminMode ? 'admin' : 'operator',
        rememberMe,
      });

      setIsSubmitting(false);

      if (result.success) {
        // Legitimate backend authentication success
        setAlert({
          type: 'success',
          title: 'Authentication Successful',
          message: 'Welcome back! Redirecting to FaceAttend workspace...',
        });
        if (onLoginSuccess) {
          onLoginSuccess(result.user);
        }
      } else {
        // Real error from server or network
        if (result.isNetworkError) {
          setAlert({
            type: 'network_error',
            title: 'Authentication Service Offline',
            message: result.error,
            details: `Target Endpoint: ${apiUrl}`,
          });
        } else {
          setAlert({
            type: 'auth_error',
            title: 'Authentication Failed',
            message: result.error || 'Invalid email or password credentials.',
          });
        }
      }
    } catch (err) {
      setIsSubmitting(false);
      setAlert({
        type: 'auth_error',
        title: 'Connection Error',
        message: err.message || 'An unexpected error occurred during sign in.',
      });
    }
  };

  const handleFaceScanLogin = (employee) => {
    setAlert({
      type: 'success',
      title: 'Biometric Attendance Verified',
      message: `Verified match for ${employee.name} (${employee.id}) with ${employee.matchScore} confidence.`,
    });
    if (onLoginSuccess) {
      onLoginSuccess({
        email: `${employee.id.toLowerCase()}@faceattend.internal`,
        name: employee.name,
        role: 'operator',
        authMethod: 'biometric_face',
      });
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto p-6 sm:p-10 lg:p-14 bg-white flex flex-col justify-between min-h-full">
      {/* Top Bar / Role Mode Toggle */}
      <div className="flex items-center justify-between pb-6 border-b border-[#E5E7EB] mb-8">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
          <span className="text-xs font-semibold text-[#374151]">
            Secure Portal
          </span>
        </div>

        {/* Admin Login Option Toggle */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(false);
              setErrors({});
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
              !isAdminMode
                ? 'bg-white text-[#16A34A] shadow-xs border border-[#E5E7EB]'
                : 'text-[#9CA3AF] hover:text-[#374151]'
            }`}
          >
            Staff / Operator
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(true);
              setErrors({});
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
              isAdminMode
                ? 'bg-[#DCFCE7] text-[#16A34A] shadow-xs border border-[#22C55E]/30'
                : 'text-[#9CA3AF] hover:text-[#374151]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            Admin Login
          </button>
        </div>
      </div>

      {/* Main Login Card Content */}
      <div className="my-auto">
        {/* Card Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#374151] tracking-tight">
              {isAdminMode ? 'Administrator Sign In' : 'Welcome Back'}
            </h2>
            {isAdminMode && (
              <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16A34A] bg-[#DCFCE7] border border-[#22C55E]/30 rounded-full">
                Privileged Access
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-[#9CA3AF]">
            {isAdminMode
              ? 'Access administrative controls, terminal telemetry, and facial attendance logs.'
              : 'Enter your workplace credentials to manage daily attendance sessions.'}
          </p>
        </div>

        {/* Live Status Alert Display */}
        {alert && (
          <div
            className={`mb-6 p-4 rounded-2xl border text-xs sm:text-sm animate-in fade-in duration-200 ${
              alert.type === 'success'
                ? 'bg-[#DCFCE7] text-[#16A34A] border-[#22C55E]/40'
                : alert.type === 'network_error'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
            role="alert"
          >
            <div className="flex items-start gap-3">
              {alert.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
              ) : alert.type === 'network_error' ? (
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-bold">{alert.title}</p>
                <p className="mt-0.5 opacity-90 leading-relaxed">{alert.message}</p>
                {alert.details && (
                  <p className="mt-1.5 text-[11px] font-mono opacity-80 break-all bg-white/70 p-1.5 rounded-lg border border-[#E5E7EB]">
                    {alert.details}
                  </p>
                )}
                {alert.type === 'network_error' && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowApiModal(true)}
                      className="text-xs font-semibold underline hover:no-underline text-amber-900 flex items-center gap-1 cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      Configure Backend API Endpoint
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Email Address Input */}
          <div>
            <label 
              htmlFor="email-address" 
              className="block text-xs font-semibold text-[#374151] mb-2 uppercase tracking-wide"
            >
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                }}
                placeholder={isAdminMode ? 'admin@faceattend.com' : 'employee@organization.com'}
                className={`w-full pl-10 pr-4 py-3 text-sm bg-white border rounded-xl text-[#374151] placeholder-[#9CA3AF] transition-all duration-200 focus:outline-none ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                    : 'border-[#E5E7EB] hover:border-gray-300 focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7]'
                }`}
              />
            </div>
            {errors.email && (
              <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.email}
              </p>
            )}
          </div>

          {/* Password Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label 
                htmlFor="password-field" 
                className="block text-xs font-semibold text-[#374151] uppercase tracking-wide"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-semibold text-[#16A34A] hover:text-[#22C55E] hover:underline transition-colors cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password-field"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                }}
                placeholder="••••••••••••"
                className={`w-full pl-10 pr-11 py-3 text-sm bg-white border rounded-xl text-[#374151] placeholder-[#9CA3AF] transition-all duration-200 focus:outline-none ${
                  errors.password
                    ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                    : 'border-[#E5E7EB] hover:border-gray-300 focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7]'
                }`}
              />
              {/* Show / Hide Password Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#374151] transition-colors focus:outline-none cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.password}
              </p>
            )}
          </div>

          {/* Optional Admin Security Token in Admin Mode */}
          {isAdminMode && (
            <div className="animate-in fade-in duration-200">
              <label 
                htmlFor="admin-token" 
                className="block text-xs font-semibold text-[#374151] mb-2 uppercase tracking-wide"
              >
                Admin Security Token / PIN (Optional)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                  <LockKeyhole className="w-4 h-4" />
                </div>
                <input
                  id="admin-token"
                  name="adminKey"
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Terminal Master Token (if 2FA enforced)"
                  className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#374151] placeholder-[#9CA3AF] focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
                />
              </div>
            </div>
          )}

          {/* Remember Me Checkbox & Fast Access */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2.5 cursor-pointer select-none group">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  id="remember-me"
                  name="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-4 h-4 bg-white border border-[#E5E7EB] rounded peer-checked:bg-[#22C55E] peer-checked:border-[#22C55E] transition-all duration-150 flex items-center justify-center group-hover:border-[#22C55E]">
                  {rememberMe && <Check className="w-3 h-3 text-white stroke-[3]" />}
                </div>
              </div>
              <span className="text-xs font-medium text-[#374151] group-hover:text-[#16A34A] transition-colors">
                Remember Me
              </span>
            </label>

            <span className="text-[11px] text-[#9CA3AF] hidden sm:inline">
              Session secured for 30 days
            </span>
          </div>

          {/* Green Sign In Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#22C55E] hover:bg-[#16A34A] active:scale-[0.99] shadow-md shadow-[#22C55E]/25 hover:shadow-lg hover:shadow-[#22C55E]/30 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-75 disabled:pointer-events-none cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating Securely...</span>
              </>
            ) : (
              <>
                <span>{isAdminMode ? 'Authenticate Administrator' : 'Sign In to FaceAttend'}</span>
                <ArrowRight className="w-4 h-4 stroke-[2.2]" />
              </>
            )}
          </button>

          {/* Biometric Quick Kiosk Scan Alternative */}
          <div className="pt-2">
            <div className="relative flex py-2 items-center">
              <div className="grow border-t border-[#E5E7EB]" />
              <span className="shrink mx-3 text-xs uppercase font-semibold text-[#9CA3AF] tracking-wider">
                Or Verify With
              </span>
              <div className="grow border-t border-[#E5E7EB]" />
            </div>

            <button
              type="button"
              onClick={() => setShowKioskModal(true)}
              className="w-full mt-1.5 py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold text-[#374151] bg-white border border-[#E5E7EB] hover:border-[#22C55E] hover:bg-[#DCFCE7]/20 transition-all duration-200 flex items-center justify-center gap-2 group shadow-2xs cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#16A34A] group-hover:scale-110 transition-transform" />
              <span>Touchless Face Recognition Check-In</span>
            </button>
          </div>
        </form>
      </div>

      {/* Professional Footer */}
      <div className="pt-8 mt-8 border-t border-[#E5E7EB]">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9CA3AF]">
          {/* Security Indicator */}
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span className="font-medium text-[#374151]">256-Bit SSL Encrypted</span>
            <span>·</span>
            <span>SOC2 Type II</span>
          </div>

          {/* Quick API Config & System Health Status */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowApiModal(true)}
              className="text-[#9CA3AF] hover:text-[#374151] transition-colors flex items-center gap-1 font-medium cursor-pointer"
              title="Configure Backend API endpoint"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>API Settings</span>
            </button>
            <span>·</span>
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]"></span>
              </span>
              <span className="text-[#374151] font-medium">All Terminals Online</span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9CA3AF]">
          <p>© {CURRENT_YEAR} FaceAttend Technologies. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-[#374151] hover:underline">
              Biometric Privacy
            </a>
            <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-[#374151] hover:underline">
              Terms
            </a>
            <a href="#support" onClick={(e) => e.preventDefault()} className="hover:text-[#374151] hover:underline">
              Help Desk
            </a>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        defaultEmail={email}
      />

      <ApiConfigModal
        isOpen={showApiModal}
        onClose={() => setShowApiModal(false)}
        onUrlUpdated={(newUrl) => setApiUrl(newUrl)}
      />

      <KioskFaceScanModal
        isOpen={showKioskModal}
        onClose={() => setShowKioskModal(false)}
        onFaceVerified={handleFaceScanLogin}
      />
    </div>
  );
}
