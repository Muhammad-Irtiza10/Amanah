"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { SunShafts } from "./SunShafts";

/**
 * Pinned hero stage.
 *
 * A tall wrapper provides a dedicated scroll range; the visible hero is a
 * sticky child pinned to the top of the viewport for that whole range, so the
 * door animation plays over a controlled distance instead of the hero simply
 * scrolling away. scrollYProgress is scoped to the wrapper (not the document),
 * so nothing outside this component is affected by it.
 */
export function HeroDoorStage({
  children,
  rangeVh = 280,
}: {
  children: React.ReactNode;
  rangeVh?: number;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  });

  // 0 = top of page, door wide open, sunlight at full strength
  // 1 = end of the pinned range, doors shut, light gone
  //
  // Panels finish shutting at 0.9 so the closed state is held briefly before
  // the pin releases, rather than the last sliver closing as the page moves on.
  const topPanelY = useTransform(scrollYProgress, [0, 0.9], ["-102%", "0%"]);
  const bottomPanelY = useTransform(scrollYProgress, [0, 0.9], ["102%", "0%"]);
  const panelTilt = useTransform(scrollYProgress, [0, 0.9], [14, 0]);
  const bottomTilt = useTransform(panelTilt, (v) => -v);

  const lightOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const lightDrift = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const skyOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.4]);

  // The nameplate only appears once the doors have essentially met, so the
  // shut state reads as an inscribed door rather than a blank panel.
  const nameOpacity = useTransform(scrollYProgress, [0.74, 0.95], [0, 1]);
  const nameRise = useTransform(scrollYProgress, [0.74, 0.95], [14, 0]);

  return (
    <div ref={wrapperRef} className="relative" style={{ height: `${rangeVh}vh` }}>
      <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
        {/* What lies beyond the doorway: warm horizon high up, a faint green
            cast low down suggesting greenery outside. Built in CSS so it stays
            in the Desert Night range instead of fighting it like a photo would. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: skyOpacity,
            background: `
              radial-gradient(ellipse 130% 75% at 21% -5%, rgba(255,206,120,0.42) 0%, rgba(214,150,60,0.2) 34%, transparent 64%),
              linear-gradient(172deg, rgba(150,205,165,0.14) 0%, rgba(38,92,74,0.12) 46%, transparent 74%)
            `,
          }}
        />

        {/* Angled sunlight streaming through */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ opacity: lightOpacity, y: lightDrift, mixBlendMode: "screen" }}
        >
          <SunShafts />
        </motion.div>

        {/* Glass panel holding the logo + wordmark, frosting the light behind it */}
        <motion.div
          className="relative z-10 mx-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-8 py-10 text-center ring-1 ring-white/10 ring-inset backdrop-blur-2xl sm:px-14 sm:py-12 [@media(max-height:820px)]:py-6"
          style={{
            opacity: contentOpacity,
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.1), 0 0 90px -20px rgba(224,163,41,0.35), 0 40px 80px -40px rgba(0,0,0,0.85)",
          }}
        >
          {children}
        </motion.div>

        {/* Door panels, in front of everything, closing vertically — the top
            panel drops down and the bottom panel rises to meet it at the
            horizontal centre line. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20"
          style={{ perspective: 1600 }}
        >
          <motion.div
            className="absolute top-0 left-0 h-1/2 w-full"
            style={{
              y: topPanelY,
              rotateX: panelTilt,
              transformOrigin: "center top",
              background:
                "linear-gradient(190deg, #030d0a 0%, #0a2a21 55%, #124436 88%, #1c6b53 100%)",
              borderBottom: "2px solid #e0a329",
              boxShadow: "0 8px 40px -6px rgba(0,0,0,0.75), inset 0 -14px 28px -12px rgba(0,0,0,0.85)",
            }}
          />
          <motion.div
            className="absolute bottom-0 left-0 h-1/2 w-full"
            style={{
              y: bottomPanelY,
              rotateX: bottomTilt,
              transformOrigin: "center bottom",
              background:
                "linear-gradient(350deg, #030d0a 0%, #0a2a21 55%, #124436 88%, #1c6b53 100%)",
              borderTop: "2px solid #e0a329",
              boxShadow: "0 -8px 40px -6px rgba(0,0,0,0.75), inset 0 14px 28px -12px rgba(0,0,0,0.85)",
            }}
          />
        </div>

        {/* Nameplate set into the seam, revealed as the doors meet */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 z-30 flex justify-center"
          style={{ top: "50%", y: "-50%", opacity: nameOpacity }}
        >
          <motion.div
            className="flex items-center gap-5 px-8 py-3"
            style={{
              y: nameRise,
              background:
                "linear-gradient(180deg, #0a2a21 0%, #06201a 50%, #0a2a21 100%)",
              borderTop: "1px solid rgba(224,163,41,0.55)",
              borderBottom: "1px solid rgba(224,163,41,0.55)",
              boxShadow: "0 0 48px -8px rgba(224,163,41,0.45)",
            }}
          >
            <span className="font-mono text-2xl font-bold tracking-[0.32em] text-[#f3f1e6] sm:text-3xl">
              AMANAH
            </span>
            <span className="text-2xl text-[#e0a329] sm:text-3xl">—</span>
            <span dir="rtl" lang="ar" className="text-3xl text-[#f3f1e6] sm:text-4xl">
              أمانة
            </span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
