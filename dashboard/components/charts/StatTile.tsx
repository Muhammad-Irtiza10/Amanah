type Tone = "neutral" | "good" | "warn" | "critical";

const TONE_ACCENT: Record<Tone, string> = {
  neutral: "var(--border-elevated)",
  good: "var(--decision-approve)",
  warn: "var(--decision-step-up)",
  critical: "var(--decision-block)",
};

export function StatTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: Tone;
}) {
  return (
    <div
      className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4 transition-colors hover:border-[var(--border-elevated)]"
      style={{ borderTopColor: TONE_ACCENT[tone], borderTopWidth: "2px" }}
    >
      <p className="font-mono text-[11px] tracking-wide text-[var(--text-muted)] uppercase">
        {label}
      </p>
      <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
        {value}
      </p>
    </div>
  );
}
