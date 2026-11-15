import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  BellRing,
  Clock,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  ArrowRight,
  UploadCloud,
  FileText,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function PatientDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/patient/dashboard-stats');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogDose = async (reminder, status) => {
    try {
      await api.post('/patient/log-dose', {
        reminderId: reminder.id,
        medicineName: reminder.medicineName,
        status,
      });
      if (status === 'TAKEN') {
        toast.success(`Dose of ${reminder.medicineName} logged as taken!`);
      } else {
        toast.info(`Dose of ${reminder.medicineName} recorded as skipped.`);
      }
      fetchDashboard();
    } catch (err) {
      toast.error('Failed to log dose: ' + (err.response?.data?.message || err.message));
    }
  };

  const stats = data?.stats || {};
  const myMedicines = data?.myMedicines || [];
  const upcomingReminders = data?.upcomingReminders || [];
  const recentPrescriptions = data?.recentPrescriptions || [];

  const progressPercent =
    stats.todayDosesTotal > 0
      ? Math.round((stats.todayDosesTaken / stats.todayDosesTotal) * 100)
      : 100;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-navy-900 to-slate-900 rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Personal Health & Medication Cabinet</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Today's Medication Schedule</h1>
          <p className="text-xs text-slate-300">
            Stay on track with dosage reminders, check prescription validity, and log daily intake adherence.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/patient/upload"
            className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-500 transition-colors shadow-md flex items-center gap-1.5"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Scan Prescription</span>
          </Link>
          <Link
            to="/patient/reminders"
            className="px-4 py-2 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-colors flex items-center gap-1.5"
          >
            <BellRing className="w-4 h-4" />
            <span>Set Reminder</span>
          </Link>
        </div>
      </div>

      {/* Progress & Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Adherence Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase">
            <span>Today's Adherence</span>
            <span className="text-teal-600 font-extrabold">{progressPercent}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            {stats.todayDosesTaken} of {stats.todayDosesTotal} scheduled doses taken today
          </p>
        </div>

        <StatsCard
          title="Active Medications"
          value={stats.activeMedicinesCount || 0}
          subtitle="In your cabinet"
          icon={HeartPulse}
          color="teal"
          trend="neutral"
          trendLabel="Current"
        />
        <StatsCard
          title="Daily Reminders"
          value={stats.remindersCount || 0}
          subtitle="Timers configured"
          icon={BellRing}
          color="blue"
          trend="neutral"
          trendLabel="Active"
        />
        <StatsCard
          title="Prescriptions on File"
          value={stats.totalPrescriptions || 0}
          subtitle="Verified by doctor"
          icon={FileText}
          color="navy"
          trend="up"
          trendLabel="Valid"
        />
      </div>

      {/* Two Columns: Daily Reminders Schedule & Virtual Cabinet */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Schedule (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Today's Dose Schedule</h3>
              <p className="text-xs text-slate-400">Mark doses as taken to maintain your adherence streak</p>
            </div>
            <Link to="/patient/reminders" className="text-xs font-semibold text-teal-600 hover:underline">
              Manage All Reminders →
            </Link>
          </div>

          <div className="space-y-3">
            {upcomingReminders.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs">
                No reminders scheduled for today. Add one using the button above.
              </div>
            ) : (
              upcomingReminders.map((r) => {
                const isTaken = r.status === 'TAKEN';
                return (
                  <div
                    key={r.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isTaken
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-white border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                          isTaken ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{r.medicineName}</h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {r.timeOfDay}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Dosage: <strong className="text-slate-800">{r.dosage}</strong> • Scheduled for {r.reminderTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isTaken ? (
                        <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          <span>Taken Today</span>
                        </span>
                      ) : (
                        <>
                          <button
                            onClick={() => handleLogDose(r, 'TAKEN')}
                            className="px-3.5 py-1.5 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all flex items-center gap-1 shadow-sm"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Take Dose</span>
                          </button>
                          <button
                            onClick={() => handleLogDose(r, 'SNOOZED')}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                            title="Snooze 15 minutes"
                          >
                            Snooze
                          </button>
                          <button
                            onClick={() => handleLogDose(r, 'SKIPPED')}
                            className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                            title="Skip Dose"
                          >
                            Skip
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* My Medicines Cabinet Snapshot */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">My Medicine Cabinet</h3>
            <Link to="/patient/my-medicines" className="text-xs font-semibold text-teal-600 hover:underline">
              Full Cabinet →
            </Link>
          </div>

          <div className="space-y-3">
            {myMedicines.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No active prescribed medicines</p>
            ) : (
              myMedicines.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-xs">
                  <p className="font-bold text-slate-900">{m.medicineName}</p>
                  <p className="text-slate-500">{m.dosage} • {m.frequency}</p>
                  <p className="text-[10px] text-teal-700 font-semibold">{m.instructions}</p>
                </div>
              ))
            )}
          </div>

          {/* Quick AI Question CTA */}
          <div className="pt-3 border-t border-slate-100">
            <Link
              to="/ai-assistant"
              className="p-3 rounded-xl bg-teal-50 border border-teal-200 flex items-center gap-3 text-xs text-teal-900 hover:bg-teal-100 transition-colors"
            >
              <Sparkles className="w-5 h-5 text-teal-600 shrink-0" />
              <div>
                <p className="font-bold">Have a question about your medication?</p>
                <p className="text-[11px] text-teal-700">Ask the MEDTRACK AI Assistant</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
