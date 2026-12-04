'use client';

import React from 'react';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  sublabel?: string;
  tone?: 'orange' | 'slate' | 'green' | 'amber' | 'red';
  onClick?: () => void;
}

const TONE_MAP = {
  orange: 'bg-[#FFF7ED] text-[#F97316] border-[#FED7AA]',
  slate: 'bg-slate-100 text-[#1E293B] border-[#E2E8F0]',
  green: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  amber: 'bg-amber-50 text-[#D97706] border-amber-200',
  red: 'bg-red-50 text-[#EF4444] border-red-200',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  sublabel,
  tone = 'orange',
  onClick,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#64748B]">{label}</p>
        <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E293B] tabular-nums sm:text-3xl">
          {value}
        </p>
        {sublabel && (
          <p className="mt-1.5 truncate text-xs text-[#64748B]">{sublabel}</p>
        )}
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${TONE_MAP[tone]}`}
      >
        <Icon className="h-4.5 w-4.5" />
      </div>
    </div>
  );

  if (onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        whileHover={{ y: -2 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="w-full rounded-xl border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition-shadow hover:border-[#FED7AA] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
      >
        {content}
      </motion.button>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
    >
      {content}
    </motion.div>
  );
}
