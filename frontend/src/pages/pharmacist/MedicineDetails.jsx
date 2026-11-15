import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Pill,
  ArrowLeft,
  Layers,
  ShieldAlert,
  Clock,
  Thermometer,
  DollarSign,
  Plus,
  Building,
  CheckCircle,
  AlertTriangle,
  Lock,
  Unlock,
  ShieldCheck,
  FileCheck,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

export default function MedicineDetails() {
  const toast = useToast();
  const { id } = useParams();
  const navigate = useNavigate();

  const [medicine, setMedicine] = useState(null);
  const [fefoBatch, setFefoBatch] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Batch Modal
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchData, setBatchData] = useState({
    batchNumber: '',
    manufactureDate: '',
    expiryDate: '',
    initialQuantity: '500',
    purchasePrice: '8.50',
    sellingPrice: '12.00',
    supplierId: '',
    barcode: '',
  });
  const [batchError, setBatchError] = useState('');
  const [batchLoading, setBatchLoading] = useState(false);

  useEffect(() => {
    fetchMedicineDetails();
    fetchSuppliers();
    fetchFefoAllocation();
  }, [id]);

  const fetchMedicineDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/medicines/${id}`);
      if (res.data.success) {
        setMedicine(res.data.medicine);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/inventory/suppliers');
      if (res.data.success) {
        setSuppliers(res.data.suppliers);
      }
    } catch (e) {}
  };

  const fetchFefoAllocation = async () => {
    try {
      const res = await api.get(`/medicines/${id}/fefo`, {
        params: { requestedQuantity: 1 },
      });
      if (res.data.success && res.data.fefoAllocations?.length > 0) {
        setFefoBatch(res.data.fefoAllocations[0]);
      }
    } catch (e) {}
  };

  const handleAddBatch = async (e) => {
    e.preventDefault();
    setBatchError('');
    setBatchLoading(true);

    try {
      const res = await api.post('/batches', {
        ...batchData,
        unitCost: batchData.purchasePrice,
        medicineId: id,
      });
      if (res.data.success) {
        setIsBatchModalOpen(false);
        fetchMedicineDetails();
        fetchFefoAllocation();
      }
    } catch (err) {
      setBatchError(err.response?.data?.message || 'Failed to add batch');
    } finally {
      setBatchLoading(false);
    }
  };

  const handleToggleQuarantine = async (batch) => {
    const isQuarantined = batch.status === 'QUARANTINED';
    const action = isQuarantined ? 'release' : 'quarantine';
    const reason = prompt(
      `Enter clinical justification to ${action} batch ${batch.batchNumber}:`,
      isQuarantined ? 'QA inspection passed, re-entering circulation' : 'Suspect packaging defect'
    );
    if (!reason) return;

    try {
      if (isQuarantined) {
        await api.post(`/batches/${batch.id}/release`, { reason });
        toast.success(`Batch ${batch.batchNumber} released for circulation`);
      } else {
        await api.post(`/batches/${batch.id}/quarantine`, { reason });
        toast.warning(`Batch ${batch.batchNumber} quarantined`);
      }
      fetchMedicineDetails();
      fetchFefoAllocation();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} batch`);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-slate-400 text-xs">Loading medicine details...</div>;
  }

  if (!medicine) {
    return <div className="py-20 text-center text-slate-400 text-xs">Medicine not found</div>;
  }

  const now = new Date();
  const availableStock = (medicine.batches || [])
    .filter((b) => b.status === 'ACTIVE' && new Date(b.expiryDate) > now)
    .reduce((sum, b) => sum + b.currentQuantity, 0);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Inventory</span>
        </button>
        <button
          onClick={() => {
            setBatchData({
              batchNumber: `BAT-${Math.floor(1000 + Math.random() * 9000)}`,
              manufactureDate: new Date().toISOString().split('T')[0],
              expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              initialQuantity: '500',
              purchasePrice: String(Number(medicine.unitPrice * 0.7).toFixed(2)),
              sellingPrice: String(Number(medicine.unitPrice).toFixed(2)),
              supplierId: suppliers.length > 0 ? suppliers[0].id : '',
              barcode: '',
            });
            setIsBatchModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Batch to this Medicine</span>
        </button>
      </div>

      {/* Main Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            {medicine.imageUrl ? (
              <img
                src={medicine.imageUrl}
                alt={medicine.name}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-xs"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                <Pill className="w-8 h-8" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-navy-950">{medicine.name}</h1>
                <Badge status={medicine.stockStatus || 'IN_STOCK'} size="sm" />
                {medicine.prescriptionRequired && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    Rx Required
                  </span>
                )}
                {medicine.isArchived && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    Archived
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 italic mt-0.5">
                Generic: {medicine.genericName} {medicine.brandName ? `• Brand: ${medicine.brandName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-right">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Dispensing Stock</span>
              <span className="text-xl font-extrabold text-navy-950">{availableStock} units</span>
              <span className="text-[10px] text-slate-400 block">({medicine.totalStock} total raw units)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Selling Price</span>
              <span className="text-xl font-extrabold text-teal-700">${Number(medicine.unitPrice).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* FEFO Smart Recommendation Banner */}
        {fefoBatch && (
          <div className="p-3.5 rounded-xl bg-teal-50/80 border border-teal-200 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded bg-teal-600 text-white font-extrabold text-[10px] tracking-wide">
                FEFO RECOMMENDED
              </span>
              <span className="font-semibold text-teal-950">
                Next batch for dispensing: <strong className="font-mono text-teal-800">{fefoBatch.batchNumber}</strong>
              </span>
              <span className="text-slate-500">
                (Expires: {new Date(fefoBatch.expiryDate).toLocaleDateString()} &bull; {fefoBatch.daysRemaining} days remaining)
              </span>
            </div>
            <span className="font-bold text-teal-800">{fefoBatch.availableUnits} units available</span>
          </div>
        )}

        {/* Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Therapeutic Class</span>
            <span className="font-bold text-slate-800">{medicine.category?.name || 'Unassigned'}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Form & Strength</span>
            <span className="font-bold text-slate-800">{medicine.dosageForm} ({medicine.strength})</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Manufacturer</span>
            <span className="font-bold text-slate-800">{medicine.manufacturer || 'Standard'}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Reorder Threshold</span>
            <span className="font-bold text-slate-800">&le; {medicine.reorderThreshold} units</span>
          </div>
        </div>

        {/* Storage and Description */}
        <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-100 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-teal-900">
            <Thermometer className="w-4 h-4 text-teal-600" />
            <span>Storage Conditions: {medicine.storageInstructions || medicine.storageCondition || 'Controlled room temperature'}</span>
          </div>
          {medicine.description && (
            <p className="text-slate-600 leading-relaxed pt-1 border-t border-teal-100">
              {medicine.description}
            </p>
          )}
        </div>
      </div>

      {/* Batches Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-600" />
            <span>Registered Batches in Stock ({medicine.batches?.length || 0})</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Batch Number</th>
                <th className="py-2.5 px-3">Manufactured</th>
                <th className="py-2.5 px-3">Expiration Date</th>
                <th className="py-2.5 px-3">Remaining Stock</th>
                <th className="py-2.5 px-3">Pricing (Cost / Sell)</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {medicine.batches?.map((b) => {
                const exp = new Date(b.expiryDate);
                const diff = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
                const isQuarantined = b.status === 'QUARANTINED';
                return (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{b.batchNumber}</span>
                        {fefoBatch && fefoBatch.batchId === b.id && (
                          <span className="px-1 py-0.5 rounded text-[8px] font-extrabold bg-teal-100 text-teal-800">
                            FEFO #1
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">
                      {new Date(b.manufactureDate).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      <span className={diff < 0 ? 'text-rose-600 font-bold' : diff <= 30 ? 'text-amber-600 font-bold' : 'text-slate-700'}>
                        {exp.toLocaleDateString()} ({diff < 0 ? 'EXPIRED' : `${diff}d left`})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {b.currentQuantity} / {b.initialQuantity} units
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-700">
                      ${Number(b.purchasePrice || b.unitCost || 0).toFixed(2)} / ${Number(b.sellingPrice || medicine.unitPrice).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge status={b.status} size="sm" />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleToggleQuarantine(b)}
                        className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                          isQuarantined
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                        }`}
                      >
                        {isQuarantined ? 'Release' : 'Quarantine'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drug Interactions Alert Section */}
      {medicine.interactions && medicine.interactions.length > 0 && (
        <div className="bg-white rounded-2xl border border-rose-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <span>Critical Drug Interaction Warnings Involving {medicine.name}</span>
          </div>

          <div className="space-y-3">
            {medicine.interactions.map((inter) => (
              <div key={inter.id} className="p-4 rounded-xl bg-rose-50/60 border border-rose-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-950">
                    {inter.medicineA} + {inter.medicineB}
                  </span>
                  <Badge status={inter.severity} size="sm" />
                </div>
                <p className="text-rose-900">{inter.description}</p>
                <div className="pt-1.5 border-t border-rose-200/60 text-slate-700 font-medium">
                  <strong>Clinical Management:</strong> {inter.clinicalRecommendation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Batch Modal */}
      <Modal isOpen={isBatchModalOpen} onClose={() => setIsBatchModalOpen(false)} title={`Register New Batch for ${medicine.name}`}>
        <form onSubmit={handleAddBatch} className="space-y-4">
          {batchError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {batchError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Batch Number *</label>
              <input
                type="text"
                required
                value={batchData.batchNumber}
                onChange={(e) => setBatchData({ ...batchData, batchNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Supplier</label>
              <select
                value={batchData.supplierId}
                onChange={(e) => setBatchData({ ...batchData, supplierId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Select Supplier...</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Manufacture Date *</label>
              <input
                type="date"
                required
                value={batchData.manufactureDate}
                onChange={(e) => setBatchData({ ...batchData, manufactureDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Expiry Date *</label>
              <input
                type="date"
                required
                value={batchData.expiryDate}
                onChange={(e) => setBatchData({ ...batchData, expiryDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Quantity (Units) *</label>
              <input
                type="number"
                required
                value={batchData.initialQuantity}
                onChange={(e) => setBatchData({ ...batchData, initialQuantity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Purchase Price ($) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={batchData.purchasePrice}
                onChange={(e) => setBatchData({ ...batchData, purchasePrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Selling Price ($) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={batchData.sellingPrice}
                onChange={(e) => setBatchData({ ...batchData, sellingPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsBatchModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={batchLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {batchLoading ? 'Registering...' : 'Add Batch'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
