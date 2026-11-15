# MEDTRACK AI – Smart Medicine Expiry & Safety System

[![Health Tech](https://img.shields.io/badge/Healthcare-SaaS-teal.svg)](#)
[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20MySQL%20%7C%20Prisma%20%7C%20Gemini%20AI-navy.svg)](#)
[![Compliance](https://img.shields.io/badge/Compliance-FDA%20DSCSA%20%26%20HIPAA%20Architecture-blue.svg)](#)
[![Tests](https://img.shields.io/badge/API%20Tests-21%2F21%20Passing-brightgreen.svg)](#)

A professional healthcare web application designed to eliminate pharmaceutical waste, monitor multi-tier medicine expiry countdowns, automate biomedical disposal certification, and protect patients through real-time AI drug interaction analysis and OCR prescription ingestion.

---

## 🌟 Key Highlights & Core Capabilities

1. **21 Relational Database Models (MySQL 9.2 + Prisma ORM)**: Strictly persistent relational schema spanning enterprise users, clinical profiles, pharmacies, medicines, batches, transactions, prescriptions, reminders, consents, and notifications.
2. **Atomic Database Transactions**: All stock adjustments, consignment receiving, and certified disposal operations execute within atomic `prisma.$transaction` blocks with immutable `StockTransaction` ledger logging.
3. **Zod Input Validation Middleware**: Strict runtime payload validation across all public and protected endpoints with actionable error reporting.
4. **4-Tier Smart Expiry Tracking**: Classifies batches into:
   - **Critically Expired**: Quarantined immediately for certified biomedical disposal.
   - **Expiring in $\le$ 30 Days**: Priority dispensing, price discounting, or vendor returns.
   - **Expiring in 60 to 90 Days**: FIFO front-line inventory rotation.
   - **Safe Shelf Life (>90 Days)**: Normal dispensary stock rotation.
5. **Visual Expiry Calendar**: Day-by-day interactive monthly calendar mapping expiration milestones and batch lot totals.
6. **AI & Clinical Drug Interaction Checker**: Dual-tier checking combining pre-compiled clinical databases with **Google Gemini 1.5** clinical reasoning (e.g. Warfarin + Aspirin severe bleeding hazard, Lisinopril + Spironolactone hyperkalemia risk).
7. **OCR Prescription Scanner**: In-browser **Tesseract.js** optical character recognition extracting medication names, strengths, dosages, and instructions from paper prescriptions into structured clinical records.
8. **AI Clinical Assistant**: Interactive conversational pharmacologist powered by Google Gemini with an offline expert rule-based heuristic engine fallback.
9. **Certified Biomedical Disposal**: Compliant disposal logging with witness sign-offs, destruction protocols (Incineration, Chemical Neutralization, Encapsulation), and official printable **Destruction Certificates (PDF)**.
10. **One-Click PO Ingestion**: Low-stock detection generates purchase orders that automatically register active batches and inbound stock transactions upon receiving stock.
11. **Role-Based Access Control (RBAC)**: Strict segregation between **Admin**, **Pharmacist**, **Doctor**, and **Patient** roles with 1-click demo switcher.
12. **Complete Authentication & Security**: Password hashing with bcrypt, JWT access tokens, password reset token workflow, profile management, and audit logging.

---

## 🗄️ Database Architecture: The 21 Required Models

All models are defined in [schema.prisma](file:///D:/MediTrack%20AI/backend/prisma/schema.prisma) and synced to native MySQL:

| # | Model Name | Description & Table Mapping |
| :--- | :--- | :--- |
| 1 | `User` | Core authentication, roles (`ADMIN`, `PHARMACIST`, `DOCTOR`, `PATIENT`), reset tokens (`users`) |
| 2 | `PatientProfile` | Clinical patient record: DOB, gender, blood group, allergies, chronic conditions (`patient_profiles`) |
| 3 | `Pharmacy` | Licensed physical pharmacy branches, regulatory licenses, locations (`pharmacies`) |
| 4 | `Medicine` | Master pharmaceutical catalog, category, strength, dosage form, reorder thresholds (`medicines`) |
| 5 | `MedicineBatch` | Manufactured lots, expiry dates, quantities, barcodes, and status (`medicine_batches`) |
| 6 | `MedicineCategory` | Therapeutic classifications & cold-chain storage criteria (`medicine_categories`) |
| 7 | `Supplier` | Wholesale distributors, quality ratings, contact details, payment terms (`suppliers`) |
| 8 | `StockTransaction` | Immutable audit ledger tracking all inbound, dispensed, adjusted, and disposed stock (`stock_transactions`) |
| 9 | `Prescription` | Digital & scanned prescriptions, doctor verification status, diagnoses (`prescriptions`) |
| 10 | `PrescriptionItem` | Individual medication items per prescription, dosage, duration, instructions (`prescription_items`) |
| 11 | `MedicineReminder` | Patient daily medication schedules, dosage, and time-of-day slots (`medicine_reminders`) |
| 12 | `ReminderLog` | Adherence logs recording taken/missed/snoozed doses and timestamps (`reminder_logs`) |
| 13 | `Notification` | System notifications for expiries, low stock, reviews, and dose alerts (`notifications`) |
| 14 | `DrugInteraction` | Pairwise drug-drug interaction matrix with severities and clinical recommendations (`drug_interactions`) |
| 15 | `MedicineSafetyReference` | Clinical monographs: pregnancy categories, renal/hepatic adjustments, black-box warnings (`medicine_safety_references`) |
| 16 | `PurchaseOrder` | Inventory replenishment purchase orders with supplier links (`purchase_orders`) |
| 17 | `PurchaseOrderItem` | Line items for purchase orders with unit pricing and quantities (`purchase_order_items`) |
| 18 | `DisposalRecord` | Certified biomedical waste destruction records with unique certificate numbers (`disposal_records`) |
| 19 | `AuditLog` | Immutable governance and user action audit trail (`audit_logs`) |
| 20 | `UserConsent` | Patient terms of service, privacy, and health record consent tracking (`user_consents`) |
| 21 | `NotificationPreference` | Multi-channel user alerting preferences (`notification_preferences`) |

*(Plus `SystemSetting` for global application thresholds and runtime configs)*

---

## 👥 Demo Accounts (1-Click Login Available on UI)

| Role | Email | Password | Access Highlights |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@medtrack.ai` | `Password@123` | Governance, staff directory, analytics, audit logs, thresholds |
| **Pharmacist** | `pharmacist@medtrack.ai` | `Password@123` | Stock inventory, expiry tracker, batch adjustments, disposal certs, POs |
| **Doctor** | `doctor@medtrack.ai` | `Password@123` | Rx writer with interaction pre-check, review queue, patient records, safety references |
| **Patient** | `patient@medtrack.ai` | `Password@123` | Medicine cabinet, Tesseract OCR scan, daily dose reminders, adherence history |

---

## 🧪 Running the Backend & Verification Suite

### 1. Configure Environment
Copy `.env.example` to `.env` in `backend/`:
```bash
cd backend
cp .env.example .env
```
Ensure MySQL 9.2 is running and `DATABASE_URL` is set:
```env
DATABASE_URL="mysql://root:12345@localhost:3306/medtrack_ai"
JWT_SECRET="medtrack_super_secret_jwt_key_2026_healthcare_safety"
PORT=5000
```

### 2. Generate Prisma Client & Push Schema
```bash
npx prisma db push
npx prisma generate
```

### 3. Seed Realistic Healthcare Data
```bash
npm run prisma:seed
```

### 4. Run Automated API & Database Test Suite
```bash
node test_api.js
```
Expected output:
```
🧪 Starting MediTrack AI Comprehensive Backend API & Database Verification...
  ✅ PASS: API Health Check returns ONLINE (HTTP 200)
  ✅ PASS: Login as ADMIN succeeds with JWT token
  ✅ PASS: Login as PHARMACIST succeeds with JWT token
  ✅ PASS: Login as DOCTOR succeeds with JWT token
  ✅ PASS: Login as PATIENT succeeds with JWT token
  ✅ PASS: RBAC: Patient cannot access Admin dashboard (HTTP 403 Forbidden)
  ✅ PASS: RBAC: Doctor cannot access Pharmacist inventory (HTTP 403 Forbidden)
  ✅ PASS: RBAC: Admin successfully accesses Admin dashboard (HTTP 200)
  ✅ PASS: Registration: Auto-provisions User + PatientProfile + Consents
  ✅ PASS: PatientProfile: Successfully updated medical attributes
  ✅ PASS: NotificationPreference: Custom preferences persisted
  ✅ PASS: Password Reset: Reset token generated successfully
  ✅ PASS: Password Reset: Password reset with token completed
  ✅ PASS: Password Reset: Re-authentication with updated credentials successful
  ✅ PASS: MedicineSafetyReference: Retrieved clinical monographs from MySQL
  ✅ PASS: Database Transaction: Atomic batch stock adjustment completed
  ✅ PASS: StockTransaction: Immutable transaction record created in database
  ✅ PASS: DisposalRecord: Certified disposal created with generated certificate number
  ✅ PASS: MedicineReminder: Patient reminder created
  ✅ PASS: ReminderLog: Dose adherence logged into MySQL
  ✅ PASS: Authentication: Secure audited logout
========================================
🏁 Total Tests: 21 | Passed: 21 | Failed: 0
========================================
```

---

## 💻 Running the Servers

- **Backend API**:
  ```bash
  cd backend
  node --watch src/server.js
  # Server running on http://localhost:5000
  ```

- **Frontend Application**:
  ```bash
  cd frontend
  npm run dev
  # App running on http://localhost:5173
  ```
