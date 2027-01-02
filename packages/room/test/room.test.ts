import { type Die, DEFAULT_HOUSE_RULES, RuleError, createBoard, createGame, legalMoves, mustPass } from '@mahbouseh/engine';
import { describe, expect, test } from 'vitest';
import {
  type Room, applyIntent, createRoom, isWaitingFor, joinRoom, previewOf, readClientMessage, readCode,
  readCreateRequest, readName, seatOf, viewFor,
} from '../src/index.js';

const HOST = { token: 'a'.repeat(32), name: 'Sami' };
const GUEST = { token: 'b'.repeat(32), name: 'Lina' };
const dice = (...values: Die[]) => () => values.shift()!;
const noDice = () => {
  throw new Error('No dice should be rolled');
};
const room = () => joinRoom(createRoom('ACDEF', DEFAULT_HOUSE_RULES, HOST, 'white'), GUEST)!;
const started = () => {
  const first = applyIntent(room(), 'white', { type: 'roll' }, dice(5));
  return applyIntent(first, 'black', { type: 'roll' }, dice(2));
};

describe('seats', () => {
  test('two players only, and the token brings each back to their seat', () => {
    const full = room();
    expect(joinRoom(full, { token: 'c'.repeat(32), name: 'Third' })).toBeNull();
    expect(seatOf(full, HOST.token)).toBe('white');
    expect(seatOf(full, GUEST.token)).toBe('black');
    expect(seatOf(full, 'c'.repeat(32))).toBeNull();
  });

  test('a host who chose Black leaves White for the friend', () => {
    const waiting = createRoom('ACDEF', DEFAULT_HOUSE_RULES, HOST, 'black');
    expect(previewOf(waiting)).toMatchObject({ host: HOST.name, full: false, free: 'white' });
    expect(() => applyIntent(waiting, 'black', { type: 'roll' }, noDice)).toThrow(RuleError);
    const full = joinRoom(waiting, GUEST)!;
    expect([seatOf(full, HOST.token), seatOf(full, GUEST.token)]).toEqual(['black', 'white']);
    expect(previewOf(full)).toMatchObject({ full: true, free: null });
    expect(joinRoom(full, { token: 'c'.repeat(32), name: 'Third' })).toBeNull();
  });

  test('the colour in a request is checked, and is White when an older page sends none', () => {
    const request = { name: 'A', token: HOST.token, rules: DEFAULT_HOUSE_RULES };
    expect(readCreateRequest(request)?.color).toBe('white');
    expect(readCreateRequest({ ...request, color: 'black' })?.color).toBe('black');
    expect(readCreateRequest({ ...request, color: 'random' })).toBeNull();
  });

  test('no token is ever sent out', () => {
    const online = { white: true, black: true };
    const sent = JSON.stringify([viewFor(started(), 'white', online), viewFor(started(), 'black', online), previewOf(started())]);
    expect(sent).not.toContain(HOST.token);
    expect(sent).not.toContain(GUEST.token);
  });

  test('nothing can be played before the second player arrives', () => {
    const waiting = createRoom('ACDEF', DEFAULT_HOUSE_RULES, HOST, 'white');
    expect(() => applyIntent(waiting, 'white', { type: 'roll' }, noDice)).toThrow(RuleError);
  });
});

describe('starting', () => {
  test('each player rolls one die and the higher starts', () => {
    const first = applyIntent(room(), 'black', { type: 'roll' }, dice(6));
    expect(first.match.game).toBeNull();
    expect(() => applyIntent(first, 'black', { type: 'roll' }, noDice as () => Die)).toThrow();
    expect(applyIntent(first, 'white', { type: 'roll' }, dice(1)).match.game?.starter).toBe('black');
  });

  test('after a tie both roll again', () => {
    const tie = applyIntent(applyIntent(room(), 'black', { type: 'roll' }, dice(4)), 'white', { type: 'roll' }, dice(4));
    expect(tie.match.game).toBeNull();
    expect(tie.opening).toEqual({ white: 4, black: 4 });
    const again = applyIntent(tie, 'white', { type: 'roll' }, dice(3));
    expect(again.opening).toEqual({ white: 3, black: null });
    expect(applyIntent(again, 'black', { type: 'roll' }, dice(1)).match.game?.starter).toBe('white');
  });
});

describe('playing', () => {
  test('a player cannot act for the other, or roll twice', () => {
    const game = started();
    expect(() => applyIntent(game, 'black', { type: 'roll' }, noDice)).toThrow();
    const rolled = applyIntent(game, 'white', { type: 'roll' }, dice(6, 4));
    expect(() => applyIntent(rolled, 'white', { type: 'roll' }, noDice)).toThrow();
    expect(() => applyIntent(rolled, 'black', { type: 'move', moves: [{ from: 1, die: 6 }] }, noDice)).toThrow();
  });

  test('a group of moves is all or nothing', () => {
    const rolled = applyIntent(started(), 'white', { type: 'roll' }, dice(6, 4));
    const good = applyIntent(rolled, 'white', { type: 'move', moves: [{ from: 24, die: 6 }, { from: 18, die: 4 }] }, noDice);
    expect(good.match.game?.turn?.moves).toHaveLength(2);
    expect(() => applyIntent(rolled, 'white', { type: 'move', moves: [{ from: 24, die: 6 }, { from: 5, die: 4 }] }, noDice)).toThrow();
    expect(rolled.match.game?.turn?.moves).toHaveLength(0);
  });

  test('a pass is refused while there is a move', () => {
    const rolled = applyIntent(started(), 'white', { type: 'roll' }, dice(6, 4));
    expect(legalMoves(rolled.match.game!).length).toBeGreaterThan(0);
    expect(() => applyIntent(rolled, 'black', { type: 'pass' }, noDice)).toThrow();
  });

  test('with nothing to play, either device may pass, once', () => {
    const base = started();
    const blocked = createBoard({ white: { 24: 1 }, black: { 18: 2, 20: 2 } });
    const stuck = { ...base, match: { ...base.match, game: createGame(DEFAULT_HOUSE_RULES, 'white', blocked) } };
    const rolled = applyIntent(stuck, 'white', { type: 'roll' }, dice(6, 4));
    expect(mustPass(rolled.match.game!)).toBe(true);
    for (const player of ['white', 'black'] as const) {
      const passed = applyIntent(rolled, player, { type: 'pass' }, noDice);
      expect(passed.match.game).toMatchObject({ player: 'black', turn: null });
      expect(() => applyIntent(passed, player, { type: 'pass' }, noDice)).toThrow();
    }
  });
});

test('a reminder is only for the player everyone is waiting for', () => {
  const both = (from: Room) => (['white', 'black'] as const).map((player) => isWaitingFor(from, player));
  expect(both(createRoom('ACDEF', DEFAULT_HOUSE_RULES, HOST, 'white'))).toEqual([false, false]);
  expect(both(room())).toEqual([false, false]);
  expect(both(applyIntent(room(), 'white', { type: 'roll' }, dice(5)))).toEqual([false, true]);
  expect(both(started())).toEqual([true, false]);
  const over = applyIntent(started(), 'black', { type: 'resign', game: 1 }, noDice);
  expect(both(over)).toEqual([false, false]);
  expect(both(applyIntent(over, 'white', { type: 'ready', game: 1 }, noDice))).toEqual([false, true]);
});

describe('after a game', () => {
  const resign = (from: Room) => applyIntent(from, 'white', { type: 'resign', game: from.match.gameNumber }, noDice);

  test('the next game starts when both are ready, and the winner begins', () => {
    const over = resign(started());
    expect(over.match.score).toEqual({ white: 0, black: 2 });
    const one = applyIntent(over, 'white', { type: 'ready', game: 1 }, noDice);
    expect(one.match.game?.outcome).not.toBeNull();
    const next = applyIntent(one, 'black', { type: 'ready', game: 1 }, noDice);
    expect(next.match).toMatchObject({ gameNumber: 2, game: { starter: 'black', outcome: null } });
    expect(next.ready).toEqual({ white: false, black: false });
    // A late second tap about the old game changes nothing in the new one.
    expect(() => applyIntent(next, 'white', { type: 'ready', game: 1 }, noDice)).toThrow();
    expect(() => applyIntent(next, 'white', { type: 'resign', game: 1 }, noDice)).toThrow();
  });

  test('after a match the next one starts at once, from zero, and the matches won are kept', () => {
    let current = started();
    while (!current.match.winner) {
      current = resign(current);
      if (current.match.winner) break;
      const game = current.match.gameNumber;
      current = applyIntent(applyIntent(current, 'white', { type: 'ready', game }, noDice), 'black', { type: 'ready', game }, noDice);
    }
    const game = current.match.gameNumber;
    const again = applyIntent(applyIntent(current, 'black', { type: 'ready', game }, noDice), 'white', { type: 'ready', game }, noDice);
    const winner = current.match.winner!;
    expect(again.match).toMatchObject({ score: { white: 0, black: 0 }, matchesWon: { [winner]: 1 }, game: { starter: winner }, winner: null, rules: DEFAULT_HOUSE_RULES });
    expect(again.seats).toEqual(current.seats);
  });
});

describe('reading messages', () => {
  const read = (value: unknown) => readClientMessage(JSON.stringify(value));

  test('dice sent by a device are thrown away', () => {
    expect(read({ type: 'intent', id: 1, intent: { type: 'roll', dice: [6, 6] } })).toEqual({ type: 'intent', id: 1, intent: { type: 'roll' } });
  });

  test('anything malformed is refused', () => {
    const bad = [
      null, 1, [], {}, { type: 'hello' }, { type: 'hello', token: 'short' }, { type: 'intent', id: -1, intent: { type: 'roll' } },
      { type: 'intent', id: 1, intent: { type: 'move', moves: [] } }, { type: 'intent', id: 1, intent: { type: 'move', moves: [{ from: 1, die: 7 }] } },
      { type: 'intent', id: 1, intent: { type: 'move', moves: Array(5).fill({ from: 1, die: 1 }) } }, { type: 'intent', id: 1, intent: { type: 'next-game' } },
    ];
    for (const value of bad) expect(read(value)).toBeNull();
    expect(readClientMessage('not json')).toBeNull();
    expect(readClientMessage(`"${'x'.repeat(2000)}"`)).toBeNull();
  });

  test('names and codes are tidied', () => {
    expect(readName('  Abu \n  Ali\u202e ')).toBe('Abu Ali');
    expect(readName('سامي')).toBe('سامي');
    expect(readName(' \u200b ')).toBeNull();
    expect([...readName('x'.repeat(50))!]).toHaveLength(20);
    expect(readCode(' acdef ')).toBe('ACDEF');
    expect(readCode('ACDE0')).toBeNull();
    expect(readCreateRequest({ name: 'A', token: HOST.token, rules: { matchTarget: 9 } })).toBeNull();
  });
});
