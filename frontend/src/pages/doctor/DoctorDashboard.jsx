import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  ClipboardList,
  FileCheck,
  UserCheck,
  AlertTriangle,
  PlusCircle,
  Clock,
  ArrowRight,
  Shield,
  FileText,
} from 'lucide-react';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import api from '../../api/axios';

export default function DoctorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/doctor/dashboard-stats');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const stats = data?.stats || {};
  const recentPrescriptions = data?.recentPrescriptions || [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-navy-900 to-slate-900 rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-bold uppercase tracking-wider">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Clinical Physician Workstation</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Prescription Review & Safety Portal</h1>
          <p className="text-xs text-slate-300">
            Digitally author prescriptions, verify scanned patient uploads with AI, and cross-reference pharmacology contraindications.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/doctor/prescriptions"
            className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-500 transition-colors shadow-md shadow-blue-600/30 flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Write Prescription</span>
          </Link>
          <Link
            to="/doctor/prescription-review"
            className="px-4 py-2 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-colors flex items-center gap-1.5"
          >
            <FileCheck className="w-4 h-4" />
            <span>Review Queue ({stats.pendingPrescriptions || 0})</span>
          </Link>
        </div>
      </div>

      {/* 4 Doctor KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Pending Reviews"
          value={stats.pendingPrescriptions || 0}
          subtitle="Digitized prescriptions"
          icon={Clock}
          color="amber"
          trend="neutral"
          trendLabel="Awaiting Review"
        />
        <StatsCard
          title="Verified Prescriptions"
          value={stats.verifiedPrescriptions || 0}
          subtitle="Signed and active"
          icon={FileCheck}
          color="teal"
          trend="up"
          trendLabel="Completed"
        />
        <StatsCard
          title="Active Patients"
          value={stats.totalPatients || 0}
          subtitle="Under clinical care"
          icon={UserCheck}
          color="blue"
          trend="up"
          trendLabel="Roster"
        />
        <StatsCard
          title="Safety References"
          value="5 Protocols"
          subtitle="Drug safety guides"
          icon={Shield}
          color="navy"
          trend="neutral"
          trendLabel="FDA Guidelines"
        />
      </div>

      {/* Recent Prescriptions Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Recent Digital Prescriptions</h3>
            <p className="text-xs text-slate-400">Authored prescriptions and verified patient submissions</p>
          </div>
          <Link to="/doctor/prescriptions" className="text-xs font-semibold text-blue-600 hover:underline">
            View All Prescriptions →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Rx Number</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Diagnosis</th>
                <th className="py-3 px-4">Medicines Prescribed</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentPrescriptions.map((rx) => (
                <tr key={rx.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-blue-900">{rx.prescriptionNumber}</td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{rx.patient?.name}</p>
                    <p className="text-[11px] text-slate-400">{rx.patient?.email}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-800 font-medium max-w-xs truncate">
                    {rx.diagnosis || 'Clinical Consult'}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-800">{rx.items?.length || 0} drugs</span>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {rx.items?.map((i) => i.medicineName).join(', ')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge status={rx.status} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-400">
                    {new Date(rx.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
