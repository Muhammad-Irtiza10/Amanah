"use client";

import { useState } from "react";
import type { DailyBucket } from "@/lib/analytics";
import { CHART_INK, STATUS_COLORS } from "@/lib/chartColors";

const SERIES: { key: "approve" | "step-up" | "block"; label: string }[] = [
  { key: "approve", label: "Approve" },
  { key: "step-up", label: "Step-up" },
  { key: "block", label: "Block" },
];

const WIDTH = 640;
const HEIGHT = 220;
const PADDING_LEFT = 28;
const PADDING_BOTTOM = 22;
const PADDING_TOP = 12;
const GAP = 2;

export function DailyTrendChart({ data }: { data: DailyBucket[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxTotal = Math.max(...data.map((d) => d.approve + d["step-up"] + d.block), 1);
  const plotWidth = WIDTH - PADDING_LEFT;
  const plotHeight = HEIGHT - PADDING_BOTTOM - PADDING_TOP;
  const barSlot = data.length > 0 ? plotWidth / data.length : plotWidth;
  const barWidth = Math.min(barSlot - 6, 24);
  const labelStride = Math.max(Math.ceil(data.length / 7), 1);

  const yTicks = [0, Math.round(maxTotal / 2), maxTotal];

  if (data.length === 0) {
    return <p className="font-mono text-sm text-[var(--text-muted)]">No data yet.</p>;
  }

  return (
    <div className="relative">
      <div className="mb-3 flex items-center gap-4 font-mono text-xs">
        {SERIES.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: STATUS_COLORS[s.key] }} />
            <span className="text-[var(--text-secondary)]">{s.label}</span>
          </div>
        ))}
      </div>

      <svg width="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="overflow-visible">
        {yTicks.map((t) => {
          const y = PADDING_TOP + plotHeight - (t / maxTotal) * plotHeight;
          return (
            <g key={t}>
              <line
                x1={PADDING_LEFT}
                x2={WIDTH}
                y1={y}
                y2={y}
                stroke={CHART_INK.gridline}
                strokeWidth={1}
              />
              <text x={0} y={y + 4} fontSize={10} fill={CHART_INK.muted}>
                {t}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const x = PADDING_LEFT + i * barSlot + (barSlot - barWidth) / 2;
          const isHovered = hoveredIndex === i;
          let yCursor = PADDING_TOP + plotHeight;

          const segments = SERIES.map((s) => {
            const value = d[s.key];
            const rawHeight = (value / maxTotal) * plotHeight;
            const segTop = yCursor - rawHeight;
            const rectHeight = Math.max(rawHeight - GAP, 0);
            const el =
              value > 0 ? (
                <rect
                  key={s.key}
                  x={x}
                  y={segTop + GAP / 2}
                  width={barWidth}
                  height={rectHeight}
                  rx={2}
                  fill={STATUS_COLORS[s.key]}
                />
              ) : null;
            yCursor = segTop;
            return el;
          });

          return (
            <g
              key={d.date}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{ opacity: hoveredIndex === null || isHovered ? 1 : 0.5 }}
            >
              <rect x={x - 3} y={PADDING_TOP} width={barWidth + 6} height={plotHeight} fill="transparent" />
              {segments}
              {i % labelStride === 0 && (
                <text x={x + barWidth / 2} y={HEIGHT - 6} fontSize={10} textAnchor="middle" fill={CHART_INK.muted}>
                  {d.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hoveredIndex !== null && (
        <div className="pointer-events-none absolute top-0 right-0 rounded-md border border-[var(--border-elevated)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 px-3 py-2 font-mono text-xs shadow-lg">
          <p className="mb-1 font-medium text-[var(--text-primary)]">{data[hoveredIndex].date}</p>
          {SERIES.map((s) => (
            <p key={s.key} className="flex items-center gap-1.5 tabular-nums text-[var(--text-secondary)]">
              <span className="h-1.5 w-3 rounded-sm" style={{ backgroundColor: STATUS_COLORS[s.key] }} />
              {s.label}: <span className="text-[var(--text-primary)]">{data[hoveredIndex][s.key]}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
