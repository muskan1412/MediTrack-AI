import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';

/**
 * Get Medicines Catalog with Filtering, Sorting, Search, and Pagination
 */
export const getMedicines = async (req, res) => {
  try {
    const {
      search,
      categoryId,
      status, // 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRING_SOON', 'ALL'
      prescriptionRequired,
      isArchived,
      sortBy = 'name', // 'name', 'createdAt', 'unitPrice', 'stock'
      sortOrder = 'asc', // 'asc', 'desc'
      page = 1,
      limit = 50,
    } = req.query;

    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const where = {};

    // Archival filter
    if (isArchived !== undefined && isArchived !== 'ALL') {
      where.isArchived = isArchived === 'true';
    } else {
      where.isArchived = false; // Default to non-archived
    }

    if (categoryId && categoryId !== 'ALL') {
      where.categoryId = categoryId;
    }

    if (prescriptionRequired !== undefined && prescriptionRequired !== 'ALL') {
      where.prescriptionRequired = prescriptionRequired === 'true';
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { genericName: { contains: search } },
        { brandName: { contains: search } },
        { manufacturer: { contains: search } },
      ];
    }

    // Build orderBy
    let orderBy = {};
    if (sortBy === 'name') orderBy = { name: sortOrder };
    else if (sortBy === 'createdAt') orderBy = { createdAt: sortOrder };
    else if (sortBy === 'unitPrice') orderBy = { unitPrice: sortOrder };
    else orderBy = { name: 'asc' };

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [totalCount, medicines] = await Promise.all([
      prisma.medicine.count({ where }),
      prisma.medicine.findMany({
        where,
        include: {
          category: true,
          batches: {
            orderBy: { expiryDate: 'asc' },
          },
        },
        orderBy,
        skip,
        take: limitNum,
      }),
    ]);

    // Calculate aggregated inventory stock & status for each medicine
    // BUSINESS RULE: Expired or Quarantined stock is EXCLUDED from available dispensing stock
    const result = medicines.map((m) => {
      let totalStock = 0;
      let availableStock = 0;
      let quarantinedStock = 0;
      let expiredStock = 0;

      m.batches.forEach((b) => {
        totalStock += b.currentQuantity;
        const expDate = new Date(b.expiryDate);
        const isExp = expDate < now || b.status === 'EXPIRED';
        const isQuar = b.status === 'QUARANTINED';

        if (isExp) {
          expiredStock += b.currentQuantity;
        } else if (isQuar) {
          quarantinedStock += b.currentQuantity;
        } else if (b.status === 'ACTIVE') {
          availableStock += b.currentQuantity;
        }
      });

      const activeBatches = m.batches.filter(
        (b) => b.status === 'ACTIVE' && new Date(b.expiryDate) >= now && b.currentQuantity > 0
      );

      const expiringSoonBatches = activeBatches.filter(
        (b) => new Date(b.expiryDate) <= thirtyDays
      );

      let stockStatus = 'IN_STOCK';
      if (availableStock === 0) stockStatus = 'OUT_OF_STOCK';
      else if (availableStock <= m.reorderThreshold) stockStatus = 'LOW_STOCK';
      else if (expiringSoonBatches.length > 0) stockStatus = 'EXPIRING_SOON';

      // FEFO candidate: earliest expiry active batch
      const fefoBatch = activeBatches.length > 0 ? activeBatches[0] : null;

      return {
        ...m,
        totalStock,
        availableStock,
        quarantinedStock,
        expiredStock,
        activeBatchesCount: activeBatches.length,
        hasExpiredBatches: expiredStock > 0,
        hasExpiringSoonBatches: expiringSoonBatches.length > 0,
        stockStatus,
        nearestExpiryDate: fefoBatch ? fefoBatch.expiryDate : null,
        fefoRecommendation: fefoBatch
          ? {
              batchNumber: fefoBatch.batchNumber,
              expiryDate: fefoBatch.expiryDate,
              availableQuantity: fefoBatch.currentQuantity,
            }
          : null,
      };
    });

    // Filter by stockStatus if requested
    let filteredResult = result;
    if (status && status !== 'ALL') {
      filteredResult = result.filter((m) => m.stockStatus === status);
    }

    const totalPages = Math.max(1, Math.ceil(totalCount / limitNum));
    return res.status(200).json({
      success: true,
      count: filteredResult.length,
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages,
      medicines: filteredResult,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages,
      },
    });
  } catch (err) {
    console.error('getMedicines error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve medicines: ' + err.message });
  }
};

/**
 * Get Single Medicine Details with Batches, Stock Ledger, and Interactions
 */
export const getMedicineById = async (req, res) => {
  try {
    const { id } = req.params;
    const now = new Date();

    const medicine = await prisma.medicine.findUnique({
      where: { id },
      include: {
        category: true,
        batches: {
          include: { supplier: true },
          orderBy: { expiryDate: 'asc' },
        },
        stockTransactions: {
          take: 15,
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { name: true, role: true } } },
        },
      },
    });

    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    // Known drug interactions for this medicine
    const interactions = await prisma.drugInteraction.findMany({
      where: {
        OR: [
          { medicineA: { contains: medicine.name } },
          { medicineB: { contains: medicine.name } },
          { medicineA: { contains: medicine.genericName } },
          { medicineB: { contains: medicine.genericName } },
        ],
      },
    });

    // Safety reference if available
    const safetyReference = await prisma.medicineSafetyReference.findFirst({
      where: {
        OR: [
          { medicineName: { contains: medicine.name } },
          { genericName: { contains: medicine.genericName } },
        ],
      },
    });

    let availableStock = 0;
    let quarantinedStock = 0;
    let expiredStock = 0;

    const batchesEnriched = medicine.batches.map((b) => {
      const expDate = new Date(b.expiryDate);
      const diffTime = expDate - now;
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const isExp = daysRemaining < 0 || b.status === 'EXPIRED';

      let tier = 'SAFE';
      if (isExp) tier = 'EXPIRED';
      else if (daysRemaining <= 30) tier = 'CRITICAL';
      else if (daysRemaining <= 90) tier = 'WARNING';

      if (isExp) expiredStock += b.currentQuantity;
      else if (b.status === 'QUARANTINED') quarantinedStock += b.currentQuantity;
      else if (b.status === 'ACTIVE') availableStock += b.currentQuantity;

      return {
        ...b,
        daysRemaining,
        expiryTier: tier,
        isExpired: isExp,
      };
    });

    return res.status(200).json({
      success: true,
      medicine: {
        ...medicine,
        batches: batchesEnriched,
        availableStock,
        quarantinedStock,
        expiredStock,
        totalStock: availableStock + quarantinedStock + expiredStock,
        interactions,
        safetyReference,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve medicine details' });
  }
};

/**
 * Add New Medicine
 */
export const createMedicine = async (req, res) => {
  try {
    const {
      name,
      genericName,
      brandName,
      imageUrl,
      categoryId,
      dosageForm,
      strength,
      manufacturer,
      description,
      prescriptionRequired = false,
      storageCondition,
      storageInstructions,
      unitPrice = 0,
      reorderThreshold = 50,
    } = req.body;

    if (!name || !genericName || !categoryId || !dosageForm || !strength) {
      return res.status(400).json({
        success: false,
        message: 'Medicine name, generic name, category, dosage form, and strength are mandatory.',
      });
    }

    const newMedicine = await prisma.medicine.create({
      data: {
        name,
        genericName,
        brandName: brandName || name,
        imageUrl: imageUrl || null,
        categoryId,
        dosageForm,
        strength,
        manufacturer: manufacturer || 'Standard Pharma',
        description,
        prescriptionRequired: Boolean(prescriptionRequired),
        storageCondition: storageCondition || 'Controlled room temperature',
        storageInstructions: storageInstructions || storageCondition || 'Store in a cool dry place',
        unitPrice: parseFloat(unitPrice) || 0,
        reorderThreshold: parseInt(reorderThreshold, 10) || 50,
        isActive: true,
        isArchived: false,
      },
      include: { category: true },
    });

    await logAudit({
      req,
      action: 'CREATE_MEDICINE',
      module: 'MEDICINES',
      details: `Added new medicine ${newMedicine.name} (${newMedicine.genericName}) to formulary catalog`,
    });

    return res.status(201).json({
      success: true,
      message: 'Medicine created successfully in inventory catalog',
      medicine: newMedicine,
    });
  } catch (err) {
    console.error('createMedicine error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create medicine: ' + err.message });
  }
};

/**
 * Edit Medicine
 */
export const updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      genericName,
      brandName,
      imageUrl,
      categoryId,
      dosageForm,
      strength,
      manufacturer,
      description,
      prescriptionRequired,
      storageCondition,
      storageInstructions,
      unitPrice,
      reorderThreshold,
      isActive,
      isArchived,
    } = req.body;

    const updated = await prisma.medicine.update({
      where: { id },
      data: {
        name,
        genericName,
        brandName: brandName !== undefined ? brandName : undefined,
        imageUrl: imageUrl !== undefined ? imageUrl : undefined,
        categoryId,
        dosageForm,
        strength,
        manufacturer,
        description,
        prescriptionRequired: prescriptionRequired !== undefined ? Boolean(prescriptionRequired) : undefined,
        storageCondition,
        storageInstructions: storageInstructions !== undefined ? storageInstructions : undefined,
        unitPrice: unitPrice !== undefined ? parseFloat(unitPrice) : undefined,
        reorderThreshold: reorderThreshold !== undefined ? parseInt(reorderThreshold, 10) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
        isArchived: isArchived !== undefined ? Boolean(isArchived) : undefined,
      },
      include: { category: true },
    });

    await logAudit({
      req,
      action: 'UPDATE_MEDICINE',
      module: 'MEDICINES',
      details: `Updated medicine record ${updated.name}`,
    });

    return res.status(200).json({ success: true, message: 'Medicine updated successfully', medicine: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update medicine: ' + err.message });
  }
};

/**
 * Archive / Restore Medicine
 */
export const toggleArchiveMedicine = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.medicine.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    const shouldArchive = req.body && req.body.archive !== undefined
      ? Boolean(req.body.archive)
      : !existing.isArchived;

    const updated = await prisma.medicine.update({
      where: { id },
      data: { isArchived: shouldArchive },
    });

    await logAudit({
      req,
      action: shouldArchive ? 'ARCHIVE_MEDICINE' : 'RESTORE_MEDICINE',
      module: 'MEDICINES',
      details: `${shouldArchive ? 'Archived' : 'Restored'} medicine ${updated.name}`,
    });

    return res.status(200).json({
      success: true,
      message: `Medicine successfully ${shouldArchive ? 'archived' : 'restored'}`,
      medicine: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to toggle medicine archive status' });
  }
};

/**
 * Delete Medicine (Soft Deactivation)
 */
export const deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const medicine = await prisma.medicine.update({
      where: { id },
      data: { isActive: false, isArchived: true },
    });

    await logAudit({
      req,
      action: 'DEACTIVATE_MEDICINE',
      module: 'MEDICINES',
      details: `Deactivated and archived medicine ${medicine.name}`,
    });

    return res.status(200).json({ success: true, message: 'Medicine archived successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to remove medicine' });
  }
};

/**
 * FEFO (First Expiring, First Out) Recommendation for a Medicine
 */
export const getMedicineFefo = async (req, res) => {
  try {
    const { id } = req.params;
    const { requestedQuantity = 1 } = req.query;
    const now = new Date();
    const reqQty = parseInt(requestedQuantity, 10);

    const medicine = await prisma.medicine.findUnique({
      where: { id },
      include: {
        batches: {
          where: {
            status: 'ACTIVE',
            expiryDate: { gte: now },
            currentQuantity: { gt: 0 },
          },
          orderBy: { expiryDate: 'asc' },
        },
      },
    });

    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    let remainingNeeded = reqQty;
    const allocations = [];

    for (const b of medicine.batches) {
      if (remainingNeeded <= 0) break;
      const takeQty = Math.min(b.currentQuantity, remainingNeeded);
      allocations.push({
        batchId: b.id,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        daysToExpiry: Math.ceil((new Date(b.expiryDate) - now) / (1000 * 60 * 60 * 24)),
        unitCost: b.unitCost,
        sellingPrice: b.sellingPrice,
        availableQuantity: b.currentQuantity,
        allocatedQuantity: takeQty,
      });
      remainingNeeded -= takeQty;
    }

    const totalAvailable = medicine.batches.reduce((sum, b) => sum + b.currentQuantity, 0);

    return res.status(200).json({
      success: true,
      fefo: {
        medicineId: medicine.id,
        medicineName: medicine.name,
        requestedQuantity: reqQty,
        totalAvailableStock: totalAvailable,
        canFulfill: remainingNeeded <= 0,
        unfulfilledQuantity: Math.max(0, remainingNeeded),
        recommendedBatches: allocations,
        primaryBatch: allocations[0] || null,
      },
      fefoAllocations: allocations,
      recommendedBatches: allocations,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to calculate FEFO recommendation' });
  }
};
