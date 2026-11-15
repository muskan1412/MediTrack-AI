import express from 'express';
import {
  getDoctorDashboard,
  getPrescriptions,
  getPrescriptionById,
  createPrescription,
  verifyPrescription,
  rejectPrescription,
  getPatientRecords,
  getMedicineSafetyReferences,
  getVerificationHistory,
} from '../controllers/doctorController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPrescriptionSchema } from '../validators/schemas.js';

const router = express.Router();

router.use(authenticate);

// Doctor & Admin endpoints
router.get('/dashboard-stats', authorize('ADMIN', 'DOCTOR'), getDoctorDashboard);
router.get('/prescriptions', authorize('ADMIN', 'DOCTOR', 'PHARMACIST'), getPrescriptions);
router.get('/prescriptions/:id', authorize('ADMIN', 'DOCTOR', 'PHARMACIST'), getPrescriptionById);
router.post('/prescriptions', authorize('ADMIN', 'DOCTOR'), validate(createPrescriptionSchema), createPrescription);
router.post('/prescriptions/:id/verify', authorize('ADMIN', 'DOCTOR', 'PHARMACIST'), verifyPrescription);
router.post('/prescriptions/:id/reject', authorize('ADMIN', 'DOCTOR', 'PHARMACIST'), rejectPrescription);

router.get('/patients', authorize('ADMIN', 'DOCTOR'), getPatientRecords);
router.get('/safety-references', getMedicineSafetyReferences);
router.get('/verification-history', authorize('ADMIN', 'DOCTOR'), getVerificationHistory);

export default router;
