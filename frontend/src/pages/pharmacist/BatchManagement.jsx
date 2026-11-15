import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Search,
  Filter,
  SlidersHorizontal,
  Trash2,
  AlertTriangle,
  Clock,
  Barcode,
  Calendar,
  CheckCircle,
  Lock,
  Unlock,
  Building,
  Sparkles,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function BatchManagement() {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expiryTierFilter, setExpiryTierFilter] = useState('ALL');

  // Confirm delete modal state
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    batch: null,
    loading: false,
  });

  // Add Batch Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({
    batchNumber: '',
    medicineId: '',
    supplierId: '',
    manufactureDate: '',
    expiryDate: '',
    initialQuantity: '500',
    purchasePrice: '10.00',
    sellingPrice: '14.50',
    barcode: '',
  });

  // Adjust Stock Modal
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    changeAmount: '-10',
    reason: 'Dispensed to inpatient ward',
    referenceNumber: '',
    newStatus: 'ACTIVE',
  });

  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchMedicinesAndSuppliers();
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [statusFilter, expiryTierFilter]);

  const fetchMedicinesAndSuppliers = async () => {
    try {
      const [medRes, supRes] = await Promise.all([
        api.get('/medicines'),
        api.get('/inventory/suppliers'),
      ]);
      if (medRes.data.success && medRes.data.medicines.length > 0) {
        setMedicines(medRes.data.medicines);
        setBatchForm((prev) => ({ ...prev, medicineId: medRes.data.medicines[0].id }));
      }
      if (supRes.data.success) {
        setSuppliers(supRes.data.suppliers);
      }
    } catch (e) {}
  };

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const res = await api.get('/batches', {
        params: {
          search: search || undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          expiryTier: expiryTierFilter !== 'ALL' ? expiryTierFilter : undefined,
        },
      });
      if (res.data.success) {
        setBatches(res.data.batches);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBatches();
  };

  const handleOpenAdd = () => {
    setBatchForm({
      batchNumber: `BAT-${Math.floor(1000 + Math.random() * 9000)}`,
      medicineId: medicines.length > 0 ? medicines[0].id : '',
      supplierId: suppliers.length > 0 ? suppliers[0].id : '',
      manufactureDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      initialQuantity: '500',
      purchasePrice: '10.00',
      sellingPrice: '15.00',
      barcode: '',
    });
    setFormError('');
    setIsAddOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const res = await api.post('/batches', {
        ...batchForm,
        initialQuantity: parseInt(batchForm.initialQuantity, 10),
        purchasePrice: parseFloat(batchForm.purchasePrice) || 0,
        unitCost: parseFloat(batchForm.purchasePrice) || 0,
        sellingPrice: parseFloat(batchForm.sellingPrice) || 0,
        supplierId: batchForm.supplierId || null,
      });
      if (res.data.success) {
        setIsAddOpen(false);
        fetchBatches();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create batch');
    } finally {
      setFormLoading(false);
    }
  };

  const handleOpenAdjust = (batch) => {
    setSelectedBatch(batch);
    setAdjustForm({
      changeAmount: '-10',
      reason: 'Dispensed at dispensary counter',
      referenceNumber: `ADJ-${Date.now().toString().slice(-6)}`,
      newStatus: batch.status,
    });
    setFormError('');
    setIsAdjustOpen(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const delta = parseInt(adjustForm.changeAmount, 10);
    if (selectedBatch.currentQuantity + delta < 0) {
      setFormError(`Stock cannot be negative! Maximum you can deduct is ${selectedBatch.currentQuantity} units.`);
      return;
    }

    setFormLoading(true);
    try {
      const res = await api.post(`/batches/${selectedBatch.id}/adjust`, {
        quantityChange: delta,
        reason: adjustForm.reason,
        referenceNumber: adjustForm.referenceNumber,
        newStatus: adjustForm.newStatus,
      });
      if (res.data.success) {
        setIsAdjustOpen(false);
        fetchBatches();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to adjust batch stock');
    } finally {
      setFormLoading(false);
    }
  };

  const handleQuarantine = async (batchId, batchNumber, isQuarantined) => {
    try {
      if (isQuarantined) {
        await api.post(`/batches/${batchId}/release`, { reason: 'Quality control clearance' });
        toast.success(`Batch ${batchNumber} released for active dispensing`);
      } else {
        await api.post(`/batches/${batchId}/quarantine`, { reason: 'Quarantined for regulatory compliance review' });
        toast.warning(`Batch ${batchNumber} locked in quarantine`);
      }
      fetchBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Quarantine toggle failed');
    }
  };

  const confirmDeleteBatch = async () => {
    if (!deleteConfirm.batch) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/batches/${deleteConfirm.batch.id}`);
      toast.success(`Batch ${deleteConfirm.batch.batchNumber} deleted and stock transaction recorded`);
      setDeleteConfirm({ isOpen: false, batch: null, loading: false });
      fetchBatches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete batch');
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Active Batch Inventory Ledger</h1>
          <p className="text-xs text-slate-500">
            Batch-wise inventory tracking, barcode surveillance, FEFO rotation, and quarantine controls
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Batch</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch #, barcode, medicine..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </form>

          {/* Expiry Tier Quick Filters */}
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Expiry Tier:</span>
            {[
              { id: 'ALL', label: 'All Tiers' },
              { id: 'EXPIRED', label: 'Expired' },
              { id: 'CRITICAL', label: 'Critical (1-30d)' },
              { id: 'WARNING', label: 'Warning (31-90d)' },
              { id: 'SAFE', label: 'Safe (>90d)' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setExpiryTierFilter(t.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  expiryTierFilter === t.id
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter Badges */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 overflow-x-auto">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Status:</span>
          </span>
          {['ALL', 'ACTIVE', 'EXPIRED', 'QUARANTINED', 'DEPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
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
          <TableSkeleton rows={5} cols={8} />
        ) : batches.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No Batches Found"
            description="No inventory batches matched your search filter or status selection."
            actionLabel="Register Initial Batch"
            onAction={handleOpenAdd}
            className="m-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Batch Number & Barcode</th>
                  <th>Medicine Name</th>
                  <th>Supplier</th>
                  <th>Manufacture Date</th>
                  <th>Expiry Date & Window</th>
                  <th>Current Stock</th>
                  <th>Pricing</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => {
                  const isQuarantined = b.status === 'QUARANTINED';
                  const isExpired = b.isExpired || b.status === 'EXPIRED';

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-mono font-bold text-slate-900">{b.batchNumber}</p>
                        <p className="font-mono text-[10px] text-slate-400">{b.barcode || 'NO-BARCODE'}</p>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        <p>{b.medicine?.name}</p>
                        <p className="text-[10px] text-slate-400 font-normal italic">{b.medicine?.dosageForm} ({b.medicine?.strength})</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-[11px]">
                        {b.supplier?.name || 'Direct Wholesale'}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {new Date(b.manufactureDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className={isExpired ? 'text-rose-600 font-bold' : b.daysRemaining <= 30 ? 'text-amber-600 font-bold' : 'text-slate-800'}>
                          {new Date(b.expiryDate).toLocaleDateString()}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {isExpired ? 'EXPIRED' : `${b.daysRemaining} days remaining`}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`font-extrabold ${b.currentQuantity === 0 ? 'text-slate-400' : 'text-slate-900'}`}>
                          {b.currentQuantity}
                        </span>
                        <span className="text-slate-400 text-[10px] ml-1">/ {b.initialQuantity}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <p className="text-slate-700">Cost: ${(b.purchasePrice || b.unitCost).toFixed(2)}</p>
                        {b.sellingPrice > 0 && <p className="text-teal-700 font-semibold">Sell: ${b.sellingPrice.toFixed(2)}</p>}
                      </td>
                      <td className="py-3 px-4">
                        <Badge status={b.status} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quarantine Button */}
                          <button
                            onClick={() => handleQuarantine(b.id, b.batchNumber, isQuarantined)}
                            className={`p-1.5 rounded-lg text-xs font-bold transition-colors ${
                              isQuarantined
                                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title={isQuarantined ? 'Release from Quarantine' : 'Quarantine Batch'}
                          >
                            {isQuarantined ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          </button>

                          {/* Adjust Stock Button */}
                          <button
                            onClick={() => handleOpenAdjust(b)}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 text-[11px] font-bold transition-colors flex items-center gap-1"
                            title="Adjust Stock Quantity"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>Adjust</span>
                          </button>

                          {/* Delete Batch Button */}
                          <button
                            onClick={() => setDeleteConfirm({ isOpen: true, batch: b, loading: false })}
                            className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Batch"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Batch Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register Inbound Batch">
        <form onSubmit={handleAddSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Select Medicine *</label>
            <select
              value={batchForm.medicineId}
              onChange={(e) => setBatchForm({ ...batchForm, medicineId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.genericName})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Batch Number *</label>
              <input
                type="text"
                required
                value={batchForm.batchNumber}
                onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Supplier</label>
              <select
                value={batchForm.supplierId}
                onChange={(e) => setBatchForm({ ...batchForm, supplierId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="">Direct / None</option>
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
                value={batchForm.manufactureDate}
                onChange={(e) => setBatchForm({ ...batchForm, manufactureDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Expiry Date *</label>
              <input
                type="date"
                required
                value={batchForm.expiryDate}
                onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Initial Quantity *</label>
              <input
                type="number"
                min="1"
                required
                value={batchForm.initialQuantity}
                onChange={(e) => setBatchForm({ ...batchForm, initialQuantity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Purchase Cost ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={batchForm.purchasePrice}
                onChange={(e) => setBatchForm({ ...batchForm, purchasePrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Selling Price ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={batchForm.sellingPrice}
                onChange={(e) => setBatchForm({ ...batchForm, sellingPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Barcode / GS1 Identifier</label>
            <input
              type="text"
              value={batchForm.barcode}
              onChange={(e) => setBatchForm({ ...batchForm, barcode: e.target.value })}
              placeholder="Leave blank to auto-generate"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {formLoading ? 'Registering...' : 'Register Batch'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={isAdjustOpen}
        onClose={() => setIsAdjustOpen(false)}
        title={`Adjust Stock for Batch ${selectedBatch?.batchNumber}`}
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {formError}
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            <p><strong>Medicine:</strong> {selectedBatch?.medicine?.name}</p>
            <p><strong>Current Units in Stock:</strong> <span className="font-bold text-slate-900">{selectedBatch?.currentQuantity}</span></p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Adjustment (Delta Units) *
              </label>
              <input
                type="number"
                required
                value={adjustForm.changeAmount}
                onChange={(e) => setAdjustForm({ ...adjustForm, changeAmount: e.target.value })}
                placeholder="-10 or +50"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-teal-500"
              />
              <span className="text-[10px] text-slate-400">Negative to deduct, positive to add</span>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Status Flag</label>
              <select
                value={adjustForm.newStatus}
                onChange={(e) => setAdjustForm({ ...adjustForm, newStatus: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="QUARANTINED">QUARANTINED</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="DEPLETED">DEPLETED</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Audit / Reason *</label>
            <input
              type="text"
              required
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
              placeholder="e.g. Dispensed to ward, cycle count variance, return"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Reference Number</label>
            <input
              type="text"
              value={adjustForm.referenceNumber}
              onChange={(e) => setAdjustForm({ ...adjustForm, referenceNumber: e.target.value })}
              placeholder="e.g. ADJ-0091"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
            />
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdjustOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {formLoading ? 'Executing Transaction...' : 'Commit Stock Adjustment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Batch Confirmation */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        loading={deleteConfirm.loading}
        title="Deduct & Archive Batch"
        message={`Are you sure you want to delete batch "${deleteConfirm.batch?.batchNumber}"? Any remaining stock (${deleteConfirm.batch?.currentQuantity} units) will be audited and removed from dispensary formulary availability.`}
        confirmText="Delete Batch"
        cancelText="Cancel"
        variant="danger"
        onClose={() => setDeleteConfirm({ isOpen: false, batch: null, loading: false })}
        onConfirm={confirmDeleteBatch}
      />
    </div>
  );
}
