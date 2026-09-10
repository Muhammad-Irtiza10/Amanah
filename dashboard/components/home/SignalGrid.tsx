"use client";

import { useState } from "react";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";
import { TiltCard } from "./TiltCard";

export function SignalGrid({ signals }: { signals: { name: string; desc: string }[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <StaggerGroup className="grid gap-4 sm:grid-cols-2" style={{ perspective: 1000 }}>
      {signals.map((s, i) => (
        <StaggerItem key={s.name}>
          <TiltCard index={i} hoveredIndex={hoveredIndex} onHover={setHoveredIndex}>
            <p className="mb-1 text-sm font-medium text-[var(--text-primary)]">{s.name}</p>
            <p className="text-xs text-[var(--text-muted)]">{s.desc}</p>
          </TiltCard>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}
