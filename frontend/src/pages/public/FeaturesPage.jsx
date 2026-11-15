import React from 'react';
import {
  Package,
  Layers,
  Clock,
  AlertTriangle,
  Truck,
  ShoppingCart,
  Trash2,
  FileCheck2,
  Sparkles,
  ShieldAlert,
  BellRing,
  Bell,
  BarChart3,
  Lock,
  History,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';

export default function FeaturesPage() {
  const features = [
    {
      title: '1. Medicine Inventory Management',
      icon: Package,
      desc: 'Central formulary tracking active medicines, dosage forms, strengths, therapeutic categories, and storage temperatures.',
      badge: 'Core Dispensary',
    },
    {
      title: '2. Batch & Barcode Management',
      icon: Layers,
      desc: 'Granular batch-level tracking with manufacture date, expiry date, initial and current unit quantities, unit cost, and barcode identification.',
      badge: 'Traceability',
    },
    {
      title: '3. Smart 4-Tier Expiry Tracking',
      icon: Clock,
      desc: 'Predictive categorization: Expired (quarantined), Expiring in 30 Days (critical action), Expiring in 60-90 Days, and Safe shelf life.',
      badge: 'Waste Reduction',
    },
    {
      title: '4. Visual Expiry Calendar',
      icon: Clock,
      desc: 'Interactive month-by-month calendar mapping batch expiration milestones, daily unit totals, and direct action triggers.',
      badge: 'Planning',
    },
    {
      title: '5. Low Stock Management',
      icon: AlertTriangle,
      desc: 'Dynamic safety threshold monitoring that identifies inventory deficits and offers one-click purchase order generation.',
      badge: 'Supply Chain',
    },
    {
      title: '6. Supplier Management',
      icon: Truck,
      desc: 'Vendor directory storing contact details, payment terms, quality ratings, and medicine distribution logs.',
      badge: 'Procurement',
    },
    {
      title: '7. Purchase Order Management',
      icon: ShoppingCart,
      desc: 'Complete procurement pipeline from creation to approval, and automatic batch generation upon receipt into active inventory.',
      badge: 'Automation',
    },
    {
      title: '8. Certified Biomedical Disposal',
      icon: Trash2,
      desc: 'Regulatory compliant disposal logging with destruction method, witness verification, and printable Destruction Certificates.',
      badge: 'Compliance',
    },
    {
      title: '9. OCR Prescription Scanner',
      icon: FileCheck2,
      desc: 'In-browser Tesseract.js optical character recognition extracting medication names, dosages, and frequencies from images.',
      badge: 'AI & OCR',
    },
    {
      title: '10. AI Medicine Safety Assistant',
      icon: Sparkles,
      desc: 'Google Gemini 1.5-powered clinical assistant answering pharmacology, contraindication, side-effect, and storage questions.',
      badge: 'Gemini AI',
    },
    {
      title: '11. Drug Interaction Matrix',
      icon: ShieldAlert,
      desc: 'Pairwise analysis across multiple medicines, detecting severe, moderate, or minor interactions with clinical mitigation guidance.',
      badge: 'Patient Safety',
    },
    {
      title: '12. Medicine Reminder System',
      icon: BellRing,
      desc: 'Patient dose scheduling with morning, afternoon, evening, and night slots, with one-click Taken/Missed/Snooze logging.',
      badge: 'Adherence',
    },
    {
      title: '13. Real-Time Notification Center',
      icon: Bell,
      desc: 'Live alerts for expiring batches, stock shortages, physician prescription reviews, and daily patient medication schedules.',
      badge: 'Alerts',
    },
    {
      title: '14. Analytics & One-Click PDF/CSV Reports',
      icon: BarChart3,
      desc: 'Interactive Recharts visualizations and one-click PDF / CSV report export using jsPDF autotables and PapaParse.',
      badge: 'Reporting',
    },
    {
      title: '15. Role-Based Access Control & Audit Trails',
      icon: Lock,
      desc: 'Strict segregation between Admin, Pharmacist, Doctor, and Patient roles, accompanied by immutable system audit logs.',
      badge: 'Governance',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <PublicNavbar />

      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="text-xs font-bold text-teal-600 uppercase tracking-wider bg-teal-50 px-3 py-1 rounded-full">
            Complete Feature Portfolio
          </span>
          <h1 className="text-4xl font-extrabold text-navy-950 tracking-tight">
            15 Engineered Capabilities for Modern Healthcare
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Every feature is fully integrated with live backend APIs and database operations.
          </p>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-teal-300 transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {f.badge}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base">{f.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <Footer />
    </div>
  );
}
