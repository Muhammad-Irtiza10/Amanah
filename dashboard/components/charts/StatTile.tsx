import { CountUp } from "@/components/motion/CountUp";

type Tone = "neutral" | "good" | "warn" | "critical";

const TONE_ACCENT: Record<Tone, string> = {
  neutral: "var(--border-elevated)",
  good: "var(--decision-approve)",
  warn: "var(--decision-step-up)",
  critical: "var(--decision-block)",
};

const TONE_GLOW: Record<Tone, string> = {
  neutral: "rgba(255,255,255,0.2)",
  good: "rgba(16,185,129,0.5)",
  warn: "rgba(224,163,41,0.5)",
  critical: "rgba(226,87,76,0.5)",
};

export function StatTile({
  label,
  value,
  tone = "neutral",
  animate = true,
}: {
  label: string;
  value: string;
  tone?: Tone;
  animate?: boolean;
}) {
  return (
    <div
      className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] hover:border-[var(--tile-accent)] hover:bg-[var(--surface-interactive)] hover:shadow-[0_0_36px_var(--tile-glow)] active:scale-[1.01]"
      style={
        {
          borderTopColor: TONE_ACCENT[tone],
          borderTopWidth: "2px",
          "--tile-accent": TONE_ACCENT[tone],
          "--tile-glow": TONE_GLOW[tone],
        } as React.CSSProperties
      }
    >
      <p className="font-mono text-[11px] tracking-wide text-[var(--text-muted)] uppercase">
        {label}
      </p>
      <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
        {animate ? <CountUp value={value} /> : value}
      </p>
    </div>
  );
}
