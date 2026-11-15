import express from 'express';
import {
  getPharmacistDashboard,
  getLowStock,
  generateLowStockAlerts,
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  receivePurchaseOrder,
  updateOrderStatus,
  getPurchaseReports,
  getDisposalRecords,
  createDisposalRecord,
  getStockTransactions,
  getInventoryReportsData,
} from '../controllers/inventoryController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSupplierSchema,
  createPoSchema,
  createDisposalSchema,
} from '../validators/schemas.js';

const router = express.Router();

router.use(authenticate);

// Pharmacist & Admin Dashboard & Analytics
router.get('/dashboard-stats', authorize('ADMIN', 'PHARMACIST'), getPharmacistDashboard);
router.get('/low-stock', authorize('ADMIN', 'PHARMACIST'), getLowStock);
router.post('/low-stock/alerts', authorize('ADMIN', 'PHARMACIST'), generateLowStockAlerts);

// Suppliers
router.get('/suppliers', authorize('ADMIN', 'PHARMACIST'), getSuppliers);
router.post('/suppliers', authorize('ADMIN', 'PHARMACIST'), validate(createSupplierSchema), createSupplier);
router.get('/suppliers/:id', authorize('ADMIN', 'PHARMACIST'), getSupplierById);
router.put('/suppliers/:id', authorize('ADMIN', 'PHARMACIST'), updateSupplier);
router.delete('/suppliers/:id', authorize('ADMIN', 'PHARMACIST'), deleteSupplier);

// Purchase Orders
router.get('/purchase-orders', authorize('ADMIN', 'PHARMACIST'), getPurchaseOrders);
router.post('/purchase-orders', authorize('ADMIN', 'PHARMACIST'), validate(createPoSchema), createPurchaseOrder);
router.get('/purchase-reports', authorize('ADMIN', 'PHARMACIST'), getPurchaseReports);
router.get('/purchase-orders/:id', authorize('ADMIN', 'PHARMACIST'), getPurchaseOrderById);
router.post('/purchase-orders/:id/receive', authorize('ADMIN', 'PHARMACIST'), receivePurchaseOrder);
router.put('/purchase-orders/:id/status', authorize('ADMIN', 'PHARMACIST'), updateOrderStatus);

// Disposal Records
router.get('/disposal-records', authorize('ADMIN', 'PHARMACIST'), getDisposalRecords);
router.post('/disposal-records', authorize('ADMIN', 'PHARMACIST'), validate(createDisposalSchema), createDisposalRecord);

// Stock Transactions Ledger
router.get('/stock-transactions', authorize('ADMIN', 'PHARMACIST'), getStockTransactions);
router.get('/transactions', authorize('ADMIN', 'PHARMACIST'), getStockTransactions);

// Reports
router.get('/reports-data', authorize('ADMIN', 'PHARMACIST'), getInventoryReportsData);

export default router;
