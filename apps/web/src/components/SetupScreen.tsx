import { LEVELS, type Level } from '@mahbouseh/ai';
import { type HouseRules, HOUSE_RULE_OPTIONS } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import type { SetupMode } from '../lib/saved.js';
import { ONLINE_AVAILABLE } from '../platform/server.js';
import { Frame } from './Frame.js';
import { InstallHint } from './InstallHint.js';
import { OnlineSetup } from './OnlineSetup.js';

const MODES: readonly SetupMode[] = ONLINE_AVAILABLE ? ['computer', 'online', 'two-players'] : ['computer', 'two-players'];

interface Props {
  rules: HouseRules;
  onRules: (rules: HouseRules) => void;
  mode: SetupMode;
  onMode: (mode: SetupMode) => void;
  level: Level;
  onLevel: (level: Level) => void;
  onStart: () => void;
  onResume: (() => void) | null;
  nickname: string;
  onNickname: (value: string) => void;
  onOpenRoom: (code: string) => void;
  onSwitchLanguage: () => void;
}

export function SetupScreen(props: Props) {
  const { rules, onRules, mode, onMode, level, onLevel, onStart, onResume, onSwitchLanguage } = props;
  const { t, n } = useI18n();
  return (
    <Frame title={t.title} onSwitchLanguage={onSwitchLanguage}>
        {onResume && mode !== 'online' && (
          <button type="button" className="secondary wide" onClick={onResume}>
            {t.resume}
          </button>
        )}
        <Choice
          name="mode"
          label={t.opponent}
          options={MODES.map((v) => [v, t.mode[v]])}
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
        {mode === 'online' ? (
          <OnlineSetup {...props} />
        ) : (
          <button type="button" className="primary wide" onClick={onStart}>
            {t.start}
          </button>
        )}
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
        <InstallHint />
    </Frame>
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
