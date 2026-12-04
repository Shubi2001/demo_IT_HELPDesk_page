import type {
  CategoryConfig,
  DepartmentConfig,
  SLAPolicy,
  Ticket,
  TicketFilterOptions,
  TicketFormInput,
  TicketMessage,
  TicketPriority,
  TicketStatus,
  User,
  UserRole,
} from './types';

export const PRIORITY_WEIGHT: Record<TicketPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const STATUS_WEIGHT: Record<TicketStatus, number> = {
  Open: 1,
  Assigned: 2,
  'In Progress': 3,
  Pending: 4,
  Resolved: 5,
  Closed: 6,
};

export const TICKET_TIMELINE_STEPS: TicketStatus[] = [
  'Open',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export function generateTicketId(existingIds: string[]): string {
  let maxNumber = 2040;
  for (const id of existingIds) {
    const match = id.match(/^INC-(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  let candidate = `INC-${maxNumber + 1}`;
  const set = new Set(existingIds);
  while (set.has(candidate)) {
    maxNumber += 1;
    candidate = `INC-${maxNumber + 1}`;
  }
  return candidate;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Partial<Record<keyof TicketFormInput, string>>;
}

export function validateTicketForm(input: TicketFormInput): ValidationResult {
  const errors: Partial<Record<keyof TicketFormInput, string>> = {};

  if (!input.title.trim() || input.title.trim().length < 5) {
    errors.title = 'Enter a concise ticket subject (at least 5 characters).';
  }
  if (!input.employeeName.trim()) {
    errors.employeeName = 'Employee name is required.';
  }
  if (!input.employeeId.trim()) {
    errors.employeeId = 'Employee ID is required.';
  }
  if (!input.department.trim()) {
    errors.department = 'Select a department.';
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email.trim() || !emailPattern.test(input.email.trim())) {
    errors.email = 'Enter a valid corporate email address.';
  }
  if (!input.contactNumber.trim() || input.contactNumber.trim().length < 7) {
    errors.contactNumber = 'Enter a valid contact phone number.';
  }
  if (!input.category.trim()) {
    errors.category = 'Select an issue category.';
  }
  if (!input.subcategory.trim()) {
    errors.subcategory = 'Select a subcategory.';
  }
  if (!input.deviceType) {
    errors.deviceType = 'Select the affected device or system type.';
  }
  if (!input.priority) {
    errors.priority = 'Select an issue priority.';
  }
  if (!input.description.trim() || input.description.trim().length < 15) {
    errors.description = 'Describe the issue in detail (at least 15 characters).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculateSlaDeadline(
  createdAtIso: string,
  priority: TicketPriority,
  policies: SLAPolicy[]
): string {
  const policy = policies.find((p) => p.priority === priority);
  const minutes = policy ? policy.resolutionMinutes : 24 * 60;
  const baseMs = new Date(createdAtIso).getTime();
  return new Date(baseMs + minutes * 60 * 1000).toISOString();
}

export interface SlaStatusInfo {
  label: string;
  minutesRemaining: number;
  state: 'on-track' | 'at-risk' | 'breached' | 'met';
}

export function getSlaStatus(
  slaDeadlineIso: string,
  status: TicketStatus,
  nowIso: string = new Date().toISOString()
): SlaStatusInfo {
  if (status === 'Resolved' || status === 'Closed') {
    return {
      label: 'SLA Met',
      minutesRemaining: 0,
      state: 'met',
    };
  }

  const nowMs = new Date(nowIso).getTime();
  const deadlineMs = new Date(slaDeadlineIso).getTime();
  const diffMinutes = Math.round((deadlineMs - nowMs) / 60000);

  if (diffMinutes < 0) {
    const overdueMins = Math.abs(diffMinutes);
    const hours = Math.floor(overdueMins / 60);
    const mins = overdueMins % 60;
    return {
      label: hours > 0 ? `${hours}h ${mins}m overdue` : `${mins}m overdue`,
      minutesRemaining: diffMinutes,
      state: 'breached',
    };
  }

  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  const formatted =
    hours >= 24
      ? `${Math.floor(hours / 24)}d ${hours % 24}h left`
      : hours > 0
        ? `${hours}h ${mins}m left`
        : `${mins}m left`;

  return {
    label: formatted,
    minutesRemaining: diffMinutes,
    state: diffMinutes <= 120 ? 'at-risk' : 'on-track',
  };
}

export function filterAndSortTickets(
  tickets: Ticket[],
  options: TicketFilterOptions,
  nowIso: string = new Date().toISOString()
): Ticket[] {
  const search = (options.search ?? '').trim().toLowerCase();
  const status = options.status ?? 'All';
  const priority = options.priority ?? 'All';
  const category = options.category ?? 'All';
  const dateRange = options.dateRange ?? 'all';
  const sortBy = options.sortBy ?? 'updatedAt';
  const sortDirection = options.sortDirection ?? 'desc';

  const nowMs = new Date(nowIso).getTime();

  const filtered = tickets.filter((t) => {
    if (status !== 'All' && t.status !== status) return false;
    if (priority !== 'All' && t.priority !== priority) return false;
    if (category !== 'All' && t.category !== category) return false;

    if (dateRange !== 'all') {
      const createdMs = new Date(t.createdAt).getTime();
      const diffHours = (nowMs - createdMs) / (1000 * 60 * 60);
      if (dateRange === 'today' && diffHours > 24) return false;
      if (dateRange === '7d' && diffHours > 24 * 7) return false;
      if (dateRange === '30d' && diffHours > 24 * 30) return false;
    }

    if (search) {
      const haystack = [
        t.id,
        t.title,
        t.description,
        t.category,
        t.subcategory,
        t.requesterName,
        t.requesterDepartment,
        t.assignedEngineerName ?? 'unassigned',
        t.deviceType,
        t.assetTag,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  const factor = sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'priority':
        return (PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]) * factor;
      case 'status':
        return (STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status]) * factor;
      case 'createdAt':
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * factor;
      case 'slaDeadline':
        return (
          (new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime()) * factor
        );
      case 'updatedAt':
      default:
        return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * factor;
    }
  });
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): {
  items: T[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
} {
  const safeSize = Math.max(1, pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    totalItems,
    totalPages,
    currentPage,
  };
}

export function pickAutoAssignEngineer(
  users: User[],
  tickets: Ticket[],
  strategy: 'least-loaded' | 'round-robin' = 'least-loaded',
  lastAssignedEngineerId?: string
): User | undefined {
  const activeEngineers = users.filter(
    (u) => u.role === 'engineer' && u.status === 'Active'
  );
  if (activeEngineers.length === 0) return undefined;

  if (strategy === 'round-robin') {
    if (!lastAssignedEngineerId) return activeEngineers[0];
    const idx = activeEngineers.findIndex((e) => e.id === lastAssignedEngineerId);
    return activeEngineers[(idx + 1) % activeEngineers.length];
  }

  const activeStatuses = new Set<TicketStatus>(['Assigned', 'In Progress', 'Pending']);
  const loadMap = new Map<string, number>();
  for (const eng of activeEngineers) {
    loadMap.set(eng.id, 0);
  }
  for (const t of tickets) {
    if (t.assignedEngineerId && activeStatuses.has(t.status)) {
      loadMap.set(t.assignedEngineerId, (loadMap.get(t.assignedEngineerId) ?? 0) + 1);
    }
  }

  return [...activeEngineers].sort((a, b) => {
    const loadDiff = (loadMap.get(a.id) ?? 0) - (loadMap.get(b.id) ?? 0);
    if (loadDiff !== 0) return loadDiff;
    return a.name.localeCompare(b.name);
  })[0];
}

export interface DashboardMetrics {
  total: number;
  open: number;
  assigned: number;
  inProgress: number;
  pending: number;
  resolved: number;
  closed: number;
  resolvedToday: number;
  overdue: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
}

export function computeDashboardMetrics(
  tickets: Ticket[],
  nowIso: string = new Date().toISOString()
): DashboardMetrics {
  const now = new Date(nowIso);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  let open = 0;
  let assigned = 0;
  let inProgress = 0;
  let pending = 0;
  let resolved = 0;
  let closed = 0;
  let resolvedToday = 0;
  let overdue = 0;

  let resolutionHoursSum = 0;
  let resolvedCountForAvg = 0;
  let slaEvaluatedCount = 0;
  let slaMetCount = 0;

  for (const t of tickets) {
    if (t.status === 'Open') open += 1;
    else if (t.status === 'Assigned') assigned += 1;
    else if (t.status === 'In Progress') inProgress += 1;
    else if (t.status === 'Pending') pending += 1;
    else if (t.status === 'Resolved') resolved += 1;
    else if (t.status === 'Closed') closed += 1;

    if (t.resolvedAt) {
      const resolvedDate = new Date(t.resolvedAt);
      if (resolvedDate >= startOfToday) {
        resolvedToday += 1;
      }
      const hours =
        (resolvedDate.getTime() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60);
      if (hours >= 0) {
        resolutionHoursSum += hours;
        resolvedCountForAvg += 1;
      }
      slaEvaluatedCount += 1;
      if (resolvedDate.getTime() <= new Date(t.slaDeadline).getTime()) {
        slaMetCount += 1;
      }
    } else if (t.status !== 'Closed') {
      const sla = getSlaStatus(t.slaDeadline, t.status, nowIso);
      if (sla.state === 'breached') {
        overdue += 1;
      }
    }
  }

  const avgResolutionHours =
    resolvedCountForAvg > 0
      ? Math.round((resolutionHoursSum / resolvedCountForAvg) * 10) / 10
      : 0;

  const totalEvaluated = slaEvaluatedCount + overdue;
  const slaComplianceRate =
    totalEvaluated > 0 ? Math.round((slaMetCount / totalEvaluated) * 100) : 100;

  return {
    total: tickets.length,
    open,
    assigned,
    inProgress,
    pending,
    resolved,
    closed,
    resolvedToday,
    overdue,
    avgResolutionHours,
    slaComplianceRate,
  };
}

export function getVisibleMessages(
  messages: TicketMessage[],
  role: UserRole
): TicketMessage[] {
  if (role === 'employee') {
    return messages.filter((m) => !m.isInternalNote);
  }
  return messages;
}

export function canTransitionStatus(
  current: TicketStatus,
  next: TicketStatus,
  role: UserRole
): boolean {
  if (current === next) return false;
  if (role === 'employee') {
    return (current === 'Resolved' || current === 'Closed') && next === 'Open';
  }
  return true;
}

export function buildAdminChartData(
  tickets: Ticket[],
  users: User[],
  departments: DepartmentConfig[],
  categories: CategoryConfig[],
  nowIso: string = new Date().toISOString()
) {
  const now = new Date(nowIso);
  const dailyMap = new Map<string, { date: string; created: number; resolved: number }>();

  for (let i = 9; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dailyMap.set(key, { date: label, created: 0, resolved: 0 });
  }

  for (const t of tickets) {
    const cKey = t.createdAt.slice(0, 10);
    if (dailyMap.has(cKey)) {
      dailyMap.get(cKey)!.created += 1;
    }
    if (t.resolvedAt) {
      const rKey = t.resolvedAt.slice(0, 10);
      if (dailyMap.has(rKey)) {
        dailyMap.get(rKey)!.resolved += 1;
      }
    }
  }

  const ticketsOverTime = Array.from(dailyMap.values());

  const categoryCounts = new Map<string, number>();
  for (const cat of categories) {
    categoryCounts.set(cat.name, 0);
  }
  for (const t of tickets) {
    categoryCounts.set(t.category, (categoryCounts.get(t.category) ?? 0) + 1);
  }
  const byCategory = Array.from(categoryCounts.entries())
    .map(([name, value]) => ({ name, value }))
    .filter((entry) => entry.value > 0);

  const priorityOrder: TicketPriority[] = ['Low', 'Medium', 'High', 'Critical'];
  const byPriority = priorityOrder.map((p) => ({
    name: p,
    count: tickets.filter((t) => t.priority === p).length,
  }));

  const deptCounts = new Map<string, number>();
  for (const dept of departments) {
    deptCounts.set(dept.name, 0);
  }
  for (const t of tickets) {
    deptCounts.set(
      t.requesterDepartment,
      (deptCounts.get(t.requesterDepartment) ?? 0) + 1
    );
  }
  const byDepartment = Array.from(deptCounts.entries()).map(([name, count]) => ({
    name,
    count,
  }));

  const engineers = users.filter((u) => u.role === 'engineer');
  const engineerPerformance = engineers.map((eng) => {
    const engTickets = tickets.filter((t) => t.assignedEngineerId === eng.id);
    const resolvedCount = engTickets.filter(
      (t) => t.status === 'Resolved' || t.status === 'Closed'
    ).length;
    const activeCount = engTickets.filter(
      (t) => t.status === 'Assigned' || t.status === 'In Progress' || t.status === 'Pending'
    ).length;
    return {
      name: eng.name.split(' ')[0],
      fullName: eng.name,
      resolved: resolvedCount,
      active: activeCount,
    };
  });

  const openVsResolved = [
    {
      stage: 'Active Queue',
      open: tickets.filter((t) => t.status === 'Open' || t.status === 'Assigned').length,
      inProgress: tickets.filter(
        (t) => t.status === 'In Progress' || t.status === 'Pending'
      ).length,
      resolved: tickets.filter(
        (t) => t.status === 'Resolved' || t.status === 'Closed'
      ).length,
    },
  ];

  return {
    ticketsOverTime,
    byCategory,
    byPriority,
    byDepartment,
    engineerPerformance,
    openVsResolved,
  };
}

export function getTimelineStageIndex(status: TicketStatus): number {
  switch (status) {
    case 'Open':
      return 0;
    case 'Assigned':
      return 1;
    case 'In Progress':
    case 'Pending':
      return 2;
    case 'Resolved':
      return 3;
    case 'Closed':
      return 4;
  }
}

export function formatRelativeTime(
  isoString: string,
  nowIso: string = new Date().toISOString()
): string {
  const diffMs = new Date(nowIso).getTime() - new Date(isoString).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}
