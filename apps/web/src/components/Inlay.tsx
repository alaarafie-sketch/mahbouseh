import { type ReactNode, createContext, useContext } from 'react';

/** Original inlay ornament, built from the eight-pointed star of Damascene marquetry. */
export function starPoints(cx: number, cy: number, outer: number, inner: number, tips = 8, turn = 0): string {
  return Array.from({ length: tips * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / tips + turn;
    return `${(cx + r * Math.sin(angle)).toFixed(2)},${(cy - r * Math.cos(angle)).toFixed(2)}`;
  }).join(' ');
}

/** Which look is in use, 0 to 3. The matching colours are in styles.css under data-look. */
export const LookContext = createContext(0);

const TURN = Math.PI / 8;

const circle = (count: number) => Array.from({ length: count }, (_, i) => (360 * i) / count);

/** The large ornament of each look, drawn within a circle of radius 100. */
const MEDALLIONS: readonly ReactNode[] = [
  // Eight-pointed stars
  <>
    <polygon points={starPoints(0, 0, 92, 62, 16)} fill="var(--rosewood)" />
    <polygon points={starPoints(0, 0, 84, 60, 8, TURN)} fill="var(--inlay-one)" />
    <polygon points={starPoints(0, 0, 84, 60)} fill="var(--bone)" />
    <polygon points={starPoints(0, 0, 60, 45, 8, TURN)} fill="var(--walnut)" />
    <polygon points={starPoints(0, 0, 50, 36, 8, TURN)} fill="var(--honey)" />
    <polygon points={starPoints(0, 0, 34, 20)} fill="var(--inlay-two)" />
    <circle r={10} fill="var(--bone)" />
  </>,
  // Rosette of petals
  <>
    {circle(12).map((turn) => (
      <ellipse key={turn} cy={-62} rx={15} ry={27} fill="var(--inlay-one)" transform={`rotate(${turn + 15})`} />
    ))}
    {circle(12).map((turn) => (
      <ellipse key={turn} cy={-56} rx={11} ry={32} fill="var(--bone)" transform={`rotate(${turn})`} />
    ))}
    <circle r={36} fill="var(--walnut)" />
    {circle(6).map((turn) => (
      <ellipse key={turn} cy={-18} rx={8} ry={14} fill="var(--inlay-two)" transform={`rotate(${turn})`} />
    ))}
    <circle r={7} fill="var(--bone)" />
  </>,
  // Diamonds within diamonds
  <>
    <circle r={90} fill="var(--rosewood)" />
    {(
      [
        [90, 'var(--bone)'], [80, 'var(--walnut)'], [66, 'var(--inlay-one)'], [54, 'var(--bone)'],
        [44, 'var(--inlay-two)'], [28, 'var(--walnut)'], [17, 'var(--bone)'],
      ] as const
    ).map(([r, fill]) => (
      <polygon key={r} points={`0,${-r} ${r},0 0,${r} ${-r},0`} fill={fill} />
    ))}
    {circle(4).map((turn) => (
      <polygon key={turn} points="0,-84 13,-71 0,-58 -13,-71" fill="var(--inlay-two)" transform={`rotate(${turn + 45})`} />
    ))}
  </>,
  // Rings of small tiles
  <>
    {[90, 72, 54, 36].map((r, ring) => (
      <g key={r}>
        <circle r={r} fill={ring % 2 ? 'var(--inlay-one)' : 'var(--walnut)'} />
        {circle(12).map((turn) => (
          <path
            key={turn}
            d={`M0,0 L${wedge(r, -7.5)} A${r},${r} 0 0 1 ${wedge(r, 7.5)} Z`}
            fill={ring % 2 ? 'var(--inlay-two)' : 'var(--bone)'}
            transform={`rotate(${turn + ring * 15})`}
          />
        ))}
      </g>
    ))}
    <circle r={18} fill="var(--walnut)" />
    <circle r={10} fill="var(--bone)" />
  </>,
];

function wedge(r: number, degrees: number): string {
  const angle = (degrees * Math.PI) / 180;
  return `${(r * Math.sin(angle)).toFixed(2)},${(-r * Math.cos(angle)).toFixed(2)}`;
}

export function Medallion({ x, y, r, look }: { x: number; y: number; r: number; look?: number }) {
  const current = useContext(LookContext);
  return (
    <g aria-hidden="true" transform={`translate(${x} ${y}) scale(${r / 100})`}>
      <circle r={100} fill="var(--walnut)" />
      <circle r={95} fill="none" stroke="var(--bone)" strokeWidth={2.5} />
      {MEDALLIONS[look ?? current]}
    </g>
  );
}

const CORNERS = [[0, 0], [24, 0], [0, 24], [24, 24]] as const;
const diamond = (x: number, y: number, r: number) => `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;

/** One repeat of the frame strip of each look, 24 units wide. */
const STRIPS: readonly ReactNode[] = [
  <>
    {CORNERS.map(([x, y]) => (
      <polygon key={`${x}-${y}`} points={starPoints(x, y, 5.8, 2.4, 4)} fill="var(--inlay-one)" />
    ))}
    <polygon points={starPoints(12, 12, 10, 6.5)} fill="var(--bone)" />
    <polygon points={starPoints(12, 12, 4.6, 2.6)} fill="var(--inlay-two)" />
  </>,
  <>
    {CORNERS.map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} fill="var(--inlay-one)" />
    ))}
    {circle(4).map((turn) => (
      <ellipse key={turn} cx={12} cy={6.6} rx={3.4} ry={5.4} fill="var(--bone)" transform={`rotate(${turn} 12 12)`} />
    ))}
    <circle cx={12} cy={12} r={2.8} fill="var(--inlay-two)" />
  </>,
  <>
    {CORNERS.map(([x, y]) => (
      <polygon key={`${x}-${y}`} points={diamond(x, y, 9)} fill="var(--inlay-two)" />
    ))}
    <polygon points={diamond(12, 12, 11)} fill="var(--bone)" />
    <polygon points={diamond(12, 12, 6.5)} fill="var(--walnut)" />
    <polygon points={diamond(12, 12, 3.5)} fill="var(--inlay-one)" />
  </>,
  <>
    {[0, 1, 2, 3].flatMap((row) =>
      [0, 1, 2, 3].map(
        (column) =>
          (row + column) % 2 === 0 && (
            <rect key={`${row}-${column}`} x={column * 6} y={row * 6} width={6} height={6} fill={(row + column) % 4 === 0 ? 'var(--bone)' : row % 2 ? 'var(--inlay-two)' : 'var(--inlay-one)'} />
          ),
      ),
    )}
  </>,
];

/** A repeating strip of small ornaments for frames. Use with fill="url(#id)". */
export function InlayPattern({ id, size }: { id: string; size: number }) {
  return (
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" viewBox="0 0 24 24">
      <rect width={24} height={24} fill="var(--walnut)" />
      {STRIPS[useContext(LookContext)]}
    </pattern>
  );
}
