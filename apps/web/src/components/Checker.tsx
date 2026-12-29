import type { CSSProperties } from 'react';
import type { Player } from '@mahbouseh/engine';
import { starPoints } from './Inlay.js';

interface Props {
  player: Player;
  x: number;
  y: number;
  r: number;
  label?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
}

export function Checker({ player, x, y, r, label, className, style }: Props) {
  return (
    <g className={`checker ${player} ${className ?? ''}`} style={style}>
      <circle cx={x} cy={y + r * 0.1} r={r} className="checker-shadow" />
      <circle cx={x} cy={y} r={r * 0.97} className="checker-edge" />
      <circle cx={x} cy={y} r={r * 0.87} className="checker-face" />
      <circle cx={x} cy={y} r={r * 0.68} className="checker-ring" strokeWidth={Math.max(1, r * 0.08)} />
      {label ? (
        <text x={x} y={y} fontSize={r * 1.05} className="checker-label">
          {label}
        </text>
      ) : (
        <polygon points={starPoints(x, y, r * 0.42, r * 0.27)} className="checker-star" />
      )}
    </g>
  );
}

/** The brass clasp that holds a pinned checker down. */
export function PinClasp({ x, y, r }: { x: number; y: number; r: number }) {
  const bars = [-0.3, 0.3].map((offset) => {
    const reach = Math.sqrt(0.94 - offset * offset) * r;
    const at = x + offset * r;
    return `M${at} ${y - reach}V${y + reach}`;
  });
  // Drawn twice: a dark edge first, so the brass stands out on ivory as well as on black.
  return (
    <g className="clasp" fill="none">
      {(['clasp-edge', 'clasp-brass'] as const).map((layer, i) => (
        <g key={layer} className={layer} strokeWidth={r * (i === 0 ? 0.24 : 0.13)}>
          <circle cx={x} cy={y} r={r * 0.95} />
          <path d={bars.join('')} />
        </g>
      ))}
    </g>
  );
}
