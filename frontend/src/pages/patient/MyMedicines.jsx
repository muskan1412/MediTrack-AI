import React, { useState, useEffect } from 'react';
import {
  HeartPulse,
  Pill,
  Thermometer,
  User,
  Clock,
  Sparkles,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';

export default function MyMedicines() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const res = await api.get('/patient/my-medicines');
      if (res.data.success) {
        setMedicines(res.data.medicines);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">My Virtual Medicine Cabinet</h1>
          <p className="text-xs text-slate-500">Active medications, doctor instructions, and safe home storage guidelines</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/drug-interactions"
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <span>Check Drug Interactions</span>
          </Link>
          <Link
            to="/ai-assistant"
            className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all shadow-md flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>Ask Medicine AI</span>
          </Link>
        </div>
      </div>

      {/* Grid of medicines */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : medicines.length === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title="Your Cabinet is Currently Empty"
          description="Upload a prescription or request your doctor to prescribe therapies to populate your medication cabinet."
          actionLabel="Upload Prescription Now"
          actionLink="/patient/upload"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {medicines.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4 hover:border-teal-300 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                    <Pill className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{m.medicineName}</h3>
                    {m.genericName && (
                      <p className="text-xs text-slate-400 italic">{m.genericName}</p>
                    )}
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Dosage & Strength</span>
                  <span className="font-bold text-slate-800">{m.dosage}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Frequency</span>
                  <span className="font-bold text-slate-800">{m.frequency}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-100 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-teal-900">
                  <Thermometer className="w-3.5 h-3.5 text-teal-600" />
                  <span>Storage: {m.storageCondition}</span>
                </div>
                <p className="text-slate-600">
                  <strong>Patient Instructions:</strong> {m.instructions}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Prescribed by <strong>{m.doctorName}</strong></span>
                <span className="font-mono text-[10px]">{m.prescriptionNumber}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
