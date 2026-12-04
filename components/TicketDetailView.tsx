'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Send,
  Star,
  UserCheck,
} from 'lucide-react';
import {
  TICKET_TIMELINE_STEPS,
  formatRelativeTime,
  getTimelineStageIndex,
  getVisibleMessages,
} from '@/lib/helpdesk-logic';
import type {
  TicketAttachment,
  TicketPriority,
  TicketStatus,
} from '@/lib/types';
import { useHelpdesk } from './HelpdeskContext';
import { PriorityBadge, SlaBadge, StatusBadge, UserAvatar } from './ui/Badges';
import { Modal } from './ui/Modal';

const TIMELINE_LABELS = [
  'Ticket Created',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export function TicketDetailView() {
  const {
    activeRole,
    activeUser,
    selectedTicketId,
    tickets,
    users,
    settings,
    goBackFromTicket,
    acceptTicket,
    assignTicket,
    updateTicketPriority,
    updateTicketStatus,
    resolveTicket,
    reopenTicket,
    submitTicketFeedback,
    addTicketMessage,
  } = useHelpdesk();

  const ticket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? tickets[0],
    [tickets, selectedTicketId]
  );

  const engineers = useMemo(
    () => users.filter((u) => u.role === 'engineer' && u.status === 'Active'),
    [users]
  );

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [replyAttachments, setReplyAttachments] = useState<TicketAttachment[]>(
    []
  );
  const replyFileRef = useRef<HTMLInputElement>(null);

  // Resolution modal state
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [resolutionError, setResolutionError] = useState('');
  const [resolutionFiles, setResolutionFiles] = useState<TicketAttachment[]>(
    []
  );
  const resFileRef = useRef<HTMLInputElement>(null);

  // Feedback state
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  if (!ticket) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="text-sm text-[#64748B]">Ticket not found.</p>
        <button
          type="button"
          onClick={goBackFromTicket}
          className="mt-4 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Queue
        </button>
      </div>
    );
  }

  const visibleMessages = getVisibleMessages(ticket.messages, activeRole);
  const activeStageIndex = getTimelineStageIndex(ticket.status);
  const progressPct = (activeStageIndex / (TICKET_TIMELINE_STEPS.length - 1)) * 100;

  const isStaff = activeRole === 'engineer' || activeRole === 'admin';
  const isResolvedOrClosed =
    ticket.status === 'Resolved' || ticket.status === 'Closed';

  const handleAttachReplyFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((f) => {
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (f.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setReplyAttachments((prev) => [
            ...prev,
            {
              id,
              name: f.name,
              size: f.size,
              mimeType: f.type,
              previewUrl:
                typeof reader.result === 'string' ? reader.result : undefined,
              uploadedAt: new Date().toISOString(),
              uploadedBy: activeUser.name,
            },
          ]);
        };
        reader.readAsDataURL(f);
      } else {
        setReplyAttachments((prev) => [
          ...prev,
          {
            id,
            name: f.name,
            size: f.size,
            mimeType: f.type || 'application/octet-stream',
            uploadedAt: new Date().toISOString(),
            uploadedBy: activeUser.name,
          },
        ]);
      }
    });
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() && replyAttachments.length === 0) return;
    addTicketMessage(
      ticket.id,
      replyText.trim() || 'Attached diagnostic files.',
      isStaff ? isInternalNote : false,
      replyAttachments
    );
    setReplyText('');
    setReplyAttachments([]);
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (settings.requireResolutionSummary && !resolutionSummary.trim()) {
      setResolutionError('Please enter a brief resolution summary.');
      return;
    }
    resolveTicket(
      ticket.id,
      resolutionSummary.trim() || 'Issue verified resolved.',
      resolutionFiles
    );
    setResolveModalOpen(false);
    setResolutionSummary('');
    setResolutionFiles([]);
    setResolutionError('');
  };

  return (
    <div className="space-y-6">
      {/* Top Back & Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            onClick={goBackFromTicket}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tickets</span>
          </button>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-[#EA580C]">
              {ticket.id}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <SlaBadge slaDeadline={ticket.slaDeadline} status={ticket.status} />
          </div>

          <h1 className="mt-2 font-display text-xl font-bold text-[#1E293B] sm:text-2xl">
            {ticket.title}
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Created {new Date(ticket.createdAt).toLocaleString()} · Updated{' '}
            {formatRelativeTime(ticket.updatedAt)} · {ticket.category} /{' '}
            {ticket.subcategory}
          </p>
        </div>

        {/* Quick Top Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {isStaff &&
            ticket.assignedEngineerId !== activeUser.id &&
            !isResolvedOrClosed && (
              <button
                type="button"
                onClick={() => acceptTicket(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2 text-xs font-semibold text-[#EA580C] hover:bg-[#FFEDD5]"
              >
                <UserCheck className="h-4 w-4" />
                <span>Accept Ticket</span>
              </button>
            )}

          {isStaff && !isResolvedOrClosed && (
            <button
              type="button"
              onClick={() => setResolveModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark as Resolved</span>
            </button>
          )}

          {isResolvedOrClosed &&
            (isStaff || settings.allowEmployeeReopen) && (
              <button
                type="button"
                onClick={() => reopenTicket(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#F97316] hover:text-[#EA580C]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reopen Ticket</span>
              </button>
            )}
        </div>
      </div>

      {/* Animated Progress Timeline */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="relative">
          <div className="absolute left-4 right-4 top-4 hidden h-1 rounded-full bg-slate-100 sm:block">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#FB923C]"
            />
          </div>

          <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-5">
            {TIMELINE_LABELS.map((label, idx) => {
              const completed = idx <= activeStageIndex;
              const isCurrent = idx === activeStageIndex;
              return (
                <div
                  key={label}
                  className="flex items-center gap-2.5 sm:flex-col sm:text-center"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                      completed
                        ? 'border-[#F97316] bg-[#F97316] text-white shadow-xs'
                        : 'border-[#E2E8F0] bg-white text-[#94A3B8]'
                    } ${isCurrent ? 'ring-4 ring-[#FFF7ED]' : ''}`}
                  >
                    {completed ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      completed ? 'text-[#1E293B]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Description, Resolution, Conversation */}
        <div className="space-y-6 lg:col-span-2">
          {/* Issue Description */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Issue Description
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#334155]">
              {ticket.description}
            </p>

            {ticket.attachments.length > 0 && (
              <div className="mt-5 border-t border-[#E2E8F0] pt-4">
                <p className="text-xs font-semibold text-[#64748B]">
                  Attachments ({ticket.attachments.length})
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {ticket.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#1E293B]"
                    >
                      {att.previewUrl ? (
                        <Image
                          src={att.previewUrl}
                          alt={att.name}
                          width={32}
                          height={32}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 rounded object-cover"
                        />
                      ) : (
                        <FileText className="h-4 w-4 text-[#F97316]" />
                      )}
                      <div>
                        <p className="font-medium">{att.name}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {Math.max(1, Math.round(att.size / 1024))} KB
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Resolution Summary & Employee Feedback */}
          {isResolvedOrClosed && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-xs">
              <div className="flex items-center gap-2 text-[#16A34A]">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="font-display text-sm font-semibold text-[#1E293B]">
                  Resolution Summary
                </h2>
              </div>
              <p className="mt-2 text-sm text-[#334155]">
                {ticket.resolutionSummary ??
                  'Marked as resolved by IT Support Engineering.'}
              </p>

              {ticket.resolutionAttachments &&
                ticket.resolutionAttachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ticket.resolutionAttachments.map((att) => (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#16A34A]" />
                        <span>{att.name}</span>
                      </span>
                    ))}
                  </div>
                )}

              {/* Employee Support Rating */}
              {activeRole === 'employee' && !ticket.feedbackRating && (
                <div className="mt-5 border-t border-emerald-200 pt-4">
                  <h3 className="text-xs font-semibold text-[#1E293B]">
                    Rate IT Support Experience
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="rounded p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= rating
                              ? 'fill-[#F97316] text-[#F97316]'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Optional feedback for the engineer..."
                      className="flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#1E293B] focus:border-[#F97316] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        submitTicketFeedback(ticket.id, rating, feedbackComment)
                      }
                      className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:brightness-105"
                    >
                      Submit Feedback &amp; Close
                    </button>
                  </div>
                </div>
              )}

              {ticket.feedbackRating && (
                <div className="mt-4 flex items-center gap-2 border-t border-emerald-200 pt-3 text-xs text-[#1E293B]">
                  <span className="font-semibold">Employee Rating:</span>
                  <span className="inline-flex items-center gap-0.5 text-[#F97316]">
                    {Array.from({ length: ticket.feedbackRating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-[#F97316]" />
                    ))}
                  </span>
                  {ticket.feedbackComment && (
                    <span className="text-[#64748B]">
                      &ldquo;{ticket.feedbackComment}&rdquo;
                    </span>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Conversation Thread */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#F97316]" />
                <h2 className="font-display text-sm font-semibold text-[#1E293B]">
                  Conversation &amp; Updates
                </h2>
              </div>
              <span className="text-xs text-[#64748B] tabular-nums">
                {visibleMessages.length} message
                {visibleMessages.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {visibleMessages.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#64748B]">
                  No replies yet. Send a message below to coordinate on this ticket.
                </p>
              ) : (
                visibleMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-4 ${
                      msg.isInternalNote
                        ? 'border-amber-200 bg-amber-50/70'
                        : msg.authorRole === 'employee'
                          ? 'border-[#E2E8F0] bg-[#F8FAFC]'
                          : 'border-[#FED7AA] bg-[#FFF7ED]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          name={msg.authorName}
                          avatarKey={msg.authorAvatarKey}
                          size={30}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#1E293B]">
                              {msg.authorName}
                            </span>
                            <span className="text-[11px] text-[#64748B]">
                              {msg.authorRole === 'employee'
                                ? 'Employee'
                                : 'IT Staff'}
                            </span>
                            {msg.isInternalNote && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                <Lock className="h-2.5 w-2.5" />
                                <span>Internal IT Note</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2.5 whitespace-pre-line text-sm text-[#1E293B]">
                      {msg.body}
                    </p>

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {msg.attachments.map((att) => (
                          <div
                            key={att.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs text-[#1E293B]"
                          >
                            <Paperclip className="h-3 w-3 text-[#F97316]" />
                            <span>{att.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Reply Composer */}
            <form
              onSubmit={handleSendReply}
              className="mt-5 border-t border-[#E2E8F0] pt-4"
            >
              {isStaff && (
                <div className="mb-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsInternalNote(false)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      !isInternalNote
                        ? 'bg-[#FFF7ED] text-[#EA580C] ring-1 ring-[#FED7AA]'
                        : 'text-[#64748B] hover:bg-slate-100'
                    }`}
                  >
                    Public Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsInternalNote(true)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isInternalNote
                        ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                        : 'text-[#64748B] hover:bg-slate-100'
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    <span>Internal Note (IT Only)</span>
                  </button>
                </div>
              )}

              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={
                  isInternalNote
                    ? 'Add an internal troubleshooting note visible only to IT Engineers and Admins...'
                    : 'Write a reply to the conversation...'
                }
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 ${
                  isInternalNote
                    ? 'border-amber-300 bg-amber-50/40 focus:ring-amber-400/20'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] focus:border-[#F97316] focus:bg-white focus:ring-[#F97316]/20'
                }`}
              />

              {replyAttachments.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {replyAttachments.map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-slate-50 px-2.5 py-1 text-xs"
                    >
                      <Paperclip className="h-3 w-3 text-[#F97316]" />
                      <span>{a.name}</span>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <input
                    ref={replyFileRef}
                    type="file"
                    multiple
                    onChange={(e) => handleAttachReplyFiles(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => replyFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] hover:border-[#F97316] hover:text-[#EA580C]"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Attach File</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={!replyText.trim() && replyAttachments.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isInternalNote ? 'Save Internal Note' : 'Send Reply'}</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Ticket Metadata & Staff Controls */}
        <div className="space-y-6">
          {isStaff && (
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <h2 className="font-display text-sm font-semibold text-[#1E293B]">
                IT Management Controls
              </h2>
              <div className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="ctrl-status"
                    className="block text-xs font-medium text-[#64748B]"
                  >
                    Ticket Status
                  </label>
                  <select
                    id="ctrl-status"
                    value={ticket.status}
                    onChange={(e) => {
                      const next = e.target.value as TicketStatus;
                      if (next === 'Resolved') {
                        setResolveModalOpen(true);
                      } else {
                        updateTicketStatus(ticket.id, next);
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#1E293B] focus:border-[#F97316] focus:outline-none"
                  >
                    {(
                      [
                        'Open',
                        'Assigned',
                        'In Progress',
                        'Pending',
                        'Resolved',
                        'Closed',
                      ] as TicketStatus[]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ctrl-priority"
                    className="block text-xs font-medium text-[#64748B]"
                  >
                    Priority Level
                  </label>
                  <select
                    id="ctrl-priority"
                    value={ticket.priority}
                    onChange={(e) =>
                      updateTicketPriority(
                        ticket.id,
                        e.target.value as TicketPriority
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#1E293B] focus:border-[#F97316] focus:outline-none"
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

                <div>
                  <label
                    htmlFor="ctrl-assign"
                    className="block text-xs font-medium text-[#64748B]"
                  >
                    Assigned Support Engineer
                  </label>
                  <select
                    id="ctrl-assign"
                    value={ticket.assignedEngineerId ?? ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        assignTicket(ticket.id, e.target.value);
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#1E293B] focus:border-[#F97316] focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {engineers.map((eng) => (
                      <option key={eng.id} value={eng.id}>
                        {eng.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          )}

          {/* Employee & Device Metadata */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              Ticket Details
            </h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Employee</dt>
                <dd className="text-right font-semibold text-[#1E293B]">
                  {ticket.requesterName}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Employee ID</dt>
                <dd className="font-mono font-medium text-[#1E293B]">
                  {ticket.requesterEmployeeId}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Department</dt>
                <dd className="text-right font-medium text-[#1E293B]">
                  {ticket.requesterDepartment}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Contact</dt>
                <dd className="text-right font-medium text-[#1E293B]">
                  {ticket.requesterPhone}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Assigned Engineer</dt>
                <dd className="text-right font-semibold text-[#1E293B]">
                  {ticket.assignedEngineerName ?? 'Awaiting assignment'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Device Type</dt>
                <dd className="font-medium text-[#1E293B]">
                  {ticket.deviceType}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#64748B]">Asset Tag</dt>
                <dd className="font-mono font-medium text-[#1E293B]">
                  {ticket.assetTag}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">SLA Target</dt>
                <dd className="text-right font-mono font-medium text-[#1E293B] tabular-nums">
                  {new Date(ticket.slaDeadline).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </dd>
              </div>
            </dl>
          </section>

          {/* Audit Activity Log */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-semibold text-[#1E293B]">
              History
            </h2>
            <div className="mt-3 space-y-3">
              {ticket.activities.length === 0 ? (
                <p className="text-xs text-[#64748B]">Ticket logged in system.</p>
              ) : (
                ticket.activities.map((a) => (
                  <div
                    key={a.id}
                    className="border-b border-[#E2E8F0] pb-2.5 text-xs last:border-b-0 last:pb-0"
                  >
                    <p className="font-semibold text-[#1E293B]">{a.action}</p>
                    <p className="mt-0.5 text-[#64748B]">
                      {a.actorName} · {formatRelativeTime(a.timestamp)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Resolution Modal */}
      <Modal
        open={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        title={`Resolve ${ticket.id}`}
        subtitle="Provide a clear summary of the root cause and fix for the employee."
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="res-summary"
              className="block text-xs font-semibold text-[#1E293B]"
            >
              Resolution Summary <span className="text-[#EF4444]">*</span>
            </label>
            <textarea
              id="res-summary"
              rows={4}
              value={resolutionSummary}
              onChange={(e) => {
                setResolutionSummary(e.target.value);
                setResolutionError('');
              }}
              placeholder="Explain what resolved the issue (e.g., replaced Thunderbolt dock and updated firmware)..."
              className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none"
            />
            {resolutionError && (
              <p className="mt-1 text-xs text-[#EF4444]">{resolutionError}</p>
            )}
          </div>

          <div>
            <input
              ref={resFileRef}
              type="file"
              multiple
              onChange={(e) => {
                const files = e.target.files;
                if (!files) return;
                setResolutionFiles((prev) => [
                  ...prev,
                  ...Array.from(files).map((f) => ({
                    id: `res-${Date.now()}-${f.name}`,
                    name: f.name,
                    size: f.size,
                    mimeType: f.type,
                    uploadedAt: new Date().toISOString(),
                    uploadedBy: activeUser.name,
                  })),
                ]);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => resFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#1E293B] hover:border-[#F97316]"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span>Attach Resolution Files</span>
            </button>
            {resolutionFiles.length > 0 && (
              <p className="mt-2 text-xs text-[#64748B]">
                {resolutionFiles.map((f) => f.name).join(', ')}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setResolveModalOpen(false)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
            >
              Confirm Resolution
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
