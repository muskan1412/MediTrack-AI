import prisma from '../prisma.js';

export const logAudit = async ({ req, userId, userName, role, action, module, details }) => {
  try {
    const ipAddress = req?.headers['x-forwarded-for'] || req?.socket?.remoteAddress || '127.0.0.1';
    await prisma.auditLog.create({
      data: {
        userId: userId || req?.user?.id || null,
        userName: userName || req?.user?.name || 'System / Anonymous',
        role: role || req?.user?.role || 'SYSTEM',
        action,
        module,
        details: typeof details === 'object' ? JSON.stringify(details) : details,
        ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      },
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};
