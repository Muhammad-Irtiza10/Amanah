"use client";

import { useState } from "react";
import DecisionFeed from "@/components/DecisionFeed";
import type { Decision } from "@/lib/api";

export default function DecisionsPage() {
  const [filterDecision, setFilterDecision] = useState<Decision | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [feedStats, setFeedStats] = useState({
    totalLoaded: 0,
    blocked: 0,
    stepUp: 0,
    approved: 0,
    escalated: 0,
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header Section */}
      <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <h1 className="font-mono text-xl font-bold tracking-tight text-neutral-100 sm:text-2xl">
                Live Decisions · Fraud Operations
              </h1>
            </div>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              Real-time transaction stream with automated network intelligence and dual-engine risk routing.
            </p>
          </div>

          {/* Quick Context Chips */}
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-neutral-300">
              Decision Audit Feed
            </span>
          </div>
        </div>

        {/* Slice Summary Counter Chips (Truthful: applies to loaded records) */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5">
            <span className="block text-[10px] font-mono text-neutral-500 uppercase">
              Current Feed Slice
            </span>
            <span className="font-mono text-base font-bold text-neutral-200">
              {feedStats.totalLoaded} loaded
            </span>
          </div>

          <div className="rounded-lg border border-red-500/25 bg-red-500/10 p-2.5">
            <span className="block text-[10px] font-mono text-red-300 uppercase">
              Blocked in Feed
            </span>
            <span className="font-mono text-base font-bold text-red-400">
              {feedStats.blocked}
            </span>
          </div>

          <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-2.5">
            <span className="block text-[10px] font-mono text-amber-300 uppercase">
              Step-Up in Feed
            </span>
            <span className="font-mono text-base font-bold text-amber-400">
              {feedStats.stepUp}
            </span>
          </div>

          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5">
            <span className="block text-[10px] font-mono text-emerald-300 uppercase">
              Approved in Feed
            </span>
            <span className="font-mono text-base font-bold text-emerald-400">
              {feedStats.approved}
            </span>
          </div>

          <div className="rounded-lg border border-teal-500/25 bg-teal-500/10 p-2.5">
            <span className="block text-[10px] font-mono text-teal-300 uppercase">
              Policy Escalated
            </span>
            <span className="font-mono text-base font-bold text-teal-400">
              {feedStats.escalated}
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="my-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Decision Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter decisions">
          {(
            [
              { id: "all", label: "All Decisions" },
              { id: "block", label: "Block" },
              { id: "step-up", label: "Step-Up" },
              { id: "approve", label: "Approve" },
            ] as const
          ).map((tab) => {
            const isActive = filterDecision === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterDecision(tab.id)}
                role="tab"
                aria-selected={isActive}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-all ${
                  isActive
                    ? "border border-neutral-600 bg-neutral-800 text-white shadow-sm"
                    : "border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search phone or audit ID..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1.5 font-mono text-xs text-neutral-200 placeholder-neutral-500 transition-colors focus:border-emerald-500/50 focus:outline-none"
            aria-label="Filter transactions by phone or audit ID"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-500 hover:text-neutral-300"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Real-time Decision Feed */}
      <DecisionFeed
        filterDecision={filterDecision}
        searchQuery={searchQuery}
        onStatsUpdate={setFeedStats}
      />
    </main>
  );
}
