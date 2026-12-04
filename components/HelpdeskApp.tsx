'use client';

import React, { useMemo } from 'react';
import { PlusCircle } from 'lucide-react';
import { AdminDashboard } from './AdminDashboard';
import { AppShell } from './AppShell';
import { CreateTicketForm } from './CreateTicketForm';
import { EmployeeDashboard } from './EmployeeDashboard';
import { EngineerDashboard } from './EngineerDashboard';
import { HelpdeskProvider, useHelpdesk } from './HelpdeskContext';
import { KnowledgeBaseView } from './KnowledgeBaseView';
import { ProfileView } from './ProfileView';
import { TicketDetailView } from './TicketDetailView';
import { TicketTable } from './ui/TicketTable';

function HelpdeskRouter() {
  const {
    activeRole,
    activeUser,
    activeNav,
    tickets,
    navigate,
    openTicketDetail,
  } = useHelpdesk();

  const myTickets = useMemo(
    () => tickets.filter((t) => t.requesterId === activeUser.id),
    [tickets, activeUser.id]
  );

  if (activeNav === 'ticket-detail') {
    return <TicketDetailView />;
  }
  if (activeNav === 'kb') {
    return <KnowledgeBaseView />;
  }
  if (activeNav === 'profile') {
    return <ProfileView />;
  }

  // Employee routes
  if (activeRole === 'employee') {
    if (activeNav === 'emp-create') {
      return <CreateTicketForm />;
    }
    if (
      activeNav === 'emp-tickets' ||
      activeNav === 'emp-in-progress' ||
      activeNav === 'emp-resolved'
    ) {
      const subset =
        activeNav === 'emp-in-progress'
          ? myTickets.filter(
              (t) =>
                t.status === 'Assigned' ||
                t.status === 'In Progress' ||
                t.status === 'Pending'
            )
          : activeNav === 'emp-resolved'
            ? myTickets.filter(
                (t) => t.status === 'Resolved' || t.status === 'Closed'
              )
            : myTickets;

      const heading =
        activeNav === 'emp-in-progress'
          ? 'Active & In Progress Tickets'
          : activeNav === 'emp-resolved'
            ? 'Resolved & Closed Tickets'
            : 'My Support Tickets';

      return (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
                {heading}
              </h1>
              <p className="mt-1 text-sm text-[#64748B]">
                Track status, assigned IT engineers, and updates across your requests.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('emp-create')}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:brightness-105"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create New Ticket</span>
            </button>
          </div>

          <TicketTable
            tickets={subset}
            mode="employee"
            onViewTicket={openTicketDetail}
            emptyTitle="No tickets in this view"
            emptyActionLabel="Raise New Ticket"
            onEmptyAction={() => navigate('emp-create')}
          />
        </div>
      );
    }
    return <EmployeeDashboard />;
  }

  // Engineer routes
  if (activeRole === 'engineer') {
    return <EngineerDashboard view={activeNav} />;
  }

  // Admin routes
  return <AdminDashboard view={activeNav} />;
}

export function HelpdeskApp() {
  return (
    <HelpdeskProvider>
      <AppShell>
        <HelpdeskRouter />
      </AppShell>
    </HelpdeskProvider>
  );
}
