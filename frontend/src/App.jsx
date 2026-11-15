import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutUs from './pages/public/AboutUs';
import FeaturesPage from './pages/public/FeaturesPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';

// Admin Module
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import PharmacyManagement from './pages/admin/PharmacyManagement';
import MedicineManagement from './pages/admin/MedicineManagement';
import CategoryManagement from './pages/admin/CategoryManagement';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminReports from './pages/admin/AdminReports';
import AuditLogs from './pages/admin/AuditLogs';
import AdminSettings from './pages/admin/AdminSettings';

// Pharmacist Module
import PharmacistDashboard from './pages/pharmacist/PharmacistDashboard';
import MedicineInventory from './pages/pharmacist/MedicineInventory';
import AddMedicine from './pages/pharmacist/AddMedicine';
import MedicineDetails from './pages/pharmacist/MedicineDetails';
import BatchManagement from './pages/pharmacist/BatchManagement';
import ExpiryTracker from './pages/pharmacist/ExpiryTracker';
import ExpiryCalendar from './pages/pharmacist/ExpiryCalendar';
import LowStock from './pages/pharmacist/LowStock';
import SupplierManagement from './pages/pharmacist/SupplierManagement';
import PurchaseManagement from './pages/pharmacist/PurchaseManagement';
import DisposalRecords from './pages/pharmacist/DisposalRecords';
import InventoryReports from './pages/pharmacist/InventoryReports';

// Doctor Module
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import PrescriptionManagement from './pages/doctor/PrescriptionManagement';
import PrescriptionReview from './pages/doctor/PrescriptionReview';
import PatientRecords from './pages/doctor/PatientRecords';
import MedicineSafetyReferences from './pages/doctor/MedicineSafetyReferences';
import VerificationHistory from './pages/doctor/VerificationHistory';

// Patient Module
import PatientDashboard from './pages/patient/PatientDashboard';
import MyMedicines from './pages/patient/MyMedicines';
import PrescriptionUpload from './pages/patient/PrescriptionUpload';
import PrescriptionHistory from './pages/patient/PrescriptionHistory';
import MedicineReminders from './pages/patient/MedicineReminders';
import MedicineHistory from './pages/patient/MedicineHistory';
import PatientNotifications from './pages/patient/PatientNotifications';

// Shared Modules
import AIMedicineAssistant from './pages/shared/AIMedicineAssistant';
import DrugInteractionChecker from './pages/shared/DrugInteractionChecker';
import NotificationCenter from './pages/shared/NotificationCenter';
import UserProfile from './pages/shared/UserProfile';
import AccountSettings from './pages/shared/AccountSettings';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    // If not allowed, redirect to user's appropriate home
    const homeRoutes = {
      ADMIN: '/admin/dashboard',
      PHARMACIST: '/pharmacist/dashboard',
      DOCTOR: '/doctor/dashboard',
      PATIENT: '/patient/dashboard',
    };
    return <Navigate to={homeRoutes[role] || '/'} replace />;
  }

  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Authenticated Dashboard Shell */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><UserManagement /></ProtectedRoute>} />
            <Route path="/admin/pharmacies" element={<ProtectedRoute allowedRoles={['ADMIN']}><PharmacyManagement /></ProtectedRoute>} />
            <Route path="/admin/medicines" element={<ProtectedRoute allowedRoles={['ADMIN']}><MedicineManagement /></ProtectedRoute>} />
            <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['ADMIN']}><CategoryManagement /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAnalytics /></ProtectedRoute>} />
            <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminReports /></ProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={['ADMIN']}><AuditLogs /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSettings /></ProtectedRoute>} />

            {/* Pharmacist Routes */}
            <Route path="/pharmacist/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><PharmacistDashboard /></ProtectedRoute>} />
            <Route path="/pharmacist/inventory" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><MedicineInventory /></ProtectedRoute>} />
            <Route path="/pharmacist/add-medicine" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><AddMedicine /></ProtectedRoute>} />
            <Route path="/pharmacist/medicine/:id" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><MedicineDetails /></ProtectedRoute>} />
            <Route path="/pharmacist/batches" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><BatchManagement /></ProtectedRoute>} />
            <Route path="/pharmacist/expiry-tracker" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><ExpiryTracker /></ProtectedRoute>} />
            <Route path="/pharmacist/expiry-calendar" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><ExpiryCalendar /></ProtectedRoute>} />
            <Route path="/pharmacist/low-stock" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><LowStock /></ProtectedRoute>} />
            <Route path="/pharmacist/suppliers" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><SupplierManagement /></ProtectedRoute>} />
            <Route path="/pharmacist/purchases" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><PurchaseManagement /></ProtectedRoute>} />
            <Route path="/pharmacist/disposals" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><DisposalRecords /></ProtectedRoute>} />
            <Route path="/pharmacist/reports" element={<ProtectedRoute allowedRoles={['ADMIN', 'PHARMACIST']}><InventoryReports /></ProtectedRoute>} />

            {/* Doctor Routes */}
            <Route path="/doctor/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR']}><DoctorDashboard /></ProtectedRoute>} />
            <Route path="/doctor/prescriptions" element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR', 'PHARMACIST']}><PrescriptionManagement /></ProtectedRoute>} />
            <Route path="/doctor/prescription-review" element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR']}><PrescriptionReview /></ProtectedRoute>} />
            <Route path="/doctor/patients" element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR']}><PatientRecords /></ProtectedRoute>} />
            <Route path="/doctor/safety-references" element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR', 'PHARMACIST', 'PATIENT']}><MedicineSafetyReferences /></ProtectedRoute>} />
            <Route path="/doctor/verification-history" element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR']}><VerificationHistory /></ProtectedRoute>} />

            {/* Patient Routes */}
            <Route path="/patient/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><PatientDashboard /></ProtectedRoute>} />
            <Route path="/patient/my-medicines" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><MyMedicines /></ProtectedRoute>} />
            <Route path="/patient/upload" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><PrescriptionUpload /></ProtectedRoute>} />
            <Route path="/patient/prescriptions" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><PrescriptionHistory /></ProtectedRoute>} />
            <Route path="/patient/reminders" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><MedicineReminders /></ProtectedRoute>} />
            <Route path="/patient/history" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><MedicineHistory /></ProtectedRoute>} />
            <Route path="/patient/notifications" element={<ProtectedRoute allowedRoles={['ADMIN', 'PATIENT']}><PatientNotifications /></ProtectedRoute>} />

            {/* Shared Routes */}
            <Route path="/ai-assistant" element={<AIMedicineAssistant />} />
            <Route path="/drug-interactions" element={<DrugInteractionChecker />} />
            <Route path="/notifications" element={<NotificationCenter />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="/settings" element={<AccountSettings />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  </AuthProvider>
);
}
