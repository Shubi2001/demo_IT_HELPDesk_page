'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { validateTicketForm } from '@/lib/helpdesk-logic';
import type {
  DeviceType,
  Ticket,
  TicketAttachment,
  TicketFormInput,
  TicketPriority,
} from '@/lib/types';
import { useHelpdesk } from './HelpdeskContext';

const DEVICE_TYPES: DeviceType[] = [
  'Laptop',
  'Desktop',
  'Printer',
  'Monitor',
  'Network',
  'Software',
  'Other',
];

const PRIORITIES: { value: TicketPriority; hint: string }[] = [
  { value: 'Low', hint: 'Standard inquiry · 48h SLA' },
  { value: 'Medium', hint: 'Workaround available · 24h SLA' },
  { value: 'High', hint: 'Blocked primary task · 8h SLA' },
  { value: 'Critical', hint: 'Work stoppage / lockout · 4h SLA' },
];

export function CreateTicketForm() {
  const {
    activeUser,
    categories,
    departments,
    createTicket,
    navigate,
    openTicketDetail,
  } = useHelpdesk();

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories]
  );

  const [form, setForm] = useState<TicketFormInput>({
    title: '',
    employeeName: activeUser.name,
    employeeId: activeUser.employeeId,
    department: activeUser.department,
    email: activeUser.email,
    contactNumber: activeUser.contactNumber,
    category: activeCategories[0]?.name ?? '',
    subcategory: activeCategories[0]?.subcategories[0] ?? '',
    deviceType: 'Laptop',
    assetTag: '',
    priority: 'Medium',
    description: '',
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof TicketFormInput, string>>
  >({});
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<Ticket | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedCategoryObj = useMemo(
    () => activeCategories.find((c) => c.name === form.category),
    [activeCategories, form.category]
  );

  const handleFieldChange = <K extends keyof TicketFormInput>(
    field: K,
    value: TicketFormInput[K]
  ) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'category') {
        const cat = activeCategories.find((c) => c.name === value);
        next.subcategory = cat?.subcategories[0] ?? '';
        if (cat) {
          next.priority = cat.defaultPriority;
        }
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    Array.from(fileList).forEach((file) => {
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setAttachments((prev) => [
            ...prev,
            {
              id,
              name: file.name,
              size: file.size,
              mimeType: file.type,
              previewUrl:
                typeof reader.result === 'string' ? reader.result : undefined,
              uploadedAt: new Date().toISOString(),
              uploadedBy: activeUser.name,
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        setAttachments((prev) => [
          ...prev,
          {
            id,
            name: file.name,
            size: file.size,
            mimeType: file.type || 'application/octet-stream',
            uploadedAt: new Date().toISOString(),
            uploadedBy: activeUser.name,
          },
        ]);
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateTicketForm(form);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    const ticket = createTicket(form, attachments);
    setCreatedTicket(ticket);
  };

  if (createdTicket) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 260,
            damping: 18,
            delay: 0.08,
          }}
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#16A34A] ring-8 ring-emerald-50/50"
        >
          <Check className="h-8 w-8 stroke-[2.5]" />
        </motion.div>

        <h1 className="mt-5 font-display text-2xl font-bold text-[#1E293B]">
          Ticket Submitted Successfully
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Your IT support request has been logged and assigned a unique tracking ID.
        </p>

        <div className="mt-6 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]/70 p-4 text-left">
          <div className="flex items-center justify-between border-b border-[#FED7AA]/70 pb-3">
            <span className="text-xs font-medium text-[#64748B]">
              Ticket ID
            </span>
            <span className="font-mono text-base font-bold text-[#EA580C]">
              {createdTicket.id}
            </span>
          </div>
          <div className="mt-3 space-y-1.5 text-xs text-[#1E293B]">
            <p>
              <span className="text-[#64748B]">Subject:</span>{' '}
              <span className="font-semibold">{createdTicket.title}</span>
            </p>
            <p>
              <span className="text-[#64748B]">Priority:</span>{' '}
              <span className="font-semibold">{createdTicket.priority}</span>
            </p>
            <p>
              <span className="text-[#64748B]">Assigned Engineer:</span>{' '}
              <span className="font-semibold">
                {createdTicket.assignedEngineerName ?? 'Queued for triage'}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => openTicketDetail(createdTicket.id)}
            className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-105"
          >
            View Ticket Details
          </button>
          <button
            type="button"
            onClick={() => navigate('emp-tickets')}
            className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#1E293B] hover:bg-slate-50"
          >
            Go to My Tickets
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('emp-dashboard')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E293B]">
            Raise New Support Ticket
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Provide clear details and screenshots so our IT engineering team can resolve your request quickly.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
      >
        {/* Ticket Summary */}
        <div>
          <label
            htmlFor="ticket-title"
            className="block text-sm font-semibold text-[#1E293B]"
          >
            Ticket Title <span className="text-[#EF4444]">*</span>
          </label>
          <input
            id="ticket-title"
            type="text"
            value={form.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            placeholder="e.g., MacBook Pro unable to connect to corporate VPN after update"
            className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1E293B] transition-all focus:outline-none focus:ring-2 ${
              errors.title
                ? 'border-[#EF4444] bg-red-50/40 focus:ring-[#EF4444]/20'
                : 'border-[#E2E8F0] bg-[#F8FAFC] focus:border-[#F97316] focus:bg-white focus:ring-[#F97316]/20'
            }`}
          />
          {errors.title && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-[#EF4444]">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>{errors.title}</span>
            </p>
          )}
        </div>

        {/* Employee Information Grid */}
        <div className="border-t border-[#E2E8F0] pt-6">
          <h2 className="font-display text-sm font-semibold text-[#1E293B]">
            Employee Information
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="emp-name"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Employee Name <span className="text-[#EF4444]">*</span>
              </label>
              <input
                id="emp-name"
                type="text"
                value={form.employeeName}
                onChange={(e) =>
                  handleFieldChange('employeeName', e.target.value)
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
              {errors.employeeName && (
                <p className="mt-1 text-xs text-[#EF4444]">
                  {errors.employeeName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-id"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Employee ID <span className="text-[#EF4444]">*</span>
              </label>
              <input
                id="emp-id"
                type="text"
                value={form.employeeId}
                onChange={(e) =>
                  handleFieldChange('employeeId', e.target.value)
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
              {errors.employeeId && (
                <p className="mt-1 text-xs text-[#EF4444]">
                  {errors.employeeId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-dept"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Department <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="emp-dept"
                value={form.department}
                onChange={(e) =>
                  handleFieldChange('department', e.target.value)
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
              {errors.department && (
                <p className="mt-1 text-xs text-[#EF4444]">
                  {errors.department}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-email"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Email Address <span className="text-[#EF4444]">*</span>
              </label>
              <input
                id="emp-email"
                type="email"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-phone"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Contact Number <span className="text-[#EF4444]">*</span>
              </label>
              <input
                id="emp-phone"
                type="tel"
                value={form.contactNumber}
                onChange={(e) =>
                  handleFieldChange('contactNumber', e.target.value)
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
              {errors.contactNumber && (
                <p className="mt-1 text-xs text-[#EF4444]">
                  {errors.contactNumber}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Technical Classification */}
        <div className="border-t border-[#E2E8F0] pt-6">
          <h2 className="font-display text-sm font-semibold text-[#1E293B]">
            Issue &amp; Device Details
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="issue-category"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Issue Category <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="issue-category"
                value={form.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              >
                <option value="">Select category</option>
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.category}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="issue-subcategory"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Subcategory <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="issue-subcategory"
                value={form.subcategory}
                onChange={(e) =>
                  handleFieldChange('subcategory', e.target.value)
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              >
                <option value="">Select subcategory</option>
                {(selectedCategoryObj?.subcategories ?? []).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
              {errors.subcategory && (
                <p className="mt-1 text-xs text-[#EF4444]">
                  {errors.subcategory}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="device-type"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Device Type <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="device-type"
                value={form.deviceType}
                onChange={(e) =>
                  handleFieldChange(
                    'deviceType',
                    e.target.value as DeviceType | ''
                  )
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              >
                <option value="">Select device type</option>
                {DEVICE_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
              {errors.deviceType && (
                <p className="mt-1 text-xs text-[#EF4444]">
                  {errors.deviceType}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="asset-tag"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Asset Tag / Device ID
              </label>
              <input
                id="asset-tag"
                type="text"
                value={form.assetTag}
                onChange={(e) => handleFieldChange('assetTag', e.target.value)}
                placeholder="e.g., MBP-SF-4410"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="issue-priority"
                className="block text-xs font-semibold text-[#1E293B]"
              >
                Issue Priority <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="issue-priority"
                value={form.priority}
                onChange={(e) =>
                  handleFieldChange(
                    'priority',
                    e.target.value as TicketPriority | ''
                  )
                }
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.value} — {p.hint}
                  </option>
                ))}
              </select>
              {errors.priority && (
                <p className="mt-1 text-xs text-[#EF4444]">{errors.priority}</p>
              )}
            </div>
          </div>
        </div>

        {/* Issue Description */}
        <div>
          <label
            htmlFor="issue-description"
            className="block text-sm font-semibold text-[#1E293B]"
          >
            Issue Description <span className="text-[#EF4444]">*</span>
          </label>
          <textarea
            id="issue-description"
            rows={5}
            value={form.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            placeholder="Describe what happened, any error codes shown, and steps you already tried..."
            className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1E293B] transition-all focus:outline-none focus:ring-2 ${
              errors.description
                ? 'border-[#EF4444] bg-red-50/40 focus:ring-[#EF4444]/20'
                : 'border-[#E2E8F0] bg-[#F8FAFC] focus:border-[#F97316] focus:bg-white focus:ring-[#F97316]/20'
            }`}
          />
          {errors.description && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-[#EF4444]">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>{errors.description}</span>
            </p>
          )}
        </div>

        {/* Drag & Drop Attachments */}
        <div>
          <span className="block text-sm font-semibold text-[#1E293B]">
            Upload Attachments (Images, PDF, Screenshots)
          </span>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`mt-2 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-[#F97316] bg-[#FFF7ED]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#FB923C]'
            }`}
          >
            <UploadCloud className="h-8 w-8 text-[#F97316]" />
            <p className="mt-2 text-sm font-medium text-[#1E293B]">
              Drag and drop screenshots or logs here
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              PNG, JPG, PDF, or TXT diagnostic logs up to 10 MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.log"
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E293B] hover:border-[#F97316] hover:text-[#EA580C]"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span>Browse Files</span>
            </button>
          </div>

          {attachments.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {att.previewUrl ? (
                      <ImageIcon className="h-4 w-4 shrink-0 text-[#F97316]" />
                    ) : (
                      <FileText className="h-4 w-4 shrink-0 text-[#64748B]" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#1E293B]">
                        {att.name}
                      </p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {Math.max(1, Math.round(att.size / 1024))} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() =>
                      setAttachments((prev) =>
                        prev.filter((item) => item.id !== att.id)
                      )
                    }
                    className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('emp-dashboard')}
            className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#1E293B] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
          >
            Submit Ticket
          </button>
        </div>
      </form>
    </div>
  );
}
