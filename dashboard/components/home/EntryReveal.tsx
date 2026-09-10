"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SESSION_KEY = "amanah-intro-played";

export function EntryReveal() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadyPlayed = sessionStorage.getItem(SESSION_KEY);
    if (reduced || alreadyPlayed) return;

    // Intentionally no cleanup here: in dev, React Strict Mode mounts effects
    // twice and would clear these timers after the first (phantom) run, while
    // the second run sees SESSION_KEY already set and skips scheduling new
    // ones — leaving the overlay stuck forever. Letting the timers run
    // uncleared is safe since setting state after unmount is a no-op in React 18+.
    sessionStorage.setItem(SESSION_KEY, "1");
    setVisible(true);
    setTimeout(() => setFading(true), 1700);
    setTimeout(() => setVisible(false), 2200);
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--background)] transition-opacity duration-500"
      style={{ opacity: fading ? 0 : 1 }}
    >
      <div
        className="opacity-0"
        style={{ animation: "entry-star-in 1.1s cubic-bezier(0.16,1,0.3,1) forwards" }}
      >
        <Image
          src="/eight_point_star.png"
          alt=""
          width={96}
          height={96}
          priority
          className="drop-shadow-[0_0_34px_rgba(192,154,46,0.55)]"
        />
      </div>
      <div
        className="mt-5 font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)] opacity-0 sm:text-3xl"
        style={{ animation: "entry-word-in 0.8s cubic-bezier(0.16,1,0.3,1) 0.6s forwards" }}
      >
        AMANAH
      </div>
    </div>
  );
}
