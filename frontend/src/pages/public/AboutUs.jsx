import React from 'react';
import { Shield, Target, Award, Users, CheckCircle, HeartPulse, Building2 } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';

export default function AboutUs() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <PublicNavbar />

      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="text-xs font-bold text-teal-600 uppercase tracking-wider bg-teal-50 px-3 py-1 rounded-full">
            Our Mission & Clinical Architecture
          </span>
          <h1 className="text-4xl font-extrabold text-navy-950 tracking-tight">
            Eliminating Pharmaceutical Waste & Preventing Adverse Drug Events
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Every year, billions of dollars of essential medications expire on hospital and pharmacy shelves while patients face catastrophic medication interaction risks. MEDTRACK AI was engineered to bridge this gap with automated intelligence.
          </p>
        </div>
      </section>

      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* 3 Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Proactive Expiry Prevention</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Moving from reactive inventory checks to continuous 30, 60, and 90-day predictive safety windows with automated supplier returns and discounted community dispensing.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Zero-Harm Medication Safety</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Integrated real-time clinical drug-drug interaction checker validating every prescription against medical databases and pharmacology AI models.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Compliant Disposal Chain</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ensuring 100% adherence to biomedical waste destruction laws through digital certificates, witness signatures, and method-of-destruction tracking.
            </p>
          </div>
        </div>

        {/* Regulatory Standards */}
        <div className="bg-navy-950 text-white p-8 rounded-2xl space-y-6">
          <div className="flex items-center gap-3">
            <Building2 className="w-6 h-6 text-teal-400" />
            <h3 className="text-lg font-bold">Healthcare Compliance & Safety Standards</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span><strong>HIPAA Data Privacy:</strong> End-to-end encrypted medical prescription processing with strict role-based access control.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span><strong>FDA DSCSA Compliant:</strong> Item-level batch tracking, barcode integration, and transaction audit trails.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span><strong>Biomedical Waste Protocols:</strong> Traceable incineration and chemical neutralization logging.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span><strong>Clinical Pharmacology AI:</strong> Powered by Gemini 1.5 with evidence-based formulary validation.</span>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
