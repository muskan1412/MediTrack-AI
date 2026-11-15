import express from 'express';
import {
  getDashboardStats,
  getSystemAnalytics,
  getReportData,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getPharmacies,
  getPharmacyById,
  createPharmacy,
  updatePharmacy,
  deletePharmacy,
  getPharmacyInventory,
  assignUserToPharmacy,
  unassignUserFromPharmacy,
  getPharmacistsForAssignment,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getMedicineReferences,
  createMedicineReference,
  updateMedicineReference,
  deleteMedicineReference,
  getAuditLogs,
  getSettings,
  updateSettings,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/dashboard-stats', getDashboardStats);
router.get('/analytics', getSystemAnalytics);
router.get('/reports/:reportType', getReportData);

// Users
router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Pharmacies
router.get('/pharmacies', getPharmacies);
router.post('/pharmacies', createPharmacy);
router.get('/pharmacies/:id', getPharmacyById);
router.put('/pharmacies/:id', updatePharmacy);
router.delete('/pharmacies/:id', deletePharmacy);
router.get('/pharmacies/:id/inventory', getPharmacyInventory);
router.post('/pharmacies/:id/assign-user', assignUserToPharmacy);
router.post('/pharmacies/:id/unassign-user/:userId', unassignUserFromPharmacy);
router.get('/pharmacists', getPharmacistsForAssignment);

// Categories
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Medicine Safety Reference Monographs
router.get('/medicine-references', getMedicineReferences);
router.post('/medicine-references', createMedicineReference);
router.put('/medicine-references/:id', updateMedicineReference);
router.delete('/medicine-references/:id', deleteMedicineReference);

// Audit & Settings
router.get('/audit-logs', getAuditLogs);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;
