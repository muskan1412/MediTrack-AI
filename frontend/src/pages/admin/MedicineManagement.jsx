import React, { useState, useEffect } from 'react';
import {
  Pill,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  AlertCircle,
  Thermometer,
  ShieldAlert,
  Layers,
  Archive,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  BookOpen,
  ShieldCheck,
  Info,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function MedicineManagement() {
  const toast = useToast();
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('ALL');
  const [archiveFilter, setArchiveFilter] = useState('ACTIVE');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Unified confirmation modal state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: '',
    variant: 'danger',
    onConfirm: null,
    loading: false,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    genericName: '',
    brandName: '',
    categoryId: '',
    dosageForm: 'Tablet',
    strength: '500 mg',
    manufacturer: '',
    description: '',
    prescriptionRequired: true,
    storageInstructions: 'Store below 25°C in a dry place protected from light',
    imageUrl: '',
    unitPrice: '10.00',
    reorderThreshold: '50',
  });

  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Tab State: 'medicines' or 'references'
  const [activeTab, setActiveTab] = useState('medicines');
  const [references, setReferences] = useState([]);
  const [refSearch, setRefSearch] = useState('');
  const [refLoading, setRefLoading] = useState(false);

  // Monograph Modal States
  const [isRefModalOpen, setIsRefModalOpen] = useState(false);
  const [isRefEditing, setIsRefEditing] = useState(false);
  const [selectedRefId, setSelectedRefId] = useState(null);
  const [refFormData, setRefFormData] = useState({
    medicineName: '',
    genericName: '',
    pregnancyCategory: 'C',
    renalAdjustment: 'Dose adjustment required in severe renal impairment (eGFR < 30 mL/min).',
    hepaticAdjustment: 'Use with caution in moderate to severe hepatic insufficiency.',
    blackBoxWarning: '',
    contraindications: 'Hypersensitivity to active drug substance or excipients.',
    commonSideEffects: 'Nausea, headache, dizziness, mild GI disturbance.',
    dosageGuidelines: 'Administer as directed by certified physician.',
  });
  const [refFormError, setRefFormError] = useState('');
  const [refFormLoading, setRefFormLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchReferences();
  }, []);

  const fetchReferences = async () => {
    try {
      setRefLoading(true);
      const res = await api.get('/admin/medicine-references');
      if (res.data.success) {
        setReferences(res.data.references || []);
      }
    } catch (e) {
      console.warn('Failed to load safety references:', e);
    } finally {
      setRefLoading(false);
    }
  };

  const handleOpenAddRef = () => {
    setIsRefEditing(false);
    setSelectedRefId(null);
    setRefFormData({
      medicineName: '',
      genericName: '',
      pregnancyCategory: 'C',
      renalAdjustment: 'Dose adjustment required in severe renal impairment (eGFR < 30 mL/min).',
      hepaticAdjustment: 'Use with caution in moderate to severe hepatic insufficiency.',
      blackBoxWarning: '',
      contraindications: 'Hypersensitivity to active drug substance or excipients.',
      commonSideEffects: 'Nausea, headache, dizziness, mild GI disturbance.',
      dosageGuidelines: 'Administer as directed by certified physician.',
    });
    setRefFormError('');
    setIsRefModalOpen(true);
  };

  const handleOpenEditRef = (r) => {
    setIsRefEditing(true);
    setSelectedRefId(r.id);
    setRefFormData({
      medicineName: r.medicineName,
      genericName: r.genericName,
      pregnancyCategory: r.pregnancyCategory || 'C',
      renalAdjustment: r.renalAdjustment || '',
      hepaticAdjustment: r.hepaticAdjustment || '',
      blackBoxWarning: r.blackBoxWarning || '',
      contraindications: r.contraindications || '',
      commonSideEffects: r.commonSideEffects || '',
      dosageGuidelines: r.dosageGuidelines || '',
    });
    setRefFormError('');
    setIsRefModalOpen(true);
  };

  const handleRefSubmit = async (e) => {
    e.preventDefault();
    setRefFormError('');
    setRefFormLoading(true);

    try {
      if (isRefEditing) {
        const res = await api.put(`/admin/medicine-references/${selectedRefId}`, refFormData);
        if (res.data.success) {
          setIsRefModalOpen(false);
          fetchReferences();
        }
      } else {
        const res = await api.post('/admin/medicine-references', refFormData);
        if (res.data.success) {
          setIsRefModalOpen(false);
          fetchReferences();
        }
      }
    } catch (err) {
      setRefFormError(err.response?.data?.message || 'Failed to save safety reference monograph');
    } finally {
      setRefFormLoading(false);
    }
  };

  const handleDeleteRef = (id, name) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Clinical Safety Monograph',
      message: `Are you sure you want to delete the clinical safety monograph for "${name}"? This will remove its FDA black box warnings, renal adjustments, and contraindication references.`,
      confirmText: 'Delete Monograph',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        try {
          setConfirmDialog((p) => ({ ...p, loading: true }));
          await api.delete(`/admin/medicine-references/${id}`);
          toast.success(`Monograph for "${name}" deleted`);
          setConfirmDialog((p) => ({ ...p, isOpen: false, loading: false }));
          fetchReferences();
        } catch (err) {
          toast.error('Failed to delete monograph');
          setConfirmDialog((p) => ({ ...p, loading: false }));
        }
      },
    });
  };

  useEffect(() => {
    fetchMedicines();
  }, [categoryId, archiveFilter, page]);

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
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        categoryId: categoryId !== 'ALL' ? categoryId : undefined,
      };

      if (archiveFilter === 'ACTIVE') params.isArchived = 'false';
      if (archiveFilter === 'ARCHIVED') params.isArchived = 'true';

      const res = await api.get('/medicines', { params });
      if (res.data.success) {
        setMedicines(res.data.medicines);
        setTotalPages(res.data.totalPages || 1);
        setTotal(res.data.total || res.data.medicines.length);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchMedicines();
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setSelectedId(null);
    setFormData({
      name: '',
      genericName: '',
      brandName: '',
      categoryId: categories.length > 0 ? categories[0].id : '',
      dosageForm: 'Tablet',
      strength: '500 mg',
      manufacturer: 'Pfizer Inc.',
      description: '',
      prescriptionRequired: true,
      storageInstructions: 'Controlled room temperature 20°C-25°C',
      imageUrl: '',
      unitPrice: '12.50',
      reorderThreshold: '50',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m) => {
    setIsEditing(true);
    setSelectedId(m.id);
    setFormData({
      name: m.name,
      genericName: m.genericName,
      brandName: m.brandName || '',
      categoryId: m.categoryId,
      dosageForm: m.dosageForm,
      strength: m.strength,
      manufacturer: m.manufacturer || '',
      description: m.description || '',
      prescriptionRequired: m.prescriptionRequired,
      storageInstructions: m.storageInstructions || m.storageCondition || '',
      imageUrl: m.imageUrl || '',
      unitPrice: String(m.unitPrice),
      reorderThreshold: String(m.reorderThreshold),
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const payload = {
        ...formData,
        storageCondition: formData.storageInstructions,
      };

      if (isEditing) {
        await api.put(`/medicines/${selectedId}`, payload);
      } else {
        await api.post('/medicines', payload);
      }
      setIsModalOpen(false);
      fetchMedicines();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Operation failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleArchive = (id, currentArchived, name) => {
    const action = currentArchived ? 'restore' : 'archive';
    setConfirmDialog({
      isOpen: true,
      title: `${currentArchived ? 'Restore' : 'Archive'} Formulary Item`,
      message: `Are you sure you want to ${action} medicine "${name || 'this item'}"? ${
        currentArchived
          ? 'It will be visible again in active pharmacy dispensary listings.'
          : 'It will be hidden from new prescriptions and purchases.'
      }`,
      confirmText: currentArchived ? 'Restore Medicine' : 'Archive Medicine',
      variant: currentArchived ? 'primary' : 'warning',
      loading: false,
      onConfirm: async () => {
        try {
          setConfirmDialog((p) => ({ ...p, loading: true }));
          await api.post(`/medicines/${id}/archive`);
          toast.success(`Medicine "${name || 'item'}" ${action}d successfully`);
          setConfirmDialog((p) => ({ ...p, isOpen: false, loading: false }));
          fetchMedicines();
        } catch (err) {
          toast.error(err.response?.data?.message || `Failed to ${action} medicine`);
          setConfirmDialog((p) => ({ ...p, loading: false }));
        }
      },
    });
  };

  const handleDelete = (id, name) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Deactivate Formulary Record',
      message: `Are you sure you want to deactivate medicine "${name}"? Historical dispensary batches and inventory audits will remain intact for regulatory compliance.`,
      confirmText: 'Deactivate Medicine',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        try {
          setConfirmDialog((p) => ({ ...p, loading: true }));
          await api.delete(`/medicines/${id}`);
          toast.success(`Medicine "${name}" deactivated`);
          setConfirmDialog((p) => ({ ...p, isOpen: false, loading: false }));
          fetchMedicines();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Failed to deactivate medicine');
          setConfirmDialog((p) => ({ ...p, loading: false }));
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            {activeTab === 'medicines' ? <Pill className="w-5 h-5 text-teal-600" /> : <BookOpen className="w-5 h-5 text-teal-600" />}
            <span>{activeTab === 'medicines' ? 'Medication Formulary Catalog' : 'Clinical Medicine Safety References'}</span>
          </h1>
          <p className="text-xs text-slate-500">
            {activeTab === 'medicines'
              ? 'Master repository of approved drugs, brands, strengths & storage protocols'
              : 'Official clinical monographs: contraindications, black box warnings, renal adjustments & pregnancy categories'}
          </p>
        </div>
        <button
          onClick={activeTab === 'medicines' ? handleOpenAdd : handleOpenAddRef}
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{activeTab === 'medicines' ? 'Add New Medicine' : 'Add Safety Monograph'}</span>
        </button>
      </div>

      {/* Module Mode Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('medicines')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'medicines'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Pill className="w-4 h-4" />
          <span>Formulary Catalog ({total})</span>
        </button>

        <button
          onClick={() => setActiveTab('references')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'references'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Clinical Safety Monographs ({references.length})</span>
        </button>
      </div>

      {activeTab === 'medicines' ? (
        <>
          {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, generic, or manufacturer..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-400">Class:</span>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-400">Archive:</span>
            <select
              value={archiveFilter}
              onChange={(e) => {
                setArchiveFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ACTIVE">Active Formulary</option>
              <option value="ARCHIVED">Archived Only</option>
              <option value="ALL">All Statuses</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">Loading medicines catalog...</div>
        ) : medicines.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">No medicines found matching criteria</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Medicine & Brand</th>
                  <th className="py-3 px-4">Therapeutic Class</th>
                  <th className="py-3 px-4">Form & Strength</th>
                  <th className="py-3 px-4">Available Stock</th>
                  <th className="py-3 px-4">Price / Reorder</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {m.imageUrl ? (
                          <img
                            src={m.imageUrl}
                            alt={m.name}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shadow-xs"
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                            <Pill className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-slate-900">{m.name}</p>
                            {m.isArchived && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                                ARCHIVED
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 italic">
                            {m.genericName} {m.brandName ? `(Brand: ${m.brandName})` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[11px] font-semibold text-slate-700">
                        {m.category?.name || 'Unassigned'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-800 font-medium">{m.dosageForm}</p>
                      <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                        {m.strength}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{m.availableStock ?? m.totalStock ?? 0} units</span>
                        <span className="text-[10px] text-slate-400">({m.activeBatchesCount ?? m.batches?.length ?? 0} lots)</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">${Number(m.unitPrice).toFixed(2)}</p>
                      <p className="text-[10px] text-slate-400">Reorder &le; {m.reorderThreshold}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={m.stockStatus || 'IN_STOCK'} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(m)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                          title="Edit Medicine"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleArchive(m.id, m.isArchived, m.name)}
                          className={`p-1.5 rounded-lg ${
                            m.isArchived
                              ? 'text-teal-600 hover:text-teal-700 hover:bg-teal-50'
                              : 'text-amber-500 hover:text-amber-700 hover:bg-amber-50'
                          }`}
                          title={m.isArchived ? 'Restore to Active' : 'Archive Medicine'}
                        >
                          {m.isArchived ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => handleDelete(m.id, m.name)}
                          className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Deactivate"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Showing page {page} of {totalPages} ({total} total medicines)</span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-100 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-100 flex items-center gap-1"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
      </>
      ) : (
        /* =================== CLINICAL SAFETY REFERENCE MONOGRAPHS TAB =================== */
        <div className="space-y-4">
          {/* Search Bar & Stats */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={refSearch}
                onChange={(e) => setRefSearch(e.target.value)}
                placeholder="Search reference drug monograph by name..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="text-xs text-slate-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Certified clinical monographs powering automated prescription safety checks</span>
            </div>
          </div>

          {/* Monographs Grid / Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {refLoading ? (
              <div className="py-20 text-center text-slate-400 text-xs">Loading clinical safety monographs...</div>
            ) : references.length === 0 ? (
              <div className="py-20 text-center text-slate-400 text-xs">No reference monographs registered yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Medicine Name</th>
                      <th className="py-3 px-4">Generic Name</th>
                      <th className="py-3 px-4 text-center">Pregnancy</th>
                      <th className="py-3 px-4">Black Box Warning</th>
                      <th className="py-3 px-4">Contraindications</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {references
                      .filter((r) => {
                        if (!refSearch.trim()) return true;
                        const q = refSearch.toLowerCase().trim();
                        return r.medicineName.toLowerCase().includes(q) || r.genericName.toLowerCase().includes(q);
                      })
                      .map((ref) => {
                        const pregCategory = ref.pregnancyCategory || 'C';
                        const isHighRisk = pregCategory === 'D' || pregCategory === 'X';

                        return (
                          <tr key={ref.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 font-bold text-slate-900">{ref.medicineName}</td>
                            <td className="py-3 px-4 text-slate-600 italic">{ref.genericName}</td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                  isHighRisk
                                    ? 'bg-rose-100 text-rose-800'
                                    : pregCategory === 'A' || pregCategory === 'B'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                Cat {pregCategory}
                              </span>
                            </td>
                            <td className="py-3 px-4 max-w-xs truncate">
                              {ref.blackBoxWarning ? (
                                <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                  ⚠️ {ref.blackBoxWarning}
                                </span>
                              ) : (
                                <span className="text-slate-400">None reported</span>
                              )}
                            </td>
                            <td className="py-3 px-4 max-w-sm truncate text-slate-500">
                              {ref.contraindications}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleOpenEditRef(ref)}
                                  className="p-1 rounded text-slate-500 hover:text-teal-700 hover:bg-teal-50"
                                  title="Edit Monograph"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteRef(ref.id, ref.medicineName)}
                                  className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                  title="Delete Monograph"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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

          {/* Reference Monograph Modal */}
          <Modal
            isOpen={isRefModalOpen}
            onClose={() => setIsRefModalOpen(false)}
            title={isRefEditing ? 'Edit Clinical Safety Monograph' : 'Add Clinical Safety Reference Monograph'}
          >
            <form onSubmit={handleRefSubmit} className="space-y-4">
              {refFormError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {refFormError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Medicine Name *</label>
                  <input
                    type="text"
                    required
                    value={refFormData.medicineName}
                    onChange={(e) => setRefFormData({ ...refFormData, medicineName: e.target.value })}
                    placeholder="e.g. Warfarin Sodium"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Generic Name *</label>
                  <input
                    type="text"
                    required
                    value={refFormData.genericName}
                    onChange={(e) => setRefFormData({ ...refFormData, genericName: e.target.value })}
                    placeholder="e.g. Warfarin"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Pregnancy Risk Category</label>
                  <select
                    value={refFormData.pregnancyCategory}
                    onChange={(e) => setRefFormData({ ...refFormData, pregnancyCategory: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500 font-bold"
                  >
                    <option value="A">Category A (Adequate human studies - Safe)</option>
                    <option value="B">Category B (Animal studies safe, human unconfirmed)</option>
                    <option value="C">Category C (Adverse effects in animals, caution)</option>
                    <option value="D">Category D (Positive evidence of human risk)</option>
                    <option value="X">Category X (Strictly Contraindicated)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">FDA Black Box Warning</label>
                  <input
                    type="text"
                    value={refFormData.blackBoxWarning}
                    onChange={(e) => setRefFormData({ ...refFormData, blackBoxWarning: e.target.value })}
                    placeholder="e.g. Fatal bleeding risk; monitor INR closely"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Clinical Contraindications *</label>
                <textarea
                  rows={2}
                  required
                  value={refFormData.contraindications}
                  onChange={(e) => setRefFormData({ ...refFormData, contraindications: e.target.value })}
                  placeholder="Contraindicated in active bleeding, severe hypertension..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Renal Dose Adjustment</label>
                  <input
                    type="text"
                    value={refFormData.renalAdjustment}
                    onChange={(e) => setRefFormData({ ...refFormData, renalAdjustment: e.target.value })}
                    placeholder="e.g. Dose reduction if CrCl < 30 mL/min"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Hepatic Dose Adjustment</label>
                  <input
                    type="text"
                    value={refFormData.hepaticAdjustment}
                    onChange={(e) => setRefFormData({ ...refFormData, hepaticAdjustment: e.target.value })}
                    placeholder="e.g. Avoid in severe cirrhosis / jaundice"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRefModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refFormLoading}
                  className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
                >
                  {refFormLoading ? 'Saving...' : isRefEditing ? 'Update Monograph' : 'Create Monograph'}
                </button>
              </div>
            </form>
          </Modal>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Update Medicine Profile' : 'Add Medicine to Formulary'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Medicine Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Amoxil 500"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Generic Name *</label>
              <input
                type="text"
                required
                value={formData.genericName}
                onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                placeholder="Amoxicillin Trihydrate"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Brand Name</label>
              <input
                type="text"
                value={formData.brandName}
                onChange={(e) => setFormData({ ...formData, brandName: e.target.value })}
                placeholder="e.g. Augmentin, Tylenol"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Medicine Image URL</label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Therapeutic Class *</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Dosage Form *</label>
              <input
                type="text"
                required
                value={formData.dosageForm}
                onChange={(e) => setFormData({ ...formData, dosageForm: e.target.value })}
                placeholder="Tablet, Capsule, Syrup"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Strength *</label>
              <input
                type="text"
                required
                value={formData.strength}
                onChange={(e) => setFormData({ ...formData, strength: e.target.value })}
                placeholder="500 mg, 10 mg/ml"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Manufacturer</label>
              <input
                type="text"
                value={formData.manufacturer}
                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                placeholder="GlaxoSmithKline"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Unit Price ($) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Reorder Level *</label>
              <input
                type="number"
                required
                value={formData.reorderThreshold}
                onChange={(e) => setFormData({ ...formData, reorderThreshold: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Storage Instructions</label>
            <input
              type="text"
              value={formData.storageInstructions}
              onChange={(e) => setFormData({ ...formData, storageInstructions: e.target.value })}
              placeholder="Store below 25°C in dry place protected from light"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Clinical Description</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Indications, precautions, and administration..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="prescriptionRequired"
              checked={formData.prescriptionRequired}
              onChange={(e) => setFormData({ ...formData, prescriptionRequired: e.target.checked })}
              className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="prescriptionRequired" className="text-xs font-semibold text-slate-700">
              Prescription Required (Rx Only)
            </label>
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
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {formLoading ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Unified Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        loading={confirmDialog.loading}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        variant={confirmDialog.variant}
        onClose={() => setConfirmDialog((p) => ({ ...p, isOpen: false, loading: false }))}
        onConfirm={confirmDialog.onConfirm}
      />
    </div>
  );
}
