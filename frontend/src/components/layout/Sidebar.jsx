import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Pill,
  Tags,
  BarChart3,
  FileText,
  History,
  Settings,
  Package,
  PlusCircle,
  Layers,
  Clock,
  Calendar,
  AlertTriangle,
  Truck,
  ShoppingCart,
  Trash2,
  FileCheck,
  Stethoscope,
  ClipboardList,
  UserCheck,
  BookOpen,
  CheckCircle2,
  HeartPulse,
  UploadCloud,
  BellRing,
  Sparkles,
  ShieldAlert,
  Bell,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { role, user } = useAuth();

  // Navigation Items by Role
  const adminNav = [
    { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', path: '/admin/users', icon: Users },
    { label: 'Pharmacy Management', path: '/admin/pharmacies', icon: Building2 },
    { label: 'Medicine Management', path: '/admin/medicines', icon: Pill },
    { label: 'Category Management', path: '/admin/categories', icon: Tags },
    { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { label: 'Reports', path: '/admin/reports', icon: FileText },
    { label: 'Audit Logs', path: '/admin/audit-logs', icon: History },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const pharmacistNav = [
    { label: 'Pharmacist Dashboard', path: '/pharmacist/dashboard', icon: LayoutDashboard },
    { label: 'Medicine Inventory', path: '/pharmacist/inventory', icon: Package },
    { label: 'Add Medicine', path: '/pharmacist/add-medicine', icon: PlusCircle },
    { label: 'Batch Management', path: '/pharmacist/batches', icon: Layers },
    { label: 'Expiry Tracker', path: '/pharmacist/expiry-tracker', icon: Clock },
    { label: 'Expiry Calendar', path: '/pharmacist/expiry-calendar', icon: Calendar },
    { label: 'Low Stock', path: '/pharmacist/low-stock', icon: AlertTriangle },
    { label: 'Supplier Management', path: '/pharmacist/suppliers', icon: Truck },
    { label: 'Purchase Management', path: '/pharmacist/purchases', icon: ShoppingCart },
    { label: 'Disposal Records', path: '/pharmacist/disposals', icon: Trash2 },
    { label: 'Inventory Reports', path: '/pharmacist/reports', icon: FileText },
  ];

  const doctorNav = [
    { label: 'Doctor Dashboard', path: '/doctor/dashboard', icon: LayoutDashboard },
    { label: 'Prescription Management', path: '/doctor/prescriptions', icon: ClipboardList },
    { label: 'Prescription Review', path: '/doctor/prescription-review', icon: FileCheck },
    { label: 'Patient Records', path: '/doctor/patients', icon: UserCheck },
    { label: 'Medicine Safety Ref', path: '/doctor/safety-references', icon: BookOpen },
    { label: 'Verification History', path: '/doctor/verification-history', icon: CheckCircle2 },
  ];

  const patientNav = [
    { label: 'Patient Dashboard', path: '/patient/dashboard', icon: LayoutDashboard },
    { label: 'My Medicines', path: '/patient/my-medicines', icon: HeartPulse },
    { label: 'Prescription Upload', path: '/patient/upload', icon: UploadCloud },
    { label: 'Prescription History', path: '/patient/prescriptions', icon: FileText },
    { label: 'Medicine Reminders', path: '/patient/reminders', icon: BellRing },
    { label: 'Medicine History', path: '/patient/history', icon: History },
    { label: 'Notifications', path: '/patient/notifications', icon: Bell },
  ];

  const sharedNav = [
    { label: 'AI Clinical Assistant', path: '/ai-assistant', icon: Sparkles, accent: true },
    { label: 'Drug Interactions', path: '/drug-interactions', icon: ShieldAlert },
    { label: 'Notification Center', path: '/notifications', icon: Bell },
  ];

  let currentNav = [];
  if (role === 'ADMIN') currentNav = adminNav;
  else if (role === 'PHARMACIST') currentNav = pharmacistNav;
  else if (role === 'DOCTOR') currentNav = doctorNav;
  else if (role === 'PATIENT') currentNav = patientNav;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Aside */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-[calc(100vh-4rem)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 lg:hidden">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-sm">MEDTRACK AI</span>
            <span className="text-[10px] bg-teal-500 text-white font-bold px-1.5 py-0.5 rounded">
              {role}
            </span>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Info Bar */}
        <div className="px-5 py-4 border-b border-slate-800/80 bg-slate-950/40">
          <div className="text-[10px] font-bold text-teal-400 uppercase tracking-wider mb-1">
            {role} WORKSPACE
          </div>
          <div className="text-xs font-semibold text-white truncate">{user?.name || 'Healthcare User'}</div>
          {user?.pharmacy && (
            <div className="text-[11px] text-slate-400 truncate mt-0.5">{user.pharmacy.name}</div>
          )}
        </div>

        {/* Nav list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* Main Role Section */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Main Navigation
            </div>
            <div className="space-y-1">
              {currentNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => onClose && onClose()}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-teal-600 text-white font-semibold shadow-sm shadow-teal-700/50'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>

          {/* Shared Tools Section */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Safety & AI Tools
            </div>
            <div className="space-y-1">
              {sharedNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => onClose && onClose()}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-teal-600 text-white font-semibold shadow-sm'
                          : item.accent
                          ? 'text-teal-300 hover:bg-teal-950/40 hover:text-teal-200'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.accent ? 'text-teal-400' : ''
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.accent && (
                      <span className="ml-auto text-[9px] font-bold bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded border border-teal-500/30">
                        AI
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 text-center text-[10px] text-slate-500">
          <p className="font-semibold text-slate-400">MEDTRACK AI v1.0</p>
          <p className="mt-0.5">Clinical Expiry & Safety Matrix</p>
        </div>
      </aside>
    </>
  );
}
