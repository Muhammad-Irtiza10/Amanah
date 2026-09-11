/**
 * Static Amanah polyhedron, traced from the brand asset's facet geometry.
 *
 * `idPrefix` namespaces the gradient ids so multiple instances on one page
 * (e.g. the gem plus its reflection) don't collide on duplicate DOM ids.
 */
export function GemGlyph({
  size = 150,
  idPrefix = "gem",
  sheen = false,
}: {
  size?: number;
  idPrefix?: string;
  /** Sweep a specular highlight across the facets. */
  sheen?: boolean;
}) {
  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <svg viewBox="0 0 200 200" style={{ width: size, height: size }} aria-hidden>
      <defs>
        <linearGradient id={id("roof")} x1="0.15" y1="0" x2="0.75" y2="1">
          <stop offset="0%" stopColor="#8ff5d4" />
          <stop offset="45%" stopColor="#2dd8a3" />
          <stop offset="100%" stopColor="#0f6b52" />
        </linearGradient>
        <linearGradient id={id("left")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#35c79b" />
          <stop offset="100%" stopColor="#093226" />
        </linearGradient>
        <linearGradient id={id("right")} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f9b78" />
          <stop offset="100%" stopColor="#051911" />
        </linearGradient>
        <linearGradient id={id("front")} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#12664f" />
          <stop offset="100%" stopColor="#02100c" />
        </linearGradient>
        <radialGradient id={id("sheen")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("core")} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fff8e8" />
          <stop offset="100%" stopColor="#e0a329" />
        </radialGradient>
        <clipPath id={id("clip")}>
          <polygon points="100,55 137,79 116,95 84,95 63,79" />
          <polygon points="63,79 84,95 84,145 63,145" />
          <polygon points="137,79 116,95 116,145 137,145" />
          <polygon points="84,95 116,95 116,145 84,145" />
        </clipPath>
        <linearGradient id={id("sweep")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fffdf2" stopOpacity="0" />
          <stop offset="42%" stopColor="#fffdf2" stopOpacity="0.5" />
          <stop offset="52%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="62%" stopColor="#fffdf2" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fffdf2" stopOpacity="0" />
        </linearGradient>
      </defs>

      <polygon
        points="100,55 137,79 116,95 84,95 63,79"
        fill={`url(#${id("roof")})`}
        stroke="#e0a329"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cx="90" cy="70" rx="18" ry="10" fill={`url(#${id("sheen")})`} />
      <polygon
        points="63,79 84,95 84,145 63,145"
        fill={`url(#${id("left")})`}
        stroke="#e0a329"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="137,79 116,95 116,145 137,145"
        fill={`url(#${id("right")})`}
        stroke="#e0a329"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="84,95 116,95 116,145 84,145"
        fill={`url(#${id("front")})`}
        stroke="#e0a329"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="100" cy="120" r="6.5" fill={`url(#${id("core")})`} />
      <circle cx="100" cy="120" r="6.5" fill="none" stroke="#fff8e8" strokeOpacity="0.6" strokeWidth="1" />

      {sheen && (
        <g clipPath={`url(#${id("clip")})`}>
          {/* skew lives on the group so the CSS animation's transform on the
              rect doesn't override it */}
          <g transform="skewX(-14)">
            <rect
              x="-80"
              y="45"
              width="58"
              height="115"
              fill={`url(#${id("sweep")})`}
              style={{ animation: "gem-sheen 6.5s ease-in-out infinite" }}
            />
          </g>
        </g>
      )}
    </svg>
  );
}
