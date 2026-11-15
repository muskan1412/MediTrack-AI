import prisma from '../prisma.js';

/**
 * MEDTRACK AI Background Scheduler Service
 * 
 * Manages automated scans for:
 * 1. Due Medicine Reminders (Reminder Due)
 * 2. Missed Medicine Reminders (Missed Reminder with strict clinical safety warning)
 * 3. Expiring & Expired Batches (Medicine Expiring Soon, Medicine Expired)
 * 4. Low Stock & Out-of-Stock Inventory (Low Stock, Out of Stock)
 * 
 * Strict Clinical Safety Rule:
 * Never automatically suggest taking double or additional doses when a reminder is missed.
 */

// Formats a Date object to "HH:MM" 24-hour time
const formatTimeHHMM = (date) => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Gets start and end of current local day
const getDayBounds = (date = new Date()) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
  return { start, end };
};

/**
 * 1. Scan Due Reminders
 * Identifies active reminders whose scheduled time matches the current window
 * and creates a 'Reminder Due' notification if one hasn't already been created today.
 */
export const scanDueReminders = async () => {
  const now = new Date();
  const currentHHMM = formatTimeHHMM(now);
  const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
  const { start: todayStart, end: todayEnd } = getDayBounds(now);

  let createdCount = 0;

  try {
    const activeReminders = await prisma.medicineReminder.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        OR: [
          { endDate: null },
          { endDate: { gte: todayStart } },
        ],
      },
      include: {
        patient: {
          include: {
            notificationPreference: true,
          },
        },
      },
    });

    for (const reminder of activeReminders) {
      // Check user preferences: reminderAlerts default true
      const prefs = reminder.patient?.notificationPreference;
      if (prefs && prefs.reminderAlerts === false) {
        continue;
      }

      // Check time window (within +/- 30 minutes of scheduled time)
      const [rHour, rMin] = (reminder.reminderTime || '08:00').split(':').map(Number);
      const reminderTotalMinutes = rHour * 60 + rMin;
      const minuteDiff = Math.abs(currentTotalMinutes - reminderTotalMinutes);

      // Trigger if within 30 minutes or exact match
      if (minuteDiff <= 30) {
        // Deduplicate: check if notification was already sent today for this reminder
        const existingNotification = await prisma.notification.findFirst({
          where: {
            userId: reminder.patientId,
            type: 'REMINDER',
            title: { startsWith: 'Reminder Due:' },
            message: { contains: reminder.medicineName },
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        });

        if (!existingNotification) {
          await prisma.notification.create({
            data: {
              userId: reminder.patientId,
              title: `Reminder Due: ${reminder.medicineName}`,
              message: `Time to take your scheduled dose of ${reminder.medicineName} (${reminder.dosage}). Scheduled for ${reminder.reminderTime}.${reminder.instructions ? ` Instructions: ${reminder.instructions}` : ''}`,
              type: 'REMINDER',
              linkUrl: '/patient/reminders',
              isRead: false,
            },
          });
          createdCount++;
        }
      }
    }
  } catch (err) {
    console.error('Error scanning due reminders:', err);
  }

  return { type: 'REMINDER_DUE', createdCount };
};

/**
 * 2. Scan Missed Reminders
 * Identifies active reminders whose scheduled time was more than 1 hour ago today,
 * where no dose log (TAKEN, SKIPPED, SNOOZED) exists, creates a MISSED log and
 * generates a 'Missed Reminder' notification with strict clinical safety instructions.
 */
export const scanMissedReminders = async () => {
  const now = new Date();
  const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
  const { start: todayStart, end: todayEnd } = getDayBounds(now);

  let missedLoggedCount = 0;
  let notificationsCount = 0;

  try {
    const activeReminders = await prisma.medicineReminder.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        OR: [
          { endDate: null },
          { endDate: { gte: todayStart } },
        ],
      },
      include: {
        patient: {
          include: {
            notificationPreference: true,
          },
        },
      },
    });

    for (const reminder of activeReminders) {
      const [rHour, rMin] = (reminder.reminderTime || '08:00').split(':').map(Number);
      const reminderTotalMinutes = rHour * 60 + rMin;

      // Check if scheduled time has passed by at least 60 minutes
      if (currentTotalMinutes - reminderTotalMinutes >= 60) {
        // Check if any log exists for this reminder today
        const existingLog = await prisma.reminderLog.findFirst({
          where: {
            patientId: reminder.patientId,
            reminderId: reminder.id,
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        });

        if (!existingLog) {
          // Create MISSED log with clinical safety notice
          await prisma.reminderLog.create({
            data: {
              patientId: reminder.patientId,
              reminderId: reminder.id,
              medicineName: reminder.medicineName,
              scheduledFor: new Date(now.getFullYear(), now.getMonth(), now.getDate(), rHour, rMin),
              status: 'MISSED',
              notes: 'Missed dose window. Clinical Safety Notice: Do not take double doses to make up for missed doses. Continue your regular schedule as prescribed.',
            },
          });
          missedLoggedCount++;
        }

        // Check if Missed Reminder notification was already sent today
        const existingNotification = await prisma.notification.findFirst({
          where: {
            userId: reminder.patientId,
            type: 'REMINDER',
            title: { startsWith: 'Missed Reminder:' },
            message: { contains: reminder.medicineName },
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        });

        const prefs = reminder.patient?.notificationPreference;
        if (!existingNotification && (!prefs || prefs.reminderAlerts !== false)) {
          await prisma.notification.create({
            data: {
              userId: reminder.patientId,
              title: `Missed Reminder: ${reminder.medicineName}`,
              message: `You missed your scheduled dose of ${reminder.medicineName} (${reminder.dosage}) scheduled for ${reminder.reminderTime}. Clinical Safety Warning: Never take a double dose to make up for a missed dose. Continue your regular schedule as advised by your physician.`,
              type: 'REMINDER',
              linkUrl: '/patient/medicine-history',
              isRead: false,
            },
          });
          notificationsCount++;
        }
      }
    }
  } catch (err) {
    console.error('Error scanning missed reminders:', err);
  }

  return { type: 'MISSED_REMINDER', missedLoggedCount, notificationsCount };
};

/**
 * 3. Scan Expiring & Expired Batches
 * Notifies pharmacists and admins of batches expiring soon (<= 30 days) or already expired.
 */
export const scanExpiringStock = async () => {
  const now = new Date();
  const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const { start: todayStart, end: todayEnd } = getDayBounds(now);

  let expiredAlertsCount = 0;
  let expiringSoonAlertsCount = 0;

  try {
    // Find staff to notify
    const staff = await prisma.user.findMany({
      where: {
        role: { in: ['PHARMACIST', 'ADMIN'] },
        isActive: true,
      },
      include: {
        notificationPreference: true,
      },
    });

    if (staff.length === 0) return { expiredAlertsCount, expiringSoonAlertsCount };

    // Batches already expired
    const expiredBatches = await prisma.medicineBatch.findMany({
      where: {
        expiryDate: { lte: now },
        currentQuantity: { gt: 0 },
        status: { in: ['ACTIVE', 'QUARANTINED'] },
      },
      include: { medicine: true },
    });

    for (const batch of expiredBatches) {
      for (const user of staff) {
        const prefs = user.notificationPreference;
        if (prefs && prefs.expiryThresholdAlerts === false) continue;

        const existing = await prisma.notification.findFirst({
          where: {
            userId: user.id,
            type: 'EXPIRY',
            title: 'Medicine Expired',
            message: { contains: batch.batchNumber },
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        });

        if (!existing) {
          await prisma.notification.create({
            data: {
              userId: user.id,
              title: 'Medicine Expired',
              message: `Batch ${batch.batchNumber} of ${batch.medicine?.name || 'Medicine'} expired on ${batch.expiryDate.toISOString().split('T')[0]}. Quantity ${batch.currentQuantity} must be immediately quarantined or disposed.`,
              type: 'EXPIRY',
              linkUrl: '/pharmacist/disposal-records',
              isRead: false,
            },
          });
          expiredAlertsCount++;
        }
      }
    }

    // Batches expiring within 30 days
    const expiringSoonBatches = await prisma.medicineBatch.findMany({
      where: {
        expiryDate: { gt: now, lte: thirtyDaysLater },
        currentQuantity: { gt: 0 },
        status: 'ACTIVE',
      },
      include: { medicine: true },
    });

    for (const batch of expiringSoonBatches) {
      const daysRemaining = Math.max(0, Math.ceil((new Date(batch.expiryDate) - now) / (1000 * 60 * 60 * 24)));

      for (const user of staff) {
        const prefs = user.notificationPreference;
        if (prefs && prefs.expiryThresholdAlerts === false) continue;

        // Deduplicate within the last 3 days
        const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
        const existing = await prisma.notification.findFirst({
          where: {
            userId: user.id,
            type: 'EXPIRY',
            title: 'Medicine Expiring Soon',
            message: { contains: batch.batchNumber },
            createdAt: { gte: threeDaysAgo },
          },
        });

        if (!existing) {
          await prisma.notification.create({
            data: {
              userId: user.id,
              title: 'Medicine Expiring Soon',
              message: `Batch ${batch.batchNumber} of ${batch.medicine?.name || 'Medicine'} expires in ${daysRemaining} days (${batch.expiryDate.toISOString().split('T')[0]}). Quantity remaining: ${batch.currentQuantity}.`,
              type: 'EXPIRY',
              linkUrl: '/pharmacist/expiry-tracker',
              isRead: false,
            },
          });
          expiringSoonAlertsCount++;
        }
      }
    }
  } catch (err) {
    console.error('Error scanning expiring stock:', err);
  }

  return { type: 'EXPIRY_SCAN', expiredAlertsCount, expiringSoonAlertsCount };
};

/**
 * 4. Scan Low Stock & Out of Stock
 * Notifies staff of deficit or depleted medicine inventories.
 */
export const scanLowStock = async () => {
  const now = new Date();
  const { start: todayStart, end: todayEnd } = getDayBounds(now);

  let lowStockAlertsCount = 0;
  let outOfStockAlertsCount = 0;

  try {
    const staff = await prisma.user.findMany({
      where: {
        role: { in: ['PHARMACIST', 'ADMIN'] },
        isActive: true,
      },
      include: {
        notificationPreference: true,
      },
    });

    if (staff.length === 0) return { lowStockAlertsCount, outOfStockAlertsCount };

    const medicines = await prisma.medicine.findMany({
      where: { isActive: true },
      include: {
        batches: {
          where: { status: 'ACTIVE' },
        },
      },
    });

    for (const med of medicines) {
      const totalStock = med.batches.reduce((sum, b) => sum + (b.currentQuantity || 0), 0);
      const minStock = med.minStockLevel || 10;

      for (const user of staff) {
        const prefs = user.notificationPreference;
        if (prefs && prefs.lowStockAlerts === false) continue;

        if (totalStock === 0) {
          // Out of stock
          const existing = await prisma.notification.findFirst({
            where: {
              userId: user.id,
              type: 'LOW_STOCK',
              title: 'Out of Stock',
              message: { contains: med.name },
              createdAt: { gte: todayStart, lte: todayEnd },
            },
          });

          if (!existing) {
            await prisma.notification.create({
              data: {
                userId: user.id,
                title: 'Out of Stock',
                message: `Critical: ${med.name} (${med.brandName || med.genericName || ''}) is completely out of stock across all active batches.`,
                type: 'LOW_STOCK',
                linkUrl: '/pharmacist/low-stock',
                isRead: false,
              },
            });
            outOfStockAlertsCount++;
          }
        } else if (totalStock <= minStock) {
          // Low stock
          const existing = await prisma.notification.findFirst({
            where: {
              userId: user.id,
              type: 'LOW_STOCK',
              title: 'Low Stock',
              message: { contains: med.name },
              createdAt: { gte: todayStart, lte: todayEnd },
            },
          });

          if (!existing) {
            await prisma.notification.create({
              data: {
                userId: user.id,
                title: 'Low Stock',
                message: `Warning: ${med.name} current stock (${totalStock} units) has fallen below minimum threshold (${minStock} units). Reorder suggested.`,
                type: 'LOW_STOCK',
                linkUrl: '/pharmacist/low-stock',
                isRead: false,
              },
            });
            lowStockAlertsCount++;
          }
        }
      }
    }
  } catch (err) {
    console.error('Error scanning low stock:', err);
  }

  return { type: 'STOCK_SCAN', lowStockAlertsCount, outOfStockAlertsCount };
};

/**
 * Run All Scheduled Scans
 */
export const runAllScheduledScans = async () => {
  const results = {};
  results.dueReminders = await scanDueReminders();
  results.missedReminders = await scanMissedReminders();
  results.expiringStock = await scanExpiringStock();
  results.lowStock = await scanLowStock();
  return results;
};

/**
 * Start Background Scheduler Loop
 */
let schedulerInterval = null;

export const startBackgroundScheduler = (intervalMs = 60000) => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
  }

  console.log(`[Scheduler] ⏰ MediTrack AI background scheduler started (Interval: ${intervalMs / 1000}s)`);

  // Run initial scan 5 seconds after startup
  setTimeout(() => {
    runAllScheduledScans().catch((e) => console.error('[Scheduler] Initial scan error:', e));
  }, 5000);

  schedulerInterval = setInterval(() => {
    runAllScheduledScans().catch((e) => console.error('[Scheduler] Periodic scan error:', e));
  }, intervalMs);

  return schedulerInterval;
};

export const stopBackgroundScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    console.log('[Scheduler] Background scheduler stopped');
  }
};
