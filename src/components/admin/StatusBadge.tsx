'use client';

import React from 'react';

export interface StatusStyleConfig {
  label?: string;
  badgeClass: string;
  dotClass: string;
}

/**
 * Global Unified Status Color & Size Configuration
 * Update colors or labels here once to reflect across all admin tables and dropdowns.
 */
export const STATUS_STYLE_MAP: Record<string, StatusStyleConfig> = {
  // Positive / Completed states
  delivered: {
    label: 'Delivered',
    badgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },
  paid: {
    label: 'Paid',
    badgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },
  active: {
    label: 'Active',
    badgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },
  available: {
    label: 'Available',
    badgeClass: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },

  // In-Progress / Transit states
  in_transit: {
    label: 'In Transit',
    badgeClass: 'bg-sky-50/90 text-sky-700 border-sky-200/80',
    dotClass: 'bg-sky-500',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    badgeClass: 'bg-violet-50/90 text-violet-700 border-violet-200/80',
    dotClass: 'bg-violet-500',
  },
  on_trip: {
    label: 'On Trip',
    badgeClass: 'bg-sky-50/90 text-sky-700 border-sky-200/80',
    dotClass: 'bg-sky-500',
  },
  dispatched: {
    label: 'Dispatched',
    badgeClass: 'bg-sky-50/90 text-sky-700 border-sky-200/80',
    dotClass: 'bg-sky-500',
  },
  partial: {
    label: 'Partial',
    badgeClass: 'bg-sky-50/90 text-sky-700 border-sky-200/80',
    dotClass: 'bg-sky-500',
  },

  // Pending / Warning states
  pending: {
    label: 'Pending',
    badgeClass: 'bg-amber-50/90 text-amber-700 border-amber-200/80',
    dotClass: 'bg-amber-500',
  },
  unpaid: {
    label: 'Unpaid',
    badgeClass: 'bg-amber-50/90 text-amber-700 border-amber-200/80',
    dotClass: 'bg-amber-500',
  },
  maintenance: {
    label: 'Maintenance',
    badgeClass: 'bg-amber-50/90 text-amber-700 border-amber-200/80',
    dotClass: 'bg-amber-500',
  },

  // Negative / Cancelled states
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-50/90 text-rose-700 border-rose-200/80',
    dotClass: 'bg-rose-500',
  },
  inactive: {
    label: 'Inactive',
    badgeClass: 'bg-rose-50/90 text-rose-700 border-rose-200/80',
    dotClass: 'bg-rose-500',
  },
};

export function getStatusConfig(status?: string): StatusStyleConfig {
  const normalized = (status || 'pending').toLowerCase().trim();
  if (STATUS_STYLE_MAP[normalized]) {
    return STATUS_STYLE_MAP[normalized];
  }
  return {
    label: normalized.replace(/_/g, ' '),
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  };
}

export function StatusBadge({
  status,
  label,
  className = '',
}: {
  status?: string;
  label?: string;
  className?: string;
}) {
  const cfg = getStatusConfig(status);
  const displayLabel = label || cfg.label || (status || 'Pending').replace(/_/g, ' ');

  return (
    <span
      className={`h-6 px-2.5 rounded-md text-[11px] font-medium tracking-tight border inline-flex items-center justify-center gap-1.5 whitespace-nowrap leading-none ${cfg.badgeClass} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dotClass}`} />
      <span>{displayLabel}</span>
    </span>
  );
}
