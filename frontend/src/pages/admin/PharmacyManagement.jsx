import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  MapPin,
  Phone,
  Mail,
  FileCheck,
  CheckCircle,
  XCircle,
  Users,
  Layers,
  BarChart3,
  DollarSign,
  AlertTriangle,
  Clock,
  Search,
  UserPlus,
  UserMinus,
  ShieldCheck,
  Package,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function PharmacyManagement() {
  const toast = useToast();
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Confirm modals
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    pharmacy: null,
    loading: false,
  });
  const [unassignConfirm, setUnassignConfirm] = useState({
    isOpen: false,
    pharmacyId: null,
    userId: null,
    userName: null,
    loading: false,
  });

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    licenseNumber: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
    email: '',
    isActive: true,
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // View Details & Analytics Modal
  const [viewPharmacy, setViewPharmacy] = useState(null);
  const [viewAnalytics, setViewAnalytics] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);

  // View Inventory Modal
  const [inventoryPharmacy, setInventoryPharmacy] = useState(null);
  const [pharmacyBatches, setPharmacyBatches] = useState([]);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // Assign Pharmacist Modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignPharmacy, setAssignPharmacy] = useState(null);
  const [availablePharmacists, setAvailablePharmacists] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  useEffect(() => {
    fetchPharmacies();
  }, []);

  const fetchPharmacies = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/pharmacies');
      if (res.data.success) {
        setPharmacies(res.data.pharmacies);
      }
    } catch (err) {
      console.error('Failed to load pharmacies:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setSelectedId(null);
    setFormData({
      name: '',
      licenseNumber: '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
      phone: '',
      email: '',
      isActive: true,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setIsEditing(true);
    setSelectedId(p.id);
    setFormData({
      name: p.name,
      licenseNumber: p.licenseNumber,
      address: p.address,
      city: p.city,
      state: p.state,
      postalCode: p.postalCode || '',
      phone: p.phone || '',
      email: p.email || '',
      isActive: p.isActive,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      if (isEditing) {
        await api.put(`/admin/pharmacies/${selectedId}`, formData);
        toast.success(`Pharmacy "${formData.name}" updated successfully`);
      } else {
        await api.post('/admin/pharmacies', formData);
        toast.success(`Pharmacy "${formData.name}" registered successfully`);
      }
      setIsModalOpen(false);
      fetchPharmacies();
    } catch (err) {
      const msg = err.response?.data?.message || 'Operation failed';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const executeDeletePharmacy = async () => {
    if (!deleteConfirm.pharmacy) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/admin/pharmacies/${deleteConfirm.pharmacy.id}`);
      toast.success(`Pharmacy "${deleteConfirm.pharmacy.name}" has been removed`);
      setDeleteConfirm({ isOpen: false, pharmacy: null, loading: false });
      fetchPharmacies();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete pharmacy');
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  const executeUnassignUser = async () => {
    const { pharmacyId, userId, userName } = unassignConfirm;
    if (!pharmacyId || !userId) return;
    setUnassignConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await api.post(`/admin/pharmacies/${pharmacyId}/unassign-user/${userId}`);
      toast.success(`${userName} unassigned from dispensary`);
      if (viewPharmacy?.id === pharmacyId) {
        handleOpenView(viewPharmacy);
      }
      setUnassignConfirm({ isOpen: false, pharmacyId: null, userId: null, userName: null, loading: false });
      fetchPharmacies();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unassign staff');
      setUnassignConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  // View Pharmacy Details & Analytics
  const handleOpenView = async (pharmacy) => {
    setIsViewModalOpen(true);
    setViewLoading(true);
    setViewPharmacy(pharmacy);
    setViewAnalytics(null);

    try {
      const res = await api.get(`/admin/pharmacies/${pharmacy.id}`);
      if (res.data.success) {
        setViewPharmacy(res.data.pharmacy);
        setViewAnalytics(res.data.analytics);
      }
    } catch (err) {
      console.error('Failed to load pharmacy details:', err);
      toast.error('Failed to retrieve dispensary analytics');
    } finally {
      setViewLoading(false);
    }
  };

  // View Pharmacy Inventory
  const handleOpenInventory = async (pharmacy) => {
    setInventoryPharmacy(pharmacy);
    setIsInventoryModalOpen(true);
    setInventoryLoading(true);
    setPharmacyBatches([]);

    try {
      const res = await api.get(`/admin/pharmacies/${pharmacy.id}/inventory`);
      if (res.data.success) {
        setPharmacyBatches(res.data.batches);
      }
    } catch (err) {
      console.error('Failed to load pharmacy inventory:', err);
      toast.error('Failed to load live dispensary batches');
    } finally {
      setInventoryLoading(false);
    }
  };

  // Assign Pharmacist Modal
  const handleOpenAssign = async (pharmacy) => {
    setAssignPharmacy(pharmacy);
    setIsAssignModalOpen(true);
    setSelectedUserId('');

    try {
      const res = await api.get('/admin/pharmacists');
      if (res.data.success) {
        setAvailablePharmacists(res.data.pharmacists);
        if (res.data.pharmacists.length > 0) {
          setSelectedUserId(res.data.pharmacists[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load pharmacists:', err);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setAssignLoading(true);

    try {
      const res = await api.post(`/admin/pharmacies/${assignPharmacy.id}/assign-user`, {
        userId: selectedUserId,
      });
      if (res.data.success) {
        toast.success('Pharmacist successfully assigned to dispensary');
        setIsAssignModalOpen(false);
        fetchPharmacies();
        if (isViewModalOpen && viewPharmacy?.id === assignPharmacy.id) {
          handleOpenView(assignPharmacy);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign staff');
    } finally {
      setAssignLoading(false);
    }
  };

  const filteredPharmacies = pharmacies.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.licenseNumber.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Licensed Pharmacy Network</h1>
          <p className="text-xs text-slate-500">Manage clinical pharmacies, state dispensary licenses, pharmacist staff assignments & stock</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Pharmacy</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 flex items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pharmacy name, license number, or city..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <span className="text-xs font-semibold text-slate-400">
          Total: {filteredPharmacies.length} pharmacies
        </span>
      </div>

      {/* Grid of Pharmacy Cards */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : filteredPharmacies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No Pharmacies Found"
          description="No licensed facilities matched your search query."
          actionLabel="Register Pharmacy"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPharmacies.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4 hover:border-teal-300 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-[11px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded font-bold">
                        {p.licenseNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(p)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    title="Edit Pharmacy"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm({ isOpen: true, pharmacy: p, loading: false })}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete Pharmacy"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{p.address}, {p.city}, {p.state} {p.postalCode}</span>
                </div>
                {p.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{p.phone}</span>
                  </div>
                )}
                {p.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{p.email}</span>
                  </div>
                )}
              </div>

              {/* Counts */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                <div className="p-2 rounded-lg bg-slate-50">
                  <span className="block text-sm font-bold text-slate-900">{p._count?.users || 0}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Assigned Staff</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                  <span className="block text-sm font-bold text-slate-900">{p._count?.batches || 0}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Lots</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50">
                  <span className="block text-sm font-bold text-slate-900">{p._count?.purchaseOrders || 0}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Orders</span>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 text-xs">
                <button
                  onClick={() => handleOpenView(p)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 transition-colors"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-teal-600" />
                  <span>Analytics & Staff</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenInventory(p)}
                    className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5 text-teal-600" />
                    <span>View Inventory</span>
                  </button>
                  <button
                    onClick={() => handleOpenAssign(p)}
                    className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Assign</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Edit Pharmacy Profile' : 'Register New Pharmacy'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Pharmacy Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Apex Care Central Pharmacy"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">License # *</label>
              <input
                type="text"
                required
                value={formData.licenseNumber}
                onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                placeholder="PHARM-2026-009"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Street Address *</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="742 Healthcare Boulevard"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">City *</label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">State *</label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Postal Code</label>
              <input
                type="text"
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="dispensary@pharmacy.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="pharmacyActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="pharmacyActive" className="text-xs font-semibold text-slate-700">
              Active Pharmacy Operating Status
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
              {formLoading ? 'Saving...' : isEditing ? 'Save Changes' : 'Register Pharmacy'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Details, Analytics & Assigned Users Modal */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title={viewPharmacy ? `${viewPharmacy.name} — Profile & Analytics` : 'Pharmacy Profile'}
      >
        {viewLoading ? (
          <div className="py-12 text-center text-slate-400 text-xs">Loading pharmacy profile & analytics...</div>
        ) : viewPharmacy ? (
          <div className="space-y-6">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Valuation</span>
                <span className="text-lg font-bold text-navy-950">${viewAnalytics?.inventoryValuation || 0}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Available Stock</span>
                <span className="text-lg font-bold text-teal-700">{viewAnalytics?.totalStockUnits || 0} units</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Active Lots</span>
                <span className="text-lg font-bold text-blue-700">{viewAnalytics?.totalBatches || 0}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Expired Lots</span>
                <span className="text-lg font-bold text-rose-600">{viewAnalytics?.expiredBatchesCount || 0}</span>
              </div>
            </div>

            {/* Address & License info */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><strong>License Number:</strong> <span className="font-mono text-teal-800">{viewPharmacy.licenseNumber}</span></p>
              <p><strong>Address:</strong> {viewPharmacy.address}, {viewPharmacy.city}, {viewPharmacy.state} {viewPharmacy.postalCode}</p>
              <p><strong>Contact:</strong> {viewPharmacy.phone || 'N/A'} &bull; {viewPharmacy.email || 'N/A'}</p>
            </div>

            {/* Assigned Users Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-teal-600" />
                  <span>Assigned Pharmacists & Staff ({viewPharmacy.users?.length || 0})</span>
                </h4>
                <button
                  onClick={() => handleOpenAssign(viewPharmacy)}
                  className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Assign User</span>
                </button>
              </div>

              {viewPharmacy.users?.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl">
                  No pharmacists or staff assigned to this pharmacy yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  {viewPharmacy.users?.map((u) => (
                    <div key={u.id} className="p-2.5 flex items-center justify-between bg-white text-xs hover:bg-slate-50">
                      <div>
                        <p className="font-bold text-slate-900">{u.name}</p>
                        <p className="text-[11px] text-slate-400">{u.email} &bull; <span className="font-semibold text-teal-700">{u.role}</span></p>
                      </div>
                      <button
                        onClick={() =>
                          setUnassignConfirm({
                            isOpen: true,
                            pharmacyId: viewPharmacy.id,
                            userId: u.id,
                            userName: u.name,
                            loading: false,
                          })
                        }
                        className="p-1 rounded text-rose-500 hover:bg-rose-50"
                        title="Unassign user from pharmacy"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* View Pharmacy Inventory Modal */}
      <Modal
        isOpen={isInventoryModalOpen}
        onClose={() => setIsInventoryModalOpen(false)}
        title={inventoryPharmacy ? `${inventoryPharmacy.name} — Live Dispensary Inventory` : 'Dispensary Inventory'}
      >
        {inventoryLoading ? (
          <div className="py-12 text-center text-slate-400 text-xs">Loading pharmacy batches...</div>
        ) : pharmacyBatches.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No inventory batch lots found for this pharmacy.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3">Batch #</th>
                    <th className="py-2.5 px-3">Medicine</th>
                    <th className="py-2.5 px-3">Expiry Date</th>
                    <th className="py-2.5 px-3">Stock Units</th>
                    <th className="py-2.5 px-3">Valuation</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pharmacyBatches.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-3 font-mono font-bold text-slate-900">{b.batchNumber}</td>
                      <td className="py-2 px-3">
                        <p className="font-bold text-slate-900">{b.medicine?.name}</p>
                        <p className="text-[10px] text-slate-400">{b.medicine?.dosageForm} ({b.medicine?.strength})</p>
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px]">
                        {new Date(b.expiryDate).toLocaleDateString()}
                        <span className={`ml-1 text-[10px] font-bold ${
                          b.daysRemaining < 0 ? 'text-rose-600' : b.daysRemaining <= 30 ? 'text-amber-600' : 'text-slate-500'
                        }`}>
                          ({b.daysRemaining < 0 ? 'EXPIRED' : `${b.daysRemaining}d`})
                        </span>
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-900">{b.currentQuantity} units</td>
                      <td className="py-2 px-3 font-bold text-teal-800">${b.valuation}</td>
                      <td className="py-2 px-3">
                        <Badge status={b.status} size="sm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsInventoryModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Pharmacist Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title={assignPharmacy ? `Assign Staff to ${assignPharmacy.name}` : 'Assign Staff'}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Select Pharmacist / Staff Member
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
            >
              {availablePharmacists.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role}) — {u.email} {u.pharmacy ? `[Currently: ${u.pharmacy.name}]` : '[Unassigned]'}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={assignLoading || !selectedUserId}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {assignLoading ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Pharmacy Confirmation */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        loading={deleteConfirm.loading}
        title="Decommission Pharmacy Facility"
        message={`Are you sure you want to deactivate and remove pharmacy facility "${deleteConfirm.pharmacy?.name}"? Assigned pharmacists will become unassigned and batches will be archived.`}
        confirmText="Decommission Pharmacy"
        cancelText="Cancel"
        variant="danger"
        onClose={() => setDeleteConfirm({ isOpen: false, pharmacy: null, loading: false })}
        onConfirm={executeDeletePharmacy}
      />

      {/* Unassign Staff Confirmation */}
      <ConfirmModal
        isOpen={unassignConfirm.isOpen}
        loading={unassignConfirm.loading}
        title="Revoke Staff Facility Assignment"
        message={`Are you sure you want to unassign ${unassignConfirm.userName} from this dispensary? They will no longer have access to this pharmacy's batches or purchase workflows until reassigned.`}
        confirmText="Unassign Staff"
        cancelText="Cancel"
        variant="warning"
        onClose={() =>
          setUnassignConfirm({
            isOpen: false,
            pharmacyId: null,
            userId: null,
            userName: null,
            loading: false,
          })
        }
        onConfirm={executeUnassignUser}
      />
    </div>
  );
}
