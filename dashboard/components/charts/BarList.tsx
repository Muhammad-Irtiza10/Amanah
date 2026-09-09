"use client";

import { useState } from "react";

export interface BarRow {
  label: string;
  value: number;
  color: string;
}

export function BarList({
  rows,
  formatValue = (v: number) => String(v),
}: {
  rows: BarRow[];
  formatValue?: (v: number) => string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...rows.map((r) => r.value), 1);

  if (rows.length === 0) {
    return <p className="font-mono text-sm text-[var(--text-muted)]">No data yet.</p>;
  }

  return (
    <div className="space-y-3">
      {rows.map((row, i) => {
        const pct = (row.value / max) * 100;
        const dimmed = hovered !== null && hovered !== i;
        return (
          <div
            key={row.label}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <div className="mb-1 flex items-baseline justify-between text-sm">
              <span className="font-mono text-[var(--text-secondary)]">{row.label}</span>
              <span
                className="font-mono tabular-nums text-[var(--text-primary)] transition-opacity"
                style={{ opacity: dimmed ? 0.5 : 1 }}
              >
                {formatValue(row.value)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-interactive)]">
              <div
                className="h-2 rounded-full transition-all"
                style={{
                  width: `${pct}%`,
                  backgroundColor: row.color,
                  opacity: dimmed ? 0.55 : 1,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
