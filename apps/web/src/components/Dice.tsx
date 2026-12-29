import type { Player, Turn } from '@mahbouseh/engine';

const PIPS: Record<number, [number, number][]> = {
  1: [[2, 2]],
  2: [[1, 1], [3, 3]],
  3: [[1, 1], [2, 2], [3, 3]],
  4: [[1, 1], [1, 3], [3, 1], [3, 3]],
  5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
  6: [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]],
};

export function DieFace({ value, player, used = false }: { value: number; player: Player; used?: boolean }) {
  return (
    <svg className={`die ${player} ${used ? 'used' : ''}`} viewBox="0 0 40 40" role="img" aria-label={String(value)} data-die={value} data-used={used}>
      <rect x="1.5" y="1.5" width="37" height="37" rx="8" />
      {PIPS[value]!.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x * 10} cy={y * 10} r="3.6" />
      ))}
    </svg>
  );
}

/** The roll, with dice already played faded out. A double shows all four. */
export function TurnDice({ turn, player }: { turn: Turn; player: Player }) {
  const [a, b] = turn.dice;
  const dice = a === b ? [a, a, a, a] : [a, b];
  const used = (index: number) =>
    a === b ? index < turn.moves.length : turn.moves.some((move) => move.die === dice[index]);
  return (
    <div className="dice" dir="ltr">
      {dice.map((value, index) => (
        <DieFace key={index} value={value} player={player} used={used(index)} />
      ))}
    </div>
  );
}
