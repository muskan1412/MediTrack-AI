import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting MEDTRACK AI database seeding for all 21 models...');

  // 1. Clean existing records in correct relation order
  await prisma.notificationPreference.deleteMany();
  await prisma.userConsent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.stockTransaction.deleteMany();
  await prisma.reminderLog.deleteMany();
  await prisma.medicineReminder.deleteMany();
  await prisma.prescriptionItem.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.disposalRecord.deleteMany();
  await prisma.purchaseOrderItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.medicineBatch.deleteMany();
  await prisma.medicineSafetyReference.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.medicineCategory.deleteMany();
  await prisma.drugInteraction.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.patientProfile.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.pharmacy.deleteMany();

  // 2. Hash default password
  const hashedPassword = await bcrypt.hash('Password@123', 10);

  // 3. Create Pharmacies
  const apexPharmacy = await prisma.pharmacy.create({
    data: {
      name: 'Apex Care Central Pharmacy',
      licenseNumber: 'PHARM-2026-APEX-01',
      address: '742 Healthcare Boulevard, Suite 100',
      city: 'Metro City',
      state: 'NY',
      postalCode: '10001',
      phone: '+1 (555) 234-5678',
      email: 'contact@apexcarepharmacy.com',
      isActive: true,
    },
  });

  const metroPharmacy = await prisma.pharmacy.create({
    data: {
      name: 'St. Jude Clinical & Community Pharmacy',
      licenseNumber: 'PHARM-2026-STJ-02',
      address: '108 Memorial Avenue',
      city: 'Boston',
      state: 'MA',
      postalCode: '02115',
      phone: '+1 (555) 876-5432',
      email: 'dispensary@stjudehealth.org',
      isActive: true,
    },
  });

  // 4. Create Users for all 4 roles
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@medtrack.ai',
      password: hashedPassword,
      name: 'Dr. Arthur Vance, PharmD',
      role: 'ADMIN',
      phone: '+1 (555) 901-1122',
      licenseNumber: 'ADM-88992-NY',
      pharmacyId: apexPharmacy.id,
      isActive: true,
    },
  });

  const pharmacistUser = await prisma.user.create({
    data: {
      email: 'pharmacist@medtrack.ai',
      password: hashedPassword,
      name: 'Sarah Jenkins, RPh',
      role: 'PHARMACIST',
      phone: '+1 (555) 902-3344',
      licenseNumber: 'RPH-44521-NY',
      pharmacyId: apexPharmacy.id,
      isActive: true,
    },
  });

  const doctorUser = await prisma.user.create({
    data: {
      email: 'doctor@medtrack.ai',
      password: hashedPassword,
      name: 'Dr. Marcus Reynolds, MD',
      role: 'DOCTOR',
      phone: '+1 (555) 903-5566',
      licenseNumber: 'MD-77123-MA',
      specialization: 'Internal Medicine & Cardiology',
      pharmacyId: apexPharmacy.id,
      isActive: true,
    },
  });

  const patientUser = await prisma.user.create({
    data: {
      email: 'patient@medtrack.ai',
      password: hashedPassword,
      name: 'Eleanor Bennett',
      role: 'PATIENT',
      phone: '+1 (555) 904-7788',
      isActive: true,
    },
  });

  // 5. Create Patient Profile (Model 2: PatientProfile)
  await prisma.patientProfile.create({
    data: {
      userId: patientUser.id,
      dateOfBirth: new Date('1982-05-14'),
      gender: 'FEMALE',
      bloodGroup: 'A+',
      allergies: 'Penicillin (mild hives), Sulfa drugs',
      chronicConditions: 'Essential Hypertension, Type 2 Diabetes Mellitus',
      emergencyContactName: 'Robert Bennett (Spouse)',
      emergencyContactPhone: '+1 (555) 904-7799',
      address: '42 Elm Street, Apartment 4B, Metro City, NY 10002',
    },
  });

  // 6. Create Notification Preferences for users (Model 21: NotificationPreference)
  const usersList = [adminUser, pharmacistUser, doctorUser, patientUser];
  for (const u of usersList) {
    await prisma.notificationPreference.create({
      data: {
        userId: u.id,
        emailAlerts: true,
        pushAlerts: true,
        expiryThresholdAlerts: true,
        lowStockAlerts: true,
        reminderAlerts: true,
      },
    });
  }

  // 7. Create User Consents (Model 20: UserConsent)
  await prisma.userConsent.create({
    data: {
      userId: patientUser.id,
      consentType: 'TERMS_OF_SERVICE',
      granted: true,
      ipAddress: '192.168.1.105',
      notes: 'Patient accepted standard terms and conditions upon portal registration.',
    },
  });

  await prisma.userConsent.create({
    data: {
      userId: patientUser.id,
      consentType: 'HEALTH_RECORD_SHARING',
      granted: true,
      ipAddress: '192.168.1.105',
      notes: 'Patient consented to prescription data verification with licensed clinical practitioners.',
    },
  });

  // 8. Create Therapeutic Categories (Model 6: MedicineCategory)
  const categoriesData = [
    { name: 'Antibiotics & Antimicrobials', description: 'Bactericidal and bacteriostatic agents for infectious diseases.', storageTemp: '15°C - 25°C Room Temperature' },
    { name: 'Cardiovascular & Antihypertensives', description: 'Agents managing blood pressure, cholesterol, and cardiac output.', storageTemp: '15°C - 30°C Dry & Dark' },
    { name: 'Analgesics & Anti-Inflammatory', description: 'Pain relief and antipyretic non-steroidal medications.', storageTemp: '15°C - 25°C Protect from moisture' },
    { name: 'Endocrine & Antidiabetics', description: 'Insulin and oral hypoglycemic agents for metabolic regulation.', storageTemp: '2°C - 8°C Cold Chain / Room Temp' },
    { name: 'Respiratory & Antiasthmatics', description: 'Bronchodilators, corticosteroids, and anti-allergy medicines.', storageTemp: '15°C - 25°C Do not freeze' },
    { name: 'Gastrointestinal Agents', description: 'Proton-pump inhibitors, antacids, and H2 blockers.', storageTemp: '15°C - 30°C Ambient' },
    { name: 'Central Nervous System', description: 'Neuro-active agents, anticonvulsants, and psychotropics.', storageTemp: '15°C - 25°C Controlled' },
  ];

  const categoryMap = {};
  for (const cat of categoriesData) {
    const created = await prisma.medicineCategory.create({ data: cat });
    categoryMap[cat.name] = created.id;
  }

  // 9. Create Medicines Catalog (Model 4: Medicine)
  const medicinesData = [
    {
      name: 'Amoxil 500',
      genericName: 'Amoxicillin Trihydrate',
      categoryName: 'Antibiotics & Antimicrobials',
      dosageForm: 'Capsule',
      strength: '500 mg',
      manufacturer: 'GlaxoSmithKline',
      description: 'Broad-spectrum beta-lactam antibiotic used to treat bacterial infections of upper respiratory tract and skin.',
      prescriptionRequired: true,
      storageCondition: 'Store below 25°C in a dry place',
      unitPrice: 18.50,
      reorderThreshold: 100,
    },
    {
      name: 'Glucophage XR',
      genericName: 'Metformin Hydrochloride',
      categoryName: 'Endocrine & Antidiabetics',
      dosageForm: 'Extended-Release Tablet',
      strength: '500 mg',
      manufacturer: 'Merck Healthcare',
      description: 'First-line biguanide antihyperglycemic medication for the management of type 2 diabetes mellitus.',
      prescriptionRequired: true,
      storageCondition: 'Store at 20°C to 25°C',
      unitPrice: 12.00,
      reorderThreshold: 150,
    },
    {
      name: 'Lipitor 20',
      genericName: 'Atorvastatin Calcium',
      categoryName: 'Cardiovascular & Antihypertensives',
      dosageForm: 'Film-Coated Tablet',
      strength: '20 mg',
      manufacturer: 'Pfizer Inc.',
      description: 'HMG-CoA reductase inhibitor that decreases LDL cholesterol and reduces cardiovascular risk.',
      prescriptionRequired: true,
      storageCondition: 'Controlled room temperature 20°C-25°C',
      unitPrice: 24.00,
      reorderThreshold: 80,
    },
    {
      name: 'Prinivil 10',
      genericName: 'Lisinopril',
      categoryName: 'Cardiovascular & Antihypertensives',
      dosageForm: 'Tablet',
      strength: '10 mg',
      manufacturer: 'AstraZeneca',
      description: 'ACE inhibitor used in the treatment of hypertension, congestive heart failure, and post-MI.',
      prescriptionRequired: true,
      storageCondition: 'Store at 15°C-30°C, protect from moisture',
      unitPrice: 15.20,
      reorderThreshold: 75,
    },
    {
      name: 'Coumadin 5',
      genericName: 'Warfarin Sodium',
      categoryName: 'Cardiovascular & Antihypertensives',
      dosageForm: 'Tablet',
      strength: '5 mg',
      manufacturer: 'Bristol-Myers Squibb',
      description: 'Vitamin K antagonist anticoagulant for prevention of thrombosis and pulmonary embolism.',
      prescriptionRequired: true,
      storageCondition: 'Protect from light and moisture',
      unitPrice: 22.50,
      reorderThreshold: 50,
    },
    {
      name: 'Bayer Safety Aspirin',
      genericName: 'Acetylsalicylic Acid',
      categoryName: 'Analgesics & Anti-Inflammatory',
      dosageForm: 'Enteric-Coated Tablet',
      strength: '81 mg',
      manufacturer: 'Bayer HealthCare',
      description: 'Low-dose antiplatelet therapy for cardioprotection and mild analgesic/anti-inflammatory.',
      prescriptionRequired: false,
      storageCondition: 'Store at room temperature 20°C-25°C',
      unitPrice: 9.99,
      reorderThreshold: 200,
    },
    {
      name: 'Tylenol Extra Strength',
      genericName: 'Paracetamol / Acetaminophen',
      categoryName: 'Analgesics & Anti-Inflammatory',
      dosageForm: 'Caplet',
      strength: '500 mg',
      manufacturer: 'Johnson & Johnson',
      description: 'Analgesic and antipyretic for relief of minor aches, fever, headaches, and muscle soreness.',
      prescriptionRequired: false,
      storageCondition: 'Store at 20°C to 25°C',
      unitPrice: 8.50,
      reorderThreshold: 250,
    },
    {
      name: 'Advil Liqui-Gels',
      genericName: 'Ibuprofen',
      categoryName: 'Analgesics & Anti-Inflammatory',
      dosageForm: 'Liquid Gel Capsule',
      strength: '200 mg',
      manufacturer: 'Haleon',
      description: 'Non-steroidal anti-inflammatory drug (NSAID) for inflammatory pain and fever.',
      prescriptionRequired: false,
      storageCondition: 'Keep away from excessive heat and humidity',
      unitPrice: 11.25,
      reorderThreshold: 180,
    },
    {
      name: 'Prilosec OTC',
      genericName: 'Omeprazole Magnesium',
      categoryName: 'Gastrointestinal Agents',
      dosageForm: 'Delayed-Release Capsule',
      strength: '20 mg',
      manufacturer: 'Procter & Gamble',
      description: 'Proton-pump inhibitor that suppresses gastric acid secretion for GERD and acid reflux.',
      prescriptionRequired: false,
      storageCondition: 'Store in dry place below 30°C',
      unitPrice: 19.80,
      reorderThreshold: 60,
    },
    {
      name: 'Cipro 500',
      genericName: 'Ciprofloxacin Hydrochloride',
      categoryName: 'Antibiotics & Antimicrobials',
      dosageForm: 'Film-Coated Tablet',
      strength: '500 mg',
      manufacturer: 'Bayer Pharmaceuticals',
      description: 'Fluoroquinolone antibiotic for serious bacterial urinary tract, gastrointestinal, and respiratory infections.',
      prescriptionRequired: true,
      storageCondition: 'Store below 25°C',
      unitPrice: 28.00,
      reorderThreshold: 40,
    },
    {
      name: 'Ventolin HFA',
      genericName: 'Albuterol Sulfate',
      categoryName: 'Respiratory & Antiasthmatics',
      dosageForm: 'Inhalation Aerosol',
      strength: '90 mcg/actuation',
      manufacturer: 'GlaxoSmithKline',
      description: 'Short-acting beta2-adrenergic agonist bronchodilator for relief of acute bronchospasm in asthma.',
      prescriptionRequired: true,
      storageCondition: 'Store between 15°C and 25°C with mouthpiece down',
      unitPrice: 42.00,
      reorderThreshold: 45,
    },
    {
      name: 'Lantus SoloStar',
      genericName: 'Insulin Glargine',
      categoryName: 'Endocrine & Antidiabetics',
      dosageForm: 'Pre-filled Pen Injectable',
      strength: '100 units/mL',
      manufacturer: 'Sanofi-Aventis',
      description: 'Long-acting recombinant human insulin analog for once-daily baseline glycemic control.',
      prescriptionRequired: true,
      storageCondition: 'Refrigerate at 2°C - 8°C. Do not freeze.',
      unitPrice: 85.00,
      reorderThreshold: 30,
    },
  ];

  const medicineMap = {};
  for (const m of medicinesData) {
    const created = await prisma.medicine.create({
      data: {
        name: m.name,
        genericName: m.genericName,
        categoryId: categoryMap[m.categoryName],
        dosageForm: m.dosageForm,
        strength: m.strength,
        manufacturer: m.manufacturer,
        description: m.description,
        prescriptionRequired: m.prescriptionRequired,
        storageCondition: m.storageCondition,
        unitPrice: m.unitPrice,
        reorderThreshold: m.reorderThreshold,
        isActive: true,
      },
    });
    medicineMap[m.name] = created.id;
  }

  // 10. Create Medicine Safety References (Model 15: MedicineSafetyReference)
  const safetyReferencesData = [
    {
      medicineName: 'Prinivil 10',
      genericName: 'Lisinopril',
      pregnancyCategory: 'D',
      renalAdjustment: 'Reduce starting dose to 2.5-5 mg/day if CrCl < 30 mL/min.',
      hepaticAdjustment: 'No specific dosage adjustment provided by manufacturer.',
      blackBoxWarning: 'FETAL TOXICITY: Discontinue immediately if pregnancy is detected; ACE inhibitors cause fetal injury and mortality.',
      contraindications: 'History of ACE inhibitor-induced angioedema, hereditary or idiopathic angioedema, coadministration with aliskiren in diabetic patients.',
      commonSideEffects: 'Dry persistent cough, dizziness, headache, hyperkalemia, hypotension.',
      dosageGuidelines: 'Hypertension: Initial 10 mg once daily. Maintenance 20-40 mg daily.',
    },
    {
      medicineName: 'Coumadin 5',
      genericName: 'Warfarin Sodium',
      pregnancyCategory: 'X',
      renalAdjustment: 'Monitor INR closely; no initial empiric dose reduction needed.',
      hepaticAdjustment: 'Dose reduction and frequent INR monitoring indicated due to impaired synthesis of coagulation factors.',
      blackBoxWarning: 'BLEEDING RISK: Can cause major or fatal bleeding. Perform regular INR monitoring and counsel patients on bleeding signs.',
      contraindications: 'Pregnancy, active hemorrhage or open wounds, bleeding diathesis, recent CNS surgery, severe malignant hypertension.',
      commonSideEffects: 'Bleeding, bruising, hematuria, tissue necrosis, purple toe syndrome.',
      dosageGuidelines: 'Individualized dosing based on Target INR (typically 2.0-3.0 for most indications).',
    },
    {
      medicineName: 'Glucophage XR',
      genericName: 'Metformin Hydrochloride',
      pregnancyCategory: 'B',
      renalAdjustment: 'Contraindicated if eGFR < 30 mL/min. Not recommended to start if eGFR 30-44 mL/min.',
      hepaticAdjustment: 'Avoid use in clinical signs of hepatic impairment due to lactic acidosis risk.',
      blackBoxWarning: 'LACTIC ACIDOSIS: Risk increases with sepsis, dehydration, acute renal impairment, excessive alcohol intake.',
      contraindications: 'Severe renal impairment (eGFR < 30 mL/min), acute or chronic metabolic acidosis including diabetic ketoacidosis.',
      commonSideEffects: 'Nausea, diarrhea, abdominal discomfort, metallic taste, vitamin B12 deficiency with prolonged use.',
      dosageGuidelines: 'Initial 500 mg once daily with evening meal. Titrate weekly up to 2000 mg/day max.',
    },
    {
      medicineName: 'Cipro 500',
      genericName: 'Ciprofloxacin Hydrochloride',
      pregnancyCategory: 'C',
      renalAdjustment: 'CrCl 30-50 mL/min: 250-500 mg q12h. CrCl < 30 mL/min: 250-500 mg q18-24h.',
      hepaticAdjustment: 'No adjustment needed in mild to moderate hepatic impairment.',
      blackBoxWarning: 'TENDINITIS & TENDON RUPTURE, PERIPHERAL NEUROPATHY, CNS EFFECTS: Serious adverse reactions. Discontinue at first sign of tendon pain.',
      contraindications: 'Hypersensitivity to fluoroquinolones, concomitant administration with tizanidine.',
      commonSideEffects: 'Nausea, diarrhea, headache, restlessness, rash, photosensitivity.',
      dosageGuidelines: '250 to 750 mg orally every 12 hours depending on infection site and severity.',
    },
  ];

  for (const s of safetyReferencesData) {
    await prisma.medicineSafetyReference.create({ data: s });
  }

  // 11. Create Batches with realistic dates (Model 5: MedicineBatch)
  const now = new Date();
  const subDays = (d, days) => new Date(d.getTime() - days * 24 * 60 * 60 * 1000);
  const addDays = (d, days) => new Date(d.getTime() + days * 24 * 60 * 60 * 1000);

  const batchesData = [
    // CRITICALLY EXPIRED (Needs Disposal)
    {
      medicineName: 'Amoxil 500',
      batchNumber: 'AMX-2024-001',
      manufactureDate: subDays(now, 730),
      expiryDate: subDays(now, 45), // Expired 45 days ago
      initialQuantity: 500,
      currentQuantity: 85,
      unitCost: 12.00,
      status: 'EXPIRED',
      barcode: '890100234011',
    },
    {
      medicineName: 'Prinivil 10',
      batchNumber: 'PRN-2024-089',
      manufactureDate: subDays(now, 600),
      expiryDate: subDays(now, 12), // Expired 12 days ago
      initialQuantity: 300,
      currentQuantity: 40,
      unitCost: 9.50,
      status: 'EXPIRED',
      barcode: '890100234022',
    },
    {
      medicineName: 'Advil Liqui-Gels',
      batchNumber: 'ADV-2024-032',
      manufactureDate: subDays(now, 650),
      expiryDate: subDays(now, 90), // Expired 3 months ago
      initialQuantity: 400,
      currentQuantity: 110,
      unitCost: 6.20,
      status: 'EXPIRED',
      barcode: '890100234033',
    },

    // EXPIRING WITHIN 30 DAYS (High Alert)
    {
      medicineName: 'Cipro 500',
      batchNumber: 'CPR-2025-110',
      manufactureDate: subDays(now, 400),
      expiryDate: addDays(now, 9), // Expiring in 9 days!
      initialQuantity: 250,
      currentQuantity: 32,
      unitCost: 17.00,
      status: 'ACTIVE',
      barcode: '890100234044',
    },
    {
      medicineName: 'Lantus SoloStar',
      batchNumber: 'LNT-2025-045',
      manufactureDate: subDays(now, 350),
      expiryDate: addDays(now, 18), // Expiring in 18 days!
      initialQuantity: 100,
      currentQuantity: 15,
      unitCost: 55.00,
      status: 'ACTIVE',
      barcode: '890100234055',
    },
    {
      medicineName: 'Glucophage XR',
      batchNumber: 'GLC-2025-201',
      manufactureDate: subDays(now, 450),
      expiryDate: addDays(now, 26), // Expiring in 26 days!
      initialQuantity: 600,
      currentQuantity: 45, // Also low stock!
      unitCost: 7.00,
      status: 'ACTIVE',
      barcode: '890100234066',
    },

    // EXPIRING WITHIN 60 TO 90 DAYS (Medium Alert)
    {
      medicineName: 'Lipitor 20',
      batchNumber: 'LPT-2025-303',
      manufactureDate: subDays(now, 300),
      expiryDate: addDays(now, 55), // 55 days
      initialQuantity: 450,
      currentQuantity: 95,
      unitCost: 14.50,
      status: 'ACTIVE',
      barcode: '890100234077',
    },
    {
      medicineName: 'Coumadin 5',
      batchNumber: 'CMD-2025-102',
      manufactureDate: subDays(now, 320),
      expiryDate: addDays(now, 72), // 72 days
      initialQuantity: 300,
      currentQuantity: 60,
      unitCost: 13.00,
      status: 'ACTIVE',
      barcode: '890100234088',
    },
    {
      medicineName: 'Ventolin HFA',
      batchNumber: 'VNT-2025-099',
      manufactureDate: subDays(now, 280),
      expiryDate: addDays(now, 85), // 85 days
      initialQuantity: 150,
      currentQuantity: 28, // Low stock
      unitCost: 26.00,
      status: 'ACTIVE',
      barcode: '890100234099',
    },

    // SAFE / LONG SHELF LIFE (1 to 2 years out)
    {
      medicineName: 'Amoxil 500',
      batchNumber: 'AMX-2026-088',
      manufactureDate: subDays(now, 60),
      expiryDate: addDays(now, 480),
      initialQuantity: 800,
      currentQuantity: 650,
      unitCost: 11.50,
      status: 'ACTIVE',
      barcode: '890100234101',
    },
    {
      medicineName: 'Bayer Safety Aspirin',
      batchNumber: 'BAY-2026-112',
      manufactureDate: subDays(now, 30),
      expiryDate: addDays(now, 620),
      initialQuantity: 1000,
      currentQuantity: 820,
      unitCost: 5.50,
      status: 'ACTIVE',
      barcode: '890100234112',
    },
    {
      medicineName: 'Tylenol Extra Strength',
      batchNumber: 'TYL-2026-554',
      manufactureDate: subDays(now, 45),
      expiryDate: addDays(now, 580),
      initialQuantity: 1200,
      currentQuantity: 940,
      unitCost: 4.80,
      status: 'ACTIVE',
      barcode: '890100234123',
    },
    {
      medicineName: 'Prilosec OTC',
      batchNumber: 'PRL-2026-017',
      manufactureDate: subDays(now, 90),
      expiryDate: addDays(now, 410),
      initialQuantity: 400,
      currentQuantity: 310,
      unitCost: 12.40,
      status: 'ACTIVE',
      barcode: '890100234134',
    },
    {
      medicineName: 'Prinivil 10',
      batchNumber: 'PRN-2026-301',
      manufactureDate: subDays(now, 40),
      expiryDate: addDays(now, 520),
      initialQuantity: 600,
      currentQuantity: 480,
      unitCost: 9.20,
      status: 'ACTIVE',
      barcode: '890100234145',
    },
    {
      medicineName: 'Glucophage XR',
      batchNumber: 'GLC-2026-880',
      manufactureDate: subDays(now, 20),
      expiryDate: addDays(now, 700),
      initialQuantity: 900,
      currentQuantity: 850,
      unitCost: 6.80,
      status: 'ACTIVE',
      barcode: '890100234156',
    },
    {
      medicineName: 'Lipitor 20',
      batchNumber: 'LPT-2026-611',
      manufactureDate: subDays(now, 50),
      expiryDate: addDays(now, 610),
      initialQuantity: 500,
      currentQuantity: 420,
      unitCost: 14.00,
      status: 'ACTIVE',
      barcode: '890100234167',
    },
  ];

  const batchMap = {};
  for (const b of batchesData) {
    const medId = medicineMap[b.medicineName];
    if (medId) {
      const createdBatch = await prisma.medicineBatch.create({
        data: {
          batchNumber: b.batchNumber,
          medicineId: medId,
          pharmacyId: apexPharmacy.id,
          manufactureDate: b.manufactureDate,
          expiryDate: b.expiryDate,
          initialQuantity: b.initialQuantity,
          currentQuantity: b.currentQuantity,
          unitCost: b.unitCost,
          status: b.status,
          barcode: b.barcode,
        },
      });
      batchMap[b.batchNumber] = createdBatch.id;

      // Create initial Stock Transaction (Model 8: StockTransaction)
      await prisma.stockTransaction.create({
        data: {
          type: 'INBOUND',
          medicineId: medId,
          batchId: createdBatch.id,
          pharmacyId: apexPharmacy.id,
          userId: pharmacistUser.id,
          quantity: b.initialQuantity,
          previousQuantity: 0,
          newQuantity: b.initialQuantity,
          reason: 'Initial stock intake from manufacturer purchase consignment',
          referenceNumber: `INIT-PO-${b.batchNumber}`,
          createdAt: b.manufactureDate,
        },
      });
    }
  }

  // 12. Create Suppliers (Model 7: Supplier)
  const suppliersData = [
    {
      name: 'MediCore Global Pharmaceuticals',
      contactPerson: 'David Miller',
      email: 'orders@medicorepharma.com',
      phone: '+1 (800) 456-7890',
      address: '1400 Enterprise Parkway',
      city: 'Jersey City',
      state: 'NJ',
      rating: 4.8,
      paymentTerms: 'Net 30 Days',
      isActive: true,
    },
    {
      name: 'BioHealth Wholesale Distribution',
      contactPerson: 'Amanda Hughes',
      email: 'supply@biohealthdist.com',
      phone: '+1 (800) 987-6543',
      address: '88 Logistics Way',
      city: 'Philadelphia',
      state: 'PA',
      rating: 4.6,
      paymentTerms: 'Net 45 Days',
      isActive: true,
    },
    {
      name: 'Apex Rx Logistics Inc.',
      contactPerson: 'Carlos Santana',
      email: 'dispensary@apexlogistics.com',
      phone: '+1 (888) 332-1100',
      address: '500 Airport Freight Road',
      city: 'Newark',
      state: 'NJ',
      rating: 4.9,
      paymentTerms: 'Immediate / 2% 10 Net 30',
      isActive: true,
    },
  ];

  const supplierMap = {};
  for (const s of suppliersData) {
    const created = await prisma.supplier.create({ data: s });
    supplierMap[s.name] = created.id;
  }

  // 13. Create Purchase Orders & Items (Models 16 & 17: PurchaseOrder, PurchaseOrderItem)
  const po1 = await prisma.purchaseOrder.create({
    data: {
      orderNumber: 'PO-2026-0041',
      supplierId: supplierMap['MediCore Global Pharmaceuticals'],
      pharmacyId: apexPharmacy.id,
      orderDate: subDays(now, 15),
      expectedDate: subDays(now, 10),
      receivedDate: subDays(now, 9),
      totalAmount: 14750.00,
      status: 'RECEIVED',
      notes: 'Quarterly restock for fast-moving cardiovascular and antibiotic lines.',
      items: {
        create: [
          {
            medicineId: medicineMap['Amoxil 500'],
            quantity: 500,
            unitPrice: 11.50,
            totalAmount: 5750.00,
            batchNumber: 'AMX-2026-088',
          },
          {
            medicineId: medicineMap['Lipitor 20'],
            quantity: 300,
            unitPrice: 14.00,
            totalAmount: 4200.00,
            batchNumber: 'LPT-2026-611',
          },
          {
            medicineId: medicineMap['Prinivil 10'],
            quantity: 500,
            unitPrice: 9.60,
            totalAmount: 4800.00,
            batchNumber: 'PRN-2026-301',
          },
        ],
      },
    },
  });

  const po2 = await prisma.purchaseOrder.create({
    data: {
      orderNumber: 'PO-2026-0089',
      supplierId: supplierMap['BioHealth Wholesale Distribution'],
      pharmacyId: apexPharmacy.id,
      orderDate: subDays(now, 2),
      expectedDate: addDays(now, 5),
      totalAmount: 8900.00,
      status: 'PENDING',
      notes: 'Urgent replacement order for expiring Ciprofloxacin and low-stock Ventolin Inhalers.',
      items: {
        create: [
          {
            medicineId: medicineMap['Cipro 500'],
            quantity: 200,
            unitPrice: 21.00,
            totalAmount: 4200.00,
          },
          {
            medicineId: medicineMap['Ventolin HFA'],
            quantity: 100,
            unitPrice: 32.00,
            totalAmount: 3200.00,
          },
          {
            medicineId: medicineMap['Lantus SoloStar'],
            quantity: 20,
            unitPrice: 75.00,
            totalAmount: 1500.00,
          },
        ],
      },
    },
  });

  // 14. Create Disposal Records (Model 18: DisposalRecord)
  const disposal1 = await prisma.disposalRecord.create({
    data: {
      batchId: batchMap['AMX-2024-001'],
      medicineName: 'Amoxil 500 (Amoxicillin Trihydrate)',
      batchNumber: 'AMX-2024-001',
      quantity: 85,
      reason: 'EXPIRED',
      disposalMethod: 'INCINERATION',
      pharmacistId: pharmacistUser.id,
      witnessName: 'Dr. Arthur Vance, Chief Pharmacist',
      certificateNumber: 'DISP-CERT-2026-0091',
      disposalDate: subDays(now, 3),
      notes: 'Certified pharmaceutical high-temperature incineration by BioHazard Solutions Inc.',
    },
  });

  // Stock transaction for disposal
  await prisma.stockTransaction.create({
    data: {
      type: 'DISPOSAL',
      medicineId: medicineMap['Amoxil 500'],
      batchId: batchMap['AMX-2024-001'],
      pharmacyId: apexPharmacy.id,
      userId: pharmacistUser.id,
      quantity: -85,
      previousQuantity: 85,
      newQuantity: 0,
      reason: 'Authorized bio-waste incineration of expired stock',
      referenceNumber: 'DISP-CERT-2026-0091',
      createdAt: subDays(now, 3),
    },
  });

  // 15. Create Drug Interactions Knowledge Base (Model 14: DrugInteraction)
  const interactionsData = [
    {
      medicineA: 'Coumadin 5',
      medicineB: 'Advil Liqui-Gels',
      severity: 'SEVERE',
      description: 'Concurrent use of Warfarin and Ibuprofen dramatically increases major gastrointestinal bleeding and hemorrhage risk due to combined antiplatelet and anticoagulant effects.',
      mechanism: 'Inhibition of platelet COX-1 enzyme, gastroduodenal mucosal damage caused by NSAIDs, coupled with Warfarin-mediated hypoprothrombinemia.',
      clinicalRecommendation: 'Avoid combination. Consider Paracetamol / Acetaminophen (Tylenol) as safer alternative for pain relief in anticoagulated patients. Monitor INR and stool color.',
    },
    {
      medicineA: 'Prinivil 10',
      medicineB: 'Advil Liqui-Gels',
      severity: 'MODERATE',
      description: 'NSAIDs like Ibuprofen may diminish the antihypertensive effectiveness of ACE inhibitors like Lisinopril and acutely precipitate renal impairment.',
      mechanism: 'NSAIDs inhibit renal prostaglandins synthesis, causing sodium retention and reducing renal blood flow.',
      clinicalRecommendation: 'Monitor blood pressure regularly. Check serum creatinine and potassium levels within 1-2 weeks if combination is unavoidable.',
    },
    {
      medicineA: 'Glucophage XR',
      medicineB: 'Cipro 500',
      severity: 'MODERATE',
      description: 'Fluoroquinolones may cause severe dysglycemia (both acute hypoglycemia and hyperglycemia) when co-administered with oral antidiabetic agents like Metformin.',
      mechanism: 'Fluoroquinolones stimulate pancreatic beta-cell potassium channels, altering insulin release.',
      clinicalRecommendation: 'Frequent fingerstick capillary blood glucose monitoring. Educate patient on recognizing hypoglycemic tremors, sweating, or palpitations.',
    },
    {
      medicineA: 'Lipitor 20',
      medicineB: 'Cipro 500',
      severity: 'MILD',
      description: 'Weak inhibition of hepatic CYP3A4 metabolism may slightly elevate systemic statin exposure, potentially increasing muscle soreness or weakness.',
      mechanism: 'Competitive cytochrome P450 3A4 and hepatic organic anion transporter inhibition.',
      clinicalRecommendation: 'Advise patient to report unexplained muscle aches, tenderness, or dark tea-colored urine promptly.',
    },
    {
      medicineA: 'Coumadin 5',
      medicineB: 'Bayer Safety Aspirin',
      severity: 'SEVERE',
      description: 'Combining Warfarin with Aspirin provides additive antithrombotic effects with significantly heightened danger of upper gastrointestinal bleeding and hemorrhagic stroke.',
      mechanism: 'Irreversible COX-1 inhibition in platelets plus factor II, VII, IX, X suppression.',
      clinicalRecommendation: 'Unless specifically indicated under post-coronary stenting guidelines under specialist cardiologist supervision, co-administration is contraindicated.',
    },
    {
      medicineA: 'Prinivil 10',
      medicineB: 'Coumadin 5',
      severity: 'MILD',
      description: 'Minor pharmacokinetic interplay. Generally clinically manageable under normal therapeutic INR monitoring.',
      mechanism: 'Mild hepatic hemodynamics modulation.',
      clinicalRecommendation: 'Maintain standard routine INR and renal panel checks.',
    },
  ];

  for (const item of interactionsData) {
    await prisma.drugInteraction.create({ data: item });
  }

  // 16. Create Prescriptions & Items (Models 9 & 10: Prescription, PrescriptionItem)
  const rx1 = await prisma.prescription.create({
    data: {
      prescriptionNumber: 'RX-2026-9901',
      patientId: patientUser.id,
      doctorId: doctorUser.id,
      pharmacyId: apexPharmacy.id,
      status: 'VERIFIED',
      diagnosis: 'Stage 2 Essential Hypertension & Non-Insulin Dependent Diabetes Type 2',
      notes: 'Patient well-controlled on current ACE inhibitor and extended-release metformin regimen. Continue regular diet and exercise.',
      verifiedAt: subDays(now, 5),
      items: {
        create: [
          {
            medicineId: medicineMap['Prinivil 10'],
            medicineName: 'Prinivil 10mg (Lisinopril)',
            dosage: '1 Tablet (10mg)',
            frequency: 'Once Daily',
            duration: '90 Days',
            instructions: 'Take in the morning with or without food. Do not skip doses.',
          },
          {
            medicineId: medicineMap['Glucophage XR'],
            medicineName: 'Glucophage XR 500mg (Metformin)',
            dosage: '1 Tablet (500mg)',
            frequency: 'Twice Daily',
            duration: '90 Days',
            instructions: 'Take with morning and evening meals to minimize gastrointestinal upset.',
          },
          {
            medicineId: medicineMap['Lipitor 20'],
            medicineName: 'Lipitor 20mg (Atorvastatin)',
            dosage: '1 Tablet (20mg)',
            frequency: 'Once Daily at Bedtime',
            duration: '90 Days',
            instructions: 'Take at night. Avoid excessive grapefruit consumption.',
          },
        ],
      },
    },
  });

  const rx2 = await prisma.prescription.create({
    data: {
      prescriptionNumber: 'RX-2026-9982',
      patientId: patientUser.id,
      doctorId: doctorUser.id,
      pharmacyId: apexPharmacy.id,
      status: 'PENDING',
      diagnosis: 'Acute Bronchial Spasm with persistent nocturnal wheezing',
      notes: 'Uploaded by patient via optical scanner for clinical review and interaction clearance.',
      items: {
        create: [
          {
            medicineId: medicineMap['Ventolin HFA'],
            medicineName: 'Ventolin HFA Inhaler',
            dosage: '2 Puffs',
            frequency: 'Every 4-6 hours as needed',
            duration: '30 Days',
            instructions: 'Inhale 2 puffs for shortness of breath or wheezing.',
          },
        ],
      },
    },
  });

  // 17. Create Patient Reminders and Logs (Models 11 & 12: MedicineReminder, ReminderLog)
  const rem1 = await prisma.medicineReminder.create({
    data: {
      patientId: patientUser.id,
      medicineName: 'Prinivil (Lisinopril 10mg)',
      dosage: '1 Tablet',
      timeOfDay: 'MORNING',
      reminderTime: '08:00',
      startDate: subDays(now, 14),
      isActive: true,
    },
  });

  const rem2 = await prisma.medicineReminder.create({
    data: {
      patientId: patientUser.id,
      medicineName: 'Glucophage XR (Metformin 500mg)',
      dosage: '1 Tablet',
      timeOfDay: 'AFTERNOON',
      reminderTime: '13:00',
      startDate: subDays(now, 14),
      isActive: true,
    },
  });

  const rem3 = await prisma.medicineReminder.create({
    data: {
      patientId: patientUser.id,
      medicineName: 'Lipitor (Atorvastatin 20mg)',
      dosage: '1 Tablet',
      timeOfDay: 'NIGHT',
      reminderTime: '21:00',
      startDate: subDays(now, 14),
      isActive: true,
    },
  });

  // Medication Logs for adherence stats
  const logDates = [1, 2, 3, 4, 5, 6, 7];
  for (const d of logDates) {
    await prisma.reminderLog.create({
      data: {
        patientId: patientUser.id,
        reminderId: rem1.id,
        medicineName: 'Prinivil (Lisinopril 10mg)',
        scheduledFor: subDays(now, d),
        takenAt: subDays(now, d),
        status: 'TAKEN',
        notes: 'Taken on time with morning breakfast.',
      },
    });

    await prisma.reminderLog.create({
      data: {
        patientId: patientUser.id,
        reminderId: rem3.id,
        medicineName: 'Lipitor (Atorvastatin 20mg)',
        scheduledFor: subDays(now, d),
        takenAt: d === 3 ? null : subDays(now, d),
        status: d === 3 ? 'MISSED' : 'TAKEN',
        notes: d === 3 ? 'Forgot dose after late travel.' : 'Taken with evening tea.',
      },
    });
  }

  // 18. Create Audit Logs (Model 19: AuditLog)
  const auditEntries = [
    {
      userId: adminUser.id,
      userName: adminUser.name,
      role: 'ADMIN',
      action: 'SYSTEM_CONFIG',
      module: 'SYSTEM',
      details: 'Updated global safety expiry threshold window to 30, 60, and 90 days.',
      ipAddress: '192.168.1.101',
    },
    {
      userId: pharmacistUser.id,
      userName: pharmacistUser.name,
      role: 'PHARMACIST',
      action: 'BATCH_QUARANTINE',
      module: 'BATCHES',
      details: 'Quarantined expired Batch AMX-2024-001 (85 units) for certified incineration.',
      ipAddress: '192.168.1.104',
    },
    {
      userId: doctorUser.id,
      userName: doctorUser.name,
      role: 'DOCTOR',
      action: 'PRESCRIPTION_VERIFIED',
      module: 'PRESCRIPTIONS',
      details: 'Approved digital prescription RX-2026-9901 for Eleanor Bennett after drug interaction check cleared.',
      ipAddress: '192.168.1.110',
    },
    {
      userId: pharmacistUser.id,
      userName: pharmacistUser.name,
      role: 'PHARMACIST',
      action: 'DISPOSAL_CERTIFIED',
      module: 'DISPOSAL',
      details: 'Generated Biomedical Destruction Certificate DISP-CERT-2026-0091 for 85 expired units.',
      ipAddress: '192.168.1.104',
    },
    {
      userId: adminUser.id,
      userName: adminUser.name,
      role: 'ADMIN',
      action: 'USER_REGISTERED',
      module: 'USERS',
      details: 'Provisioned new staff account for Dr. Marcus Reynolds, MD (Cardiology).',
      ipAddress: '192.168.1.101',
    },
  ];

  for (const a of auditEntries) {
    await prisma.auditLog.create({ data: a });
  }

  // 19. Create Notifications (Model 13: Notification)
  await prisma.notification.create({
    data: {
      userId: adminUser.id,
      title: 'Critical Expiry Alert',
      message: '3 batches in Central Pharmacy have passed expiration and require immediate disposal.',
      type: 'EXPIRY',
      isRead: false,
      linkUrl: '/admin/reports',
    },
  });

  await prisma.notification.create({
    data: {
      userId: pharmacistUser.id,
      title: 'Batch Expiring in 9 Days',
      message: 'Batch CPR-2025-110 (Ciprofloxacin 500mg) will expire on ' + addDays(now, 9).toLocaleDateString() + '.',
      type: 'EXPIRY',
      isRead: false,
      linkUrl: '/pharmacist/expiry-tracker',
    },
  });

  await prisma.notification.create({
    data: {
      userId: pharmacistUser.id,
      title: 'Low Stock Alert: Ventolin Inhaler',
      message: 'Current stock is 28 units, below safety reorder threshold of 45 units.',
      type: 'LOW_STOCK',
      isRead: false,
      linkUrl: '/pharmacist/low-stock',
    },
  });

  await prisma.notification.create({
    data: {
      userId: doctorUser.id,
      title: 'Prescription Pending Review',
      message: 'New digitized prescription RX-2026-9982 from patient Eleanor Bennett awaits clinical sign-off.',
      type: 'PRESCRIPTION',
      isRead: false,
      linkUrl: '/doctor/prescription-review',
    },
  });

  await prisma.notification.create({
    data: {
      userId: patientUser.id,
      title: 'Medication Reminder',
      message: 'Time for your Prinivil 10mg dose. Take with water after breakfast.',
      type: 'REMINDER',
      isRead: false,
      linkUrl: '/patient/reminders',
    },
  });

  // 20. System Settings
  const settingsData = [
    { key: 'EXPIRY_WARNING_DAYS', value: '30,60,90', description: 'Expiry tier thresholds in days' },
    { key: 'LOW_STOCK_GLOBAL_THRESHOLD', value: '50', description: 'Default safety stock units before reorder trigger' },
    { key: 'ENABLE_EMAIL_ALERTS', value: 'true', description: 'Simulate automated nightly email notifications' },
    { key: 'AI_CLINICAL_MODEL', value: 'gemini-1.5-pro', description: 'Default Google Gemini model identifier' },
    { key: 'AUTOMATIC_QUARANTINE', value: 'true', description: 'Automatically move expired batches to quarantined status' },
  ];

  for (const s of settingsData) {
    await prisma.systemSetting.create({ data: s });
  }

  console.log('✅ MEDTRACK AI database successfully seeded with all 21 models!');
  console.log('--- DEMO ACCOUNTS FOR ALL 4 ROLES ---');
  console.log('👤 Admin:       admin@medtrack.ai       / Password@123');
  console.log('👤 Pharmacist:  pharmacist@medtrack.ai  / Password@123');
  console.log('👤 Doctor:      doctor@medtrack.ai      / Password@123');
  console.log('👤 Patient:     patient@medtrack.ai     / Password@123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
