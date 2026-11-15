import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Layers,
  Clock,
  AlertTriangle,
  ShoppingCart,
  Trash2,
  PlusCircle,
  ArrowRight,
  TrendingUp,
  FileText,
  DollarSign,
  Truck,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
} from 'lucide-react';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import api from '../../api/axios';

export default function PharmacistDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/inventory/dashboard-stats');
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
  const recentTransactions = data?.recentTransactions || [];
  const recentDisposals = data?.recentDisposals || [];
  const recentPurchases = data?.recentPurchases || [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-navy-900 to-slate-900 rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[11px] font-bold uppercase tracking-wider">
            <span>Dispensary Station & Inventory Control</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Active Pharmacy Inventory Dashboard</h1>
          <p className="text-xs text-slate-300">
            Real-time batch tracking, expiration countdowns, low-stock reorder triggers, and safe biomedical disposal.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/pharmacist/expiry-tracker"
            className="px-4 py-2 rounded-xl bg-teal-500 text-white font-bold text-xs hover:bg-teal-400 transition-colors shadow-md shadow-teal-500/30 flex items-center gap-1.5"
          >
            <Clock className="w-4 h-4" />
            <span>Expiry Tracker</span>
          </Link>
          <Link
            to="/pharmacist/batches"
            className="px-4 py-2 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4" />
            <span>Manage Batches</span>
          </Link>
        </div>
      </div>

      {/* Quick Action Shortcuts Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/pharmacist/add-medicine"
          className="p-3.5 rounded-xl bg-white border border-slate-200/90 hover:border-teal-400 hover:shadow-md transition-all flex items-center gap-3 group"
        >
          <div className="p-2.5 rounded-lg bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition-colors">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Add Medicine</p>
            <p className="text-[10px] text-slate-400">New formulary item</p>
          </div>
        </Link>

        <Link
          to="/pharmacist/batches"
          className="p-3.5 rounded-xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-md transition-all flex items-center gap-3 group"
        >
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Receive Batch</p>
            <p className="text-[10px] text-slate-400">Log incoming stock</p>
          </div>
        </Link>

        <Link
          to="/pharmacist/low-stock"
          className="p-3.5 rounded-xl bg-white border border-slate-200/90 hover:border-amber-400 hover:shadow-md transition-all flex items-center gap-3 group"
        >
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Low Stock Reorder</p>
            <p className="text-[10px] text-slate-400">Restock shortages</p>
          </div>
        </Link>

        <Link
          to="/pharmacist/disposals"
          className="p-3.5 rounded-xl bg-white border border-slate-200/90 hover:border-rose-400 hover:shadow-md transition-all flex items-center gap-3 group"
        >
          <div className="p-2.5 rounded-lg bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Safe Disposal</p>
            <p className="text-[10px] text-slate-400">Certified destruction</p>
          </div>
        </Link>
      </div>

      {/* 5 Pharmacist KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Catalog Medicines"
          value={stats.totalMedicines || 0}
          subtitle="Formulary items"
          icon={Package}
          color="navy"
          trend="up"
          trendLabel="Formulary active"
        />
        <StatsCard
          title="Available Units"
          value={stats.availableStockUnits || 0}
          subtitle="Safe in stock"
          icon={Layers}
          color="teal"
          trend="up"
          trendLabel="FEFO ready"
        />
        <StatsCard
          title="Expiring Soon"
          value={stats.expiringSoonCount || 0}
          subtitle="Within 30 days"
          icon={Clock}
          color="amber"
          trend="up"
          trendLabel="High priority"
        />
        <StatsCard
          title="Expired Units"
          value={stats.expiredStockUnits || 0}
          subtitle="Quarantined"
          icon={AlertTriangle}
          color="rose"
          trend="down"
          trendLabel="Pending disposal"
        />
        <StatsCard
          title="Low Stock Items"
          value={stats.lowStockCount || 0}
          subtitle="Below reorder mark"
          icon={ShoppingCart}
          color="blue"
          trend="neutral"
          trendLabel="Reorder needed"
        />
      </div>

      {/* Recent Stock Transactions Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-teal-600" />
              <span>Recent Inventory Transactions Ledger</span>
            </h3>
            <p className="text-xs text-slate-500">Immutable audit trace of stock movements, dispensations, disposals & cycle counts</p>
          </div>
          <Link
            to="/pharmacist/low-stock"
            className="text-xs font-semibold text-teal-600 hover:underline flex items-center gap-1"
          >
            <span>Full Ledger in Low Stock Module</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Date / Time</th>
                <th className="py-2.5 px-3">Movement Type</th>
                <th className="py-2.5 px-3">Medicine</th>
                <th className="py-2.5 px-3">Batch Lot</th>
                <th className="py-2.5 px-3">Quantity Delta</th>
                <th className="py-2.5 px-3">New Balance</th>
                <th className="py-2.5 px-3">Reference / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400">
                    No recent inventory transactions recorded
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => {
                  const isPositive = tx.quantity > 0;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          tx.type === 'INBOUND'
                            ? 'bg-emerald-100 text-emerald-800'
                            : tx.type === 'DISPENSED'
                            ? 'bg-blue-100 text-blue-800'
                            : tx.type === 'DISPOSAL'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {tx.medicine?.name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {tx.batch?.batchNumber || '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold">
                        <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
                          {isPositive ? `+${tx.quantity}` : tx.quantity} units
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {tx.newQuantity} units
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600">
                        <span className="font-mono text-slate-500 mr-1">[{tx.referenceNumber || 'N/A'}]</span>
                        {tx.reason || 'Standard transaction'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two Columns: Recent Purchase Orders & Disposal Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Purchases */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Recent Purchase Orders</h3>
              <p className="text-xs text-slate-400">Inbound pharmaceutical replenishment</p>
            </div>
            <Link to="/pharmacist/purchases" className="text-xs font-semibold text-teal-600 hover:underline">
              View All Orders →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentPurchases.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No recent purchase orders</p>
            ) : (
              recentPurchases.map((po) => (
                <div key={po.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-mono font-bold text-xs text-slate-900">{po.orderNumber}</p>
                    <p className="text-[11px] text-slate-500">{po.supplier?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-xs text-slate-900">${Number(po.totalAmount).toFixed(2)}</p>
                    <Badge status={po.status} size="sm" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Safe Disposals */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Biomedical Disposal Records</h3>
              <p className="text-xs text-slate-400">Certified destruction of expired stock</p>
            </div>
            <Link to="/pharmacist/disposals" className="text-xs font-semibold text-teal-600 hover:underline">
              View All Disposals →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentDisposals.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No disposal records logged yet</p>
            ) : (
              recentDisposals.map((d) => (
                <div key={d.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-xs text-slate-900">{d.medicineName}</p>
                    <p className="font-mono text-[11px] text-teal-700">{d.certificateNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-xs text-rose-600">{d.quantity} units</p>
                    <span className="text-[10px] text-slate-400">{d.disposalMethod}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
