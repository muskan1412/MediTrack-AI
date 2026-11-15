import express from 'express';
import {
  getMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  toggleArchiveMedicine,
  deleteMedicine,
  getMedicineFefo,
} from '../controllers/medicineController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createMedicineSchema,
  updateMedicineSchema,
} from '../validators/schemas.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getMedicines);
router.get('/:id', getMedicineById);
router.get('/:id/fefo', getMedicineFefo);

// Creation, update, archive, and deletion restricted to ADMIN and PHARMACIST
router.post('/', authorize('ADMIN', 'PHARMACIST'), validate(createMedicineSchema), createMedicine);
router.put('/:id', authorize('ADMIN', 'PHARMACIST'), validate(updateMedicineSchema), updateMedicine);
router.post('/:id/archive', authorize('ADMIN', 'PHARMACIST'), toggleArchiveMedicine);
router.delete('/:id', authorize('ADMIN', 'PHARMACIST'), deleteMedicine);

export default router;
