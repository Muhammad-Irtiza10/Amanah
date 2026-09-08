"use client";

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
    <header className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[#090a0b]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:rounded"
            aria-label="Amanah Home"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-mono text-sm font-bold shadow-sm transition-colors group-hover:border-emerald-400">
              A
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-sm font-semibold tracking-wider text-neutral-100">
                AMANAH
              </span>
              <span className="text-[9px] font-mono tracking-widest text-neutral-400 uppercase">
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
                    ? "border border-neutral-700/80 bg-neutral-800/80 text-white shadow-sm font-medium"
                    : "border border-transparent text-neutral-400 hover:border-neutral-800 hover:bg-neutral-900/60 hover:text-neutral-200"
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
            className="flex items-center gap-2 rounded-full border border-neutral-800/80 bg-neutral-900/60 px-2.5 py-1 text-[11px] font-mono text-neutral-400"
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
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neutral-500" />
                <span className="text-neutral-400">Connecting…</span>
              </>
            ) : apiConnected ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" />
                <span className="text-neutral-300">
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
            className="flex h-8 w-8 items-center justify-center rounded border border-neutral-800 bg-neutral-900/80 text-neutral-400 transition-colors hover:text-white md:hidden"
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
        <div className="border-t border-[var(--border-subtle)] bg-[#090a0b]/98 px-4 py-3 md:hidden">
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
                      ? "border border-neutral-700/80 bg-neutral-800/80 text-white font-semibold"
                      : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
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
