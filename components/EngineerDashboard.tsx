'use client';

import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Inbox,
  PauseCircle,
  Play,
  UserCheck,
} from 'lucide-react';
import {
  buildAdminChartData,
  computeDashboardMetrics,
  getSlaStatus,
} from '@/lib/helpdesk-logic';
import { NavView, useHelpdesk } from './HelpdeskContext';
import { StatCard } from './ui/StatCard';
import { TicketTable } from './ui/TicketTable';

export function EngineerDashboard({ view }: { view: NavView }) {
  const {
    activeUser,
    tickets,
    users,
    departments,
    categories,
    openTicketDetail,
    acceptTicket,
    navigate,
  } = useHelpdesk();

  const assignedToMe = useMemo(
    () => tickets.filter((t) => t.assignedEngineerId === activeUser.id),
    [tickets, activeUser.id]
  );

  const metricsAll = useMemo(() => computeDashboardMetrics(tickets), [tickets]);
  const metricsMine = useMemo(
    () => computeDashboardMetrics(assignedToMe),
    [assignedToMe]
  );

  const filteredTickets = useMemo(() => {
    switch (view) {
      case 'eng-assigned':
        return assignedToMe;
      case 'eng-unassigned':
        return tickets.filter((t) => !t.assignedEngineerId);
      case 'eng-in-progress':
        return tickets.filter((t) => t.status === 'In Progress');
      case 'eng-pending':
        return tickets.filter((t) => t.status === 'Pending');
      case 'eng-resolved':
        return tickets.filter(
          (t) => t.status === 'Resolved' || t.status === 'Closed'
        );
      case 'eng-all':
      case 'eng-dashboard':
      default:
        return tickets;
    }
  }, [view, tickets, assignedToMe]);

  const urgentQueue = useMemo(
    () =>
      tickets
        .filter((t) => t.status !== 'Resolved' && t.status !== 'Closed')
        .sort((a, b) => {
          const slaA = getSlaStatus(a.slaDeadline, a.status).minutesRemaining;
          const slaB = getSlaStatus(b.slaDeadline, b.status).minutesRemaining;
          return slaA - slaB;
        })
        .slice(0, 4),
    [tickets]
  );

  const charts = useMemo(
    () => buildAdminChartData(tickets, users, departments, categories),
    [tickets, users, departments, categories]
  );

  if (view === 'eng-reports') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
            Engineer Performance &amp; SLA Reports
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Personal throughput, resolution speed, and team workload metrics.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="My Assigned Total"
            value={metricsMine.total}
            icon={UserCheck}
            tone="orange"
          />
          <StatCard
            label="My Resolved Tickets"
            value={metricsMine.resolved + metricsMine.closed}
            icon={CheckCircle2}
            tone="green"
          />
          <StatCard
            label="Avg Resolution Time"
            value={`${metricsMine.avgResolutionHours}h`}
            icon={Clock}
            tone="slate"
          />
          <StatCard
            label="Team SLA Compliance"
            value={`${metricsAll.slaComplianceRate}%`}
            icon={AlertOctagon}
            tone={metricsAll.slaComplianceRate >= 85 ? 'green' : 'amber'}
          />
        </div>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <h2 className="font-display text-base font-semibold text-[#1E293B]">
            Resolved vs Active Tickets by Engineer
          </h2>
          <div className="mt-4 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.engineerPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <Tooltip />
                <Bar
                  dataKey="resolved"
                  name="Resolved"
                  fill="#F97316"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="active"
                  name="Active Queue"
                  fill="#1E293B"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    );
  }

  const pageHeading: Record<string, { title: string; desc: string }> = {
    'eng-dashboard': {
      title: 'Support Engineer Workbench',
      desc: `Signed in as ${activeUser.name} · Monitor SLA deadlines, triage unassigned tickets, and resolve incidents.`,
    },
    'eng-all': {
      title: 'All Organization Tickets',
      desc: 'Complete queue across all departments and priority tiers.',
    },
    'eng-assigned': {
      title: 'My Assigned Tickets',
      desc: `Tickets currently assigned to ${activeUser.name}.`,
    },
    'eng-unassigned': {
      title: 'Unassigned Ticket Queue',
      desc: 'Accept incoming tickets to claim ownership and begin diagnostics.',
    },
    'eng-in-progress': {
      title: 'Tickets In Progress',
      desc: 'Active technical investigations and hardware/software remediations.',
    },
    'eng-pending': {
      title: 'Pending Tickets',
      desc: 'Tickets awaiting employee response or third-party vendor parts.',
    },
    'eng-resolved': {
      title: 'Resolved & Closed Tickets',
      desc: 'Completed incidents with documented root cause summaries.',
    },
  };

  const info = pageHeading[view] ?? pageHeading['eng-dashboard'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
            {info.title}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">{info.desc}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('eng-unassigned')}
            className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2 text-xs font-semibold text-[#EA580C] hover:bg-[#FFEDD5]"
          >
            Unassigned ({tickets.filter((t) => !t.assignedEngineerId).length})
          </button>
          <button
            type="button"
            onClick={() => navigate('eng-assigned')}
            className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
          >
            My Queue ({assignedToMe.length})
          </button>
        </div>
      </div>

      {view === 'eng-dashboard' && (
        <>
          {/* 6 Engineer KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="Total Assigned"
              value={assignedToMe.length}
              icon={UserCheck}
              tone="orange"
              onClick={() => navigate('eng-assigned')}
            />
            <StatCard
              label="New Tickets"
              value={metricsAll.open}
              icon={Inbox}
              tone="slate"
              onClick={() => navigate('eng-unassigned')}
            />
            <StatCard
              label="In Progress"
              value={metricsAll.inProgress}
              icon={Clock}
              tone="amber"
              onClick={() => navigate('eng-in-progress')}
            />
            <StatCard
              label="Pending"
              value={metricsAll.pending}
              icon={PauseCircle}
              tone="slate"
              onClick={() => navigate('eng-pending')}
            />
            <StatCard
              label="Resolved Today"
              value={metricsAll.resolvedToday}
              icon={CheckCircle2}
              tone="green"
              onClick={() => navigate('eng-resolved')}
            />
            <StatCard
              label="Overdue Tickets"
              value={metricsAll.overdue}
              icon={AlertOctagon}
              tone="red"
            />
          </div>

          {/* Urgent SLA Watchlist */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#1E293B]">
                Priority SLA Watchlist
              </h2>
              <span className="text-xs text-[#64748B]">
                Sorted by nearest SLA deadline
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              {urgentQueue.map((t) => {
                const sla = getSlaStatus(t.slaDeadline, t.status);
                return (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openTicketDetail(t.id)}
                          className="font-mono text-xs font-bold text-[#EA580C] hover:underline"
                        >
                          {t.id}
                        </button>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            sla.state === 'breached'
                              ? 'text-[#EF4444]'
                              : sla.state === 'at-risk'
                                ? 'text-[#D97706]'
                                : 'text-[#64748B]'
                          }`}
                        >
                          {sla.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openTicketDetail(t.id)}
                        className="mt-2 line-clamp-2 text-left text-xs font-semibold text-[#1E293B] hover:text-[#EA580C]"
                      >
                        {t.title}
                      </button>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        {t.requesterName} · {t.priority}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-2.5">
                      <span className="text-[11px] text-[#64748B]">
                        {t.assignedEngineerName ?? 'Unassigned'}
                      </span>
                      {!t.assignedEngineerId ? (
                        <button
                          type="button"
                          onClick={() => acceptTicket(t.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F97316] px-2.5 py-1 text-[11px] font-semibold text-white hover:brightness-105"
                        >
                          <Play className="h-3 w-3" />
                          <span>Accept</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openTicketDetail(t.id)}
                          className="text-[11px] font-semibold text-[#EA580C] hover:underline"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Ticket Management Table */}
      <TicketTable
        tickets={filteredTickets}
        mode="engineer"
        onViewTicket={openTicketDetail}
        emptyTitle="No tickets in this queue"
        renderRowAction={(ticket) =>
          !ticket.assignedEngineerId ? (
            <button
              type="button"
              onClick={() => acceptTicket(ticket.id)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] px-2.5 py-1.5 text-xs font-semibold text-[#EA580C] hover:bg-[#FFEDD5]"
            >
              <Play className="h-3 w-3" />
              <span>Accept</span>
            </button>
          ) : null
        }
      />
    </div>
  );
}
