import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendLabel,
  color = 'teal',
  onClick,
}) {
  const colorMap = {
    teal: {
      bg: 'bg-teal-50',
      iconBg: 'bg-teal-500/10 text-teal-600',
      border: 'hover:border-teal-300',
    },
    navy: {
      bg: 'bg-slate-50',
      iconBg: 'bg-navy-800/10 text-navy-800',
      border: 'hover:border-navy-300',
    },
    blue: {
      bg: 'bg-blue-50',
      iconBg: 'bg-blue-500/10 text-blue-600',
      border: 'hover:border-blue-300',
    },
    amber: {
      bg: 'bg-amber-50',
      iconBg: 'bg-amber-500/10 text-amber-600',
      border: 'hover:border-amber-300',
    },
    rose: {
      bg: 'bg-rose-50',
      iconBg: 'bg-rose-500/10 text-rose-600',
      border: 'hover:border-rose-300',
    },
  };

  const currentTheme = colorMap[color] || colorMap.teal;

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:shadow-md ' + currentTheme.border : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        {Icon && (
          <div className={`p-2.5 rounded-lg ${currentTheme.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-slate-900">{value}</span>
      </div>

      {(subtitle || trendLabel) && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          {trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />}
          {trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />}
          {trend === 'neutral' && <Minus className="w-3.5 h-3.5 text-slate-400" />}
          {trendLabel && (
            <span
              className={`font-medium ${
                trend === 'up'
                  ? 'text-emerald-600'
                  : trend === 'down'
                  ? 'text-rose-600'
                  : 'text-slate-500'
              }`}
            >
              {trendLabel}
            </span>
          )}
          {subtitle && <span className="text-slate-400">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
