import type { Player } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import { COLORS, type ColorChoice as Color } from '../lib/saved.js';
import { Checker } from './Checker.js';
import { Choice } from './Choice.js';

const SHOWN: Record<Color, readonly Player[]> = { white: ['white'], black: ['black'], random: ['white', 'black'] };

/** A checker, or one of each, beside the name of the colour. */
function ColorName({ color }: { color: Color }) {
  const { t } = useI18n();
  const players = SHOWN[color];
  return (
    <b className="color-name">
      <svg viewBox={`0 0 ${14 + players.length * 14} 28`} height="26" aria-hidden="true">
        {players.map((player, index) => (
          <Checker key={player} player={player} x={14 + index * 14} y={13.5} r={12.5} />
        ))}
      </svg>
      {t.colors[color]}
    </b>
  );
}

export function ColorChoice({ value, onChange }: { value: Color; onChange: (color: Color) => void }) {
  const { t } = useI18n();
  return (
    <Choice name="color" label={t.yourColor} options={COLORS.map((color) => [color, <ColorName key={color} color={color} />])} value={value} onChange={onChange} />
  );
}

/** Tells a player which colour they have before the match begins. */
export function YourColor({ color }: { color: Player }) {
  const { t } = useI18n();
  return (
    <p className="your-color">
      {t.yourColor} <ColorName color={color} />
    </p>
  );
}
