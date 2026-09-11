import Link from "next/link";
import { StatTile } from "@/components/charts/StatTile";
import { AgentCore } from "@/components/home/AgentCore";
import { EntryReveal } from "@/components/home/EntryReveal";
import { HeroVisual } from "@/components/home/HeroVisual";
import { PipelineDiagram } from "@/components/home/PipelineDiagram";
import { SignalGrid } from "@/components/home/SignalGrid";
import { FadeIn } from "@/components/motion/FadeIn";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";
import { summaryStats } from "@/lib/analytics";
import { fetchTransactions } from "@/lib/api";

const SIGNALS = [
  { name: "SIM Swap", desc: "Was the SIM recently swapped?" },
  { name: "Number Verification", desc: "Does the number match the active SIM?" },
  { name: "Device Swap", desc: "Was the physical device recently swapped?" },
  { name: "Roaming Status", desc: "Is the device roaming internationally?" },
  { name: "Reachability", desc: "Is the device reachable right now?" },
];

const PIPELINE = [
  { title: "Transaction", desc: "A transfer request comes in" },
  { title: "LangGraph agent", desc: "Groq/Gemini decide which signals matter" },
  { title: "5 Nokia CAMARA APIs", desc: "Live telecom-network signals" },
  { title: "Two-branch ML engine", desc: "Stacking ensemble + autoencoder" },
  { title: "Decision", desc: "Approve / step-up / block, explained" },
];

export default async function LandingPage() {
  const transactions = await fetchTransactions(500).catch(() => []);
  const stats = summaryStats(transactions);

  return (
    <main>
      <EntryReveal />

      {/* Hero */}
      <HeroVisual className="mx-auto max-w-[1600px] px-4 pt-16 pb-12 text-center">
        <StaggerGroup>
          <StaggerItem className="mb-5 flex justify-center">
            <AgentCore
              size={92}
              readoutLabel={stats.total > 0 ? "Decisions today" : undefined}
              readoutValue={stats.total > 0 ? String(stats.total) : undefined}
            />
          </StaggerItem>
          <StaggerItem className="mb-4 flex items-center justify-center gap-2 font-mono text-xs tracking-widest text-emerald-400 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.85)]" />
            MENA Ignite 2026 · Secure Fintech &amp; Anti-Fraud
          </StaggerItem>
          <StaggerItem>
            <h1 className="text-glow-emerald text-balance font-mono text-5xl font-bold tracking-tight text-[var(--text-primary)] sm:text-6xl">
              AMANAH
            </h1>
          </StaggerItem>
          <StaggerItem>
            <p className="mx-auto mt-5 mb-8 max-w-2xl text-lg text-[var(--text-secondary)]">
              An AI agent that sits between a bank transaction and approval — reading live
              telecom-network signals, not just transaction history, to catch SIM-swap fraud
              before pilgrims and remittance senders lose their money.
            </p>
          </StaggerItem>
          <StaggerItem className="flex items-center justify-center gap-4">
            <Link
              href="/decisions"
              className="rounded-md bg-emerald-600 px-7 py-3.5 text-base font-semibold text-white shadow-[0_0_28px_rgba(16,185,129,0.35)] transition-all hover:bg-emerald-500 hover:shadow-[0_0_36px_rgba(16,185,129,0.5)] active:scale-[0.98]"
            >
              See live decisions
            </Link>
            <Link
              href="/verify"
              className="rounded-md px-4 py-2 text-sm font-medium text-[var(--text-secondary)] underline decoration-[var(--border-elevated)] underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
            >
              Try the demo
            </Link>
          </StaggerItem>

          {/* Live proof strip */}
          {stats.total > 0 && (
            <StaggerItem className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatTile label="Decisions logged" value={String(stats.total)} />
              <StatTile
                label="Block rate"
                value={`${(stats.blockRate * 100).toFixed(0)}%`}
                tone="critical"
              />
              <StatTile
                label="Step-up rate"
                value={`${(stats.stepUpRate * 100).toFixed(0)}%`}
                tone="warn"
              />
              <StatTile label="Avg risk score" value={stats.avgRiskScore.toFixed(2)} />
            </StaggerItem>
          )}
        </StaggerGroup>
      </HeroVisual>
      <div className="pb-4" />

      {/* The problem */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 backdrop-blur-xl ring-1 ring-inset ring-white/10">
        <FadeIn className="mx-auto max-w-[1600px] px-4 py-14">
          <h2 className="mb-3 text-xl font-semibold text-[var(--text-primary)]">The problem</h2>
          <p className="max-w-2xl text-[var(--text-secondary)]">
            Pilgrims and remittance senders in MENA are disproportionately targeted by
            SIM-swap fraud while roaming — an attacker swaps the victim&apos;s SIM, then
            drains their account before anyone notices. Traditional fraud systems only see
            transaction history: amount, time, beneficiary. They never see what&apos;s
            happening on the phone network itself, which is exactly where this fraud starts.
          </p>
        </FadeIn>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-[1600px] px-4 py-14">
        <FadeIn>
          <h2 className="mb-8 text-xl font-semibold text-[var(--text-primary)]">How it works</h2>
        </FadeIn>
        <PipelineDiagram steps={PIPELINE} />
      </section>

      {/* The 5 signals */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 backdrop-blur-xl ring-1 ring-inset ring-white/10">
        <div className="mx-auto max-w-[1600px] px-4 py-14">
          <FadeIn>
            <h2 className="mb-1 text-xl font-semibold text-[var(--text-primary)]">
              Five live CAMARA signals
            </h2>
            <p className="mb-8 text-sm text-[var(--text-muted)]">
              More than most teams use — via Nokia Network-as-Code
            </p>
          </FadeIn>
          <SignalGrid signals={SIGNALS} />
        </div>
      </section>

      {/* Differentiators */}
      <section className="mx-auto max-w-[1600px] px-4 py-14">
        <FadeIn>
          <h2 className="mb-8 text-xl font-semibold text-[var(--text-primary)]">
            Why it&apos;s not a black box
          </h2>
        </FadeIn>
        <StaggerGroup className="grid gap-6 sm:grid-cols-2">
          <StaggerItem>
            <p className="mb-1 text-sm font-medium text-emerald-400">Two ML branches, not one</p>
            <p className="text-sm text-[var(--text-secondary)]">
              A supervised stacking ensemble (XGBoost + Random Forest + MLP) catches known
              fraud patterns; an unsupervised autoencoder catches novel fraud the ensemble
              has never seen — by how badly it reconstructs the transaction.
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="mb-1 text-sm font-medium text-emerald-400">Every decision is explained</p>
            <p className="text-sm text-[var(--text-secondary)]">
              SHAP attributions for the ensemble, per-feature reconstruction error for the
              autoencoder — visible on every transaction, not just in a report.
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="mb-1 text-sm font-medium text-emerald-400">An AI agent decides, not a form</p>
            <p className="text-sm text-[var(--text-secondary)]">
              LangGraph, backed by Groq (with a Gemini fallback), decides which of the 5
              signals are worth checking per transaction — a small transfer to a known
              beneficiary needs less scrutiny than a large one to someone new.
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="mb-1 text-sm font-medium text-emerald-400">Degrades gracefully</p>
            <p className="text-sm text-[var(--text-secondary)]">
              Cached fallback responses mean a sandbox rate limit or network hiccup never
              takes the system down — live in production, live in this demo.
            </p>
          </StaggerItem>
        </StaggerGroup>
      </section>
    </main>
  );
}
