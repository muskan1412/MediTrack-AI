import React, { useState, useEffect } from 'react';
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  TrendingUp,
  RotateCcw,
  Shield,
  Filter,
  Search,
  AlertTriangle,
  Download,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';

export default function MedicineHistory() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchHistory();
  }, [statusFilter]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const url = statusFilter !== 'ALL'
        ? `/patient/medication-history?status=${statusFilter}`
        : '/patient/medication-history';
      const res = await api.get(url);
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('fetchHistory error:', err);
    } finally {
      setLoading(false);
    }
  };

  const logs = data?.logs || [];
  const complianceRate = data?.complianceRate || 100;
  const dosesTaken = data?.dosesTaken || 0;
  const dosesMissed = data?.dosesMissed || 0;
  const dosesSkipped = data?.dosesSkipped || 0;
  const totalRecorded = data?.totalRecorded || 0;
  const streakDays = data?.adherenceStreakDays || 1;

  const filteredLogs = logs.filter((l) => {
    if (!searchQuery.trim()) return true;
    return (l.medicineName || '').toLowerCase().includes(searchQuery.toLowerCase().trim());
  });

  const exportCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = ['Date & Time', 'Medicine Name', 'Status', 'Notes'];
    const rows = filteredLogs.map((l) => [
      new Date(l.scheduledFor || l.createdAt).toLocaleString(),
      `"${l.medicineName}"`,
      l.status,
      `"${(l.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `medication-adherence-report-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <History className="w-5 h-5 text-teal-600" />
            <span>Medication Adherence History & Adherence Audit</span>
          </h1>
          <p className="text-xs text-slate-500">
            Certified chronological record of taken, skipped, and missed medication doses for clinical review
          </p>
        </div>

        <button
          onClick={exportCSV}
          disabled={filteredLogs.length === 0}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
        >
          <Download className="w-4 h-4 text-teal-600" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Clinical Safety Notice Banner */}
      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs flex items-start gap-3 shadow-sm">
        <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-bold text-amber-900 uppercase text-[11px] tracking-wider">
            Clinical Adherence Safety Rule
          </h4>
          <p className="text-amber-800 leading-relaxed text-xs">
            Missed medication doses must <strong>never be doubled up</strong> on subsequent dosing times. In case of missed medication, resume your regular schedule as prescribed by your attending doctor.
          </p>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Adherence Rate</span>
          <div className="text-3xl font-extrabold text-teal-700">{complianceRate}%</div>
          <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{complianceRate >= 85 ? 'Optimal compliance' : 'Below target (<85%)'}</span>
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Doses Completed</span>
          <div className="text-3xl font-extrabold text-slate-900">{dosesTaken}</div>
          <p className="text-xs text-slate-400">Total doses taken</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">Missed Doses</span>
          <div className="text-3xl font-extrabold text-rose-600">{dosesMissed}</div>
          <p className="text-xs text-slate-400">Recorded as missed</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">Adherence Streak</span>
          <div className="text-3xl font-extrabold text-blue-700">{streakDays} Days</div>
          <p className="text-xs text-slate-400">Consistent adherence</p>
        </div>
      </div>

      {/* Controls: Search & Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto">
          {['ALL', 'TAKEN', 'SKIPPED', 'MISSED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search medicine name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* History Log Table */}
      <div className="saas-table-container">
        {loading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No Dose History Records"
            description="Your medication intake events, adherence confirmations, and clinical notes will appear here."
            className="m-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="saas-table">
              <thead>
                <tr>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Medication</th>
                  <th className="py-3 px-4">Intake Status</th>
                  <th className="py-3 px-4">Clinical Guidance & Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(l.scheduledFor || l.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{l.medicineName}</td>
                    <td className="py-3 px-4">
                      <Badge status={l.status} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-md text-[11px]">
                      {l.notes || (l.status === 'TAKEN' ? 'Taken on schedule' : 'Missed scheduled window')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
