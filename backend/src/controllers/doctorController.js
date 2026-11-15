import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';
import { evaluateDrugInteractions } from '../services/aiService.js';

export const getDoctorDashboard = async (req, res) => {
  try {
    const [pendingCount, verifiedCount, patientsCount, recentPrescriptions] = await Promise.all([
      prisma.prescription.count({ where: { status: 'PENDING' } }),
      prisma.prescription.count({ where: { status: 'VERIFIED' } }),
      prisma.user.count({ where: { role: 'PATIENT' } }),
      prisma.prescription.findMany({
        take: 6,
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              patientProfile: true,
            },
          },
          items: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        pendingPrescriptions: pendingCount,
        verifiedPrescriptions: verifiedCount,
        totalPatients: patientsCount,
        safetyAlerts: 4,
      },
      recentPrescriptions,
    });
  } catch (err) {
    console.error('Doctor dashboard stats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve doctor dashboard stats' });
  }
};

export const getPrescriptions = async (req, res) => {
  try {
    const { status, patientId, search } = req.query;
    const where = {};

    if (status && status !== 'ALL') where.status = status;
    if (patientId) where.patientId = patientId;

    if (search) {
      where.OR = [
        { prescriptionNumber: { contains: search } },
        { diagnosis: { contains: search } },
        { patient: { name: { contains: search } } },
      ];
    }

    const prescriptions = await prisma.prescription.findMany({
      where,
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            patientProfile: true,
          },
        },
        doctor: { select: { id: true, name: true, licenseNumber: true, specialization: true } },
        items: { include: { medicine: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({ success: true, prescriptions });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch prescriptions' });
  }
};

export const getPrescriptionById = async (req, res) => {
  try {
    const { id } = req.params;
    const rx = await prisma.prescription.findUnique({
      where: { id },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            patientProfile: true,
          },
        },
        doctor: { select: { id: true, name: true, licenseNumber: true, specialization: true } },
        pharmacy: true,
        items: { include: { medicine: true } },
      },
    });

    if (!rx) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    return res.status(200).json({ success: true, prescription: rx });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve prescription details' });
  }
};

export const createPrescription = async (req, res) => {
  try {
    const { patientId, diagnosis, notes, items } = req.body;

    if (!patientId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Patient and at least one prescribed medicine item are required.',
      });
    }

    const prescriptionNumber = 'RX-2026-' + Math.floor(1000 + Math.random() * 9000);

    // AI Drug Interaction Pre-Check
    const medNames = items.map((i) => i.medicineName);
    const interactionCheck = await evaluateDrugInteractions(medNames);

    const newRx = await prisma.prescription.create({
      data: {
        prescriptionNumber,
        patientId,
        doctorId: req.user.id,
        pharmacyId: req.user.pharmacyId || null,
        diagnosis,
        notes,
        status: 'VERIFIED',
        verifiedAt: new Date(),
        items: {
          create: items.map((i) => ({
            medicineId: i.medicineId || null,
            medicineName: i.medicineName,
            dosage: i.dosage,
            frequency: i.frequency,
            duration: i.duration,
            instructions: i.instructions || null,
          })),
        },
      },
      include: {
        patient: { select: { id: true, name: true } },
        items: true,
      },
    });

    // Notify patient
    await prisma.notification.create({
      data: {
        userId: patientId,
        title: 'New Prescription Created',
        message: `Dr. ${req.user.name} has issued prescription ${prescriptionNumber} for you.`,
        type: 'PRESCRIPTION',
        isRead: false,
        linkUrl: '/patient/prescriptions',
      },
    });

    await logAudit({
      req,
      action: 'CREATE_PRESCRIPTION',
      module: 'PRESCRIPTIONS',
      details: `Dr. ${req.user.name} issued Rx ${prescriptionNumber} for patient ${newRx.patient.name}`,
    });

    return res.status(201).json({
      success: true,
      message: 'Prescription successfully authorized and recorded',
      prescription: newRx,
      clinicalInteractions: interactionCheck,
    });
  } catch (err) {
    console.error('createPrescription error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create prescription: ' + err.message });
  }
};

export const verifyPrescription = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const existing = await prisma.prescription.findUnique({
      where: { id },
      include: { patient: true, items: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    const updated = await prisma.prescription.update({
      where: { id },
      data: {
        status: 'VERIFIED',
        doctorId: req.user.id,
        verifiedAt: new Date(),
        notes: notes ? `${existing.notes ? existing.notes + ' | ' : ''}Doctor notes: ${notes}` : existing.notes,
      },
      include: {
        patient: { select: { id: true, name: true } },
        items: true,
      },
    });

    await prisma.notification.create({
      data: {
        userId: existing.patientId,
        title: 'Prescription Approved',
        message: `Your prescription ${existing.prescriptionNumber} has been verified and approved by Dr. ${req.user.name}.`,
        type: 'PRESCRIPTION',
        isRead: false,
        linkUrl: '/patient/prescriptions',
      },
    });

    await logAudit({
      req,
      action: 'VERIFY_PRESCRIPTION',
      module: 'PRESCRIPTIONS',
      details: `Dr. ${req.user.name} verified prescription ${existing.prescriptionNumber}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Prescription verified and approved successfully',
      prescription: updated,
    });
  } catch (err) {
    console.error('verifyPrescription error:', err);
    return res.status(500).json({ success: false, message: 'Failed to verify prescription' });
  }
};

export const rejectPrescription = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason, reason, notes } = req.body;
    const clinicalReason = rejectionReason || reason || notes;

    if (!clinicalReason) {
      return res.status(400).json({ success: false, message: 'Rejection clinical reason is required' });
    }

    const existing = await prisma.prescription.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    const updated = await prisma.prescription.update({
      where: { id },
      data: {
        status: 'REJECTED',
        doctorId: req.user.id,
        rejectionReason: clinicalReason,
        notes: notes ? `${existing.notes ? existing.notes + ' | ' : ''}Rejection note: ${notes}` : existing.notes,
      },
    });

    await prisma.notification.create({
      data: {
        userId: existing.patientId,
        title: 'Prescription Requires Attention',
        message: `Prescription ${existing.prescriptionNumber} was not approved. Reason: ${rejectionReason}`,
        type: 'PRESCRIPTION',
        isRead: false,
        linkUrl: '/patient/prescriptions',
      },
    });

    await logAudit({
      req,
      action: 'REJECT_PRESCRIPTION',
      module: 'PRESCRIPTIONS',
      details: `Dr. ${req.user.name} rejected prescription ${existing.prescriptionNumber}. Reason: ${rejectionReason}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Prescription marked as rejected with clinical rationale',
      prescription: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to reject prescription' });
  }
};

export const getPatientRecords = async (req, res) => {
  try {
    const patients = await prisma.user.findMany({
      where: { role: 'PATIENT' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        patientProfile: true,
        prescriptionsReceived: {
          include: {
            items: true,
            doctor: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        medicineReminders: {
          where: { isActive: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return res.status(200).json({ success: true, patients });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve patient records' });
  }
};

export const getMedicineSafetyReferences = async (req, res) => {
  try {
    const references = await prisma.medicineSafetyReference.findMany({
      orderBy: { medicineName: 'asc' },
    });

    return res.status(200).json({ success: true, references });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve safety references from database' });
  }
};

export const getVerificationHistory = async (req, res) => {
  try {
    const history = await prisma.prescription.findMany({
      where: {
        status: { in: ['VERIFIED', 'REJECTED'] },
      },
      include: {
        patient: { select: { id: true, name: true } },
        doctor: { select: { id: true, name: true, specialization: true } },
        items: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return res.status(200).json({ success: true, history });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve verification history' });
  }
};
