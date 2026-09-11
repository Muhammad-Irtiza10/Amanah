"use client";

import { useState } from "react";

const MAX_TILT = 9;

export function TiltCard({
  index,
  hoveredIndex,
  onHover,
  className,
  children,
}: {
  index: number;
  hoveredIndex: number | null;
  onHover: (i: number | null) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const isActive = hoveredIndex === index;
  const isDimmed = hoveredIndex !== null && !isActive;

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({ rx: (0.5 - py) * MAX_TILT, ry: (px - 0.5) * MAX_TILT });
    setSpot({ x: px * 100, y: py * 100 });
  };

  return (
    <div
      onMouseEnter={() => onHover(index)}
      onMouseMove={handleMove}
      onMouseLeave={() => {
        onHover(null);
        setTilt({ rx: 0, ry: 0 });
      }}
      className={`relative rounded-lg border p-4 transition-[transform,opacity,border-color,box-shadow] duration-200 ease-out ${className ?? ""}`}
      style={{
        transform: `perspective(700px) rotateX(${isActive ? tilt.rx : 0}deg) rotateY(${isActive ? tilt.ry : 0}deg) scale(${isActive ? 1.045 : 1})`,
        opacity: isDimmed ? 0.45 : 1,
        borderColor: isActive ? "var(--decision-approve)" : "var(--border-subtle)",
        boxShadow: isActive
          ? "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 0 1px rgba(16,185,129,0.4), 0 0 32px rgba(16,185,129,0.35), 0 18px 36px -10px rgba(0,0,0,0.6)"
          : "none",
      }}
    >
      {isActive && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-lg"
          style={{
            background: `radial-gradient(220px circle at ${spot.x}% ${spot.y}%, rgba(52,211,153,0.28), transparent 70%)`,
          }}
        />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
