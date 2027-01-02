/**
 * House rules. This is the single place to add a new one:
 * add an entry to HOUSE_RULE_OPTIONS and the types, defaults and validation follow.
 */
export const HOUSE_RULE_OPTIONS = {
  /** Points needed to win a match (برتية). */
  matchTarget: { values: [1, 3, 5, 7], default: 5 },
  /** What winning by the mother is worth: a mars (2 points), or a whole match (برتية كاملة) on top of the one being played. */
  motherWinValue: { values: ['mars', 'match'], default: 'match' },
  /** What happens when the pinner still has checkers on their own starting point. */
  motherPinnedWhileAtRisk: { values: ['play-on', 'win-immediately'], default: 'play-on' },
} as const;

type Options = typeof HOUSE_RULE_OPTIONS;
export type HouseRuleName = keyof Options;
export type HouseRules = {
  readonly [K in HouseRuleName]: Options[K]['values'][number];
};

export const DEFAULT_HOUSE_RULES: HouseRules = {
  matchTarget: HOUSE_RULE_OPTIONS.matchTarget.default,
  motherWinValue: HOUSE_RULE_OPTIONS.motherWinValue.default,
  motherPinnedWhileAtRisk: HOUSE_RULE_OPTIONS.motherPinnedWhileAtRisk.default,
};

/** Checks untrusted input, such as a room creation request, field by field. */
export function isHouseRules(value: unknown): value is HouseRules {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const names = Object.keys(HOUSE_RULE_OPTIONS) as HouseRuleName[];
  return (
    Object.keys(candidate).length === names.length &&
    names.every((name) =>
      (HOUSE_RULE_OPTIONS[name].values as readonly unknown[]).includes(candidate[name]),
    )
  );
}
