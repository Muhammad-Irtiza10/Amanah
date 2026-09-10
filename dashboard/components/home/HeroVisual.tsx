"use client";

import { useEffect, useRef, useState } from "react";

const NODES = [
  { x: 8, y: 20 }, { x: 22, y: 55 }, { x: 40, y: 15 }, { x: 58, y: 60 },
  { x: 72, y: 25 }, { x: 88, y: 50 }, { x: 15, y: 80 }, { x: 50, y: 85 },
  { x: 80, y: 78 }, { x: 95, y: 18 },
];
const LINES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [3, 7], [5, 8], [4, 9],
];

function HeroNodes() {
  return (
    <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {LINES.map(([a, b], i) => (
        <line
          key={i}
          x1={NODES[a].x}
          y1={NODES[a].y}
          x2={NODES[b].x}
          y2={NODES[b].y}
          stroke="rgba(16,185,129,0.18)"
          strokeWidth={0.15}
        />
      ))}
      {NODES.map((n, i) => (
        <circle
          key={i}
          cx={n.x}
          cy={n.y}
          r={0.6}
          fill="rgba(52,211,153,0.6)"
          style={{ animation: `pulse-node 3.2s ease-in-out ${i * 0.25}s infinite` }}
        />
      ))}
    </svg>
  );
}

export function HeroVisual({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 30 });
  const [scrollT, setScrollT] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const t = Math.min(Math.max(-rect.top / (rect.height * 0.8), 0), 1);
        setScrollT(t);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <section ref={ref} onMouseMove={handleMouseMove} className={`relative overflow-hidden ${className ?? ""}`}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          transform: `scale(${1 + scrollT * 0.35}) translateY(${scrollT * -40}px)`,
          opacity: 1 - scrollT * 0.9,
        }}
      >
        <HeroNodes />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(480px circle at ${spot.x}% ${spot.y}%, rgba(16,185,129,0.16), transparent 65%)`,
        }}
      />

      <div
        className="relative"
        style={{
          opacity: 1 - scrollT * 1.4,
          transform: `translateY(${scrollT * -24}px)`,
        }}
      >
        {children}
      </div>
    </section>
  );
}
