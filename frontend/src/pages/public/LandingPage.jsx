import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Sparkles,
  Clock,
  AlertTriangle,
  FileCheck2,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  Activity,
  Layers,
  Users,
  Stethoscope,
  HeartPulse,
  Lock,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';

export default function LandingPage() {
  const { quickLogin } = useAuth();
  const navigate = useNavigate();

  const handleQuickLogin = async (targetRole, targetPath) => {
    try {
      await quickLogin(targetRole);
      navigate(targetPath);
    } catch (err) {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50 to-teal-50/20 pt-16 pb-20 border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider animate-fade-in">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>Next-Generation Healthcare Safety Matrix</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-navy-950 tracking-tight leading-tight">
              Eliminate Medicine Expiry & Protect Patients with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-sky-600">
                MEDTRACK AI
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              An intelligent, end-to-end pharmacy inventory and clinical safety platform. Features 4-tier smart expiry monitoring, real-time drug interaction checking, Tesseract OCR prescription parsing, and certified medical disposal.
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/register"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-navy-900 text-white font-bold text-sm hover:bg-navy-800 transition-all shadow-md shadow-navy-900/20 flex items-center justify-center gap-2"
              >
                <span>Deploy Free Trial</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/features"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white text-slate-800 font-bold text-sm hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-center gap-2"
              >
                <span>Explore Core Modules</span>
              </Link>
            </div>

            {/* Trust signals */}
            <div className="pt-4 flex items-center justify-center gap-6 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-teal-600" />
                Zero Pharmaceutical Waste
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-teal-600" />
                Clinical AI Decision Support
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-teal-600" />
                HIPAA Safety Architecture
              </span>
            </div>
          </div>

          {/* Quick 1-Click Role Demo Test Drive Banner */}
          <div className="mt-14 max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200/90 shadow-xl p-6 sm:p-8">
            <div className="text-center mb-6">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-1 rounded-md">
                Interactive Test Drive
              </span>
              <h3 className="text-xl font-bold text-navy-900 mt-2">
                Experience MEDTRACK AI from Every Healthcare Perspective
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Click any role below to instantly log into a seeded demo account with live data:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Admin Button */}
              <button
                onClick={() => handleQuickLogin('ADMIN', '/admin/dashboard')}
                className="group p-4 rounded-xl border border-purple-100 bg-purple-50/50 hover:bg-purple-600 hover:text-white transition-all text-left shadow-sm hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-purple-100 group-hover:bg-purple-500 flex items-center justify-center text-purple-700 group-hover:text-white transition-colors">
                    <Users className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="font-bold text-sm text-purple-950 group-hover:text-white">Admin Portal</div>
                <div className="text-[11px] text-purple-700/80 group-hover:text-purple-100 mt-0.5">
                  KPIs, user security, analytics & system audits
                </div>
              </button>

              {/* Pharmacist Button */}
              <button
                onClick={() => handleQuickLogin('PHARMACIST', '/pharmacist/dashboard')}
                className="group p-4 rounded-xl border border-teal-100 bg-teal-50/50 hover:bg-teal-600 hover:text-white transition-all text-left shadow-sm hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-teal-100 group-hover:bg-teal-500 flex items-center justify-center text-teal-700 group-hover:text-white transition-colors">
                    <Layers className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="font-bold text-sm text-teal-950 group-hover:text-white">Pharmacist Hub</div>
                <div className="text-[11px] text-teal-700/80 group-hover:text-teal-100 mt-0.5">
                  Batches, expiry tiers, low stock & safe disposal
                </div>
              </button>

              {/* Doctor Button */}
              <button
                onClick={() => handleQuickLogin('DOCTOR', '/doctor/dashboard')}
                className="group p-4 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-600 hover:text-white transition-all text-left shadow-sm hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-100 group-hover:bg-blue-500 flex items-center justify-center text-blue-700 group-hover:text-white transition-colors">
                    <Stethoscope className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="font-bold text-sm text-blue-950 group-hover:text-white">Doctor Clinic</div>
                <div className="text-[11px] text-blue-700/80 group-hover:text-blue-100 mt-0.5">
                  Rx authoring, clinical verification & safety ref
                </div>
              </button>

              {/* Patient Button */}
              <button
                onClick={() => handleQuickLogin('PATIENT', '/patient/dashboard')}
                className="group p-4 rounded-xl border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-600 hover:text-white transition-all text-left shadow-sm hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 group-hover:bg-emerald-500 flex items-center justify-center text-emerald-700 group-hover:text-white transition-colors">
                    <HeartPulse className="w-4 h-4" />
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="font-bold text-sm text-emerald-950 group-hover:text-white">Patient Cabinet</div>
                <div className="text-[11px] text-emerald-700/80 group-hover:text-emerald-100 mt-0.5">
                  Medicine schedule, OCR upload & adherence
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider bg-teal-50 px-3 py-1 rounded-full">
              Enterprise Healthcare Matrix
            </span>
            <h2 className="text-3xl font-extrabold text-navy-950 mt-3">
              Purpose-Built for Precision Medicine Inventory & Safety
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Replacing outdated spreadsheets and fragmented dispensary workflows with real-time proactive intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-teal-300 hover:shadow-lg transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">4-Tier Smart Expiry Tracking</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automatically sorts batches into Critical Expired, Expiring in 30 Days, 60-90 Days Watchlist, and Long-Term Safe. Real-time valuation loss calculations and FIFO stock rotation alerts.
              </p>
              <div className="pt-2 flex items-center text-xs font-semibold text-teal-600 gap-1">
                <span>View Expiry Engine</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Card 2 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-teal-300 hover:shadow-lg transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">AI Drug Interaction Matrix</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Prevents hazardous drug combinations with paired pharmacological checks and Google Gemini AI clinical reasoning. Highlights severe contraindications like Warfarin + Aspirin or ACE inhibitors + Spironolactone.
              </p>
              <div className="pt-2 flex items-center text-xs font-semibold text-teal-600 gap-1">
                <span>Test Interaction Matrix</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Card 3 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-teal-300 hover:shadow-lg transition-all space-y-4">
              <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">OCR Prescription Scanner</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Harnesses in-browser Tesseract.js OCR to ingest handwritten or printed prescriptions. Extracts medications, strengths, dosages, and automatically routes for physician sign-off.
              </p>
              <div className="pt-2 flex items-center text-xs font-semibold text-teal-600 gap-1">
                <span>Explore Scanner</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clinical Metrics Banner */}
      <section className="py-12 bg-navy-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold text-teal-400">99.4%</div>
              <p className="text-xs text-slate-300 mt-1">Expiry Loss Reduction</p>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold text-sky-400">&lt; 2 Sec</div>
              <p className="text-xs text-slate-300 mt-1">Drug Interaction Check</p>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold text-emerald-400">100%</div>
              <p className="text-xs text-slate-300 mt-1">Disposal Chain-of-Custody</p>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold text-purple-400">4 Roles</div>
              <p className="text-xs text-slate-300 mt-1">Dedicated Workspaces</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
