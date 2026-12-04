'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
  Ticket as TicketIcon,
} from 'lucide-react';
import {
  filterAndSortTickets,
  formatRelativeTime,
  paginateItems,
} from '@/lib/helpdesk-logic';
import type {
  Ticket,
  TicketFilterOptions,
  TicketPriority,
  TicketStatus,
} from '@/lib/types';
import { PriorityBadge, SlaBadge, StatusBadge } from './Badges';

interface TicketTableProps {
  tickets: Ticket[];
  onViewTicket: (ticketId: string) => void;
  mode?: 'employee' | 'engineer' | 'admin';
  compact?: boolean;
  initialStatusFilter?: TicketStatus | 'All';
  showFilters?: boolean;
  showPagination?: boolean;
  pageSize?: number;
  externalSearch?: string;
  renderRowAction?: (ticket: Ticket) => React.ReactNode;
  emptyTitle?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

const STATUS_OPTIONS: Array<TicketStatus | 'All'> = [
  'All',
  'Open',
  'Assigned',
  'In Progress',
  'Pending',
  'Resolved',
  'Closed',
];

const PRIORITY_OPTIONS: Array<TicketPriority | 'All'> = [
  'All',
  'Critical',
  'High',
  'Medium',
  'Low',
];

export function TicketTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
      <div className="border-b border-[#E2E8F0] bg-slate-50/70 px-4 py-3">
        <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="divide-y divide-[#E2E8F0]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
            <div className="h-4 flex-1 animate-pulse rounded bg-slate-100" />
            <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-24 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TicketTable({
  tickets,
  onViewTicket,
  mode = 'employee',
  compact = false,
  initialStatusFilter = 'All',
  showFilters = true,
  showPagination = true,
  pageSize = 7,
  externalSearch,
  renderRowAction,
  emptyTitle = 'No matching tickets found',
  emptyActionLabel,
  onEmptyAction,
}: TicketTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'All'>(
    initialStatusFilter
  );
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'All'>(
    'All'
  );
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>(
    'all'
  );
  const [sortBy, setSortBy] =
    useState<TicketFilterOptions['sortBy']>('updatedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const effectiveSearch = externalSearch !== undefined ? externalSearch : search;

  const filtered = useMemo(
    () =>
      filterAndSortTickets(tickets, {
        search: effectiveSearch,
        status: statusFilter,
        priority: priorityFilter,
        dateRange,
        sortBy,
        sortDirection,
      }),
    [
      tickets,
      effectiveSearch,
      statusFilter,
      priorityFilter,
      dateRange,
      sortBy,
      sortDirection,
    ]
  );

  const paged = useMemo(
    () =>
      showPagination
        ? paginateItems(filtered, page, pageSize)
        : {
            items: filtered,
            totalItems: filtered.length,
            totalPages: 1,
            currentPage: 1,
          },
    [filtered, page, pageSize, showPagination]
  );

  const toggleSort = (col: NonNullable<TicketFilterOptions['sortBy']>) => {
    if (sortBy === col) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDirection('desc');
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setDateRange('all');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(effectiveSearch) ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    dateRange !== 'all';

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
      {showFilters && (
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, subject, category..."
              aria-label="Search tickets"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#1E293B] placeholder:text-[#94A3B8] transition-colors focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as TicketStatus | 'All');
                setPage(1);
              }}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] focus:border-[#F97316] focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All Statuses' : opt}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as TicketPriority | 'All');
                setPage(1);
              }}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] focus:border-[#F97316] focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All Priorities' : opt}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by date range"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as 'all' | 'today' | '7d' | '30d');
                setPage(1);
              }}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] focus:border-[#F97316] focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
            >
              <option value="all">Any Date</option>
              <option value="today">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-slate-50 px-3 py-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#1E293B]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      {paged.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#FED7AA] bg-[#FFF7ED] text-[#F97316]">
            <TicketIcon className="h-6 w-6" />
          </div>
          <h3 className="mt-3 font-display text-sm font-semibold text-[#1E293B]">
            {emptyTitle}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-[#64748B]">
            {hasActiveFilters
              ? 'Try clearing your search query or adjusting status and priority filters.'
              : 'Support tickets submitted in this workspace will appear here.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
            >
              Clear All Filters
            </button>
          ) : (
            emptyActionLabel &&
            onEmptyAction && (
              <button
                type="button"
                onClick={onEmptyAction}
                className="mt-4 rounded-lg bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
              >
                {emptyActionLabel}
              </button>
            )
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-slate-50/80 text-xs font-semibold text-[#64748B]">
                <th className="whitespace-nowrap px-3 py-3">Ticket ID</th>
                {mode !== 'employee' && (
                  <th className="whitespace-nowrap px-3 py-3">Employee</th>
                )}
                <th className="min-w-[180px] px-3 py-3">
                  {mode === 'employee' ? 'Subject' : 'Issue'}
                </th>
                {!compact && mode === 'employee' && (
                  <th className="whitespace-nowrap px-3 py-3">Category</th>
                )}
                {mode === 'employee' && (
                  <th className="whitespace-nowrap px-3 py-3">Engineer</th>
                )}
                <th className="whitespace-nowrap px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('priority')}
                    className="inline-flex items-center gap-1 hover:text-[#1E293B]"
                  >
                    <span>Priority</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                {!compact && (
                  <th className="whitespace-nowrap px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('createdAt')}
                      className="inline-flex items-center gap-1 hover:text-[#1E293B]"
                    >
                      <span>{mode === 'employee' ? 'Created' : 'Assigned'}</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
                {!compact && (
                  <th className="whitespace-nowrap px-3 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        toggleSort(
                          mode === 'employee' ? 'updatedAt' : 'slaDeadline'
                        )
                      }
                      className="inline-flex items-center gap-1 hover:text-[#1E293B]"
                    >
                      <span>
                        {mode === 'employee' ? 'Updated' : 'SLA Deadline'}
                      </span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
                <th className="whitespace-nowrap px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-[#1E293B]"
                  >
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-3 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {paged.items.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="group transition-colors hover:bg-[#FFF7ED]/45"
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
                    <button
                      type="button"
                      onClick={() => onViewTicket(ticket.id)}
                      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
                    >
                      {ticket.id}
                    </button>
                  </td>

                  {mode !== 'employee' && (
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="text-xs font-medium text-[#1E293B]">
                        {ticket.requesterName}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {ticket.requesterDepartment}
                      </div>
                    </td>
                  )}

                  <td className="max-w-[220px] px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => onViewTicket(ticket.id)}
                      className="block w-full truncate text-left text-xs font-semibold text-[#1E293B] transition-colors group-hover:text-[#EA580C]"
                      title={ticket.title}
                    >
                      {ticket.title}
                    </button>
                    <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                      {mode === 'employee'
                        ? `${ticket.deviceType} · ${ticket.assetTag}`
                        : `${ticket.category} · ${ticket.deviceType}`}
                    </p>
                  </td>

                  {!compact && mode === 'employee' && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-[#64748B]">
                      {ticket.category}
                    </td>
                  )}

                  {mode === 'employee' && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-[#1E293B]">
                      {ticket.assignedEngineerName ?? (
                        <span className="text-[#94A3B8]">Awaiting triage</span>
                      )}
                    </td>
                  )}

                  <td className="whitespace-nowrap px-3 py-2.5">
                    <PriorityBadge priority={ticket.priority} />
                  </td>

                  {!compact && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-[#64748B] tabular-nums">
                      {mode === 'employee'
                        ? formatRelativeTime(ticket.createdAt)
                        : ticket.assignedAt
                          ? formatRelativeTime(ticket.assignedAt)
                          : 'Unassigned'}
                    </td>
                  )}

                  {!compact && (
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-[#64748B] tabular-nums">
                      {mode === 'employee' ? (
                        formatRelativeTime(ticket.updatedAt)
                      ) : (
                        <SlaBadge
                          slaDeadline={ticket.slaDeadline}
                          status={ticket.status}
                        />
                      )}
                    </td>
                  )}

                  <td className="whitespace-nowrap px-3 py-2.5">
                    <StatusBadge status={ticket.status} />
                  </td>

                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {renderRowAction && renderRowAction(ticket)}
                      <button
                        type="button"
                        onClick={() => onViewTicket(ticket.id)}
                        aria-label={`View ticket ${ticket.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E293B] transition-colors hover:border-[#F97316] hover:bg-[#FFF7ED] hover:text-[#EA580C]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showPagination && paged.totalItems > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B] sm:flex-row">
          <p className="tabular-nums">
            Showing{' '}
            <span className="font-semibold text-[#1E293B]">
              {(paged.currentPage - 1) * pageSize + 1}
            </span>
            –
            <span className="font-semibold text-[#1E293B]">
              {Math.min(paged.currentPage * pageSize, paged.totalItems)}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-[#1E293B]">
              {paged.totalItems}
            </span>{' '}
            tickets
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={paged.currentPage <= 1}
              aria-label="Previous page"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-medium text-[#1E293B] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-2 font-mono text-xs tabular-nums">
              {paged.currentPage} / {paged.totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
              disabled={paged.currentPage >= paged.totalPages}
              aria-label="Next page"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-medium text-[#1E293B] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
