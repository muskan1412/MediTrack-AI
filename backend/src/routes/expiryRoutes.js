import express from 'express';
import {
  getExpiryStats,
  getExpiryTracker,
  getExpiryCalendar,
  generateExpiryAlerts,
  getFefoSuggestions,
} from '../controllers/expiryController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/stats', getExpiryStats);
router.get('/tracker', getExpiryTracker);
router.get('/calendar', getExpiryCalendar);
router.post('/alerts/generate', authorize('ADMIN', 'PHARMACIST'), generateExpiryAlerts);
router.get('/fefo-suggestions', authorize('ADMIN', 'PHARMACIST', 'DOCTOR'), getFefoSuggestions);

export default router;
