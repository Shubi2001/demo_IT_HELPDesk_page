'use client';

import React from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Inbox,
  Loader2,
  Lock,
  PauseCircle,
  UserCheck,
} from 'lucide-react';
import mayaAvatar from '@/src/assets/images/avatar_employee_maya_1796293651518.jpg';
import marcusAvatar from '@/src/assets/images/avatar_engineer_marcus_1796293652335.jpg';
import elenaAvatar from '@/src/assets/images/avatar_admin_elena_1796293653333.jpg';
import davidAvatar from '@/src/assets/images/avatar_engineer_david_1796293654145.jpg';
import { getSlaStatus } from '@/lib/helpdesk-logic';
import type { AvatarKey, TicketPriority, TicketStatus } from '@/lib/types';

const AVATAR_MAP = {
  maya: mayaAvatar,
  marcus: marcusAvatar,
  elena: elenaAvatar,
  david: davidAvatar,
};

export function UserAvatar({
  name,
  avatarKey,
  size = 36,
}: {
  name: string;
  avatarKey: AvatarKey;
  size?: number;
}) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (avatarKey !== 'initials' && AVATAR_MAP[avatarKey]) {
    return (
      <div
        className="relative shrink-0 overflow-hidden rounded-full border border-[#E2E8F0] bg-[#FFF7ED]"
        style={{ width: size, height: size }}
      >
        <Image
          src={AVATAR_MAP[avatarKey]}
          alt={name}
          fill
          sizes={`${size}px`}
          className="object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full border border-[#FED7AA] bg-[#FFF7ED] font-semibold text-[#C2410C]"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.36)),
      }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}

const STATUS_STYLES: Record<
  TicketStatus,
  { bg: string; text: string; border: string; icon: React.ReactNode }
> = {
  Open: {
    bg: 'bg-[#FFF7ED]',
    text: 'text-[#C2410C]',
    border: 'border-[#FED7AA]',
    icon: <Inbox className="h-3 w-3 shrink-0" />,
  },
  Assigned: {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    icon: <UserCheck className="h-3 w-3 shrink-0" />,
  },
  'In Progress': {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    icon: <Loader2 className="h-3 w-3 shrink-0" />,
  },
  Pending: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: <PauseCircle className="h-3 w-3 shrink-0" />,
  },
  Resolved: {
    bg: 'bg-emerald-50',
    text: 'text-[#16A34A]',
    border: 'border-emerald-200',
    icon: <CheckCircle2 className="h-3 w-3 shrink-0" />,
  },
  Closed: {
    bg: 'bg-slate-100',
    text: 'text-[#64748B]',
    border: 'border-[#E2E8F0]',
    icon: <Lock className="h-3 w-3 shrink-0" />,
  },
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${style.bg} ${style.text} ${style.border}`}
    >
      {style.icon}
      <span>{status}</span>
    </span>
  );
}

const PRIORITY_STYLES: Record<
  TicketPriority,
  { bg: string; text: string; border: string; icon: React.ReactNode }
> = {
  Low: {
    bg: 'bg-slate-50',
    text: 'text-[#64748B]',
    border: 'border-[#E2E8F0]',
    icon: null,
  },
  Medium: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: null,
  },
  High: {
    bg: 'bg-[#FFF7ED]',
    text: 'text-[#EA580C]',
    border: 'border-[#FED7AA]',
    icon: <AlertTriangle className="h-3 w-3 shrink-0" />,
  },
  Critical: {
    bg: 'bg-red-50',
    text: 'text-[#DC2626]',
    border: 'border-red-200',
    icon: <Flame className="h-3 w-3 shrink-0" />,
  },
};

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${style.bg} ${style.text} ${style.border}`}
    >
      {style.icon}
      <span>{priority}</span>
    </span>
  );
}

export function SlaBadge({
  slaDeadline,
  status,
}: {
  slaDeadline: string;
  status: TicketStatus;
}) {
  const info = getSlaStatus(slaDeadline, status);
  const styles =
    info.state === 'breached'
      ? 'bg-red-50 text-[#DC2626] border-red-200'
      : info.state === 'at-risk'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : info.state === 'met'
          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
          : 'bg-slate-50 text-[#64748B] border-[#E2E8F0]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${styles}`}
    >
      {info.state === 'breached' ? (
        <AlertCircle className="h-3 w-3 shrink-0" />
      ) : (
        <Clock className="h-3 w-3 shrink-0" />
      )}
      <span>{info.label}</span>
    </span>
  );
}
