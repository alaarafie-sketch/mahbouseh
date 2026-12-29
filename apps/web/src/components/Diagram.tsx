import type { Player } from '@mahbouseh/engine';
import { Checker } from './Checker.js';

export interface DiagramPoint {
  readonly number?: string;
  readonly owner?: Player;
  readonly count?: number;
  readonly pinned?: boolean;
  /** Rings the pinned checker as a mother. */
  readonly mother?: boolean;
  readonly mark?: 'yes' | 'no';
}

const WIDE = 52;
const TALL = 128;
const R = 19;

/** A few points of the board, seen from the player's own side, for explaining one rule. */
export function Diagram({ points, label, leaving }: { points: readonly DiagramPoint[]; label: string; leaving?: number }) {
  const width = points.length * WIDE;
  const base = points.some(({ number }) => number) ? 20 : 0;
  const spot = (column: number, place: number) => ({ x: (column + 0.5) * WIDE, y: TALL - R - 2 - place * R * 2 });
  return (
    <svg className="diagram" viewBox={`-6 -6 ${width + 12} ${TALL + base + 12}`} role="img" aria-label={label}>
      <rect x={-6} y={-6} width={width + 12} height={TALL + base + 12} rx={8} fill="var(--walnut)" />
      <rect width={width} height={TALL} fill="var(--honey)" />
      {points.map(({ number, owner, count = 0, pinned, mother, mark }, column) => {
        const middle = (column + 0.5) * WIDE;
        const bottom = spot(column, 0);
        const landing = spot(column, count + (pinned ? 1 : 0));
        return (
          <g key={column}>
            <polygon
              points={`${column * WIDE + 2},${TALL} ${middle},12 ${(column + 1) * WIDE - 2},${TALL}`}
              className={`point ${column % 2 ? 'odd' : 'even'}`}
            />
            {number && (
              <text x={middle} y={TALL + base / 2 + 1} className="point-number" fontSize={13}>
                {number}
              </text>
            )}
            {pinned && owner && <Checker player={owner === 'white' ? 'black' : 'white'} {...bottom} r={R} />}
            {Array.from({ length: count }, (_, i) => (
              <Checker key={i} player={owner!} {...spot(column, i + (pinned ? 1 : 0))} r={R} />
            ))}
            {mother && <circle cx={bottom.x} cy={bottom.y} r={R * 1.1} className="mother-ring" />}
            {mark === 'yes' && (
              <g className={`landing ${owner === 'black' ? 'pinning' : ''}`}>
                <circle cx={landing.x} cy={landing.y} r={R * 0.86} />
                <path d={`M${landing.x - 7},${landing.y} l5,6 l9,-11`} className="tick" />
              </g>
            )}
            {mark === 'no' && (
              <path d={`M${landing.x - 9},${landing.y - 9} l18,18 m0,-18 l-18,18`} className="cross" />
            )}
          </g>
        );
      })}
      {leaving !== undefined && (
        <path
          className="way"
          d={`M${spot(leaving, 0).x},${spot(leaving, 0).y - R * 2.4} C${spot(leaving, 0).x + 30},14 ${width - 40},14 ${width - 8},58 m-13,-7 l13,7 l3,-15`}
        />
      )}
    </svg>
  );
}
