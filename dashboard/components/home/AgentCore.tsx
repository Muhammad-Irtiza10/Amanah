"use client";

export function AgentCore({
  size = 140,
  readoutLabel,
  readoutValue,
}: {
  size?: number;
  readoutLabel?: string;
  readoutValue?: string;
}) {
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      {/* Pulsing glow halo, matching the reference's ring glow but in-palette (emerald/gold) */}
      <div
        aria-hidden
        className="absolute inset-[-20%] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(16,185,129,0.5) 0%, rgba(192,154,46,0.28) 45%, transparent 72%)",
          filter: "blur(20px)",
          animation: "agent-core-glow 3.4s ease-in-out infinite",
        }}
      />

      <div
        className="relative"
        style={{ animation: "agent-core-sway 6.5s ease-in-out infinite", transformOrigin: "50% 55%" }}
      >
        <svg viewBox="0 0 200 200" className="h-full w-full" style={{ width: size, height: size }}>
          <defs>
            <linearGradient id="agentcore-roof" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3fd8a8" />
              <stop offset="100%" stopColor="#1f9b78" />
            </linearGradient>
            <linearGradient id="agentcore-left" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1f9b78" />
              <stop offset="100%" stopColor="#12604a" />
            </linearGradient>
            <linearGradient id="agentcore-right" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#177a5e" />
              <stop offset="100%" stopColor="#0c4335" />
            </linearGradient>
            <linearGradient id="agentcore-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e5b4a" />
              <stop offset="100%" stopColor="#082e26" />
            </linearGradient>
            <radialGradient id="agentcore-dot" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fffaf0" />
              <stop offset="100%" stopColor="#e8d18a" />
            </radialGradient>
          </defs>

          {/* Roof facet — pentagon cap catching the most light */}
          <polygon
            points="100,28 142,78 122,98 78,98 58,78"
            fill="url(#agentcore-roof)"
            stroke="#e8d18a"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Left side facet */}
          <polygon
            points="58,78 78,98 78,166 58,166"
            fill="url(#agentcore-left)"
            stroke="#e8d18a"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Right side facet */}
          <polygon
            points="142,78 122,98 122,166 142,166"
            fill="url(#agentcore-right)"
            stroke="#e8d18a"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Front facet */}
          <polygon
            points="78,98 122,98 122,166 78,166"
            fill="url(#agentcore-front)"
            stroke="#e8d18a"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Core light */}
          <circle cx="100" cy="132" r="6.5" fill="url(#agentcore-dot)" />
          <circle cx="100" cy="132" r="6.5" fill="none" stroke="#fffaf0" strokeOpacity="0.5" strokeWidth="1" />
        </svg>
      </div>

      {readoutValue && (
        <div className="absolute -bottom-2 -right-3 rounded-lg border border-[var(--border-active)] bg-[var(--surface-elevated)] backdrop-blur-md px-2.5 py-1.5 shadow-lg">
          <p className="font-mono text-[9px] uppercase tracking-wide text-[var(--text-muted)]">
            {readoutLabel}
          </p>
          <p className="font-mono text-sm font-bold text-[var(--text-primary)]">{readoutValue}</p>
        </div>
      )}
    </div>
  );
}
