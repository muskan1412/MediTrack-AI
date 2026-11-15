import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  Activity,
  Calendar,
  Layers,
  Shield,
  Download,
  DollarSign,
  PieChart as PieIcon,
  Trash2,
  ShoppingCart,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../../api/axios';
import { exportToCSV, exportToPDF } from '../../utils/exportUtils';

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/analytics');
      if (res.data.success && res.data.analytics) {
        setAnalytics(res.data.analytics);
      }
    } catch (err) {
      console.error('Failed to load system analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const monthlyInventoryGrowth = analytics?.monthlyInventoryGrowth || [];
  const categoryDistribution = analytics?.categoryDistribution || [];
  const expiryStatusDistribution = analytics?.expiryStatusDistribution || [];
  const monthlyStockMovement = analytics?.monthlyStockMovement || [];
  const purchaseTrends = analytics?.purchaseTrends || [];
  const disposalStats = analytics?.disposalStatistics || {
    totalDisposedRecords: 0,
    totalDisposedUnits: 0,
    totalEstimatedLoss: 0,
    reasonBreakdown: [],
    methodBreakdown: [],
  };

  const PIE_COLORS = ['#10B981', '#F59E0B', '#EF4444', '#991B1B'];

  const handleExportCSV = () => {
    if (!analytics) return;
    const combinedData = monthlyInventoryGrowth.map((g, idx) => ({
      Month: g.month,
      InboundStock: g.inbound,
      OutboundDispensed: g.outbound,
      NetGrowthUnits: g.netGrowth,
      PurchaseOrders: purchaseTrends[idx]?.orderCount || 0,
      PurchaseSpendUSD: purchaseTrends[idx]?.totalSpend || 0,
    }));
    exportToCSV(combinedData, 'Enterprise_Analytics_Summary.csv');
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400">
        <div className="animate-spin w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full mx-auto mb-2" />
        <p className="text-xs font-semibold">Aggregating Enterprise Analytics from MySQL Database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-teal-600" />
            <span>Executive Inventory & Clinical Safety Analytics</span>
          </h1>
          <p className="text-xs text-slate-500">
            Real-time MySQL data aggregates: inventory velocity, batch expiry states, procurement, and waste audits
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchAnalytics}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm"
            title="Refresh Live Data"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-4 h-4 text-teal-600" />
            <span>Export Analytics CSV</span>
          </button>
        </div>
      </div>

      {/* Top Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Disposed Inventory Waste</span>
          <div className="text-2xl font-extrabold text-rose-600">${disposalStats.totalEstimatedLoss || 0}</div>
          <p className="text-xs text-slate-500">{disposalStats.totalDisposedUnits} units safely destroyed</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Procurement Spend</span>
          <div className="text-2xl font-extrabold text-teal-700">
            ${purchaseTrends.reduce((s, p) => s + (p.totalSpend || 0), 0).toLocaleString()}
          </div>
          <p className="text-xs text-slate-500">Total expenditure (last 6 months)</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Batch Lots</span>
          <div className="text-2xl font-extrabold text-navy-950">
            {expiryStatusDistribution.reduce((s, e) => s + (e.batches || 0), 0)} Lots
          </div>
          <p className="text-xs text-emerald-600 font-semibold">Tracked under FEFO protocol</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Therapeutic Categories</span>
          <div className="text-2xl font-extrabold text-blue-700">{categoryDistribution.length} Classes</div>
          <p className="text-xs text-slate-500">Active formulary segments</p>
        </div>
      </div>

      {/* 6 Interactive Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1: Monthly Inventory Growth */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">1. Monthly Inventory Growth & Inflow</h3>
              <p className="text-xs text-slate-400">Net physical units added vs dispensed per month</p>
            </div>
            <span className="text-[10px] font-bold bg-teal-50 text-teal-700 px-2 py-0.5 rounded">Units</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyInventoryGrowth} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="inbound" stroke="#0D9488" fillOpacity={1} fill="url(#growthGrad)" name="Inbound Stock" />
                <Area type="monotone" dataKey="netGrowth" stroke="#0284C7" fill="none" strokeWidth={2} name="Net Growth" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: Medicine Category Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">2. Medicine Category Distribution</h3>
              <p className="text-xs text-slate-400">Total formulary stock units and valuation by class</p>
            </div>
            <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Class Breakdown</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={categoryDistribution} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                <XAxis type="number" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis dataKey="name" type="category" width={110} stroke="#475569" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="stockUnits" fill="#0284C7" name="Stock Units" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 3: Expiry Status Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">3. Expiry Status Distribution</h3>
              <p className="text-xs text-slate-400">Batch volume breakdown across 4 FEFO safety thresholds</p>
            </div>
            <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded">FEFO Tiers</span>
          </div>

          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expiryStatusDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={5}
                  dataKey="units"
                  nameKey="name"
                >
                  {expiryStatusDistribution.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color || PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 4: Monthly Stock Movement */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">4. Monthly Stock Movement</h3>
              <p className="text-xs text-slate-400">Inbound receipts, outbound dispensing, and adjustments</p>
            </div>
            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">Transactions</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyStockMovement} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="inbound" fill="#10B981" name="Inbound" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outbound" fill="#0284C7" name="Outbound" radius={[4, 4, 0, 0]} />
                <Bar dataKey="disposals" fill="#EF4444" name="Disposals" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 5: Purchase Trends */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">5. Procurement & Purchase Trends</h3>
              <p className="text-xs text-slate-400">Total procurement capital expenditure and orders over time</p>
            </div>
            <span className="text-[10px] font-bold bg-teal-50 text-teal-700 px-2 py-0.5 rounded">USD ($)</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={purchaseTrends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="totalSpend" fill="#0F766E" name="Total Spend ($)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 6: Disposal Statistics */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">6. Biomedical Disposal Statistics</h3>
              <p className="text-xs text-slate-400">Hazardous waste destruction by root cause reason</p>
            </div>
            <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded">Destruction Audit</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={disposalStats.reasonBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="reason" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderRadius: '10px', color: '#fff', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="quantity" fill="#EF4444" name="Disposed Units" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
