import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';
import { parsePrescriptionFromText } from '../services/aiService.js';

export const getPatientDashboard = async (req, res) => {
  try {
    const patientId = req.user.id;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [prescriptions, reminders, todayLogs] = await Promise.all([
      prisma.prescription.findMany({
        where: { patientId },
        include: { items: true, doctor: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.medicineReminder.findMany({
        where: { patientId, isActive: true },
        orderBy: { reminderTime: 'asc' },
      }),
      prisma.reminderLog.findMany({
        where: {
          patientId,
          createdAt: { gte: todayStart },
        },
      }),
    ]);

    // Build active medicines from verified prescriptions
    const activePrescriptions = prescriptions.filter((p) => p.status === 'VERIFIED');
    const myMedicinesList = [];
    activePrescriptions.forEach((p) => {
      p.items.forEach((item) => {
        myMedicinesList.push({
          id: item.id,
          prescriptionNumber: p.prescriptionNumber,
          medicineName: item.medicineName,
          dosage: item.dosage,
          frequency: item.frequency,
          duration: item.duration,
          instructions: item.instructions,
          prescribedBy: p.doctor ? p.doctor.name : 'Attending Physician',
          prescribedDate: p.createdAt,
        });
      });
    });

    // Determine which reminders have been logged today
    const upcomingReminders = reminders.map((r) => {
      const logged = todayLogs.find((l) => l.reminderId === r.id);
      return {
        ...r,
        status: logged ? logged.status : 'PENDING',
        takenAt: logged ? logged.takenAt : null,
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalPrescriptions: prescriptions.length,
        activeMedicinesCount: myMedicinesList.length,
        remindersCount: reminders.length,
        todayDosesTaken: todayLogs.filter((l) => l.status === 'TAKEN').length,
        todayDosesTotal: reminders.length,
      },
      myMedicines: myMedicinesList.slice(0, 5),
      upcomingReminders,
      recentPrescriptions: prescriptions.slice(0, 3),
    });
  } catch (err) {
    console.error('Patient dashboard error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve patient dashboard' });
  }
};

export const getMyMedicines = async (req, res) => {
  try {
    const patientId = req.user.id;

    const prescriptions = await prisma.prescription.findMany({
      where: { patientId, status: 'VERIFIED' },
      include: {
        items: { include: { medicine: true } },
        doctor: { select: { name: true, specialization: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const list = [];
    prescriptions.forEach((p) => {
      p.items.forEach((item) => {
        list.push({
          id: item.id,
          prescriptionId: p.id,
          prescriptionNumber: p.prescriptionNumber,
          medicineName: item.medicineName,
          genericName: item.medicine ? item.medicine.genericName : null,
          dosage: item.dosage,
          frequency: item.frequency,
          duration: item.duration,
          instructions: item.instructions,
          storageCondition: item.medicine ? item.medicine.storageCondition : 'Room temperature',
          doctorName: p.doctor?.name || 'Dr. Medical Staff',
          prescribedDate: p.createdAt,
        });
      });
    });

    return res.status(200).json({ success: true, medicines: list });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load medicines' });
  }
};

export const uploadPrescription = async (req, res) => {
  try {
    const patientId = req.user.id;
    const { scannedText, imageUrl, diagnosis, items, doctorName } = req.body;

    const fileUrl = req.file ? `/uploads/${req.file.filename}` : imageUrl || null;

    let finalItems = [];
    if (items) {
      try {
        finalItems = typeof items === 'string' ? JSON.parse(items) : items;
      } catch (e) {
        console.warn('Failed to parse items from request:', e);
      }
    }

    if (!finalItems || finalItems.length === 0) {
      if (scannedText && scannedText.trim().length > 10) {
        const parsed = await parsePrescriptionFromText(scannedText);
        finalItems = parsed.medicines || [];
      }
    }

    if (!finalItems || finalItems.length === 0) {
      finalItems = [
        {
          medicineName: 'Parsed Prescription Item',
          dosage: 'Standard Therapeutic Dose',
          frequency: 'As Advised',
          duration: 'As Prescribed',
          instructions: 'Take as directed by your physician.',
        },
      ];
    }

    const prescriptionNumber = 'RX-SCAN-' + Math.floor(1000 + Math.random() * 9000);

    const prescription = await prisma.prescription.create({
      data: {
        prescriptionNumber,
        patientId,
        status: 'PENDING',
        diagnosis: diagnosis || 'Digital prescription upload awaiting clinical review',
        scannedImageUrl: fileUrl,
        items: {
          create: finalItems.map((item) => ({
            medicineId: item.medicineId || null,
            medicineName: item.medicineName || item.name || 'Medication',
            dosage: item.dosage || '1 dose',
            frequency: item.frequency || 'Daily',
            duration: item.duration || '7 days',
            instructions: item.instructions || 'Follow package instructions',
          })),
        },
      },
      include: { items: true },
    });

    // Notify registered doctors & pharmacists of pending review
    const reviewers = await prisma.user.findMany({
      where: { role: { in: ['DOCTOR', 'PHARMACIST'] }, isActive: true },
      take: 5,
    });
    for (const rev of reviewers) {
      await prisma.notification.create({
        data: {
          userId: rev.id,
          title: 'Prescription Verification Required',
          message: `Patient ${req.user.name} submitted a new prescription (${prescriptionNumber}) for clinical approval.`,
          type: 'PRESCRIPTION',
          isRead: false,
          linkUrl: rev.role === 'DOCTOR' ? '/doctor/prescription-review' : '/pharmacist/dashboard',
        },
      });
    }

    await logAudit({
      req,
      action: 'UPLOAD_PRESCRIPTION',
      module: 'PRESCRIPTIONS',
      details: `Patient ${req.user.name} uploaded new prescription ${prescriptionNumber} (${finalItems.length} items)`,
    });

    return res.status(201).json({
      success: true,
      message: 'Prescription scanned and queued for doctor/pharmacist verification',
      prescription,
      parsedItems: finalItems,
    });
  } catch (err) {
    console.error('uploadPrescription error:', err);
    return res.status(500).json({ success: false, message: 'Failed to process prescription upload: ' + err.message });
  }
};

export const getPrescriptionHistory = async (req, res) => {
  try {
    const patientId = req.user.id;
    const prescriptions = await prisma.prescription.findMany({
      where: { patientId },
      include: {
        doctor: { select: { name: true, specialization: true } },
        items: { include: { medicine: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({ success: true, prescriptions });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load prescriptions' });
  }
};

// --- REMINDERS & ADHERENCE ---
export const getReminders = async (req, res) => {
  try {
    const patientId = req.user.id;
    const reminders = await prisma.medicineReminder.findMany({
      where: { patientId },
      orderBy: { reminderTime: 'asc' },
    });
    return res.status(200).json({ success: true, reminders });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve reminders' });
  }
};

// Helper: infer timeOfDay from HH:MM string
const inferTimeOfDay = (hhmm) => {
  if (!hhmm) return 'MORNING';
  const hour = parseInt(hhmm.split(':')[0], 10);
  if (hour >= 5 && hour < 12) return 'MORNING';
  if (hour >= 12 && hour < 17) return 'AFTERNOON';
  if (hour >= 17 && hour < 21) return 'EVENING';
  return 'NIGHT';
};

export const createReminder = async (req, res) => {
  try {
    const patientId = req.user.id;
    const {
      medicineName,
      dosage,
      frequency = 'Daily',
      timeOfDay,
      reminderTime,
      reminderTimes,
      startDate,
      endDate,
      instructions,
    } = req.body;

    if (!medicineName || !dosage) {
      return res.status(400).json({
        success: false,
        message: 'Medicine name and dosage are required.',
      });
    }

    // Determine target times list (supports multiple reminders per day)
    let times = [];
    if (Array.isArray(reminderTimes) && reminderTimes.length > 0) {
      times = reminderTimes.filter(Boolean);
    } else if (reminderTime) {
      times = [reminderTime];
    } else {
      times = ['08:00'];
    }

    const createdReminders = [];
    for (const timeStr of times) {
      const slot = timeOfDay || inferTimeOfDay(timeStr);
      const reminder = await prisma.medicineReminder.create({
        data: {
          patientId,
          medicineName,
          dosage,
          frequency,
          timeOfDay: slot,
          reminderTime: timeStr,
          startDate: startDate ? new Date(startDate) : new Date(),
          endDate: endDate ? new Date(endDate) : null,
          instructions: instructions || null,
          isActive: true,
        },
      });
      createdReminders.push(reminder);
    }

    await logAudit({
      req,
      action: 'CREATE_REMINDER',
      module: 'REMINDERS',
      details: `Created ${createdReminders.length} reminder(s) for ${medicineName} (${times.join(', ')})`,
    });

    return res.status(201).json({
      success: true,
      message: `${createdReminders.length} reminder(s) set successfully`,
      reminder: createdReminders[0],
      reminders: createdReminders,
    });
  } catch (err) {
    console.error('createReminder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create reminder: ' + err.message });
  }
};

export const updateReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.user.id;
    const {
      medicineName,
      dosage,
      frequency,
      timeOfDay,
      reminderTime,
      startDate,
      endDate,
      instructions,
      isActive,
    } = req.body;

    // Verify ownership
    const existing = await prisma.medicineReminder.findFirst({
      where: { id, patientId },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Reminder not found or unauthorized' });
    }

    const updated = await prisma.medicineReminder.update({
      where: { id },
      data: {
        medicineName: medicineName !== undefined ? medicineName : existing.medicineName,
        dosage: dosage !== undefined ? dosage : existing.dosage,
        frequency: frequency !== undefined ? frequency : existing.frequency,
        timeOfDay: timeOfDay !== undefined ? timeOfDay : (reminderTime ? inferTimeOfDay(reminderTime) : existing.timeOfDay),
        reminderTime: reminderTime !== undefined ? reminderTime : existing.reminderTime,
        startDate: startDate ? new Date(startDate) : existing.startDate,
        endDate: endDate !== undefined ? (endDate ? new Date(endDate) : null) : existing.endDate,
        instructions: instructions !== undefined ? instructions : existing.instructions,
        isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
      },
    });

    return res.status(200).json({ success: true, message: 'Reminder updated successfully', reminder: updated });
  } catch (err) {
    console.error('updateReminder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update reminder' });
  }
};

export const deleteReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.user.id;

    const existing = await prisma.medicineReminder.findFirst({
      where: { id, patientId },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Reminder not found or unauthorized' });
    }

    await prisma.medicineReminder.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Reminder deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete reminder' });
  }
};

// GET /api/patient/reminders/upcoming
export const getUpcomingReminders = async (req, res) => {
  try {
    const patientId = req.user.id;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [reminders, todayLogs] = await Promise.all([
      prisma.medicineReminder.findMany({
        where: {
          patientId,
          isActive: true,
          startDate: { lte: now },
          OR: [{ endDate: null }, { endDate: { gte: todayStart } }],
        },
        orderBy: { reminderTime: 'asc' },
      }),
      prisma.reminderLog.findMany({
        where: {
          patientId,
          createdAt: { gte: todayStart, lte: todayEnd },
        },
      }),
    ]);

    const upcomingList = reminders.map((r) => {
      const [hour, min] = (r.reminderTime || '08:00').split(':').map(Number);
      const doseMinutes = hour * 60 + min;
      const log = todayLogs.find((l) => l.reminderId === r.id);

      let status = 'PENDING';
      if (log) {
        status = log.status; // TAKEN, SKIPPED, MISSED, SNOOZED
      } else if (currentMinutes > doseMinutes + 60) {
        status = 'MISSED';
      } else if (currentMinutes >= doseMinutes - 30 && currentMinutes <= doseMinutes + 60) {
        status = 'DUE';
      }

      return {
        ...r,
        status,
        logId: log?.id || null,
        takenAt: log?.takenAt || null,
        notes: log?.notes || null,
        isPast: currentMinutes > doseMinutes,
      };
    });

    const takenCount = upcomingList.filter((r) => r.status === 'TAKEN').length;
    const skippedCount = upcomingList.filter((r) => r.status === 'SKIPPED').length;
    const missedCount = upcomingList.filter((r) => r.status === 'MISSED').length;
    const pendingCount = upcomingList.filter((r) => r.status === 'PENDING' || r.status === 'DUE').length;

    return res.status(200).json({
      success: true,
      upcomingReminders: upcomingList,
      stats: {
        totalToday: upcomingList.length,
        takenCount,
        skippedCount,
        missedCount,
        pendingCount,
        adherenceToday: upcomingList.length > 0 ? Math.round((takenCount / upcomingList.length) * 100) : 100,
      },
    });
  } catch (err) {
    console.error('getUpcomingReminders error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve upcoming reminders' });
  }
};

// GET /api/patient/reminders/calendar?month=YYYY-MM
export const getReminderCalendar = async (req, res) => {
  try {
    const patientId = req.user.id;
    const { month } = req.query; // format: '2026-11'

    let targetDate = new Date();
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [y, m] = month.split('-').map(Number);
      targetDate = new Date(y, m - 1, 1);
    }

    const year = targetDate.getFullYear();
    const monthIndex = targetDate.getMonth();
    const startOfMonth = new Date(year, monthIndex, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);

    const [reminders, monthLogs] = await Promise.all([
      prisma.medicineReminder.findMany({
        where: {
          patientId,
          isActive: true,
          startDate: { lte: endOfMonth },
          OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
        },
      }),
      prisma.reminderLog.findMany({
        where: {
          patientId,
          createdAt: { gte: startOfMonth, lte: endOfMonth },
        },
        include: { reminder: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    // Group logs by date string (YYYY-MM-DD)
    const daysInMonth = endOfMonth.getDate();
    const calendarDays = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayStart = new Date(year, monthIndex, day, 0, 0, 0, 0);
      const dayEnd = new Date(year, monthIndex, day, 23, 59, 59, 999);

      // Active reminders for this day
      const scheduledForDay = reminders.filter((r) => {
        const rStart = new Date(r.startDate);
        const rEnd = r.endDate ? new Date(r.endDate) : null;
        return rStart <= dayEnd && (!rEnd || rEnd >= dayStart);
      });

      const logsForDay = monthLogs.filter((l) => {
        const lDate = new Date(l.scheduledFor || l.createdAt);
        return lDate >= dayStart && lDate <= dayEnd;
      });

      const taken = logsForDay.filter((l) => l.status === 'TAKEN').length;
      const skipped = logsForDay.filter((l) => l.status === 'SKIPPED').length;
      const missed = logsForDay.filter((l) => l.status === 'MISSED').length;

      calendarDays.push({
        date: dateStr,
        day,
        totalScheduled: scheduledForDay.length,
        logs: logsForDay,
        taken,
        skipped,
        missed,
        status:
          scheduledForDay.length === 0
            ? 'NONE'
            : taken === scheduledForDay.length
            ? 'COMPLETE'
            : missed > 0
            ? 'MISSED'
            : 'PARTIAL',
      });
    }

    const totalTaken = monthLogs.filter((l) => l.status === 'TAKEN').length;
    const totalLogs = monthLogs.length;
    const monthlyCompliance = totalLogs > 0 ? Math.round((totalTaken / totalLogs) * 100) : 100;

    return res.status(200).json({
      success: true,
      month: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      calendarDays,
      summary: {
        totalLogs,
        totalTaken,
        monthlyCompliance,
        activeRemindersCount: reminders.length,
      },
    });
  } catch (err) {
    console.error('getReminderCalendar error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve reminder calendar' });
  }
};

export const logMedication = async (req, res) => {
  try {
    const patientId = req.user.id;
    const { reminderId, medicineName, status = 'TAKEN', notes } = req.body;

    // Strict Clinical Safety Notice for missed doses:
    // Never suggest doubling up or taking extra doses!
    let finalNotes = notes || '';
    if (status === 'MISSED') {
      const clinicalNotice = 'Clinical Safety Notice: Do not take double doses to make up for missed doses. Continue your normal medication schedule as prescribed by your doctor.';
      finalNotes = finalNotes ? `${finalNotes} | ${clinicalNotice}` : clinicalNotice;
    } else if (status === 'SKIPPED') {
      finalNotes = finalNotes || 'Dose skipped by patient.';
    } else if (status === 'TAKEN') {
      finalNotes = finalNotes || 'Dose taken on schedule.';
    }

    const log = await prisma.reminderLog.create({
      data: {
        patientId,
        reminderId: reminderId || null,
        medicineName: medicineName || 'Scheduled Medicine',
        scheduledFor: new Date(),
        takenAt: status === 'TAKEN' ? new Date() : null,
        status,
        notes: finalNotes,
      },
    });

    return res.status(201).json({
      success: true,
      message: `Dose recorded as ${status}`,
      log,
      clinicalGuidance:
        status === 'MISSED'
          ? 'Clinical Safety Reminder: Do not double up doses. Continue your regular medication schedule.'
          : undefined,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to log medication dose' });
  }
};

export const getMedicationHistory = async (req, res) => {
  try {
    const patientId = req.user.id;
    const { status, limit = 100 } = req.query;

    const where = { patientId };
    if (status && ['TAKEN', 'MISSED', 'SKIPPED', 'SNOOZED'].includes(status)) {
      where.status = status;
    }

    const logs = await prisma.reminderLog.findMany({
      where,
      include: { reminder: true },
      orderBy: { createdAt: 'desc' },
      take: Number(limit) || 100,
    });

    const allUserLogs = await prisma.reminderLog.findMany({
      where: { patientId },
      select: { status: true, createdAt: true },
    });

    const totalLogs = allUserLogs.length;
    const takenLogs = allUserLogs.filter((l) => l.status === 'TAKEN').length;
    const missedLogs = allUserLogs.filter((l) => l.status === 'MISSED').length;
    const skippedLogs = allUserLogs.filter((l) => l.status === 'SKIPPED').length;
    const complianceRate = totalLogs > 0 ? Math.round((takenLogs / totalLogs) * 100) : 100;

    // Calculate adherence streak (consecutive days with at least 1 dose taken and 0 missed)
    let currentStreak = 0;
    const now = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
      const dEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

      const dayLogs = allUserLogs.filter((l) => {
        const lDate = new Date(l.createdAt);
        return lDate >= dStart && lDate <= dEnd;
      });

      if (dayLogs.length === 0 && i === 0) continue; // today might be in progress
      const hadTaken = dayLogs.some((l) => l.status === 'TAKEN');
      const hadMissed = dayLogs.some((l) => l.status === 'MISSED');

      if (hadTaken && !hadMissed) {
        currentStreak++;
      } else if (dayLogs.length > 0) {
        break;
      }
    }

    return res.status(200).json({
      success: true,
      logs,
      complianceRate,
      totalRecorded: totalLogs,
      dosesTaken: takenLogs,
      dosesMissed: missedLogs,
      dosesSkipped: skippedLogs,
      adherenceStreakDays: Math.max(currentStreak, 1),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load medication history' });
  }
};
