import express from 'express';
import {
  getBatches,
  createBatch,
  updateBatch,
  adjustBatchQuantity,
  quarantineBatch,
  releaseBatchFromQuarantine,
  deleteBatch,
} from '../controllers/batchController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createBatchSchema,
  updateBatchSchema,
  stockAdjustmentSchema,
} from '../validators/schemas.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getBatches);
router.post('/', authorize('ADMIN', 'PHARMACIST'), validate(createBatchSchema), createBatch);
router.put('/:id', authorize('ADMIN', 'PHARMACIST'), validate(updateBatchSchema), updateBatch);
router.post('/:id/adjust', authorize('ADMIN', 'PHARMACIST'), validate(stockAdjustmentSchema), adjustBatchQuantity);
router.post('/:id/quarantine', authorize('ADMIN', 'PHARMACIST'), quarantineBatch);
router.post('/:id/release', authorize('ADMIN', 'PHARMACIST'), releaseBatchFromQuarantine);
router.delete('/:id', authorize('ADMIN', 'PHARMACIST'), deleteBatch);

export default router;
