import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ShoppingCart,
  Plus,
  Truck,
  ArrowRight,
  CheckCircle2,
  Package,
  Bell,
  History,
  ArrowDownRight,
  ArrowUpRight,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function LowStock() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('DEPLETED'); // 'DEPLETED' | 'TRANSACTIONS'
  const [txTypeFilter, setTxTypeFilter] = useState('ALL');

  // Quick PO Modal
  const [isPoModalOpen, setIsPoModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [poForm, setPoForm] = useState({
    supplierId: '',
    quantity: '100',
    unitPrice: '10.00',
    notes: 'Urgent low stock replenishment',
  });
  const [poError, setPoError] = useState('');
  const [poLoading, setPoLoading] = useState(false);
  const [poSuccess, setPoSuccess] = useState(false);

  // Alert generation
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    fetchLowStock();
    fetchSuppliers();
  }, []);

  useEffect(() => {
    if (activeTab === 'TRANSACTIONS') {
      fetchTransactions();
    }
  }, [activeTab, txTypeFilter]);

  const fetchLowStock = async () => {
    try {
      setLoading(true);
      const res = await api.get('/inventory/low-stock');
      if (res.data.success) {
        setItems(res.data.items || res.data.lowStockItems || []);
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

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/inventory/stock-transactions', {
        params: { type: txTypeFilter !== 'ALL' ? txTypeFilter : undefined, limit: 100 },
      });
      if (res.data.success) {
        setTransactions(res.data.transactions || []);
      }
    } catch (e) {}
  };

  const handleGenerateAlerts = async () => {
    setAlertLoading(true);
    setAlertMessage('');
    try {
      const res = await api.post('/inventory/low-stock/alerts');
      if (res.data.success) {
        setAlertMessage(res.data.message);
        setTimeout(() => setAlertMessage(''), 5000);
      }
    } catch (err) {
      setAlertMessage(err.response?.data?.message || 'Failed to trigger stock alerts');
    } finally {
      setAlertLoading(false);
    }
  };

  const handleOpenPO = (item) => {
    setSelectedItem(item);
    setPoForm({
      supplierId: suppliers.length > 0 ? suppliers[0].id : '',
      quantity: String(item.deficit > 0 ? item.deficit + 50 : 100),
      unitPrice: String(item.unitPrice || '10.00'),
      notes: `Replenishment order for ${item.name}. Available stock: ${item.availableStock ?? item.currentStock} units (Threshold: ${item.reorderThreshold}).`,
    });
    setPoError('');
    setPoSuccess(false);
    setIsPoModalOpen(true);
  };

  const handlePoSubmit = async (e) => {
    e.preventDefault();
    setPoError('');
    setPoLoading(true);

    try {
      const payload = {
        supplierId: poForm.supplierId,
        expectedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        notes: poForm.notes,
        items: [
          {
            medicineId: selectedItem.id,
            quantity: parseInt(poForm.quantity, 10),
            unitPrice: parseFloat(poForm.unitPrice),
          },
        ],
      };

      const res = await api.post('/inventory/purchase-orders', payload);
      if (res.data.success) {
        setPoSuccess(true);
        toast.success(`Replenishment order for ${selectedItem.name} placed`);
        setTimeout(() => {
          setIsPoModalOpen(false);
          fetchLowStock();
        }, 1200);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to generate purchase order';
      setPoError(msg);
      toast.error(msg);
    } finally {
      setPoLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Low Stock & Inventory Control</h1>
          <p className="text-xs text-slate-500">
            Real-time threshold surveillance, out-of-stock detection, and stock transaction audit ledger
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerateAlerts}
            disabled={alertLoading}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all shadow-sm flex items-center gap-1.5"
            title="Scan low stock and notify without duplicate alerts"
          >
            <Bell className="w-3.5 h-3.5 text-rose-500" />
            <span>{alertLoading ? 'Scanning...' : 'Trigger Safety Alerts'}</span>
          </button>
        </div>
      </div>

      {alertMessage && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center justify-between">
          <span>{alertMessage}</span>
          <button onClick={() => setAlertMessage('')} className="font-bold text-teal-700 text-xs">Dismiss</button>
        </div>
      )}

      {/* Tabs: Depleted vs Transaction History */}
      <div className="flex items-center gap-4 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('DEPLETED')}
          className={`pb-3 text-xs font-bold transition-all ${
            activeTab === 'DEPLETED'
              ? 'text-navy-950 border-b-2 border-teal-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Depleted & Low Stock Items ({items.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('TRANSACTIONS')}
          className={`pb-3 text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'TRANSACTIONS'
              ? 'text-navy-950 border-b-2 border-teal-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5 text-teal-600" />
          <span>Stock Movement Ledger (History)</span>
        </button>
      </div>

      {/* VIEW 1: DEPLETED & LOW STOCK MEDICINES */}
      {activeTab === 'DEPLETED' && (
        <div className="saas-table-container">
          {loading ? (
            <TableSkeleton rows={5} cols={7} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All Inventory Levels Healthy"
              description="No medicines are currently operating below safety threshold. All dispensaries are fully stocked."
              className="m-6"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th className="py-3 px-4">Medicine Name</th>
                    <th className="py-3 px-4">Therapeutic Class</th>
                    <th className="py-3 px-4">Available Stock</th>
                    <th className="py-3 px-4">Safety Threshold</th>
                    <th className="py-3 px-4">Deficit Units</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Quick Replenish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it) => {
                    const currentUnits = it.availableStock !== undefined ? it.availableStock : (it.currentStock || 0);
                    const isOut = currentUnits === 0;

                    return (
                      <tr key={it.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{it.name}</p>
                          <p className="text-[11px] text-slate-400 italic">{it.genericName}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">{it.category?.name}</td>
                        <td className="py-3 px-4">
                          <span className={`font-extrabold text-sm ${isOut ? 'text-rose-700' : 'text-amber-600'}`}>
                            {currentUnits}
                          </span>
                          <span className="text-slate-400 text-[10px] ml-1">units</span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-700">{it.reorderThreshold} units</td>
                        <td className="py-3 px-4 font-bold text-rose-700">-{it.deficit} units</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            isOut ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {isOut ? 'OUT OF STOCK' : 'LOW STOCK'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleOpenPO(it)}
                            className="px-3 py-1.5 rounded-xl bg-navy-900 text-white font-bold text-[11px] hover:bg-navy-800 transition-all shadow-sm flex items-center gap-1.5 ml-auto"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 text-teal-400" />
                            <span>Create PO</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: STOCK MOVEMENT TRANSACTION HISTORY */}
      {activeTab === 'TRANSACTIONS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200/90 p-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-600">Filter Type:</span>
              {['ALL', 'INBOUND', 'DISPENSED', 'ADJUSTMENT', 'DISPOSAL'].map((tp) => (
                <button
                  key={tp}
                  onClick={() => setTxTypeFilter(tp)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    txTypeFilter === tp
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tp}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400">Latest 100 Transactions</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            {transactions.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">No transactions found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Transaction Type</th>
                      <th className="py-3 px-4">Medicine & Strength</th>
                      <th className="py-3 px-4">Batch #</th>
                      <th className="py-3 px-4">Quantity Delta</th>
                      <th className="py-3 px-4">Stock Ledger (Before &rarr; After)</th>
                      <th className="py-3 px-4">Reason / Reference</th>
                      <th className="py-3 px-4">Staff</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => {
                      const isPositive = tx.quantity > 0;
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              tx.type === 'INBOUND'
                                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                                : tx.type === 'DISPOSAL'
                                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                : tx.type === 'DISPENSED'
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : 'bg-slate-100 text-slate-800 border border-slate-200'
                            }`}>
                              {tx.type}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {tx.medicine?.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700">
                            {tx.batch?.batchNumber || 'N/A'}
                          </td>
                          <td className="py-3 px-4 font-extrabold">
                            <span className={isPositive ? 'text-teal-600 flex items-center' : 'text-rose-600 flex items-center'}>
                              {isPositive ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
                              {isPositive ? `+${tx.quantity}` : tx.quantity}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                            {tx.previousQuantity} &rarr; <span className="font-bold text-slate-900">{tx.newQuantity} units</span>
                          </td>
                          <td className="py-3 px-4 max-w-xs text-[11px]">
                            <p className="text-slate-800 font-medium truncate">{tx.reason || 'Operational adjustment'}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{tx.referenceNumber}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-600 text-[11px]">
                            {tx.user?.name || 'System Admin'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick PO Modal */}
      <Modal
        isOpen={isPoModalOpen}
        onClose={() => setIsPoModalOpen(false)}
        title={`Generate Purchase Order for ${selectedItem?.name}`}
      >
        <form onSubmit={handlePoSubmit} className="space-y-4">
          {poError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {poError}
            </div>
          )}

          {poSuccess && (
            <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
              Purchase order dispatched successfully to supplier!
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            <p><strong>Medicine:</strong> {selectedItem?.name} ({selectedItem?.genericName})</p>
            <p><strong>Deficit below safety threshold:</strong> <span className="text-rose-600 font-bold">{selectedItem?.deficit} units</span></p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Select Supplier *</label>
            <select
              required
              value={poForm.supplierId}
              onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.paymentTerms || 'Standard Terms'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Replenishment Quantity *</label>
              <input
                type="number"
                min="1"
                required
                value={poForm.quantity}
                onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Contract Unit Price ($) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={poForm.unitPrice}
                onChange={(e) => setPoForm({ ...poForm, unitPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Purchase Order Notes</label>
            <textarea
              rows={2}
              value={poForm.notes}
              onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsPoModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={poLoading}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 disabled:opacity-50"
            >
              {poLoading ? 'Dispatching...' : 'Dispatch Purchase Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
