import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';

/**
 * Get All Batches with Expiry Tiers and Filters
 */
export const getBatches = async (req, res) => {
  try {
    const { medicineId, status, search, expiryTier, sortBy = 'expiryDate', sortOrder = 'asc' } = req.query;
    const now = new Date();
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;

    const where = {};
    if (isPharm) where.pharmacyId = req.user.pharmacyId;
    if (medicineId) where.medicineId = medicineId;
    if (status && status !== 'ALL') where.status = status;

    if (search) {
      where.OR = [
        { batchNumber: { contains: search } },
        { barcode: { contains: search } },
        { medicine: { name: { contains: search } } },
        { medicine: { genericName: { contains: search } } },
        { supplier: { name: { contains: search } } },
      ];
    }

    const orderBy = {};
    if (sortBy === 'expiryDate') orderBy.expiryDate = sortOrder;
    else if (sortBy === 'currentQuantity') orderBy.currentQuantity = sortOrder;
    else if (sortBy === 'batchNumber') orderBy.batchNumber = sortOrder;
    else orderBy.expiryDate = 'asc';

    const batches = await prisma.medicineBatch.findMany({
      where,
      include: {
        medicine: {
          include: { category: true },
        },
        pharmacy: true,
        supplier: true,
      },
      orderBy,
    });

    const enriched = batches.map((b) => {
      const expDate = new Date(b.expiryDate);
      const diffTime = expDate - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const isExpired = diffDays < 0 || b.status === 'EXPIRED';

      let tier = 'SAFE'; // > 90 days
      if (isExpired) tier = 'EXPIRED';
      else if (diffDays <= 30) tier = 'CRITICAL'; // 1-30 days
      else if (diffDays <= 90) tier = 'WARNING'; // 31-90 days

      return {
        ...b,
        daysRemaining: diffDays,
        isExpired,
        expiryTier: tier,
        valuation: Math.round(b.currentQuantity * (b.purchasePrice || b.unitCost) * 100) / 100,
        potentialRevenue: Math.round(b.currentQuantity * b.sellingPrice * 100) / 100,
      };
    });

    // Filter by expiry tier if requested
    let result = enriched;
    if (expiryTier && expiryTier !== 'ALL') {
      result = enriched.filter((b) => b.expiryTier === expiryTier);
    }

    return res.status(200).json({ success: true, batches: result });
  } catch (err) {
    console.error('getBatches error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve batches: ' + err.message });
  }
};

/**
 * Register New Batch
 */
export const createBatch = async (req, res) => {
  try {
    const {
      batchNumber,
      medicineId,
      pharmacyId,
      supplierId,
      manufactureDate,
      expiryDate,
      initialQuantity,
      currentQuantity,
      unitCost = 0,
      purchasePrice = 0,
      sellingPrice = 0,
      barcode,
    } = req.body;

    if (!batchNumber || !medicineId || !manufactureDate || !expiryDate || !initialQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Batch number, medicine, manufacture date, expiry date, and quantity are required.',
      });
    }

    const mfgDate = new Date(manufactureDate);
    const expDate = new Date(expiryDate);

    if (expDate <= mfgDate) {
      return res.status(400).json({
        success: false,
        message: 'Expiry date must be strictly after manufacture date.',
      });
    }

    const now = new Date();
    const isExpired = expDate < now;
    const initQty = parseInt(initialQuantity, 10);
    const curQty = currentQuantity !== undefined ? parseInt(currentQuantity, 10) : initQty;
    const cost = parseFloat(purchasePrice) || parseFloat(unitCost) || 0;
    const price = parseFloat(sellingPrice) || 0;
    const targetPharmacyId = pharmacyId || req.user.pharmacyId || null;

    // Check for duplicate batch within the same medicine
    const existing = await prisma.medicineBatch.findUnique({
      where: {
        batchNumber_medicineId: {
          batchNumber: batchNumber.trim().toUpperCase(),
          medicineId,
        },
      },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A batch with number ${batchNumber.toUpperCase()} already exists for this medicine.`,
      });
    }

    // Execute batch creation and initial stock transaction in an atomic Prisma transaction
    const result = await prisma.$transaction(async (tx) => {
      const newBatch = await tx.medicineBatch.create({
        data: {
          batchNumber: batchNumber.trim().toUpperCase(),
          medicineId,
          pharmacyId: targetPharmacyId,
          supplierId: supplierId || null,
          manufactureDate: mfgDate,
          expiryDate: expDate,
          initialQuantity: initQty,
          currentQuantity: curQty,
          unitCost: cost,
          purchasePrice: cost,
          sellingPrice: price,
          status: isExpired ? 'EXPIRED' : 'ACTIVE',
          barcode: barcode || 'BAR-' + Math.floor(100000000000 + Math.random() * 900000000000),
        },
        include: {
          medicine: true,
          supplier: true,
        },
      });

      // Record initial inbound stock transaction
      await tx.stockTransaction.create({
        data: {
          type: 'INBOUND',
          medicineId,
          batchId: newBatch.id,
          pharmacyId: targetPharmacyId,
          userId: req.user.id,
          quantity: curQty,
          previousQuantity: 0,
          newQuantity: curQty,
          reason: 'Initial batch entry into pharmacy inventory',
          referenceNumber: `BATCH-INIT-${newBatch.batchNumber}`,
        },
      });

      return newBatch;
    });

    await logAudit({
      req,
      action: 'CREATE_BATCH',
      module: 'BATCHES',
      details: `Created batch ${result.batchNumber} for ${result.medicine.name} (Qty: ${result.currentQuantity})`,
    });

    return res.status(201).json({
      success: true,
      message: 'Batch registered successfully into inventory',
      batch: result,
    });
  } catch (err) {
    console.error('createBatch error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create batch: ' + err.message });
  }
};

/**
 * Edit Batch
 */
export const updateBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      batchNumber,
      manufactureDate,
      expiryDate,
      currentQuantity,
      unitCost,
      purchasePrice,
      sellingPrice,
      supplierId,
      status,
      barcode,
    } = req.body;

    const cost = purchasePrice !== undefined ? parseFloat(purchasePrice) : (unitCost !== undefined ? parseFloat(unitCost) : undefined);

    const updated = await prisma.medicineBatch.update({
      where: { id },
      data: {
        batchNumber: batchNumber !== undefined ? batchNumber.trim().toUpperCase() : undefined,
        manufactureDate: manufactureDate ? new Date(manufactureDate) : undefined,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
        currentQuantity: currentQuantity !== undefined ? parseInt(currentQuantity, 10) : undefined,
        unitCost: cost,
        purchasePrice: cost,
        sellingPrice: sellingPrice !== undefined ? parseFloat(sellingPrice) : undefined,
        supplierId: supplierId !== undefined ? supplierId : undefined,
        status: status !== undefined ? status : undefined,
        barcode: barcode !== undefined ? barcode : undefined,
      },
      include: { medicine: true, supplier: true },
    });

    await logAudit({
      req,
      action: 'UPDATE_BATCH',
      module: 'BATCHES',
      details: `Updated batch ${updated.batchNumber} of ${updated.medicine.name}`,
    });

    return res.status(200).json({ success: true, message: 'Batch updated successfully', batch: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update batch: ' + err.message });
  }
};

/**
 * Stock Adjustment with Atomic Transaction
 * BUSINESS RULE: Stock must NEVER become negative
 */
export const adjustBatchQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { changeAmount, quantityChange, reason, referenceNumber, newStatus } = req.body;
    const delta = changeAmount !== undefined ? parseInt(changeAmount, 10) : (quantityChange !== undefined ? parseInt(quantityChange, 10) : 0);

    if (delta === 0 || !reason) {
      return res.status(400).json({ success: false, message: 'Adjustment non-zero amount and reason are required' });
    }

    const batch = await prisma.medicineBatch.findUnique({
      where: { id },
      include: { medicine: true },
    });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    // BUSINESS RULE: Stock must NEVER become negative
    const updatedQuantity = batch.currentQuantity + delta;
    if (updatedQuantity < 0) {
      return res.status(400).json({
        success: false,
        message: `Adjustment rejected: Cannot reduce stock by ${Math.abs(delta)} units because available batch stock is only ${batch.currentQuantity} units (Stock cannot be negative).`,
      });
    }

    let status = newStatus || batch.status;
    if (updatedQuantity === 0 && status === 'ACTIVE') {
      status = 'DEPLETED';
    } else if (updatedQuantity > 0 && status === 'DEPLETED') {
      status = 'ACTIVE';
    }

    // Execute atomic stock adjustment and stock transaction record
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.medicineBatch.update({
        where: { id },
        data: {
          currentQuantity: updatedQuantity,
          status,
        },
        include: { medicine: true, supplier: true },
      });

      await tx.stockTransaction.create({
        data: {
          type: delta > 0 ? 'ADJUSTMENT' : 'DISPENSED',
          medicineId: batch.medicineId,
          batchId: batch.id,
          pharmacyId: batch.pharmacyId,
          userId: req.user.id,
          quantity: delta,
          previousQuantity: batch.currentQuantity,
          newQuantity: updatedQuantity,
          reason,
          referenceNumber: referenceNumber || `ADJ-${Date.now()}`,
        },
      });

      return updated;
    });

    await logAudit({
      req,
      action: 'STOCK_ADJUSTMENT',
      module: 'BATCHES',
      details: `Adjusted batch ${batch.batchNumber} (${batch.medicine.name}) by ${delta}. Reason: ${reason}. Previous: ${batch.currentQuantity}, New: ${updatedQuantity}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Batch stock adjusted successfully with atomic transaction',
      batch: result,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to adjust batch quantity: ' + err.message });
  }
};

/**
 * Quarantine Batch
 * BUSINESS RULE: Quarantined stock must not be counted as available stock
 */
export const quarantineBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Clinical quarantine safety hold' } = req.body;

    const batch = await prisma.medicineBatch.findUnique({
      where: { id },
      include: { medicine: true },
    });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.medicineBatch.update({
        where: { id },
        data: { status: 'QUARANTINED' },
        include: { medicine: true },
      });

      await tx.stockTransaction.create({
        data: {
          type: 'ADJUSTMENT',
          medicineId: batch.medicineId,
          batchId: batch.id,
          pharmacyId: batch.pharmacyId,
          userId: req.user.id,
          quantity: 0,
          previousQuantity: batch.currentQuantity,
          newQuantity: batch.currentQuantity,
          reason: `QUARANTINE: ${reason}`,
          referenceNumber: `QUAR-${batch.batchNumber}`,
        },
      });

      return b;
    });

    await logAudit({
      req,
      action: 'QUARANTINE_BATCH',
      module: 'BATCHES',
      details: `Quarantined batch ${batch.batchNumber} (${batch.medicine.name}). Reason: ${reason}`,
    });

    return res.status(200).json({
      success: true,
      message: `Batch ${batch.batchNumber} moved to QUARANTINED status. Excluded from dispensing.`,
      batch: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to quarantine batch' });
  }
};

/**
 * Release Batch from Quarantine
 */
export const releaseBatchFromQuarantine = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Quality control verification cleared' } = req.body;

    const batch = await prisma.medicineBatch.findUnique({
      where: { id },
      include: { medicine: true },
    });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    const now = new Date();
    const isExpired = new Date(batch.expiryDate) < now;
    const targetStatus = isExpired ? 'EXPIRED' : (batch.currentQuantity === 0 ? 'DEPLETED' : 'ACTIVE');

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.medicineBatch.update({
        where: { id },
        data: { status: targetStatus },
        include: { medicine: true },
      });

      await tx.stockTransaction.create({
        data: {
          type: 'ADJUSTMENT',
          medicineId: batch.medicineId,
          batchId: batch.id,
          pharmacyId: batch.pharmacyId,
          userId: req.user.id,
          quantity: 0,
          previousQuantity: batch.currentQuantity,
          newQuantity: batch.currentQuantity,
          reason: `RELEASE_QUARANTINE: ${reason}`,
          referenceNumber: `REL-${batch.batchNumber}`,
        },
      });

      return b;
    });

    await logAudit({
      req,
      action: 'RELEASE_BATCH',
      module: 'BATCHES',
      details: `Released batch ${batch.batchNumber} from quarantine to ${targetStatus}`,
    });

    return res.status(200).json({
      success: true,
      message: `Batch ${batch.batchNumber} released from quarantine to ${targetStatus}`,
      batch: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to release batch' });
  }
};

/**
 * Delete Batch
 */
export const deleteBatch = async (req, res) => {
  try {
    const { id } = req.params;

    const batch = await prisma.medicineBatch.findUnique({
      where: { id },
      include: { medicine: true },
    });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.stockTransaction.create({
        data: {
          type: 'ADJUSTMENT',
          medicineId: batch.medicineId,
          batchId: batch.id,
          pharmacyId: batch.pharmacyId,
          userId: req.user.id,
          quantity: -batch.currentQuantity,
          previousQuantity: batch.currentQuantity,
          newQuantity: 0,
          reason: 'Batch removed from inventory',
          referenceNumber: `DEL-${batch.batchNumber}`,
        },
      });

      await tx.medicineBatch.delete({
        where: { id },
      });
    });

    await logAudit({
      req,
      action: 'DELETE_BATCH',
      module: 'BATCHES',
      details: `Removed batch ${batch.batchNumber} (${batch.medicine.name}) from inventory`,
    });

    return res.status(200).json({ success: true, message: 'Batch removed successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete batch: ' + err.message });
  }
};
