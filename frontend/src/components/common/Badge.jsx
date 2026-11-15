import React from 'react';

export default function Badge({ status, text, size = 'md' }) {
  const norm = (status || text || '').toUpperCase();

  const styles = {
    // Expiry / Stock statuses
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    SAFE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    IN_STOCK: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    RECEIVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    TAKEN: 'bg-emerald-50 text-emerald-700 border-emerald-200',

    // Warnings / Pending
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    LOW_STOCK: 'bg-amber-50 text-amber-700 border-amber-200',
    EXPIRING_SOON: 'bg-amber-50 text-amber-700 border-amber-200',
    '30_DAYS': 'bg-rose-50 text-rose-700 border-rose-200',
    '90_DAYS': 'bg-amber-50 text-amber-700 border-amber-200',
    MODERATE: 'bg-amber-50 text-amber-700 border-amber-200',
    SNOOZED: 'bg-amber-50 text-amber-700 border-amber-200',

    // Urgent / Danger
    EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
    OUT_OF_STOCK: 'bg-rose-50 text-rose-700 border-rose-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
    SEVERE: 'bg-rose-50 text-rose-700 border-rose-200',
    QUARANTINED: 'bg-rose-50 text-rose-700 border-rose-200',
    MISSED: 'bg-rose-50 text-rose-700 border-rose-200',

    // Neutral / Info
    MILD: 'bg-teal-50 text-teal-700 border-teal-200',
    DEPLETED: 'bg-slate-100 text-slate-600 border-slate-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
    SYSTEM: 'bg-blue-50 text-blue-700 border-blue-200',
  };

  const currentStyle = styles[norm] || 'bg-slate-100 text-slate-700 border-slate-200';
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border ${sizeClasses} ${currentStyle}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70" />
      {text || norm.replace(/_/g, ' ')}
    </span>
  );
}
