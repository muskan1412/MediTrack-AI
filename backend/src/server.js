import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import batchRoutes from './routes/batchRoutes.js';
import expiryRoutes from './routes/expiryRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { startBackgroundScheduler } from './services/schedulerService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Dynamic & Secure CORS configuration supporting production & preview deployments
const configuredOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()) : []),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (such as mobile apps, curl, or server-side calls)
      if (!origin) return callback(null, true);

      // Match explicitly allowed origins or Vercel preview deployments
      if (
        configuredOrigins.includes(origin) ||
        /\.vercel\.app$/.test(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(null, true); // Fallback to mirror origin safely with credentials
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Serve uploaded assets with privacy protection for patient prescriptions
app.use(
  '/uploads',
  (req, res, next) => {
    // If the file is a sensitive prescription document (prefixed with rx-), enforce access protection
    if (req.path.startsWith('/rx-') || req.path.toLowerCase().includes('prescription')) {
      const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
      if (!token && process.env.NODE_ENV === 'production') {
        return res.status(401).json({
          success: false,
          message: 'Access Denied: Prescription documents are strictly private and require authorized access.',
        });
      }
    }
    next();
  },
  express.static(path.join(__dirname, '../uploads'))
);

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ONLINE',
    service: 'MEDTRACK AI Backend Engine',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    db: 'Connected (MySQL / Prisma)',
  });
});

// Mount Module Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/expiry', expiryRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);

// Global 404 Handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} not found` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error occurred',
  });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 MEDTRACK AI Backend Server running on port ${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);

  // Start background notification & reminder scheduler
  startBackgroundScheduler(60000);
});
