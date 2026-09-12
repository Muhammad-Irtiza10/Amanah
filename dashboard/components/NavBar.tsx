"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { checkHealth } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/decisions", label: "Live Decisions" },
  { href: "/analytics", label: "Analytics" },
  { href: "/verify", label: "Verification Sandbox" },
];

const HEALTH_POLL_INTERVAL_MS = 20000;

export default function NavBar() {
  const pathname = usePathname();
  const [apiConnected, setApiConnected] = useState<boolean | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      const ok = await checkHealth();
      if (!cancelled) {
        setApiConnected(ok);
      }
    }

    poll();
    const timer = setInterval(poll, HEALTH_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);


  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10">
      <div className="mx-auto flex max-w-[1700px] items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:rounded"
            aria-label="Amanah Home"
          >
            <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-1 shadow-sm transition-all group-hover:border-cyan-400/50 group-hover:shadow-[0_0_12px_rgba(0,194,203,0.25)]">
              <Image
                src="/logo-emblem.png"
                alt="Amanah Logo"
                width={28}
                height={28}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-sm font-semibold tracking-wider text-[var(--text-primary)]">
                AMANAH
              </span>
              <span className="text-[9px] font-mono tracking-widest text-[var(--text-muted)] uppercase">
                Network Intelligence
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation links (hidden on mobile) */}
        <nav
          className="hidden md:flex items-center gap-1 text-xs font-medium"
          aria-label="Main Navigation"
        >
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 transition-all ${
                  active
                    ? "border border-[var(--border-active)] bg-[var(--surface-interactive)] text-[var(--text-primary)] shadow-sm font-medium"
                    : "border border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--surface-interactive)] hover:text-[var(--text-primary)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side: Real system health status & mobile menu toggle */}
        <div className="flex items-center gap-2.5">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-interactive)] px-2.5 py-1 text-[11px] font-mono text-[var(--text-secondary)]"
            title={
              apiConnected === true
                ? "Amanah HTTP API endpoint is responsive (GET /health)"
                : apiConnected === false
                ? "Amanah HTTP API endpoint unreachable"
                : "Checking Amanah HTTP API status…"
            }
          >
            {apiConnected === null ? (
              <>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--text-muted)]" />
                <span className="text-[var(--text-secondary)]">Connecting…</span>
              </>
            ) : apiConnected ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.85)]" />
                <span className="text-[var(--text-secondary)]">
                  <span className="hidden sm:inline">Amanah API · </span>Online
                </span>
              </>
            ) : (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                <span className="text-amber-400/90">
                  <span className="hidden sm:inline">Amanah API · </span>Offline
                </span>
              </>
            )}
          </div>

          {/* Mobile menu disclosure toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-interactive)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] md:hidden"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 4L12 12M12 4L4 12" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 5H13M3 8H13M3 11H13" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer / disclosure */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1 text-sm font-medium" aria-label="Mobile Navigation">
            {LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 transition-colors ${
                    active
                      ? "border border-[var(--border-active)] bg-[var(--surface-interactive)] text-[var(--text-primary)] font-semibold"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-interactive)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{link.label}</span>
                  {active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
