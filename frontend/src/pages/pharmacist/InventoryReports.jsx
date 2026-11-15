import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Printer,
  Layers,
  DollarSign,
  Package,
  Calendar,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { exportToPDF, exportToCSV } from '../../utils/exportUtils';

export default function InventoryReports() {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('FORMULARY'); // 'FORMULARY' | 'BATCHES' | 'DISPOSALS'

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/inventory/reports-data');
      if (res.data.success) {
        setReportData(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const medicines = reportData?.medicines || [];
  const batches = reportData?.batches || [];
  const disposals = reportData?.disposals || [];

  const handleExportPDF = () => {
    if (activeTab === 'FORMULARY') {
      const columns = ['Medicine', 'Generic', 'Formulary Class', 'Available Stock', 'Unit Price ($)', 'Valuation ($)'];
      const rows = medicines.map((m) => {
        const units = (m.batches || []).reduce((sum, b) => sum + b.currentQuantity, 0);
        return [
          m.name,
          m.genericName,
          m.category?.name || 'Standard',
          units.toString(),
          `$${Number(m.unitPrice).toFixed(2)}`,
          `$${(units * Number(m.unitPrice)).toFixed(2)}`,
        ];
      });

      exportToPDF({
        title: 'Dispensary Formulary Valuation Audit',
        columns,
        rows,
        fileName: 'Dispensary_Valuation_Report.pdf',
      });
    } else if (activeTab === 'BATCHES') {
      const columns = ['Batch #', 'Medicine', 'Expiry Date', 'Days Left', 'Stock', 'Unit Cost', 'Valuation ($)', 'Status'];
      const rows = batches.map((b) => {
        const exp = new Date(b.expiryDate);
        const diff = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
        const val = (b.currentQuantity * (b.purchasePrice || b.unitCost || 0)).toFixed(2);
        return [
          b.batchNumber,
          b.medicine?.name || 'Unknown',
          exp.toLocaleDateString(),
          diff < 0 ? 'EXPIRED' : `${diff}d`,
          b.currentQuantity.toString(),
          `$${Number(b.purchasePrice || b.unitCost || 0).toFixed(2)}`,
          `$${val}`,
          b.status,
        ];
      });

      exportToPDF({
        title: 'Batch-wise Expiration & Inventory Audit',
        columns,
        rows,
        fileName: 'Batch_Wise_Inventory_Report.pdf',
      });
    } else {
      const columns = ['Certificate #', 'Medicine', 'Batch #', 'Quantity', 'Reason', 'Disposal Method', 'Date'];
      const rows = disposals.map((d) => [
        d.certificateNumber,
        d.medicineName,
        d.batchNumber,
        d.quantity.toString(),
        d.reason,
        d.disposalMethod,
        new Date(d.disposalDate).toLocaleDateString(),
      ]);

      exportToPDF({
        title: 'Biomedical Pharmaceutical Disposal Registry',
        columns,
        rows,
        fileName: 'Pharmaceutical_Disposal_Report.pdf',
      });
    }
  };

  const handleExportCSV = () => {
    if (activeTab === 'FORMULARY') {
      const flat = medicines.map((m) => {
        const units = (m.batches || []).reduce((sum, b) => sum + b.currentQuantity, 0);
        return {
          Name: m.name,
          Generic: m.genericName,
          Category: m.category?.name || '',
          AvailableUnits: units,
          UnitPrice: m.unitPrice,
          TotalValuation: units * m.unitPrice,
        };
      });
      exportToCSV(flat, 'Dispensary_Formulary_Audit.csv');
    } else if (activeTab === 'BATCHES') {
      const flat = batches.map((b) => {
        const exp = new Date(b.expiryDate);
        const diff = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
        return {
          BatchNumber: b.batchNumber,
          Medicine: b.medicine?.name || '',
          Generic: b.medicine?.genericName || '',
          ExpiryDate: exp.toISOString().split('T')[0],
          DaysRemaining: diff,
          Quantity: b.currentQuantity,
          UnitCost: b.purchasePrice || b.unitCost,
          Valuation: b.currentQuantity * (b.purchasePrice || b.unitCost || 0),
          Status: b.status,
        };
      });
      exportToCSV(flat, 'Batch_Wise_Inventory_Audit.csv');
    } else {
      const flat = disposals.map((d) => ({
        CertificateNumber: d.certificateNumber,
        Medicine: d.medicineName,
        BatchNumber: d.batchNumber,
        Quantity: d.quantity,
        Reason: d.reason,
        DisposalMethod: d.disposalMethod,
        DisposalDate: new Date(d.disposalDate).toISOString().split('T')[0],
        Witness: d.witnessName,
      }));
      exportToCSV(flat, 'Disposal_Certificates_Audit.csv');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Dispensary Inventory Reports</h1>
          <p className="text-xs text-slate-500">Official valuation snapshots, batch lot balances, and financial depreciation</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportPDF}
            className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <FileText className="w-4 h-4 text-teal-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Valuation summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Active Inventory Valuation</span>
          <div className="text-2xl font-extrabold text-navy-950 mt-1">${reportData?.totalValuation || 0}</div>
          <p className="text-xs text-slate-400 mt-0.5">Dispensary shelf stock asset value</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Expired At-Risk Valuation</span>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">${reportData?.expiredValuation || 0}</div>
          <p className="text-xs text-slate-400 mt-0.5">Value of expired / quarantined stock</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Active Catalog SKUs</span>
          <div className="text-2xl font-extrabold text-teal-700 mt-1">{medicines.length}</div>
          <p className="text-xs text-slate-400 mt-0.5">Medicines in formulary</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Monitored Batches</span>
          <div className="text-2xl font-extrabold text-blue-700 mt-1">{batches.length}</div>
          <p className="text-xs text-slate-400 mt-0.5">Active expiration cohorts</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('FORMULARY')}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'FORMULARY'
              ? 'border-navy-900 text-navy-950'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Formulary Stock Valuation</span>
        </button>
        <button
          onClick={() => setActiveTab('BATCHES')}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'BATCHES'
              ? 'border-navy-900 text-navy-950'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Batch-wise Expiration & Audit ({batches.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('DISPOSALS')}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'DISPOSALS'
              ? 'border-navy-900 text-navy-950'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          <span>Disposal Audit Ledger ({disposals.length})</span>
        </button>
      </div>

      {/* Tables Content */}
      <div className="saas-table-container">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : activeTab === 'FORMULARY' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Medicine</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Form & Strength</th>
                  <th className="py-3 px-4">Current Stock</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4 text-right">Total Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((m) => {
                  const units = (m.batches || []).reduce((sum, b) => sum + b.currentQuantity, 0);
                  const total = units * m.unitPrice;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{m.name}</p>
                        <p className="text-[11px] text-slate-400 italic">{m.genericName}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{m.category?.name || 'Standard'}</td>
                      <td className="py-3 px-4">{m.dosageForm} ({m.strength})</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{units} units</td>
                      <td className="py-3 px-4">${Number(m.unitPrice).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-navy-950">${total.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'BATCHES' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Batch Number</th>
                  <th className="py-3 px-4">Medicine & Form</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Shelf Days</th>
                  <th className="py-3 px-4">Stock Units</th>
                  <th className="py-3 px-4">Unit Cost</th>
                  <th className="py-3 px-4">Batch Valuation</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => {
                  const exp = new Date(b.expiryDate);
                  const diff = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
                  const cost = b.purchasePrice || b.unitCost || 0;
                  const val = b.currentQuantity * cost;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{b.batchNumber}</td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{b.medicine?.name}</p>
                        <p className="text-[11px] text-slate-400">{b.medicine?.dosageForm} ({b.medicine?.strength})</p>
                      </td>
                      <td className="py-3 px-4 font-mono">{exp.toLocaleDateString()}</td>
                      <td className="py-3 px-4">
                        <span className={`font-bold ${
                          diff < 0 ? 'text-rose-600' : diff <= 30 ? 'text-amber-600' : 'text-slate-700'
                        }`}>
                          {diff < 0 ? 'EXPIRED' : `${diff} days`}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{b.currentQuantity} units</td>
                      <td className="py-3 px-4">${Number(cost).toFixed(2)}</td>
                      <td className="py-3 px-4 font-bold text-navy-950">${val.toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <Badge status={b.status} size="sm" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Certificate #</th>
                  <th className="py-3 px-4">Medicine & Generic</th>
                  <th className="py-3 px-4">Batch Lot</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Destruction Method</th>
                  <th className="py-3 px-4">Disposal Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {disposals.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-bold text-teal-700">{d.certificateNumber}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{d.medicineName}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{d.batchNumber}</td>
                    <td className="py-3 px-4 font-bold text-rose-600">{d.quantity} units</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                        {d.reason}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-medium">{d.disposalMethod}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {new Date(d.disposalDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
