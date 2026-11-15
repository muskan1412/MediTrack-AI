import prisma from '../prisma.js';
import bcrypt from 'bcryptjs';
import { logAudit } from '../middleware/audit.js';

export const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalPharmacies,
      totalMedicines,
      totalBatches,
      allBatches,
      pendingPrescriptions,
      allMedicines,
      recentAudits,
      categories,
      stockTransactions,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.pharmacy.count(),
      prisma.medicine.count({ where: { isActive: true } }),
      prisma.medicineBatch.count(),
      prisma.medicineBatch.findMany({
        include: { medicine: true, pharmacy: true, supplier: true },
      }),
      prisma.prescription.count({ where: { status: 'PENDING' } }),
      prisma.medicine.findMany({
        where: { isActive: true },
        include: {
          batches: { where: { status: 'ACTIVE' } },
          category: true,
        },
      }),
      prisma.auditLog.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.category.findMany({
        include: {
          medicines: {
            include: { batches: true },
          },
        },
      }),
      prisma.stockTransaction.findMany({
        take: 100,
        orderBy: { createdAt: 'desc' },
        include: { medicine: true },
      }),
    ]);

    // 1. Calculate Expired Batches
    const expiredBatchesList = allBatches.filter(
      (b) => new Date(b.expiryDate) < now || b.status === 'EXPIRED'
    );
    const expiredValuationLoss = expiredBatchesList.reduce(
      (sum, b) => sum + (b.currentQuantity || 0) * (b.purchasePrice || b.unitCost || 0),
      0
    );

    // 2. Calculate Expiring Soon (< 30 days and not yet expired)
    const expiringSoonBatches = allBatches.filter(
      (b) =>
        new Date(b.expiryDate) >= now &&
        new Date(b.expiryDate) <= thirtyDaysFromNow &&
        (b.currentQuantity || 0) > 0 &&
        b.status === 'ACTIVE'
    );

    // 3. Calculate Low Stock Medicines
    const lowStockMedicines = allMedicines.filter((m) => {
      const activeStock = m.batches.reduce((sum, b) => sum + (b.currentQuantity || 0), 0);
      const threshold = m.minStockLevel || m.reorderThreshold || 10;
      return activeStock <= threshold;
    });

    // 4. Calculate Total Active Inventory Units & Valuation
    let totalStockUnits = 0;
    let totalInventoryValuation = 0;
    allBatches.forEach((b) => {
      if (b.status === 'ACTIVE' && new Date(b.expiryDate) >= now) {
        totalStockUnits += b.currentQuantity || 0;
        totalInventoryValuation += (b.currentQuantity || 0) * (b.purchasePrice || b.unitCost || 0);
      }
    });

    // 5. Expiry Status Distribution (Safe, Warning, Critical, Expired)
    let safeCount = 0;
    let warningCount = 0;
    let criticalCount = 0;
    let expiredCount = 0;

    allBatches.forEach((b) => {
      const exp = new Date(b.expiryDate);
      if (exp < now || b.status === 'EXPIRED') {
        expiredCount += b.currentQuantity || 0;
      } else if (exp <= thirtyDaysFromNow) {
        criticalCount += b.currentQuantity || 0;
      } else if (exp <= ninetyDaysFromNow) {
        warningCount += b.currentQuantity || 0;
      } else {
        safeCount += b.currentQuantity || 0;
      }
    });

    const expiryDistribution = [
      { name: 'Safe (>90d)', value: safeCount, color: '#10B981' },
      { name: 'Warning (31-90d)', value: warningCount, color: '#F59E0B' },
      { name: 'Critical (1-30d)', value: criticalCount, color: '#EF4444' },
      { name: 'Expired', value: expiredCount, color: '#991B1B' },
    ];

    // 6. Category Distribution
    const categoryDistribution = categories.map((cat) => {
      const totalUnits = cat.medicines.reduce(
        (cSum, m) => cSum + m.batches.reduce((bSum, b) => bSum + (b.currentQuantity || 0), 0),
        0
      );
      return {
        name: cat.name,
        medicinesCount: cat.medicines.length,
        stockUnits: totalUnits,
      };
    });

    // 7. Monthly Stock Movement (derived from actual stockTransactions)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyStockMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]}`;
      monthlyStockMap[key] = { month: key, inbound: 0, outbound: 0, adjustment: 0, year: d.getFullYear(), monthIdx: d.getMonth() };
    }

    stockTransactions.forEach((tx) => {
      const txDate = new Date(tx.createdAt);
      const mKey = monthNames[txDate.getMonth()];
      if (monthlyStockMap[mKey]) {
        if (tx.type === 'INBOUND') {
          monthlyStockMap[mKey].inbound += Math.abs(tx.quantity);
        } else if (tx.type === 'OUTBOUND') {
          monthlyStockMap[mKey].outbound += Math.abs(tx.quantity);
        } else {
          monthlyStockMap[mKey].adjustment += Math.abs(tx.quantity);
        }
      }
    });

    const monthlyStockMovement = Object.values(monthlyStockMap);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalPharmacies,
        totalMedicines,
        totalBatches,
        expiredBatches: expiredBatchesList.length,
        expiredBatchesCount: expiredBatchesList.length,
        expiringMedicines: expiringSoonBatches.length,
        expiringSoonCount: expiringSoonBatches.length,
        lowStock: lowStockMedicines.length,
        lowStockCount: lowStockMedicines.length,
        pendingPrescriptions,
        pendingVerifications: pendingPrescriptions,
        totalStockUnits,
        totalInventoryValuation: Math.round(totalInventoryValuation * 100) / 100,
        expiredValuationLoss: Math.round(expiredValuationLoss * 100) / 100,
      },
      categoryDistribution,
      expiryDistribution,
      monthlyStockMovement,
      recentAudits,
    });
  } catch (err) {
    console.error('Admin dashboard stats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard metrics: ' + err.message });
  }
};

// --- USER MANAGEMENT ---
export const getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const where = {};

    if (role && role !== 'ALL') {
      where.role = role;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { licenseNumber: { contains: search } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      include: { pharmacy: true },
      orderBy: { createdAt: 'desc' },
    });

    const safeUsers = users.map(({ password, ...u }) => u);
    return res.status(200).json({ success: true, users: safeUsers });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load users' });
  }
};

export const createUser = async (req, res) => {
  try {
    const { email, password, name, role, phone, licenseNumber, specialization, pharmacyId, isActive = true } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        name,
        role,
        phone,
        licenseNumber,
        specialization,
        pharmacyId: pharmacyId || null,
        isActive,
      },
    });

    await logAudit({
      req,
      action: 'CREATE_USER',
      module: 'USERS',
      details: `Created new user ${user.name} (${user.email}) with role ${user.role}`,
    });

    const { password: _, ...userData } = user;
    return res.status(201).json({ success: true, message: 'User created successfully', user: userData });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create user' });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, phone, licenseNumber, specialization, pharmacyId, isActive, password } = req.body;

    const dataToUpdate = {
      name: name !== undefined ? name : undefined,
      role: role !== undefined ? role : undefined,
      phone: phone !== undefined ? phone : undefined,
      licenseNumber: licenseNumber !== undefined ? licenseNumber : undefined,
      specialization: specialization !== undefined ? specialization : undefined,
      pharmacyId: pharmacyId !== undefined ? pharmacyId : undefined,
      isActive: isActive !== undefined ? isActive : undefined,
    };

    if (password && password.trim() !== '') {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
      include: { pharmacy: true },
    });

    await logAudit({
      req,
      action: 'UPDATE_USER',
      module: 'USERS',
      details: `Updated user ${updated.name} (${updated.email})`,
    });

    const { password: _, ...userData } = updated;
    return res.status(200).json({ success: true, message: 'User updated successfully', user: userData });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update user' });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own administrative account' });
    }

    const user = await prisma.user.delete({ where: { id } });

    await logAudit({
      req,
      action: 'DELETE_USER',
      module: 'USERS',
      details: `Deleted user ${user.name} (${user.email})`,
    });

    return res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
};

// --- PHARMACY MANAGEMENT ---
export const getPharmacies = async (req, res) => {
  try {
    const pharmacies = await prisma.pharmacy.findMany({
      include: {
        _count: {
          select: { users: true, batches: true, purchaseOrders: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json({ success: true, pharmacies });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve pharmacies' });
  }
};

export const createPharmacy = async (req, res) => {
  try {
    const { name, licenseNumber, address, city, state, postalCode, phone, email } = req.body;
    if (!name || !licenseNumber || !address || !city || !state) {
      return res.status(400).json({ success: false, message: 'Name, license number, address, city and state are required' });
    }

    const pharmacy = await prisma.pharmacy.create({
      data: { name, licenseNumber, address, city, state, postalCode, phone, email, isActive: true },
    });

    await logAudit({
      req,
      action: 'CREATE_PHARMACY',
      module: 'PHARMACIES',
      details: `Created pharmacy ${pharmacy.name} (${pharmacy.licenseNumber})`,
    });

    return res.status(201).json({ success: true, message: 'Pharmacy registered successfully', pharmacy });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to register pharmacy' });
  }
};

export const updatePharmacy = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, licenseNumber, address, city, state, postalCode, phone, email, isActive } = req.body;

    const pharmacy = await prisma.pharmacy.update({
      where: { id },
      data: { name, licenseNumber, address, city, state, postalCode, phone, email, isActive },
    });

    await logAudit({
      req,
      action: 'UPDATE_PHARMACY',
      module: 'PHARMACIES',
      details: `Updated pharmacy ${pharmacy.name}`,
    });

    return res.status(200).json({ success: true, message: 'Pharmacy updated successfully', pharmacy });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update pharmacy' });
  }
};

export const deletePharmacy = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.pharmacy.delete({ where: { id } });

    await logAudit({
      req,
      action: 'DELETE_PHARMACY',
      module: 'PHARMACIES',
      details: `Deleted pharmacy ID: ${id}`,
    });

    return res.status(200).json({ success: true, message: 'Pharmacy removed successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete pharmacy' });
  }
};

/**
 * Get Single Pharmacy Details & Analytics
 */
export const getPharmacyById = async (req, res) => {
  try {
    const { id } = req.params;
    const now = new Date();
    const day30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const pharmacy = await prisma.pharmacy.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true,
            licenseNumber: true,
            isActive: true,
            createdAt: true,
          },
        },
        batches: {
          include: {
            medicine: true,
            supplier: true,
          },
          orderBy: { expiryDate: 'asc' },
        },
        purchaseOrders: {
          take: 10,
          orderBy: { orderDate: 'desc' },
          include: { supplier: true, items: true },
        },
      },
    });

    if (!pharmacy) {
      return res.status(404).json({ success: false, message: 'Pharmacy not found' });
    }

    // Analytics calculations
    let totalStockUnits = 0;
    let inventoryValuation = 0;
    let expiredBatchesCount = 0;
    let criticalExpiryCount = 0;

    pharmacy.batches.forEach((b) => {
      const exp = new Date(b.expiryDate);
      const val = b.currentQuantity * (b.purchasePrice || b.unitCost || 0);
      if (exp < now || b.status === 'EXPIRED') {
        expiredBatchesCount++;
      } else {
        totalStockUnits += b.currentQuantity;
        inventoryValuation += val;
        if (exp <= day30 && b.currentQuantity > 0) {
          criticalExpiryCount++;
        }
      }
    });

    const analytics = {
      totalStaff: pharmacy.users.length,
      pharmacistsCount: pharmacy.users.filter((u) => u.role === 'PHARMACIST').length,
      totalBatches: pharmacy.batches.length,
      totalStockUnits,
      inventoryValuation: Math.round(inventoryValuation * 100) / 100,
      expiredBatchesCount,
      criticalExpiryCount,
      totalPurchaseOrders: pharmacy.purchaseOrders.length,
    };

    return res.status(200).json({
      success: true,
      pharmacy,
      analytics,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve pharmacy details: ' + err.message });
  }
};

/**
 * Get Pharmacy-Specific Inventory
 */
export const getPharmacyInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { search, status } = req.query;
    const now = new Date();

    const where = { pharmacyId: id };
    if (status && status !== 'ALL') where.status = status;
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
        supplier: true,
      },
      orderBy: { expiryDate: 'asc' },
    });

    return res.status(200).json({
      success: true,
      count: batches.length,
      batches: batches.map((b) => ({
        ...b,
        daysRemaining: Math.ceil((new Date(b.expiryDate) - now) / (1000 * 60 * 60 * 24)),
        valuation: Math.round(b.currentQuantity * (b.purchasePrice || b.unitCost || 0) * 100) / 100,
      })),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve pharmacy inventory: ' + err.message });
  }
};

/**
 * Assign Staff / Pharmacist to Pharmacy
 */
export const assignUserToPharmacy = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    const pharmacy = await prisma.pharmacy.findUnique({ where: { id } });
    if (!pharmacy) {
      return res.status(404).json({ success: false, message: 'Pharmacy not found' });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { pharmacyId: id },
      select: { id: true, name: true, email: true, role: true, pharmacyId: true },
    });

    await logAudit({
      req,
      action: 'ASSIGN_PHARMACY_STAFF',
      module: 'PHARMACIES',
      details: `Assigned user ${user.name} (${user.role}) to ${pharmacy.name}`,
    });

    return res.status(200).json({
      success: true,
      message: `User ${user.name} successfully assigned to ${pharmacy.name}`,
      user,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to assign user to pharmacy' });
  }
};

/**
 * Unassign Staff from Pharmacy
 */
export const unassignUserFromPharmacy = async (req, res) => {
  try {
    const { id, userId } = req.params;

    const user = await prisma.user.update({
      where: { id: userId },
      data: { pharmacyId: null },
      select: { id: true, name: true, email: true, role: true, pharmacyId: true },
    });

    await logAudit({
      req,
      action: 'UNASSIGN_PHARMACY_STAFF',
      module: 'PHARMACIES',
      details: `Unassigned user ${user.name} from pharmacy ID: ${id}`,
    });

    return res.status(200).json({
      success: true,
      message: `User ${user.name} unassigned from pharmacy`,
      user,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to unassign user from pharmacy' });
  }
};

/**
 * Get Pharmacists For Assignment
 */
export const getPharmacistsForAssignment = async (req, res) => {
  try {
    const pharmacists = await prisma.user.findMany({
      where: {
        role: { in: ['PHARMACIST', 'ADMIN'] },
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        licenseNumber: true,
        pharmacyId: true,
        pharmacy: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
    });

    return res.status(200).json({ success: true, pharmacists });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve pharmacists for assignment' });
  }
};

// --- CATEGORY MANAGEMENT ---
export const getCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { medicines: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    return res.status(200).json({ success: true, categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve categories' });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, description, storageTemp } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const category = await prisma.category.create({
      data: { name, description, storageTemp },
    });

    await logAudit({
      req,
      action: 'CREATE_CATEGORY',
      module: 'CATEGORIES',
      details: `Created category ${category.name}`,
    });

    return res.status(201).json({ success: true, message: 'Category created', category });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create category' });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, storageTemp } = req.body;

    const category = await prisma.category.update({
      where: { id },
      data: { name, description, storageTemp },
    });

    await logAudit({
      req,
      action: 'UPDATE_CATEGORY',
      module: 'CATEGORIES',
      details: `Updated category ${category.name}`,
    });

    return res.status(200).json({ success: true, message: 'Category updated', category });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update category' });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.category.delete({ where: { id } });

    await logAudit({
      req,
      action: 'DELETE_CATEGORY',
      module: 'CATEGORIES',
      details: `Deleted category ID: ${id}`,
    });

    return res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Cannot delete category that contains medicines.' });
  }
};

// --- AUDIT LOGS ---
export const getAuditLogs = async (req, res) => {
  try {
    const { module, action, limit = 100 } = req.query;
    const where = {};
    if (module && module !== 'ALL') where.module = module;
    if (action && action !== 'ALL') where.action = action;

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
    });

    return res.status(200).json({ success: true, logs });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load audit logs' });
  }
};

// --- SETTINGS ---
export const getSettings = async (req, res) => {
  try {
    const settings = await prisma.systemSetting.findMany();
    const settingsObj = {};
    settings.forEach((s) => {
      settingsObj[s.key] = s.value;
    });
    return res.status(200).json({ success: true, settings: settingsObj });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const settingsUpdates = req.body; // { key: value, ... }

    for (const [key, value] of Object.entries(settingsUpdates)) {
      await prisma.systemSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }

    await logAudit({
      req,
      action: 'UPDATE_SETTINGS',
      module: 'SYSTEM',
      details: 'Updated global system settings & thresholds',
    });

    return res.status(200).json({ success: true, message: 'System settings saved successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update system settings' });
  }
};

// =================== COMPREHENSIVE ANALYTICS (REAL MYSQL DATA) ===================

export const getSystemAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const [
      batches,
      categories,
      stockTransactions,
      purchaseOrders,
      disposals,
    ] = await Promise.all([
      prisma.medicineBatch.findMany({
        include: { medicine: { include: { category: true } }, pharmacy: true, supplier: true },
      }),
      prisma.category.findMany({
        include: { medicines: { include: { batches: true } } },
      }),
      prisma.stockTransaction.findMany({
        take: 300,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.purchaseOrder.findMany({
        include: { supplier: true, items: true },
        orderBy: { orderDate: 'desc' },
      }),
      prisma.disposalRecord.findMany({
        include: { batch: true },
        orderBy: { disposalDate: 'desc' },
      }),
    ]);

    // 1. Monthly Inventory Growth (Past 6 Months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyGrowthMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = monthNames[d.getMonth()];
      monthlyGrowthMap[mStr] = {
        month: mStr,
        inbound: 0,
        outbound: 0,
        netGrowth: 0,
        totalPurchased: 0,
        disposedUnits: 0,
      };
    }

    stockTransactions.forEach((tx) => {
      const txDate = new Date(tx.createdAt);
      const mStr = monthNames[txDate.getMonth()];
      if (monthlyGrowthMap[mStr]) {
        if (tx.type === 'INBOUND') {
          monthlyGrowthMap[mStr].inbound += Math.abs(tx.quantity);
        } else if (tx.type === 'OUTBOUND') {
          monthlyGrowthMap[mStr].outbound += Math.abs(tx.quantity);
        } else if (tx.type === 'DISPOSAL') {
          monthlyGrowthMap[mStr].disposedUnits += Math.abs(tx.quantity);
        }
        monthlyGrowthMap[mStr].netGrowth += tx.quantity;
      }
    });

    const monthlyInventoryGrowth = Object.values(monthlyGrowthMap);

    // 2. Medicine Category Distribution
    const categoryDistribution = categories.map((cat) => {
      let totalUnits = 0;
      let totalValuation = 0;
      cat.medicines.forEach((m) => {
        m.batches.forEach((b) => {
          totalUnits += b.currentQuantity || 0;
          totalValuation += (b.currentQuantity || 0) * (b.purchasePrice || b.unitCost || 0);
        });
      });
      return {
        name: cat.name,
        medicinesCount: cat.medicines.length,
        stockUnits: totalUnits,
        valuation: Math.round(totalValuation * 100) / 100,
      };
    });

    // 3. Expiry Status Distribution
    let safeCount = 0;
    let safeUnits = 0;
    let warningCount = 0;
    let warningUnits = 0;
    let criticalCount = 0;
    let criticalUnits = 0;
    let expiredCount = 0;
    let expiredUnits = 0;

    batches.forEach((b) => {
      const exp = new Date(b.expiryDate);
      const q = b.currentQuantity || 0;
      if (exp < now || b.status === 'EXPIRED') {
        expiredCount++;
        expiredUnits += q;
      } else if (exp <= thirtyDaysFromNow) {
        criticalCount++;
        criticalUnits += q;
      } else if (exp <= ninetyDaysFromNow) {
        warningCount++;
        warningUnits += q;
      } else {
        safeCount++;
        safeUnits += q;
      }
    });

    const expiryStatusDistribution = [
      { name: 'Safe (>90d)', batches: safeCount, units: safeUnits, color: '#10B981' },
      { name: 'Warning (31-90d)', batches: warningCount, units: warningUnits, color: '#F59E0B' },
      { name: 'Critical (1-30d)', batches: criticalCount, units: criticalUnits, color: '#EF4444' },
      { name: 'Expired', batches: expiredCount, units: expiredUnits, color: '#991B1B' },
    ];

    // 4. Monthly Stock Movement
    const monthlyStockMovement = monthlyInventoryGrowth.map((m) => ({
      month: m.month,
      inbound: m.inbound,
      outbound: m.outbound,
      adjustments: Math.abs(m.netGrowth - (m.inbound - m.outbound)),
      disposals: m.disposedUnits,
    }));

    // 5. Purchase Trends (Past 6 Months from PurchaseOrder)
    const purchaseTrendsMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = monthNames[d.getMonth()];
      purchaseTrendsMap[mStr] = {
        month: mStr,
        orderCount: 0,
        totalSpend: 0,
        itemsCount: 0,
      };
    }

    purchaseOrders.forEach((po) => {
      const poDate = new Date(po.orderDate || po.createdAt);
      const mStr = monthNames[poDate.getMonth()];
      if (purchaseTrendsMap[mStr]) {
        purchaseTrendsMap[mStr].orderCount++;
        purchaseTrendsMap[mStr].totalSpend += po.totalAmount || 0;
        purchaseTrendsMap[mStr].itemsCount += po.items?.length || 0;
      }
    });

    const purchaseTrends = Object.values(purchaseTrendsMap).map((pt) => ({
      ...pt,
      totalSpend: Math.round(pt.totalSpend * 100) / 100,
    }));

    // 6. Disposal Statistics
    const disposalsByReason = {};
    const disposalsByMethod = {};
    let totalDisposedUnits = 0;
    let totalEstimatedLoss = 0;

    disposals.forEach((d) => {
      totalDisposedUnits += d.quantity || 0;
      const unitCost = d.batch?.purchasePrice || d.batch?.unitCost || 12.5;
      totalEstimatedLoss += (d.quantity || 0) * unitCost;

      disposalsByReason[d.reason] = (disposalsByReason[d.reason] || 0) + (d.quantity || 0);
      disposalsByMethod[d.disposalMethod] = (disposalsByMethod[d.disposalMethod] || 0) + (d.quantity || 0);
    });

    const disposalReasonBreakdown = Object.entries(disposalsByReason).map(([reason, quantity]) => ({
      reason,
      quantity,
    }));

    const disposalMethodBreakdown = Object.entries(disposalsByMethod).map(([method, quantity]) => ({
      method,
      quantity,
    }));

    return res.status(200).json({
      success: true,
      analytics: {
        monthlyInventoryGrowth,
        categoryDistribution,
        expiryStatusDistribution,
        monthlyStockMovement,
        purchaseTrends,
        disposalStatistics: {
          totalDisposedRecords: disposals.length,
          totalDisposedUnits,
          totalEstimatedLoss: Math.round(totalEstimatedLoss * 100) / 100,
          reasonBreakdown: disposalReasonBreakdown,
          methodBreakdown: disposalMethodBreakdown,
        },
      },
    });
  } catch (err) {
    console.error('getSystemAnalytics error:', err);
    return res.status(500).json({ success: false, message: 'Failed to compile system analytics: ' + err.message });
  }
};

// =================== 10 DISTINCT REPORTS GENERATOR ===================

export const getReportData = async (req, res) => {
  try {
    const { reportType } = req.params;
    const {
      startDate,
      endDate,
      categoryId,
      pharmacyId,
      expiryStatus,
      supplierId,
      search,
    } = req.query;

    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), 0, 1);
    const end = endDate ? new Date(endDate) : new Date(now.getFullYear() + 1, 11, 31);
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const ninetyDays = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    let rows = [];
    let title = 'System Report';
    let summary = {};

    switch (reportType) {
      // 1. Medicine Inventory Report
      case 'inventory':
      case 'medicine-inventory': {
        title = 'Medicine Inventory Valuation & Stock Report';
        const where = { isActive: true };
        if (categoryId && categoryId !== 'ALL') where.categoryId = categoryId;
        if (search) {
          where.OR = [
            { name: { contains: search } },
            { genericName: { contains: search } },
            { brandName: { contains: search } },
          ];
        }

        const medicines = await prisma.medicine.findMany({
          where,
          include: {
            category: true,
            batches: {
              where: {
                status: 'ACTIVE',
                ...(pharmacyId && pharmacyId !== 'ALL' ? { pharmacyId } : {}),
              },
            },
          },
          orderBy: { name: 'asc' },
        });

        rows = medicines.map((m) => {
          const totalUnits = m.batches.reduce((sum, b) => sum + (b.currentQuantity || 0), 0);
          const valuation = totalUnits * (m.unitPrice || 0);
          return {
            id: m.id,
            medicineName: m.name,
            genericName: m.genericName,
            brandName: m.brandName || m.name,
            category: m.category?.name || 'General',
            stockUnits: totalUnits,
            minStockLevel: m.minStockLevel || 10,
            unitPrice: m.unitPrice || 0,
            valuation: Math.round(valuation * 100) / 100,
            requiresPrescription: m.prescriptionRequired ? 'YES' : 'NO',
            batchesCount: m.batches.length,
          };
        });

        const totalValuation = rows.reduce((s, r) => s + r.valuation, 0);
        const totalUnits = rows.reduce((s, r) => s + r.stockUnits, 0);
        summary = { totalItems: rows.length, totalUnits, totalValuation: Math.round(totalValuation * 100) / 100 };
        break;
      }

      // 2. Batch Report
      case 'batches':
      case 'batch-report': {
        title = 'Batch-Wise Dispensary Lots Audit';
        const where = {};
        if (pharmacyId && pharmacyId !== 'ALL') where.pharmacyId = pharmacyId;
        if (supplierId && supplierId !== 'ALL') where.supplierId = supplierId;
        if (search) {
          where.OR = [
            { batchNumber: { contains: search } },
            { medicine: { name: { contains: search } } },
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

        rows = batches.map((b) => {
          const daysRemaining = Math.ceil((new Date(b.expiryDate) - now) / (1000 * 60 * 60 * 24));
          const val = (b.currentQuantity || 0) * (b.purchasePrice || b.unitCost || 0);
          return {
            id: b.id,
            batchNumber: b.batchNumber,
            medicineName: b.medicine?.name || 'Medication',
            pharmacy: b.pharmacy?.name || 'Main Dispensary',
            supplier: b.supplier?.name || 'Primary Supplier',
            manufactureDate: b.manufactureDate ? b.manufactureDate.toISOString().split('T')[0] : 'N/A',
            expiryDate: b.expiryDate.toISOString().split('T')[0],
            daysRemaining,
            currentQuantity: b.currentQuantity || 0,
            purchasePrice: b.purchasePrice || b.unitCost || 0,
            sellingPrice: b.sellingPrice || (b.purchasePrice ? b.purchasePrice * 1.3 : 0),
            valuation: Math.round(val * 100) / 100,
            status: b.status,
          };
        });

        summary = {
          totalBatches: rows.length,
          totalQuantity: rows.reduce((s, r) => s + r.currentQuantity, 0),
          totalValuation: Math.round(rows.reduce((s, r) => s + r.valuation, 0) * 100) / 100,
        };
        break;
      }

      // 3. Expired Medicine Report
      case 'expired':
      case 'expired-medicines': {
        title = 'Expired Batches & Financial Loss Audit';
        const where = {
          OR: [
            { expiryDate: { lte: now } },
            { status: 'EXPIRED' },
          ],
        };
        if (pharmacyId && pharmacyId !== 'ALL') where.pharmacyId = pharmacyId;

        const batches = await prisma.medicineBatch.findMany({
          where,
          include: { medicine: true, pharmacy: true, supplier: true },
          orderBy: { expiryDate: 'asc' },
        });

        rows = batches.map((b) => {
          const loss = (b.currentQuantity || 0) * (b.purchasePrice || b.unitCost || 0);
          return {
            id: b.id,
            batchNumber: b.batchNumber,
            medicineName: b.medicine?.name || 'Medication',
            pharmacy: b.pharmacy?.name || 'Main Dispensary',
            supplier: b.supplier?.name || 'Supplier',
            expiryDate: b.expiryDate.toISOString().split('T')[0],
            expiredQuantity: b.currentQuantity || 0,
            unitCost: b.purchasePrice || b.unitCost || 0,
            lossValuation: Math.round(loss * 100) / 100,
            status: b.status,
          };
        });

        summary = {
          expiredBatchesCount: rows.length,
          totalExpiredUnits: rows.reduce((s, r) => s + r.expiredQuantity, 0),
          totalLossValuation: Math.round(rows.reduce((s, r) => s + r.lossValuation, 0) * 100) / 100,
        };
        break;
      }

      // 4. Expiring Medicine Report
      case 'expiring':
      case 'expiring-medicines': {
        title = 'Critical & Warning Expiry Forecasting Report';
        const where = {
          expiryDate: { gt: now, lte: ninetyDays },
          currentQuantity: { gt: 0 },
          status: 'ACTIVE',
        };
        if (pharmacyId && pharmacyId !== 'ALL') where.pharmacyId = pharmacyId;

        const batches = await prisma.medicineBatch.findMany({
          where,
          include: { medicine: true, pharmacy: true, supplier: true },
          orderBy: { expiryDate: 'asc' },
        });

        rows = batches.map((b) => {
          const days = Math.ceil((new Date(b.expiryDate) - now) / (1000 * 60 * 60 * 24));
          const val = (b.currentQuantity || 0) * (b.purchasePrice || b.unitCost || 0);
          return {
            id: b.id,
            batchNumber: b.batchNumber,
            medicineName: b.medicine?.name || 'Medication',
            pharmacy: b.pharmacy?.name || 'Main Dispensary',
            expiryDate: b.expiryDate.toISOString().split('T')[0],
            daysRemaining: days,
            riskLevel: days <= 30 ? 'CRITICAL' : 'WARNING',
            quantity: b.currentQuantity || 0,
            valuationAtRisk: Math.round(val * 100) / 100,
          };
        });

        summary = {
          expiringBatchesCount: rows.length,
          criticalCount: rows.filter((r) => r.riskLevel === 'CRITICAL').length,
          warningCount: rows.filter((r) => r.riskLevel === 'WARNING').length,
          totalValuationAtRisk: Math.round(rows.reduce((s, r) => s + r.valuationAtRisk, 0) * 100) / 100,
        };
        break;
      }

      // 5. Low Stock Report
      case 'low-stock': {
        title = 'Inventory Deficit & Reorder Analysis Report';
        const medicines = await prisma.medicine.findMany({
          where: { isActive: true },
          include: {
            batches: { where: { status: 'ACTIVE' } },
            category: true,
          },
        });

        const lowStock = medicines.filter((m) => {
          const activeUnits = m.batches.reduce((sum, b) => sum + (b.currentQuantity || 0), 0);
          return activeUnits <= (m.minStockLevel || 10);
        });

        rows = lowStock.map((m) => {
          const activeUnits = m.batches.reduce((sum, b) => sum + (b.currentQuantity || 0), 0);
          const threshold = m.minStockLevel || 10;
          return {
            id: m.id,
            medicineName: m.name,
            genericName: m.genericName,
            category: m.category?.name || 'General',
            currentUnits: activeUnits,
            minStockThreshold: threshold,
            deficit: Math.max(0, threshold - activeUnits),
            recommendedOrder: Math.max(20, threshold * 2 - activeUnits),
            stockStatus: activeUnits === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
          };
        });

        summary = {
          totalDeficitMedicines: rows.length,
          outOfStockCount: rows.filter((r) => r.stockStatus === 'OUT_OF_STOCK').length,
          lowStockCount: rows.filter((r) => r.stockStatus === 'LOW_STOCK').length,
        };
        break;
      }

      // 6. Supplier Report
      case 'suppliers':
      case 'supplier-report': {
        title = 'Supplier Directory & Procurement Performance Report';
        const suppliers = await prisma.supplier.findMany({
          include: {
            purchaseOrders: true,
            batches: true,
          },
          orderBy: { name: 'asc' },
        });

        rows = suppliers.map((s) => {
          const totalSpend = s.purchaseOrders.reduce((sum, po) => sum + (po.totalAmount || 0), 0);
          return {
            id: s.id,
            supplierName: s.name,
            companyName: s.companyName || s.name,
            contactPerson: s.contactPerson || 'N/A',
            phone: s.phone || 'N/A',
            email: s.email || 'N/A',
            rating: s.rating || 4.5,
            status: s.isActive ? 'ACTIVE' : 'INACTIVE',
            totalOrders: s.purchaseOrders.length,
            totalSpend: Math.round(totalSpend * 100) / 100,
            activeBatchesSupplied: s.batches.filter((b) => b.status === 'ACTIVE').length,
          };
        });

        summary = {
          totalSuppliers: rows.length,
          totalPurchasesAmount: Math.round(rows.reduce((s, r) => s + r.totalSpend, 0) * 100) / 100,
        };
        break;
      }

      // 7. Purchase Report
      case 'purchases':
      case 'purchase-report': {
        title = 'Procurement Orders & Expenditure Ledger';
        const where = {
          orderDate: { gte: start, lte: end },
        };
        if (supplierId && supplierId !== 'ALL') where.supplierId = supplierId;
        if (pharmacyId && pharmacyId !== 'ALL') where.pharmacyId = pharmacyId;

        const pos = await prisma.purchaseOrder.findMany({
          where,
          include: { supplier: true, pharmacy: true, items: true },
          orderBy: { orderDate: 'desc' },
        });

        rows = pos.map((po) => ({
          id: po.id,
          orderNumber: po.orderNumber,
          invoiceNumber: po.invoiceNumber || 'N/A',
          supplier: po.supplier?.name || 'Supplier',
          pharmacy: po.pharmacy?.name || 'Main Dispensary',
          orderDate: po.orderDate.toISOString().split('T')[0],
          expectedDate: po.expectedDate ? po.expectedDate.toISOString().split('T')[0] : 'N/A',
          status: po.status,
          totalAmount: Math.round((po.totalAmount || 0) * 100) / 100,
          itemsCount: po.items.length,
        }));

        summary = {
          totalOrdersCount: rows.length,
          totalExpenditure: Math.round(rows.reduce((s, r) => s + r.totalAmount, 0) * 100) / 100,
        };
        break;
      }

      // 8. Disposal Report
      case 'disposals':
      case 'disposal-report': {
        title = 'Certified Biomedical Waste Destruction Report';
        const where = {
          disposalDate: { gte: start, lte: end },
        };

        const disposals = await prisma.disposalRecord.findMany({
          where,
          include: { pharmacist: true },
          orderBy: { disposalDate: 'desc' },
        });

        rows = disposals.map((d) => ({
          id: d.id,
          certificateNumber: d.certificateNumber,
          medicineName: d.medicineName,
          batchNumber: d.batchNumber,
          quantity: d.quantity,
          reason: d.reason,
          disposalMethod: d.disposalMethod,
          witnessName: d.witnessName || 'Clinical Witness',
          pharmacist: d.pharmacist?.name || 'Licensed Pharmacist',
          disposalDate: d.disposalDate.toISOString().split('T')[0],
        }));

        summary = {
          totalDestructionRecords: rows.length,
          totalDestroyedUnits: rows.reduce((s, r) => s + r.quantity, 0),
        };
        break;
      }

      // 9. Monthly Stock Report
      case 'monthly-stock':
      case 'stock-movement': {
        title = 'Monthly Stock Transaction Audit Ledger';
        const where = {
          createdAt: { gte: start, lte: end },
        };
        if (pharmacyId && pharmacyId !== 'ALL') where.pharmacyId = pharmacyId;

        const txs = await prisma.stockTransaction.findMany({
          where,
          include: { medicine: true, batch: true, user: true },
          orderBy: { createdAt: 'desc' },
          take: 200,
        });

        rows = txs.map((t) => ({
          id: t.id,
          date: t.createdAt.toISOString().replace('T', ' ').substring(0, 16),
          type: t.type,
          medicineName: t.medicine?.name || 'Medication',
          batchNumber: t.batch?.batchNumber || 'N/A',
          quantityChange: t.quantity > 0 ? `+${t.quantity}` : `${t.quantity}`,
          previousQty: t.previousQuantity,
          newQty: t.newQuantity,
          reason: t.reason || 'Routine inventory update',
          referenceNumber: t.referenceNumber || 'N/A',
          authorizedUser: t.user?.name || 'System Staff',
        }));

        summary = {
          totalTransactions: rows.length,
          inboundCount: rows.filter((r) => r.type === 'INBOUND').length,
          outboundCount: rows.filter((r) => r.type === 'OUTBOUND').length,
          adjustmentCount: rows.filter((r) => r.type === 'ADJUSTMENT').length,
        };
        break;
      }

      // 10. User Activity Report
      case 'user-activity':
      case 'activity-report': {
        title = 'Administrative User Activity & Audit Log';
        const where = {
          createdAt: { gte: start, lte: end },
        };
        if (search) {
          where.OR = [
            { action: { contains: search } },
            { module: { contains: search } },
            { details: { contains: search } },
          ];
        }

        const logs = await prisma.auditLog.findMany({
          where,
          include: { user: true },
          orderBy: { createdAt: 'desc' },
          take: 200,
        });

        rows = logs.map((l) => ({
          id: l.id,
          timestamp: l.createdAt.toISOString().replace('T', ' ').substring(0, 19),
          userName: l.user?.name || 'System User',
          userRole: l.user?.role || 'SYSTEM',
          module: l.module,
          action: l.action,
          details: l.details,
          ipAddress: l.ipAddress || '127.0.0.1',
        }));

        summary = {
          totalAuditEntries: rows.length,
        };
        break;
      }

      default:
        return res.status(400).json({ success: false, message: `Unknown report type: ${reportType}` });
    }

    return res.status(200).json({
      success: true,
      reportType,
      title,
      dateRange: { start: start.toISOString().split('T')[0], end: end.toISOString().split('T')[0] },
      summary,
      count: rows.length,
      rows,
    });
  } catch (err) {
    console.error('getReportData error:', err);
    return res.status(500).json({ success: false, message: 'Failed to generate report: ' + err.message });
  }
};

// =================== MEDICINE SAFETY REFERENCE CRUD ===================

export const getMedicineReferences = async (req, res) => {
  try {
    const { search } = req.query;
    const where = {};
    if (search) {
      where.OR = [
        { medicineName: { contains: search } },
        { genericName: { contains: search } },
      ];
    }

    const references = await prisma.medicineSafetyReference.findMany({
      where,
      orderBy: { medicineName: 'asc' },
    });

    return res.status(200).json({ success: true, count: references.length, references });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve medicine safety references' });
  }
};

export const createMedicineReference = async (req, res) => {
  try {
    const {
      medicineName,
      genericName,
      pregnancyCategory = 'C',
      renalAdjustment,
      hepaticAdjustment,
      blackBoxWarning,
      contraindications,
      commonSideEffects,
      dosageGuidelines,
    } = req.body;

    if (!medicineName || !genericName || !contraindications) {
      return res.status(400).json({
        success: false,
        message: 'Medicine name, generic name, and contraindications are mandatory for clinical reference monographs',
      });
    }

    const ref = await prisma.medicineSafetyReference.create({
      data: {
        medicineName: medicineName.trim(),
        genericName: genericName.trim(),
        pregnancyCategory,
        renalAdjustment,
        hepaticAdjustment,
        blackBoxWarning,
        contraindications,
        commonSideEffects,
        dosageGuidelines,
      },
    });

    await logAudit({
      req,
      action: 'CREATE_SAFETY_MONOGRAPH',
      module: 'CLINICAL_REFERENCES',
      details: `Created safety reference monograph for ${ref.medicineName} (${ref.genericName})`,
    });

    return res.status(201).json({ success: true, message: 'Medicine reference created successfully', reference: ref });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Safety monograph for this medicine name already exists' });
    }
    return res.status(500).json({ success: false, message: 'Failed to create medicine safety reference: ' + err.message });
  }
};

export const updateMedicineReference = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      medicineName,
      genericName,
      pregnancyCategory,
      renalAdjustment,
      hepaticAdjustment,
      blackBoxWarning,
      contraindications,
      commonSideEffects,
      dosageGuidelines,
    } = req.body;

    const updated = await prisma.medicineSafetyReference.update({
      where: { id },
      data: {
        medicineName: medicineName !== undefined ? medicineName.trim() : undefined,
        genericName: genericName !== undefined ? genericName.trim() : undefined,
        pregnancyCategory: pregnancyCategory !== undefined ? pregnancyCategory : undefined,
        renalAdjustment: renalAdjustment !== undefined ? renalAdjustment : undefined,
        hepaticAdjustment: hepaticAdjustment !== undefined ? hepaticAdjustment : undefined,
        blackBoxWarning: blackBoxWarning !== undefined ? blackBoxWarning : undefined,
        contraindications: contraindications !== undefined ? contraindications : undefined,
        commonSideEffects: commonSideEffects !== undefined ? commonSideEffects : undefined,
        dosageGuidelines: dosageGuidelines !== undefined ? dosageGuidelines : undefined,
      },
    });

    await logAudit({
      req,
      action: 'UPDATE_SAFETY_MONOGRAPH',
      module: 'CLINICAL_REFERENCES',
      details: `Updated safety monograph for ${updated.medicineName}`,
    });

    return res.status(200).json({ success: true, message: 'Medicine reference updated', reference: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update medicine reference' });
  }
};

export const deleteMedicineReference = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await prisma.medicineSafetyReference.delete({ where: { id } });

    await logAudit({
      req,
      action: 'DELETE_SAFETY_MONOGRAPH',
      module: 'CLINICAL_REFERENCES',
      details: `Deleted safety monograph for ${deleted.medicineName}`,
    });

    return res.status(200).json({ success: true, message: 'Medicine reference deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete medicine reference' });
  }
};
