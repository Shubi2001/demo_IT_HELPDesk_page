'use client';

import React, { useState } from 'react';
import { Building2, Check, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { useHelpdesk } from './HelpdeskContext';
import { UserAvatar } from './ui/Badges';

export function ProfileView() {
  const { activeUser, updateUser } = useHelpdesk();
  const [phone, setPhone] = useState(activeUser.contactNumber);
  const [location, setLocation] = useState(activeUser.location);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({
      ...activeUser,
      contactNumber: phone.trim() || activeUser.contactNumber,
      location: location.trim() || activeUser.location,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B]">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Account identity, contact details, and workspace assignment.
        </p>
      </div>

      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-col items-start gap-5 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-center">
          <UserAvatar
            name={activeUser.name}
            avatarKey={activeUser.avatarKey}
            size={72}
          />
          <div>
            <h2 className="font-display text-xl font-bold text-[#1E293B]">
              {activeUser.name}
            </h2>
            <p className="mt-0.5 text-sm text-[#64748B]">
              {activeUser.title} · {activeUser.department}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#EA580C]">
                <Shield className="h-3.5 w-3.5" />
                {activeUser.employeeId}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {activeUser.email}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1E293B]">
                <Phone className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Contact Number</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1E293B]">
                <MapPin className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Office / Location</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1E293B]">
                <Building2 className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Department</span>
              </label>
              <input
                type="text"
                disabled
                value={activeUser.department}
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-slate-100 px-3 py-2 text-sm text-[#64748B]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              {saved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                  <Check className="h-3.5 w-3.5" />
                  <span>Profile updated</span>
                </span>
              )}
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
            >
              Save Changes
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
