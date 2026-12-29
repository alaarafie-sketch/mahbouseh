/** Original inlay ornament, built from the eight-pointed star of Damascene marquetry. */
export function starPoints(cx: number, cy: number, outer: number, inner: number, tips = 8, turn = 0): string {
  return Array.from({ length: tips * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / tips + turn;
    return `${(cx + r * Math.sin(angle)).toFixed(2)},${(cy - r * Math.cos(angle)).toFixed(2)}`;
  }).join(' ');
}

const TURN = Math.PI / 8;

export function Medallion({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={x} cy={y} r={r} fill="var(--walnut)" />
      <circle cx={x} cy={y} r={r * 0.95} fill="none" stroke="var(--bone)" strokeWidth={r * 0.025} />
      <polygon points={starPoints(x, y, r * 0.92, r * 0.62, 16)} fill="var(--rosewood)" />
      <polygon points={starPoints(x, y, r * 0.84, r * 0.6, 8, TURN)} fill="var(--turquoise)" />
      <polygon points={starPoints(x, y, r * 0.84, r * 0.6)} fill="var(--bone)" />
      <polygon points={starPoints(x, y, r * 0.6, r * 0.45, 8, TURN)} fill="var(--walnut)" />
      <polygon points={starPoints(x, y, r * 0.5, r * 0.36, 8, TURN)} fill="var(--honey)" />
      <polygon points={starPoints(x, y, r * 0.34, r * 0.2)} fill="var(--pomegranate)" />
      <circle cx={x} cy={y} r={r * 0.1} fill="var(--bone)" />
    </g>
  );
}

/** A repeating strip of small stars for frames. Use with fill="url(#inlay)". */
export function InlayPattern({ size }: { size: number }) {
  const c = size / 2;
  return (
    <pattern id="inlay" width={size} height={size} patternUnits="userSpaceOnUse">
      <rect width={size} height={size} fill="var(--walnut)" />
      {[[0, 0], [size, 0], [0, size], [size, size]].map(([x, y]) => (
        <polygon key={`${x}-${y}`} points={starPoints(x!, y!, size * 0.24, size * 0.1, 4)} fill="var(--turquoise)" />
      ))}
      <polygon points={starPoints(c, c, size * 0.42, size * 0.27)} fill="var(--bone)" />
      <polygon points={starPoints(c, c, size * 0.19, size * 0.11)} fill="var(--pomegranate)" />
    </pattern>
  );
}
