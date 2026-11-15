import express from 'express';
import multer from 'multer';
import {
  getStatus,
  chatWithAssistant,
  getMedicineInfo,
  checkInteractions,
  parsePrescription,
  extractPdf,
  getAllDrugInteractions,
  getInteractionHistory,
  deleteInteractionHistory,
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// In-memory multer upload for real-time PDF extraction
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
});

router.use(authenticate);

router.get('/status', getStatus);
router.post('/chat', chatWithAssistant);
router.post('/medicine-info', getMedicineInfo);
router.post('/check-interactions', checkInteractions);
router.post('/parse-prescription', parsePrescription);
router.post('/extract-pdf', memoryUpload.single('file'), extractPdf);
router.get('/interactions', getAllDrugInteractions);
router.get('/interaction-history', getInteractionHistory);
router.delete('/interaction-history/:id', deleteInteractionHistory);

export default router;
