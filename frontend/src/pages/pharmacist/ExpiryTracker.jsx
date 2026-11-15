import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  SlidersHorizontal,
  DollarSign,
  TrendingDown,
  ArrowRight,
  Shield,
  Layers,
  Bell,
  RefreshCw,
  Sparkles,
  Lock,
  Unlock,
  Calendar,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import { useToast } from '../../context/ToastContext';

export default function ExpiryTracker() {
  const toast = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [batches, setBatches] = useState([]);
  const [fefoList, setFefoList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState('ALL'); // 'ALL', 'EXPIRED', '30', '60', '90', 'SAFE'
  const [activeTab, setActiveTab] = useState('BATCHES'); // 'BATCHES' | 'FEFO'
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    fetchExpiryData();
  }, [selectedTier]);

  const fetchExpiryData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedTier === 'EXPIRED') params.daysFilter = 'EXPIRED';
      else if (selectedTier === '30') params.daysFilter = '30';
      else if (selectedTier === '60') params.daysFilter = '60';
      else if (selectedTier === '90') params.daysFilter = '90';
      else if (selectedTier === 'SAFE') params.tier = 'SAFE';

      const [statsRes, trackerRes, fefoRes] = await Promise.all([
        api.get('/expiry/stats'),
        api.get('/expiry/tracker', { params }),
        api.get('/expiry/fefo-suggestions'),
      ]);

      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
      }
      if (trackerRes.data.success) {
        setBatches(trackerRes.data.batches);
      }
      if (fefoRes.data.success) {
        setFefoList(fefoRes.data.suggestions || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAlerts = async () => {
    setAlertLoading(true);
    setAlertMessage('');
    try {
      const res = await api.post('/expiry/alerts/generate');
      if (res.data.success) {
        setAlertMessage(res.data.message);
        setTimeout(() => setAlertMessage(''), 5000);
      }
    } catch (err) {
      setAlertMessage(err.response?.data?.message || 'Failed to scan alerts');
    } finally {
      setAlertLoading(false);
    }
  };

  const handleQuarantine = async (batchId, batchNumber, isQuarantined) => {
    try {
      if (isQuarantined) {
        await api.post(`/batches/${batchId}/release`, { reason: 'Clinical safety verification cleared' });
        toast.success(`Batch ${batchNumber} released from quarantine`);
      } else {
        await api.post(`/batches/${batchId}/quarantine`, { reason: 'Quarantined due to near-expiry monitoring' });
        toast.warning(`Batch ${batchNumber} placed in quarantine`);
      }
      fetchExpiryData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Quarantine update failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Smart Multi-Tier Expiry Tracker</h1>
          <p className="text-xs text-slate-500">
            30, 60, and 90-day surveillance eliminating expired pharmaceutical waste with FEFO rotation
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerateAlerts}
            disabled={alertLoading}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all shadow-sm flex items-center gap-1.5"
            title="Scan inventory and generate notifications without duplicates"
          >
            <Bell className="w-3.5 h-3.5 text-amber-500" />
            <span>{alertLoading ? 'Scanning...' : 'Scan Expiry Alerts'}</span>
          </button>
          <Link
            to="/pharmacist/expiry-calendar"
            className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4 text-teal-400" />
            <span>Expiry Calendar</span>
          </Link>
        </div>
      </div>

      {alertMessage && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
          <span>{alertMessage}</span>
          <button onClick={() => setAlertMessage('')} className="font-bold text-amber-700 text-xs">Dismiss</button>
        </div>
      )}

      {/* 4-Tier Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tier 1: Expired */}
        <div
          onClick={() => { setSelectedTier('EXPIRED'); setActiveTab('BATCHES'); }}
          className={`p-5 rounded-2xl border cursor-pointer transition-all ${
            selectedTier === 'EXPIRED'
              ? 'bg-rose-50 border-rose-300 shadow-md ring-2 ring-rose-400/20'
              : 'bg-white border-slate-200/90 hover:border-rose-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Critically Expired</span>
            <span className="p-2 rounded-lg bg-rose-100 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-rose-950 mt-2">{stats?.expired?.count || 0} Batches</div>
          <p className="text-xs text-rose-700 font-semibold mt-1">Loss: ${stats?.expired?.valuation || 0}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">{stats?.expired?.units || 0} units for disposal</span>
        </div>

        {/* Tier 2: 30 Days */}
        <div
          onClick={() => { setSelectedTier('30'); setActiveTab('BATCHES'); }}
          className={`p-5 rounded-2xl border cursor-pointer transition-all ${
            selectedTier === '30'
              ? 'bg-amber-50 border-amber-300 shadow-md ring-2 ring-amber-400/20'
              : 'bg-white border-slate-200/90 hover:border-amber-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">&le; 30 Days (Critical)</span>
            <span className="p-2 rounded-lg bg-amber-100 text-amber-600">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-amber-950 mt-2">{stats?.critical30?.count || 0} Batches</div>
          <p className="text-xs text-amber-700 font-semibold mt-1">Value: ${stats?.critical30?.valuation || 0}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">{stats?.critical30?.units || 0} units priority dispensing</span>
        </div>

        {/* Tier 3: 60 to 90 Days */}
        <div
          onClick={() => { setSelectedTier('90'); setActiveTab('BATCHES'); }}
          className={`p-5 rounded-2xl border cursor-pointer transition-all ${
            selectedTier === '90'
              ? 'bg-blue-50 border-blue-300 shadow-md ring-2 ring-blue-400/20'
              : 'bg-white border-slate-200/90 hover:border-blue-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">31 - 90 Days (Warning)</span>
            <span className="p-2 rounded-lg bg-blue-100 text-blue-600">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-blue-950 mt-2">{stats?.warningTotal?.count || 0} Batches</div>
          <p className="text-xs text-blue-700 font-semibold mt-1">Value: ${stats?.warningTotal?.valuation || 0}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">FEFO front-line rotation</span>
        </div>

        {/* Tier 4: Safe Shelf Life */}
        <div
          onClick={() => { setSelectedTier('SAFE'); setActiveTab('BATCHES'); }}
          className={`p-5 rounded-2xl border cursor-pointer transition-all ${
            selectedTier === 'SAFE'
              ? 'bg-emerald-50 border-emerald-300 shadow-md ring-2 ring-emerald-400/20'
              : 'bg-white border-slate-200/90 hover:border-emerald-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Safe Shelf Life</span>
            <span className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-950 mt-2">{stats?.safe?.count || 0} Batches</div>
          <p className="text-xs text-emerald-700 font-semibold mt-1">Value: ${stats?.safe?.valuation || 0}</p>
          <span className="text-[10px] text-slate-400 block mt-0.5">&gt; 90 days validity</span>
        </div>
      </div>

      {/* Main Tab Controls: Batches vs FEFO Rotation Suggestions */}
      <div className="flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActiveTab('BATCHES')}
            className={`pb-3 text-xs font-bold transition-all relative ${
              activeTab === 'BATCHES'
                ? 'text-navy-950 border-b-2 border-teal-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Batch Expiry Surveillance ({batches.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('FEFO')}
            className={`pb-3 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
              activeTab === 'FEFO'
                ? 'text-navy-950 border-b-2 border-teal-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>FEFO Stock Rotation Suggestions ({fefoList.length})</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: BATCH EXPIRY SURVEILLANCE */}
      {activeTab === 'BATCHES' && (
        <div className="space-y-4">
          {/* Quick Filter Buttons */}
          <div className="flex flex-wrap items-center justify-between bg-white rounded-xl border border-slate-200/90 p-2 text-xs gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'ALL', label: 'All Batches' },
                { id: 'EXPIRED', label: 'Expired' },
                { id: '30', label: '< 30 Days' },
                { id: '60', label: '< 60 Days' },
                { id: '90', label: '< 90 Days' },
                { id: 'SAFE', label: 'Safe (>90d)' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTier(t.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                    selectedTier === t.id
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400 font-medium px-2">
              Showing {batches.length} batches
            </span>
          </div>

          {/* Batches Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 text-center text-slate-400 text-xs">Scanning expiry dates...</div>
            ) : batches.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">No batches found in this category</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Batch Number</th>
                      <th className="py-3 px-4">Medicine</th>
                      <th className="py-3 px-4">Expiration Date</th>
                      <th className="py-3 px-4">Days Left</th>
                      <th className="py-3 px-4">Units in Stock</th>
                      <th className="py-3 px-4">Valuation</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">FEFO Action Protocol</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batches.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{b.batchNumber}</td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{b.medicine?.name}</p>
                          <p className="text-[11px] text-slate-400 italic">{b.medicine?.genericName}</p>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          <span className={b.isExpired ? 'text-rose-600 font-bold' : b.daysRemaining <= 30 ? 'text-amber-600 font-bold' : 'text-slate-800'}>
                            {new Date(b.expiryDate).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {b.daysRemaining < 0 ? (
                            <span className="text-rose-600 font-extrabold">Expired ({Math.abs(b.daysRemaining)}d ago)</span>
                          ) : (
                            <span className={b.daysRemaining <= 30 ? 'text-amber-600' : 'text-slate-700'}>
                              {b.daysRemaining} days
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{b.currentQuantity} units</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">${b.valuation.toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <Badge status={b.status} size="sm" />
                        </td>
                        <td className="py-3 px-4 max-w-xs text-[11px] font-medium text-slate-700">
                          {b.actionRecommendation}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Quarantine toggle button */}
                            <button
                              onClick={() => handleQuarantine(b.id, b.batchNumber, b.isQuarantined)}
                              className={`p-1.5 rounded-lg text-xs font-bold transition-colors ${
                                b.isQuarantined
                                  ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title={b.isQuarantined ? 'Release from Quarantine' : 'Quarantine Batch'}
                            >
                              {b.isQuarantined ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                            </button>

                            {b.isExpired ? (
                              <Link
                                to="/pharmacist/disposals"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] hover:bg-rose-700 transition-colors shadow-sm"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Dispose</span>
                              </Link>
                            ) : (
                              <Link
                                to="/pharmacist/batches"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px] hover:bg-slate-200 transition-colors"
                              >
                                <SlidersHorizontal className="w-3 h-3" />
                                <span>Manage</span>
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: FEFO STOCK ROTATION SUGGESTIONS */}
      {activeTab === 'FEFO' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-navy-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>FEFO (First Expiring, First Out) Operational Rotation Guide</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Always prioritize dispensing the earliest expiring lot to avoid write-offs and ensure product safety.
              </p>
            </div>
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1 rounded-lg">
              {fefoList.length} Formulary Items Evaluated
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {fefoList.map((f) => (
              <div key={f.medicineId} className="py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{f.medicineName}</span>
                    <span className="text-xs text-slate-400 italic">({f.genericName})</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {f.categoryName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Total Active Stock: <strong className="text-slate-800">{f.totalActiveStock} units</strong> across {f.totalBatchesCount} batches
                  </p>
                </div>

                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                  <div className="text-xs">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Primary FEFO Batch:</span>
                    <span className="font-mono font-bold text-teal-700">{f.primaryDispenseBatch.batchNumber}</span>
                  </div>
                  <div className="text-xs">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Expires:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {new Date(f.primaryDispenseBatch.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="text-xs">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Days Left:</span>
                    <span className={`font-bold ${f.primaryDispenseBatch.daysRemaining <= 30 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {f.primaryDispenseBatch.daysRemaining} days
                    </span>
                  </div>
                  <div className="text-xs">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Available Units:</span>
                    <span className="font-bold text-slate-900">{f.primaryDispenseBatch.availableQuantity}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
