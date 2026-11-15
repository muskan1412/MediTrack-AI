import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';

export const getPharmacistDashboard = async (req, res) => {
  try {
    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;

    const [
      totalMedicines,
      allBatches,
      allMedicines,
      recentDisposals,
      recentPurchases,
      recentTransactions,
    ] = await Promise.all([
      prisma.medicine.count({ where: { isActive: true, isArchived: false } }),
      prisma.medicineBatch.findMany({
        where: isPharm ? { pharmacyId: req.user.pharmacyId } : {},
        include: { medicine: true },
      }),
      prisma.medicine.findMany({
        where: { isActive: true, isArchived: false },
        include: {
          batches: isPharm ? { where: { pharmacyId: req.user.pharmacyId } } : true,
        },
      }),
      prisma.disposalRecord.findMany({
        where: isPharm ? { batch: { pharmacyId: req.user.pharmacyId } } : {},
        take: 5,
        orderBy: { disposalDate: 'desc' },
      }),
      prisma.purchaseOrder.findMany({
        where: isPharm ? { pharmacyId: req.user.pharmacyId } : {},
        take: 5,
        include: { supplier: true },
        orderBy: { orderDate: 'desc' },
      }),
      prisma.stockTransaction.findMany({
        where: isPharm ? { pharmacyId: req.user.pharmacyId } : {},
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          medicine: { select: { id: true, name: true, genericName: true } },
          batch: { select: { id: true, batchNumber: true } },
          user: { select: { id: true, name: true } },
        },
      }),
    ]);

    let availableStockUnits = 0;
    let expiredStockUnits = 0;
    let expiringSoonCount = 0;

    allBatches.forEach((b) => {
      const expDate = new Date(b.expiryDate);
      if (expDate < now || b.status === 'EXPIRED') {
        expiredStockUnits += b.currentQuantity;
      } else if (b.status === 'QUARANTINED') {
        // Quarantined stock must not be counted as available stock
      } else {
        availableStockUnits += b.currentQuantity;
        if (expDate <= thirtyDays && b.currentQuantity > 0) {
          expiringSoonCount++;
        }
      }
    });

    const lowStockMedicines = allMedicines.filter((m) => {
      const currentUnits = m.batches
        .filter((b) => b.status === 'ACTIVE' && new Date(b.expiryDate) > now)
        .reduce((sum, b) => sum + b.currentQuantity, 0);
      return currentUnits <= m.reorderThreshold;
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalMedicines,
        availableStockUnits,
        expiringSoonCount,
        expiredStockUnits,
        lowStockCount: lowStockMedicines.length,
      },
      lowStockList: lowStockMedicines.slice(0, 5),
      recentDisposals,
      recentPurchases,
      recentTransactions,
    });
  } catch (err) {
    console.error('Pharmacist dashboard error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve pharmacist dashboard stats' });
  }
};

export const getLowStock = async (req, res) => {
  try {
    const now = new Date();
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;

    const medicines = await prisma.medicine.findMany({
      where: { isActive: true, isArchived: false },
      include: {
        category: true,
        batches: {
          where: isPharm ? { pharmacyId: req.user.pharmacyId } : {},
          orderBy: { expiryDate: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    const evaluated = medicines.map((m) => {
      // BUSINESS RULE: Expired stock or Quarantined stock is EXCLUDED from available dispensing stock
      let availableStock = 0;
      let quarantinedStock = 0;
      let expiredStock = 0;

      m.batches.forEach((b) => {
        const isExp = new Date(b.expiryDate) < now || b.status === 'EXPIRED';
        if (isExp) {
          expiredStock += b.currentQuantity;
        } else if (b.status === 'QUARANTINED') {
          quarantinedStock += b.currentQuantity;
        } else if (b.status === 'ACTIVE') {
          availableStock += b.currentQuantity;
        }
      });

      const isOutOfStock = availableStock === 0;
      const isLowStock = availableStock <= m.reorderThreshold;
      const deficit = Math.max(0, m.reorderThreshold - availableStock);

      return {
        ...m,
        availableStock,
        quarantinedStock,
        expiredStock,
        totalPhysicalStock: availableStock + quarantinedStock + expiredStock,
        isOutOfStock,
        isLowStock,
        deficit,
        status: isOutOfStock ? 'OUT_OF_STOCK' : (isLowStock ? 'LOW_STOCK' : 'SUFFICIENT'),
      };
    });

    const lowStockItems = evaluated.filter((m) => m.isLowStock);
    const outOfStockItems = evaluated.filter((m) => m.isOutOfStock);

    return res.status(200).json({
      success: true,
      count: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      items: lowStockItems,
      lowStockItems: lowStockItems,
      outOfStockItems: outOfStockItems,
      allEvaluatedCount: evaluated.length,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve low stock items: ' + err.message });
  }
};

export const generateLowStockAlerts = async (req, res) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const medicines = await prisma.medicine.findMany({
      where: { isActive: true, isArchived: false },
      include: {
        batches: {
          where: {
            status: 'ACTIVE',
            expiryDate: { gte: now },
          },
        },
      },
    });

    const staff = await prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'PHARMACIST'] },
        isActive: true,
      },
    });

    let newAlertsCount = 0;

    for (const m of medicines) {
      const availableUnits = m.batches.reduce((sum, b) => sum + b.currentQuantity, 0);
      if (availableUnits <= m.reorderThreshold) {
        const isOut = availableUnits === 0;
        const title = isOut
          ? `Out of Stock: ${m.name}`
          : `Low Stock Alert: ${m.name}`;

        for (const u of staff) {
          const existing = await prisma.notification.findFirst({
            where: {
              userId: u.id,
              title,
              createdAt: { gte: sevenDaysAgo },
            },
          });

          if (!existing) {
            const message = isOut
              ? `Critical: ${m.name} (${m.genericName}) is completely OUT OF STOCK (0 units available). Immediate reorder required.`
              : `${m.name} current stock (${availableUnits} units) is at or below the safety reorder threshold of ${m.reorderThreshold} units. Deficit: ${m.reorderThreshold - availableUnits} units.`;

            await prisma.notification.create({
              data: {
                userId: u.id,
                title,
                message,
                type: 'LOW_STOCK',
                isRead: false,
                linkUrl: '/pharmacist/low-stock',
              },
            });
            newAlertsCount++;
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Low stock scan complete. Created ${newAlertsCount} new alerts without duplicates.`,
      newAlertsCount,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to generate low stock alerts: ' + err.message });
  }
};

// --- SUPPLIERS MANAGEMENT ---
export const getSuppliers = async (req, res) => {
  try {
    const { search, isActive } = req.query;
    const where = {};

    if (isActive !== undefined && isActive !== 'ALL') {
      where.isActive = isActive === 'true';
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { companyName: { contains: search } },
        { contactPerson: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { city: { contains: search } },
      ];
    }

    const suppliers = await prisma.supplier.findMany({
      where,
      include: {
        _count: {
          select: { purchaseOrders: true, batches: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return res.status(200).json({ success: true, suppliers });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve suppliers' });
  }
};

/**
 * Get Supplier Details and Full Purchase History
 */
export const getSupplierById = async (req, res) => {
  try {
    const { id } = req.params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        purchaseOrders: {
          include: {
            items: { include: { medicine: true } },
            pharmacy: { select: { id: true, name: true } },
          },
          orderBy: { orderDate: 'desc' },
        },
        batches: {
          include: {
            medicine: true,
          },
          orderBy: { expiryDate: 'asc' },
        },
      },
    });

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    const totalOrders = supplier.purchaseOrders.length;
    const completedOrders = supplier.purchaseOrders.filter((po) => po.status === 'RECEIVED').length;
    const totalSpent = supplier.purchaseOrders.reduce((sum, po) => sum + (po.totalAmount || 0), 0);
    const activeBatchesCount = supplier.batches.filter((b) => b.status === 'ACTIVE' && b.currentQuantity > 0).length;

    const analytics = {
      totalOrders,
      completedOrders,
      totalSpent: Math.round(totalSpent * 100) / 100,
      activeBatchesDelivered: activeBatchesCount,
    };

    return res.status(200).json({
      success: true,
      supplier,
      analytics,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve supplier details: ' + err.message });
  }
};

export const createSupplier = async (req, res) => {
  try {
    const { name, companyName, contactPerson, email, phone, address, city, state, rating = 4.5, paymentTerms, isActive = true } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Supplier name is required' });
    }

    const supplier = await prisma.supplier.create({
      data: {
        name,
        companyName: companyName || null,
        contactPerson: contactPerson || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        city: city || null,
        state: state || null,
        rating: parseFloat(rating) || 4.5,
        paymentTerms: paymentTerms || 'Net 30',
        isActive: Boolean(isActive),
      },
    });

    await logAudit({
      req,
      action: 'CREATE_SUPPLIER',
      module: 'SUPPLIERS',
      details: `Created new supplier: ${supplier.name} (${supplier.companyName || 'Independent'})`,
    });

    return res.status(201).json({ success: true, message: 'Supplier created successfully', supplier });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create supplier' });
  }
};

export const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, companyName, contactPerson, email, phone, address, city, state, rating, paymentTerms, isActive } = req.body;

    const updated = await prisma.supplier.update({
      where: { id },
      data: {
        name: name !== undefined ? name : undefined,
        companyName: companyName !== undefined ? companyName : undefined,
        contactPerson: contactPerson !== undefined ? contactPerson : undefined,
        email: email !== undefined ? email : undefined,
        phone: phone !== undefined ? phone : undefined,
        address: address !== undefined ? address : undefined,
        city: city !== undefined ? city : undefined,
        state: state !== undefined ? state : undefined,
        rating: rating !== undefined ? parseFloat(rating) : undefined,
        paymentTerms: paymentTerms !== undefined ? paymentTerms : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      },
    });

    await logAudit({
      req,
      action: 'UPDATE_SUPPLIER',
      module: 'SUPPLIERS',
      details: `Updated supplier details for ${updated.name}`,
    });

    return res.status(200).json({ success: true, message: 'Supplier updated successfully', supplier: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update supplier' });
  }
};

export const deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    // Check relations
    const [posCount, batchesCount] = await Promise.all([
      prisma.purchaseOrder.count({ where: { supplierId: id } }),
      prisma.medicineBatch.count({ where: { supplierId: id } }),
    ]);

    if (posCount > 0 || batchesCount > 0) {
      // Soft-archive to preserve relational audit history
      const archived = await prisma.supplier.update({
        where: { id },
        data: { isActive: false },
      });

      await logAudit({
        req,
        action: 'ARCHIVE_SUPPLIER',
        module: 'SUPPLIERS',
        details: `Archived supplier ${archived.name} (has active historical records)`,
      });

      return res.status(200).json({
        success: true,
        message: 'Supplier has existing orders/batches; status transitioned to INACTIVE (Archived).',
        supplier: archived,
      });
    }

    await prisma.supplier.delete({ where: { id } });

    await logAudit({
      req,
      action: 'DELETE_SUPPLIER',
      module: 'SUPPLIERS',
      details: `Deleted supplier ID: ${id}`,
    });

    return res.status(200).json({ success: true, message: 'Supplier permanently deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete supplier: ' + err.message });
  }
};

// --- PURCHASE ORDERS ---
export const getPurchaseOrders = async (req, res) => {
  try {
    const { status, supplierId, search } = req.query;
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const where = {};

    if (isPharm) where.pharmacyId = req.user.pharmacyId;
    if (status && status !== 'ALL') where.status = status;
    if (supplierId) where.supplierId = supplierId;

    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { invoiceNumber: { contains: search } },
        { supplier: { name: { contains: search } } },
      ];
    }

    const orders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: true,
        pharmacy: { select: { id: true, name: true, licenseNumber: true } },
        items: {
          include: { medicine: true },
        },
      },
      orderBy: { orderDate: 'desc' },
    });

    return res.status(200).json({ success: true, count: orders.length, orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve purchase orders' });
  }
};

/**
 * Get Single Purchase Order Details
 */
export const getPurchaseOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        pharmacy: true,
        items: {
          include: { medicine: true },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Purchase order not found' });
    }

    if (req.user.role === 'PHARMACIST' && req.user.pharmacyId && order.pharmacyId && order.pharmacyId !== req.user.pharmacyId) {
      return res.status(403).json({ success: false, message: 'Forbidden: Access restricted to your assigned pharmacy orders' });
    }

    return res.status(200).json({ success: true, order });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve purchase order details' });
  }
};

export const createPurchaseOrder = async (req, res) => {
  try {
    const { supplierId, orderDate, expectedDate, invoiceNumber, notes, items, pharmacyId } = req.body;

    if (!supplierId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Supplier and at least one purchase item are required.',
      });
    }

    const orderNumber = 'PO-2026-' + Math.floor(1000 + Math.random() * 9000);
    const invoiceNum = invoiceNumber || 'INV-2026-' + Math.floor(1000 + Math.random() * 9000);
    const assignedPharmacyId = (req.user.role === 'PHARMACIST' && req.user.pharmacyId)
      ? req.user.pharmacyId
      : (pharmacyId || req.user.pharmacyId || null);

    let totalAmount = 0;

    const orderItemsData = items.map((item) => {
      const qty = parseInt(item.quantity, 10);
      const price = parseFloat(item.unitPrice);
      const lineTotal = qty * price;
      totalAmount += lineTotal;

      return {
        medicineId: item.medicineId,
        batchId: item.batchId || null,
        quantity: qty,
        unitPrice: price,
        totalAmount: lineTotal,
        batchNumber: item.batchNumber || null,
        manufactureDate: item.manufactureDate ? new Date(item.manufactureDate) : null,
        expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
      };
    });

    const po = await prisma.purchaseOrder.create({
      data: {
        orderNumber,
        invoiceNumber: invoiceNum,
        supplierId,
        pharmacyId: assignedPharmacyId,
        orderDate: orderDate ? new Date(orderDate) : new Date(),
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        notes,
        totalAmount,
        status: 'PENDING',
        items: {
          create: orderItemsData,
        },
      },
      include: {
        supplier: true,
        items: { include: { medicine: true } },
      },
    });

    await logAudit({
      req,
      action: 'CREATE_PURCHASE_ORDER',
      module: 'INVENTORY',
      details: `Created Purchase Order ${po.orderNumber} (Invoice: ${invoiceNum}) for ${po.supplier.name} ($${totalAmount.toFixed(2)})`,
    });

    return res.status(201).json({
      success: true,
      message: 'Purchase order created successfully',
      order: po,
    });
  } catch (err) {
    console.error('createPurchaseOrder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create purchase order: ' + err.message });
  }
};

export const receivePurchaseOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const po = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        items: { include: { medicine: true } },
        supplier: true,
      },
    });

    if (!po) {
      return res.status(404).json({ success: false, message: 'Purchase order not found' });
    }

    if (po.status === 'RECEIVED') {
      return res.status(400).json({ success: false, message: 'Order has already been confirmed and received into inventory' });
    }

    if (req.user.role === 'PHARMACIST' && req.user.pharmacyId && po.pharmacyId && po.pharmacyId !== req.user.pharmacyId) {
      return res.status(403).json({ success: false, message: 'Forbidden: You can only confirm orders for your assigned pharmacy' });
    }

    const now = new Date();
    const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    // Atomic transaction for receiving order, creating/updating batches, and logging stock transactions
    const updatedPo = await prisma.$transaction(async (tx) => {
      for (const item of po.items) {
        const batchNum = item.batchNumber || `BAT-${po.orderNumber.replace('PO-', '')}-${Math.floor(10 + Math.random() * 90)}`;
        const mfg = item.manufactureDate || now;
        const exp = item.expiryDate || oneYearLater;

        let existingBatch = null;
        if (item.batchId) {
          existingBatch = await tx.medicineBatch.findUnique({ where: { id: item.batchId } });
        }
        if (!existingBatch) {
          existingBatch = await tx.medicineBatch.findUnique({
            where: {
              batchNumber_medicineId: {
                batchNumber: batchNum,
                medicineId: item.medicineId,
              },
            },
          });
        }

        let targetBatchId;
        let prevQty = 0;
        let newQty = item.quantity;

        if (existingBatch) {
          prevQty = existingBatch.currentQuantity;
          newQty = prevQty + item.quantity;
          targetBatchId = existingBatch.id;

          await tx.medicineBatch.update({
            where: { id: existingBatch.id },
            data: {
              currentQuantity: newQty,
              supplierId: po.supplierId,
              pharmacyId: po.pharmacyId || existingBatch.pharmacyId,
              unitCost: item.unitPrice,
              purchasePrice: item.unitPrice,
              status: 'ACTIVE',
            },
          });
        } else {
          const createdBatch = await tx.medicineBatch.create({
            data: {
              batchNumber: batchNum,
              medicineId: item.medicineId,
              pharmacyId: po.pharmacyId,
              supplierId: po.supplierId,
              manufactureDate: mfg,
              expiryDate: exp,
              initialQuantity: item.quantity,
              currentQuantity: item.quantity,
              unitCost: item.unitPrice,
              purchasePrice: item.unitPrice,
              sellingPrice: Math.round(item.unitPrice * 1.35 * 100) / 100,
              status: 'ACTIVE',
              barcode: 'BAR-' + Math.floor(100000000000 + Math.random() * 900000000000),
            },
          });
          targetBatchId = createdBatch.id;
        }

        // Record stock transaction for each line item received
        await tx.stockTransaction.create({
          data: {
            type: 'INBOUND',
            medicineId: item.medicineId,
            batchId: targetBatchId,
            pharmacyId: po.pharmacyId,
            userId: req.user.id,
            quantity: item.quantity,
            previousQuantity: prevQty,
            newQuantity: newQty,
            reason: `Confirmed inbound purchase order stock from ${po.supplier.name}`,
            referenceNumber: po.invoiceNumber || po.orderNumber,
          },
        });
      }

      return await tx.purchaseOrder.update({
        where: { id },
        data: {
          status: 'RECEIVED',
          receivedDate: now,
        },
        include: {
          supplier: true,
          items: { include: { medicine: true } },
        },
      });
    });

    await logAudit({
      req,
      action: 'RECEIVE_PURCHASE_ORDER',
      module: 'INVENTORY',
      details: `Received & confirmed Purchase Order ${po.orderNumber} (Invoice: ${po.invoiceNumber || 'N/A'}) into inventory with atomic transaction`,
    });

    return res.status(200).json({
      success: true,
      message: 'Purchase order confirmed and received into dispensary inventory successfully',
      order: updatedPo,
    });
  } catch (err) {
    console.error('receivePurchaseOrder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to receive purchase order: ' + err.message });
  }
};

/**
 * Purchase Reports & Financial Spend Analytics
 */
export const getPurchaseReports = async (req, res) => {
  try {
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const where = isPharm ? { pharmacyId: req.user.pharmacyId } : {};

    const orders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: true,
        items: { include: { medicine: true } },
      },
      orderBy: { orderDate: 'desc' },
    });

    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const receivedOrders = orders.filter((o) => o.status === 'RECEIVED');
    const pendingOrders = orders.filter((o) => o.status === 'PENDING');

    // Supplier spend breakdown
    const supplierSpend = {};
    orders.forEach((o) => {
      const name = o.supplier?.name || 'Unknown';
      supplierSpend[name] = (supplierSpend[name] || 0) + o.totalAmount;
    });

    const topSuppliers = Object.entries(supplierSpend)
      .map(([name, amount]) => ({ name, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => b.amount - a.amount);

    return res.status(200).json({
      success: true,
      totalOrders,
      totalSpent: Math.round(totalSpent * 100) / 100,
      receivedOrders,
      pendingOrders,
      summary: {
        totalOrders,
        totalSpent: Math.round(totalSpent * 100) / 100,
        receivedCount: receivedOrders.length,
        pendingCount: pendingOrders.length,
        receivedSpent: Math.round(receivedOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0) * 100) / 100,
      },
      topSuppliers,
      orders,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to compile purchase reports: ' + err.message });
  }
};

export const updatePurchaseOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: { status },
      include: { supplier: true },
    });

    return res.status(200).json({ success: true, message: 'Order status updated', order: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update order status' });
  }
};

export const updateOrderStatus = updatePurchaseOrderStatus;

// --- DISPOSAL RECORDS & SAFE DESTRUCTION ---
export const getDisposalRecords = async (req, res) => {
  try {
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const where = isPharm ? { batch: { pharmacyId: req.user.pharmacyId } } : {};

    const records = await prisma.disposalRecord.findMany({
      where,
      include: {
        pharmacist: { select: { id: true, name: true, email: true, licenseNumber: true } },
        batch: true,
      },
      orderBy: { disposalDate: 'desc' },
    });
    return res.status(200).json({ success: true, records });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve disposal records' });
  }
};

export const createDisposalRecord = async (req, res) => {
  try {
    const { batchId, quantity, reason, disposalMethod, witnessName, notes } = req.body;

    if (!batchId || !quantity || !reason || !disposalMethod) {
      return res.status(400).json({
        success: false,
        message: 'Batch ID, quantity, disposal reason, and method are required.',
      });
    }

    const batch = await prisma.medicineBatch.findUnique({
      where: { id: batchId },
      include: { medicine: true },
    });

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    const disposeQty = parseInt(quantity, 10);
    if (disposeQty > batch.currentQuantity) {
      return res.status(400).json({
        success: false,
        message: `Disposal quantity (${disposeQty}) exceeds available batch stock (${batch.currentQuantity}).`,
      });
    }

    const certNum = 'DISP-CERT-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    const newQty = batch.currentQuantity - disposeQty;

    // Atomic transaction for deducting batch stock, creating disposal certificate, and creating stock transaction
    const record = await prisma.$transaction(async (tx) => {
      await tx.medicineBatch.update({
        where: { id: batch.id },
        data: {
          currentQuantity: newQty,
          status: newQty === 0 ? 'DEPLETED' : batch.status,
        },
      });

      const disposal = await tx.disposalRecord.create({
        data: {
          batchId: batch.id,
          medicineName: `${batch.medicine.name} (${batch.medicine.genericName})`,
          batchNumber: batch.batchNumber,
          quantity: disposeQty,
          reason,
          disposalMethod,
          pharmacistId: req.user.id,
          witnessName: witnessName || 'Clinical Inspector',
          certificateNumber: certNum,
          disposalDate: new Date(),
          notes,
        },
        include: { pharmacist: true },
      });

      await tx.stockTransaction.create({
        data: {
          type: 'DISPOSAL',
          medicineId: batch.medicineId,
          batchId: batch.id,
          pharmacyId: batch.pharmacyId,
          userId: req.user.id,
          quantity: -disposeQty,
          previousQuantity: batch.currentQuantity,
          newQuantity: newQty,
          reason: `Certified disposal (${reason}) via ${disposalMethod}`,
          referenceNumber: certNum,
        },
      });

      return disposal;
    });

    await logAudit({
      req,
      action: 'DISPOSE_MEDICINE',
      module: 'DISPOSAL',
      details: `Safely disposed ${disposeQty} units of ${batch.medicine.name} (Batch: ${batch.batchNumber}). Method: ${disposalMethod}. Certificate: ${certNum}`,
    });

    return res.status(201).json({
      success: true,
      message: 'Disposal logged successfully and certified destruction receipt generated',
      record,
    });
  } catch (err) {
    console.error('createDisposalRecord error:', err);
    return res.status(500).json({ success: false, message: 'Failed to log medicine disposal: ' + err.message });
  }
};

// --- STOCK TRANSACTIONS LEDGER ---
export const getStockTransactions = async (req, res) => {
  try {
    const { medicineId, batchId, type, search, limit = 100 } = req.query;
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const where = {};

    if (isPharm) where.pharmacyId = req.user.pharmacyId;
    if (medicineId) where.medicineId = medicineId;
    if (batchId) where.batchId = batchId;
    if (type && type !== 'ALL') where.type = type;

    if (search) {
      where.OR = [
        { referenceNumber: { contains: search } },
        { reason: { contains: search } },
        { medicine: { name: { contains: search } } },
        { batch: { batchNumber: { contains: search } } },
      ];
    }

    const transactions = await prisma.stockTransaction.findMany({
      where,
      include: {
        medicine: { select: { id: true, name: true, genericName: true, dosageForm: true, strength: true } },
        batch: { select: { id: true, batchNumber: true, expiryDate: true, status: true } },
        user: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(250, parseInt(limit, 10) || 100),
    });

    return res.status(200).json({ success: true, count: transactions.length, transactions });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve stock transactions' });
  }
};

// --- INVENTORY REPORTS DATA ---
export const getInventoryReportsData = async (req, res) => {
  try {
    const isPharm = req.user.role === 'PHARMACIST' && req.user.pharmacyId;
    const batchWhere = isPharm ? { pharmacyId: req.user.pharmacyId } : {};
    const poWhere = isPharm ? { pharmacyId: req.user.pharmacyId } : {};
    const txWhere = isPharm ? { pharmacyId: req.user.pharmacyId } : {};
    const dispWhere = isPharm ? { batch: { pharmacyId: req.user.pharmacyId } } : {};

    const [medicines, batches, disposals, purchases, stockTransactions] = await Promise.all([
      prisma.medicine.findMany({
        where: { isActive: true },
        include: {
          category: true,
          batches: isPharm ? { where: { pharmacyId: req.user.pharmacyId } } : true,
        },
      }),
      prisma.medicineBatch.findMany({
        where: batchWhere,
        include: { medicine: { include: { category: true } } },
      }),
      prisma.disposalRecord.findMany({
        where: dispWhere,
        orderBy: { disposalDate: 'desc' },
      }),
      prisma.purchaseOrder.findMany({
        where: poWhere,
        include: { supplier: true, items: { include: { medicine: true } } },
      }),
      prisma.stockTransaction.findMany({
        where: txWhere,
        take: 25,
        orderBy: { createdAt: 'desc' },
        include: { medicine: true, user: { select: { name: true, role: true } } },
      }),
    ]);

    const totalInventoryValuation = batches.reduce(
      (sum, b) => sum + (b.currentQuantity * b.unitCost),
      0
    );

    const now = new Date();
    const expiredValuation = batches
      .filter((b) => new Date(b.expiryDate) < now || b.status === 'EXPIRED')
      .reduce((sum, b) => sum + (b.currentQuantity * b.unitCost), 0);

    return res.status(200).json({
      success: true,
      data: {
        totalValuation: Math.round(totalInventoryValuation * 100) / 100,
        expiredValuation: Math.round(expiredValuation * 100) / 100,
        medicines,
        batches,
        disposals,
        purchases,
        stockTransactions,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to compile inventory report data' });
  }
};
