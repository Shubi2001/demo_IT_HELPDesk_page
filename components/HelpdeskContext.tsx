'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  calculateSlaDeadline,
  generateTicketId,
  pickAutoAssignEngineer,
} from '@/lib/helpdesk-logic';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CATEGORIES,
  INITIAL_DEPARTMENTS,
  INITIAL_KB_ARTICLES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
  INITIAL_SLA_POLICIES,
  INITIAL_TICKETS,
  INITIAL_USERS,
} from '@/lib/mock-data';
import type {
  AppSettings,
  AuditLogEntry,
  CategoryConfig,
  DepartmentConfig,
  KnowledgeArticle,
  NotificationItem,
  SLAPolicy,
  Ticket,
  TicketAttachment,
  TicketFormInput,
  TicketPriority,
  TicketStatus,
  User,
  UserRole,
} from '@/lib/types';

const STORAGE_KEY = 'opsdesk_helpdesk_state_v1';

export type NavView =
  // Employee views
  | 'emp-dashboard'
  | 'emp-create'
  | 'emp-tickets'
  | 'emp-in-progress'
  | 'emp-resolved'
  | 'kb'
  | 'profile'
  // Engineer views
  | 'eng-dashboard'
  | 'eng-all'
  | 'eng-assigned'
  | 'eng-unassigned'
  | 'eng-in-progress'
  | 'eng-pending'
  | 'eng-resolved'
  | 'eng-reports'
  // Admin views
  | 'adm-overview'
  | 'adm-tickets'
  | 'adm-employees'
  | 'adm-engineers'
  | 'adm-assignment'
  | 'adm-departments'
  | 'adm-categories'
  | 'adm-priorities'
  | 'adm-sla'
  | 'adm-kb'
  | 'adm-reports'
  | 'adm-roles'
  | 'adm-settings'
  // Shared detail view
  | 'ticket-detail';

const DEFAULT_NAV_BY_ROLE: Record<UserRole, NavView> = {
  employee: 'emp-dashboard',
  engineer: 'eng-dashboard',
  admin: 'adm-overview',
};

const DEFAULT_USER_BY_ROLE: Record<UserRole, string> = {
  employee: 'emp-maya',
  engineer: 'eng-marcus',
  admin: 'adm-elena',
};

interface PersistedState {
  tickets: Ticket[];
  users: User[];
  slaPolicies: SLAPolicy[];
  categories: CategoryConfig[];
  departments: DepartmentConfig[];
  kbArticles: KnowledgeArticle[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  settings: AppSettings;
}

interface HelpdeskContextValue extends PersistedState {
  activeRole: UserRole;
  activeUser: User;
  activeNav: NavView;
  previousNav: NavView;
  selectedTicketId: string | null;
  selectedArticleId: string | null;
  globalSearch: string;
  kbVotedIds: Record<string, 'helpful' | 'not-helpful'>;
  setGlobalSearch: (q: string) => void;
  setSelectedArticleId: (id: string | null) => void;
  switchRole: (role: UserRole) => void;
  navigate: (nav: NavView, ticketId?: string | null) => void;
  openTicketDetail: (ticketId: string) => void;
  goBackFromTicket: () => void;
  createTicket: (
    input: TicketFormInput,
    attachments: TicketAttachment[]
  ) => Ticket;
  updateTicketStatus: (
    ticketId: string,
    nextStatus: TicketStatus,
    detail?: string
  ) => void;
  updateTicketPriority: (ticketId: string, priority: TicketPriority) => void;
  assignTicket: (ticketId: string, engineerId: string) => void;
  acceptTicket: (ticketId: string) => void;
  resolveTicket: (
    ticketId: string,
    summary: string,
    resolutionAttachments?: TicketAttachment[]
  ) => void;
  reopenTicket: (ticketId: string, reason?: string) => void;
  submitTicketFeedback: (
    ticketId: string,
    rating: number,
    comment?: string
  ) => void;
  addTicketMessage: (
    ticketId: string,
    body: string,
    isInternalNote: boolean,
    attachments?: TicketAttachment[]
  ) => void;
  addUser: (user: Omit<User, 'id' | 'joinedAt'>) => void;
  updateUser: (user: User) => void;
  toggleUserStatus: (userId: string) => void;
  addDepartment: (dept: Omit<DepartmentConfig, 'id'>) => void;
  addCategory: (cat: Omit<CategoryConfig, 'id'>) => void;
  updateCategory: (cat: CategoryConfig) => void;
  toggleCategoryActive: (catId: string) => void;
  updateSlaPolicy: (policy: SLAPolicy) => void;
  addKbArticle: (
    article: Omit<
      KnowledgeArticle,
      'id' | 'views' | 'helpfulCount' | 'notHelpfulCount' | 'updatedAt'
    >
  ) => void;
  deleteKbArticle: (id: string) => void;
  voteKbArticle: (id: string, helpful: boolean) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const HelpdeskContext = createContext<HelpdeskContextValue | null>(null);

export function HelpdeskProvider({ children }: { children: React.ReactNode }) {
  const [activeRole, setActiveRole] = useState<UserRole>('employee');
  const [activeNav, setActiveNav] = useState<NavView>('emp-dashboard');
  const [previousNav, setPreviousNav] = useState<NavView>('emp-dashboard');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [kbVotedIds, setKbVotedIds] = useState<
    Record<string, 'helpful' | 'not-helpful'>
  >({});

  const [tickets, setTickets] = useState<Ticket[]>(INITIAL_TICKETS);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [slaPolicies, setSlaPolicies] =
    useState<SLAPolicy[]>(INITIAL_SLA_POLICIES);
  const [categories, setCategories] =
    useState<CategoryConfig[]>(INITIAL_CATEGORIES);
  const [departments, setDepartments] =
    useState<DepartmentConfig[]>(INITIAL_DEPARTMENTS);
  const [kbArticles, setKbArticles] =
    useState<KnowledgeArticle[]>(INITIAL_KB_ARTICLES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [auditLogs, setAuditLogs] =
    useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted state safely on client after initial mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (parsed.tickets) setTickets(parsed.tickets);
          if (parsed.users) setUsers(parsed.users);
          if (parsed.slaPolicies) setSlaPolicies(parsed.slaPolicies);
          if (parsed.categories) setCategories(parsed.categories);
          if (parsed.departments) setDepartments(parsed.departments);
          if (parsed.kbArticles) setKbArticles(parsed.kbArticles);
          if (parsed.notifications) setNotifications(parsed.notifications);
          if (parsed.auditLogs) setAuditLogs(parsed.auditLogs);
          if (parsed.settings) setSettings(parsed.settings);
        }
      } catch {
        // Ignore invalid localStorage payloads
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        tickets,
        users,
        slaPolicies,
        categories,
        departments,
        kbArticles,
        notifications,
        auditLogs,
        settings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    hydrated,
    tickets,
    users,
    slaPolicies,
    categories,
    departments,
    kbArticles,
    notifications,
    auditLogs,
    settings,
  ]);

  const activeUser = useMemo(() => {
    const preferredId = DEFAULT_USER_BY_ROLE[activeRole];
    return (
      users.find((u) => u.id === preferredId) ??
      users.find((u) => u.role === activeRole) ??
      users[0]
    );
  }, [activeRole, users]);

  const appendAudit = useCallback(
    (action: string, target: string, details: string, actor?: User) => {
      const who = actor ?? activeUser;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          actorName: who.name,
          actorRole: who.role,
          action,
          target,
          details,
        },
        ...prev,
      ]);
    },
    [activeUser]
  );

  const pushNotification = useCallback(
    (
      title: string,
      message: string,
      targetRoles: UserRole[],
      ticketId?: string
    ) => {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          message,
          ticketId,
          timestamp: new Date().toISOString(),
          read: false,
          targetRoles,
        },
        ...prev,
      ]);
    },
    []
  );

  const switchRole = useCallback((role: UserRole) => {
    setActiveRole(role);
    setSelectedTicketId(null);
    setSelectedArticleId(null);
    const defaultNav = DEFAULT_NAV_BY_ROLE[role];
    setActiveNav(defaultNav);
    setPreviousNav(defaultNav);
  }, []);

  const navigate = useCallback(
    (nav: NavView, ticketId?: string | null) => {
      if (nav !== 'ticket-detail') {
        setPreviousNav(nav);
        setSelectedTicketId(ticketId ?? null);
      } else if (ticketId) {
        setSelectedTicketId(ticketId);
      }
      if (nav !== 'kb') {
        setSelectedArticleId(null);
      }
      setActiveNav(nav);
    },
    []
  );

  const openTicketDetail = useCallback(
    (ticketId: string) => {
      if (activeNav !== 'ticket-detail') {
        setPreviousNav(activeNav);
      }
      setSelectedTicketId(ticketId);
      setActiveNav('ticket-detail');
    },
    [activeNav]
  );

  const goBackFromTicket = useCallback(() => {
    setActiveNav(previousNav || DEFAULT_NAV_BY_ROLE[activeRole]);
    setSelectedTicketId(null);
  }, [previousNav, activeRole]);

  const createTicket = useCallback(
    (input: TicketFormInput, attachments: TicketAttachment[]): Ticket => {
      const nowIso = new Date().toISOString();
      const newId = generateTicketId(tickets.map((t) => t.id));
      const priority = (input.priority || 'Medium') as TicketPriority;
      const slaDeadline = calculateSlaDeadline(nowIso, priority, slaPolicies);

      const autoAssignee = settings.autoAssignEnabled
        ? pickAutoAssignEngineer(users, tickets, settings.autoAssignStrategy)
        : undefined;

      const newTicket: Ticket = {
        id: newId,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        subcategory: input.subcategory,
        deviceType: (input.deviceType || 'Laptop') as Ticket['deviceType'],
        assetTag: input.assetTag.trim() || 'UNSPECIFIED',
        priority,
        status: autoAssignee ? 'Assigned' : 'Open',
        requesterId: activeUser.id,
        requesterName: input.employeeName.trim(),
        requesterEmployeeId: input.employeeId.trim(),
        requesterDepartment: input.department,
        requesterEmail: input.email.trim(),
        requesterPhone: input.contactNumber.trim(),
        assignedEngineerId: autoAssignee?.id,
        assignedEngineerName: autoAssignee?.name,
        createdAt: nowIso,
        updatedAt: nowIso,
        assignedAt: autoAssignee ? nowIso : undefined,
        slaDeadline,
        attachments,
        messages: [],
        activities: [
          {
            id: `act-${Date.now()}-1`,
            ticketId: newId,
            actorName: input.employeeName.trim(),
            action: 'Ticket created',
            detail: `Priority ${priority} · ${input.category}`,
            timestamp: nowIso,
          },
          ...(autoAssignee
            ? [
                {
                  id: `act-${Date.now()}-2`,
                  ticketId: newId,
                  actorName: 'Auto-Routing Engine',
                  action: `Assigned to ${autoAssignee.name}`,
                  detail: `Strategy: ${settings.autoAssignStrategy}`,
                  timestamp: nowIso,
                },
              ]
            : []),
        ],
      };

      setTickets((prev) => [newTicket, ...prev]);
      appendAudit(
        'TICKET_CREATED',
        newId,
        `${input.title.trim()} (${priority})`
      );
      pushNotification(
        `New Ticket Raised · ${newId}`,
        `${input.employeeName.trim()} reported "${input.title.trim()}"`,
        ['engineer', 'admin'],
        newId
      );

      return newTicket;
    },
    [
      tickets,
      slaPolicies,
      settings.autoAssignEnabled,
      settings.autoAssignStrategy,
      users,
      activeUser.id,
      appendAudit,
      pushNotification,
    ]
  );

  const updateTicketStatus = useCallback(
    (ticketId: string, nextStatus: TicketStatus, detail?: string) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status: nextStatus,
            updatedAt: nowIso,
            resolvedAt:
              nextStatus === 'Resolved' ? t.resolvedAt ?? nowIso : t.resolvedAt,
            closedAt: nextStatus === 'Closed' ? nowIso : undefined,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: `Status updated to ${nextStatus}`,
                detail,
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit(
        'TICKET_STATUS_CHANGED',
        ticketId,
        `Changed status to ${nextStatus}`
      );
      pushNotification(
        `Ticket ${ticketId} Updated`,
        `${activeUser.name} changed status to ${nextStatus}.`,
        ['employee', 'engineer', 'admin'],
        ticketId
      );
    },
    [activeUser.name, appendAudit, pushNotification]
  );

  const updateTicketPriority = useCallback(
    (ticketId: string, priority: TicketPriority) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const newDeadline = calculateSlaDeadline(
            t.createdAt,
            priority,
            slaPolicies
          );
          return {
            ...t,
            priority,
            slaDeadline: newDeadline,
            updatedAt: nowIso,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: `Priority changed to ${priority}`,
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit(
        'TICKET_PRIORITY_CHANGED',
        ticketId,
        `Priority set to ${priority}`
      );
    },
    [slaPolicies, activeUser.name, appendAudit]
  );

  const assignTicket = useCallback(
    (ticketId: string, engineerId: string) => {
      const eng = users.find((u) => u.id === engineerId);
      if (!eng) return;
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const nextStatus: TicketStatus =
            t.status === 'Open' ? 'Assigned' : t.status;
          return {
            ...t,
            assignedEngineerId: eng.id,
            assignedEngineerName: eng.name,
            assignedAt: t.assignedAt ?? nowIso,
            status: nextStatus,
            updatedAt: nowIso,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: `Assigned to ${eng.name}`,
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit('TICKET_ASSIGNED', ticketId, `Assigned to ${eng.name}`);
      pushNotification(
        `Ticket Assigned · ${ticketId}`,
        `${ticketId} was assigned to ${eng.name}.`,
        ['employee', 'engineer', 'admin'],
        ticketId
      );
    },
    [users, activeUser.name, appendAudit, pushNotification]
  );

  const acceptTicket = useCallback(
    (ticketId: string) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            assignedEngineerId: activeUser.id,
            assignedEngineerName: activeUser.name,
            assignedAt: nowIso,
            status: 'In Progress',
            updatedAt: nowIso,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: 'Accepted & moved to In Progress',
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit(
        'TICKET_ACCEPTED',
        ticketId,
        `${activeUser.name} accepted ticket`
      );
    },
    [activeUser.id, activeUser.name, appendAudit]
  );

  const resolveTicket = useCallback(
    (
      ticketId: string,
      summary: string,
      resolutionAttachments: TicketAttachment[] = []
    ) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status: 'Resolved',
            resolvedAt: nowIso,
            updatedAt: nowIso,
            resolutionSummary: summary.trim(),
            resolutionAttachments: [
              ...(t.resolutionAttachments ?? []),
              ...resolutionAttachments,
            ],
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: 'Marked as Resolved',
                detail: summary.trim(),
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit('TICKET_RESOLVED', ticketId, summary.trim());
      pushNotification(
        `Ticket Resolved · ${ticketId}`,
        `${activeUser.name} marked ${ticketId} as resolved. Please review and rate support.`,
        ['employee', 'admin'],
        ticketId
      );
    },
    [activeUser.name, appendAudit, pushNotification]
  );

  const reopenTicket = useCallback(
    (ticketId: string, reason?: string) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status: 'Open',
            resolvedAt: undefined,
            closedAt: undefined,
            updatedAt: nowIso,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: 'Ticket Reopened',
                detail: reason?.trim() || 'Issue re-occurred for user',
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit(
        'TICKET_REOPENED',
        ticketId,
        reason?.trim() || 'Reopened for follow-up'
      );
      pushNotification(
        `Ticket Reopened · ${ticketId}`,
        `${activeUser.name} reopened ${ticketId}.`,
        ['engineer', 'admin'],
        ticketId
      );
    },
    [activeUser.name, appendAudit, pushNotification]
  );

  const submitTicketFeedback = useCallback(
    (ticketId: string, rating: number, comment?: string) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            feedbackRating: rating,
            feedbackComment: comment?.trim() || undefined,
            status: t.status === 'Resolved' ? 'Closed' : t.status,
            closedAt: t.status === 'Resolved' ? nowIso : t.closedAt,
            updatedAt: nowIso,
            activities: [
              ...t.activities,
              {
                id: `act-${Date.now()}`,
                ticketId,
                actorName: activeUser.name,
                action: `Submitted ${rating}/5 support rating`,
                detail: comment?.trim() || undefined,
                timestamp: nowIso,
              },
            ],
          };
        })
      );
      appendAudit(
        'FEEDBACK_SUBMITTED',
        ticketId,
        `Rated ${rating}/5 stars`
      );
    },
    [activeUser.name, appendAudit]
  );

  const addTicketMessage = useCallback(
    (
      ticketId: string,
      body: string,
      isInternalNote: boolean,
      attachments: TicketAttachment[] = []
    ) => {
      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            updatedAt: nowIso,
            messages: [
              ...t.messages,
              {
                id: `msg-${Date.now()}`,
                ticketId,
                authorId: activeUser.id,
                authorName: activeUser.name,
                authorRole: activeUser.role,
                authorAvatarKey: activeUser.avatarKey,
                body: body.trim(),
                isInternalNote,
                createdAt: nowIso,
                attachments,
              },
            ],
          };
        })
      );
      if (!isInternalNote) {
        pushNotification(
          `New Reply on ${ticketId}`,
          `${activeUser.name}: ${body.trim().slice(0, 72)}`,
          activeUser.role === 'employee'
            ? ['engineer', 'admin']
            : ['employee'],
          ticketId
        );
      }
    },
    [activeUser, pushNotification]
  );

  const addUser = useCallback(
    (user: Omit<User, 'id' | 'joinedAt'>) => {
      const created: User = {
        ...user,
        id: `${user.role.slice(0, 3)}-${Date.now()}`,
        joinedAt: new Date().toISOString(),
      };
      setUsers((prev) => [created, ...prev]);
      appendAudit('USER_CREATED', created.name, `Added ${created.role} account`);
    },
    [appendAudit]
  );

  const updateUser = useCallback(
    (updated: User) => {
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      appendAudit('USER_UPDATED', updated.name, `Updated user profile/role`);
    },
    [appendAudit]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' }
            : u
        )
      );
      appendAudit('USER_STATUS_TOGGLED', userId, 'Toggled account active status');
    },
    [appendAudit]
  );

  const addDepartment = useCallback(
    (dept: Omit<DepartmentConfig, 'id'>) => {
      setDepartments((prev) => [
        ...prev,
        { ...dept, id: `dept-${Date.now()}` },
      ]);
      appendAudit('DEPARTMENT_ADDED', dept.name, `Lead: ${dept.lead}`);
    },
    [appendAudit]
  );

  const addCategory = useCallback(
    (cat: Omit<CategoryConfig, 'id'>) => {
      setCategories((prev) => [...prev, { ...cat, id: `cat-${Date.now()}` }]);
      appendAudit('CATEGORY_ADDED', cat.name, 'Created issue category');
    },
    [appendAudit]
  );

  const updateCategory = useCallback(
    (cat: CategoryConfig) => {
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? cat : c)));
      appendAudit('CATEGORY_UPDATED', cat.name, 'Updated category configuration');
    },
    [appendAudit]
  );

  const toggleCategoryActive = useCallback((catId: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, active: !c.active } : c))
    );
  }, []);

  const updateSlaPolicy = useCallback(
    (policy: SLAPolicy) => {
      setSlaPolicies((prev) =>
        prev.map((p) => (p.priority === policy.priority ? policy : p))
      );
      appendAudit(
        'SLA_POLICY_UPDATED',
        policy.priority,
        `Response ${policy.responseMinutes}m / Resolution ${policy.resolutionMinutes}m`
      );
    },
    [appendAudit]
  );

  const addKbArticle = useCallback(
    (
      article: Omit<
        KnowledgeArticle,
        'id' | 'views' | 'helpfulCount' | 'notHelpfulCount' | 'updatedAt'
      >
    ) => {
      const created: KnowledgeArticle = {
        ...article,
        id: `kb-${Date.now()}`,
        views: 1,
        helpfulCount: 0,
        notHelpfulCount: 0,
        updatedAt: new Date().toISOString(),
      };
      setKbArticles((prev) => [created, ...prev]);
      appendAudit('KB_ARTICLE_PUBLISHED', created.title, created.category);
    },
    [appendAudit]
  );

  const deleteKbArticle = useCallback(
    (id: string) => {
      setKbArticles((prev) => prev.filter((a) => a.id !== id));
      appendAudit('KB_ARTICLE_REMOVED', id, 'Removed knowledge base article');
    },
    [appendAudit]
  );

  const voteKbArticle = useCallback(
    (id: string, helpful: boolean) => {
      const prevVote = kbVotedIds[id];
      if (prevVote) return;
      setKbVotedIds((prev) => ({
        ...prev,
        [id]: helpful ? 'helpful' : 'not-helpful',
      }));
      setKbArticles((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                helpfulCount: helpful ? a.helpfulCount + 1 : a.helpfulCount,
                notHelpfulCount: !helpful
                  ? a.notHelpfulCount + 1
                  : a.notHelpfulCount,
              }
            : a
        )
      );
    },
    [kbVotedIds]
  );

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      appendAudit('SETTINGS_UPDATED', 'Workspace Settings', 'Updated system configuration');
    },
    [appendAudit]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const resetDemoData = useCallback(() => {
    setTickets(INITIAL_TICKETS);
    setUsers(INITIAL_USERS);
    setSlaPolicies(INITIAL_SLA_POLICIES);
    setCategories(INITIAL_CATEGORIES);
    setDepartments(INITIAL_DEPARTMENTS);
    setKbArticles(INITIAL_KB_ARTICLES);
    setNotifications(INITIAL_NOTIFICATIONS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setSettings(INITIAL_SETTINGS);
    setKbVotedIds({});
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value: HelpdeskContextValue = {
    activeRole,
    activeUser,
    activeNav,
    previousNav,
    selectedTicketId,
    selectedArticleId,
    globalSearch,
    kbVotedIds,
    tickets,
    users,
    slaPolicies,
    categories,
    departments,
    kbArticles,
    notifications,
    auditLogs,
    settings,
    setGlobalSearch,
    setSelectedArticleId,
    switchRole,
    navigate,
    openTicketDetail,
    goBackFromTicket,
    createTicket,
    updateTicketStatus,
    updateTicketPriority,
    assignTicket,
    acceptTicket,
    resolveTicket,
    reopenTicket,
    submitTicketFeedback,
    addTicketMessage,
    addUser,
    updateUser,
    toggleUserStatus,
    addDepartment,
    addCategory,
    updateCategory,
    toggleCategoryActive,
    updateSlaPolicy,
    addKbArticle,
    deleteKbArticle,
    voteKbArticle,
    updateSettings,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };

  return (
    <HelpdeskContext.Provider value={value}>
      {children}
    </HelpdeskContext.Provider>
  );
}

export function useHelpdesk() {
  const ctx = useContext(HelpdeskContext);
  if (!ctx) {
    throw new Error('useHelpdesk must be used within a HelpdeskProvider');
  }
  return ctx;
}
