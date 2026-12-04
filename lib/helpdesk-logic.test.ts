import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSlaDeadline,
  canTransitionStatus,
  computeDashboardMetrics,
  filterAndSortTickets,
  generateTicketId,
  getSlaStatus,
  getVisibleMessages,
  paginateItems,
  pickAutoAssignEngineer,
  validateTicketForm,
} from './helpdesk-logic';
import type { SLAPolicy, Ticket, TicketFormInput, TicketMessage, User } from './types';

const POLICIES: SLAPolicy[] = [
  { priority: 'Critical', responseMinutes: 15, resolutionMinutes: 240, escalateAfterMinutes: 120, description: 'P1' },
  { priority: 'High', responseMinutes: 30, resolutionMinutes: 480, escalateAfterMinutes: 240, description: 'P2' },
  { priority: 'Medium', responseMinutes: 120, resolutionMinutes: 1440, escalateAfterMinutes: 720, description: 'P3' },
  { priority: 'Low', responseMinutes: 240, resolutionMinutes: 2880, escalateAfterMinutes: 1440, description: 'P4' },
];

const SAMPLE_USERS: User[] = [
  {
    id: 'eng-1',
    name: 'Marcus Chen',
    employeeId: 'IT-102',
    email: 'marcus@opsdesk.io',
    contactNumber: '555-0102',
    department: 'IT Infrastructure',
    role: 'engineer',
    title: 'Senior Support Engineer',
    location: 'HQ Floor 3',
    status: 'Active',
    avatarKey: 'marcus',
    joinedAt: '2024-01-10T09:00:00.000Z',
  },
  {
    id: 'eng-2',
    name: 'David Park',
    employeeId: 'IT-104',
    email: 'david@opsdesk.io',
    contactNumber: '555-0104',
    department: 'Network Operations',
    role: 'engineer',
    title: 'Network Support Specialist',
    location: 'HQ Floor 3',
    status: 'Active',
    avatarKey: 'david',
    joinedAt: '2024-05-12T09:00:00.000Z',
  },
];

function makeTicket(overrides: Partial<Ticket>): Ticket {
  return {
    id: 'INC-2041',
    title: 'Laptop VPN fails on startup',
    description: 'Cannot connect to corporate VPN after OS update.',
    category: 'Network & VPN',
    subcategory: 'VPN Client',
    deviceType: 'Laptop',
    assetTag: 'MBP-4410',
    priority: 'High',
    status: 'Open',
    requesterId: 'emp-1',
    requesterName: 'Maya Patel',
    requesterEmployeeId: 'EMP-201',
    requesterDepartment: 'Product Design',
    requesterEmail: 'maya@opsdesk.io',
    requesterPhone: '555-0199',
    createdAt: '2026-12-03T08:00:00.000Z',
    updatedAt: '2026-12-03T08:00:00.000Z',
    slaDeadline: '2026-12-03T16:00:00.000Z',
    attachments: [],
    messages: [],
    activities: [],
    ...overrides,
  };
}

test('generateTicketId creates unique incrementing INC IDs', () => {
  assert.equal(generateTicketId([]), 'INC-2041');
  assert.equal(generateTicketId(['INC-2041', 'INC-2045']), 'INC-2046');
});

test('validateTicketForm rejects incomplete inputs and accepts valid submissions', () => {
  const invalid: TicketFormInput = {
    title: 'Hi',
    employeeName: '',
    employeeId: '',
    department: '',
    email: 'bad-email',
    contactNumber: '12',
    category: '',
    subcategory: '',
    deviceType: '',
    assetTag: '',
    priority: '',
    description: 'short',
  };
  const resInvalid = validateTicketForm(invalid);
  assert.equal(resInvalid.isValid, false);
  assert.ok(resInvalid.errors.title);
  assert.ok(resInvalid.errors.email);
  assert.ok(resInvalid.errors.description);

  const valid: TicketFormInput = {
    title: 'MacBook Pro display flickering on external dock',
    employeeName: 'Maya Patel',
    employeeId: 'EMP-201',
    department: 'Product Design',
    email: 'maya.patel@company.com',
    contactNumber: '+1 415-555-0192',
    category: 'Hardware & Devices',
    subcategory: 'Display / Monitor',
    deviceType: 'Laptop',
    assetTag: 'ASSET-9012',
    priority: 'High',
    description: 'External 4K monitor flickers continuously every 10 seconds when connected via USB-C.',
  };
  const resValid = validateTicketForm(valid);
  assert.equal(resValid.isValid, true);
  assert.deepEqual(resValid.errors, {});
});

test('calculateSlaDeadline and getSlaStatus accurately compute deadlines and breaches', () => {
  const deadline = calculateSlaDeadline('2026-12-03T08:00:00.000Z', 'Critical', POLICIES);
  assert.equal(deadline, '2026-12-03T12:00:00.000Z');

  const onTrack = getSlaStatus(deadline, 'In Progress', '2026-12-03T09:00:00.000Z');
  assert.equal(onTrack.state, 'on-track');
  assert.equal(onTrack.minutesRemaining, 180);

  const atRisk = getSlaStatus(deadline, 'In Progress', '2026-12-03T11:00:00.000Z');
  assert.equal(atRisk.state, 'at-risk');

  const breached = getSlaStatus(deadline, 'Open', '2026-12-03T13:30:00.000Z');
  assert.equal(breached.state, 'breached');
  assert.equal(breached.label, '1h 30m overdue');

  const met = getSlaStatus(deadline, 'Resolved', '2026-12-03T15:00:00.000Z');
  assert.equal(met.state, 'met');
});

test('filterAndSortTickets and paginateItems handle search, filtering, and page slicing', () => {
  const tickets = [
    makeTicket({ id: 'INC-2041', priority: 'Low', status: 'Open', category: 'Printers & Peripherals', subcategory: 'Jam', title: 'Printer paper jam on Floor 2', description: 'Paper stuck in tray 2.' }),
    makeTicket({ id: 'INC-2042', priority: 'Critical', status: 'In Progress', category: 'Network & VPN', title: 'VPN outage for Design team' }),
    makeTicket({ id: 'INC-2043', priority: 'High', status: 'Resolved', category: 'Email & Collaboration', subcategory: 'Calendar', title: 'Outlook calendar sync issue', description: 'Calendar invites delayed.' }),
  ];

  const searched = filterAndSortTickets(tickets, { search: 'VPN' });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'INC-2042');

  const sortedByPriority = filterAndSortTickets(tickets, {
    sortBy: 'priority',
    sortDirection: 'desc',
  });
  assert.deepEqual(
    sortedByPriority.map((t) => t.id),
    ['INC-2042', 'INC-2043', 'INC-2041']
  );

  const page2 = paginateItems(sortedByPriority, 2, 2);
  assert.equal(page2.items.length, 1);
  assert.equal(page2.totalPages, 2);
  assert.equal(page2.items[0].id, 'INC-2041');
});

test('pickAutoAssignEngineer selects the least-loaded active engineer', () => {
  const tickets = [
    makeTicket({ id: 'INC-2041', status: 'In Progress', assignedEngineerId: 'eng-1' }),
    makeTicket({ id: 'INC-2042', status: 'Assigned', assignedEngineerId: 'eng-1' }),
    makeTicket({ id: 'INC-2043', status: 'Resolved', assignedEngineerId: 'eng-2' }),
  ];
  const picked = pickAutoAssignEngineer(SAMPLE_USERS, tickets, 'least-loaded');
  assert.equal(picked?.id, 'eng-2');
});

test('getVisibleMessages hides internal notes from employees and exposes them to IT staff', () => {
  const messages: TicketMessage[] = [
    {
      id: 'm1',
      ticketId: 'INC-2041',
      authorId: 'emp-1',
      authorName: 'Maya Patel',
      authorRole: 'employee',
      authorAvatarKey: 'maya',
      body: 'Screen still flickering',
      isInternalNote: false,
      createdAt: '2026-12-03T09:00:00.000Z',
    },
    {
      id: 'm2',
      ticketId: 'INC-2041',
      authorId: 'eng-1',
      authorName: 'Marcus Chen',
      authorRole: 'engineer',
      authorAvatarKey: 'marcus',
      body: 'Internal: check Thunderbolt firmware version before replacing dock.',
      isInternalNote: true,
      createdAt: '2026-12-03T09:15:00.000Z',
    },
  ];

  assert.equal(getVisibleMessages(messages, 'employee').length, 1);
  assert.equal(getVisibleMessages(messages, 'engineer').length, 2);
  assert.equal(getVisibleMessages(messages, 'admin').length, 2);
});

test('canTransitionStatus enforces role permissions and computeDashboardMetrics aggregates accurately', () => {
  assert.equal(canTransitionStatus('Resolved', 'Open', 'employee'), true);
  assert.equal(canTransitionStatus('Open', 'Resolved', 'employee'), false);
  assert.equal(canTransitionStatus('Open', 'Resolved', 'engineer'), true);

  const metrics = computeDashboardMetrics(
    [
      makeTicket({
        id: 'INC-2041',
        status: 'Open',
        slaDeadline: '2026-12-03T09:00:00.000Z',
      }),
      makeTicket({
        id: 'INC-2042',
        status: 'Resolved',
        createdAt: '2026-12-03T06:00:00.000Z',
        resolvedAt: '2026-12-03T10:00:00.000Z',
        slaDeadline: '2026-12-03T14:00:00.000Z',
      }),
    ],
    '2026-12-03T11:00:00.000Z'
  );

  assert.equal(metrics.total, 2);
  assert.equal(metrics.open, 1);
  assert.equal(metrics.resolved, 1);
  assert.equal(metrics.resolvedToday, 1);
  assert.equal(metrics.overdue, 1);
  assert.equal(metrics.avgResolutionHours, 4);
  assert.equal(metrics.slaComplianceRate, 50);
});
