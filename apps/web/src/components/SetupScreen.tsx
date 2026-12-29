import { LEVELS, type Level } from '@mahbouseh/ai';
import { type HouseRules, HOUSE_RULE_OPTIONS } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import type { Mode } from '../lib/saved.js';
import { InlayPattern, Medallion } from './Inlay.js';

interface Props {
  rules: HouseRules;
  onRules: (rules: HouseRules) => void;
  mode: Mode;
  onMode: (mode: Mode) => void;
  level: Level;
  onLevel: (level: Level) => void;
  onStart: () => void;
  onResume: (() => void) | null;
  onSwitchLanguage: () => void;
}

export function SetupScreen({ rules, onRules, mode, onMode, level, onLevel, onStart, onResume, onSwitchLanguage }: Props) {
  const { t, n } = useI18n();
  return (
    <main className="setup">
      <header className="setup-art">
        <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <InlayPattern size={26} />
          </defs>
          <rect width="600" height="260" fill="var(--honey)" />
          <Medallion x={300} y={130} r={112} />
          <Medallion x={40} y={130} r={112} />
          <Medallion x={560} y={130} r={112} />
          <rect width="600" height="26" fill="url(#inlay)" />
          <rect y="234" width="600" height="26" fill="url(#inlay)" />
        </svg>
        <button type="button" className="language" onClick={onSwitchLanguage}>
          {t.otherLanguage}
        </button>
      </header>
      <div className="setup-body">
        <h1>{t.title}</h1>
        {onResume && (
          <button type="button" className="secondary wide" onClick={onResume}>
            {t.resume}
          </button>
        )}
        <Choice
          name="mode"
          label={t.opponent}
          options={(['computer', 'two-players'] as const).map((v) => [v, t.mode[v]])}
          value={mode}
          onChange={onMode}
        />
        {mode === 'computer' && (
          <Choice
            name="level"
            label={t.level}
            options={LEVELS.map((v) => [v, t.levels[v]])}
            value={level}
            onChange={onLevel}
          />
        )}
        <button type="button" className="primary wide" onClick={onStart}>
          {t.start}
        </button>
        <h2>{t.houseRules}</h2>
        <Choice
          name="matchTarget"
          label={t.matchTarget}
          options={HOUSE_RULE_OPTIONS.matchTarget.values.map((v) => [v, n(v)])}
          value={rules.matchTarget}
          onChange={(matchTarget) => onRules({ ...rules, matchTarget })}
        />
        <Choice
          name="motherWinValue"
          label={t.motherWinValue}
          options={HOUSE_RULE_OPTIONS.motherWinValue.values.map((v) => [v, t.motherValue[v]])}
          value={rules.motherWinValue}
          onChange={(motherWinValue) => onRules({ ...rules, motherWinValue })}
        />
        <Choice
          name="motherPinnedWhileAtRisk"
          label={t.atRisk}
          help={t.atRiskHelp}
          options={HOUSE_RULE_OPTIONS.motherPinnedWhileAtRisk.values.map((v) => [v, t.atRiskValue[v]])}
          value={rules.motherPinnedWhileAtRisk}
          onChange={(motherPinnedWhileAtRisk) => onRules({ ...rules, motherPinnedWhileAtRisk })}
        />
      </div>
    </main>
  );
}

interface ChoiceProps<T extends string | number> {
  name: string;
  label: string;
  help?: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}

function Choice<T extends string | number>({ name, label, help, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="choice-options">
        {options.map(([option, text]) => (
          <label key={option}>
            <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {help && <p>{help}</p>}
    </fieldset>
  );
}
