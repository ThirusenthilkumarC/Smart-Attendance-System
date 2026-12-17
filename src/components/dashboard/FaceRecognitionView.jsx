import React, { useState, useEffect, useCallback } from 'react';
import { ScanFace, UserPlus, Sparkles, ClipboardCheck, ShieldCheck, ShieldAlert } from 'lucide-react';
import FaceScanRegistrationPanel from './face/FaceScanRegistrationPanel';
import LiveFaceRecognitionPanel from './face/LiveFaceRecognitionPanel';
import FaceRegistrationStatusPanel from './face/FaceRegistrationStatusPanel';
import { faceService } from '../../services/faceService';

export default function FaceRecognitionView({
  isAdminAuthorized,
  authorizedUser,
  onRequireAuth,
  initialSubTab = 'scan',
  prefillStudent = null,
  onClearPrefill,
}) {
  const [subTab, setSubTab] = useState(prefillStudent ? 'scan' : initialSubTab);
  const [statuses, setStatuses] = useState([]);
  const [loadingStatuses, setLoadingStatuses] = useState(false);
  const [imageRetentionEnabled, setImageRetentionEnabled] = useState(true);
  const [localPrefill, setLocalPrefill] = useState(prefillStudent);

  const loadStatusesAndSettings = useCallback(async () => {
    setLoadingStatuses(true);
    try {
      const [statusRes, settingsRes] = await Promise.all([
        faceService.getAllFaceStatuses(),
        faceService.getSettings().catch(() => null),
      ]);
      setStatuses(statusRes.statuses || []);
      if (settingsRes?.settings) {
        setImageRetentionEnabled(Boolean(settingsRes.settings.image_retention_enabled));
      }
    } catch {
      // Backend offline or unreachable
    } finally {
      setLoadingStatuses(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      faceService.getAllFaceStatuses(),
      faceService.getSettings().catch(() => null),
    ])
      .then(([statusRes, settingsRes]) => {
        if (!active) return;
        setStatuses(statusRes.statuses || []);
        if (settingsRes?.settings) {
          setImageRetentionEnabled(Boolean(settingsRes.settings.image_retention_enabled));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleRescanStudent = (student) => {
    setLocalPrefill(student);
    setSubTab('scan');
  };

  const tabs = [
    { id: 'scan', label: 'Face Scan & Registration', icon: UserPlus },
    { id: 'recognize', label: 'Face Recognition', icon: Sparkles },
    { id: 'status', label: 'Registration Status', icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <ScanFace className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Face Scan, Registration &amp; Recognition
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Live OpenCV face detection, multi-angle enrollment, encrypted SQLite storage, and real-time verification
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdminAuthorized ? (
            <span className="px-3 py-1.5 rounded-xl bg-[#DCFCE7] text-[#16A34A] text-xs font-bold flex items-center gap-1.5 border border-[#22C55E]/30">
              <ShieldCheck className="w-4 h-4" />
              <span>Authorized: {authorizedUser?.name || authorizedUser?.username || 'Admin'}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onRequireAuth('Sign in as an authorized administrator to register or delete biometric data.')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Sign In as Admin</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-[#E5E7EB] shadow-xs w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                active
                  ? 'bg-[#22C55E] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Sub-View */}
      {subTab === 'scan' && (
        <FaceScanRegistrationPanel
          key={localPrefill?.student_id || 'new'}
          isAdminAuthorized={isAdminAuthorized}
          onRequireAuth={onRequireAuth}
          prefillStudent={localPrefill}
          onClearPrefill={() => {
            setLocalPrefill(null);
            if (onClearPrefill) onClearPrefill();
          }}
          imageRetentionEnabled={imageRetentionEnabled}
          onRegistrationComplete={() => {
            loadStatusesAndSettings();
          }}
          onGoToRecognize={() => setSubTab('recognize')}
        />
      )}

      {subTab === 'recognize' && <LiveFaceRecognitionPanel />}

      {subTab === 'status' && (
        <FaceRegistrationStatusPanel
          statuses={statuses}
          loading={loadingStatuses}
          imageRetentionEnabled={imageRetentionEnabled}
          isAdminAuthorized={isAdminAuthorized}
          onRequireAuth={onRequireAuth}
          onRefresh={loadStatusesAndSettings}
          onRescanStudent={handleRescanStudent}
        />
      )}
    </div>
  );
}
