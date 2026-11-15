import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Search,
  FileText,
  Clock,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  Pill,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';

export default function PatientRecords() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const res = await api.get('/doctor/patients');
      if (res.data.success) {
        setPatients(res.data.patients);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter((p) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(term) ||
      p.email.toLowerCase().includes(term) ||
      (p.phone && p.phone.includes(term))
    );
  });

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Patient Clinical Records Roster</h1>
          <p className="text-xs text-slate-500">Comprehensive patient history, active prescribed therapies, and adherence logs</p>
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
            placeholder="Search patient name, email, or telephone..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Patients Roster */}
      <div className="saas-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : filteredPatients.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="No Patients Found"
            description="No patient accounts matched your clinical search query."
            className="m-6"
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPatients.map((p) => {
              const isExpanded = expandedId === p.id;
              const rxCount = p.prescriptionsReceived?.length || 0;
              const activeRemindersCount = p.reminders?.length || 0;

              return (
                <div key={p.id} className="p-4 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                        {p.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{p.name}</h3>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {p.email}
                          </span>
                          {p.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {p.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <span className="font-bold text-slate-900 text-xs block">{rxCount} Prescriptions</span>
                        <span className="text-[10px] text-teal-600 font-semibold">{activeRemindersCount} Active Reminders</span>
                      </div>
                      <button
                        onClick={() => toggleExpand(p.id)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs flex items-center gap-1 font-semibold"
                      >
                        <span>{isExpanded ? 'Hide History' : 'Clinical History'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Medical History */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-slate-100 pl-4 sm:pl-12 space-y-4 animate-fade-in">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span>Prescription History ({rxCount})</span>
                      </h4>

                      {rxCount === 0 ? (
                        <p className="text-xs text-slate-400">No prescriptions on record for this patient.</p>
                      ) : (
                        <div className="space-y-3">
                          {p.prescriptionsReceived.map((rx) => (
                            <div key={rx.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-blue-900">{rx.prescriptionNumber}</span>
                                <Badge status={rx.status} size="sm" />
                              </div>
                              <p><strong>Diagnosis:</strong> {rx.diagnosis || 'General Consultation'}</p>
                              <div className="space-y-1 pt-1 border-t border-slate-200/60">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Medications:</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {rx.items?.map((item) => (
                                    <div key={item.id} className="p-2 rounded bg-white border border-slate-200 text-[11px]">
                                      <p className="font-bold text-slate-900">{item.medicineName}</p>
                                      <p className="text-slate-500">{item.dosage} • {item.frequency} ({item.duration})</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
