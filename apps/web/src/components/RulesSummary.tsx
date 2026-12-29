import type { HouseRules } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';

/** The rules of a match, for reading only. */
export function RulesSummary({ rules }: { rules: HouseRules }) {
  const { t, n } = useI18n();
  const lines = [
    [t.matchTarget, n(rules.matchTarget)],
    [t.motherWinValue, t.motherValue[rules.motherWinValue]],
    [t.atRisk, t.atRiskValue[rules.motherPinnedWhileAtRisk]],
  ];
  return (
    <dl className="rules" aria-label={t.houseRules}>
      {lines.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
