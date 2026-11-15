import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Heart, Award, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center text-white">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-white text-base tracking-tight">MEDTRACK AI</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Enterprise clinical medicine inventory, multi-tier expiry tracking, and AI-driven drug interaction safety system.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-teal-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Compliant with HIPAA & Healthcare Safety Standards</span>
            </div>
          </div>

          {/* Col 2 */}
          <div>
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px] mb-3">Healthcare Modules</h5>
            <ul className="space-y-2">
              <li><Link to="/features" className="hover:text-teal-400 transition-colors">Smart Expiry Tracker</Link></li>
              <li><Link to="/features" className="hover:text-teal-400 transition-colors">Drug Interaction Matrix</Link></li>
              <li><Link to="/features" className="hover:text-teal-400 transition-colors">OCR Prescription Scanner</Link></li>
              <li><Link to="/features" className="hover:text-teal-400 transition-colors">Biomedical Disposal Logging</Link></li>
            </ul>
          </div>

          {/* Col 3 */}
          <div>
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px] mb-3">Roles & Access</h5>
            <ul className="space-y-2">
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Admin Governance</Link></li>
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Pharmacist Dispensary</Link></li>
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Doctor Clinical Portal</Link></li>
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Patient Health Cabinet</Link></li>
            </ul>
          </div>

          {/* Col 4 */}
          <div>
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px] mb-3">AI Architecture</h5>
            <p className="text-slate-400 text-xs leading-relaxed mb-3">
              Powered by Google Gemini 1.5 Clinical LLM and in-browser Tesseract OCR engines for real-time pharmacology decision support.
            </p>
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
              <Award className="w-3.5 h-3.5 text-teal-400" />
              <span>Evidence-based clinical guidelines</span>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <p>© {new Date().getFullYear()} MEDTRACK AI. All rights reserved. Professional Healthcare Safety System.</p>
          <div className="flex items-center gap-4">
            <Link to="/about" className="hover:text-white">Privacy Policy</Link>
            <Link to="/about" className="hover:text-white">Terms of Clinical Use</Link>
            <Link to="/about" className="hover:text-white">Safety Disclaimer</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
