import prisma from '../prisma.js';
import { runAllScheduledScans } from '../services/schedulerService.js';

/**
 * Get all notifications for current user with filtering, pagination, and category metrics
 */
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, isRead, search, limit = 60 } = req.query;

    const where = { userId };

    if (type && type !== 'ALL') {
      where.type = type;
    }

    if (isRead !== undefined && isRead !== '') {
      where.isRead = isRead === 'true' || isRead === true;
    }

    if (search && search.trim()) {
      where.OR = [
        { title: { contains: search.trim() } },
        { message: { contains: search.trim() } },
      ];
    }

    const [notifications, unreadCount, countsByType] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Number(limit) || 60,
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
      prisma.notification.groupBy({
        by: ['type'],
        where: { userId },
        _count: { _all: true },
      }),
    ]);

    const counts = {
      ALL: notifications.length,
      EXPIRY: 0,
      LOW_STOCK: 0,
      PRESCRIPTION: 0,
      REMINDER: 0,
      SYSTEM: 0,
    };
    countsByType.forEach((c) => {
      counts[c.type] = c._count._all;
    });

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      counts,
    });
  } catch (err) {
    console.error('getNotifications error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve notifications' });
  }
};

/**
 * Mark a single notification as read
 */
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return res.status(200).json({ success: true, message: 'Notification marked as read', notification: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to mark notification as read' });
  }
};

/**
 * Mark all notifications as read for current user
 */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      updatedCount: result.count,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to mark all as read' });
  }
};

/**
 * Delete a single notification
 */
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    await prisma.notification.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Notification deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete notification' });
  }
};

/**
 * Clear all notifications for current user
 */
export const clearAllNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await prisma.notification.deleteMany({
      where: { userId },
    });

    return res.status(200).json({
      success: true,
      message: 'Notification history cleared',
      deletedCount: result.count,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to clear notifications' });
  }
};

/**
 * Get user notification preferences
 */
export const getPreferences = async (req, res) => {
  try {
    const userId = req.user.id;

    let preferences = await prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!preferences) {
      preferences = await prisma.notificationPreference.create({
        data: {
          userId,
          emailAlerts: true,
          pushAlerts: true,
          expiryThresholdAlerts: true,
          lowStockAlerts: true,
          reminderAlerts: true,
        },
      });
    }

    return res.status(200).json({
      success: true,
      preferences,
    });
  } catch (err) {
    console.error('getPreferences error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve notification preferences' });
  }
};

/**
 * Update user notification preferences
 */
export const updatePreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      emailAlerts,
      pushAlerts,
      expiryThresholdAlerts,
      lowStockAlerts,
      reminderAlerts,
    } = req.body;

    const preferences = await prisma.notificationPreference.upsert({
      where: { userId },
      update: {
        emailAlerts: emailAlerts !== undefined ? Boolean(emailAlerts) : undefined,
        pushAlerts: pushAlerts !== undefined ? Boolean(pushAlerts) : undefined,
        expiryThresholdAlerts: expiryThresholdAlerts !== undefined ? Boolean(expiryThresholdAlerts) : undefined,
        lowStockAlerts: lowStockAlerts !== undefined ? Boolean(lowStockAlerts) : undefined,
        reminderAlerts: reminderAlerts !== undefined ? Boolean(reminderAlerts) : undefined,
      },
      create: {
        userId,
        emailAlerts: emailAlerts !== undefined ? Boolean(emailAlerts) : true,
        pushAlerts: pushAlerts !== undefined ? Boolean(pushAlerts) : true,
        expiryThresholdAlerts: expiryThresholdAlerts !== undefined ? Boolean(expiryThresholdAlerts) : true,
        lowStockAlerts: lowStockAlerts !== undefined ? Boolean(lowStockAlerts) : true,
        reminderAlerts: reminderAlerts !== undefined ? Boolean(reminderAlerts) : true,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated successfully',
      preferences,
    });
  } catch (err) {
    console.error('updatePreferences error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update notification preferences' });
  }
};

/**
 * Manually trigger background scheduler scan (useful for testing and instant diagnostic refresh)
 */
export const triggerSchedulerScan = async (req, res) => {
  try {
    const results = await runAllScheduledScans();
    return res.status(200).json({
      success: true,
      message: 'Diagnostic scheduler scan completed',
      results,
    });
  } catch (err) {
    console.error('triggerSchedulerScan error:', err);
    return res.status(500).json({ success: false, message: 'Scheduler scan failed: ' + err.message });
  }
};
