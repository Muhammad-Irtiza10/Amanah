"use client";

import { useEffect, useRef, useState } from "react";

const VALUE_PATTERN = /^(-?\d+(?:\.\d+)?)(.*)$/;

export function CountUp({ value, duration = 1000 }: { value: string; duration?: number }) {
  const match = value.match(VALUE_PATTERN);
  const numeric = match ? parseFloat(match[1]) : null;
  const decimals = match && match[1].includes(".") ? match[1].split(".")[1].length : 0;
  const suffix = match ? match[2] : "";

  const [display, setDisplay] = useState(numeric === null ? value : (0).toFixed(decimals) + suffix);
  const startedRef = useRef(false);

  useEffect(() => {
    if (numeric === null || startedRef.current) return;
    startedRef.current = true;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(numeric.toFixed(decimals) + suffix);
      return;
    }

    // Intentionally no cleanup / cancelAnimationFrame here: in dev, React
    // Strict Mode mounts effects twice, and the phantom first cleanup would
    // cancel this rAF loop before it ever renders a frame, while the
    // startedRef guard then blocks the second invocation from restarting it
    // — leaving the display stuck at 0 forever (same failure mode as
    // EntryReveal's timers). Letting it run is safe: React 18+ treats a
    // state update on an unmounted component as a no-op.
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay((numeric * eased).toFixed(decimals) + suffix);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numeric]);

  return <>{display}</>;
}
