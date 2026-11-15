import React, { useState, useEffect } from 'react';
import {
  Users,
  Building2,
  Pill,
  Clock,
  AlertTriangle,
  FileCheck2,
  TrendingDown,
  Layers,
  ArrowRight,
  Shield,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import api from '../../api/axios';
import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/dashboard-stats');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="animate-spin w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full mx-auto mb-2" />
        <p className="text-xs font-semibold">Compiling Healthcare Intelligence from MySQL...</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const categoryDistribution = data?.categoryDistribution || [];
  const expiryDistribution = data?.expiryDistribution || [];
  const monthlyStockMovement = data?.monthlyStockMovement || [];
  const recentAudits = data?.recentAudits || [];

  const PIE_COLORS = ['#10B981', '#F59E0B', '#EF4444', '#991B1B'];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-slate-900 rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[11px] font-bold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Administrative Governance & System Health</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Enterprise Safety & Multi-Dispensary Analytics</h1>
          <p className="text-xs text-slate-300">
            Real-time oversight of users, pharmacies, formulary inventory, and patient safety records.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchDashboardStats}
            className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
            title="Refresh Live Metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            to="/admin/analytics"
            className="px-3.5 py-2 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-colors"
          >
            Deep Analytics
          </Link>
          <Link
            to="/admin/reports"
            className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-500 transition-colors shadow-md shadow-teal-600/30"
          >
            10 Compliance Reports
          </Link>
        </div>
      </div>

      {/* 8 Primary KPI Cards (As Specified in Prompt Requirements) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Users */}
        <StatsCard
          title="Total Users"
          value={stats.totalUsers || 0}
          subtitle="Admin, Pharmacist, Doctor, Patient"
          icon={Users}
          color="navy"
          trend="up"
          trendLabel="Active"
        />

        {/* 2. Total Pharmacies */}
        <StatsCard
          title="Total Pharmacies"
          value={stats.totalPharmacies || 0}
          subtitle="Licensed dispensing units"
          icon={Building2}
          color="blue"
          trend="neutral"
          trendLabel="Licensed"
        />

        {/* 3. Total Medicines */}
        <StatsCard
          title="Total Medicines"
          value={stats.totalMedicines || 0}
          subtitle="Formulary active items"
          icon={Pill}
          color="teal"
          trend="up"
          trendLabel="Catalog"
        />

        {/* 4. Total Batches */}
        <StatsCard
          title="Total Batches"
          value={stats.totalBatches || 0}
          subtitle="Tracked manufacturing lots"
          icon={Layers}
          color="navy"
          trend="neutral"
          trendLabel="Tracked"
        />

        {/* 5. Expired Batches */}
        <StatsCard
          title="Expired Batches"
          value={stats.expiredBatches || stats.expiredBatchesCount || 0}
          subtitle={`Loss: $${stats.expiredValuationLoss || 0}`}
          icon={Clock}
          color="rose"
          trend="down"
          trendLabel="Quarantined"
        />

        {/* 6. Expiring Medicines */}
        <StatsCard
          title="Expiring Medicines"
          value={stats.expiringMedicines || stats.expiringSoonCount || 0}
          subtitle="Expiring within 30 days"
          icon={AlertTriangle}
          color="amber"
          trend="down"
          trendLabel="Risk alert"
        />

        {/* 7. Low Stock */}
        <StatsCard
          title="Low Stock"
          value={stats.lowStock || stats.lowStockCount || 0}
          subtitle="At or below reorder minimum"
          icon={AlertTriangle}
          color="amber"
          trend="neutral"
          trendLabel="Reorder"
        />

        {/* 8. Pending Prescription Verifications */}
        <StatsCard
          title="Pending Prescription Verifications"
          value={stats.pendingPrescriptions || stats.pendingVerifications || 0}
          subtitle="Awaiting clinical review"
          icon={FileCheck2}
          color="blue"
          trend="neutral"
          trendLabel="Queue"
        />
      </div>

      {/* Analytics Charts Grid (Real MySQL Data) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Stock Movement Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Monthly Stock Movement (Units)</h3>
              <p className="text-xs text-slate-400">Actual inbound vs outbound transaction volumes from database</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700">
              Live Ledger
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyStockMovement} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="inbound" fill="#0D9488" name="Inbound Stock" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outbound" fill="#0284C7" name="Outbound Dispensed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="adjustment" fill="#F59E0B" name="Stock Adjustments" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expiry Status Distribution Donut Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Expiry Risk Distribution</h3>
              <p className="text-xs text-slate-400">Batch volume by FEFO tier</p>
            </div>
            <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
              Current Lots
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expiryDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {expiryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100">
            {expiryDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-slate-600 truncate">{item.name}:</span>
                <strong className="text-slate-900">{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Category Distribution & Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Formulary Category Distribution</h3>
              <p className="text-xs text-slate-400">Total medicines and active inventory units per category</p>
            </div>
            <Link to="/admin/categories" className="text-xs font-bold text-teal-600 hover:underline">
              Manage →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Category Name</th>
                  <th className="py-2.5 px-3 text-center">Medicines</th>
                  <th className="py-2.5 px-3 text-right">Available Units</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoryDistribution.slice(0, 5).map((cat) => (
                  <tr key={cat.name} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{cat.name}</td>
                    <td className="py-2.5 px-3 text-center text-slate-600">{cat.medicinesCount}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-teal-700">
                      {cat.stockUnits.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time Audit Trail */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Recent Security & Clinical Audit Events</h3>
              <p className="text-xs text-slate-400">System actions recorded in immutable audit log</p>
            </div>
            <Link to="/admin/audit-logs" className="text-xs font-bold text-teal-600 hover:underline">
              Full Logs →
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentAudits.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">No audit logs recorded</div>
            ) : (
              recentAudits.slice(0, 4).map((log) => (
                <div key={log.id} className="p-2.5 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono">
                        {log.action}
                      </span>
                      <span>{log.module}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate max-w-sm">{log.details}</p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
