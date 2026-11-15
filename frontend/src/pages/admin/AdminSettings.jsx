import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  Key,
  Clock,
  AlertTriangle,
  Mail,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function AdminSettings() {
  const toast = useToast();
  const [settings, setSettings] = useState({
    EXPIRY_WARNING_DAYS: '30,60,90',
    LOW_STOCK_GLOBAL_THRESHOLD: '50',
    GEMINI_API_KEY: '',
    ENABLE_EMAIL_ALERTS: 'true',
    AUTOMATIC_QUARANTINE: 'true',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/settings');
      if (res.data.success) {
        setSettings((prev) => ({ ...prev, ...res.data.settings }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await api.put('/admin/settings', settings);
      if (res.data.success) {
        setSavedSuccess(true);
        toast.success('System configuration parameters updated');
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save settings';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-navy-950">System Configuration & Safety Thresholds</h1>
        <p className="text-xs text-slate-500">Global operational parameters, AI integration keys, and expiry alert triggers</p>
      </div>

      {savedSuccess && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
          <span>System configuration updated successfully and active across all instances.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Expiry & Inventory Rules */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Clock className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-slate-900 text-sm">Expiry & Inventory Governance</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Expiry Tier Windows (Days)
              </label>
              <input
                type="text"
                value={settings.EXPIRY_WARNING_DAYS}
                onChange={(e) => setSettings({ ...settings, EXPIRY_WARNING_DAYS: e.target.value })}
                placeholder="30,60,90"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Comma-separated thresholds for Urgent, High, and Medium alerts.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Global Low Stock Trigger (Units)
              </label>
              <input
                type="number"
                value={settings.LOW_STOCK_GLOBAL_THRESHOLD}
                onChange={(e) => setSettings({ ...settings, LOW_STOCK_GLOBAL_THRESHOLD: e.target.value })}
                placeholder="50"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Default safety inventory unit count before reorder notification fires.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={settings.AUTOMATIC_QUARANTINE === 'true'}
                onChange={(e) => setSettings({ ...settings, AUTOMATIC_QUARANTINE: e.target.checked ? 'true' : 'false' })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Automatically flag expired batches as QUARANTINED to prevent accidental dispensing</span>
            </label>
          </div>
        </div>

        {/* Section 2: AI & Clinical Intelligence */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Key className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-slate-900 text-sm">Google Gemini AI Clinical Configuration</h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Google Gemini API Key
            </label>
            <input
              type="password"
              value={settings.GEMINI_API_KEY || ''}
              onChange={(e) => setSettings({ ...settings, GEMINI_API_KEY: e.target.value })}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Optional. If not set, MEDTRACK AI operates seamlessly using its internal clinical formulary heuristic engine.
            </p>
          </div>
        </div>

        {/* Section 3: Notification Automation */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Mail className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-slate-900 text-sm">Automated Alert Dispatch</h3>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={settings.ENABLE_EMAIL_ALERTS === 'true'}
                onChange={(e) => setSettings({ ...settings, ENABLE_EMAIL_ALERTS: e.target.checked ? 'true' : 'false' })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Simulate nightly automated email alerts for batches entering the 30-day expiry threshold</span>
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-navy-900 text-white font-bold text-xs uppercase tracking-wider hover:bg-navy-800 disabled:opacity-50 transition-all shadow-md flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Settings...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
