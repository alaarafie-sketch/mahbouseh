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
  /** Centre of a checker. Index 0 is nearest the frame; with a pin, the pinned checker takes that place and the rest stack after it. */
  readonly checker: (point: number, index: number, count: number, pinned: boolean) => Spot;
  readonly pinnedChecker: (point: number) => Spot;
  readonly pointFrom: (x: number, y: number) => number | null;
}

/**
 * As at a real table, where the players sit opposite each other. White starts at the top right,
 * moves counterclockwise and has their home at the bottom right. Black sees the mirror image:
 * start at the top left, clockwise, home at the bottom left. Language never changes this.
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
    const x = frameX + (column + 0.5) * pointWidth + (column >= 6 ? hinge : 0);
    return viewer === 'white' ? x : width - x;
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
      // A pinned checker takes the first place, spaced like any other in the stack.
      const total = count + (pinned ? 1 : 0);
      const place = index + (pinned ? 1 : 0);
      const step = total > 1 ? Math.min(diameter, (stack - diameter) / (total - 1)) : 0;
      return fromEdge(point, radius + place * step);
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
