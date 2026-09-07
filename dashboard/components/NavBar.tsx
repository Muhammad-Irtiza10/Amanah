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
    <header className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[#090a0b]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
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

        {/* Navigation links */}
        <nav
          className="flex items-center gap-1 overflow-x-auto text-xs font-medium"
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
                    ? "border border-neutral-700/80 bg-neutral-800/80 text-white shadow-sm"
                    : "border border-transparent text-neutral-400 hover:border-neutral-800 hover:bg-neutral-900/60 hover:text-neutral-200"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Real system health status */}
        <div className="hidden items-center sm:flex">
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
                <span className="text-neutral-300">Amanah API · Online</span>
              </>
            ) : (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                <span className="text-amber-400/90">Amanah API · Offline</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
