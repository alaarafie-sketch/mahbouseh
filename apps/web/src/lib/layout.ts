import { type Player, distanceToOff } from '@mahbouseh/engine';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Sizes and positions of everything on the board, in pixels, for one player's side of it. */
export interface BoardLayout {
  readonly width: number;
  readonly height: number;
  readonly frameX: number;
  readonly frameY: number;
  readonly hinge: number;
  readonly pointWidth: number;
  readonly triangle: number;
  readonly radius: number;
  readonly pointX: (point: number) => number;
  readonly isTop: (point: number) => boolean;
  /** Centre of a checker. Index 0 is nearest the frame; with a pin, index 0 rests on the pinned one. */
  readonly checker: (point: number, index: number, count: number, pinned: boolean) => Spot;
  readonly pinnedChecker: (point: number) => Spot;
  readonly pointFrom: (x: number, y: number) => number | null;
}

/** How far a pinning checker is shifted, in diameters, so the pinned one stays in view. */
const PIN_SHIFT = 0.62;

/**
 * The viewer's home is always at the bottom right and their start at the top right.
 * Language never changes this: only the viewer does.
 */
export function boardLayout(availableWidth: number, availableHeight: number, viewer: Player): BoardLayout {
  const width = Math.floor(Math.min(availableWidth, availableHeight * 1.5));
  const height = Math.floor(Math.min(availableHeight, width * 1.36));
  const frameX = Math.max(9, Math.min(24, width * 0.026));
  const frameY = Math.max(17, Math.min(26, width * 0.035));
  const hinge = Math.max(8, Math.min(26, width * 0.028));
  const pointWidth = (width - frameX * 2 - hinge) / 12;
  const half = (height - frameY * 2) / 2;
  const stack = half * 0.94;
  const radius = Math.min(pointWidth * 0.485, stack / 10);
  const diameter = radius * 2;

  const isTop = (point: number) => distanceToOff(viewer, point) > 12;
  const pointX = (point: number) => {
    const distance = distanceToOff(viewer, point);
    const column = distance > 12 ? distance - 13 : 12 - distance;
    return frameX + (column + 0.5) * pointWidth + (column >= 6 ? hinge : 0);
  };
  const fromEdge = (point: number, offset: number): Spot => ({
    x: pointX(point),
    y: isTop(point) ? frameY + offset : height - frameY - offset,
  });

  return {
    width,
    height,
    frameX,
    frameY,
    hinge,
    pointWidth,
    triangle: Math.min(half * 0.84, pointWidth * 6),
    radius,
    pointX,
    isTop,
    checker(point, index, count, pinned) {
      const base = radius + (pinned ? diameter * PIN_SHIFT : 0);
      const room = stack - base - radius;
      const step = count > 1 ? Math.min(diameter, room / (count - 1)) : 0;
      return fromEdge(point, base + index * step);
    },
    pinnedChecker: (point) => fromEdge(point, radius),
    pointFrom(x, y) {
      if (x < 0 || x > width || y < 0 || y > height) return null;
      let best: number | null = null;
      let nearest = Infinity;
      for (let point = 1; point <= 24; point++) {
        const gap = Math.abs(pointX(point) - x);
        if (isTop(point) === y < height / 2 && gap < nearest) {
          best = point;
          nearest = gap;
        }
      }
      return best;
    },
  };
}
