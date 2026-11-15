import { z } from 'zod';

// =================== AUTH SCHEMAS ===================
export const loginSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  role: z.enum(['ADMIN', 'PHARMACIST', 'DOCTOR', 'PATIENT']).default('PATIENT'),
  phone: z.string().optional().nullable(),
  licenseNumber: z.string().optional().nullable(),
  specialization: z.string().optional().nullable(),
  pharmacyId: z.string().optional().nullable(),
  acceptTerms: z.boolean().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  specialization: z.string().optional().nullable(),
  licenseNumber: z.string().optional().nullable(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters long'),
});

export const patientProfileSchema = z.object({
  dateOfBirth: z.string().optional().nullable(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']).optional().nullable(),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional().nullable(),
  allergies: z.string().optional().nullable(),
  chronicConditions: z.string().optional().nullable(),
  emergencyContactName: z.string().optional().nullable(),
  emergencyContactPhone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

export const notificationPrefSchema = z.object({
  emailAlerts: z.boolean().optional(),
  pushAlerts: z.boolean().optional(),
  expiryThresholdAlerts: z.boolean().optional(),
  lowStockAlerts: z.boolean().optional(),
  reminderAlerts: z.boolean().optional(),
});

export const userConsentSchema = z.object({
  consentType: z.string().min(2, 'Consent type is required'),
  granted: z.boolean().default(true),
  notes: z.string().optional().nullable(),
});

// =================== MEDICINE & BATCH SCHEMAS ===================
export const createMedicineSchema = z.object({
  name: z.string().min(1, 'Medicine brand name is required'),
  genericName: z.string().min(1, 'Generic scientific name is required'),
  brandName: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  categoryId: z.string().min(1, 'Therapeutic category ID is required'),
  dosageForm: z.string().min(1, 'Dosage form is required (e.g., Tablet, Capsule, Syrup)'),
  strength: z.string().min(1, 'Strength is required (e.g., 500mg, 10ml)'),
  manufacturer: z.string().min(1, 'Manufacturer name is required'),
  description: z.string().optional().nullable(),
  prescriptionRequired: z.boolean().default(false),
  storageCondition: z.string().optional().nullable(),
  storageInstructions: z.string().optional().nullable(),
  unitPrice: z.number().nonnegative('Unit price must be non-negative').default(0),
  reorderThreshold: z.number().int().nonnegative('Reorder threshold must be non-negative').default(50),
});

export const updateMedicineSchema = createMedicineSchema.partial().extend({
  isArchived: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const createBatchSchema = z.object({
  medicineId: z.string().min(1, 'Medicine selection is required'),
  batchNumber: z.string().min(1, 'Batch identifier number is required'),
  manufactureDate: z.string().or(z.date()),
  expiryDate: z.string().or(z.date()),
  initialQuantity: z.number().int().positive('Initial quantity must be greater than zero'),
  currentQuantity: z.number().int().nonnegative().optional(),
  unitCost: z.number().nonnegative().default(0),
  purchasePrice: z.number().nonnegative().optional(),
  sellingPrice: z.number().nonnegative().default(0),
  supplierId: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'QUARANTINED', 'EXPIRED', 'DEPLETED']).default('ACTIVE'),
  barcode: z.string().optional().nullable(),
  pharmacyId: z.string().optional().nullable(),
});

export const updateBatchSchema = z.object({
  batchNumber: z.string().optional(),
  manufactureDate: z.string().or(z.date()).optional(),
  expiryDate: z.string().or(z.date()).optional(),
  currentQuantity: z.number().int().nonnegative().optional(),
  unitCost: z.number().nonnegative().optional(),
  purchasePrice: z.number().nonnegative().optional(),
  sellingPrice: z.number().nonnegative().optional(),
  supplierId: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'QUARANTINED', 'EXPIRED', 'DEPLETED']).optional(),
  barcode: z.string().optional().nullable(),
});

export const stockAdjustmentSchema = z.object({
  batchId: z.string().optional().nullable(),
  changeAmount: z.number().int().optional(),
  quantityChange: z.number().int().optional(),
  reason: z.string().min(2, 'Valid clinical or inventory reason is required'),
  referenceNumber: z.string().optional().nullable(),
  newStatus: z.enum(['ACTIVE', 'QUARANTINED', 'EXPIRED', 'DEPLETED']).optional(),
}).refine((data) => (data.changeAmount !== undefined && data.changeAmount !== 0) || (data.quantityChange !== undefined && data.quantityChange !== 0), {
  message: 'Either changeAmount or quantityChange must be non-zero',
});

// =================== PRESCRIPTION SCHEMAS ===================
export const prescriptionItemSchema = z.object({
  medicineId: z.string().optional().nullable(),
  medicineName: z.string().min(1, 'Medicine name is required'),
  dosage: z.string().min(1, 'Dosage is required (e.g., 500mg)'),
  frequency: z.string().min(1, 'Frequency is required (e.g., Twice daily)'),
  duration: z.string().min(1, 'Duration is required (e.g., 7 days)'),
  instructions: z.string().optional().nullable(),
});

export const createPrescriptionSchema = z.object({
  patientId: z.string().optional(),
  doctorId: z.string().optional().nullable(),
  diagnosis: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  scannedImageUrl: z.string().optional().nullable(),
  items: z.array(prescriptionItemSchema).min(1, 'At least one prescription medication item is required'),
});

export const reviewPrescriptionSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED']),
  rejectionReason: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

// =================== REMINDER SCHEMAS ===================
export const reminderSchema = z.object({
  medicineName: z.string().min(1, 'Medicine name is required'),
  dosage: z.string().min(1, 'Dosage is required'),
  frequency: z.string().optional().default('Daily'),
  timeOfDay: z.enum(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT']).optional().default('MORNING'),
  reminderTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Time must be in HH:MM 24-hour format').optional(),
  reminderTimes: z.array(z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)).optional(),
  startDate: z.string().or(z.date()).optional(),
  endDate: z.string().or(z.date()).optional().nullable(),
  instructions: z.string().optional().nullable(),
}).refine(data => data.reminderTime || (data.reminderTimes && data.reminderTimes.length > 0), {
  message: 'At least one reminder time (HH:MM) is required',
});

export const reminderLogSchema = z.object({
  reminderId: z.string().optional().nullable(),
  medicineName: z.string().min(1, 'Medicine name is required'),
  scheduledFor: z.string().or(z.date()).optional(),
  status: z.enum(['TAKEN', 'MISSED', 'SNOOZED', 'SKIPPED']).default('TAKEN'),
  notes: z.string().optional().nullable(),
});

// =================== INVENTORY & DISPOSAL SCHEMAS ===================
export const createPoSchema = z.object({
  supplierId: z.string().min(1, 'Supplier selection is required'),
  orderDate: z.string().or(z.date()).optional().nullable(),
  expectedDate: z.string().or(z.date()).optional().nullable(),
  invoiceNumber: z.string().optional().nullable(),
  pharmacyId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(z.object({
    medicineId: z.string().min(1, 'Medicine ID is required'),
    batchId: z.string().optional().nullable(),
    batchNumber: z.string().optional().nullable(),
    manufactureDate: z.string().or(z.date()).optional().nullable(),
    expiryDate: z.string().or(z.date()).optional().nullable(),
    quantity: z.number().int().positive('Quantity must be greater than zero'),
    unitPrice: z.number().positive('Unit price must be greater than zero'),
  })).min(1, 'At least one purchase order line item is required'),
});

export const createDisposalSchema = z.object({
  batchId: z.string().min(1, 'Batch ID is required'),
  medicineName: z.string().optional().nullable(),
  batchNumber: z.string().optional().nullable(),
  quantity: z.number().int().positive('Disposal quantity must be greater than zero'),
  reason: z.string().min(2, 'Disposal reason is required (e.g., EXPIRED, CONTAMINATED)'),
  disposalMethod: z.string().min(2, 'Authorized destruction method is required'),
  witnessName: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const createSupplierSchema = z.object({
  name: z.string().min(2, 'Supplier name is required'),
  companyName: z.string().optional().nullable(),
  contactPerson: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  rating: z.number().min(1).max(5).default(4.5).optional(),
  paymentTerms: z.string().optional().nullable(),
  isActive: z.boolean().default(true).optional(),
});
