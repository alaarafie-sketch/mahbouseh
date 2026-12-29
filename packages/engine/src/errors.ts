export type RuleErrorCode =
  | 'invalid-rules'
  | 'invalid-dice'
  | 'invalid-board'
  | 'wrong-phase'
  | 'not-your-turn'
  | 'illegal-move'
  | 'moves-remaining'
  | 'nothing-to-undo';

/** Thrown when an action is not allowed. The state passed in is never modified. */
export class RuleError extends Error {
  readonly code: RuleErrorCode;
  constructor(code: RuleErrorCode, message: string) {
    super(message);
    this.name = 'RuleError';
    this.code = code;
  }
}
