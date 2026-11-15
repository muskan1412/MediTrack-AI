import React, { useState, useEffect } from 'react';
import {
  Truck,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Star,
  CheckCircle,
  Search,
  Building,
  FileText,
  DollarSign,
  Package,
  Layers,
  Archive,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function SupplierManagement() {
  const toast = useToast();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Confirm delete modal state
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    supplier: null,
    loading: false,
  });

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    paymentTerms: 'Net 30 Days',
    rating: '4.8',
    isActive: true,
  });

  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Supplier Details & Purchase History Modal
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierAnalytics, setSupplierAnalytics] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    fetchSuppliers();
  }, [statusFilter]);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter === 'ACTIVE') params.isActive = 'true';
      if (statusFilter === 'INACTIVE') params.isActive = 'false';

      const res = await api.get('/inventory/suppliers', { params });
      if (res.data.success) {
        setSuppliers(res.data.suppliers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSuppliers();
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setSelectedId(null);
    setFormData({
      name: '',
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      paymentTerms: 'Net 30 Days',
      rating: '4.8',
      isActive: true,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s) => {
    setIsEditing(true);
    setSelectedId(s.id);
    setFormData({
      name: s.name,
      companyName: s.companyName || '',
      contactPerson: s.contactPerson || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
      city: s.city || '',
      state: s.state || '',
      paymentTerms: s.paymentTerms || 'Net 30 Days',
      rating: String(s.rating || 4.5),
      isActive: s.isActive,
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
        await api.put(`/inventory/suppliers/${selectedId}`, formData);
        toast.success(`Supplier "${formData.name}" updated successfully`);
      } else {
        await api.post('/inventory/suppliers', formData);
        toast.success(`Supplier "${formData.name}" registered successfully`);
      }
      setIsModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save supplier';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDeleteOrArchive = async () => {
    if (!deleteConfirm.supplier) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/inventory/suppliers/${deleteConfirm.supplier.id}`);
      toast.success(
        `Supplier "${deleteConfirm.supplier.name}" ${
          deleteConfirm.supplier.isActive ? 'deactivated' : 'deleted'
        }`
      );
      setDeleteConfirm({ isOpen: false, supplier: null, loading: false });
      fetchSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  // View Supplier Details & Purchase History
  const handleOpenDetails = async (supplier) => {
    setIsDetailsModalOpen(true);
    setDetailsLoading(true);
    setSelectedSupplier(null);
    setSupplierAnalytics(null);

    try {
      const res = await api.get(`/inventory/suppliers/${supplier.id}`);
      if (res.data.success) {
        setSelectedSupplier(res.data.supplier);
        setSupplierAnalytics(res.data.analytics);
      }
    } catch (err) {
      console.error('Failed to load supplier details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Pharmaceutical Suppliers & Vendors</h1>
          <p className="text-xs text-slate-500">Authorized medical manufacturers, distributors, contracts & purchasing track records</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Supplier</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier, company, person or email..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </form>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-400">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">All Suppliers</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Archived / Inactive</option>
          </select>
        </div>
      </div>

      {/* Grid of Supplier Cards */}
      {loading ? (
        <CardSkeleton count={6} />
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No Suppliers Found"
          description="No pharmaceutical suppliers matched your query or filter."
          actionLabel="Onboard Supplier"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {suppliers.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4 hover:border-teal-400 transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{s.name}</h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {s.companyName || 'Pharmaceutical Distributor'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                      s.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {s.isActive ? 'ACTIVE' : 'ARCHIVED'}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600 pt-1">
                  {s.contactPerson && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 font-medium w-16">Contact:</span>
                      <span className="font-semibold text-slate-800">{s.contactPerson}</span>
                    </div>
                  )}
                  {s.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.email}</span>
                    </div>
                  )}
                  {s.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{s.phone}</span>
                    </div>
                  )}
                  {s.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{s.address}, {s.city}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{s.rating?.toFixed(1) || '4.5'}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded">
                    {s.paymentTerms || 'Net 30 Days'}
                  </span>
                  <span className="text-[11px] font-bold text-navy-900">
                    {s._count?.purchaseOrders || 0} Orders
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => handleOpenDetails(s)}
                  className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                >
                  <span>Purchase History</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(s)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    title="Edit Supplier"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm({ isOpen: true, supplier: s, loading: false })}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete or Archive Supplier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Supplier Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Edit Supplier Profile' : 'Register New Pharmaceutical Supplier'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Supplier Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. McKesson Medical"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Company / Corporate Name</label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                placeholder="e.g. McKesson Corporation Inc."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Contact Person</label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                placeholder="e.g. Robert Smith"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Phone Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 (555) 444-3322"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="orders@mckesson.com"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="6555 State Highway 161"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">City / State</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Irving, TX"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Payment Terms</label>
              <select
                value={formData.paymentTerms}
                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
              >
                <option value="Net 15 Days">Net 15 Days</option>
                <option value="Net 30 Days">Net 30 Days</option>
                <option value="Net 60 Days">Net 60 Days</option>
                <option value="Immediate / COD">Immediate / Cash on Delivery</option>
                <option value="Consignment Basis">Consignment Basis</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Quality Rating (1-5)</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={formData.rating}
                onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="supplierActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="supplierActive" className="text-xs font-semibold text-slate-700">
              Active Verified Vendor Status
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
              {formLoading ? 'Saving...' : isEditing ? 'Save Changes' : 'Register Supplier'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Supplier Details & Purchase History Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={selectedSupplier ? `${selectedSupplier.name} — Profile & Purchase History` : 'Supplier Details'}
      >
        {detailsLoading ? (
          <div className="py-12 text-center text-slate-400 text-xs">Loading supplier details & history...</div>
        ) : selectedSupplier ? (
          <div className="space-y-6">
            {/* Analytics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Spent</span>
                <span className="text-lg font-bold text-navy-950">${supplierAnalytics?.totalSpent || 0}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Orders</span>
                <span className="text-lg font-bold text-teal-700">{supplierAnalytics?.totalOrders || 0}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Fulfilled Orders</span>
                <span className="text-lg font-bold text-blue-700">{supplierAnalytics?.completedOrders || 0}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Batches In Stock</span>
                <span className="text-lg font-bold text-emerald-700">{supplierAnalytics?.activeBatchesDelivered || 0}</span>
              </div>
            </div>

            {/* Contact details */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><strong>Company:</strong> {selectedSupplier.companyName || 'Independent Wholesale'}</p>
              <p><strong>Contact Person:</strong> {selectedSupplier.contactPerson || 'N/A'}</p>
              <p><strong>Email / Phone:</strong> {selectedSupplier.email || 'N/A'} &bull; {selectedSupplier.phone || 'N/A'}</p>
              <p><strong>Address:</strong> {selectedSupplier.address || 'N/A'}, {selectedSupplier.city || ''}</p>
              <p><strong>Payment Terms:</strong> {selectedSupplier.paymentTerms} &bull; <strong>Rating:</strong> {selectedSupplier.rating} / 5.0</p>
            </div>

            {/* Purchase Orders Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Purchase Orders History ({selectedSupplier.purchaseOrders?.length || 0})</span>
              </h4>

              {selectedSupplier.purchaseOrders?.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl">
                  No purchase orders logged with this supplier yet.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-56 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Order #</th>
                        <th className="py-2 px-3">Invoice #</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Items</th>
                        <th className="py-2 px-3">Total ($)</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedSupplier.purchaseOrders?.map((po) => (
                        <tr key={po.id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-3 font-mono font-bold text-slate-900">{po.orderNumber}</td>
                          <td className="py-2 px-3 font-mono text-slate-500">{po.invoiceNumber || '—'}</td>
                          <td className="py-2 px-3">{new Date(po.orderDate).toLocaleDateString()}</td>
                          <td className="py-2 px-3">{po.items?.length || 0} items</td>
                          <td className="py-2 px-3 font-bold text-slate-900">${po.totalAmount.toFixed(2)}</td>
                          <td className="py-2 px-3">
                            <Badge status={po.status} size="sm" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Delete / Archive Confirmation */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        loading={deleteConfirm.loading}
        title={deleteConfirm.supplier?.isActive ? 'Deactivate Supplier' : 'Delete Supplier'}
        message={`Are you sure you want to ${
          deleteConfirm.supplier?.isActive ? 'deactivate' : 'delete'
        } pharmaceutical vendor "${deleteConfirm.supplier?.name}"? Historical purchase records will remain archived.`}
        confirmText={deleteConfirm.supplier?.isActive ? 'Deactivate' : 'Delete'}
        cancelText="Cancel"
        variant={deleteConfirm.supplier?.isActive ? 'warning' : 'danger'}
        onClose={() => setDeleteConfirm({ isOpen: false, supplier: null, loading: false })}
        onConfirm={confirmDeleteOrArchive}
      />
    </div>
  );
}
