"use client";

import { useState } from "react";
import { GemGlyph } from "./GemGlyph";

/**
 * Presentation wrapper for the polyhedron: a specular sheen sweeping across
 * the facets, a cursor-reactive 3D tilt, a warm contact pool beneath it and a
 * faded reflection — so it reads as a lit object sitting in space rather than
 * a flat icon pasted onto the page.
 */
export function GemShowpiece({ size = 260 }: { size?: number }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ rx: (0.5 - py) * 16, ry: (px - 0.5) * 20 });
  };

  return (
    <div
      className="relative"
      style={{ perspective: 900 }}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      {/* Warm pool of light on the "floor" beneath it */}
      <div
        aria-hidden
        className="absolute left-1/2 rounded-[50%]"
        style={{
          width: size * 0.95,
          height: size * 0.2,
          bottom: -size * 0.1,
          transform: "translateX(-50%)",
          background:
            "radial-gradient(ellipse, rgba(255,214,136,0.45) 0%, rgba(224,163,41,0.2) 42%, transparent 72%)",
          filter: "blur(16px)",
        }}
      />

      <div
        className="relative transition-transform duration-200 ease-out"
        style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
      >
        {/* Sheen is rendered inside the SVG, clipped to the facets themselves */}
        <GemGlyph size={size} idPrefix="gem-main" sheen />
      </div>
    </div>
  );
}
