import React, { useState, useEffect } from 'react';
import {
  Trash2,
  Plus,
  FileCheck,
  Printer,
  ShieldCheck,
  AlertTriangle,
  Award,
  Layers,
  CheckCircle,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { exportToPDF } from '../../utils/exportUtils';

export default function DisposalRecords() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Log Disposal Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    batchId: '',
    quantity: '50',
    reason: 'EXPIRED',
    disposalMethod: 'INCINERATION',
    witnessName: 'Clinical Bio-Safety Inspector',
    notes: 'Safe high-temperature incineration in compliance with medical waste protocols.',
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Certificate Preview Modal
  const [selectedCert, setSelectedCert] = useState(null);

  useEffect(() => {
    fetchDisposals();
    fetchBatches();
  }, []);

  const fetchDisposals = async () => {
    try {
      setLoading(true);
      const res = await api.get('/inventory/disposal-records');
      if (res.data.success) {
        setRecords(res.data.records);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      const res = await api.get('/batches');
      if (res.data.success) {
        // Filter to batches that have stock or are expired
        const candidates = res.data.batches.filter((b) => b.currentQuantity > 0);
        setBatches(candidates);
        if (candidates.length > 0) {
          setFormData((prev) => ({ ...prev, batchId: candidates[0].id }));
        }
      }
    } catch (e) {}
  };

  const handleOpenLog = () => {
    setFormData({
      batchId: batches.length > 0 ? batches[0].id : '',
      quantity: '50',
      reason: 'EXPIRED',
      disposalMethod: 'INCINERATION',
      witnessName: 'State Medical Waste Inspector',
      notes: 'Certified pharmaceutical destruction.',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const res = await api.post('/inventory/disposal-records', formData);
      if (res.data.success) {
        toast.success(`Disposal certificate #${res.data.record?.certificateNumber} issued`);
        setIsModalOpen(false);
        fetchDisposals();
        fetchBatches();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to log disposal';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const handlePrintCertificate = (cert) => {
    const columns = ['Field', 'Verified Destruction Specification'];
    const rows = [
      ['Certificate Number', cert.certificateNumber],
      ['Medicine Name', cert.medicineName],
      ['Batch Number', cert.batchNumber],
      ['Quantity Destroyed', `${cert.quantity} units`],
      ['Destruction Reason', cert.reason],
      ['Disposal Protocol Method', cert.disposalMethod],
      ['Authorizing Pharmacist', cert.pharmacist?.name || 'Licensed Dispensary Staff'],
      ['Verified Witness', cert.witnessName || 'Clinical Inspector'],
      ['Date of Disposal', new Date(cert.disposalDate).toLocaleString()],
      ['Regulatory Notes', cert.notes || 'Destroyed in accordance with pharmaceutical regulations'],
    ];

    exportToPDF({
      title: `Certificate of Pharmaceutical Destruction`,
      subtitle: `Official Biomedical Record #${cert.certificateNumber}`,
      columns,
      rows,
      fileName: `${cert.certificateNumber}_Destruction_Certificate.pdf`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Certified Pharmaceutical Disposal</h1>
          <p className="text-xs text-slate-500">Documented destruction chain-of-custody compliant with biomedical waste regulations</p>
        </div>
        <button
          onClick={handleOpenLog}
          className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-all shadow-md flex items-center gap-1.5"
        >
          <Trash2 className="w-4 h-4" />
          <span>Log Safe Disposal</span>
        </button>
      </div>

      {/* Table */}
      <div className="saas-table-container">
        {loading ? (
          <TableSkeleton rows={5} cols={8} />
        ) : records.length === 0 ? (
          <EmptyState
            icon={Trash2}
            title="No Disposal Records on File"
            description="When expired, damaged, or recalled stock is decommissioned, audited disposal records with destruction certificates will appear here."
            actionLabel="Log Disposal Record"
            onAction={handleOpenLog}
            className="m-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="saas-table">
              <thead>
                <tr>
                  <th className="py-3 px-4">Certificate #</th>
                  <th className="py-3 px-4">Medicine & Batch</th>
                  <th className="py-3 px-4">Units Disposed</th>
                  <th className="py-3 px-4">Disposal Method</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Authorized By / Witness</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-teal-700">{r.certificateNumber}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {r.medicineName}
                      <span className="block font-mono text-[10px] text-slate-400 font-normal">
                        Batch: {r.batchNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-extrabold text-rose-600">{r.quantity} units</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700">
                        {r.disposalMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{r.reason}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{r.pharmacist?.name || 'Pharmacist'}</p>
                      <p className="text-[10px] text-slate-400">Witness: {r.witnessName}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {new Date(r.disposalDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedCert(r)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-[11px] flex items-center gap-1 ml-auto"
                      >
                        <Printer className="w-3.5 h-3.5 text-teal-600" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Disposal Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Log Pharmaceutical Disposal">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Select Batch to Dispose *
            </label>
            <select
              value={formData.batchId}
              onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchNumber} - {b.medicine?.name} ({b.currentQuantity} units available | Exp: {new Date(b.expiryDate).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Quantity to Destroy (Units) *
              </label>
              <input
                type="number"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Disposal Reason *</label>
              <select
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
              >
                <option value="EXPIRED">EXPIRED</option>
                <option value="DAMAGED">DAMAGED / BROKEN</option>
                <option value="RECALLED">MANUFACTURER RECALL</option>
                <option value="CONTAMINATED">CONTAMINATED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Destruction Method *
              </label>
              <select
                value={formData.disposalMethod}
                onChange={(e) => setFormData({ ...formData, disposalMethod: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
              >
                <option value="INCINERATION">High-Temp Incineration (&gt;1200°C)</option>
                <option value="CHEMICAL_TREATMENT">Chemical Neutralization</option>
                <option value="ENCAPSULATION">Solid Matrix Encapsulation</option>
                <option value="RETURN_TO_VENDOR">Return to Vendor / Manufacturer</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Verified Witness</label>
              <input
                type="text"
                value={formData.witnessName}
                onChange={(e) => setFormData({ ...formData, witnessName: e.target.value })}
                placeholder="Inspector or Supervisor Name"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Disposal Notes</label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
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
              className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-50"
            >
              {formLoading ? 'Recording...' : 'Authorize Destruction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Official Certificate Dialog */}
      <Modal
        isOpen={!!selectedCert}
        onClose={() => setSelectedCert(null)}
        title="Official Certificate of Destruction"
      >
        {selectedCert && (
          <div className="space-y-4">
            <div className="p-6 rounded-2xl border-2 border-teal-600/30 bg-teal-50/20 space-y-4 text-xs">
              <div className="text-center space-y-1 pb-3 border-b border-slate-200">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest">
                  MEDTRACK AI Healthcare Safety Authority
                </span>
                <h2 className="text-lg font-extrabold text-navy-950">
                  CERTIFICATE OF PHARMACEUTICAL DESTRUCTION
                </h2>
                <p className="font-mono text-teal-800 font-bold">{selectedCert.certificateNumber}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Drug Name:</span>
                  <span className="font-bold text-slate-900">{selectedCert.medicineName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Lot / Batch #:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedCert.batchNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Units Destroyed:</span>
                  <span className="font-bold text-rose-600">{selectedCert.quantity} units</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Destruction Method:</span>
                  <span className="font-bold text-purple-700">{selectedCert.disposalMethod}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Supervising Pharmacist:</span>
                  <span className="font-bold text-slate-900">{selectedCert.pharmacist?.name || 'Staff RPh'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Verified Witness:</span>
                  <span className="font-bold text-slate-900">{selectedCert.witnessName}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 italic">
                "I hereby certify under penalty of law that the pharmaceutical units listed above have been completely rendered unrecoverable and non-hazardous in accordance with FDA and biomedical environmental standards."
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSelectedCert(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                onClick={() => handlePrintCertificate(selectedCert)}
                className="px-4 py-2 rounded-lg bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Export Official PDF</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
