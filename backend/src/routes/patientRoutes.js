import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getPatientDashboard,
  getMyMedicines,
  uploadPrescription,
  getPrescriptionHistory,
  getReminders,
  getUpcomingReminders,
  getReminderCalendar,
  createReminder,
  updateReminder,
  deleteReminder,
  logMedication,
  getMedicationHistory,
} from '../controllers/patientController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reminderSchema, reminderLogSchema } from '../validators/schemas.js';

const router = express.Router();

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration for secure prescription file handling
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `rx-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
});

router.use(authenticate);

router.get('/dashboard-stats', getPatientDashboard);
router.get('/my-medicines', getMyMedicines);
router.post('/upload-prescription', upload.single('prescriptionImage'), uploadPrescription);
router.get('/prescriptions', getPrescriptionHistory);

// Reminders & Medication Logs
router.get('/reminders', getReminders);
router.get('/reminders/upcoming', getUpcomingReminders);
router.get('/reminders/calendar', getReminderCalendar);
router.post('/reminders', validate(reminderSchema), createReminder);
router.put('/reminders/:id', updateReminder);
router.delete('/reminders/:id', deleteReminder);

router.post('/log-dose', validate(reminderLogSchema), logMedication);
router.get('/medication-history', getMedicationHistory);

export default router;
