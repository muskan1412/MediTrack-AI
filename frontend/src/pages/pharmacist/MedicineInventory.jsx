import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Plus,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Layers,
  Clock,
  AlertTriangle,
  Barcode,
  Thermometer,
  Eye,
  Edit2,
  Archive,
  RotateCcw,
  Sparkles,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function MedicineInventory() {
  const toast = useToast();
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [prescriptionFilter, setPrescriptionFilter] = useState('ALL');

  // Archive Confirm Modal
  const [archiveConfirm, setArchiveConfirm] = useState({
    isOpen: false,
    medicine: null,
    loading: false,
  });
  const [archiveFilter, setArchiveFilter] = useState('false'); // 'false' (active) | 'true' (archived)
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [expandedId, setExpandedId] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    genericName: '',
    brandName: '',
    categoryId: '',
    dosageForm: '',
    strength: '',
    manufacturer: '',
    unitPrice: 0,
    reorderThreshold: 50,
    prescriptionRequired: false,
    storageCondition: '',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchMedicines();
  }, [categoryId, statusFilter, prescriptionFilter, archiveFilter, sortBy, sortOrder, page]);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/admin/categories');
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch (e) {}
  };

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const res = await api.get('/medicines', {
        params: {
          search: search || undefined,
          categoryId: categoryId !== 'ALL' ? categoryId : undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          prescriptionRequired: prescriptionFilter !== 'ALL' ? prescriptionFilter : undefined,
          isArchived: archiveFilter !== 'ALL' ? archiveFilter : undefined,
          sortBy,
          sortOrder,
          page,
          limit: 15,
        },
      });
      if (res.data.success) {
        setMedicines(res.data.medicines);
        if (res.data.pagination) {
          setTotalPages(res.data.pagination.totalPages || 1);
          setTotalItems(res.data.pagination.total || res.data.medicines.length);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchMedicines();
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleOpenEdit = (m) => {
    setEditingMedicine(m);
    setEditForm({
      name: m.name,
      genericName: m.genericName,
      brandName: m.brandName || m.name,
      categoryId: m.categoryId,
      dosageForm: m.dosageForm,
      strength: m.strength,
      manufacturer: m.manufacturer,
      unitPrice: m.unitPrice,
      reorderThreshold: m.reorderThreshold,
      prescriptionRequired: m.prescriptionRequired,
      storageCondition: m.storageCondition || '',
    });
    setEditError('');
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError('');
    setEditLoading(true);

    try {
      const res = await api.put(`/medicines/${editingMedicine.id}`, editForm);
      if (res.data.success) {
        toast.success(`Medicine "${editForm.name}" updated`);
        setIsEditModalOpen(false);
        fetchMedicines();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update medicine';
      setEditError(msg);
      toast.error(msg);
    } finally {
      setEditLoading(false);
    }
  };

  const confirmToggleArchive = async () => {
    if (!archiveConfirm.medicine) return;
    const { id, isArchived, name } = archiveConfirm.medicine;
    const action = isArchived ? 'restore' : 'archive';
    setArchiveConfirm((prev) => ({ ...prev, loading: true }));

    try {
      const res = await api.post(`/medicines/${id}/archive`, {
        archive: !isArchived,
      });
      if (res.data.success) {
        toast.success(`Medicine "${name}" ${action}d successfully`);
        setArchiveConfirm({ isOpen: false, medicine: null, loading: false });
        fetchMedicines();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} medicine`);
      setArchiveConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Dispensary Medicine Inventory</h1>
          <p className="text-xs text-slate-500">
            Formulary catalog, multi-batch FEFO rotation tracking, and reorder levels ({totalItems} records)
          </p>
        </div>
        <Link
          to="/pharmacist/add-medicine"
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Medicine</span>
        </Link>
      </div>

      {/* Filter, Search, and Sort Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by brand, generic, or manufacturer..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Category Filter */}
            <select
              value={categoryId}
              onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            {/* Stock Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white"
            >
              <option value="ALL">All Stock Statuses</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="EXPIRING_SOON">Expiring Soon</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>

            {/* Prescription Filter */}
            <select
              value={prescriptionFilter}
              onChange={(e) => { setPrescriptionFilter(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white"
            >
              <option value="ALL">All Formularies</option>
              <option value="true">Rx Required Only</option>
              <option value="false">OTC (Over The Counter)</option>
            </select>

            {/* Archive Filter */}
            <select
              value={archiveFilter}
              onChange={(e) => { setArchiveFilter(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white"
            >
              <option value="false">Active Only</option>
              <option value="true">Archived</option>
              <option value="ALL">All Items</option>
            </select>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1 border border-slate-200 rounded-lg px-2 py-1 bg-white">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field);
                  setSortOrder(order);
                }}
                className="text-xs bg-transparent border-none focus:outline-none text-slate-700 font-medium"
              >
                <option value="name-asc">Name (A-Z)</option>
                <option value="name-desc">Name (Z-A)</option>
                <option value="unitPrice-asc">Price (Low-High)</option>
                <option value="unitPrice-desc">Price (High-Low)</option>
                <option value="createdAt-desc">Recently Added</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="saas-table-container">
        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : medicines.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No Medicines in Inventory"
            description="No formulary medicines matched your search filter or classification criteria."
            actionLabel="Add New Medicine"
            actionLink="/pharmacist/add-medicine"
            className="m-6"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Medicine & Formulation</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Available Stock</th>
                  <th className="py-3 px-4">FEFO Next Batch</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4">Stock Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((m) => {
                  const isExpanded = expandedId === m.id;
                  const availableUnits = m.availableStock !== undefined ? m.availableStock : m.totalStock;

                  return (
                    <React.Fragment key={m.id}>
                      <tr className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <button
                              onClick={() => toggleExpand(m.id)}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                              title="Expand batches"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-slate-900">{m.name}</p>
                                {m.prescriptionRequired && (
                                  <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                    Rx
                                  </span>
                                )}
                                {m.isArchived && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                    Archived
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 italic">
                                {m.genericName} • {m.dosageForm} ({m.strength})
                              </p>
                              {m.manufacturer && (
                                <p className="text-[10px] text-slate-400">Mfg: {m.manufacturer}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {m.category?.name || 'Unassigned'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`font-extrabold ${availableUnits === 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                            {availableUnits} units
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            Min Threshold: {m.reorderThreshold} units
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {m.fefoRecommendation ? (
                            <div>
                              <span className="font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded text-[11px] inline-flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-teal-600" />
                                {m.fefoRecommendation.batchNumber}
                              </span>
                              <span className="block text-[10px] text-slate-400 mt-0.5">
                                Exp: {new Date(m.fefoRecommendation.expiryDate).toLocaleDateString()} ({m.fefoRecommendation.availableQuantity} units)
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">No active lot</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">${m.unitPrice.toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <Badge status={m.stockStatus} size="sm" />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/pharmacist/medicine/${m.id}`}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-bold"
                              title="View Details"
                            >
                              <Eye className="w-3.5 h-3.5 text-teal-600" />
                            </Link>
                            <button
                              onClick={() => handleOpenEdit(m)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-bold"
                              title="Edit Medicine"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-navy-700" />
                            </button>
                            <button
                              onClick={() => setArchiveConfirm({ isOpen: true, medicine: m, loading: false })}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px]"
                              title={m.isArchived ? 'Restore Medicine' : 'Archive Medicine'}
                            >
                              {m.isArchived ? (
                                <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Archive className="w-3.5 h-3.5 text-slate-500" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Batches Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/70 border-b border-slate-200">
                          <td colSpan={7} className="p-4 pl-12">
                            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <Layers className="w-4 h-4 text-teal-600" />
                                  <span>Active Registered Lots ({m.batches?.length || 0})</span>
                                </h4>
                                <span className="text-[11px] text-slate-400">
                                  Storage: {m.storageInstructions || m.storageCondition || 'Ambient'}
                                </span>
                              </div>

                              {m.batches?.length === 0 ? (
                                <p className="text-xs text-slate-400">No batches registered in inventory</p>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {m.batches.map((b) => {
                                    const exp = new Date(b.expiryDate);
                                    const diff = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
                                    const isExpired = diff < 0 || b.status === 'EXPIRED';
                                    const isQuarantined = b.status === 'QUARANTINED';

                                    return (
                                      <div
                                        key={b.id}
                                        className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                                          isExpired
                                            ? 'bg-rose-50/50 border-rose-200 text-rose-900'
                                            : isQuarantined
                                            ? 'bg-amber-50/50 border-amber-200 text-amber-900'
                                            : diff <= 30
                                            ? 'bg-orange-50/50 border-orange-200 text-orange-900'
                                            : 'bg-slate-50 border-slate-200 text-slate-800'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <span className="font-mono font-bold text-xs">{b.batchNumber}</span>
                                          <Badge status={b.status} size="sm" />
                                        </div>
                                        <div className="flex items-center justify-between text-[11px]">
                                          <span>Current Stock:</span>
                                          <span className="font-bold">{b.currentQuantity} / {b.initialQuantity} units</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px]">
                                          <span>Expiry Date:</span>
                                          <span className="font-bold">{exp.toLocaleDateString()}</span>
                                        </div>
                                        <div className="text-[10px] pt-1 border-t border-slate-200/60 flex items-center justify-between text-slate-500 font-mono">
                                          <span>{b.barcode || 'NO-BARCODE'}</span>
                                          <span className={isExpired ? 'text-rose-600 font-bold' : diff <= 30 ? 'text-amber-600 font-bold' : 'text-emerald-600'}>
                                            {isExpired ? 'EXPIRED' : `${diff} days left`}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {page} of {totalPages} ({totalItems} total items)
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 font-semibold text-slate-800">{page}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Medicine Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit Medicine: ${editingMedicine?.name}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {editError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Brand Name *</label>
              <input
                type="text"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Generic Name *</label>
              <input
                type="text"
                required
                value={editForm.genericName}
                onChange={(e) => setEditForm({ ...editForm, genericName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Dosage Form</label>
              <input
                type="text"
                value={editForm.dosageForm}
                onChange={(e) => setEditForm({ ...editForm, dosageForm: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Strength</label>
              <input
                type="text"
                value={editForm.strength}
                onChange={(e) => setEditForm({ ...editForm, strength: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Unit Price ($)</label>
              <input
                type="number"
                step="0.01"
                value={editForm.unitPrice}
                onChange={(e) => setEditForm({ ...editForm, unitPrice: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Manufacturer</label>
              <input
                type="text"
                value={editForm.manufacturer}
                onChange={(e) => setEditForm({ ...editForm, manufacturer: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Reorder Threshold</label>
              <input
                type="number"
                value={editForm.reorderThreshold}
                onChange={(e) => setEditForm({ ...editForm, reorderThreshold: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Storage Instructions</label>
            <input
              type="text"
              value={editForm.storageCondition}
              onChange={(e) => setEditForm({ ...editForm, storageCondition: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={editForm.prescriptionRequired}
                onChange={(e) => setEditForm({ ...editForm, prescriptionRequired: e.target.checked })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Requires Prescription (Rx Only)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {editLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Archive / Restore Confirmation */}
      <ConfirmModal
        isOpen={archiveConfirm.isOpen}
        loading={archiveConfirm.loading}
        title={archiveConfirm.medicine?.isArchived ? 'Restore Formulary Item' : 'Archive Medicine'}
        message={`Are you sure you want to ${
          archiveConfirm.medicine?.isArchived ? 'restore' : 'archive'
        } "${archiveConfirm.medicine?.name}"? ${
          archiveConfirm.medicine?.isArchived
            ? 'It will be visible again in dispensary lists.'
            : 'It will be excluded from new prescription and purchase orders.'
        }`}
        confirmText={archiveConfirm.medicine?.isArchived ? 'Restore Medicine' : 'Archive Medicine'}
        cancelText="Cancel"
        variant={archiveConfirm.medicine?.isArchived ? 'primary' : 'warning'}
        onClose={() => setArchiveConfirm({ isOpen: false, medicine: null, loading: false })}
        onConfirm={confirmToggleArchive}
      />
    </div>
  );
}
