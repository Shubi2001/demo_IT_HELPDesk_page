'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FolderPlus,
  Inbox,
  Plus,
  Printer,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Ticket as TicketIcon,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  buildAdminChartData,
  computeDashboardMetrics,
  formatRelativeTime,
} from '@/lib/helpdesk-logic';
import type {
  SLAPolicy,
  TicketPriority,
  User,
  UserRole,
} from '@/lib/types';
import { NavView, useHelpdesk } from './HelpdeskContext';
import { StatusBadge, UserAvatar } from './ui/Badges';
import { Modal } from './ui/Modal';
import { StatCard } from './ui/StatCard';
import { TicketTable } from './ui/TicketTable';

const CHART_ORANGES = [
  '#F97316',
  '#FB923C',
  '#EA580C',
  '#FDBA74',
  '#1E293B',
  '#64748B',
];

export function AdminDashboard({ view }: { view: NavView }) {
  const {
    tickets,
    users,
    departments,
    categories,
    slaPolicies,
    kbArticles,
    auditLogs,
    settings,
    openTicketDetail,
    assignTicket,
    addUser,
    toggleUserStatus,
    addDepartment,
    addCategory,
    toggleCategoryActive,
    updateSlaPolicy,
    addKbArticle,
    deleteKbArticle,
    updateSettings,
    resetDemoData,
  } = useHelpdesk();

  const metrics = useMemo(() => computeDashboardMetrics(tickets), [tickets]);
  const charts = useMemo(
    () => buildAdminChartData(tickets, users, departments, categories),
    [tickets, users, departments, categories]
  );

  // Add User Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userModalRole, setUserModalRole] = useState<UserRole>('employee');
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserDept, setNewUserDept] = useState(
    departments[0]?.name ?? 'Engineering'
  );
  const [newUserTitle, setNewUserTitle] = useState('');

  // Add Department Modal
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptLead, setDeptLead] = useState('');
  const [deptLocation, setDeptLocation] = useState('San Francisco HQ');

  // Add Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catSubs, setCatSubs] = useState('');
  const [catDefaultPriority, setCatDefaultPriority] =
    useState<TicketPriority>('Medium');

  // Add KB Article Modal
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState('Laptop Troubleshooting');
  const [kbSummary, setKbSummary] = useState('');
  const [kbStepTitle, setKbStepTitle] = useState('');
  const [kbStepDetail, setKbStepDetail] = useState('');

  // Export CSV feedback
  const [exportMessage, setExportMessage] = useState('');

  const employees = useMemo(
    () => users.filter((u) => u.role === 'employee'),
    [users]
  );
  const engineers = useMemo(
    () => users.filter((u) => u.role === 'engineer'),
    [users]
  );

  const handleExportCsv = () => {
    const header = [
      'Ticket ID',
      'Subject',
      'Employee',
      'Department',
      'Category',
      'Priority',
      'Status',
      'Assigned Engineer',
      'Created At',
    ];
    const rows = tickets.map((t) => [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      `"${t.requesterName}"`,
      `"${t.requesterDepartment}"`,
      `"${t.category}"`,
      t.priority,
      t.status,
      `"${t.assignedEngineerName ?? 'Unassigned'}"`,
      t.createdAt,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `opsdesk-tickets-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExportMessage('CSV report exported successfully.');
    setTimeout(() => setExportMessage(''), 3000);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    addUser({
      name: newUserName.trim(),
      employeeId:
        userModalRole === 'engineer'
          ? `IT-${Math.floor(300 + Math.random() * 600)}`
          : `EMP-${Math.floor(1300 + Math.random() * 600)}`,
      email: newUserEmail.trim(),
      contactNumber: '+1 (415) 890-5500',
      department: newUserDept,
      role: userModalRole,
      title:
        newUserTitle.trim() ||
        (userModalRole === 'engineer'
          ? 'IT Support Engineer'
          : 'Team Member'),
      location: 'San Francisco HQ',
      status: 'Active',
      avatarKey: 'initials',
      specialties:
        userModalRole === 'engineer'
          ? ['Hardware & Devices', 'Software & Licensing']
          : undefined,
      maxActiveTickets: userModalRole === 'engineer' ? 10 : undefined,
    });
    setUserModalOpen(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserTitle('');
  };

  // ==================== ADMIN OVERVIEW & REPORTS ====================
  if (view === 'adm-overview' || view === 'adm-reports') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              {view === 'adm-overview'
                ? 'Enterprise IT Operations Overview'
                : 'Reports & Analytics'}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Real-time ticket throughput, SLA compliance, department volume, and engineer performance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#F97316] hover:text-[#EA580C]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF Report</span>
            </button>
          </div>
        </div>

        {exportMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[#16A34A]">
            {exportMessage}
          </div>
        )}

        {/* 6 Analytics KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard
            label="Total Tickets"
            value={metrics.total}
            icon={TicketIcon}
            tone="slate"
          />
          <StatCard
            label="Open Tickets"
            value={metrics.open}
            icon={Inbox}
            tone="orange"
          />
          <StatCard
            label="In Progress"
            value={metrics.inProgress + metrics.assigned}
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="Resolved Tickets"
            value={metrics.resolved + metrics.closed}
            icon={CheckCircle2}
            tone="green"
          />
          <StatCard
            label="Avg Resolution"
            value={`${metrics.avgResolutionHours}h`}
            icon={SlidersHorizontal}
            tone="slate"
          />
          <StatCard
            label="SLA Compliance"
            value={`${metrics.slaComplianceRate}%`}
            icon={AlertOctagon}
            tone={metrics.slaComplianceRate >= 85 ? 'green' : 'amber'}
          />
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:col-span-2">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Tickets Created vs Resolved Over Time
            </h2>
            <div className="mt-4 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.ticketsOverTime}>
                  <defs>
                    <linearGradient id="orangeArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#F97316"
                    strokeWidth={2.5}
                    fill="url(#orangeArea)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#16A34A"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Tickets by Category
            </h2>
            <div className="mt-4 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.byCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {charts.byCategory.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_ORANGES[idx % CHART_ORANGES.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Tickets by Priority
            </h2>
            <div className="mt-4 h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.byPriority}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Tickets" radius={[6, 6, 0, 0]}>
                    {charts.byPriority.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === 'Critical'
                            ? '#EF4444'
                            : entry.name === 'High'
                              ? '#F97316'
                              : entry.name === 'Medium'
                                ? '#FB923C'
                                : '#94A3B8'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Tickets by Department
            </h2>
            <div className="mt-4 h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.byDepartment}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Tickets"
                    fill="#F97316"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Charts Row 3 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Engineer Performance (Resolved vs Active)
            </h2>
            <div className="mt-4 h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.engineerPerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={72}
                    tick={{ fontSize: 12, fill: '#1E293B' }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="resolved"
                    name="Resolved"
                    fill="#F97316"
                    radius={[0, 6, 6, 0]}
                  />
                  <Bar
                    dataKey="active"
                    name="Active"
                    fill="#1E293B"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Open vs Resolved Tickets Snapshot
            </h2>
            <div className="mt-4 h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.openVsResolved}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="open"
                    name="Open / Assigned"
                    fill="#FB923C"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="inProgress"
                    name="In Progress / Pending"
                    fill="#F97316"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="resolved"
                    name="Resolved / Closed"
                    fill="#16A34A"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Audit Logs section on Reports view */}
        {view === 'adm-reports' && (
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-base font-semibold text-[#1E293B]">
              System Audit Logs
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-slate-50 text-[#64748B]">
                    <th className="px-3 py-2.5">Timestamp</th>
                    <th className="px-3 py-2.5">Actor</th>
                    <th className="px-3 py-2.5">Action</th>
                    <th className="px-3 py-2.5">Target</th>
                    <th className="px-3 py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {auditLogs.slice(0, 12).map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[#64748B] tabular-nums">
                        {formatRelativeTime(log.timestamp)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-[#1E293B]">
                        {log.actorName}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[#EA580C]">
                        {log.action}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-medium text-[#1E293B]">
                        {log.target}
                      </td>
                      <td className="px-3 py-2.5 text-[#64748B]">
                        {log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    );
  }

  // ==================== ALL TICKETS & ASSIGNMENT ====================
  if (view === 'adm-tickets' || view === 'adm-assignment') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              {view === 'adm-tickets'
                ? 'All Organization Tickets'
                : 'Ticket Assignment & Routing'}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {view === 'adm-assignment'
                ? 'Assign incoming tickets manually or configure automatic workload routing.'
                : 'Inspect, reassign, and monitor SLA health across every ticket.'}
            </p>
          </div>

          {view === 'adm-assignment' && (
            <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5">
              <span className="text-xs font-semibold text-[#1E293B]">
                Auto-Assign New Tickets
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoAssignEnabled}
                onClick={() =>
                  updateSettings({
                    autoAssignEnabled: !settings.autoAssignEnabled,
                  })
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.autoAssignEnabled ? 'bg-[#F97316]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.autoAssignEnabled
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
              <select
                aria-label="Auto-assignment strategy"
                value={settings.autoAssignStrategy}
                onChange={(e) =>
                  updateSettings({
                    autoAssignStrategy: e.target.value as
                      | 'least-loaded'
                      | 'round-robin',
                  })
                }
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#1E293B]"
              >
                <option value="least-loaded">Least Loaded</option>
                <option value="round-robin">Round Robin</option>
              </select>
            </div>
          )}
        </div>

        <TicketTable
          tickets={tickets}
          mode="admin"
          onViewTicket={openTicketDetail}
          renderRowAction={(ticket) => (
            <select
              aria-label={`Assign engineer for ${ticket.id}`}
              value={ticket.assignedEngineerId ?? ''}
              onChange={(e) => {
                if (e.target.value) assignTicket(ticket.id, e.target.value);
              }}
              className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#1E293B] focus:border-[#F97316] focus:outline-none"
            >
              <option value="">Assign engineer...</option>
              {engineers
                .filter((e) => e.status === 'Active')
                .map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.name}
                  </option>
                ))}
            </select>
          )}
        />
      </div>
    );
  }

  // ==================== EMPLOYEE & ENGINEER MANAGEMENT ====================
  if (view === 'adm-employees' || view === 'adm-engineers') {
    const isEngineersView = view === 'adm-engineers';
    const list: User[] = isEngineersView ? engineers : employees;

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              {isEngineersView ? 'IT Engineer Management' : 'Employee Directory'}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {isEngineersView
                ? 'Manage support engineers, active workload capacity, and account status.'
                : 'Add, review, or deactivate employee accounts across departments.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setUserModalRole(isEngineersView ? 'engineer' : 'employee');
              setUserModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
          >
            <UserPlus className="h-4 w-4" />
            <span>{isEngineersView ? 'Add Support Engineer' : 'Add Employee'}</span>
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50 text-xs font-semibold text-[#64748B]">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">
                    {isEngineersView ? 'Assigned Tickets' : 'Role / Title'}
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {list.map((u) => {
                  const activeLoad = tickets.filter(
                    (t) =>
                      t.assignedEngineerId === u.id &&
                      t.status !== 'Resolved' &&
                      t.status !== 'Closed'
                  ).length;

                  return (
                    <tr key={u.id} className="hover:bg-[#FFF7ED]/35">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            name={u.name}
                            avatarKey={u.avatarKey}
                            size={32}
                          />
                          <div>
                            <p className="text-xs font-semibold text-[#1E293B]">
                              {u.name}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#64748B]">
                        {u.employeeId}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#1E293B]">
                        {u.department}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#64748B]">
                        {isEngineersView ? (
                          <span className="font-mono font-semibold text-[#1E293B] tabular-nums">
                            {activeLoad} active / {u.maxActiveTickets ?? 10} cap
                          </span>
                        ) : (
                          u.title
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                            u.status === 'Active'
                              ? 'border-emerald-200 bg-emerald-50 text-[#16A34A]'
                              : 'border-slate-200 bg-slate-100 text-[#64748B]'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(u.id)}
                          className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:border-[#F97316] hover:text-[#EA580C]"
                        >
                          {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={userModalOpen}
          onClose={() => setUserModalOpen(false)}
          title={
            userModalRole === 'engineer'
              ? 'Add IT Support Engineer'
              : 'Add New Employee'
          }
        >
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Jordan Taylor"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="jordan.taylor@opsdesk.io"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B]">
                  Department
                </label>
                <select
                  value={newUserDept}
                  onChange={(e) => setNewUserDept(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B]">
                  Job Title
                </label>
                <input
                  type="text"
                  value={newUserTitle}
                  onChange={(e) => setNewUserTitle(e.target.value)}
                  placeholder="Systems Specialist"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white"
              >
                Create Account
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ==================== DEPARTMENTS ====================
  if (view === 'adm-departments') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              Departments
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Organizational units mapped to ticket reporting and approval routing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeptModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add Department</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((d) => {
            const deptTicketCount = tickets.filter(
              (t) => t.requesterDepartment === d.name
            ).length;
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#F97316]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
                    {deptTicketCount} tickets
                  </span>
                </div>
                <h2 className="mt-4 font-display text-base font-semibold text-[#1E293B]">
                  {d.name}
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Lead: {d.lead} · {d.location}
                </p>
                <p className="mt-2 text-xs font-medium text-[#1E293B] tabular-nums">
                  {d.memberCount} employees
                </p>
              </div>
            );
          })}
        </div>

        <Modal
          open={deptModalOpen}
          onClose={() => setDeptModalOpen(false)}
          title="Add Department"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!deptName.trim()) return;
              addDepartment({
                name: deptName.trim(),
                lead: deptLead.trim() || 'Elena Vance',
                location: deptLocation.trim() || 'San Francisco HQ',
                memberCount: 12,
              });
              setDeptModalOpen(false);
              setDeptName('');
              setDeptLead('');
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Department Name
              </label>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Customer Success"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Department Lead
              </label>
              <input
                type="text"
                value={deptLead}
                onChange={(e) => setDeptLead(e.target.value)}
                placeholder="Lead Name"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Office Location
              </label>
              <input
                type="text"
                value={deptLocation}
                onChange={(e) => setDeptLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeptModalOpen(false)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Department
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ==================== CATEGORIES ====================
  if (view === 'adm-categories') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              Issue Categories &amp; Subcategories
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Configure ticket intake taxonomy and default priority levels.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Add Category</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1E293B]">
                    {cat.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Default Priority: {cat.defaultPriority}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCategoryActive(cat.id)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    cat.active
                      ? 'border-emerald-200 bg-emerald-50 text-[#16A34A]'
                      : 'border-slate-200 bg-slate-100 text-[#64748B]'
                  }`}
                >
                  {cat.active ? 'Active' : 'Disabled'}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-[#64748B]">
                {cat.subcategories.map((sub) => (
                  <span
                    key={sub}
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <Modal
          open={catModalOpen}
          onClose={() => setCatModalOpen(false)}
          title="Add Issue Category"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!catName.trim()) return;
              addCategory({
                name: catName.trim(),
                subcategories: catSubs
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
                defaultPriority: catDefaultPriority,
                active: true,
              });
              setCatModalOpen(false);
              setCatName('');
              setCatSubs('');
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Category Name
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Cloud & DevOps Access"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Subcategories (comma separated)
              </label>
              <input
                type="text"
                required
                value={catSubs}
                onChange={(e) => setCatSubs(e.target.value)}
                placeholder="AWS IAM Role, GitHub Org, Staging VPN"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Default Priority
              </label>
              <select
                value={catDefaultPriority}
                onChange={(e) =>
                  setCatDefaultPriority(e.target.value as TicketPriority)
                }
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                {(['Low', 'Medium', 'High', 'Critical'] as TicketPriority[]).map(
                  (p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Category
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ==================== PRIORITIES & SLA MANAGEMENT ====================
  if (view === 'adm-priorities' || view === 'adm-sla') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
            {view === 'adm-sla'
              ? 'SLA Policies & Escalation Rules'
              : 'Ticket Priority Tiers'}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Adjust response and resolution targets in minutes for each priority tier.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {slaPolicies.map((policy: SLAPolicy) => (
            <div
              key={policy.priority}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#1E293B]">
                  {policy.priority} Priority
                </h2>
                <span className="font-mono text-xs font-semibold text-[#EA580C]">
                  {tickets.filter((t) => t.priority === policy.priority).length}{' '}
                  tickets
                </span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                {policy.description}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B]">
                    Response (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={policy.responseMinutes}
                    onChange={(e) =>
                      updateSlaPolicy({
                        ...policy,
                        responseMinutes: Math.max(5, Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1E293B] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B]">
                    Resolution (min)
                  </label>
                  <input
                    type="number"
                    min={30}
                    value={policy.resolutionMinutes}
                    onChange={(e) =>
                      updateSlaPolicy({
                        ...policy,
                        resolutionMinutes: Math.max(30, Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1E293B] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B]">
                    Escalate (min)
                  </label>
                  <input
                    type="number"
                    min={15}
                    value={policy.escalateAfterMinutes}
                    onChange={(e) =>
                      updateSlaPolicy({
                        ...policy,
                        escalateAfterMinutes: Math.max(
                          15,
                          Number(e.target.value)
                        ),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1E293B] tabular-nums"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== KNOWLEDGE BASE MANAGEMENT ====================
  if (view === 'adm-kb') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              Knowledge Base Management
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Publish and curate self-service IT troubleshooting guides.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setKbModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Publish Article</span>
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-slate-50 text-xs font-semibold text-[#64748B]">
                <th className="px-4 py-3">Article Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3">Helpful Ratio</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {kbArticles.map((art) => (
                <tr key={art.id} className="hover:bg-[#FFF7ED]/35">
                  <td className="px-4 py-3 font-medium text-[#1E293B]">
                    {art.title}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#EA580C]">
                    {art.category}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#64748B] tabular-nums">
                    {art.views}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#16A34A] tabular-nums">
                    {art.helpfulCount} / {art.helpfulCount + art.notHelpfulCount}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => deleteKbArticle(art.id)}
                      aria-label={`Delete ${art.title}`}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Modal
          open={kbModalOpen}
          onClose={() => setKbModalOpen(false)}
          title="Publish Knowledge Base Guide"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!kbTitle.trim() || !kbSummary.trim()) return;
              addKbArticle({
                title: kbTitle.trim(),
                category: kbCategory,
                summary: kbSummary.trim(),
                readTimeMinutes: 3,
                popular: true,
                steps: [
                  {
                    title: kbStepTitle.trim() || 'Follow troubleshooting step',
                    detail:
                      kbStepDetail.trim() ||
                      'Verify network connectivity and restart the affected application.',
                  },
                ],
              });
              setKbModalOpen(false);
              setKbTitle('');
              setKbSummary('');
              setKbStepTitle('');
              setKbStepDetail('');
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Article Title
              </label>
              <input
                type="text"
                required
                value={kbTitle}
                onChange={(e) => setKbTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Category
              </label>
              <select
                value={kbCategory}
                onChange={(e) => setKbCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                {[
                  'Laptop Troubleshooting',
                  'Desktop Issues',
                  'Network & Wi-Fi',
                  'Printer Issues',
                  'Email Problems',
                  'Software Installation',
                  'Password & Login',
                  'VPN Support',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                Summary
              </label>
              <textarea
                rows={2}
                required
                value={kbSummary}
                onChange={(e) => setKbSummary(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B]">
                First Troubleshooting Step
              </label>
              <input
                type="text"
                value={kbStepTitle}
                onChange={(e) => setKbStepTitle(e.target.value)}
                placeholder="Step heading"
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={kbStepDetail}
                onChange={(e) => setKbStepDetail(e.target.value)}
                placeholder="Detailed instructions..."
                className="mt-2 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setKbModalOpen(false)}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-semibold text-white"
              >
                Publish Article
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ==================== ROLES & PERMISSIONS ====================
  if (view === 'adm-roles') {
    const matrix = [
      {
        capability: 'Raise & Track Personal Support Tickets',
        employee: true,
        engineer: true,
        admin: true,
      },
      {
        capability: 'Reopen Resolved Tickets & Submit Ratings',
        employee: true,
        engineer: true,
        admin: true,
      },
      {
        capability: 'View All Organization Tickets & SLA Timers',
        employee: false,
        engineer: true,
        admin: true,
      },
      {
        capability: 'Add Internal IT-Only Troubleshooting Notes',
        employee: false,
        engineer: true,
        admin: true,
      },
      {
        capability: 'Accept, Resolve & Close Incident Queue',
        employee: false,
        engineer: true,
        admin: true,
      },
      {
        capability: 'Manage Users, Engineers & Departments',
        employee: false,
        engineer: false,
        admin: true,
      },
      {
        capability: 'Configure SLA Policies, Categories & Settings',
        employee: false,
        engineer: false,
        admin: true,
      },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
            Roles &amp; Access Permissions
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Role-based access control matrix governing employee, engineer, and administrator workspaces.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-slate-50 text-xs font-semibold text-[#64748B]">
                <th className="px-5 py-3.5">Capability</th>
                <th className="px-5 py-3.5 text-center">Employee</th>
                <th className="px-5 py-3.5 text-center">IT Support Engineer</th>
                <th className="px-5 py-3.5 text-center">System Administrator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {matrix.map((row) => (
                <tr key={row.capability}>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#1E293B]">
                    {row.capability}
                  </td>
                  {[row.employee, row.engineer, row.admin].map((allowed, i) => (
                    <td key={i} className="px-5 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center justify-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                          allowed
                            ? 'bg-emerald-50 text-[#16A34A]'
                            : 'bg-slate-100 text-[#94A3B8]'
                        }`}
                      >
                        {allowed ? 'Allowed' : 'Restricted'}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==================== SETTINGS ====================
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage helpdesk routing, notifications, and incident workflow rules.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1E293B]">
              Organization Name
            </label>
            <input
              type="text"
              value={settings.organizationName}
              onChange={(e) =>
                updateSettings({ organizationName: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1E293B]">
              Support Dispatch Email
            </label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => updateSettings({ supportEmail: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E293B]">
            Support Operating Hours
          </label>
          <input
            type="text"
            value={settings.workingHours}
            onChange={(e) => updateSettings({ workingHours: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm"
          />
        </div>

        <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] pt-2">
          {[
            {
              key: 'autoAssignEnabled' as const,
              title: 'Automatic Ticket Assignment',
              desc: 'Route new incoming tickets to the least-loaded active IT engineer.',
            },
            {
              key: 'allowEmployeeReopen' as const,
              title: 'Allow Employees to Reopen Resolved Tickets',
              desc: 'Let employees reopen a ticket if the issue recurs after resolution.',
            },
            {
              key: 'requireResolutionSummary' as const,
              title: 'Require Resolution Summary',
              desc: 'Engineers must document root cause before marking a ticket resolved.',
            },
            {
              key: 'slaBreachAlerts' as const,
              title: 'SLA Breach Notifications',
              desc: 'Alert support staff when tickets exceed response or resolution targets.',
            },
          ].map((toggle) => {
            const checked = settings[toggle.key];
            return (
              <div
                key={toggle.key}
                className="flex items-center justify-between gap-4 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1E293B]">
                    {toggle.title}
                  </p>
                  <p className="text-xs text-[#64748B]">{toggle.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  onClick={() => updateSettings({ [toggle.key]: !checked })}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    checked ? 'bg-[#F97316]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      checked ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-4">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <Shield className="h-4 w-4 text-[#F97316]" />
            <span>Changes save automatically to local workspace state.</span>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#EF4444] hover:text-[#EF4444]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Sample Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
