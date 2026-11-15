import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Trash2,
  Clock,
  AlertTriangle,
  FileCheck,
  CheckCircle,
  Filter,
  Settings,
  Search,
  RefreshCw,
  Shield,
  Layers,
  Sparkles,
  Sliders,
  Check,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useToast } from '../../context/ToastContext';
import { Link } from 'react-router-dom';

export default function NotificationCenter() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL'); // 'ALL', 'UNREAD', 'READ'
  const [searchQuery, setSearchQuery] = useState('');

  // Clear Confirm State
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // Preferences Modal
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [preferences, setPreferences] = useState({
    reminderAlerts: true,
    expiryThresholdAlerts: true,
    lowStockAlerts: true,
    emailAlerts: true,
    pushAlerts: true,
  });
  const [prefLoading, setPrefLoading] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
    fetchPreferences();
  }, [typeFilter]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const url = typeFilter !== 'ALL' ? `/notifications?type=${typeFilter}` : '/notifications';
      const res = await api.get(url);
      if (res.data.success) {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount || 0);
        setCounts(res.data.counts || {});
      }
    } catch (err) {
      console.error('fetchNotifications error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPreferences = async () => {
    try {
      const res = await api.get('/notifications/preferences');
      if (res.data.success && res.data.preferences) {
        setPreferences(res.data.preferences);
      }
    } catch (err) {
      console.error('fetchPreferences error:', err);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setPrefLoading(true);
    try {
      const res = await api.put('/notifications/preferences', preferences);
      if (res.data.success) {
        setIsPrefsOpen(false);
        toast.success('Notification preferences updated');
      }
    } catch (err) {
      toast.error('Failed to save notification preferences');
    } finally {
      setPrefLoading(false);
    }
  };

  const handleTriggerScan = async () => {
    setScanLoading(true);
    try {
      const res = await api.post('/notifications/trigger-scan');
      if (res.data.success) {
        await fetchNotifications();
        toast.success(res.data.message || 'System diagnostic scan completed');
      }
    } catch (e) {
      toast.error('System scan encountered an error');
    } finally {
      setScanLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) {}
  };

  const handleMarkAll = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.info('All notifications marked as read');
    } catch (e) {}
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {}
  };

  const handleClearAll = () => {
    setClearConfirmOpen(true);
  };

  const executeClearAll = async () => {
    try {
      await api.delete('/notifications/clear-all');
      setNotifications([]);
      setUnreadCount(0);
      setClearConfirmOpen(false);
      toast.success('Notification feed cleared');
    } catch (e) {
      toast.error('Failed to clear notifications');
    }
  };

  const filtered = notifications.filter((n) => {
    if (readFilter === 'UNREAD' && n.isRead) return false;
    if (readFilter === 'READ' && !n.isRead) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const match = (n.title || '').toLowerCase().includes(q) || (n.message || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const getNotificationIcon = (item) => {
    const title = (item.title || '').toLowerCase();
    if (title.includes('missed')) {
      return { icon: AlertTriangle, bg: 'bg-rose-100 text-rose-700' };
    }
    if (title.includes('reminder') || item.type === 'REMINDER') {
      return { icon: Clock, bg: 'bg-teal-100 text-teal-700' };
    }
    if (title.includes('expired') || item.type === 'EXPIRY') {
      return { icon: AlertTriangle, bg: 'bg-rose-100 text-rose-700' };
    }
    if (title.includes('stock') || item.type === 'LOW_STOCK') {
      return { icon: Layers, bg: 'bg-amber-100 text-amber-700' };
    }
    if (item.type === 'PRESCRIPTION') {
      return { icon: FileCheck, bg: 'bg-blue-100 text-blue-700' };
    }
    return { icon: Bell, bg: 'bg-slate-100 text-slate-700' };
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <Bell className="w-5 h-5 text-teal-600" />
            <span>Notification & Alert Center</span>
          </h1>
          <p className="text-xs text-slate-500">
            Real-time feed of dosing reminders, inventory deficits, expiry events, and clinical prescription changes
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleTriggerScan}
            disabled={scanLoading}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            title="Run background scheduler scan immediately"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${scanLoading ? 'animate-spin' : ''}`} />
            <span>{scanLoading ? 'Scanning...' : 'Run Alert Scan'}</span>
          </button>

          <button
            onClick={() => setIsPrefsOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Settings className="w-3.5 h-3.5 text-slate-600" />
            <span>Preferences</span>
          </button>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAll}
              className="px-3.5 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all flex items-center gap-1.5 shadow-sm"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={handleClearAll}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 font-bold text-xs transition-all flex items-center gap-1"
              title="Clear notification history"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Strict Clinical Safety Notice for Missed Reminders */}
      <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs flex items-center gap-2.5 shadow-sm">
        <Shield className="w-4 h-4 text-amber-600 shrink-0" />
        <span className="text-[11px] leading-relaxed">
          <strong>Clinical Reminder Protocol:</strong> If an alert indicates a <em>Missed Reminder</em>, never take double doses to compensate. Continue your regular medication schedule at the next designated time.
        </span>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Main Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'All Alerts' },
              { id: 'REMINDER', label: 'Dose Reminders' },
              { id: 'EXPIRY', label: 'Expiry Alerts' },
              { id: 'LOW_STOCK', label: 'Inventory / Deficits' },
              { id: 'PRESCRIPTION', label: 'Prescriptions' },
              { id: 'SYSTEM', label: 'System' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  typeFilter === t.id
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Read / Unread Status Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            {['ALL', 'UNREAD', 'READ'].map((rf) => (
              <button
                key={rf}
                onClick={() => setReadFilter(rf)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-colors ${
                  readFilter === rf
                    ? 'bg-teal-100 text-teal-800'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {rf}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search alerts by title or message text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
          />
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs bg-white rounded-2xl border border-slate-200">
            Loading notification feed...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
            <CheckCheck className="w-8 h-8 text-teal-600 mx-auto" />
            <h3 className="font-bold text-slate-900 text-sm">All Caught Up!</h3>
            <p className="text-xs text-slate-400">
              No notifications match your current filter settings.
            </p>
          </div>
        ) : (
          filtered.map((n) => {
            const { icon: Icon, bg } = getNotificationIcon(n);
            const isMissed = (n.title || '').toLowerCase().includes('missed');

            return (
              <div
                key={n.id}
                className={`p-4 rounded-2xl border transition-all flex items-start gap-4 ${
                  !n.isRead
                    ? isMissed
                      ? 'bg-rose-50/40 border-rose-200 shadow-sm'
                      : 'bg-teal-50/40 border-teal-200 shadow-sm'
                    : 'bg-white border-slate-200/90'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                      <Badge status={n.type} size="sm" />
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-teal-500" title="Unread" />
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    {n.linkUrl ? (
                      <Link
                        to={n.linkUrl}
                        onClick={() => !n.isRead && handleMarkRead(n.id)}
                        className="font-bold text-teal-600 hover:underline flex items-center gap-1 text-[11px]"
                      >
                        <span>View Details</span>
                        <span>→</span>
                      </Link>
                    ) : (
                      <div />
                    )}

                    <div className="flex items-center gap-2">
                      {!n.isRead && (
                        <button
                          onClick={() => handleMarkRead(n.id)}
                          className="px-2.5 py-1 rounded text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 transition-colors"
                        >
                          Mark Read
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(n.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* User Notification Preferences Modal */}
      <Modal
        isOpen={isPrefsOpen}
        onClose={() => setIsPrefsOpen(false)}
        title="Notification Alert Preferences"
      >
        <form onSubmit={handleSavePreferences} className="space-y-4 text-xs">
          <p className="text-slate-500">
            Control which automated alerts and clinical notifications are delivered to your account.
          </p>

          <div className="space-y-3 divide-y divide-slate-100">
            <div className="pt-2 flex items-center justify-between">
              <div>
                <strong className="text-slate-800">Medication Reminders & Alarms</strong>
                <p className="text-[11px] text-slate-400">
                  Notify when medication doses are due or missed
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.reminderAlerts}
                onChange={(e) => setPreferences({ ...preferences, reminderAlerts: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-between">
              <div>
                <strong className="text-slate-800">Medicine Expiry Notifications</strong>
                <p className="text-[11px] text-slate-400">
                  Alerts for expired batches and 30-day expiry threshold warnings
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.expiryThresholdAlerts}
                onChange={(e) => setPreferences({ ...preferences, expiryThresholdAlerts: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-between">
              <div>
                <strong className="text-slate-800">Low Stock & Stockout Warnings</strong>
                <p className="text-[11px] text-slate-400">
                  Alert when medicine stock reaches zero or falls below reorder minimum
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.lowStockAlerts}
                onChange={(e) => setPreferences({ ...preferences, lowStockAlerts: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-between">
              <div>
                <strong className="text-slate-800">Browser Push Alerts</strong>
                <p className="text-[11px] text-slate-400">
                  Deliver notifications directly to your desktop or device browser
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.pushAlerts}
                onChange={(e) => setPreferences({ ...preferences, pushAlerts: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>

            <div className="pt-3 flex items-center justify-between">
              <div>
                <strong className="text-slate-800">Email Digest Notifications</strong>
                <p className="text-[11px] text-slate-400">
                  Send critical clinical summaries to registered email address
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.emailAlerts}
                onChange={(e) => setPreferences({ ...preferences, emailAlerts: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsPrefsOpen(false)}
              className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={prefLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {prefLoading ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Clear Notifications Confirmation */}
      <ConfirmModal
        isOpen={clearConfirmOpen}
        title="Clear Clinical Notifications Feed"
        message="Are you sure you want to delete all notifications from your feed? Unread alerts for expiring batches and dosage reminders will be cleared."
        confirmText="Clear All"
        cancelText="Cancel"
        variant="danger"
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={executeClearAll}
      />
    </div>
  );
}
