import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type Board as BoardState, type Player, isMotherPinned, opponentOf, pointAt, startPointOf } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import { PAIR_GAP } from '../lib/pairs.js';
import { boardLayout } from '../lib/layout.js';
import { Checker } from './Checker.js';
import { InlayPattern, Medallion } from './Inlay.js';

export interface Travel {
  /** Changes with every move, so the animation starts again. */
  readonly id: number;
  readonly from: number;
  readonly to: number | 'off';
  /** Two checkers going the same way land one after the other. */
  readonly stones?: 1 | 2;
}

interface Props {
  board: BoardState;
  viewer: Player;
  mover: Player;
  /** Points holding a checker that can move now. */
  sources: readonly number[];
  selected: number | null;
  destinations: readonly (number | 'off')[];
  travel: Travel | null;
  /** The point where a checker has just been pinned. */
  burst?: number | null;
  onSelect: (point: number | null) => void;
  onMove: (to: number | 'off', dragged: boolean) => void;
}

interface Drag {
  readonly from: number;
  readonly startX: number;
  readonly startY: number;
  readonly x: number;
  readonly y: number;
  readonly moving: boolean;
}

const DRAG_THRESHOLD = 8;
const ALL_POINTS = Array.from({ length: 24 }, (_, i) => i + 1);

export function Board({ board, viewer, mover, sources, selected, destinations, travel, burst, onSelect, onMove }: Props) {
  const { t, n } = useI18n();
  // Two boards can be on the page at once, so each names its own patterns.
  const id = useId();
  const holder = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);

  useLayoutEffect(() => {
    const element = holder.current!;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(() => boardLayout(size.width, size.height, viewer), [size, viewer]);
  const { width, height, frameX, frameY, hinge, pointWidth, triangle, radius } = layout;

  const locate = (event: { clientX: number; clientY: number }) => {
    const box = svg.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const pointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    const { x, y } = locate(event);
    const point = layout.pointFrom(x, y);
    if (point === null) return;
    if (selected !== null && destinations.includes(point)) return onMove(point, false);
    if (!sources.includes(point)) return onSelect(null);
    if (point === selected) return onSelect(null);
    onSelect(point);
    svg.current!.setPointerCapture(event.pointerId);
    setDrag({ from: point, startX: x, startY: y, x, y, moving: false });
  };

  const pointerMove = (event: ReactPointerEvent) => {
    if (!drag) return;
    const { x, y } = locate(event);
    const moving = drag.moving || Math.hypot(x - drag.startX, y - drag.startY) > DRAG_THRESHOLD;
    setDrag({ ...drag, x, y, moving });
  };

  const pointerUp = (event: ReactPointerEvent) => {
    if (!drag) return;
    setDrag(null);
    if (!drag.moving) return;
    const { x, y } = locate(event);
    const point = layout.pointFrom(x, y);
    if (point !== null && destinations.includes(point)) onMove(point, true);
    // Bearing off by dragging: drop it on the tray, or anywhere clear of the board.
    else if (point === null && destinations.includes('off')) onMove('off', true);
    else if (point !== drag.from) onSelect(null);
  };

  const dragging = drag?.moving ? drag : null;
  const checkers: ReactNode[] = [];
  const pins: ReactNode[] = [];
  const onTop: ReactNode[] = [];

  for (const point of ALL_POINTS) {
    const { owner, count, pinned } = pointAt(board, point);
    if (!owner) continue;
    if (pinned) {
      const spot = layout.pinnedChecker(point);
      pins.push(
        <g key={`pin-${point}`} data-pinned={point}>
          <Checker player={opponentOf(owner)} {...spot} r={radius} />
        </g>,
      );
    }
    const shown = dragging?.from === point ? count - 1 : count;
    for (let index = 0; index < shown; index++) {
      const spot = layout.checker(point, index, count, pinned);
      const last = index === shown - 1;
      const stones = travel?.stones ?? 1;
      const arriving = travel?.to === point && index >= shown - stones;
      const wait = arriving && stones === 2 && last ? PAIR_GAP : 0;
      const label = last && count > 5 ? n(shown) : undefined;
      const start = arriving ? layout.checker(travel.from, 0, 1, false) : null;
      const node = (
        <Checker
          key={arriving ? `arriving-${travel.id}-${last}` : `${point}-${index}`}
          player={owner}
          {...spot}
          r={radius}
          label={label}
          className={arriving ? 'arriving' : last && selected === point ? 'chosen' : ''}
          style={start ? ({ '--dx': `${start.x - spot.x}px`, '--dy': `${start.y - spot.y}px`, animationDelay: `${wait}s` } as CSSProperties) : undefined}
        />
      );
      (arriving ? onTop : checkers).push(node);
    }
  }

  const landing = (point: number) => {
    const { owner, count, pinned } = pointAt(board, point);
    const pinning = owner === opponentOf(mover);
    const own = owner === mover ? count : 0;
    return { pinning, spot: layout.checker(point, own, own + 1, pinned || pinning) };
  };

  const describe = (point: number) => {
    const { owner, count, pinned } = pointAt(board, point);
    return `${t.point(n(point))}: ${owner ? t.pointHolds(n(count), owner, pinned) : t.empty}`;
  };

  const pressPoint = (point: number) => {
    if (selected !== null && destinations.includes(point)) onMove(point, false);
    else onSelect(sources.includes(point) && point !== selected ? point : null);
  };

  const innerLeft = frameX;
  const halfWidth = pointWidth * 6;
  const innerHeight = height - frameY * 2;
  const medallion = Math.max(0, Math.min(halfWidth * 0.36, height / 2 - frameY - triangle - 4));

  return (
    <div className="board-holder" ref={holder}>
      {width > 0 && (
        <svg
          ref={svg}
          className="board"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="group"
          aria-label={t.board}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={() => setDrag(null)}
        >
          <defs>
            <InlayPattern id={`${id}-inlay`} size={frameX} />
            <linearGradient id={`${id}-field`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--field-light)" />
              <stop offset="1" stopColor="var(--field-dark)" />
            </linearGradient>
          </defs>
          <rect width={width} height={height} rx={8} fill="var(--walnut)" />
          <rect y={frameY} width={frameX} height={innerHeight} fill={`url(#${id}-inlay)`} />
          <rect x={width - frameX} y={frameY} width={frameX} height={innerHeight} fill={`url(#${id}-inlay)`} />
          {[innerLeft, innerLeft + halfWidth + hinge].map((left) => (
            <g key={left}>
              <rect x={left} y={frameY} width={halfWidth} height={innerHeight} fill={`url(#${id}-field)`} />
              {medallion > 14 && <Medallion x={left + halfWidth / 2} y={height / 2} r={medallion} />}
            </g>
          ))}

          {ALL_POINTS.map((point) => {
            const x = layout.pointX(point);
            const top = layout.isTop(point);
            const base = top ? frameY : height - frameY;
            const tip = top ? base + triangle : base - triangle;
            const target = destinations.includes(point);
            const interactive = target || sources.includes(point);
            return (
              <g key={point}>
                <polygon
                  points={`${x - pointWidth * 0.47},${base} ${x},${tip} ${x + pointWidth * 0.47},${base}`}
                  className={`point ${point % 2 ? 'odd' : 'even'} ${target ? 'target' : ''}`}
                />
                <text x={x} y={top ? frameY / 2 : height - frameY / 2} className="point-number" fontSize={Math.min(12, frameY * 0.66)}>
                  {n(point)}
                </text>
                <rect
                  x={x - pointWidth / 2}
                  y={top ? 0 : height / 2}
                  width={pointWidth}
                  height={height / 2}
                  className="point-area"
                  data-point={point}
                  role="button"
                  aria-label={describe(point)}
                  aria-pressed={selected === point}
                  aria-disabled={!interactive}
                  tabIndex={interactive ? 0 : -1}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    pressPoint(point);
                  }}
                />
              </g>
            );
          })}

          <g className="pieces">
            {pins}
            {checkers}
            {selected === null &&
              sources.map((point) => {
                const { count, pinned } = pointAt(board, point);
                const spot = layout.checker(point, count - 1, count, pinned);
                return <circle key={point} cx={spot.x} cy={spot.y} r={radius * 0.96} className="movable" />;
              })}
            {(['white', 'black'] as const)
              .filter((player) => isMotherPinned(board, player))
              .map((player) => {
                const spot = layout.pinnedChecker(startPointOf(player));
                return <circle key={player} cx={spot.x} cy={spot.y} r={radius * 1.12} className="mother-ring" />;
              })}
            {destinations.map((to) => {
              if (to === 'off') return null;
              const { pinning, spot } = landing(to);
              return (
                <g key={to} className={`landing ${pinning ? 'pinning' : ''}`} data-landing={to}>
                  <circle cx={spot.x} cy={spot.y} r={radius * 0.86} />
                  <circle cx={spot.x} cy={spot.y} r={radius * 0.3} className="landing-dot" />
                </g>
              );
            })}
            {onTop}
            {burst && <circle key={`burst-${burst}`} cx={layout.pinnedChecker(burst).x} cy={layout.pinnedChecker(burst).y} r={radius} className="pin-burst" />}
            {dragging && <Checker player={mover} x={dragging.x} y={dragging.y} r={radius * 1.15} className="held" />}
          </g>
        </svg>
      )}
    </div>
  );
}
