import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  User,
  Clock,
  ExternalLink,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function PrescriptionReview() {
  const toast = useToast();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Review Modals
  const [selectedRx, setSelectedRx] = useState(null);
  const [reviewAction, setReviewAction] = useState('VERIFY'); // 'VERIFY' or 'REJECT'
  const [doctorNote, setDoctorNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchPendingPrescriptions();
  }, []);

  const fetchPendingPrescriptions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/doctor/prescriptions', { params: { status: 'PENDING' } });
      if (res.data.success) {
        setPrescriptions(res.data.prescriptions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReview = (rx, action) => {
    setSelectedRx(rx);
    setReviewAction(action);
    setDoctorNote(action === 'VERIFY' ? 'Verified clinical suitability and dosage appropriateness.' : '');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      if (reviewAction === 'VERIFY') {
        await api.post(`/doctor/prescriptions/${selectedRx.id}/verify`, { notes: doctorNote });
        toast.success(`Prescription ${selectedRx.prescriptionNumber} verified & signed`);
      } else {
        await api.post(`/doctor/prescriptions/${selectedRx.id}/reject`, { reason: doctorNote });
        toast.warning(`Prescription ${selectedRx.prescriptionNumber} rejected`);
      }
      setSelectedRx(null);
      fetchPendingPrescriptions();
    } catch (err) {
      const msg = err.response?.data?.message || 'Review action failed';
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-navy-950">Clinical Prescription Review Queue</h1>
        <p className="text-xs text-slate-500">Examine digitized patient-submitted prescriptions, verify OCR extraction, and sign off</p>
      </div>

      {/* Review Queue Cards */}
      {loading ? (
        <CardSkeleton count={3} />
      ) : prescriptions.length === 0 ? (
        <EmptyState
          icon={CheckCircle}
          title="All Prescriptions Reviewed"
          description="There are currently no pending prescription submissions awaiting clinical approval."
        />
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => (
            <div
              key={rx.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4 hover:border-blue-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-navy-950">{rx.prescriptionNumber}</span>
                      <Badge status="PENDING" size="sm" />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Submitted by: <strong className="text-slate-800">{rx.patient?.name}</strong> ({rx.patient?.email})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenReview(rx, 'VERIFY')}
                    className="px-3.5 py-1.5 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-colors shadow-sm flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Approve & Sign</span>
                  </button>
                  <button
                    onClick={() => handleOpenReview(rx, 'REJECT')}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs hover:bg-rose-100 transition-colors flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>

              {/* Grid: Extracted Items & Upload notes */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="md:col-span-2 space-y-2">
                  <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block">
                    Digitized Prescription Items ({rx.items?.length || 0})
                  </span>
                  <div className="space-y-2">
                    {rx.items?.map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{item.medicineName}</span>
                          <span className="font-mono text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded">
                            {item.dosage}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-slate-500 text-[11px]">
                          <span>Freq: {item.frequency}</span>
                          <span>Dur: {item.duration}</span>
                        </div>
                        {item.instructions && (
                          <p className="text-slate-600 text-[11px] italic pt-1 border-t border-slate-200/50">
                            Instructions: {item.instructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block">
                    Source & Notes
                  </span>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                    <p><strong>Diagnosis:</strong> {rx.diagnosis || 'Digitized Patient Upload'}</p>
                    {rx.notes && (
                      <p className="text-slate-500 font-mono text-[10px] line-clamp-4">
                        {rx.notes}
                      </p>
                    )}
                    {rx.scannedImageUrl && (
                      <a
                        href={rx.scannedImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-600 font-bold hover:underline flex items-center gap-1 text-[11px] pt-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Scanned Document</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Confirmation Modal */}
      <Modal
        isOpen={!!selectedRx}
        onClose={() => setSelectedRx(null)}
        title={reviewAction === 'VERIFY' ? 'Approve & Clinically Sign Prescription' : 'Flag / Reject Prescription'}
      >
        {selectedRx && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><strong>Prescription:</strong> {selectedRx.prescriptionNumber}</p>
              <p><strong>Patient:</strong> {selectedRx.patient?.name}</p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                {reviewAction === 'VERIFY' ? 'Physician Verification Clinical Notes' : 'Clinical Rejection Reason *'}
              </label>
              <textarea
                rows={3}
                required={reviewAction === 'REJECT'}
                value={doctorNote}
                onChange={(e) => setDoctorNote(e.target.value)}
                placeholder={reviewAction === 'VERIFY' ? 'e.g. Dose reviewed. Patient advised to take with food.' : 'e.g. Contraindicated dosage or illegible image...'}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="pt-3 border-t flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedRx(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg text-white text-xs font-bold ${
                  reviewAction === 'VERIFY' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {actionLoading ? 'Processing...' : reviewAction === 'VERIFY' ? 'Sign & Verify' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
