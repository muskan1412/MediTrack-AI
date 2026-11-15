import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Plus,
  Truck,
  CheckCircle,
  PackageCheck,
  Calendar,
  DollarSign,
  Layers,
  ChevronDown,
  ChevronUp,
  Search,
  FileText,
  Download,
  Filter,
  RefreshCw,
  Building2,
  Clock,
  Eye,
  Hash,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { exportToPDF, exportToCSV } from '../../utils/exportUtils';

export default function PurchaseManagement() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'reports'
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsData, setReportsData] = useState(null);

  // Confirm receipt modal state
  const [receiveConfirm, setReceiveConfirm] = useState({
    isOpen: false,
    order: null,
    loading: false,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState(null);

  // View Details Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // New PO Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [poForm, setPoForm] = useState({
    supplierId: '',
    invoiceNumber: '',
    orderDate: new Date().toISOString().split('T')[0],
    expectedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: '',
    items: [
      {
        medicineId: '',
        batchMode: 'new', // 'new' or 'existing'
        batchId: '',
        batchNumber: '',
        manufactureDate: new Date().toISOString().split('T')[0],
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        quantity: '100',
        unitPrice: '12.50',
      },
    ],
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
    fetchSuppliersMedicinesBatches();
    fetchPurchaseReports();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (supplierFilter !== 'ALL') params.supplierId = supplierFilter;

      const res = await api.get('/inventory/purchase-orders', { params });
      if (res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliersMedicinesBatches = async () => {
    try {
      const [supRes, medRes, batRes] = await Promise.all([
        api.get('/inventory/suppliers'),
        api.get('/medicines'),
        api.get('/batches'),
      ]);
      if (supRes.data.success) setSuppliers(supRes.data.suppliers);
      if (medRes.data.success) setMedicines(medRes.data.medicines);
      if (batRes.data.success) setBatches(batRes.data.batches);
    } catch (e) {
      console.error('Error loading inventory references:', e);
    }
  };

  const fetchPurchaseReports = async () => {
    try {
      setReportsLoading(true);
      const res = await api.get('/inventory/purchase-reports');
      if (res.data.success) {
        setReportsData(res.data);
      }
    } catch (e) {
      console.error('Error loading purchase reports:', e);
    } finally {
      setReportsLoading(false);
    }
  };

  // Re-fetch orders when filters change
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchOrders();
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [search, statusFilter, supplierFilter]);

  const handleOpenCreate = () => {
    const defaultSup = suppliers.length > 0 ? suppliers[0].id : '';
    const defaultMed = medicines.length > 0 ? medicines[0].id : '';
    const genInvoice = 'INV-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);

    setPoForm({
      supplierId: defaultSup,
      invoiceNumber: genInvoice,
      orderDate: new Date().toISOString().split('T')[0],
      expectedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: '',
      items: [
        {
          medicineId: defaultMed,
          batchMode: 'new',
          batchId: '',
          batchNumber: 'BAT-' + Math.floor(10000 + Math.random() * 90000),
          manufactureDate: new Date().toISOString().split('T')[0],
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          quantity: '100',
          unitPrice: '12.50',
        },
      ],
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleAddItemRow = () => {
    const defaultMed = medicines.length > 0 ? medicines[0].id : '';
    setPoForm({
      ...poForm,
      items: [
        ...poForm.items,
        {
          medicineId: defaultMed,
          batchMode: 'new',
          batchId: '',
          batchNumber: 'BAT-' + Math.floor(10000 + Math.random() * 90000),
          manufactureDate: new Date().toISOString().split('T')[0],
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          quantity: '100',
          unitPrice: '10.00',
        },
      ],
    });
  };

  const handleRemoveItemRow = (index) => {
    if (poForm.items.length <= 1) return;
    const next = [...poForm.items];
    next.splice(index, 1);
    setPoForm({ ...poForm, items: next });
  };

  const handleItemChange = (index, field, val) => {
    const next = [...poForm.items];
    next[index][field] = val;

    // If batchMode changed to 'existing', set batchId to first batch of selected medicine if available
    if (field === 'batchMode' && val === 'existing') {
      const medBatches = batches.filter((b) => b.medicineId === next[index].medicineId);
      if (medBatches.length > 0) {
        next[index].batchId = medBatches[0].id;
        next[index].batchNumber = medBatches[0].batchNumber;
      }
    }

    if (field === 'batchId') {
      const found = batches.find((b) => b.id === val);
      if (found) {
        next[index].batchNumber = found.batchNumber;
        if (found.unitCost) next[index].unitPrice = found.unitCost.toString();
      }
    }

    setPoForm({ ...poForm, items: next });
  };

  const calculateFormTotal = () => {
    return poForm.items.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unitPrice) || 0;
      return sum + qty * price;
    }, 0);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!poForm.supplierId) {
      setFormError('Please select a supplier');
      return;
    }

    for (let i = 0; i < poForm.items.length; i++) {
      const item = poForm.items[i];
      if (!item.medicineId) {
        setFormError(`Item #${i + 1} has no medicine selected`);
        return;
      }
      if (!item.quantity || parseInt(item.quantity, 10) <= 0) {
        setFormError(`Item #${i + 1} must have a quantity greater than zero`);
        return;
      }
      if (!item.unitPrice || parseFloat(item.unitPrice) <= 0) {
        setFormError(`Item #${i + 1} must have a valid unit price`);
        return;
      }
    }

    setFormLoading(true);

    try {
      const payload = {
        supplierId: poForm.supplierId,
        invoiceNumber: poForm.invoiceNumber,
        orderDate: poForm.orderDate,
        expectedDate: poForm.expectedDate,
        notes: poForm.notes,
        items: poForm.items.map((it) => ({
          medicineId: it.medicineId,
          batchId: it.batchMode === 'existing' && it.batchId ? it.batchId : null,
          batchNumber: it.batchNumber || null,
          manufactureDate: it.manufactureDate || null,
          expiryDate: it.expiryDate || null,
          quantity: parseInt(it.quantity, 10),
          unitPrice: parseFloat(it.unitPrice),
        })),
      };

      const res = await api.post('/inventory/purchase-orders', payload);
      if (res.data.success) {
        toast.success(`Purchase order ${res.data.purchaseOrder?.orderNumber || ''} created successfully`);
        setIsModalOpen(false);
        fetchOrders();
        fetchPurchaseReports();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create purchase order';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmReceiveOrder = async () => {
    if (!receiveConfirm.order) return;
    setReceiveConfirm((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api.post(`/inventory/purchase-orders/${receiveConfirm.order.id}/receive`);
      if (res.data.success) {
        toast.success(res.data.message || `Order ${receiveConfirm.order.orderNumber} successfully received`);
        if (selectedOrder && selectedOrder.id === receiveConfirm.order.id) {
          setIsDetailsOpen(false);
        }
        setReceiveConfirm({ isOpen: false, order: null, loading: false });
        fetchOrders();
        fetchPurchaseReports();
        fetchSuppliersMedicinesBatches();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to receive order');
      setReceiveConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleViewDetails = (po) => {
    setSelectedOrder(po);
    setIsDetailsOpen(true);
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // Export handlers
  const handleExportPDF = () => {
    const columns = ['Order #', 'Invoice #', 'Supplier', 'Order Date', 'Items', 'Total Amount', 'Status'];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.invoiceNumber || '—',
      o.supplier?.name || 'N/A',
      new Date(o.orderDate).toLocaleDateString(),
      o.items?.length || 0,
      `$${o.totalAmount.toFixed(2)}`,
      o.status,
    ]);

    exportToPDF({
      title: 'Purchase Orders & Inbound Procurement Report',
      subtitle: `Dispensary Purchase History (${orders.length} total orders)`,
      columns,
      rows,
      fileName: `MediTrack_Purchase_Orders_${new Date().toISOString().split('T')[0]}.pdf`,
    });
  };

  const handleExportCSV = () => {
    const exportData = orders.map((o) => ({
      OrderNumber: o.orderNumber,
      InvoiceNumber: o.invoiceNumber || '',
      Supplier: o.supplier?.name || '',
      OrderDate: new Date(o.orderDate).toLocaleDateString(),
      ExpectedDelivery: o.expectedDate ? new Date(o.expectedDate).toLocaleDateString() : '',
      ItemsCount: o.items?.length || 0,
      TotalAmount: o.totalAmount,
      Status: o.status,
      ReceivedDate: o.receivedDate ? new Date(o.receivedDate).toLocaleDateString() : '',
    }));

    exportToCSV(exportData, `purchase_orders_${new Date().toISOString().split('T')[0]}.csv`);
  };

  // Metrics
  const totalOrdersCount = orders.length;
  const totalSpend = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const receivedCount = orders.filter((o) => o.status === 'RECEIVED').length;
  const pendingCount = orders.filter((o) => o.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-teal-600" />
            <span>Purchase & Procurement Management</span>
          </h1>
          <p className="text-xs text-slate-500">
            Issue purchase orders, track inbound invoices, and automate batch receiving into dispensary stock
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchOrders}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors shadow-sm"
            title="Refresh Orders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-all shadow-md flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>New Purchase Order</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'orders'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Purchase Orders & Receiving</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600">
            {orders.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'reports'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Purchase Reports & Spend Analytics</span>
        </button>
      </div>

      {activeTab === 'orders' ? (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Purchase Orders</span>
                <ShoppingCart className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-extrabold text-navy-950">{totalOrdersCount}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Procurement records</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Total Spend</span>
                <DollarSign className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-2xl font-extrabold text-teal-700">${totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Committed procurement capital</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Received & Stocked</span>
                <PackageCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700">{receivedCount}</div>
              <div className="text-[11px] text-emerald-600 mt-0.5">Batches active in inventory</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Shipments</span>
                <Truck className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-extrabold text-amber-700">{pendingCount}</div>
              <div className="text-[11px] text-amber-600 mt-0.5">Awaiting supplier delivery</div>
            </div>
          </div>

          {/* Filters & Actions Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by PO #, Invoice #, or Supplier..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Filter className="w-3.5 h-3.5" />
                <span className="font-semibold">Status:</span>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-teal-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending (Awaiting Delivery)</option>
                <option value="RECEIVED">Received & Stocked</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-teal-500 max-w-[180px] truncate"
              >
                <option value="ALL">All Suppliers</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 ml-auto">
                <button
                  onClick={handleExportCSV}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1"
                  title="Export to CSV"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>CSV</span>
                </button>
                <button
                  onClick={handleExportPDF}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1"
                  title="Export to PDF"
                >
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 text-center text-slate-400 text-xs">Loading purchase orders...</div>
            ) : orders.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                No purchase orders found matching your search and filter criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">PO & Invoice</th>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4">Order Date</th>
                      <th className="py-3 px-4">Expected Delivery</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Total Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((po) => {
                      const isExpanded = expandedId === po.id;
                      return (
                        <React.Fragment key={po.id}>
                          <tr className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => toggleExpand(po.id)}
                                  className="text-slate-400 hover:text-slate-600"
                                  title="Expand items"
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <div>
                                  <button
                                    onClick={() => handleViewDetails(po)}
                                    className="font-mono font-bold text-navy-900 hover:text-teal-600 hover:underline block text-xs"
                                  >
                                    {po.orderNumber}
                                  </button>
                                  {po.invoiceNumber && (
                                    <span className="font-mono text-[10px] text-slate-400 block">
                                      Inv: {po.invoiceNumber}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-800">{po.supplier?.name}</div>
                              {po.supplier?.companyName && (
                                <div className="text-[10px] text-slate-400">{po.supplier.companyName}</div>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-500">
                              {new Date(po.orderDate).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-500">
                              {po.expectedDate ? new Date(po.expectedDate).toLocaleDateString() : '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px]">
                                {po.items?.length || 0} drugs
                              </span>
                            </td>
                            <td className="py-3 px-4 font-extrabold text-navy-950">
                              ${po.totalAmount.toFixed(2)}
                            </td>
                            <td className="py-3 px-4">
                              <Badge status={po.status} size="sm" />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleViewDetails(po)}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                                  title="View full invoice details"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {po.status !== 'RECEIVED' ? (
                                  <button
                                    onClick={() => setReceiveConfirm({ isOpen: true, order: po, loading: false })}
                                    className="px-2.5 py-1 rounded-lg bg-teal-600 text-white font-bold text-[11px] hover:bg-teal-700 transition-colors shadow-sm flex items-center gap-1"
                                  >
                                    <PackageCheck className="w-3.5 h-3.5" />
                                    <span>Receive Stock</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    <span>Stocked</span>
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>

                          {/* Quick Expanded Drawer */}
                          {isExpanded && (
                            <tr className="bg-slate-50/70 border-b border-slate-200">
                              <td colSpan={8} className="p-4 pl-10">
                                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <h5 className="font-bold text-xs text-navy-900">
                                      Line Items Breakdown ({po.items?.length || 0})
                                    </h5>
                                    {po.status === 'RECEIVED' && po.receivedDate && (
                                      <span className="text-[10px] text-emerald-600 font-medium">
                                        Received & added to stock on {new Date(po.receivedDate).toLocaleString()}
                                      </span>
                                    )}
                                  </div>
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left text-[11px] text-slate-600">
                                      <thead className="bg-slate-50 font-bold text-slate-700 uppercase">
                                        <tr>
                                          <th className="py-1.5 px-3">Medicine</th>
                                          <th className="py-1.5 px-3">Batch Info</th>
                                          <th className="py-1.5 px-3">Quantity</th>
                                          <th className="py-1.5 px-3">Unit Purchase Price</th>
                                          <th className="py-1.5 px-3 text-right">Subtotal</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {po.items?.map((it) => (
                                          <tr key={it.id}>
                                            <td className="py-1.5 px-3">
                                              <span className="font-semibold text-slate-800">
                                                {it.medicine?.name}
                                              </span>
                                              {it.medicine?.genericName && (
                                                <span className="text-[10px] text-slate-400 block">
                                                  {it.medicine.genericName}
                                                </span>
                                              )}
                                            </td>
                                            <td className="py-1.5 px-3 font-mono text-[10px] text-slate-500">
                                              {it.batchNumber || (it.batchId ? 'Assigned' : 'Auto-generated upon receipt')}
                                            </td>
                                            <td className="py-1.5 px-3 font-bold text-slate-700">
                                              {it.quantity} units
                                            </td>
                                            <td className="py-1.5 px-3 font-mono">
                                              ${it.unitPrice.toFixed(2)}
                                            </td>
                                            <td className="py-1.5 px-3 text-right font-bold text-navy-950">
                                              ${it.totalAmount.toFixed(2)}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  {po.notes && (
                                    <p className="text-[11px] text-slate-500 italic pt-1">
                                      <span className="font-semibold text-slate-600">Notes:</span> {po.notes}
                                    </p>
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
          </div>
        </>
      ) : (
        /* Purchase Reports & Financial Spend Analytics */
        <div className="space-y-6">
          {reportsLoading ? (
            <div className="py-16 text-center text-slate-400 text-xs">Loading financial reports...</div>
          ) : reportsData ? (
            <>
              {/* Reports KPI summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Total Procurement Spend
                  </div>
                  <div className="text-2xl font-extrabold text-navy-950">
                    ${reportsData.totalSpent?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{reportsData.totalOrders} total purchase orders</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-1">
                    Delivered & Stocked Spend
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-700">
                    ${reportsData.receivedOrders?.reduce((s, o) => s + (o.totalAmount || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-emerald-600 mt-1">{reportsData.receivedOrders?.length} completed orders</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider mb-1">
                    Pending Inbound Value
                  </div>
                  <div className="text-2xl font-extrabold text-amber-700">
                    ${reportsData.pendingOrders?.reduce((s, o) => s + (o.totalAmount || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-amber-600 mt-1">{reportsData.pendingOrders?.length} orders en route</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="text-[11px] font-bold text-teal-700 uppercase tracking-wider mb-1">
                    Active Suppliers
                  </div>
                  <div className="text-2xl font-extrabold text-teal-700">
                    {reportsData.topSuppliers?.length || 0}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">Vendor partners</div>
                </div>
              </div>

              {/* Top Suppliers by Expenditure */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-teal-600" />
                      <span>Spend by Supplier Partner</span>
                    </h3>
                    <span className="text-[11px] text-slate-400 font-medium">Ranked by volume</span>
                  </div>

                  {reportsData.topSuppliers && reportsData.topSuppliers.length > 0 ? (
                    <div className="space-y-3">
                      {reportsData.topSuppliers.map((sup, idx) => {
                        const pct = reportsData.totalSpent > 0 ? (sup.amount / reportsData.totalSpent) * 100 : 0;
                        return (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-800">{sup.name}</span>
                              <span className="font-extrabold text-navy-950">
                                ${sup.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ({pct.toFixed(1)}%)
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-teal-600 rounded-full transition-all duration-500"
                                style={{ width: `${Math.min(pct, 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-slate-400 text-xs">No vendor expenditure recorded yet</div>
                  )}
                </div>

                {/* Purchase Order Status Distribution */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-teal-600" />
                      <span>Procurement Pipeline Status</span>
                    </h3>
                  </div>

                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-emerald-600" />
                        <div>
                          <div className="font-bold text-xs text-emerald-900">Received & Stocked</div>
                          <div className="text-[10px] text-emerald-700">Processed into inventory and active on shelves</div>
                        </div>
                      </div>
                      <span className="text-lg font-extrabold text-emerald-800">
                        {reportsData.receivedOrders?.length || 0}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-100">
                      <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-amber-600" />
                        <div>
                          <div className="font-bold text-xs text-amber-900">Pending Deliveries</div>
                          <div className="text-[10px] text-amber-700">Awaiting supplier delivery & physical intake</div>
                        </div>
                      </div>
                      <span className="text-lg font-extrabold text-amber-800">
                        {reportsData.pendingOrders?.length || 0}
                      </span>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        onClick={handleExportPDF}
                        className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <FileText className="w-3.5 h-3.5 text-teal-400" />
                        <span>Download Full Financial PDF Report</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-16 text-center text-slate-400 text-xs">No reports data available.</div>
          )}
        </div>
      )}

      {/* New Purchase Order Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Issue New Inbound Purchase Order"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Supplier Vendor <span className="text-rose-500">*</span>
              </label>
              <select
                value={poForm.supplierId}
                onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
                required
              >
                <option value="">Select Supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.companyName ? `(${s.companyName})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                value={poForm.invoiceNumber}
                onChange={(e) => setPoForm({ ...poForm, invoiceNumber: e.target.value })}
                placeholder="e.g., INV-2026-4821"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Order Date</label>
                <input
                  type="date"
                  value={poForm.orderDate}
                  onChange={(e) => setPoForm({ ...poForm, orderDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Expected Delivery</label>
                <input
                  type="date"
                  value={poForm.expectedDate}
                  onChange={(e) => setPoForm({ ...poForm, expectedDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Line items builder */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-[11px] font-bold text-navy-950 uppercase">
                  Order Line Items ({poForm.items.length})
                </label>
                <p className="text-[10px] text-slate-400">
                  Select medicines and specify batch assignment or new batch generation
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="text-xs text-teal-600 font-bold hover:text-teal-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Medicine</span>
              </button>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {poForm.items.map((row, idx) => {
                const medBatches = batches.filter((b) => b.medicineId === row.medicineId);

                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600">Line #{idx + 1}</span>
                      {poForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(idx)}
                          className="text-rose-500 hover:text-rose-700 text-xs font-bold"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-12 md:col-span-5">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Medicine</label>
                        <select
                          value={row.medicineId}
                          onChange={(e) => handleItemChange(idx, 'medicineId', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                          required
                        >
                          <option value="">Select Medicine</option>
                          {medicines.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.genericName || 'Standard'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-6 md:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Batch Mode</label>
                        <select
                          value={row.batchMode}
                          onChange={(e) => handleItemChange(idx, 'batchMode', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        >
                          <option value="new">Generate New Batch</option>
                          <option value="existing" disabled={medBatches.length === 0}>
                            Add to Existing Batch {medBatches.length === 0 ? '(None found)' : ''}
                          </option>
                        </select>
                      </div>

                      <div className="col-span-6 md:col-span-4">
                        {row.batchMode === 'existing' ? (
                          <>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Select Existing Batch</label>
                            <select
                              value={row.batchId}
                              onChange={(e) => handleItemChange(idx, 'batchId', e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-mono"
                            >
                              {medBatches.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.batchNumber} (Curr: {b.currentQuantity})
                                </option>
                              ))}
                            </select>
                          </>
                        ) : (
                          <>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">New Batch Number</label>
                            <input
                              type="text"
                              value={row.batchNumber}
                              onChange={(e) => handleItemChange(idx, 'batchNumber', e.target.value)}
                              placeholder="e.g. BAT-2026-01"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                            />
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-4 md:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Quantity (Units)</label>
                        <input
                          type="number"
                          min="1"
                          value={row.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
                          required
                        />
                      </div>

                      <div className="col-span-4 md:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Purchase Price ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={row.unitPrice}
                          onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                          required
                        />
                      </div>

                      <div className="col-span-4 md:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Expiry Date</label>
                        <input
                          type="date"
                          value={row.expiryDate}
                          onChange={(e) => handleItemChange(idx, 'expiryDate', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div className="col-span-12 md:col-span-3 flex flex-col justify-end">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block uppercase">Subtotal</span>
                          <span className="font-extrabold text-navy-950 text-xs">
                            ${((parseFloat(row.quantity) || 0) * (parseFloat(row.unitPrice) || 0)).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total calculation banner */}
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-between">
              <span className="text-xs font-bold text-teal-900">Total Purchase Commitment</span>
              <span className="text-base font-extrabold text-teal-800">
                ${calculateFormTotal().toFixed(2)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Order Notes</label>
            <input
              type="text"
              value={poForm.notes}
              onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
              placeholder="e.g., Temperature-controlled shipment requested, check tamper seal..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="pt-3 border-t flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50 flex items-center gap-1.5 shadow-md"
            >
              <Truck className="w-4 h-4 text-teal-400" />
              <span>{formLoading ? 'Submitting...' : 'Dispatch Purchase Order'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* View Purchase Order Details Modal */}
      {selectedOrder && (
        <Modal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          title={`Purchase Order Details – ${selectedOrder.orderNumber}`}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-4">
            {/* Header info */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">PO Number</span>
                <span className="font-mono font-bold text-navy-950">{selectedOrder.orderNumber}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Invoice Number</span>
                <span className="font-mono font-semibold text-slate-700">{selectedOrder.invoiceNumber || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Status</span>
                <Badge status={selectedOrder.status} size="sm" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Amount</span>
                <span className="font-extrabold text-navy-950 text-sm">${selectedOrder.totalAmount?.toFixed(2)}</span>
              </div>
            </div>

            {/* Supplier and Pharmacy details */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-100 bg-white">
                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Supplier</span>
                <div className="font-bold text-slate-800">{selectedOrder.supplier?.name}</div>
                {selectedOrder.supplier?.companyName && (
                  <div className="text-slate-500">{selectedOrder.supplier.companyName}</div>
                )}
                <div className="text-slate-400 text-[11px] mt-1">{selectedOrder.supplier?.phone || selectedOrder.supplier?.email || ''}</div>
              </div>

              <div className="p-3 rounded-xl border border-slate-100 bg-white">
                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Delivery & Dates</span>
                <div className="text-slate-600">
                  <span className="font-semibold">Ordered:</span> {new Date(selectedOrder.orderDate).toLocaleDateString()}
                </div>
                {selectedOrder.expectedDate && (
                  <div className="text-slate-600">
                    <span className="font-semibold">Expected:</span> {new Date(selectedOrder.expectedDate).toLocaleDateString()}
                  </div>
                )}
                {selectedOrder.receivedDate && (
                  <div className="text-emerald-700 font-semibold mt-1">
                    Received on {new Date(selectedOrder.receivedDate).toLocaleString()}
                  </div>
                )}
              </div>
            </div>

            {/* Line items table */}
            <div>
              <h5 className="font-bold text-xs text-navy-950 uppercase mb-2">Itemized Medicines</h5>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Medicine</th>
                      <th className="py-2 px-3">Batch Number</th>
                      <th className="py-2 px-3">Quantity</th>
                      <th className="py-2 px-3">Unit Price</th>
                      <th className="py-2 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedOrder.items?.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2 px-3">
                          <span className="font-semibold text-slate-800">{it.medicine?.name}</span>
                          {it.medicine?.genericName && (
                            <span className="text-[10px] text-slate-400 block">{it.medicine.genericName}</span>
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                          {it.batchNumber || (it.batchId ? 'Assigned' : 'Auto-generated')}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-800">{it.quantity} units</td>
                        <td className="py-2 px-3 font-mono">${it.unitPrice?.toFixed(2)}</td>
                        <td className="py-2 px-3 text-right font-extrabold text-navy-950">
                          ${it.totalAmount?.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                <span className="font-bold text-slate-700">Notes: </span>
                {selectedOrder.notes}
              </div>
            )}

            {/* Actions */}
            <div className="pt-3 border-t flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>

              {selectedOrder.status !== 'RECEIVED' && (
                <button
                  type="button"
                  onClick={() => setReceiveConfirm({ isOpen: true, order: selectedOrder, loading: false })}
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-colors shadow-sm flex items-center gap-1.5"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>Receive & Stock into Inventory</span>
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Confirm PO Receipt Modal */}
      <ConfirmModal
        isOpen={receiveConfirm.isOpen}
        loading={receiveConfirm.loading}
        title="Confirm Inbound Inventory Receipt"
        message={`Confirming receipt for Purchase Order "${receiveConfirm.order?.orderNumber}" will atomically increment medicine batch lots in active dispensary inventory, log an audited INBOUND stock transaction, and mark the order as RECEIVED.`}
        confirmText="Confirm & Receive Stock"
        cancelText="Cancel"
        variant="primary"
        icon={PackageCheck}
        onClose={() => setReceiveConfirm({ isOpen: false, order: null, loading: false })}
        onConfirm={confirmReceiveOrder}
      />
    </div>
  );
}
