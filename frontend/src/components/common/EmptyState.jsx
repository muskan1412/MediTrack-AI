import React from 'react';
import { Link } from 'react-router-dom';
import { PackageOpen } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageOpen,
  title = 'No records found',
  description = 'There are currently no items matching your criteria in the system.',
  actionLabel,
  onAction,
  actionLink,
  actionIcon: ActionIcon,
  className = '',
}) {
  return (
    <div
      className={`rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 p-8 sm:p-12 text-center transition-all ${className}`}
    >
      <div className="mx-auto w-14 h-14 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 mb-4 shadow-sm shadow-teal-500/10">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">{title}</h3>
      <p className="mt-1.5 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
        {description}
      </p>

      {(actionLabel && (onAction || actionLink)) && (
        <div className="mt-5">
          {actionLink ? (
            <Link
              to={actionLink}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm shadow-teal-600/30 transition-all hover:scale-[1.02]"
            >
              {ActionIcon && <ActionIcon className="w-4 h-4" />}
              <span>{actionLabel}</span>
            </Link>
          ) : (
            <button
              onClick={onAction}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm shadow-teal-600/30 transition-all hover:scale-[1.02]"
            >
              {ActionIcon && <ActionIcon className="w-4 h-4" />}
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
