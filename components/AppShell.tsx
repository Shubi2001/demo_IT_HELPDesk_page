'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertOctagon,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderTree,
  Headphones,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  PauseCircle,
  PlusCircle,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Ticket as TicketIcon,
  UserCheck,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/helpdesk-logic';
import type { UserRole } from '@/lib/types';
import { NavView, useHelpdesk } from './HelpdeskContext';
import { UserAvatar } from './ui/Badges';

interface NavItem {
  id: NavView | 'logout';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

const ROLE_LABELS: Record<UserRole, string> = {
  employee: 'Employee',
  engineer: 'IT Engineer',
  admin: 'System Admin',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeRole,
    activeUser,
    activeNav,
    selectedTicketId,
    tickets,
    notifications,
    globalSearch,
    setGlobalSearch,
    switchRole,
    navigate,
    openTicketDetail,
    markNotificationRead,
    markAllNotificationsRead,
  } = useHelpdesk();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [logoutToast, setLogoutToast] = useState(false);

  const myTickets = useMemo(
    () => tickets.filter((t) => t.requesterId === activeUser.id),
    [tickets, activeUser.id]
  );

  const navItems: NavItem[] = useMemo(() => {
    if (activeRole === 'employee') {
      return [
        { id: 'emp-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'emp-create', label: 'Raise New Ticket', icon: PlusCircle },
        {
          id: 'emp-tickets',
          label: 'My Tickets',
          icon: TicketIcon,
          badgeCount: myTickets.length,
        },
        {
          id: 'emp-in-progress',
          label: 'In Progress',
          icon: Clock,
          badgeCount: myTickets.filter(
            (t) =>
              t.status === 'Assigned' ||
              t.status === 'In Progress' ||
              t.status === 'Pending'
          ).length,
        },
        {
          id: 'emp-resolved',
          label: 'Resolved Tickets',
          icon: CheckCircle2,
          badgeCount: myTickets.filter(
            (t) => t.status === 'Resolved' || t.status === 'Closed'
          ).length,
        },
        { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
        { id: 'profile', label: 'My Profile', icon: UserCog },
        { id: 'logout', label: 'Logout', icon: LogOut },
      ];
    }

    if (activeRole === 'engineer') {
      return [
        { id: 'eng-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        {
          id: 'eng-all',
          label: 'All Tickets',
          icon: TicketIcon,
          badgeCount: tickets.length,
        },
        {
          id: 'eng-assigned',
          label: 'My Assigned Tickets',
          icon: UserCheck,
          badgeCount: tickets.filter(
            (t) => t.assignedEngineerId === activeUser.id
          ).length,
        },
        {
          id: 'eng-unassigned',
          label: 'Unassigned Tickets',
          icon: Inbox,
          badgeCount: tickets.filter((t) => !t.assignedEngineerId).length,
        },
        {
          id: 'eng-in-progress',
          label: 'In Progress',
          icon: Clock,
          badgeCount: tickets.filter((t) => t.status === 'In Progress')
            .length,
        },
        {
          id: 'eng-pending',
          label: 'Pending Tickets',
          icon: PauseCircle,
          badgeCount: tickets.filter((t) => t.status === 'Pending').length,
        },
        {
          id: 'eng-resolved',
          label: 'Resolved Tickets',
          icon: CheckCircle2,
        },
        { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
        { id: 'eng-reports', label: 'Reports', icon: BarChart3 },
        { id: 'profile', label: 'Profile', icon: UserCog },
      ];
    }

    return [
      { id: 'adm-overview', label: 'Overview', icon: LayoutDashboard },
      {
        id: 'adm-tickets',
        label: 'All Tickets',
        icon: TicketIcon,
        badgeCount: tickets.length,
      },
      { id: 'adm-employees', label: 'Employee Management', icon: Users },
      { id: 'adm-engineers', label: 'Engineer Management', icon: Wrench },
      {
        id: 'adm-assignment',
        label: 'Ticket Assignment',
        icon: ListTodo,
        badgeCount: tickets.filter((t) => !t.assignedEngineerId).length,
      },
      { id: 'adm-departments', label: 'Departments', icon: Building2 },
      { id: 'adm-categories', label: 'Categories', icon: FolderTree },
      { id: 'adm-priorities', label: 'Priority Management', icon: AlertOctagon },
      { id: 'adm-sla', label: 'SLA Management', icon: SlidersHorizontal },
      {
        id: 'adm-kb',
        label: 'Knowledge Base Management',
        icon: BookOpen,
      },
      { id: 'adm-reports', label: 'Reports & Analytics', icon: BarChart3 },
      { id: 'adm-roles', label: 'Roles & Permissions', icon: Shield },
      { id: 'adm-settings', label: 'Settings', icon: Settings },
    ];
  }, [activeRole, activeUser.id, myTickets, tickets]);

  const roleNotifications = useMemo(
    () => notifications.filter((n) => n.targetRoles.includes(activeRole)),
    [notifications, activeRole]
  );

  const unreadCount = useMemo(
    () => roleNotifications.filter((n) => !n.read).length,
    [roleNotifications]
  );

  const searchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return tickets
      .filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.requesterName.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [globalSearch, tickets]);

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    if (item.id === 'logout') {
      setLogoutToast(true);
      setTimeout(() => setLogoutToast(false), 3200);
      navigate('emp-dashboard');
      return;
    }
    navigate(item.id);
  };

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col bg-[#1E293B] text-slate-200">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-700/70 px-4">
        <button
          type="button"
          onClick={() =>
            navigate(
              activeRole === 'employee'
                ? 'emp-dashboard'
                : activeRole === 'engineer'
                  ? 'eng-dashboard'
                  : 'adm-overview'
            )
          }
          className="flex items-center gap-2.5 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#FB923C] text-white shadow-sm">
            <Headphones className="h-5 w-5" />
          </div>
          {(!collapsed || isMobileDrawer) && (
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              OpsDesk IT
            </span>
          )}
        </button>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white lg:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Role label strip */}
      {(!collapsed || isMobileDrawer) && (
        <div className="px-4 pt-4 pb-2">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {ROLE_LABELS[activeRole]} Workspace
          </p>
        </div>
      )}

      {/* Navigation links */}
      <nav
        aria-label="Sidebar navigation"
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item)}
              title={collapsed && !isMobileDrawer ? item.label : undefined}
              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#F97316] to-[#FB923C] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400'
                  }`}
                />
                {(!collapsed || isMobileDrawer) && (
                  <span className="truncate whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </span>

              {(!collapsed || isMobileDrawer) &&
                item.badgeCount !== undefined &&
                item.badgeCount > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
            </button>
          );
        })}
      </nav>

      {/* Bottom quick user card */}
      <div className="border-t border-slate-700/70 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-800/70 p-2">
          <UserAvatar
            name={activeUser.name}
            avatarKey={activeUser.avatarKey}
            size={34}
          />
          {(!collapsed || isMobileDrawer) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {activeUser.name}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {activeUser.department}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="hidden shrink-0 lg:block"
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          {/* Left: Mobile Menu + Search */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#1E293B] hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative hidden w-full max-w-sm sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search tickets by ID, subject, or employee..."
                aria-label="Global ticket search"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#1E293B] placeholder:text-[#94A3B8] transition-all focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
              <AnimatePresence>
                {searchFocused && globalSearch.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-lg"
                  >
                    {searchMatches.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-[#64748B]">
                        No tickets matching &ldquo;{globalSearch}&rdquo;
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0]">
                        {searchMatches.map((match) => (
                          <button
                            key={match.id}
                            type="button"
                            onMouseDown={() => {
                              openTicketDetail(match.id);
                              setGlobalSearch('');
                            }}
                            className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#FFF7ED]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#1E293B]">
                                <span className="mr-2 font-mono text-[#EA580C]">
                                  {match.id}
                                </span>
                                {match.title}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                                {match.requesterName} · {match.status}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Center/Right: Role Switcher + Help + Notifications + Profile */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Compact Mobile Role Select */}
            <select
              aria-label="Switch active role"
              value={activeRole}
              onChange={(e) => switchRole(e.target.value as UserRole)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 text-xs font-semibold text-[#1E293B] focus:border-[#F97316] focus:outline-none md:hidden"
            >
              {(['employee', 'engineer', 'admin'] as UserRole[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>

            {/* Desktop Role Switcher */}
            <div
              role="group"
              aria-label="Switch active role"
              className="hidden items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1 md:flex"
            >
              {(['employee', 'engineer', 'admin'] as UserRole[]).map((role) => {
                const active = activeRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => switchRole(role)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#F97316] to-[#FB923C] text-white shadow-xs'
                        : 'text-[#64748B] hover:text-[#1E293B]'
                    }`}
                  >
                    {ROLE_LABELS[role]}
                  </button>
                );
              })}
            </div>

            {/* Help & Support */}
            <button
              type="button"
              onClick={() => navigate('kb')}
              aria-label="Open Knowledge Base and Help"
              title="Knowledge Base & Support"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED] hover:text-[#EA580C] sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED] hover:text-[#EA580C]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F97316] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, x: 12, y: 6 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    exit={{ opacity: 0, x: 12, y: 6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                      <span className="font-display text-sm font-semibold text-[#1E293B]">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#EA580C] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Mark all read</span>
                      </button>
                    </div>
                    <div className="max-h-80 divide-y divide-[#E2E8F0] overflow-y-auto">
                      {roleNotifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#64748B]">
                          All caught up.
                        </div>
                      ) : (
                        roleNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.ticketId) {
                                openTicketDetail(n.ticketId);
                              }
                            }}
                            className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[#FFF7ED]/60 ${
                              !n.read ? 'bg-[#FFF7ED]/30' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#1E293B]">
                                {n.title}
                              </p>
                              <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                                {formatRelativeTime(n.timestamp)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#64748B]">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="User profile menu"
                className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white py-1 pl-1.5 pr-2.5 transition-colors hover:border-[#FED7AA] hover:bg-[#FFF7ED]/40"
              >
                <UserAvatar
                  name={activeUser.name}
                  avatarKey={activeUser.avatarKey}
                  size={28}
                />
                <span className="hidden text-left md:block">
                  <span className="block text-xs font-semibold leading-tight text-[#1E293B]">
                    {activeUser.name}
                  </span>
                  <span className="block text-[10px] leading-tight text-[#64748B]">
                    {ROLE_LABELS[activeRole]}
                  </span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xl"
                  >
                    <div className="border-b border-[#E2E8F0] px-3 py-2.5">
                      <p className="text-xs font-semibold text-[#1E293B]">
                        {activeUser.name}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {activeUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate(
                          activeRole === 'admin' ? 'adm-settings' : 'profile'
                        );
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1E293B] hover:bg-[#FFF7ED] hover:text-[#EA580C]"
                    >
                      <UserCog className="h-4 w-4" />
                      <span>
                        {activeRole === 'admin'
                          ? 'Workspace Settings'
                          : 'My Profile'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('kb');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1E293B] hover:bg-[#FFF7ED] hover:text-[#EA580C]"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>IT Knowledge Base</span>
                    </button>
                    <div className="my-1 border-t border-[#E2E8F0]" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setLogoutToast(true);
                        setTimeout(() => setLogoutToast(false), 3200);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#EF4444] hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Logout demo toast */}
        <AnimatePresence>
          {logoutToast && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="fixed right-6 top-20 z-50 rounded-xl border border-[#FED7AA] bg-white px-4 py-3 text-xs font-medium text-[#1E293B] shadow-lg"
            >
              Demo session remains active — switch roles anytime from the top bar.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeRole}-${activeNav}-${selectedTicketId ?? ''}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
