/**
 * Directional sunlight: a low sun off to the upper-left with volumetric shafts
 * fanning down and to the right, as if streaming through the open doorway.
 *
 * Pure CSS — no image assets, and it stays in the brand's warm gold range.
 * The dust motes are the part that actually sells it as volumetric: real god
 * rays are only visible because of particulate in the air catching the light.
 */

const BEAMS = [
  { rot: 13, w: 96, o: 0.42, dur: 7 },
  { rot: 20, w: 44, o: 0.28, dur: 9 },
  { rot: 26, w: 128, o: 0.48, dur: 6 },
  { rot: 33, w: 38, o: 0.22, dur: 11 },
  { rot: 39, w: 78, o: 0.36, dur: 8 },
  { rot: 46, w: 30, o: 0.18, dur: 10 },
  { rot: 53, w: 58, o: 0.25, dur: 7.5 },
];

// Deterministic scatter (no Math.random — would break SSR hydration).
const MOTES = [
  { x: 12, y: 26, s: 3, dur: 15, delay: 0, dx: 30, peak: 0.75 },
  { x: 19, y: 52, s: 2, dur: 19, delay: 2.4, dx: 18, peak: 0.55 },
  { x: 26, y: 18, s: 4, dur: 13, delay: 5.1, dx: 42, peak: 0.85 },
  { x: 31, y: 68, s: 2, dur: 21, delay: 1.2, dx: 22, peak: 0.5 },
  { x: 35, y: 38, s: 3, dur: 17, delay: 7.3, dx: 34, peak: 0.7 },
  { x: 41, y: 76, s: 2, dur: 14, delay: 3.6, dx: 16, peak: 0.6 },
  { x: 44, y: 12, s: 3, dur: 20, delay: 9.0, dx: 38, peak: 0.65 },
  { x: 48, y: 58, s: 4, dur: 16, delay: 4.8, dx: 26, peak: 0.8 },
  { x: 53, y: 32, s: 2, dur: 22, delay: 6.2, dx: 20, peak: 0.45 },
  { x: 57, y: 82, s: 3, dur: 12, delay: 0.9, dx: 44, peak: 0.7 },
  { x: 62, y: 46, s: 2, dur: 18, delay: 8.1, dx: 24, peak: 0.5 },
  { x: 66, y: 22, s: 3, dur: 15, delay: 2.0, dx: 32, peak: 0.6 },
  { x: 70, y: 64, s: 2, dur: 23, delay: 5.7, dx: 14, peak: 0.4 },
  { x: 16, y: 88, s: 3, dur: 17, delay: 10.2, dx: 36, peak: 0.65 },
  { x: 23, y: 40, s: 2, dur: 13, delay: 6.9, dx: 28, peak: 0.55 },
  { x: 38, y: 90, s: 4, dur: 19, delay: 3.1, dx: 40, peak: 0.7 },
  { x: 59, y: 8, s: 2, dur: 16, delay: 11.4, dx: 18, peak: 0.5 },
  { x: 74, y: 36, s: 3, dur: 14, delay: 7.8, dx: 30, peak: 0.6 },
];

export function SunShafts() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute" style={{ left: "19%", top: "-2%" }}>
        {BEAMS.map((b) => (
          <div
            key={b.rot}
            className="absolute"
            style={{
              top: 0,
              left: -b.w / 2,
              width: b.w,
              height: "200vh",
              transformOrigin: "top center",
              transform: `rotate(${b.rot}deg)`,
              background: `linear-gradient(to bottom, rgba(255,233,176,${b.o}) 0%, rgba(255,212,128,${b.o * 0.5}) 34%, transparent 78%)`,
              filter: "blur(14px)",
              animation: `beam-breathe ${b.dur}s ease-in-out ${b.rot * 0.06}s infinite`,
            }}
          />
        ))}

        {/* Anamorphic flare streak across the source */}
        <div
          className="absolute"
          style={{
            width: 900,
            height: 3,
            left: -450,
            top: -2,
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,226,160,0.5) 22%, rgba(255,250,235,0.9) 50%, rgba(255,226,160,0.5) 78%, transparent 100%)",
            filter: "blur(3px)",
          }}
        />

        {/* The sun itself, blooming at the shaft origin */}
        <div
          className="absolute rounded-full"
          style={{
            width: 420,
            height: 420,
            left: -210,
            top: -210,
            background:
              "radial-gradient(circle, rgba(255,252,240,1) 0%, rgba(255,236,180,0.9) 16%, rgba(255,206,112,0.6) 34%, rgba(238,172,58,0.28) 55%, transparent 74%)",
            filter: "blur(26px)",
          }}
        />
      </div>

      {/* Dust caught in the light */}
      {MOTES.map((m, i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={
            {
              left: `${m.x}%`,
              top: `${m.y}%`,
              width: m.s,
              height: m.s,
              background: "rgba(255,244,214,0.95)",
              boxShadow: "0 0 6px rgba(255,228,160,0.8)",
              "--mote-dx": `${m.dx}px`,
              "--mote-peak": m.peak,
              animation: `mote-drift ${m.dur}s linear ${m.delay}s infinite`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
