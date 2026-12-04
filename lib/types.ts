export type UserRole = 'employee' | 'engineer' | 'admin';

export type TicketStatus =
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'Pending'
  | 'Resolved'
  | 'Closed';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type DeviceType =
  | 'Laptop'
  | 'Desktop'
  | 'Printer'
  | 'Monitor'
  | 'Network'
  | 'Software'
  | 'Other';

export type AvatarKey = 'maya' | 'marcus' | 'elena' | 'david' | 'initials';

export interface User {
  id: string;
  name: string;
  employeeId: string;
  email: string;
  contactNumber: string;
  department: string;
  role: UserRole;
  title: string;
  location: string;
  status: 'Active' | 'Inactive';
  avatarKey: AvatarKey;
  joinedAt: string;
  specialties?: string[];
  maxActiveTickets?: number;
}

export interface TicketAttachment {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  previewUrl?: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorAvatarKey: AvatarKey;
  body: string;
  isInternalNote: boolean;
  createdAt: string;
  attachments?: TicketAttachment[];
}

export interface TicketActivity {
  id: string;
  ticketId: string;
  actorName: string;
  action: string;
  detail?: string;
  timestamp: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  deviceType: DeviceType;
  assetTag: string;
  priority: TicketPriority;
  status: TicketStatus;
  requesterId: string;
  requesterName: string;
  requesterEmployeeId: string;
  requesterDepartment: string;
  requesterEmail: string;
  requesterPhone: string;
  assignedEngineerId?: string;
  assignedEngineerName?: string;
  createdAt: string;
  updatedAt: string;
  assignedAt?: string;
  slaDeadline: string;
  resolvedAt?: string;
  closedAt?: string;
  resolutionSummary?: string;
  resolutionAttachments?: TicketAttachment[];
  feedbackRating?: number;
  feedbackComment?: string;
  attachments: TicketAttachment[];
  messages: TicketMessage[];
  activities: TicketActivity[];
}

export interface SLAPolicy {
  priority: TicketPriority;
  responseMinutes: number;
  resolutionMinutes: number;
  escalateAfterMinutes: number;
  description: string;
}

export interface CategoryConfig {
  id: string;
  name: string;
  subcategories: string[];
  defaultPriority: TicketPriority;
  active: boolean;
}

export interface DepartmentConfig {
  id: string;
  name: string;
  lead: string;
  location: string;
  memberCount: number;
}

export interface KnowledgeStep {
  title: string;
  detail: string;
  command?: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  readTimeMinutes: number;
  views: number;
  helpfulCount: number;
  notHelpfulCount: number;
  popular: boolean;
  updatedAt: string;
  steps: KnowledgeStep[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  ticketId?: string;
  timestamp: string;
  read: boolean;
  targetRoles: UserRole[];
}

export interface AppSettings {
  organizationName: string;
  supportEmail: string;
  autoAssignEnabled: boolean;
  autoAssignStrategy: 'least-loaded' | 'round-robin';
  allowEmployeeReopen: boolean;
  requireResolutionSummary: boolean;
  slaBreachAlerts: boolean;
  emailDigestEnabled: boolean;
  workingHours: string;
}

export interface TicketFormInput {
  title: string;
  employeeName: string;
  employeeId: string;
  department: string;
  email: string;
  contactNumber: string;
  category: string;
  subcategory: string;
  deviceType: DeviceType | '';
  assetTag: string;
  priority: TicketPriority | '';
  description: string;
}

export interface TicketFilterOptions {
  search?: string;
  status?: TicketStatus | 'All';
  priority?: TicketPriority | 'All';
  category?: string;
  dateRange?: 'all' | 'today' | '7d' | '30d';
  sortBy?: 'createdAt' | 'updatedAt' | 'priority' | 'slaDeadline' | 'status';
  sortDirection?: 'asc' | 'desc';
}
