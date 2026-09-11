"use client";

import { useState } from "react";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";
import { TiltCard } from "./TiltCard";

export function PipelineDiagram({ steps }: { steps: { title: string; desc: string }[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <StaggerGroup
      className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-2"
      style={{ perspective: 1000 }}
    >
      {steps.map((step, i) => (
        <StaggerItem key={step.title} className="flex flex-1 items-center gap-2">
          <TiltCard
            index={i}
            hoveredIndex={hoveredIndex}
            onHover={setHoveredIndex}
            className="flex-1 bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10"
          >
            <p className="mb-1 font-mono text-[10px] tracking-widest text-[var(--text-muted)] uppercase">
              {String(i + 1).padStart(2, "0")}
            </p>
            <p className="mb-1 text-sm font-medium text-[var(--text-primary)]">{step.title}</p>
            <p className="text-xs text-[var(--text-secondary)]">{step.desc}</p>
          </TiltCard>
          {i < steps.length - 1 && (
            <span className="hidden text-[var(--text-muted)] sm:block">→</span>
          )}
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}
