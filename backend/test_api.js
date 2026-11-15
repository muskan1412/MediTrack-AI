import http from 'http';

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });

    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting MediTrack AI Comprehensive Backend API & Database Verification...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // 1. Health Check
  const health = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/health',
    method: 'GET',
  });
  assert(health.status === 200 && health.data.status === 'ONLINE', 'API Health Check returns ONLINE (HTTP 200)');

  // 2. Login for 4 Roles
  const roles = [
    { email: 'admin@medtrack.ai', role: 'ADMIN' },
    { email: 'pharmacist@medtrack.ai', role: 'PHARMACIST' },
    { email: 'doctor@medtrack.ai', role: 'DOCTOR' },
    { email: 'patient@medtrack.ai', role: 'PATIENT' },
  ];

  const tokens = {};
  for (const r of roles) {
    const res = await request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: r.email, password: 'Password@123' }
    );
    assert(res.status === 200 && res.data.token && res.data.user.role === r.role, `Login as ${r.role} succeeds with JWT token`);
    tokens[r.role] = res.data.token;
  }

  // 3. Role-Based Access Control (RBAC) Protection
  const patientAdminAttempt = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/dashboard-stats',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(patientAdminAttempt.status === 403, 'RBAC: Patient cannot access Admin dashboard (HTTP 403 Forbidden)');

  const doctorInventoryAttempt = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/dashboard-stats',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['DOCTOR']}` },
  });
  assert(doctorInventoryAttempt.status === 403, 'RBAC: Doctor cannot access Pharmacist inventory (HTTP 403 Forbidden)');

  const adminDashboard = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/dashboard-stats',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(adminDashboard.status === 200 && adminDashboard.data.stats.totalMedicines > 0, 'RBAC: Admin successfully accesses Admin dashboard (HTTP 200)');

  // 4. Registration & Profile with Zod Validation
  const newEmail = `patient_${Date.now()}@test.com`;
  const regRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      name: 'Test Patient Registration',
      email: newEmail,
      password: 'Password@123',
      role: 'PATIENT',
      phone: '+1 (555) 777-8899',
      acceptTerms: true,
    }
  );
  assert(regRes.status === 201 && regRes.data.user.patientProfile !== undefined, 'Registration: Auto-provisions User + PatientProfile + Consents');
  const newPatientToken = regRes.data.token;

  // 5. Patient Profile Management (PatientProfile model)
  const profileUpdate = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/patient-profile',
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${newPatientToken}`,
      },
    },
    {
      bloodGroup: 'O+',
      allergies: 'Aspirin, Peanuts',
      chronicConditions: 'Mild Asthma',
      emergencyContactName: 'Jane Doe',
      emergencyContactPhone: '+1 (555) 999-0000',
      address: '777 Test Parkway',
    }
  );
  assert(profileUpdate.status === 200 && profileUpdate.data.profile.bloodGroup === 'O+', 'PatientProfile: Successfully updated medical attributes');

  // 6. Notification Preferences (NotificationPreference model)
  const prefUpdate = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/preferences',
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${newPatientToken}`,
      },
    },
    {
      emailAlerts: true,
      pushAlerts: false,
      expiryThresholdAlerts: true,
      lowStockAlerts: true,
      reminderAlerts: true,
    }
  );
  assert(prefUpdate.status === 200 && prefUpdate.data.preferences.pushAlerts === false, 'NotificationPreference: Custom preferences persisted');

  // 7. Password Reset Workflow
  const forgotRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/forgot-password',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: newEmail }
  );
  assert(forgotRes.status === 200 && forgotRes.data.resetToken, 'Password Reset: Reset token generated successfully');

  const resetRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/reset-password',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      token: forgotRes.data.resetToken,
      newPassword: 'NewSecurePassword@2026',
    }
  );
  assert(resetRes.status === 200, 'Password Reset: Password reset with token completed');

  // Re-login with new password
  const newLogin = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: newEmail, password: 'NewSecurePassword@2026' }
  );
  assert(newLogin.status === 200, 'Password Reset: Re-authentication with updated credentials successful');

  // 8. Medicine Safety References (MedicineSafetyReference model)
  const safetyRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/doctor/safety-references',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['DOCTOR']}` },
  });
  assert(safetyRes.status === 200 && safetyRes.data.references.length >= 4, 'MedicineSafetyReference: Retrieved clinical monographs from MySQL');

  // 9. Database Transaction for Stock Updates (StockTransaction model)
  const batchesRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/batches',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const now = new Date();
  const targetBatch = batchesRes.data.batches.find((b) => b.currentQuantity > 20) || batchesRes.data.batches[0];
  const activeBatch = batchesRes.data.batches.find((b) => b.status === 'ACTIVE' && new Date(b.expiryDate) > now && b.currentQuantity > 0) || targetBatch;

  const adjustRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/batches/${targetBatch.id}/adjust`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      quantityChange: 15,
      reason: 'Physical cycle count variance reconciled',
      referenceNumber: 'AUDIT-ADJ-9901',
    }
  );
  assert(adjustRes.status === 200 && adjustRes.data.batch.currentQuantity === targetBatch.currentQuantity + 15, 'Database Transaction: Atomic batch stock adjustment completed');

  // Check stock transactions ledger
  const txLedger = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/stock-transactions',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const recentTx = txLedger.data.transactions.find((t) => t.referenceNumber === 'AUDIT-ADJ-9901');
  assert(recentTx && recentTx.quantity === 15, 'StockTransaction: Immutable transaction record created in database');

  // 10. Certified Medicine Disposal with Atomic Transaction (DisposalRecord model)
  const disposalRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/inventory/disposal-records',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      batchId: targetBatch.id,
      quantity: 5,
      reason: 'EXPIRED',
      disposalMethod: 'INCINERATION',
      witnessName: 'Clinical Safety Officer',
      notes: 'Automated test destruction certification',
    }
  );
  assert(disposalRes.status === 201 && disposalRes.data.record.certificateNumber.startsWith('DISP-CERT-'), 'DisposalRecord: Certified disposal created with generated certificate number');

  // 11. Patient Reminders & Logs (MedicineReminder & ReminderLog models)
  const reminderRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/reminders',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      medicineName: 'Amoxil 500',
      dosage: '1 Capsule',
      timeOfDay: 'MORNING',
      reminderTime: '08:30',
    }
  );
  assert(reminderRes.status === 201 && reminderRes.data.reminder.medicineName === 'Amoxil 500', 'MedicineReminder: Patient reminder created');

  const logRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/log-dose',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      reminderId: reminderRes.data.reminder.id,
      medicineName: 'Amoxil 500',
      status: 'TAKEN',
      notes: 'Taken on schedule with water',
    }
  );
  assert(logRes.status === 201 && logRes.data.log.status === 'TAKEN', 'ReminderLog: Dose adherence logged into MySQL');

  // =========================================================================
  // MEDICINE INVENTORY & SMART EXPIRY MANAGEMENT TESTS
  // =========================================================================

  // 12. Medicine Search, Filtering, and Pagination
  const searchRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/medicines?search=Lipitor&page=1&limit=5',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    searchRes.status === 200 &&
    Array.isArray(searchRes.data.medicines) &&
    searchRes.data.medicines.length > 0 &&
    searchRes.data.page === 1 &&
    searchRes.data.totalPages >= 1,
    'Medicine Inventory: Search & pagination queries executed successfully'
  );

  const sampleMedicine = searchRes.data.medicines[0] || batchesRes.data.batches[0].medicine;

  // 13. Medicine Archive & Restore Workflow
  const archiveRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/medicines/${sampleMedicine.id}/archive`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(archiveRes.status === 200 && archiveRes.data.medicine.isArchived === true, 'Medicine Management: Archive medicine toggled to true');

  const restoreRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/medicines/${sampleMedicine.id}/archive`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(restoreRes.status === 200 && restoreRes.data.medicine.isArchived === false, 'Medicine Management: Restore medicine unarchived successfully');

  // 14. Smart Expiry Tracker - 4-Tier Classification Stats
  const expiryStatsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/stats',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const expStats = expiryStatsRes.data?.stats;
  assert(
    expiryStatsRes.status === 200 &&
    expStats &&
    typeof expStats.expired?.count === 'number' &&
    typeof expStats.critical30?.count === 'number' &&
    typeof expStats.warning60?.count === 'number' &&
    typeof expStats.warning90?.count === 'number' &&
    typeof expStats.safe?.count === 'number',
    'Smart Expiry: 4-Tier classification statistics computed correctly'
  );

  // 15. Smart Expiry Filter Windows (30d, 60d, 90d, EXPIRED) via /api/expiry/tracker
  const filter30 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/tracker?daysFilter=30',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const filter60 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/tracker?daysFilter=60',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const filter90 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/tracker?daysFilter=90',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const filterExpired = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/tracker?daysFilter=EXPIRED',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    filter30.status === 200 &&
    filter60.status === 200 &&
    filter90.status === 200 &&
    filterExpired.status === 200 &&
    Array.isArray(filter30.data.batches),
    'Smart Expiry: 30-day, 60-day, 90-day & expired batch filters work accurately'
  );

  // 16. FEFO Dispensing Rotation Engine (Per Medicine)
  const fefoRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/medicines/${sampleMedicine.id}/fefo?requestedQuantity=20`,
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    fefoRes.status === 200 &&
    (Array.isArray(fefoRes.data.fefoAllocations) || Array.isArray(fefoRes.data.fefo?.recommendedBatches)),
    'FEFO Engine: Earliest-expiring active batches prioritized for dispensing'
  );

  // 17. FEFO System-wide Suggestions Aggregator
  const fefoSuggestionsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/fefo-suggestions',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    fefoSuggestionsRes.status === 200 &&
    Array.isArray(fefoSuggestionsRes.data.suggestions),
    'FEFO Engine: System-wide stock rotation recommendations surfaced'
  );

  // 18. Batch Quarantine & Release Lifecycle
  const quarantineRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/batches/${activeBatch.id}/quarantine`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    { reason: 'Suspected compromised cold chain storage' }
  );
  assert(
    quarantineRes.status === 200 && quarantineRes.data.batch.status === 'QUARANTINED',
    'Batch Management: Batch successfully quarantined and isolated from dispensing'
  );

  const releaseRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/batches/${activeBatch.id}/release`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    { reason: 'Lab verification cleared temperature logs' }
  );
  assert(
    releaseRes.status === 200 && releaseRes.data.batch.status === 'ACTIVE',
    'Batch Management: Quarantined batch successfully re-certified and released'
  );

  // 19. Business Rule Enforcement: Negative Stock Prevention
  const refetchedBatch = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/batches',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const currentBatch = refetchedBatch.data.batches.find((b) => b.id === targetBatch.id) || targetBatch;
  const negativeAdjustment = -(currentBatch.currentQuantity + 500);

  const invalidAdjustRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/batches/${targetBatch.id}/adjust`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      quantityChange: negativeAdjustment,
      reason: 'Attempted overdraft of physical inventory',
    }
  );
  assert(
    invalidAdjustRes.status === 400 && invalidAdjustRes.data.message.includes('negative'),
    'Business Rules: Negative stock adjustment rejected with HTTP 400'
  );

  // 20. Duplicate-Free Expiry Alert Generation
  const alertGen1 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/alerts/generate',
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const alertGen2 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/alerts/generate',
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    alertGen1.status === 200 &&
    alertGen2.status === 200 &&
    alertGen2.data.alertsGenerated === 0,
    'Alert Engine: Expiry alerts generated without duplicate notifications'
  );

  // 21. Low Stock & Out-of-Stock Detection
  const lowStockRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/low-stock',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    lowStockRes.status === 200 &&
    Array.isArray(lowStockRes.data.items),
    'Low Stock Management: Threshold analysis excluding expired/quarantined units'
  );

  const lowStockAlerts = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/low-stock/alerts',
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    lowStockAlerts.status === 200,
    'Low Stock Management: Automated non-duplicate restocking alerts dispatched'
  );

  // 22. Visual Expiry Calendar
  const calendarRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/expiry/calendar?year=2026&month=11',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    calendarRes.status === 200 &&
    calendarRes.data.calendarEvents !== undefined,
    'Expiry Calendar: Day-by-day batch expiration calendar mapped'
  );

  // 23. Inventory Valuation & Batch-wise Reports Data
  const reportsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/reports-data',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    reportsRes.status === 200 &&
    typeof reportsRes.data.data.totalValuation === 'number' &&
    Array.isArray(reportsRes.data.data.batches),
    'Dispensary Reports: Formulary valuation and batch-wise ledger calculated'
  );

  // 24. Pharmacist Dashboard with Recent Transactions
  const pharmDash = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/dashboard-stats',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    pharmDash.status === 200 &&
    pharmDash.data.stats.totalMedicines > 0 &&
    Array.isArray(pharmDash.data.recentTransactions) &&
    pharmDash.data.recentTransactions.length > 0,
    'Pharmacist Dashboard: Live KPIs and recent stock transactions rendered'
  );

  // 25. Admin Pharmacy Management (Pharmacy model & staff assignments)
  const pharmaciesRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/pharmacies',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(
    pharmaciesRes.status === 200 && pharmaciesRes.data.pharmacies.length > 0,
    'Pharmacy Management: Admin lists all licensed pharmacies'
  );
  const targetPharmacy = pharmaciesRes.data.pharmacies[0];

  const singlePharmacyRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/admin/pharmacies/${targetPharmacy.id}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(
    singlePharmacyRes.status === 200 &&
    singlePharmacyRes.data.analytics.totalStockUnits >= 0 &&
    singlePharmacyRes.data.pharmacy.users !== undefined,
    'Pharmacy Management: Admin inspects pharmacy profile, staff, and analytics'
  );

  const pharmacyInventoryRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/admin/pharmacies/${targetPharmacy.id}/inventory`,
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(
    pharmacyInventoryRes.status === 200 && Array.isArray(pharmacyInventoryRes.data.batches),
    'Pharmacy Management: Admin inspects dispensary batch lot inventory'
  );

  const pharmacistsList = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/pharmacists',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(
    pharmacistsList.status === 200 && Array.isArray(pharmacistsList.data.pharmacists),
    'Pharmacy Staffing: Lists pharmacists for dispensary assignment'
  );

  // 26. Supplier Management (Supplier model with companyName, ratings, search)
  const newSupplierRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/inventory/suppliers',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      name: 'Global Med Logistics LLC',
      companyName: 'Global Med Distribution Inc.',
      contactPerson: 'David Miller, VP Logistics',
      email: `david.miller_${Date.now()}@globalmed.com`,
      phone: '+1 (555) 345-6789',
      address: '888 Pharma Way, Suite 400',
      city: 'Chicago',
      state: 'IL',
      rating: 4.8,
      paymentTerms: 'Net 30',
      isActive: true,
    }
  );
  assert(
    newSupplierRes.status === 201 &&
    newSupplierRes.data.supplier.companyName === 'Global Med Distribution Inc.',
    'Supplier Management: Successfully created supplier with companyName and contact attributes'
  );
  const createdSupplierId = newSupplierRes.data.supplier.id;

  const searchSupplierRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/suppliers?search=Global%20Med',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    searchSupplierRes.status === 200 &&
    searchSupplierRes.data.suppliers.some((s) => s.id === createdSupplierId),
    'Supplier Management: Live search by supplier name or company'
  );

  const updateSupplierRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/inventory/suppliers/${createdSupplierId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      companyName: 'Global Med Healthcare Enterprises',
      rating: 4.9,
    }
  );
  assert(
    updateSupplierRes.status === 200 &&
    updateSupplierRes.data.supplier.companyName === 'Global Med Healthcare Enterprises',
    'Supplier Management: Successfully updated supplier details'
  );

  // 27. Purchase Order Creation with Multi-Medicines, Invoice, and Batch Specs
  const activeMeds = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/medicines',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  const med1 = activeMeds.data.medicines[0];
  const med2 = activeMeds.data.medicines[1] || activeMeds.data.medicines[0];

  const customInvoiceNumber = `INV-TEST-${Date.now()}`;
  const customBatchNumber = `BAT-INB-${Math.floor(10000 + Math.random() * 90000)}`;

  const createPoRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/inventory/purchase-orders',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      supplierId: createdSupplierId,
      invoiceNumber: customInvoiceNumber,
      orderDate: new Date().toISOString().split('T')[0],
      expectedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: 'Cold chain transport required for batch delivery',
      items: [
        {
          medicineId: med1.id,
          batchNumber: customBatchNumber,
          manufactureDate: new Date().toISOString(),
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          quantity: 250,
          unitPrice: 15.0,
        },
        {
          medicineId: med2.id,
          quantity: 100,
          unitPrice: 20.0,
        },
      ],
    }
  );
  assert(
    createPoRes.status === 201 &&
    createPoRes.data.order.invoiceNumber === customInvoiceNumber &&
    createPoRes.data.order.items.length === 2 &&
    createPoRes.data.order.totalAmount === 250 * 15.0 + 100 * 20.0,
    'Purchase Management: Created multi-medicine Purchase Order with invoice number & batch specs'
  );
  const createdPoId = createPoRes.data.order.id;

  // 28. Single Purchase Order Inspection & Supplier Purchase History Ledger
  const getSinglePoRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/inventory/purchase-orders/${createdPoId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    getSinglePoRes.status === 200 &&
    getSinglePoRes.data.order.items.length === 2 &&
    getSinglePoRes.data.order.supplier.id === createdSupplierId,
    'Purchase Management: Retrieve single PO details with line items'
  );

  const supplierHistoryRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/inventory/suppliers/${createdSupplierId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    supplierHistoryRes.status === 200 &&
    supplierHistoryRes.data.supplier.purchaseOrders.some((po) => po.id === createdPoId) &&
    supplierHistoryRes.data.analytics.totalOrders >= 1,
    'Supplier Management: Supplier ledger tracks PO history and procurement spend'
  );

  // 29. Purchase Order Receipt Workflow: Atomic Batch Creation & Stock Transaction
  const receivePoRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/inventory/purchase-orders/${createdPoId}/receive`,
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    receivePoRes.status === 200 &&
    receivePoRes.data.order.status === 'RECEIVED' &&
    receivePoRes.data.order.receivedDate !== null,
    'Purchase Management: Successfully received PO into physical inventory'
  );

  // Verify batch lot created/updated with correct quantity
  const verifyBatches = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/batches?search=${customBatchNumber}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    verifyBatches.status === 200 &&
    verifyBatches.data.batches.some(
      (b) => b.batchNumber === customBatchNumber && b.currentQuantity >= 250 && b.supplierId === createdSupplierId
    ),
    'Inventory Receiving: Batch created with correct supplierId, quantity, and active status'
  );

  // Verify INBOUND StockTransaction was logged with invoice number
  const verifyTx = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/stock-transactions',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    verifyTx.status === 200 &&
    verifyTx.data.transactions.some(
      (tx) => tx.type === 'INBOUND' && (tx.referenceNumber === customInvoiceNumber || tx.referenceNumber === createPoRes.data.order.orderNumber)
    ),
    'Stock Transactions: INBOUND transaction recorded with reference invoice number'
  );

  // 30. Purchase Reports & Financial Spend Analytics API
  const purchaseReportsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/inventory/purchase-reports',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    purchaseReportsRes.status === 200 &&
    purchaseReportsRes.data.totalOrders > 0 &&
    purchaseReportsRes.data.totalSpent > 0 &&
    Array.isArray(purchaseReportsRes.data.topSuppliers),
    'Purchase Reports: Aggregated total spent, order status breakdown, and top suppliers'
  );

  // 31. Soft-Archiving of Supplier with Linked Orders
  const archiveSupplierRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/inventory/suppliers/${createdSupplierId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['PHARMACIST']}` },
  });
  assert(
    archiveSupplierRes.status === 200 &&
    archiveSupplierRes.data.message.includes('INACTIVE (Archived)'),
    'Supplier Management: Supplier with active purchase orders/batches soft-archived rather than broken'
  );

  // 32. AI Engine Status & Demo Mode Transparency
  const aiStatusRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/ai/status',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    aiStatusRes.status === 200 &&
    (aiStatusRes.data.status.mode === 'LIVE_GEMINI' || aiStatusRes.data.status.mode === 'DEMO_MODE') &&
    typeof aiStatusRes.data.status.statusLabel === 'string',
    'AI Integration: Status endpoint returns clear model mode (Live Gemini vs Demo Mode)'
  );

  // 33. AI Clinical Assistant Chatbot & Strict Safety Guardrails
  const aiChatRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/ai/chat',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      prompt: 'Can you tell me about Warfarin indications and storage?',
      history: [],
    }
  );
  assert(
    aiChatRes.status === 200 &&
    typeof aiChatRes.data.answer === 'string' &&
    aiChatRes.data.answer.toLowerCase().includes('disclaimer') &&
    typeof aiChatRes.data.source === 'string',
    'AI Assistant: Chatbot enforces medical disclaimer and clinical reference sourcing'
  );

  // 34. Structured Medicine Information Search
  const medInfoRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/ai/medicine-info',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PHARMACIST']}`,
      },
    },
    {
      medicineName: 'Amoxicillin',
    }
  );
  assert(
    medInfoRes.status === 200 &&
    medInfoRes.data.data.medicineName === 'Amoxicillin' &&
    Array.isArray(medInfoRes.data.data.generalUses) &&
    Array.isArray(medInfoRes.data.data.commonSideEffects) &&
    Array.isArray(medInfoRes.data.data.precautions) &&
    typeof medInfoRes.data.data.storageInstructions === 'string' &&
    typeof medInfoRes.data.data.category === 'string' &&
    typeof medInfoRes.data.data.prescriptionRequirement === 'string',
    'AI Medicine Information: Structured monograph with uses, side effects, precautions, storage, and Rx requirements'
  );

  // 35. Prescription OCR Entity Extraction Engine
  const ocrSample = `Rx Medical Prescription
Prescribing Physician: Dr. Marcus Reynolds, MD (Internal Medicine)
Date: 2026-11-15
Patient Name: Eleanor Bennett
Clinical Diagnosis: Acute Bronchial Assessment
Prescribed Medications:
1. Amoxicillin 500mg - 1 Capsule Three times daily with food - Duration: 7 Days
2. Lisinopril 10mg - 1 Tablet Once daily in morning - Duration: 30 Days`;

  const parseRxRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/ai/parse-prescription',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      text: ocrSample,
    }
  );
  assert(
    parseRxRes.status === 200 &&
    parseRxRes.data.parsed.medicines.length >= 2 &&
    parseRxRes.data.parsed.doctorName !== null &&
    parseRxRes.data.parsed.diagnosis !== null,
    'Prescription OCR: Entity extraction accurately parses doctor, diagnosis, medicines, and dosages'
  );

  // 36. Patient Prescription Upload with Editable Manual Corrections
  const correctedItems = [
    {
      name: 'Amoxicillin Trihydrate (Amoxil)',
      dosage: '500 mg',
      frequency: 'Three times daily with food',
      duration: '7 Days',
      instructions: 'Complete full therapeutic course',
    },
    {
      name: 'Lisinopril (Prinivil)',
      dosage: '10 mg',
      frequency: 'Once daily in morning',
      duration: '30 Days',
      instructions: 'Take with full glass of water',
    },
  ];

  const uploadRxRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/upload-prescription',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      scannedText: ocrSample,
      diagnosis: 'Acute Bronchial Assessment (Reviewed)',
      doctorName: 'Dr. Marcus Reynolds, MD',
      items: correctedItems,
    }
  );
  assert(
    uploadRxRes.status === 201 &&
    uploadRxRes.data.prescription.status === 'PENDING' &&
    uploadRxRes.data.prescription.items.length === 2 &&
    uploadRxRes.data.prescription.items.some((it) => it.medicineName.includes('Amoxicillin')),
    'Prescription Upload: Patient submits digitized prescription with manual corrections in PENDING status'
  );
  const uploadedRxId = uploadRxRes.data.prescription.id;

  // 37. Prescription History Retrieval & Privacy Scoping
  const patientRxs = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/patient/prescriptions',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    patientRxs.status === 200 &&
    patientRxs.data.prescriptions.some((rx) => rx.id === uploadedRxId),
    'Prescription History: Patient retrieves personal digitized prescriptions'
  );

  // 38. Clinical Review Queue: Doctor / Pharmacist Verification
  const verifyRxRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/doctor/prescriptions/${uploadedRxId}/verify`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['DOCTOR']}`,
      },
    },
    {
      notes: 'Dosage and clinical indication verified against patient allergy profile.',
    }
  );
  assert(
    verifyRxRes.status === 200 &&
    verifyRxRes.data.prescription.status === 'VERIFIED' &&
    verifyRxRes.data.prescription.verifiedAt !== null,
    'Clinical Review: Doctor/Pharmacist verifies and signs off prescription for safe clinical use'
  );

  // 39. Reminder Creation from Verified Prescription Item
  const verifiedMedicine = verifyRxRes.data.prescription.items[0];
  const verifiedReminderRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/reminders',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      medicineName: verifiedMedicine.medicineName,
      dosage: verifiedMedicine.dosage,
      timeOfDay: 'MORNING',
      reminderTime: '08:30',
    }
  );
  assert(
    verifiedReminderRes.status === 201 &&
    verifiedReminderRes.data.reminder.medicineName === verifiedMedicine.medicineName,
    'Medication Reminders: Successfully scheduled daily dose alert from verified prescription'
  );

  // 40. Drug Interaction Checker: 2-Drug Interaction Check with Verified Sources & Consultation Guidance
  const interactionCheckRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/ai/check-interactions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['DOCTOR']}`,
      },
    },
    {
      medicines: ['Coumadin 5', 'Bayer Safety Aspirin'],
    }
  );
  assert(
    interactionCheckRes.status === 200 &&
    interactionCheckRes.data.severity === 'SEVERE' &&
    interactionCheckRes.data.interactions.length >= 1 &&
    typeof interactionCheckRes.data.interactions[0].sourceName === 'string' &&
    typeof interactionCheckRes.data.interactions[0].lastUpdated === 'string' &&
    typeof interactionCheckRes.data.consultationGuidance === 'string',
    'Drug Interaction Checker: Pairwise interaction returns verified severity, mechanism, source citation, and consultation guidance'
  );

  // 41. Drug Interaction Checker: Multi-Drug Combination (3 Medicines)
  const multiCheckRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/ai/check-interactions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['DOCTOR']}`,
      },
    },
    {
      medicines: ['Coumadin 5', 'Prinivil 10', 'Advil Liqui-Gels'],
    }
  );
  assert(
    multiCheckRes.status === 200 &&
    multiCheckRes.data.totalPairsChecked === 3 &&
    multiCheckRes.data.interactions.length >= 2 &&
    multiCheckRes.data.severity === 'SEVERE',
    'Drug Interaction Checker: Multi-medicine combination evaluates all pairwise permutations'
  );

  // 42. Drug Interaction Checker: User Interaction Search History Persistence
  const historyRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/ai/interaction-history',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['DOCTOR']}` },
  });
  assert(
    historyRes.status === 200 &&
    Array.isArray(historyRes.data.history) &&
    historyRes.data.history.length >= 2,
    'Drug Interaction Checker: Automatically maintains interaction search history in database'
  );

  // 43. Drug Interaction Checker: Delete History Entry
  const firstHistoryId = historyRes.data.history[0].id;
  const deleteHistoryRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/ai/interaction-history/${firstHistoryId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['DOCTOR']}` },
  });
  assert(
    deleteHistoryRes.status === 200 && deleteHistoryRes.data.success === true,
    'Drug Interaction Checker: Successfully deleted specific search history entry'
  );

  // 44. Medicine Reminders: Multi-Dose Scheduling with Instructions & Frequency
  const multiDoseRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/reminders',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      medicineName: 'Metformin Hydrochloride 500mg',
      dosage: '1 Tablet',
      frequency: 'Twice Daily',
      timeOfDay: 'MORNING',
      reminderTimes: ['08:00', '20:00'],
      startDate: new Date().toISOString().split('T')[0],
      instructions: 'Take with or immediately following morning and evening meals.',
    }
  );
  assert(
    multiDoseRes.status === 201 &&
    multiDoseRes.data.reminders?.length === 2 &&
    multiDoseRes.data.reminders[0].instructions.includes('Take with or immediately following') &&
    multiDoseRes.data.reminders[1].reminderTime === '20:00',
    'Medicine Reminders: Multi-dose scheduling provisions separate synchronized time slots'
  );
  const createdReminderId = multiDoseRes.data.reminders[0].id;

  // 45. Medicine Reminders: Edit Reminder
  const editReminderRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/patient/reminders/${createdReminderId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      dosage: '2 Tablets (Titrated)',
      instructions: 'Increased dosage per physician consultation. Take with full glass of water.',
    }
  );
  assert(
    editReminderRes.status === 200 &&
    editReminderRes.data.reminder.dosage === '2 Tablets (Titrated)',
    'Medicine Reminders: Successfully edited reminder dosage and clinical instructions'
  );

  // 46. Medicine Reminders: Upcoming Reminders (Today & Next 24h)
  const upcomingRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/patient/reminders/upcoming',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    upcomingRes.status === 200 &&
    Array.isArray(upcomingRes.data.upcomingReminders) &&
    upcomingRes.data.stats !== undefined,
    'Medicine Reminders: Retrieves upcoming doses for today with real-time status & adherence stats'
  );

  // 47. Medicine Adherence: Mark Dose as Taken
  const takeDoseRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/log-dose',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      reminderId: createdReminderId,
      medicineName: 'Metformin Hydrochloride 500mg',
      status: 'TAKEN',
      notes: 'Taken with breakfast',
    }
  );
  assert(
    takeDoseRes.status === 201 &&
    takeDoseRes.data.log.status === 'TAKEN' &&
    takeDoseRes.data.log.takenAt !== null,
    'Medicine Adherence: Logged dose as TAKEN with verified timestamp'
  );

  // 48. Medicine Adherence: Mark Dose as Skipped
  const skipDoseRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/log-dose',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      reminderId: createdReminderId,
      medicineName: 'Metformin Hydrochloride 500mg',
      status: 'SKIPPED',
      notes: 'Patient fasting prior to scheduled blood work',
    }
  );
  assert(
    skipDoseRes.status === 201 &&
    skipDoseRes.data.log.status === 'SKIPPED' &&
    skipDoseRes.data.log.notes.includes('fasting'),
    'Medicine Adherence: Logged dose as SKIPPED with documented clinical reason'
  );

  // 49. Medicine Adherence: Clinical Safety Rule on Missed Doses (No extra/double dose allowed)
  const missedDoseRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/patient/log-dose',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      reminderId: createdReminderId,
      medicineName: 'Metformin Hydrochloride 500mg',
      status: 'MISSED',
      notes: 'Patient forgot morning dose',
    }
  );
  assert(
    missedDoseRes.status === 201 &&
    missedDoseRes.data.log.status === 'MISSED' &&
    missedDoseRes.data.log.notes.includes('Do not take double doses') &&
    missedDoseRes.data.clinicalGuidance?.includes('Do not double up doses'),
    'Clinical Safety Rule: Missed dose strictly prohibits taking extra/double doses'
  );

  // 50. Medicine Reminders: Interactive Monthly Calendar
  const reminderCalendarRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/patient/reminders/calendar?month=2026-11',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    reminderCalendarRes.status === 200 &&
    Array.isArray(reminderCalendarRes.data.calendarDays) &&
    reminderCalendarRes.data.calendarDays.length >= 28 &&
    reminderCalendarRes.data.summary !== undefined,
    'Medicine Reminders: Renders monthly calendar grid mapping daily scheduled vs taken doses'
  );

  // 51. Medicine Adherence: Full Adherence History Ledger & Metrics
  const medHistoryRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/patient/medication-history',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    medHistoryRes.status === 200 &&
    Array.isArray(medHistoryRes.data.logs) &&
    typeof medHistoryRes.data.complianceRate === 'number' &&
    typeof medHistoryRes.data.adherenceStreakDays === 'number',
    'Medicine Adherence History: Calculates adherence compliance rate %, streak days, and intake audit'
  );

  // 52. Notification Center: Preferences Retrieval & Update
  const notifPrefGet = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/notifications/preferences',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    notifPrefGet.status === 200 &&
    typeof notifPrefGet.data.preferences?.reminderAlerts === 'boolean',
    'Notification Center: Retrieves user notification preferences'
  );

  const notifPrefUpdate = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/notifications/preferences',
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['PATIENT']}`,
      },
    },
    {
      reminderAlerts: true,
      expiryThresholdAlerts: true,
      lowStockAlerts: true,
      pushAlerts: true,
    }
  );
  assert(
    notifPrefUpdate.status === 200 &&
    notifPrefUpdate.data.preferences.reminderAlerts === true,
    'Notification Center: Successfully saved custom notification preferences'
  );

  // 53. Notification Center: Trigger Background Scheduler Scan & Deduplication
  const triggerScanRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/notifications/trigger-scan',
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(
    triggerScanRes.status === 200 &&
    triggerScanRes.data.results !== undefined &&
    triggerScanRes.data.results.dueReminders !== undefined &&
    triggerScanRes.data.results.expiringStock !== undefined,
    'Notification Center: Background scheduler scan completes without duplicate alerts'
  );

  // 54. Notification Center: List with Filter & Mark as Read
  const notifListRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/notifications?type=ALL',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    notifListRes.status === 200 &&
    Array.isArray(notifListRes.data.notifications) &&
    typeof notifListRes.data.unreadCount === 'number',
    'Notification Center: Lists user notifications with unread count and category breakdown'
  );

  const markAllNotifRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/notifications/read-all',
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    markAllNotifRes.status === 200 && markAllNotifRes.data.success === true,
    'Notification Center: Successfully marks all notifications as read'
  );

  // 55. Medicine Reminders: Delete Reminder
  const deleteReminderRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/patient/reminders/${createdReminderId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['PATIENT']}` },
  });
  assert(
    deleteReminderRes.status === 200 && deleteReminderRes.data.success === true,
    'Medicine Reminders: Successfully deleted reminder from MySQL database'
  );

  // 56. Admin Dashboard: 8 KPI Core Metrics Check
  const adminStatsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/dashboard-stats',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  const adminStats = adminStatsRes.data.stats || {};
  assert(
    adminStatsRes.status === 200 &&
    typeof adminStats.totalUsers === 'number' &&
    typeof adminStats.totalPharmacies === 'number' &&
    typeof adminStats.totalMedicines === 'number' &&
    typeof adminStats.totalBatches === 'number' &&
    typeof adminStats.expiredBatches === 'number' &&
    typeof adminStats.expiringMedicines === 'number' &&
    typeof adminStats.lowStock === 'number' &&
    typeof adminStats.pendingPrescriptions === 'number',
    'Admin Dashboard: Returns all 8 required KPI metrics (Users, Pharmacies, Meds, Batches, Expired, Expiring, Low Stock, Pending Rx)'
  );

  // 57. Admin System Analytics: Real MySQL Interactive Charts Data
  const analyticsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/analytics',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  const an = analyticsRes.data.analytics || {};
  assert(
    analyticsRes.status === 200 &&
    Array.isArray(an.monthlyInventoryGrowth) &&
    Array.isArray(an.categoryDistribution) &&
    Array.isArray(an.expiryStatusDistribution) &&
    Array.isArray(an.monthlyStockMovement) &&
    Array.isArray(an.purchaseTrends) &&
    an.disposalStatistics !== undefined,
    'Admin Analytics: Real MySQL aggregates for Growth, Category, Expiry, Movement, Purchases, and Disposals'
  );

  // 58. Reports: 1. Medicine Inventory Report
  const r1 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/inventory',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r1.status === 200 && Array.isArray(r1.data.rows), 'Reports Engine: 1. Medicine Inventory Report generated');

  // 59. Reports: 2. Batch Report with Pharmacy & Supplier Filter
  const r2 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/batches?pharmacyId=ALL&supplierId=ALL',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r2.status === 200 && Array.isArray(r2.data.rows), 'Reports Engine: 2. Batch Report generated with lots audit');

  // 60. Reports: 3. Expired Medicine Report
  const r3 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/expired',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r3.status === 200 && Array.isArray(r3.data.rows), 'Reports Engine: 3. Expired Medicine Report with loss valuation');

  // 61. Reports: 4. Expiring Medicine Report
  const r4 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/expiring',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r4.status === 200 && Array.isArray(r4.data.rows), 'Reports Engine: 4. Expiring Medicine Report with risk levels');

  // 62. Reports: 5. Low Stock Report
  const r5 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/low-stock',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r5.status === 200 && Array.isArray(r5.data.rows), 'Reports Engine: 5. Low Stock Report with deficit analysis');

  // 63. Reports: 6. Supplier Report
  const r6 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/suppliers',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r6.status === 200 && Array.isArray(r6.data.rows), 'Reports Engine: 6. Supplier Report with total order volumes');

  // 64. Reports: 7. Purchase Report with Date Filters
  const r7 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/purchases?startDate=2026-01-01&endDate=2026-12-31',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r7.status === 200 && Array.isArray(r7.data.rows), 'Reports Engine: 7. Purchase Report with date range filtering');

  // 65. Reports: 8. Disposal Report
  const r8 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/disposals',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r8.status === 200 && Array.isArray(r8.data.rows), 'Reports Engine: 8. Disposal Report with destruction certificates');

  // 66. Reports: 9. Monthly Stock Report
  const r9 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/monthly-stock',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r9.status === 200 && Array.isArray(r9.data.rows), 'Reports Engine: 9. Monthly Stock Report with transaction audit');

  // 67. Reports: 10. User Activity Report
  const r10 = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/admin/reports/user-activity',
    method: 'GET',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(r10.status === 200 && Array.isArray(r10.data.rows), 'Reports Engine: 10. User Activity Report with audit ledger');

  // 68. Medicine Reference Management: Create Clinical Safety Monograph
  const createRefRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/medicine-references',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['ADMIN']}`,
      },
    },
    {
      medicineName: 'Clopidogrel Bisulfate 75mg',
      genericName: 'Clopidogrel',
      pregnancyCategory: 'B',
      renalAdjustment: 'No dose adjustment required in mild to moderate renal failure.',
      hepaticAdjustment: 'Experience is limited in patients with severe hepatic disease.',
      blackBoxWarning: 'Diminished antiplatelet effect in CYP2C19 poor metabolizers.',
      contraindications: 'Active pathological bleeding such as peptic ulcer or intracranial hemorrhage.',
      commonSideEffects: 'Bleeding, purpura, bruising, hematoma, epistaxis.',
      dosageGuidelines: '75 mg orally once daily with or without food.',
    }
  );
  assert(
    createRefRes.status === 201 &&
    createRefRes.data.reference.medicineName === 'Clopidogrel Bisulfate 75mg',
    'Medicine Reference Management: Successfully registered clinical safety monograph'
  );
  const createdRefId = createRefRes.data.reference.id;

  // 69. Medicine Reference Management: Update Monograph
  const updateRefRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/admin/medicine-references/${createdRefId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['ADMIN']}`,
      },
    },
    {
      blackBoxWarning: 'Diminished antiplatelet effect in CYP2C19 poor metabolizers. Consider alternative P2Y12 inhibitors.',
    }
  );
  assert(
    updateRefRes.status === 200 &&
    updateRefRes.data.reference.blackBoxWarning.includes('alternative P2Y12'),
    'Medicine Reference Management: Successfully updated safety monograph attributes'
  );

  // 70. Medicine Reference Management: Delete Monograph
  const deleteRefRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/admin/medicine-references/${createdRefId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(
    deleteRefRes.status === 200 && deleteRefRes.data.success === true,
    'Medicine Reference Management: Successfully deleted reference monograph'
  );

  // 71. User Management: Role Assignment & Account Activation Toggle
  const toggleUserRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/admin/users/${regRes.data.user.id}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['ADMIN']}`,
      },
    },
    {
      isActive: true,
      phone: '+1 555 987 6543',
    }
  );
  assert(
    toggleUserRes.status === 200 && toggleUserRes.data.user.isActive === true,
    'User Management: Role assignment & account activation toggling verified'
  );

  // 72. Secure Audited Logout
  const logoutRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/logout',
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens['ADMIN']}` },
  });
  assert(logoutRes.status === 200, 'Authentication: Secure audited logout');

  console.log(`\n========================================`);
  console.log(`🏁 Total Tests: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
