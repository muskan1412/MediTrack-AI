import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  Plus,
  Search,
  Filter,
  FileCheck2,
  AlertTriangle,
  Download,
  Printer,
  ShieldAlert,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { exportToPDF } from '../../utils/exportUtils';

export default function PrescriptionManagement() {
  const toast = useToast();
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // New Rx Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rxForm, setRxForm] = useState({
    patientId: '',
    diagnosis: '',
    notes: '',
    items: [
      { medicineName: 'Amoxil 500', dosage: '500 mg', frequency: 'Three times daily', duration: '7 Days', instructions: 'Take with food and full glass of water' },
    ],
  });

  const [interactionWarnings, setInteractionWarnings] = useState([]);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchPrescriptions();
    fetchPatientsAndMeds();
  }, [statusFilter]);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/doctor/prescriptions', {
        params: { status: statusFilter !== 'ALL' ? statusFilter : undefined, search: search || undefined },
      });
      if (res.data.success) {
        setPrescriptions(res.data.prescriptions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientsAndMeds = async () => {
    try {
      const [patRes, medRes] = await Promise.all([
        api.get('/doctor/patients'),
        api.get('/medicines'),
      ]);
      if (patRes.data.success) {
        setPatients(patRes.data.patients);
        if (patRes.data.patients.length > 0) {
          setRxForm((prev) => ({ ...prev, patientId: patRes.data.patients[0].id }));
        }
      }
      if (medRes.data.success) setMedicines(medRes.data.medicines);
    } catch (e) {}
  };

  const handleOpenCreate = () => {
    setRxForm({
      patientId: patients.length > 0 ? patients[0].id : '',
      diagnosis: 'Essential Hypertension Stage 1 / Preventative Care',
      notes: 'Follow up in 4 weeks. Monitor baseline blood pressure twice weekly.',
      items: [
        { medicineName: 'Prinivil 10', dosage: '10 mg', frequency: 'Once daily (morning)', duration: '30 Days', instructions: 'Take with full glass of water' },
      ],
    });
    setInteractionWarnings([]);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleAddItem = () => {
    setRxForm({
      ...rxForm,
      items: [
        ...rxForm.items,
        { medicineName: 'Glucophage XR', dosage: '500 mg', frequency: 'Twice daily with meals', duration: '30 Days', instructions: 'Take with food' },
      ],
    });
  };

  const handleRemoveItem = (idx) => {
    if (rxForm.items.length <= 1) return;
    const next = [...rxForm.items];
    next.splice(idx, 1);
    setRxForm({ ...rxForm, items: next });
    checkInteractions(next);
  };

  const handleItemChange = (idx, field, val) => {
    const next = [...rxForm.items];
    next[idx][field] = val;
    setRxForm({ ...rxForm, items: next });
    if (field === 'medicineName') {
      checkInteractions(next);
    }
  };

  // Real-time Drug Interaction Check
  const checkInteractions = async (items) => {
    const names = items.map((i) => i.medicineName).filter(Boolean);
    if (names.length >= 2) {
      try {
        const res = await api.post('/ai/check-interactions', { medicines: names });
        if (res.data.success && res.data.interactions.length > 0) {
          setInteractionWarnings(res.data.interactions);
        } else {
          setInteractionWarnings([]);
        }
      } catch (e) {
        setInteractionWarnings([]);
      }
    } else {
      setInteractionWarnings([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const res = await api.post('/doctor/prescriptions', rxForm);
      if (res.data.success) {
        toast.success(`Prescription #${res.data.prescription?.prescriptionNumber} authored successfully`);
        setIsModalOpen(false);
        fetchPrescriptions();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to issue prescription';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDownloadPDF = (rx) => {
    const columns = ['Medicine Prescribed', 'Dosage', 'Frequency', 'Duration', 'Instructions'];
    const rows = rx.items.map((i) => [
      i.medicineName,
      i.dosage,
      i.frequency,
      i.duration,
      i.instructions || 'As directed',
    ]);

    exportToPDF({
      title: `Official Digital Prescription #${rx.prescriptionNumber}`,
      subtitle: `Patient: ${rx.patient?.name} | Doctor: ${rx.doctor?.name || 'Licensed Physician'} (${rx.doctor?.licenseNumber || 'MD'})`,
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
          <h1 className="text-xl font-bold text-navy-950">Prescription Writer & Clinical Registry</h1>
          <p className="text-xs text-slate-500">Author verified digital prescriptions with real-time automated pharmacology contraindication checks</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Write Digital Prescription</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchPrescriptions()}
            placeholder="Search Rx number, diagnosis, patient..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Status:</span>
          </span>
          {['ALL', 'VERIFIED', 'PENDING', 'REJECTED', 'DISPENSED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="saas-table-container">
        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : prescriptions.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No Prescriptions Found"
            description="No prescriptions matched your search query or verification status filter."
            actionLabel="Write Prescription"
            onAction={handleOpenNew}
            className="m-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="saas-table">
              <thead>
                <tr>
                  <th className="py-3 px-4">Rx Number</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Clinical Diagnosis</th>
                  <th className="py-3 px-4">Prescribed Items</th>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prescriptions.map((rx) => (
                  <tr key={rx.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900">{rx.prescriptionNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{rx.patient?.name}</p>
                      <p className="text-[11px] text-slate-400">{rx.patient?.phone || rx.patient?.email}</p>
                    </td>
                    <td className="py-3 px-4 max-w-xs font-medium text-slate-800 truncate">
                      {rx.diagnosis || 'Clinical Consult'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900">{rx.items?.length || 0} drugs</span>
                      <div className="text-[10px] text-slate-400 truncate max-w-xs">
                        {rx.items?.map((i) => i.medicineName).join(' • ')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{rx.doctor?.name || 'Attending Physician'}</p>
                      <p className="text-[10px] text-slate-400">{rx.doctor?.licenseNumber || 'MD'}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={rx.status} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDownloadPDF(rx)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-bold flex items-center gap-1 ml-auto"
                        title="Download Signed PDF Prescription"
                      >
                        <Download className="w-3.5 h-3.5 text-blue-600" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Write Prescription Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Author Digital Medical Prescription">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          {/* Real-time Drug Interaction Alert Banner */}
          {interactionWarnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5 animate-fade-in">
              <div className="flex items-center gap-2 font-bold text-rose-800">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span>CLINICAL DRUG INTERACTION DETECTED</span>
              </div>
              {interactionWarnings.map((w, idx) => (
                <div key={idx} className="pl-6 text-[11px]">
                  <strong>{w.medicineA} + {w.medicineB}</strong>: {w.description}
                  <div className="text-slate-600 font-medium">Rec: {w.clinicalRecommendation}</div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Select Patient *</label>
              <select
                value={rxForm.patientId}
                onChange={(e) => setRxForm({ ...rxForm, patientId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Clinical Diagnosis</label>
              <input
                type="text"
                required
                value={rxForm.diagnosis}
                onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                placeholder="e.g. Type 2 Diabetes / Hypertension"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Medicines Builder */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold text-slate-700 uppercase">
                Prescribed Medications ({rxForm.items.length})
              </label>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-[11px] text-blue-600 font-bold hover:underline"
              >
                + Add Medication
              </button>
            </div>

            {rxForm.items.map((row, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Drug #{idx + 1}</span>
                  {rxForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="text-rose-600 font-bold text-xs"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 uppercase">Medicine Name</label>
                    <input
                      type="text"
                      required
                      value={row.medicineName}
                      onChange={(e) => handleItemChange(idx, 'medicineName', e.target.value)}
                      placeholder="e.g. Lisinopril 10mg"
                      className="w-full px-2 py-1.5 rounded border border-slate-200 text-xs bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 uppercase">Dosage</label>
                    <input
                      type="text"
                      required
                      value={row.dosage}
                      onChange={(e) => handleItemChange(idx, 'dosage', e.target.value)}
                      placeholder="e.g. 10 mg / 1 tablet"
                      className="w-full px-2 py-1.5 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 uppercase">Frequency</label>
                    <input
                      type="text"
                      required
                      value={row.frequency}
                      onChange={(e) => handleItemChange(idx, 'frequency', e.target.value)}
                      placeholder="Once daily / Twice daily / 1-0-1"
                      className="w-full px-2 py-1.5 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 uppercase">Duration</label>
                    <input
                      type="text"
                      required
                      value={row.duration}
                      onChange={(e) => handleItemChange(idx, 'duration', e.target.value)}
                      placeholder="30 Days / 7 Days"
                      className="w-full px-2 py-1.5 rounded border border-slate-200 text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 uppercase">Instructions for Patient</label>
                  <input
                    type="text"
                    value={row.instructions}
                    onChange={(e) => handleItemChange(idx, 'instructions', e.target.value)}
                    placeholder="Take with breakfast and plenty of water"
                    className="w-full px-2 py-1.5 rounded border border-slate-200 text-xs bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Physician Clinical Notes</label>
            <textarea
              rows={2}
              value={rxForm.notes}
              onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
              placeholder="Clinical precautions, lab monitoring instructions, and follow-up timeline..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
            >
              {formLoading ? 'Signing Prescription...' : 'Sign & Issue Prescription'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
