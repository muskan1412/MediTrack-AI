# 🏥 MEDTRACK AI – Smart Medicine Expiry & Safety System

[![Health Tech](https://img.shields.io/badge/Healthcare-SaaS-008080.svg)](#)
[![Stack](https://img.shields.io/badge/Stack-React%2018%20%7C%20Node.js%20%7C%20MySQL%209.2%20%7C%20Prisma%20%7C%20Gemini%20AI-0A192F.svg)](#)
[![Compliance](https://img.shields.io/badge/Compliance-FDA%20DSCSA%20%26%20HIPAA%20Architecture-1E3A8A.svg)](#)
[![Automated Tests](https://img.shields.io/badge/Automated%20Tests-145%2F145%20Passing-10B981.svg)](#)
[![Production Ready](https://img.shields.io/badge/Deployment-Render%20%2B%20Vercel%20%2B%20Docker-blueviolet.svg)](#)

A commercial-grade, multi-tenant healthcare SaaS platform designed to eliminate pharmaceutical inventory waste, calculate real-time multi-tier expiration countdowns, enforce First-Expired, First-Out (FEFO) dispensing, automate certified biomedical disposal, and safeguard patients with Google Gemini AI drug interaction analysis and Tesseract.js OCR prescription ingestion.

---

## 📑 Table of Contents
1. [Core Features & Architecture](#-core-features--architecture)
2. [Technology Stack](#-technology-stack)
3. [Database Architecture (21 Relational Models)](#-database-architecture-21-relational-models)
4. [Demo Accounts & Role Access Matrix](#-demo-accounts--role-access-matrix)
5. [Local Development Quickstart](#-local-development-quickstart)
6. [Automated Test Suites (145 Tests)](#-automated-test-suites-145-tests)
7. [Production Deployment Guide](#-production-deployment-guide)
   - [A. Production MySQL Database (Aiven / TiDB / Railway)](#a-production-mysql-database)
   - [B. Backend Deployment on Render](#b-backend-deployment-on-render)
   - [C. Frontend Deployment on Vercel](#c-frontend-deployment-on-vercel)
   - [D. Containerized Deployment with Docker Compose](#d-containerized-deployment-with-docker-compose)
8. [Environment Variables Reference](#-environment-variables-reference)
9. [Security, HIPAA & Private Document Protection](#-security-hipaa--private-document-protection)
10. [Troubleshooting & FAQ](#-troubleshooting--faq)

---

## 🌟 Core Features & Architecture

### 1. 4-Tier Smart Expiry Tracking Engine
- 🟢 **Safe:** $>90$ days remaining (Standard dispensary rotation)
- 🟡 **Warning:** $31$–$90$ days remaining (Front-line FIFO/FEFO priority)
- 🔴 **Critical:** $1$–$30$ days remaining (Priority dispensing, return-to-vendor alerts)
- ⚫ **Expired:** $\le 0$ days (Automatic `EXPIRED` status; strict block from patient dispensing)

### 2. FEFO Dispensing Optimization
- Algorithmic earliest-expiring active batch allocation calculating exact fulfillment recommendations to prevent shelf expiration.

### 3. Quarantine & Certified Biomedical Disposal
- Batch isolation for lots affected by cold-chain excursions or recalls.
- High-temperature incineration and chemical destruction workflow generating audited destruction certificates (`DISP-CERT-2026-XXXX`).

### 4. Tesseract.js Optical Character Recognition (OCR) Scanner
- In-browser prescription digitization extracting physician details, diagnosis, medication names, strengths, and dosing intervals with an interactive manual correction modal.

### 5. Google Gemini 1.5 Clinical AI Assistant & Drug Interaction Checker
- Secure backend API proxy with clinical prompts and mandatory medical disclaimers.
- Pairwise interaction engine checking severities (`CRITICAL`, `MODERATE`, `MINOR`), physiological mechanisms, and clinical consultation guidance.
- Deterministic **Demo Mode** fallback utilizing an internal clinical formulary knowledge base when no API key is supplied.

### 6. Patient Reminders & Adherence Tracking
- Multi-dose daily schedules (`MORNING`, `AFTERNOON`, `EVENING`, `NIGHT`).
- Intake logging (`TAKEN` vs `SKIPPED` with clinical reason).
- Clinical safety protocol strictly prohibiting double-dosing after missed reminders.

### 7. Reporting & Analytics Engine
- 10 distinct operational reports with date filters, category filters, and CSV/PDF export.
- Live administrative aggregations: formulary growth, category distribution, valuation loss, and procurement trends.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router DOM v7, Lucide Icons, Recharts, Axios, React Hook Form, Zod |
| **Backend** | Node.js, Express.js (ES Modules), Prisma ORM 6.4, JWT, bcryptjs, Multer |
| **Database** | MySQL 8.0+ / 9.2 (ACID compliant, relational integrity) |
| **AI & OCR** | Google Gemini 1.5 Flash API (`@google/generative-ai`), Tesseract.js OCR |
| **DevOps & Deploy** | Render (`render.yaml`), Vercel (`vercel.json`), Docker, Docker Compose, Git |

---

## 🗄️ Database Architecture (21 Relational Models)

All models are defined in [`backend/prisma/schema.prisma`](file:///D:/MediTrack%20AI/backend/prisma/schema.prisma):

| # | Model | Description |
|---|---|---|
| 1 | `User` | Core identities, hashed passwords (`$2a$` / `$2b$`), and roles (`ADMIN`, `PHARMACIST`, `DOCTOR`, `PATIENT`) |
| 2 | `PatientProfile` | Blood group, allergies, chronic conditions, emergency contact, clinical intake |
| 3 | `Pharmacy` | Licensed physical branches, permit numbers, operational addresses |
| 4 | `Medicine` | Master formulary catalog, therapeutic category, strength, dosage form, unit price |
| 5 | `MedicineBatch` | Manufactured lots, manufacturing date, expiry date, inventory quantity, purchase cost |
| 6 | `MedicineCategory` | Classification taxonomy (Antibiotics, Antidiabetics, Cardiovascular, etc.) |
| 7 | `Supplier` | Wholesale pharmaceutical distributors, contact details, quality ratings |
| 8 | `StockTransaction` | Immutable financial and quantity audit trail (`INBOUND`, `DISPENSED`, `ADJUSTMENT`, `DISPOSAL`) |
| 9 | `Prescription` | Digital and scanned prescriptions, clinical diagnoses, physician verification status |
| 10 | `PrescriptionItem` | Individual line items per prescription with dosages, durations, and clinical notes |
| 11 | `MedicineReminder` | Patient intake reminders, frequency, and time-of-day slots |
| 12 | `ReminderLog` | Patient dose adherence logbook (`TAKEN`, `SKIPPED`) with compliance timestamps |
| 13 | `Notification` | Automated alerts for expiry thresholds, out-of-stock items, and pending reviews |
| 14 | `DrugInteraction` | Pairwise interaction database with severity rankings and pharmacological mechanisms |
| 15 | `MedicineSafetyReference`| Clinical monographs: FDA warnings, renal adjustments, pregnancy contraindications |
| 16 | `PurchaseOrder` | Inbound procurement orders with invoice numbers and delivery schedules |
| 17 | `PurchaseOrderItem` | Batch lot specifications and unit pricing per purchase order |
| 18 | `DisposalRecord` | Biomedical destruction receipts with unique certificate numbers and witness logs |
| 19 | `AuditLog` | Comprehensive security and administrative action trail with IP and user metadata |
| 20 | `UserConsent` | Informed consent, terms of service, and HIPAA compliance tracking |
| 21 | `NotificationPreference`| User-configurable alert channels (Email, In-App, Expiry alerts, Stock alerts) |

---

## 👥 Demo Accounts & Role Access Matrix

The system includes pre-seeded demo accounts across all 4 roles:

| Role | Email | Password | Access Highlights |
|---|---|---|---|
| **ADMIN** | `admin@medtrack.ai` | `Password@123` | Global user directory, pharmacy provisioning, analytics, audit log ledger |
| **PHARMACIST**| `pharmacist@medtrack.ai` | `Password@123` | Inventory catalog, batch lot creation, 4-tier expiry tracker, quarantine, POs |
| **DOCTOR** | `doctor@medtrack.ai` | `Password@123` | Pending prescription verification queue, patient records, safety monographs |
| **PATIENT** | `patient@medtrack.ai` | `Password@123` | OCR prescription scan, daily medication reminders, adherence history |

---

## 💻 Local Development Quickstart

### Prerequisites
- Node.js v18.0.0 or higher
- MySQL 8.0+ or 9.0+ running locally on port 3306

### 1. Clone & Configure Backend
```bash
cd backend
cp .env.example .env
npm install
```
Configure `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL="mysql://root:password@localhost:3306/medtrack_ai"
JWT_SECRET="medtrack_super_secret_jwt_key_2026_healthcare_safety"
PORT=5000
NODE_ENV="development"
```

### 2. Push Database Schema & Seed Data
```bash
npx prisma db push
npm run prisma:seed
```

### 3. Start Backend Server
```bash
npm run dev
# Server running at: http://localhost:5000
# Health check: http://localhost:5000/api/health
```

### 4. Configure & Start Frontend
```bash
cd ../frontend
npm install
npm run dev
# Web application running at: http://localhost:5173
```

---

## 🧪 Automated Test Suites (145 Tests)

Execute the end-to-end verification suites against the running backend:

```powershell
# 1. Comprehensive Backend Workflow & Integration Suite (94 Tests)
cd backend
node test_api.js

# 2. Senior QA & Security Audit Suite (51 Tests)
node test_qa_security_audit.js

# 3. Production Frontend Build Verification
cd ../frontend
npm run build
```

---

## 🚀 Production Deployment Guide

### A. Production MySQL Database
Do **not** use local SQLite in production. Choose a managed cloud MySQL provider:
- **Aiven for MySQL:** Free tier available, built-in SSL.
- **TiDB Cloud (Serverless MySQL):** Free tier with high availability and SSL.
- **Railway MySQL:** Simple 1-click cloud MySQL provisioning.

Obtain your connection string (format: `mysql://USER:PASSWORD@HOST:PORT/DATABASE?sslaccept=strict`).

---

### B. Backend Deployment on Render

1. **Push your repository to GitHub**:
   ```bash
   git remote add origin https://github.com/<your-username>/medtrack-ai.git
   git push -u origin main
   ```
2. **Log into Render ([render.com](https://render.com))**:
   - Click **New** $\to$ **Blueprint**.
   - Select your GitHub repository (`medtrack-ai`).
   - Render will automatically detect [`render.yaml`](file:///D:/MediTrack%20AI/render.yaml) and configure the `medtrack-ai-backend` web service.
3. **Configure Environment Variables in Render Dashboard**:
   - `DATABASE_URL`: Your production MySQL connection string.
   - `GEMINI_API_KEY`: Your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/).
   - `FRONTEND_URL`: `https://medtrack-ai.vercel.app` (or your Vercel URL).
   - `JWT_SECRET`: Random 64-character secret string.
4. **Deploy & Migrate**:
   - Render will build and deploy the backend.
   - Run the initial database migration from the Render Shell tab:
     ```bash
     npx prisma db push
     node prisma/seed.js
     ```
   - Test health check: `https://<your-render-backend-url>.onrender.com/api/health`

---

### C. Frontend Deployment on Vercel

1. **Log into Vercel ([vercel.com](https://vercel.com))**:
   - Click **Add New Project** $\to$ Import your GitHub repository.
2. **Configure Project Settings**:
   - **Root Directory:** Click Edit and select `frontend`.
   - **Framework Preset:** `Vite`.
   - **Build Command:** `npm run build`.
   - **Output Directory:** `dist`.
3. **Set Production Environment Variable**:
   - Name: `VITE_API_URL`
   - Value: `https://<your-render-backend-url>.onrender.com/api`
4. **Deploy**:
   - Click **Deploy**. Vercel will build and serve your static single-page application with automatic SSL and global CDN distribution.
   - Note: [`frontend/vercel.json`](file:///D:/MediTrack%20AI/frontend/vercel.json) ensures all SPA routes (`/dashboard`, `/login`, etc.) resolve properly on refresh.

---

### D. Containerized Deployment with Docker Compose

For deploying on any virtual private server (VPS, AWS EC2, DigitalOcean Droplet, Hetzner):

1. **Configure Environment File**:
   Create `.env` in the root directory:
   ```env
   DB_ROOT_PASSWORD=StrongRootPassword2026!
   DB_USER=medtrack_user
   DB_PASSWORD=StrongUserPassword2026!
   JWT_SECRET=YourProductionSecretKey64CharsLong
   GEMINI_API_KEY=AIzaSyYourGeminiApiKey
   FRONTEND_URL=https://your-domain.com
   ALLOWED_ORIGINS=https://your-domain.com,http://localhost:80
   ```
2. **Build and Start Containers**:
   ```bash
   docker-compose up -d --build
   ```
3. **Run Prisma Migrations in Container**:
   ```bash
   docker exec -it medtrack-backend npx prisma db push
   docker exec -it medtrack-backend node prisma/seed.js
   ```
4. Access the application on `http://<server-ip>` (Port 80) and API on `http://<server-ip>:5000`.

---

## 🔐 Security, HIPAA & Private Document Protection

1. **Never Commit Secrets:**
   - `.gitignore` is pre-configured to strictly exclude all `.env`, `.env.*`, and private upload files from Git.
2. **Private Prescription Storage:**
   - Patient-uploaded prescription documents stored in `/uploads/` are protected with cryptographic random filenames (`rx-<timestamp>-<hash>`).
   - In production mode, `/uploads/rx-*` files are gated by authentication middleware, preventing unauthenticated access.
3. **Bcrypt Password Security:**
   - All passwords use salted hashing (salt rounds = 10, verified `$2a$` / `$2b$` format); minimum 6-character length enforcement.
4. **Tenant Isolation:**
   - Cross-patient resource access attempts return HTTP 404 / 403.
5. **No AI Secret Exposure:**
   - The `/api/ai/status` endpoint never discloses the raw `GEMINI_API_KEY`.

---

## 📄 License
This project is proprietary healthcare software developed for pharmaceutical inventory compliance and clinical medicine safety management.
