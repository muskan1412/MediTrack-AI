import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  FileText,
  Search,
  User,
  Clock,
  Shield,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';

export default function VerificationHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/doctor/verification-history');
      if (res.data.success) {
        setHistory(res.data.history);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = history.filter((h) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      h.prescriptionNumber.toLowerCase().includes(term) ||
      (h.patient && h.patient.name.toLowerCase().includes(term)) ||
      (h.doctor && h.doctor.name.toLowerCase().includes(term)) ||
      (h.notes && h.notes.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-navy-950">Clinical Verification & Review History</h1>
        <p className="text-xs text-slate-500">Documented physician approvals and clinical rejections with timestamps</p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Rx number, patient, or physician note..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="saas-table-container">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No Verification History Found"
            description="Verified or rejected prescription actions will be recorded here with physician signatures."
            className="m-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="saas-table">
              <thead>
                <tr>
                  <th className="py-3 px-4">Rx Number</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Reviewing Physician</th>
                  <th className="py-3 px-4">Clinical Decision</th>
                  <th className="py-3 px-4">Physician Notes / Reason</th>
                  <th className="py-3 px-4 text-right">Verification Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900">{item.prescriptionNumber}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{item.patient?.name}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      {item.doctor?.name || 'Dr. Attending'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={item.status} size="sm" />
                    </td>
                    <td className="py-3 px-4 max-w-sm text-slate-700">
                      {item.rejectionReason ? (
                        <span className="text-rose-700 font-medium">Rejection Reason: {item.rejectionReason}</span>
                      ) : (
                        item.notes || 'Approved following clinical review'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-400">
                      {new Date(item.verifiedAt || item.updatedAt).toLocaleString()}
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
