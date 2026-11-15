import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Layers,
  CheckCircle,
  Clock,
  Trash2,
  DollarSign,
  Filter,
  Search,
  RefreshCw,
  Building2,
  Users,
  Pill,
  Truck,
  ShoppingCart,
  AlertTriangle,
  Activity,
  FileCheck2,
} from 'lucide-react';
import api from '../../api/axios';
import { exportToPDF, exportToCSV } from '../../utils/exportUtils';
import Badge from '../../components/common/Badge';

export default function AdminReports() {
  const [activeReport, setActiveReport] = useState('inventory');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedPharmacy, setSelectedPharmacy] = useState('ALL');
  const [selectedSupplier, setSelectedSupplier] = useState('ALL');
  const [selectedExpiryStatus, setSelectedExpiryStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Dropdown reference lists
  const [categories, setCategories] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 20;

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    fetchReport();
  }, [
    activeReport,
    startDate,
    endDate,
    selectedCategory,
    selectedPharmacy,
    selectedSupplier,
    selectedExpiryStatus,
  ]);

  const fetchMetadata = async () => {
    try {
      const [catRes, pharmRes, supRes] = await Promise.all([
        api.get('/admin/categories'),
        api.get('/admin/pharmacies'),
        api.get('/inventory/suppliers'),
      ]);
      if (catRes.data.success) setCategories(catRes.data.categories || []);
      if (pharmRes.data.success) setPharmacies(pharmRes.data.pharmacies || []);
      if (supRes.data.success) setSuppliers(supRes.data.suppliers || []);
    } catch (e) {
      console.warn('Failed to load filter metadata:', e);
    }
  };

  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (selectedCategory !== 'ALL') params.append('categoryId', selectedCategory);
      if (selectedPharmacy !== 'ALL') params.append('pharmacyId', selectedPharmacy);
      if (selectedSupplier !== 'ALL') params.append('supplierId', selectedSupplier);
      if (selectedExpiryStatus !== 'ALL') params.append('expiryStatus', selectedExpiryStatus);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const res = await api.get(`/admin/reports/${activeReport}?${params.toString()}`);
      if (res.data.success) {
        setReportData(res.data);
      }
    } catch (err) {
      console.error('Failed to load report data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const rows = reportData?.rows || [];
  const summary = reportData?.summary || {};
  const reportTitle = reportData?.title || 'Report';

  // 10 Reports Definitions
  const REPORT_TYPES = [
    { id: 'inventory', label: '1. Medicine Inventory', icon: Pill },
    { id: 'batches', label: '2. Batch Report', icon: Layers },
    { id: 'expired', label: '3. Expired Medicines', icon: Clock },
    { id: 'expiring', label: '4. Expiring Medicines', icon: AlertTriangle },
    { id: 'low-stock', label: '5. Low Stock Report', icon: AlertTriangle },
    { id: 'suppliers', label: '6. Supplier Report', icon: Truck },
    { id: 'purchases', label: '7. Purchase Report', icon: ShoppingCart },
    { id: 'disposals', label: '8. Disposal Report', icon: Trash2 },
    { id: 'monthly-stock', label: '9. Monthly Stock Report', icon: Activity },
    { id: 'user-activity', label: '10. User Activity Report', icon: Users },
  ];

  // Configure Columns dynamically based on active report
  const getReportColumns = () => {
    switch (activeReport) {
      case 'inventory':
        return [
          { key: 'medicineName', label: 'Medicine Name' },
          { key: 'genericName', label: 'Generic Name' },
          { key: 'category', label: 'Category' },
          { key: 'stockUnits', label: 'Stock Units' },
          { key: 'minStockLevel', label: 'Min Level' },
          { key: 'unitPrice', label: 'Unit Price ($)' },
          { key: 'valuation', label: 'Valuation ($)' },
          { key: 'requiresPrescription', label: 'Rx Required' },
        ];
      case 'batches':
        return [
          { key: 'batchNumber', label: 'Batch #' },
          { key: 'medicineName', label: 'Medicine' },
          { key: 'pharmacy', label: 'Pharmacy' },
          { key: 'supplier', label: 'Supplier' },
          { key: 'expiryDate', label: 'Expiry Date' },
          { key: 'daysRemaining', label: 'Days Left' },
          { key: 'currentQuantity', label: 'Quantity' },
          { key: 'valuation', label: 'Valuation ($)' },
          { key: 'status', label: 'Status' },
        ];
      case 'expired':
        return [
          { key: 'batchNumber', label: 'Batch #' },
          { key: 'medicineName', label: 'Medicine' },
          { key: 'pharmacy', label: 'Pharmacy' },
          { key: 'supplier', label: 'Supplier' },
          { key: 'expiryDate', label: 'Expired On' },
          { key: 'expiredQuantity', label: 'Expired Units' },
          { key: 'lossValuation', label: 'Loss Value ($)' },
          { key: 'status', label: 'Status' },
        ];
      case 'expiring':
        return [
          { key: 'batchNumber', label: 'Batch #' },
          { key: 'medicineName', label: 'Medicine' },
          { key: 'pharmacy', label: 'Pharmacy' },
          { key: 'expiryDate', label: 'Expiry Date' },
          { key: 'daysRemaining', label: 'Days Left' },
          { key: 'riskLevel', label: 'Risk Level' },
          { key: 'quantity', label: 'Units at Risk' },
          { key: 'valuationAtRisk', label: 'Value ($)' },
        ];
      case 'low-stock':
        return [
          { key: 'medicineName', label: 'Medicine' },
          { key: 'genericName', label: 'Generic' },
          { key: 'category', label: 'Category' },
          { key: 'currentUnits', label: 'Current Units' },
          { key: 'minStockThreshold', label: 'Min Threshold' },
          { key: 'deficit', label: 'Deficit' },
          { key: 'recommendedOrder', label: 'Suggested Order' },
          { key: 'stockStatus', label: 'Status' },
        ];
      case 'suppliers':
        return [
          { key: 'supplierName', label: 'Supplier Name' },
          { key: 'companyName', label: 'Company' },
          { key: 'contactPerson', label: 'Contact' },
          { key: 'phone', label: 'Phone' },
          { key: 'email', label: 'Email' },
          { key: 'rating', label: 'Rating' },
          { key: 'totalOrders', label: 'PO Count' },
          { key: 'totalSpend', label: 'Total Spend ($)' },
          { key: 'status', label: 'Status' },
        ];
      case 'purchases':
        return [
          { key: 'orderNumber', label: 'PO #' },
          { key: 'invoiceNumber', label: 'Invoice #' },
          { key: 'supplier', label: 'Supplier' },
          { key: 'pharmacy', label: 'Pharmacy' },
          { key: 'orderDate', label: 'Order Date' },
          { key: 'expectedDate', label: 'Expected Date' },
          { key: 'itemsCount', label: 'Items' },
          { key: 'totalAmount', label: 'Total ($)' },
          { key: 'status', label: 'Status' },
        ];
      case 'disposals':
        return [
          { key: 'certificateNumber', label: 'Cert #' },
          { key: 'medicineName', label: 'Medicine' },
          { key: 'batchNumber', label: 'Batch #' },
          { key: 'quantity', label: 'Destroyed Qty' },
          { key: 'reason', label: 'Reason' },
          { key: 'disposalMethod', label: 'Method' },
          { key: 'witnessName', label: 'Witness' },
          { key: 'pharmacist', label: 'Pharmacist' },
          { key: 'disposalDate', label: 'Date' },
        ];
      case 'monthly-stock':
        return [
          { key: 'date', label: 'Date & Time' },
          { key: 'type', label: 'Type' },
          { key: 'medicineName', label: 'Medicine' },
          { key: 'batchNumber', label: 'Batch #' },
          { key: 'quantityChange', label: 'Change' },
          { key: 'previousQty', label: 'Previous' },
          { key: 'newQty', label: 'Balance' },
          { key: 'reason', label: 'Reason' },
          { key: 'referenceNumber', label: 'Ref #' },
        ];
      case 'user-activity':
        return [
          { key: 'timestamp', label: 'Timestamp' },
          { key: 'userName', label: 'User' },
          { key: 'userRole', label: 'Role' },
          { key: 'module', label: 'Module' },
          { key: 'action', label: 'Action' },
          { key: 'details', label: 'Details' },
          { key: 'ipAddress', label: 'IP Address' },
        ];
      default:
        return [];
    }
  };

  const columns = getReportColumns();

  // Export handlers
  const handleExportPDF = () => {
    if (rows.length === 0) return;
    const colLabels = columns.map((c) => c.label);
    const tableRows = rows.map((r) =>
      columns.map((c) => (r[c.key] !== undefined && r[c.key] !== null ? String(r[c.key]) : ''))
    );
    exportToPDF({
      title: reportTitle,
      subtitle: `MEDTRACK AI Compliance Audit | Filtered: ${reportData?.count || 0} records`,
      columns: colLabels,
      rows: tableRows,
      fileName: `${activeReport}-report-${new Date().toISOString().split('T')[0]}.pdf`,
    });
  };

  const handleExportCSV = () => {
    if (rows.length === 0) return;
    exportToCSV(rows, `${activeReport}-report-${new Date().toISOString().split('T')[0]}.csv`);
  };

  // Pagination slice
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = rows.slice(indexOfFirstRow, indexOfLastRow);
  const totalPages = Math.ceil(rows.length / rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-600" />
            <span>Comprehensive Enterprise Healthcare Reports</span>
          </h1>
          <p className="text-xs text-slate-500">
            Export certified audit reports for regulatory compliance, dispensary inventory valuation, and waste destruction
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportPDF}
            disabled={rows.length === 0}
            className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={rows.length === 0}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <FileText className="w-4 h-4 text-teal-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 10 Report Category Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {REPORT_TYPES.map((rep) => {
            const Icon = rep.icon;
            const isActive = activeReport === rep.id;
            return (
              <button
                key={rep.id}
                onClick={() => setActiveReport(rep.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{rep.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Comprehensive Filter Bar (Start/End Date, Category, Pharmacy, Supplier, Expiry, Search) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-teal-600" />
          <span>Advanced Multi-Dimensional Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Medicine Category */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Pharmacy */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pharmacy</label>
            <select
              value={selectedPharmacy}
              onChange={(e) => setSelectedPharmacy(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Pharmacies</option>
              {pharmacies.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Supplier */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Supplier</label>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Suppliers</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Expiry Status */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Expiry Status</label>
            <select
              value={selectedExpiryStatus}
              onChange={(e) => setSelectedExpiryStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="SAFE">Safe (&gt;90d)</option>
              <option value="WARNING">Warning (31-90d)</option>
              <option value="CRITICAL">Critical (1-30d)</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
        </div>

        {/* Search Bar + Reset */}
        <form onSubmit={handleSearchSubmit} className="pt-2 border-t border-slate-100 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by keyword, lot batch number, medicine name, or reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-navy-900 text-white font-bold text-xs hover:bg-navy-800"
          >
            Apply Search
          </button>
          {(startDate || endDate || selectedCategory !== 'ALL' || selectedPharmacy !== 'ALL' || selectedSupplier !== 'ALL' || selectedExpiryStatus !== 'ALL' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setSelectedCategory('ALL');
                setSelectedPharmacy('ALL');
                setSelectedSupplier('ALL');
                setSelectedExpiryStatus('ALL');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
            >
              Reset Filters
            </button>
          )}
        </form>
      </div>

      {/* Summary KPI Banner */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider">{reportTitle}</span>
          <div className="text-xl font-bold">{rows.length} Total Matching Records</div>
        </div>

        <div className="flex items-center gap-6 text-xs">
          {summary.totalValuation !== undefined && (
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Total Valuation</span>
              <strong className="text-teal-300 font-mono text-base">${summary.totalValuation.toLocaleString()}</strong>
            </div>
          )}
          {summary.totalUnits !== undefined && (
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Stock Units</span>
              <strong className="font-mono text-base">{summary.totalUnits.toLocaleString()}</strong>
            </div>
          )}
          {summary.totalLossValuation !== undefined && (
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Loss Valuation</span>
              <strong className="text-rose-400 font-mono text-base">${summary.totalLossValuation.toLocaleString()}</strong>
            </div>
          )}
          {summary.totalExpenditure !== undefined && (
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Total Expenditure</span>
              <strong className="text-teal-300 font-mono text-base">${summary.totalExpenditure.toLocaleString()}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Report Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400 text-xs">Generating report data from MySQL...</div>
        ) : rows.length === 0 ? (
          <div className="py-20 text-center text-slate-400 text-xs">No records found matching selected filter criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className="py-3 px-4 whitespace-nowrap">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentRows.map((row, idx) => (
                  <tr key={row.id || idx} className="hover:bg-slate-50/80 transition-colors">
                    {columns.map((col) => {
                      const val = row[col.key];
                      const isStatus = col.key === 'status' || col.key === 'riskLevel' || col.key === 'stockStatus';

                      return (
                        <td key={col.key} className="py-3 px-4 whitespace-nowrap">
                          {isStatus ? (
                            <Badge status={val} size="sm" />
                          ) : typeof val === 'number' && (col.label.includes('$') || col.label.includes('Valuation') || col.label.includes('Price') || col.label.includes('Spend')) ? (
                            <span className="font-mono font-bold text-slate-900">${val.toLocaleString()}</span>
                          ) : typeof val === 'number' ? (
                            <span className="font-mono">{val.toLocaleString()}</span>
                          ) : (
                            <span className={col.key.includes('Name') || col.key.includes('Number') ? 'font-bold text-slate-900' : ''}>
                              {val !== undefined && val !== null ? String(val) : '—'}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing {indexOfFirstRow + 1} to {Math.min(indexOfLastRow, rows.length)} of {rows.length} rows
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Prev
              </button>
              <span className="px-2 text-slate-700 font-bold">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
