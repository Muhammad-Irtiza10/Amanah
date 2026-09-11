"use client";

import { useEffect, useRef, useState } from "react";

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
          background: `radial-gradient(520px circle at ${spot.x}% ${spot.y}%, rgba(16,185,129,0.24), rgba(224,163,41,0.06) 45%, transparent 68%)`,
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
