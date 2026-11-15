import React from 'react';

export default function MetricCard({
  title,
  icon: Icon,
  iconBgClass = 'bg-slate-100 text-slate-600',
  value,
  unit,
  footer,
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm relative overflow-hidden">
      <div className="flex justify-between items-start mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        <div className={`p-2 rounded-lg ${iconBgClass}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-baseline space-x-1">
        <span className="text-2xl sm:text-3xl font-extrabold text-slate-800">{value}</span>
        {unit && <span className="text-base font-semibold text-slate-500">{unit}</span>}
      </div>

      {footer && <div className="mt-3 text-xs">{footer}</div>}
    </div>
  );
}