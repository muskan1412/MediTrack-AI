import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  AlertTriangle,
  Shield,
  Activity,
  HeartPulse,
  Info,
} from 'lucide-react';
import api from '../../api/axios';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';

export default function MedicineSafetyReferences() {
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchSafetyReferences();
  }, []);

  const fetchSafetyReferences = async () => {
    try {
      setLoading(true);
      const res = await api.get('/doctor/safety-references');
      if (res.data.success) {
        setReferences(res.data.references);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = references.filter((r) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      r.medicineName.toLowerCase().includes(term) ||
      r.category.toLowerCase().includes(term) ||
      r.contraindications.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Clinical Medicine Safety References</h1>
          <p className="text-xs text-slate-500">Official FDA black-box warnings, renal/hepatic dosing adjustments, and pregnancy safety categories</p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by drug name or contraindication..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Cards */}
      {loading ? (
        <CardSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Safety References Found"
          description="No clinical pharmacology monographs matched your search term."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filtered.map((ref) => (
            <div
              key={ref.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4 hover:border-blue-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{ref.medicineName}</h3>
                    <p className="text-xs text-slate-500">{ref.category}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                    Pregnancy: {ref.pregnancyCategory}
                  </span>
                </div>
              </div>

              {/* Black Box Warning */}
              {ref.blackBoxWarning && ref.blackBoxWarning !== 'None' && (
                <div className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-300 text-xs space-y-1">
                  <div className="flex items-center gap-2 font-bold text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="uppercase tracking-wider">FDA Black Box Warning</span>
                  </div>
                  <p className="text-rose-950 font-medium pl-6">{ref.blackBoxWarning}</p>
                </div>
              )}

              {/* Adjustments and Contraindications */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Renal Dosage Adjustment</span>
                  <p className="text-slate-800 font-medium">{ref.renalDoseAdjustment}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Hepatic Adjustment</span>
                  <p className="text-slate-800 font-medium">{ref.hepaticDoseAdjustment}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Contraindications</span>
                  <p className="text-slate-800 font-medium">{ref.contraindications}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
