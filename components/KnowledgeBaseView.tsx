'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  KeyRound,
  Laptop,
  Mail,
  Monitor,
  PackageCheck,
  Printer,
  Search,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Wifi,
} from 'lucide-react';
import { useHelpdesk } from './HelpdeskContext';

const KB_CATEGORIES = [
  { name: 'All Categories', icon: BookOpen },
  { name: 'Laptop Troubleshooting', icon: Laptop },
  { name: 'Desktop Issues', icon: Monitor },
  { name: 'Network & Wi-Fi', icon: Wifi },
  { name: 'Printer Issues', icon: Printer },
  { name: 'Email Problems', icon: Mail },
  { name: 'Software Installation', icon: PackageCheck },
  { name: 'Password & Login', icon: KeyRound },
  { name: 'VPN Support', icon: ShieldCheck },
];

export function KnowledgeBaseView() {
  const {
    activeRole,
    kbArticles,
    selectedArticleId,
    setSelectedArticleId,
    voteKbArticle,
    kbVotedIds,
    navigate,
  } = useHelpdesk();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const selectedArticle = useMemo(
    () => kbArticles.find((a) => a.id === selectedArticleId) ?? null,
    [kbArticles, selectedArticleId]
  );

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kbArticles.filter((a) => {
      if (
        selectedCategory !== 'All Categories' &&
        a.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [kbArticles, search, selectedCategory]);

  const popularArticles = useMemo(
    () => kbArticles.filter((a) => a.popular).slice(0, 3),
    [kbArticles]
  );

  if (selectedArticle) {
    const userVote = kbVotedIds[selectedArticle.id];

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setSelectedArticleId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Knowledge Base</span>
        </button>

        <article className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#EA580C]">
              {selectedArticle.category}
            </span>
            <span>·</span>
            <span className="tabular-nums">
              {selectedArticle.readTimeMinutes} min read
            </span>
            <span>·</span>
            <span className="tabular-nums">{selectedArticle.views} views</span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold text-[#1E293B]">
            {selectedArticle.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
            {selectedArticle.summary}
          </p>

          <div className="mt-8 space-y-5">
            {selectedArticle.steps.map((step, index) => (
              <div
                key={index}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F97316] font-mono text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-sm font-semibold text-[#1E293B]">
                      {step.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#334155]">
                      {step.detail}
                    </p>
                    {step.command && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#1E293B] px-3 py-2 text-xs text-slate-100">
                        <code className="overflow-x-auto font-mono">
                          {step.command}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(step.command!);
                            setCopiedCmd(step.command!);
                            setTimeout(() => setCopiedCmd(null), 2000);
                          }}
                          aria-label="Copy command"
                          className="shrink-0 rounded p-1 text-slate-300 hover:bg-slate-700 hover:text-white"
                        >
                          {copiedCmd === step.command ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Helpful / Not Helpful Feedback */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#1E293B]">
                Was this troubleshooting guide helpful?
              </p>
              <p className="text-xs text-[#64748B] tabular-nums">
                {selectedArticle.helpfulCount} employees found this helpful
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={Boolean(userVote)}
                onClick={() => voteKbArticle(selectedArticle.id, true)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  userVote === 'helpful'
                    ? 'border-emerald-300 bg-emerald-50 text-[#16A34A]'
                    : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-[#16A34A] hover:text-[#16A34A]'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>Helpful ({selectedArticle.helpfulCount})</span>
              </button>
              <button
                type="button"
                disabled={Boolean(userVote)}
                onClick={() => voteKbArticle(selectedArticle.id, false)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  userVote === 'not-helpful'
                    ? 'border-red-300 bg-red-50 text-[#EF4444]'
                    : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#EF4444] hover:text-[#EF4444]'
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span>Not Helpful ({selectedArticle.notHelpfulCount})</span>
              </button>
            </div>
          </div>

          {activeRole === 'employee' && (
            <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#1E293B]">
                  Issue still persisting after trying these steps?
                </p>
                <p className="text-xs text-[#64748B]">
                  Submit a support ticket and an IT engineer will assist you directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('emp-create')}
                className="shrink-0 rounded-xl bg-gradient-to-r from-[#F97316] to-[#FB923C] px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                Raise Support Ticket
              </button>
            </div>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Hero */}
      <div className="rounded-2xl border border-[#FED7AA] bg-gradient-to-br from-[#FFF7ED] via-white to-white p-6 shadow-xs sm:p-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E293B] sm:text-3xl">
            IT Self-Service Knowledge Base
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Step-by-step troubleshooting guides for hardware, VPN, email, printers, and account access.
          </p>
          <div className="relative mt-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guides (e.g., VPN, Okta MFA, dual monitor, BitLocker)..."
              aria-label="Search knowledge base articles"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white py-3 pl-10 pr-4 text-sm text-[#1E293B] shadow-xs focus:border-[#F97316] focus:outline-none focus:ring-2 focus:ring-[#F97316]/20"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Grid */}
      <div className="flex flex-wrap gap-2">
        {KB_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = selectedCategory === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-[#F97316] bg-[#FFF7ED] text-[#EA580C]'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#FED7AA] hover:text-[#1E293B]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Popular Guides Spotlight */}
      {!search && selectedCategory === 'All Categories' && (
        <section className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[#1E293B]">
            Popular Troubleshooting Guides
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {popularArticles.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedArticleId(art.id)}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#FED7AA] hover:shadow-sm"
              >
                <div>
                  <span className="text-xs font-semibold text-[#EA580C]">
                    {art.category}
                  </span>
                  <h3 className="mt-1.5 font-display text-sm font-bold text-[#1E293B]">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#64748B]">
                    {art.summary}
                  </p>
                </div>
                <p className="mt-4 text-[11px] font-medium text-[#64748B] tabular-nums">
                  {art.readTimeMinutes} min read · {art.helpfulCount} helpful
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* All Filtered Guides */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#1E293B]">
            {selectedCategory === 'All Categories'
              ? 'All Knowledge Articles'
              : selectedCategory}
          </h2>
          <span className="text-xs text-[#64748B] tabular-nums">
            {filteredArticles.length} guide
            {filteredArticles.length === 1 ? '' : 's'}
          </span>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
            <p className="text-sm font-semibold text-[#1E293B]">
              No matching articles found
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try searching a broader keyword or clearing the category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('All Categories');
              }}
              className="mt-4 rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
            >
              Reset Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredArticles.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedArticleId(art.id)}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition-colors hover:border-[#F97316]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#EA580C]">
                      {art.category}
                    </span>
                    <span className="tabular-nums">
                      {art.steps.length} steps · {art.readTimeMinutes} min
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#1E293B]">
                    {art.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#64748B]">{art.summary}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-[11px] text-[#64748B] tabular-nums">
                  <span>{art.views} views</span>
                  <span>{art.helpfulCount} found helpful</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
