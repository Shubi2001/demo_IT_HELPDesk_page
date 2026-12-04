'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Inbox,
  KeyRound,
  Laptop,
  PackagePlus,
  PlusCircle,
  Ticket as TicketIcon,
} from 'lucide-react';
import {
  computeDashboardMetrics,
  formatRelativeTime,
} from '@/lib/helpdesk-logic';
import { useHelpdesk } from './HelpdeskContext';
import { StatCard } from './ui/StatCard';
import { TicketTable } from './ui/TicketTable';

export function EmployeeDashboard() {
  const {
    activeUser,
    tickets,
    kbArticles,
    navigate,
    openTicketDetail,
    setSelectedArticleId,
  } = useHelpdesk();

  const myTickets = useMemo(
    () => tickets.filter((t) => t.requesterId === activeUser.id),
    [tickets, activeUser.id]
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(myTickets),
    [myTickets]
  );

  const inProgressTotal = metrics.assigned + metrics.inProgress + metrics.pending;
  const resolvedTotal = metrics.resolved + metrics.closed;

  const recentActivities = useMemo(() => {
    const all = myTickets.flatMap((t) =>
      t.activities.map((a) => ({ ...a, ticketTitle: t.title }))
    );
    return all
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, 5);
  }, [myTickets]);

  const statusBreakdown = useMemo(() => {
    const total = Math.max(1, myTickets.length);
    return [
      { label: 'Open', count: metrics.open, color: 'bg-[#F97316]' },
      { label: 'Assigned', count: metrics.assigned, color: 'bg-sky-500' },
      { label: 'In Progress', count: metrics.inProgress, color: 'bg-indigo-500' },
      { label: 'Pending', count: metrics.pending, color: 'bg-[#EAB308]' },
      { label: 'Resolved / Closed', count: resolvedTotal, color: 'bg-[#16A34A]' },
    ].map((row) => ({
      ...row,
      pct: Math.round((row.count / total) * 100),
    }));
  }, [myTickets.length, metrics, resolvedTotal]);

  const popularKb = useMemo(
    () => kbArticles.filter((a) => a.popular).slice(0, 3),
    [kbArticles]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
            Welcome back, {activeUser.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {activeUser.department} · {activeUser.employeeId} · Track your IT requests and self-service guides.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('emp-create')}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Create New Ticket</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Tickets"
          value={metrics.total}
          icon={TicketIcon}
          sublabel="All-time support requests"
          tone="slate"
          onClick={() => navigate('emp-tickets')}
        />
        <StatCard
          label="Open Tickets"
          value={metrics.open}
          icon={Inbox}
          sublabel="Awaiting assignment"
          tone="orange"
          onClick={() => navigate('emp-tickets')}
        />
        <StatCard
          label="In Progress"
          value={inProgressTotal}
          icon={Clock}
          sublabel="Assigned or actively worked"
          tone="amber"
          onClick={() => navigate('emp-in-progress')}
        />
        <StatCard
          label="Resolved Tickets"
          value={resolvedTotal}
          icon={CheckCircle2}
          sublabel="Completed & verified fixes"
          tone="green"
          onClick={() => navigate('emp-resolved')}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent Tickets Table (2 columns) */}
        <div className="space-y-3 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#1E293B]">
              Recent Tickets
            </h2>
            <button
              type="button"
              onClick={() => navigate('emp-tickets')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
            >
              <span>View all tickets</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <TicketTable
            tickets={myTickets}
            mode="employee"
            compact
            onViewTicket={openTicketDetail}
            showFilters={false}
            showPagination={false}
            pageSize={5}
            emptyTitle="No support tickets raised yet"
            emptyActionLabel="Create Your First Ticket"
            onEmptyAction={() => navigate('emp-create')}
          />
        </div>

        {/* Right Column: Quick Actions + Status Overview */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-base font-semibold text-[#1E293B]">
              Quick Actions
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
              <button
                type="button"
                onClick={() => navigate('emp-create')}
                className="flex items-center justify-between rounded-xl border border-[#FED7AA] bg-[#FFF7ED]/70 px-3.5 py-2.5 text-left transition-colors hover:bg-[#FFF7ED]"
              >
                <span className="flex items-center gap-2.5">
                  <Laptop className="h-4 w-4 text-[#EA580C]" />
                  <span className="text-xs font-semibold text-[#1E293B]">
                    Report Hardware / Laptop Issue
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#EA580C]" />
              </button>

              <button
                type="button"
                onClick={() => navigate('emp-create')}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED]/40"
              >
                <span className="flex items-center gap-2.5">
                  <KeyRound className="h-4 w-4 text-[#64748B]" />
                  <span className="text-xs font-semibold text-[#1E293B]">
                    Request Login / MFA Reset
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              <button
                type="button"
                onClick={() => navigate('emp-create')}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED]/40"
              >
                <span className="flex items-center gap-2.5">
                  <PackagePlus className="h-4 w-4 text-[#64748B]" />
                  <span className="text-xs font-semibold text-[#1E293B]">
                    Request Software License
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              <button
                type="button"
                onClick={() => navigate('kb')}
                className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED]/40"
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-[#64748B]" />
                  <span className="text-xs font-semibold text-[#1E293B]">
                    Search Troubleshooting Guides
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" />
              </button>
            </div>
          </section>

          {/* Ticket Status Overview */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-base font-semibold text-[#1E293B]">
              Ticket Status Overview
            </h2>
            <div className="mt-4 space-y-3">
              {statusBreakdown.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1E293B]">
                      {item.label}
                    </span>
                    <span className="font-mono text-[#64748B] tabular-nums">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Row: Activity Timeline + Helpful KB Articles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Activity Timeline */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <h2 className="font-display text-base font-semibold text-[#1E293B]">
            Recent Activity Timeline
          </h2>
          {recentActivities.length === 0 ? (
            <p className="mt-4 text-xs text-[#64748B]">
              Updates to your support tickets will appear here.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1E293B]">
                      <button
                        type="button"
                        onClick={() => openTicketDetail(act.ticketId)}
                        className="mr-1.5 font-mono text-[#EA580C] hover:underline"
                      >
                        {act.ticketId}
                      </button>
                      {act.action}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#64748B]">
                      {act.actorName}
                      {act.detail ? ` · ${act.detail}` : ` · ${act.ticketTitle}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                    {formatRelativeTime(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Helpful IT Knowledge Base Articles */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#1E293B]">
              Helpful IT Knowledge Base Articles
            </h2>
            <button
              type="button"
              onClick={() => navigate('kb')}
              className="text-xs font-semibold text-[#EA580C] hover:underline"
            >
              Browse all
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {popularKb.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => {
                  setSelectedArticleId(article.id);
                  navigate('kb');
                }}
                className="block w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-3.5 text-left transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED]/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#EA580C]">
                    {article.category}
                  </span>
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {article.readTimeMinutes} min read · {article.helpfulCount} helpful
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {article.title}
                </p>
                <p className="mt-1 line-clamp-1 text-xs text-[#64748B]">
                  {article.summary}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
