import express from 'express';
import {
  login,
  register,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  getPatientProfile,
  updatePatientProfile,
  getNotificationPreferences,
  updateNotificationPreferences,
  getUserConsents,
  recordUserConsent,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
  patientProfileSchema,
  notificationPrefSchema,
  userConsentSchema,
} from '../validators/schemas.js';

const router = express.Router();

// Public Authentication Endpoints
router.post('/login', validate(loginSchema), login);
router.post('/register', validate(registerSchema), register);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);

// Protected Authentication & Profile Endpoints
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, validate(updateProfileSchema), updateProfile);
router.put('/change-password', authenticate, validate(changePasswordSchema), changePassword);

// Patient Profile
router.get('/patient-profile', authenticate, getPatientProfile);
router.put('/patient-profile', authenticate, validate(patientProfileSchema), updatePatientProfile);

// Notification Preferences
router.get('/preferences', authenticate, getNotificationPreferences);
router.put('/preferences', authenticate, validate(notificationPrefSchema), updateNotificationPreferences);

// User Consents
router.get('/consents', authenticate, getUserConsents);
router.post('/consents', authenticate, validate(userConsentSchema), recordUserConsent);

export default router;
