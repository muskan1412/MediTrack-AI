import React, { useState, useEffect } from 'react';
import {
  BellRing,
  Plus,
  Clock,
  Trash2,
  CheckCircle2,
  Sun,
  Sunset,
  Moon,
  Coffee,
  Check,
  Shield,
  FileCheck,
  AlertCircle,
  Sparkles,
  Calendar as CalendarIcon,
  X,
  Edit2,
  AlertTriangle,
  RotateCcw,
  CheckCheck,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useToast } from '../../context/ToastContext';

export default function MedicineReminders() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming', 'schedule', 'calendar'
  const [reminders, setReminders] = useState([]);
  const [upcomingData, setUpcomingData] = useState({ upcomingReminders: [], stats: {} });
  const [calendarData, setCalendarData] = useState({ calendarDays: [], summary: {} });
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Confirm delete modal state
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    reminder: null,
    loading: false,
  });

  // Selected date in calendar for day detail drawer/modal
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(null);

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState(null);

  // Form fields
  const [formData, setFormData] = useState({
    medicineName: '',
    dosage: '1 Tablet',
    frequency: 'Daily',
    timeOfDay: 'MORNING',
    reminderTimes: ['08:00'],
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    instructions: 'Take after meal with water',
  });

  // Skip Dose Modal
  const [skipModalOpen, setSkipModalOpen] = useState(false);
  const [targetDose, setTargetDose] = useState(null);
  const [skipReason, setSkipReason] = useState('Patient felt unwell / nausea');

  const [selectedPrescriptionItemId, setSelectedPrescriptionItemId] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchReminders(),
      fetchUpcoming(),
      fetchCalendar(),
      fetchPrescriptions(),
    ]);
    setLoading(false);
  };

  const fetchReminders = async () => {
    try {
      const res = await api.get('/patient/reminders');
      if (res.data.success) {
        setReminders(res.data.reminders);
      }
    } catch (err) {
      console.error('fetchReminders error:', err);
    }
  };

  const fetchUpcoming = async () => {
    try {
      const res = await api.get('/patient/reminders/upcoming');
      if (res.data.success) {
        setUpcomingData(res.data);
      }
    } catch (err) {
      console.error('fetchUpcoming error:', err);
    }
  };

  const fetchCalendar = async (monthStr) => {
    try {
      const res = await api.get(`/patient/reminders/calendar${monthStr ? `?month=${monthStr}` : ''}`);
      if (res.data.success) {
        setCalendarData(res.data);
      }
    } catch (err) {
      console.error('fetchCalendar error:', err);
    }
  };

  const fetchPrescriptions = async () => {
    try {
      const res = await api.get('/patient/prescriptions');
      if (res.data.success) {
        setPrescriptions(res.data.prescriptions);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Only verified prescriptions are eligible for certified reminder imports
  const verifiedPrescriptions = prescriptions.filter((p) => p.status === 'VERIFIED');
  const pendingPrescriptionsCount = prescriptions.filter((p) => p.status === 'PENDING').length;
  const verifiedItems = verifiedPrescriptions.flatMap((p) =>
    (p.items || []).map((it) => ({
      ...it,
      prescriptionNumber: p.prescriptionNumber,
      doctorName: p.doctor?.name || 'Physician Review Team',
    }))
  );

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingReminderId(null);
    setFormData({
      medicineName: '',
      dosage: '1 Tablet',
      frequency: 'Daily',
      timeOfDay: 'MORNING',
      reminderTimes: ['08:00'],
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      instructions: 'Take after meal with water',
    });
    setSelectedPrescriptionItemId('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (reminder) => {
    setIsEditMode(true);
    setEditingReminderId(reminder.id);
    setFormData({
      medicineName: reminder.medicineName,
      dosage: reminder.dosage,
      frequency: reminder.frequency || 'Daily',
      timeOfDay: reminder.timeOfDay || 'MORNING',
      reminderTimes: [reminder.reminderTime || '08:00'],
      startDate: reminder.startDate ? new Date(reminder.startDate).toISOString().split('T')[0] : '',
      endDate: reminder.endDate ? new Date(reminder.endDate).toISOString().split('T')[0] : '',
      instructions: reminder.instructions || '',
    });
    setSelectedPrescriptionItemId('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSelectVerifiedItem = (itemId) => {
    setSelectedPrescriptionItemId(itemId);
    if (!itemId) return;

    const item = verifiedItems.find((it) => it.id === itemId);
    if (item) {
      // Suggest reminder times based on item frequency
      let suggestedTimes = ['08:00'];
      const freq = (item.frequency || '').toLowerCase();
      if (freq.includes('twice') || freq.includes('bid') || freq.includes('2')) {
        suggestedTimes = ['08:00', '20:00'];
      } else if (freq.includes('thrice') || freq.includes('tid') || freq.includes('3')) {
        suggestedTimes = ['08:00', '14:00', '20:00'];
      } else if (freq.includes('four') || freq.includes('qid') || freq.includes('4')) {
        suggestedTimes = ['08:00', '12:00', '16:00', '20:00'];
      }

      setFormData({
        ...formData,
        medicineName: item.medicineName,
        dosage: item.dosage || '1 Tablet',
        frequency: item.frequency || 'Daily',
        instructions: item.instructions || 'Take as advised by your physician',
        reminderTimes: suggestedTimes,
      });
    }
  };

  const handleAddDoseTime = () => {
    setFormData({
      ...formData,
      reminderTimes: [...formData.reminderTimes, '12:00'],
    });
  };

  const handleRemoveDoseTime = (index) => {
    if (formData.reminderTimes.length <= 1) return;
    const updated = formData.reminderTimes.filter((_, i) => i !== index);
    setFormData({ ...formData, reminderTimes: updated });
  };

  const handleTimeChange = (index, value) => {
    const updated = [...formData.reminderTimes];
    updated[index] = value;
    setFormData({ ...formData, reminderTimes: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      if (isEditMode) {
        // Edit single reminder
        const res = await api.put(`/patient/reminders/${editingReminderId}`, {
          medicineName: formData.medicineName,
          dosage: formData.dosage,
          frequency: formData.frequency,
          timeOfDay: formData.timeOfDay,
          reminderTime: formData.reminderTimes[0] || '08:00',
          startDate: formData.startDate || undefined,
          endDate: formData.endDate || null,
          instructions: formData.instructions,
        });

        if (res.data.success) {
          setIsModalOpen(false);
          fetchAllData();
        }
      } else {
        // Create new reminder (supports multiple times per day!)
        const res = await api.post('/patient/reminders', {
          medicineName: formData.medicineName,
          dosage: formData.dosage,
          frequency: formData.frequency,
          timeOfDay: formData.timeOfDay,
          reminderTimes: formData.reminderTimes,
          startDate: formData.startDate || undefined,
          endDate: formData.endDate || null,
          instructions: formData.instructions,
        });

        if (res.data.success) {
          setIsModalOpen(false);
          fetchAllData();
        }
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save reminder');
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggle = async (r) => {
    try {
      const nextActive = !r.isActive;
      await api.put(`/patient/reminders/${r.id}`, { isActive: nextActive });
      toast.info(`Reminder for ${r.medicineName} ${nextActive ? 'activated' : 'muted'}`);
      fetchAllData();
    } catch (err) {
      toast.error('Failed to toggle reminder status');
    }
  };

  const confirmDeleteReminder = async () => {
    if (!deleteConfirm.reminder) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/patient/reminders/${deleteConfirm.reminder.id}`);
      toast.success(`Reminder for "${deleteConfirm.reminder.medicineName}" deleted`);
      setDeleteConfirm({ isOpen: false, reminder: null, loading: false });
      fetchAllData();
    } catch (err) {
      toast.error('Failed to delete reminder');
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  // Mark dose as TAKEN
  const handleTakeDose = async (dose) => {
    try {
      await api.post('/patient/log-dose', {
        reminderId: dose.id,
        medicineName: dose.medicineName,
        status: 'TAKEN',
        notes: `Taken on schedule (${dose.reminderTime})`,
      });
      toast.success(`Dose of ${dose.medicineName} logged as taken! Great adherence.`);
      fetchAllData();
    } catch (e) {
      toast.error('Failed to record dose');
    }
  };

  // Open Skip Dose Dialog
  const handleOpenSkip = (dose) => {
    setTargetDose(dose);
    setSkipReason('Patient felt unwell / nausea');
    setSkipModalOpen(true);
  };

  // Confirm Skip Dose
  const handleConfirmSkip = async () => {
    if (!targetDose) return;
    try {
      await api.post('/patient/log-dose', {
        reminderId: targetDose.id,
        medicineName: targetDose.medicineName,
        status: 'SKIPPED',
        notes: skipReason,
      });
      toast.info(`Dose of ${targetDose.medicineName} recorded as skipped.`);
      setSkipModalOpen(false);
      setTargetDose(null);
      fetchAllData();
    } catch (e) {
      toast.error('Failed to record skipped dose');
    }
  };

  const getTimeIcon = (slot) => {
    switch (slot) {
      case 'MORNING':
        return Sun;
      case 'AFTERNOON':
        return Coffee;
      case 'EVENING':
        return Sunset;
      case 'NIGHT':
        return Moon;
      default:
        return Clock;
    }
  };

  const upcomingList = upcomingData.upcomingReminders || [];
  const stats = upcomingData.stats || {};

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <BellRing className="w-5 h-5 text-teal-600" />
            <span>Smart Medicine Reminders & Dosing Schedule</span>
          </h1>
          <p className="text-xs text-slate-500">
            Automated multi-dose alarms, real-time intake logging, and adherence tracking backed by doctor verification
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Dose Reminder</span>
        </button>
      </div>

      {/* Strict Clinical Safety Warning Notice */}
      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs flex items-start gap-3 shadow-sm">
        <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-bold text-amber-900 uppercase text-[11px] tracking-wider">
            Critical Clinical Safety Warning: Never Double Up Doses
          </h4>
          <p className="text-amber-800 leading-relaxed text-xs">
            If you miss or skip a scheduled dose, <strong>never take double or extra doses</strong> to compensate. Continue your next scheduled dose at the normal prescribed time. Consult your physician or pharmacist before modifying any dosing frequency.
          </p>
        </div>
      </div>

      {/* Pending Prescriptions Guardrail Banner */}
      {pendingPrescriptionsCount > 0 && (
        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong>Prescription Verification Notice:</strong> You have {pendingPrescriptionsCount} prescription(s) in review. Only <strong>VERIFIED</strong> items can be imported for automated clinical dosing.
            </span>
          </div>
          <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full shrink-0">
            {pendingPrescriptionsCount} Pending
          </span>
        </div>
      )}

      {/* Adherence Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Today's Doses</span>
          <div className="text-2xl font-black text-navy-950">{stats.totalToday || 0}</div>
          <p className="text-[11px] text-slate-500">Scheduled for today</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Doses Completed</span>
          <div className="text-2xl font-black text-emerald-600">{stats.takenCount || 0}</div>
          <p className="text-[11px] text-emerald-700 font-medium">Logged as taken</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Pending / Due</span>
          <div className="text-2xl font-black text-amber-600">{stats.pendingCount || 0}</div>
          <p className="text-[11px] text-amber-700 font-medium">Awaiting intake</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Today's Adherence</span>
          <div className="text-2xl font-black text-teal-700">{stats.adherenceToday || 100}%</div>
          <p className="text-[11px] text-teal-800 font-medium">Optimal clinical compliance</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'upcoming'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Upcoming Doses Today ({upcomingList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('schedule')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'schedule'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <BellRing className="w-4 h-4" />
          <span>All Reminder Schedules ({reminders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'calendar'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <CalendarIcon className="w-4 h-4" />
          <span>Adherence Calendar</span>
        </button>
      </div>

      {/* TAB 1: UPCOMING DOSES TODAY */}
      {activeTab === 'upcoming' && (
        <div className="space-y-4">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-xs">Loading today's medication timeline...</div>
          ) : upcomingList.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-teal-600 mx-auto" />
              <h3 className="font-bold text-slate-900 text-sm">No Doses Scheduled for Today</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                You're all clear! Click "Add Dose Reminder" to configure daily medication alerts.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingList.map((dose) => {
                const Icon = getTimeIcon(dose.timeOfDay);
                const isTaken = dose.status === 'TAKEN';
                const isSkipped = dose.status === 'SKIPPED';
                const isMissed = dose.status === 'MISSED';
                const isDue = dose.status === 'DUE';

                return (
                  <div
                    key={dose.id}
                    className={`bg-white rounded-2xl border p-5 space-y-4 transition-all relative overflow-hidden ${
                      isTaken
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : isSkipped
                        ? 'border-amber-200 bg-amber-50/20'
                        : isMissed
                        ? 'border-rose-200 bg-rose-50/20'
                        : isDue
                        ? 'border-teal-400 ring-2 ring-teal-500/20'
                        : 'border-slate-200/90 shadow-sm'
                    }`}
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                            isTaken
                              ? 'bg-emerald-100 text-emerald-800'
                              : isDue
                              ? 'bg-teal-100 text-teal-800 animate-pulse'
                              : isMissed
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm">{dose.medicineName}</h3>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
                              {dose.frequency || 'Daily'}
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              {dose.timeOfDay}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Status badge */}
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                          isTaken
                            ? 'bg-emerald-100 text-emerald-800'
                            : isSkipped
                            ? 'bg-amber-100 text-amber-800'
                            : isMissed
                            ? 'bg-rose-100 text-rose-800'
                            : isDue
                            ? 'bg-teal-600 text-white font-bold'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {dose.status}
                      </span>
                    </div>

                    {/* Dosage & scheduled time */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Verified Dosage:</span>
                        <strong className="text-slate-900">{dose.dosage}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Scheduled Time:</span>
                        <strong className="font-mono text-teal-700 font-bold">{dose.reminderTime}</strong>
                      </div>
                      {dose.instructions && (
                        <div className="pt-1 border-t border-slate-200 text-[11px] text-slate-600 flex items-start gap-1">
                          <Info className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>{dose.instructions}</span>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 flex items-center justify-between gap-2">
                      {isTaken ? (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Taken at {dose.takenAt ? new Date(dose.takenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Scheduled'}</span>
                        </div>
                      ) : isSkipped ? (
                        <div className="flex items-center gap-1.5 text-xs text-amber-700 font-medium italic">
                          <AlertTriangle className="w-4 h-4" />
                          <span>Dose skipped</span>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleOpenSkip(dose)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
                          >
                            Skip
                          </button>
                          <button
                            onClick={() => handleTakeDose(dose)}
                            className="flex-1 px-4 py-1.5 rounded-lg bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <Check className="w-4 h-4" />
                            <span>Mark as Taken</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL REMINDER SCHEDULES */}
      {activeTab === 'schedule' && (
        <div className="space-y-4">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-xs">Loading reminder configurations...</div>
          ) : reminders.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
              <BellRing className="w-8 h-8 text-teal-600 mx-auto" />
              <h3 className="font-bold text-slate-900 text-sm">No Active Schedules</h3>
              <p className="text-xs text-slate-400">Add regular medicine reminders to stay on top of your regimen.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reminders.map((r) => {
                const Icon = getTimeIcon(r.timeOfDay);
                return (
                  <div
                    key={r.id}
                    className={`bg-white rounded-2xl border p-5 space-y-3 transition-all ${
                      r.isActive ? 'border-slate-200/90 shadow-sm hover:border-teal-300' : 'border-slate-100 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm">{r.medicineName}</h3>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                              {r.frequency || 'Daily'}
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              {r.timeOfDay}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(r)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-slate-100 transition-colors"
                          title="Edit Reminder"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm({ isOpen: true, reminder: r, loading: false })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Reminder"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Dosage Form:</span>
                        <strong className="text-slate-900">{r.dosage}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Alarm Time:</span>
                        <strong className="font-mono text-teal-700 font-bold">{r.reminderTime}</strong>
                      </div>
                      {r.instructions && (
                        <div className="pt-1 text-[11px] text-slate-600">
                          <strong>Note:</strong> {r.instructions}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={r.isActive}
                          onChange={() => handleToggle(r)}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span>{r.isActive ? 'Alarm Active' : 'Muted'}</span>
                      </label>

                      <span className="text-[10px] text-slate-400">
                        From {new Date(r.startDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADHERENCE CALENDAR */}
      {activeTab === 'calendar' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-navy-950 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-teal-600" />
                <span>Monthly Medication Adherence Calendar</span>
              </h2>
              <p className="text-xs text-slate-500">
                Visual day-by-day record of taken and missed medication doses
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg">
                {calendarData.month || new Date().toISOString().slice(0, 7)}
              </span>
              <div className="flex items-center gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-600">Taken</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-slate-600">Missed</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="text-slate-600">Skipped</span>
                </div>
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center font-bold text-[11px] text-slate-400 uppercase py-1">
                {d}
              </div>
            ))}

            {(calendarData.calendarDays || []).map((day) => {
              const hasLogs = day.logs && day.logs.length > 0;
              const isToday =
                new Date().toISOString().split('T')[0] === day.date;

              return (
                <div
                  key={day.date}
                  onClick={() => setSelectedCalendarDay(day)}
                  className={`min-h-[70px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isToday
                      ? 'border-teal-500 bg-teal-50/20'
                      : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isToday ? 'text-teal-700' : 'text-slate-700'}`}>
                      {day.day}
                    </span>
                    {day.status === 'COMPLETE' && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500" title="All Doses Taken" />
                    )}
                    {day.status === 'MISSED' && (
                      <span className="w-2 h-2 rounded-full bg-rose-500" title="Missed Dose" />
                    )}
                    {day.status === 'PARTIAL' && (
                      <span className="w-2 h-2 rounded-full bg-amber-500" title="Partial / Skipped" />
                    )}
                  </div>

                  <div className="text-[10px] space-y-0.5">
                    {day.taken > 0 && (
                      <div className="text-emerald-700 font-bold">✓ {day.taken} taken</div>
                    )}
                    {day.missed > 0 && (
                      <div className="text-rose-600 font-bold">✗ {day.missed} missed</div>
                    )}
                    {day.skipped > 0 && (
                      <div className="text-amber-600 font-medium">⊘ {day.skipped} skipped</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Day Detail Modal */}
          {selectedCalendarDay && (
            <Modal
              isOpen={Boolean(selectedCalendarDay)}
              onClose={() => setSelectedCalendarDay(null)}
              title={`Medication Adherence on ${selectedCalendarDay.date}`}
            >
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center">
                  <div>
                    <div className="font-bold text-slate-800">Summary for Day</div>
                    <div className="text-slate-500 text-[11px]">
                      {selectedCalendarDay.totalScheduled} scheduled dose(s)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                      {selectedCalendarDay.taken} Taken
                    </span>
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                      {selectedCalendarDay.missed} Missed
                    </span>
                  </div>
                </div>

                {selectedCalendarDay.logs && selectedCalendarDay.logs.length > 0 ? (
                  <div className="space-y-2">
                    <div className="font-bold text-slate-700">Intake Ledger:</div>
                    {selectedCalendarDay.logs.map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{log.medicineName}</div>
                          <div className="text-[10px] text-slate-500">{log.notes || 'Routine dose'}</div>
                        </div>
                        <Badge status={log.status} size="sm" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-slate-400">
                    No intake logs recorded for this day.
                  </div>
                )}
              </div>
            </Modal>
          )}
        </div>
      )}

      {/* CREATE & EDIT REMINDER MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditMode ? 'Edit Medication Reminder' : 'Add Smart Medication Reminder'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          {/* Quick Import from Doctor-Verified Prescriptions (Only when creating) */}
          {!isEditMode && verifiedItems.length > 0 && (
            <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/80 space-y-1.5">
              <label className="block text-[11px] font-bold text-teal-900 uppercase flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>Import Doctor-Verified Prescription</span>
              </label>
              <select
                value={selectedPrescriptionItemId}
                onChange={(e) => handleSelectVerifiedItem(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-teal-200 text-xs bg-white text-slate-800 font-medium focus:ring-2 focus:ring-teal-500"
              >
                <option value="">-- Choose verified medicine --</option>
                {verifiedItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.medicineName} ({item.dosage}) — Rx: {item.prescriptionNumber} (Dr. {item.doctorName})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-teal-700">
                Automatically imports certified clinical dosage and frequency approved by physician.
              </p>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Medicine Name *
            </label>
            <input
              type="text"
              required
              value={formData.medicineName}
              onChange={(e) => setFormData({ ...formData, medicineName: e.target.value })}
              placeholder="e.g. Atorvastatin 20mg"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Verified Dosage *</label>
              <input
                type="text"
                required
                value={formData.dosage}
                onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                placeholder="1 Tablet / 10ml"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Frequency</label>
              <select
                value={formData.frequency}
                onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
              >
                <option value="Daily">Once Daily</option>
                <option value="Twice Daily">Twice Daily (BID)</option>
                <option value="Thrice Daily">Thrice Daily (TID)</option>
                <option value="Every 8 Hours">Every 8 Hours</option>
                <option value="Every 12 Hours">Every 12 Hours</option>
                <option value="Weekly">Weekly</option>
                <option value="As Needed">As Needed (PRN)</option>
              </select>
            </div>
          </div>

          {/* Multi-dose reminder times */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold text-slate-700 uppercase">
                Reminder Time(s) (24-Hour Format) *
              </label>
              {!isEditMode && (
                <button
                  type="button"
                  onClick={handleAddDoseTime}
                  className="text-[11px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Another Dose</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {formData.reminderTimes.map((time, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => handleTimeChange(idx, e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-teal-500"
                  />
                  {!isEditMode && formData.reminderTimes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDoseTime(idx)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">
              Multiple times create synchronized alarms throughout the day.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">End Date (Optional)</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Instructions & Precautions
            </label>
            <input
              type="text"
              value={formData.instructions}
              onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
              placeholder="e.g. Take with food. Do not chew. Drink plenty of water."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {formLoading ? 'Saving...' : isEditMode ? 'Update Reminder' : 'Set Reminder'}
            </button>
          </div>
        </form>
      </Modal>

      {/* SKIP DOSE REASON MODAL */}
      <Modal
        isOpen={skipModalOpen}
        onClose={() => setSkipModalOpen(false)}
        title="Record Skipped Medication Dose"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
            <h4 className="font-bold flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-600" />
              <span>Clinical Safety Reminder</span>
            </h4>
            <p className="text-[11px] leading-relaxed">
              Never take double doses later to make up for a skipped dose. Simply resume your normal dosing schedule at the next scheduled time.
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase text-[11px] mb-1">
              Reason for Skipping
            </label>
            <select
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500 font-medium"
            >
              <option value="Patient felt unwell / nausea">Patient felt unwell / nausea</option>
              <option value="Fasting / medical procedure">Fasting / medical procedure</option>
              <option value="Doctor advised temporary pause">Doctor advised temporary pause</option>
              <option value="Out of medicine / reorder pending">Out of medicine / reorder pending</option>
              <option value="Other clinical reason">Other clinical reason</option>
            </select>
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSkipModalOpen(false)}
              className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSkip}
              className="px-4 py-2 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700"
            >
              Confirm Skip Dose
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Reminder Confirmation */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        loading={deleteConfirm.loading}
        title="Delete Medication Schedule"
        message={`Are you sure you want to delete the scheduled dose reminder for "${deleteConfirm.reminder?.medicineName}" (${deleteConfirm.reminder?.dosage})? Your historical intake logs will remain preserved in your Medication History.`}
        confirmText="Delete Reminder"
        cancelText="Cancel"
        variant="danger"
        onClose={() => setDeleteConfirm({ isOpen: false, reminder: null, loading: false })}
        onConfirm={confirmDeleteReminder}
      />
    </div>
  );
}
