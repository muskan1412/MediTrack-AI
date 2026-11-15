import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../prisma.js';
import { logAudit } from '../middleware/audit.js';

const JWT_SECRET = process.env.JWT_SECRET || 'medtrack_super_secret_jwt_key_2026_healthcare_safety';

/**
 * User Login
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        pharmacy: true,
        patientProfile: true,
        notificationPreference: true,
      },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User does not exist.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account is currently deactivated. Contact admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Password incorrect.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await logAudit({
      req,
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'USER_LOGIN',
      module: 'AUTH',
      details: `User logged in successfully with role: ${user.role}`,
    });

    const { password: _, resetToken: __, resetTokenExpiry: ___, ...userData } = user;

    return res.status(200).json({
      success: true,
      message: 'Authentication successful',
      token,
      user: userData,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error during login' });
  }
};

/**
 * User Registration
 */
export const register = async (req, res) => {
  try {
    const {
      email,
      password,
      name,
      role = 'PATIENT',
      phone,
      licenseNumber,
      specialization,
      pharmacyId,
      acceptTerms = true,
    } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const assignedRole = ['ADMIN', 'PHARMACIST', 'DOCTOR', 'PATIENT'].includes(role) ? role : 'PATIENT';

    const newUser = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        name,
        role: assignedRole,
        phone: phone || null,
        licenseNumber: licenseNumber || null,
        specialization: specialization || null,
        pharmacyId: pharmacyId || null,
        isActive: true,
        // Auto-create patient profile if patient
        ...(assignedRole === 'PATIENT' && {
          patientProfile: {
            create: {
              address: '',
              allergies: 'None recorded',
              chronicConditions: 'None recorded',
            },
          },
        }),
        // Auto-create default notification preferences
        notificationPreference: {
          create: {
            emailAlerts: true,
            pushAlerts: true,
            expiryThresholdAlerts: true,
            lowStockAlerts: true,
            reminderAlerts: true,
          },
        },
      },
      include: {
        pharmacy: true,
        patientProfile: true,
        notificationPreference: true,
      },
    });

    // Record user consent
    if (acceptTerms) {
      await prisma.userConsent.create({
        data: {
          userId: newUser.id,
          consentType: 'TERMS_AND_PRIVACY',
          granted: true,
          ipAddress: req.ip || req.headers['x-forwarded-for'] || null,
          notes: 'Consent granted during registration workflow',
        },
      });
    }

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await logAudit({
      req,
      userId: newUser.id,
      userName: newUser.name,
      role: newUser.role,
      action: 'USER_REGISTERED',
      module: 'AUTH',
      details: `New account registered as ${newUser.role}`,
    });

    // Create a welcome notification
    await prisma.notification.create({
      data: {
        userId: newUser.id,
        title: 'Welcome to MEDTRACK AI',
        message: 'Your account has been successfully initialized. Explore your personalized healthcare safety workspace.',
        type: 'SYSTEM',
        isRead: false,
      },
    });

    const { password: _, resetToken: __, resetTokenExpiry: ___, ...userData } = newUser;

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      user: userData,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed due to server error' });
  }
};

/**
 * Logout
 */
export const logout = async (req, res) => {
  try {
    if (req.user) {
      await logAudit({
        req,
        userId: req.user.id,
        userName: req.user.name,
        role: req.user.role,
        action: 'USER_LOGOUT',
        module: 'AUTH',
        details: 'User logged out securely',
      });
    }
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error during logout' });
  }
};

/**
 * Get Current User Profile
 */
export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        pharmacy: true,
        patientProfile: true,
        notificationPreference: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { password, resetToken, resetTokenExpiry, ...userData } = user;
    return res.status(200).json({ success: true, user: userData });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve user profile' });
  }
};

/**
 * Update Profile
 */
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, specialization, licenseNumber } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name !== undefined ? name : undefined,
        phone: phone !== undefined ? phone : undefined,
        specialization: specialization !== undefined ? specialization : undefined,
        licenseNumber: licenseNumber !== undefined ? licenseNumber : undefined,
      },
      include: {
        pharmacy: true,
        patientProfile: true,
        notificationPreference: true,
      },
    });

    await logAudit({
      req,
      userId: req.user.id,
      userName: updated.name,
      role: updated.role,
      action: 'PROFILE_UPDATED',
      module: 'USERS',
      details: 'User updated personal profile details',
    });

    const { password, resetToken, resetTokenExpiry, ...userData } = updated;
    return res.status(200).json({ success: true, message: 'Profile updated successfully', user: userData });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

/**
 * Change Password
 */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Both current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password does not match' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashed },
    });

    await logAudit({
      req,
      userId: req.user.id,
      userName: req.user.name,
      role: req.user.role,
      action: 'PASSWORD_CHANGED',
      module: 'AUTH',
      details: 'User securely updated account password',
    });

    return res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to change password' });
  }
};

/**
 * Forgot Password - Generates Reset Token
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, password reset instructions have been dispatched.',
      });
    }

    // Generate random reset token and 1-hour expiry
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });

    await logAudit({
      req,
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'FORGOT_PASSWORD_REQUESTED',
      module: 'AUTH',
      details: 'Password reset token generated',
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset link and security verification code have been generated.',
      resetToken, // Returned for UI testing / password reset completion
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Forgot password request failed' });
  }
};

/**
 * Reset Password - Verifies Token & Sets New Password
 */
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ success: false, message: 'Reset token and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset token' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    await logAudit({
      req,
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'PASSWORD_RESET_COMPLETED',
      module: 'AUTH',
      details: 'User successfully completed password reset via token',
    });

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You may now log in with your new password.',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

/**
 * Patient Profile Management
 */
export const getPatientProfile = async (req, res) => {
  try {
    const profile = await prisma.patientProfile.findUnique({
      where: { userId: req.user.id },
      include: { user: { select: { name: true, email: true, phone: true } } },
    });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Patient profile not found' });
    }

    return res.status(200).json({ success: true, profile });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch patient profile' });
  }
};

export const updatePatientProfile = async (req, res) => {
  try {
    const {
      dateOfBirth,
      gender,
      bloodGroup,
      allergies,
      chronicConditions,
      emergencyContactName,
      emergencyContactPhone,
      address,
    } = req.body;

    const profile = await prisma.patientProfile.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender,
        bloodGroup,
        allergies,
        chronicConditions,
        emergencyContactName,
        emergencyContactPhone,
        address,
      },
      update: {
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender,
        bloodGroup,
        allergies,
        chronicConditions,
        emergencyContactName,
        emergencyContactPhone,
        address,
      },
    });

    return res.status(200).json({ success: true, message: 'Patient profile saved successfully', profile });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update patient profile' });
  }
};

/**
 * Notification Preferences Management
 */
export const getNotificationPreferences = async (req, res) => {
  try {
    let prefs = await prisma.notificationPreference.findUnique({
      where: { userId: req.user.id },
    });

    if (!prefs) {
      prefs = await prisma.notificationPreference.create({
        data: { userId: req.user.id },
      });
    }

    return res.status(200).json({ success: true, preferences: prefs });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to get notification preferences' });
  }
};

export const updateNotificationPreferences = async (req, res) => {
  try {
    const { emailAlerts, pushAlerts, expiryThresholdAlerts, lowStockAlerts, reminderAlerts } = req.body;

    const prefs = await prisma.notificationPreference.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        emailAlerts: emailAlerts ?? true,
        pushAlerts: pushAlerts ?? true,
        expiryThresholdAlerts: expiryThresholdAlerts ?? true,
        lowStockAlerts: lowStockAlerts ?? true,
        reminderAlerts: reminderAlerts ?? true,
      },
      update: {
        emailAlerts,
        pushAlerts,
        expiryThresholdAlerts,
        lowStockAlerts,
        reminderAlerts,
      },
    });

    return res.status(200).json({ success: true, message: 'Preferences updated successfully', preferences: prefs });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update notification preferences' });
  }
};

/**
 * User Consent Records
 */
export const getUserConsents = async (req, res) => {
  try {
    const consents = await prisma.userConsent.findMany({
      where: { userId: req.user.id },
      orderBy: { grantedAt: 'desc' },
    });
    return res.status(200).json({ success: true, consents });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to get user consents' });
  }
};

export const recordUserConsent = async (req, res) => {
  try {
    const { consentType, granted = true, notes } = req.body;

    const consent = await prisma.userConsent.create({
      data: {
        userId: req.user.id,
        consentType,
        granted,
        notes,
        ipAddress: req.ip || req.headers['x-forwarded-for'] || null,
      },
    });

    return res.status(201).json({ success: true, message: 'Consent recorded successfully', consent });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to record user consent' });
  }
};
