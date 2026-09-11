"use client";

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function AgentCore({
  size = 88,
  readoutLabel,
  readoutValue,
}: {
  size?: number;
  readoutLabel?: string;
  readoutValue?: string;
}) {
  const burstSize = size * 2.6;

  return (
    <div className="flex flex-col items-center gap-2">
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      {/* Symmetric radial burst, confined to a fixed box centered on the gem — never reaches surrounding text */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        className="pointer-events-none absolute left-1/2 top-1/2"
        style={{ width: burstSize, height: burstSize, transform: "translate(-50%, -50%)" }}
      >
        {BURST_ANGLES.map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const innerR = 24;
          const outerR = 46;
          const x1 = 50 + Math.cos(rad) * innerR;
          const y1 = 50 + Math.sin(rad) * innerR;
          const x2 = 50 + Math.cos(rad) * outerR;
          const y2 = 50 + Math.sin(rad) * outerR;
          const gold = i % 2 === 0;
          return (
            <g key={deg}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={gold ? "rgba(224,163,41,0.35)" : "rgba(16,185,129,0.3)"}
                strokeWidth={0.5}
              />
              <circle
                cx={x2}
                cy={y2}
                r={1.1}
                fill={gold ? "rgba(224,163,41,0.75)" : "rgba(52,211,153,0.75)"}
                style={{ animation: `pulse-node 3.2s ease-in-out ${i * 0.2}s infinite` }}
              />
            </g>
          );
        })}
      </svg>

      {/* Pulsing glow halo */}
      <div
        aria-hidden
        className="absolute inset-[-24%] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(16,185,129,0.55) 0%, rgba(224,163,41,0.3) 42%, transparent 72%)",
          filter: "blur(16px)",
          animation: "agent-core-glow 3.4s ease-in-out infinite",
        }}
      />

      <div
        className="relative"
        style={{ animation: "agent-core-sway 6.5s ease-in-out infinite", transformOrigin: "50% 55%" }}
      >
        <svg viewBox="0 0 200 200" className="h-full w-full" style={{ width: size, height: size }}>
          <defs>
            <linearGradient id="agentcore-roof" x1="0.15" y1="0" x2="0.75" y2="1">
              <stop offset="0%" stopColor="#8ff5d4" />
              <stop offset="45%" stopColor="#2dd8a3" />
              <stop offset="100%" stopColor="#0f6b52" />
            </linearGradient>
            <linearGradient id="agentcore-left" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#35c79b" />
              <stop offset="100%" stopColor="#093226" />
            </linearGradient>
            <linearGradient id="agentcore-right" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f9b78" />
              <stop offset="100%" stopColor="#051911" />
            </linearGradient>
            <linearGradient id="agentcore-front" x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0%" stopColor="#12664f" />
              <stop offset="100%" stopColor="#02100c" />
            </linearGradient>
            <radialGradient id="agentcore-dot" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fff8e8" />
              <stop offset="100%" stopColor="#e0a329" />
            </radialGradient>
            <radialGradient id="agentcore-sheen" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Roof facet — pentagon cap catching the most light */}
          <polygon
            points="100,55 137,79 116,95 84,95 63,79"
            fill="url(#agentcore-roof)"
            stroke="#e0a329"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Specular sheen on the roof, top-left */}
          <ellipse cx="90" cy="70" rx="18" ry="10" fill="url(#agentcore-sheen)" />
          {/* Left side facet */}
          <polygon
            points="63,79 84,95 84,145 63,145"
            fill="url(#agentcore-left)"
            stroke="#e0a329"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Right side facet */}
          <polygon
            points="137,79 116,95 116,145 137,145"
            fill="url(#agentcore-right)"
            stroke="#e0a329"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Front facet */}
          <polygon
            points="84,95 116,95 116,145 84,145"
            fill="url(#agentcore-front)"
            stroke="#e0a329"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Core light */}
          <circle cx="100" cy="120" r="6.5" fill="url(#agentcore-dot)" />
          <circle cx="100" cy="120" r="6.5" fill="none" stroke="#fff8e8" strokeOpacity="0.6" strokeWidth="1" />
        </svg>
      </div>
    </div>

      {readoutValue && (
        <div className="flex items-baseline gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl px-2.5 py-1">
          <p className="font-mono text-[8px] uppercase tracking-wide text-[var(--text-muted)]">
            {readoutLabel}
          </p>
          <p className="font-mono text-xs font-bold text-[var(--text-primary)]">{readoutValue}</p>
        </div>
      )}
    </div>
  );
}
