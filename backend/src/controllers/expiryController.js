import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';

/**
 * Get Expiry Dashboard Statistics & Metrics
 */
export const getExpiryStats = async (req, res) => {
  try {
    const now = new Date();
    const day30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const day60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const day90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const where = isPharm ? { pharmacyId: req.user.pharmacyId } : {};

    const batches = await prisma.medicineBatch.findMany({
      where,
      include: { medicine: { include: { category: true } } },
    });

    let expiredCount = 0;
    let expiredValuation = 0;
    let expiredUnits = 0;

    let criticalCount = 0; // 1-30 days
    let criticalValuation = 0;
    let criticalUnits = 0;

    let warning60Count = 0; // 31-60 days
    let warning60Valuation = 0;

    let warning90Count = 0; // 61-90 days
    let warning90Valuation = 0;

    let safeCount = 0; // > 90 days
    let safeValuation = 0;

    batches.forEach((b) => {
      const expDate = new Date(b.expiryDate);
      const val = b.currentQuantity * (b.purchasePrice || b.unitCost);

      if (expDate < now || b.status === 'EXPIRED') {
        expiredCount++;
        expiredValuation += val;
        expiredUnits += b.currentQuantity;
      } else if (expDate <= day30) {
        criticalCount++;
        criticalValuation += val;
        criticalUnits += b.currentQuantity;
      } else if (expDate <= day60) {
        warning60Count++;
        warning60Valuation += val;
      } else if (expDate <= day90) {
        warning90Count++;
        warning90Valuation += val;
      } else {
        safeCount++;
        safeValuation += val;
      }
    });

    return res.status(200).json({
      success: true,
      stats: {
        expired: { count: expiredCount, units: expiredUnits, valuation: Math.round(expiredValuation) },
        critical30: { count: criticalCount, units: criticalUnits, valuation: Math.round(criticalValuation) },
        warning60: { count: warning60Count, valuation: Math.round(warning60Valuation) },
        warning90: { count: warning90Count, valuation: Math.round(warning90Valuation) },
        warningTotal: { count: warning60Count + warning90Count, valuation: Math.round(warning60Valuation + warning90Valuation) },
        safe: { count: safeCount, valuation: Math.round(safeValuation) },
        totalBatches: batches.length,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve expiry metrics: ' + err.message });
  }
};

/**
 * Get Expiry Tracker with Multi-tier Filtering (30-day, 60-day, 90-day, Expired, Safe)
 */
export const getExpiryTracker = async (req, res) => {
  try {
    const { tier, search, daysFilter } = req.query; // daysFilter: '30', '60', '90', 'EXPIRED', 'ALL'
    const now = new Date();
    const day30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const day60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const day90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const where = {};
    if (isPharm) where.pharmacyId = req.user.pharmacyId;

    if (search) {
      where.OR = [
        { batchNumber: { contains: search } },
        { medicine: { name: { contains: search } } },
        { medicine: { genericName: { contains: search } } },
      ];
    }

    const batches = await prisma.medicineBatch.findMany({
      where,
      include: {
        medicine: { include: { category: true } },
        pharmacy: true,
        supplier: true,
      },
      orderBy: { expiryDate: 'asc' },
    });

    const enriched = batches.map((b) => {
      const expDate = new Date(b.expiryDate);
      const diffTime = expDate - now;
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let batchTier = 'SAFE'; // > 90 days
      let urgencyColor = 'emerald';
      let actionRecommendation = 'Stock in normal dispensary rotation (FEFO)';

      if (daysRemaining < 0 || b.status === 'EXPIRED') {
        batchTier = 'EXPIRED';
        urgencyColor = 'rose';
        actionRecommendation = 'Quarantine immediately & initiate certified biomedical destruction';
      } else if (daysRemaining <= 30) {
        batchTier = 'CRITICAL'; // 1-30 days
        urgencyColor = 'red';
        actionRecommendation = 'Priority dispensing, return to supplier consignment, or clinical discount';
      } else if (daysRemaining <= 60) {
        batchTier = 'WARNING_60'; // 31-60 days
        urgencyColor = 'amber';
        actionRecommendation = 'Front-line stock rotation (FEFO), monitor weekly usage rates';
      } else if (daysRemaining <= 90) {
        batchTier = 'WARNING_90'; // 61-90 days
        urgencyColor = 'amber';
        actionRecommendation = 'Stage for upcoming promotional or high-volume dispensing';
      }

      return {
        ...b,
        daysRemaining,
        tier: batchTier,
        urgencyColor,
        actionRecommendation,
        valuation: Math.round(b.currentQuantity * (b.purchasePrice || b.unitCost) * 100) / 100,
        isExpired: daysRemaining < 0 || b.status === 'EXPIRED',
        isQuarantined: b.status === 'QUARANTINED',
      };
    });

    let filtered = enriched;

    // Filter by specific day window
    if (daysFilter === '30' || tier === 'CRITICAL' || tier === '30_DAYS') {
      filtered = enriched.filter((b) => b.daysRemaining >= 0 && b.daysRemaining <= 30 && !b.isExpired);
    } else if (daysFilter === '60') {
      filtered = enriched.filter((b) => b.daysRemaining >= 0 && b.daysRemaining <= 60 && !b.isExpired);
    } else if (daysFilter === '90' || tier === '90_DAYS') {
      filtered = enriched.filter((b) => b.daysRemaining >= 0 && b.daysRemaining <= 90 && !b.isExpired);
    } else if (daysFilter === 'EXPIRED' || tier === 'EXPIRED') {
      filtered = enriched.filter((b) => b.isExpired);
    } else if (tier && tier !== 'ALL') {
      filtered = enriched.filter((b) => b.tier === tier);
    }

    return res.status(200).json({ success: true, count: filtered.length, batches: filtered });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve expiry tracker data: ' + err.message });
  }
};

/**
 * Get Expiry Calendar (Grouped by Date & Month)
 */
export const getExpiryCalendar = async (req, res) => {
  try {
    const { year, month } = req.query;
    const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
    const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1; // 1-12

    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);
    const now = new Date();

    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const batchWhere = {
      expiryDate: {
        gte: startDate,
        lte: endDate,
      },
    };
    if (isPharm) batchWhere.pharmacyId = req.user.pharmacyId;

    const batches = await prisma.medicineBatch.findMany({
      where: batchWhere,
      include: {
        medicine: true,
      },
      orderBy: { expiryDate: 'asc' },
    });

    // Group batches by date formatted as YYYY-MM-DD
    const calendarEvents = {};

    batches.forEach((b) => {
      const dateKey = new Date(b.expiryDate).toISOString().split('T')[0];
      if (!calendarEvents[dateKey]) {
        calendarEvents[dateKey] = [];
      }

      const diffDays = Math.ceil((new Date(b.expiryDate) - now) / (1000 * 60 * 60 * 24));

      calendarEvents[dateKey].push({
        id: b.id,
        batchNumber: b.batchNumber,
        medicineName: b.medicine.name,
        genericName: b.medicine.genericName,
        quantity: b.currentQuantity,
        expiryDate: b.expiryDate,
        daysRemaining: diffDays,
        status: b.status,
        unitCost: b.unitCost,
      });
    });

    return res.status(200).json({
      success: true,
      year: targetYear,
      month: targetMonth,
      calendarEvents,
      totalExpiringThisMonth: batches.length,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve expiry calendar events' });
  }
};

/**
 * Generate Expiry Alerts Without Duplicates
 * BUSINESS RULE: Generate alerts without duplicates
 */
export const generateExpiryAlerts = async (req, res) => {
  try {
    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Find all batches expiring in <= 30 days or already expired
    const urgentBatches = await prisma.medicineBatch.findMany({
      where: {
        expiryDate: { lte: thirtyDays },
        currentQuantity: { gt: 0 },
        status: { in: ['ACTIVE', 'EXPIRED', 'QUARANTINED'] },
      },
      include: { medicine: true },
    });

    // Find staff to notify (Admin and Pharmacists)
    const staff = await prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'PHARMACIST'] },
        isActive: true,
      },
    });

    let newAlertsCount = 0;

    for (const b of urgentBatches) {
      const isExp = new Date(b.expiryDate) < now;
      const title = isExp
        ? `Expired Stock Alert: Batch ${b.batchNumber}`
        : `Expiring Soon Alert: Batch ${b.batchNumber}`;

      for (const u of staff) {
        // Check for recent duplicate notification for this user & batch within 7 days
        const existingNotif = await prisma.notification.findFirst({
          where: {
            userId: u.id,
            title,
            createdAt: { gte: sevenDaysAgo },
          },
        });

        if (!existingNotif) {
          const diffDays = Math.ceil((new Date(b.expiryDate) - now) / (1000 * 60 * 60 * 24));
          const message = isExp
            ? `Batch ${b.batchNumber} (${b.medicine.name}) expired ${Math.abs(diffDays)} days ago with ${b.currentQuantity} units remaining. Quarantine & certified disposal required.`
            : `Batch ${b.batchNumber} (${b.medicine.name}) expires in ${diffDays} days (${b.currentQuantity} units). Apply FEFO priority rotation.`;

          await prisma.notification.create({
            data: {
              userId: u.id,
              title,
              message,
              type: 'EXPIRY',
              isRead: false,
              linkUrl: '/pharmacist/expiry-tracker',
            },
          });
          newAlertsCount++;
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Expiry alert generation scan completed. Generated ${newAlertsCount} new non-duplicate notifications.`,
      newAlertsCount,
      alertsGenerated: newAlertsCount,
      urgentBatchesEvaluated: urgentBatches.length,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to generate expiry alerts: ' + err.message });
  }
};

/**
 * FEFO (First Expiring, First Out) Stock Rotation Suggestions
 * Lists active medicines and recommends which batch lot to dispense first
 */
export const getFefoSuggestions = async (req, res) => {
  try {
    const now = new Date();

    const medicines = await prisma.medicine.findMany({
      where: { isActive: true, isArchived: false },
      include: {
        category: true,
        batches: {
          where: {
            status: 'ACTIVE',
            currentQuantity: { gt: 0 },
            expiryDate: { gte: now },
          },
          orderBy: { expiryDate: 'asc' },
        },
      },
    });

    const suggestions = medicines
      .filter((m) => m.batches.length > 0)
      .map((m) => {
        const primaryBatch = m.batches[0];
        const secondaryBatches = m.batches.slice(1);
        const diffDays = Math.ceil((new Date(primaryBatch.expiryDate) - now) / (1000 * 60 * 60 * 24));

        return {
          medicineId: m.id,
          medicineName: m.name,
          genericName: m.genericName,
          categoryName: m.category?.name,
          totalActiveStock: m.batches.reduce((sum, b) => sum + b.currentQuantity, 0),
          totalBatchesCount: m.batches.length,
          primaryDispenseBatch: {
            batchId: primaryBatch.id,
            batchNumber: primaryBatch.batchNumber,
            expiryDate: primaryBatch.expiryDate,
            daysRemaining: diffDays,
            availableQuantity: primaryBatch.currentQuantity,
            unitCost: primaryBatch.unitCost,
            sellingPrice: primaryBatch.sellingPrice,
            urgency: diffDays <= 30 ? 'HIGH' : (diffDays <= 90 ? 'MEDIUM' : 'NORMAL'),
          },
          subsequentBatches: secondaryBatches.map((b) => ({
            batchNumber: b.batchNumber,
            expiryDate: b.expiryDate,
            quantity: b.currentQuantity,
          })),
        };
      })
      .sort((a, b) => a.primaryDispenseBatch.daysRemaining - b.primaryDispenseBatch.daysRemaining);

    return res.status(200).json({ success: true, count: suggestions.length, suggestions });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to compile FEFO stock suggestions' });
  }
};
