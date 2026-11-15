import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Printer,
  Calendar,
  CheckCircle,
  Clock,
  User,
  ArrowRight,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { exportToPDF } from '../../utils/exportUtils';
import { Link } from 'react-router-dom';

export default function PrescriptionHistory() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/patient/prescriptions');
      if (res.data.success) {
        setPrescriptions(res.data.prescriptions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = (rx) => {
    const columns = ['Medicine', 'Dosage', 'Frequency', 'Duration', 'Instructions'];
    const rows = rx.items.map((i) => [
      i.medicineName,
      i.dosage,
      i.frequency,
      i.duration,
      i.instructions || 'As directed',
    ]);

    exportToPDF({
      title: `Personal Medical Prescription #${rx.prescriptionNumber}`,
      subtitle: `Physician: ${rx.doctor?.name || 'Attending Staff'} | Date: ${new Date(rx.createdAt).toLocaleDateString()}`,
      columns,
      rows,
      fileName: `Prescription_${rx.prescriptionNumber}.pdf`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">My Prescription History</h1>
          <p className="text-xs text-slate-500">Archive of digitized, verified, and active healthcare prescriptions</p>
        </div>
        <Link
          to="/patient/upload"
          className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all shadow-md flex items-center gap-1.5"
        >
          <FileText className="w-4 h-4" />
          <span>Upload New Prescription</span>
        </Link>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : prescriptions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Prescriptions On File"
          description="Upload your physical prescription to digitize, verify, and automatically schedule dosages."
          actionLabel="Upload Prescription"
          actionLink="/patient/upload"
        />
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => (
            <div
              key={rx.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4 hover:border-teal-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-navy-950">{rx.prescriptionNumber}</span>
                      <Badge status={rx.status} size="sm" />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Issued on {new Date(rx.createdAt).toLocaleDateString()} by{' '}
                      <strong>{rx.doctor?.name || 'Physician Review Team'}</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleDownloadPDF(rx)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4 text-teal-600" />
                  <span>Download Signed PDF</span>
                </button>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800">
                  Diagnosis: <span className="font-normal text-slate-600">{rx.diagnosis || 'Clinical Consult'}</span>
                </p>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 uppercase text-[10px] font-bold text-slate-700">
                    <tr>
                      <th className="py-2 px-3">Medicine</th>
                      <th className="py-2 px-3">Dosage</th>
                      <th className="py-2 px-3">Frequency</th>
                      <th className="py-2 px-3">Duration</th>
                      <th className="py-2 px-3">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rx.items?.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{it.medicineName}</td>
                        <td className="py-2.5 px-3">{it.dosage}</td>
                        <td className="py-2.5 px-3">{it.frequency}</td>
                        <td className="py-2.5 px-3">{it.duration}</td>
                        <td className="py-2.5 px-3 text-slate-500 italic">{it.instructions || 'As directed'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
