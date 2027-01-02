import { DEFAULT_HOUSE_RULES, type Die, legalMoves } from '@mahbouseh/engine';
import { type Intent, type Room, type RoomView, type ServerMessage, applyIntent, createRoom, joinRoom, viewFor } from '@mahbouseh/room';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { stringsFor } from '../src/i18n/strings.js';
import { RoomConnection, type RoomSnapshot } from '../src/lib/room-connection.js';
import { findSeat, forgetSeat, loadSeats, nameOpponent, rememberSeat } from '../src/lib/seats.js';
import { latestTravel } from '../src/lib/table.js';
import { roomLink } from '../src/platform/address.js';

const TOKEN = 'a'.repeat(32);
const dice = (...values: Die[]) => () => values.shift()!;
const step = (room: Room, player: 'white' | 'black', intent: Intent, ...rolled: Die[]) => applyIntent(room, player, intent, dice(...rolled));

/** White has started and rolled 6 and 4. */
const rolled = () => {
  let room = joinRoom(createRoom('ACDEF', DEFAULT_HOUSE_RULES, { token: TOKEN, name: 'Sami' }, 'white'), { token: 'b'.repeat(32), name: 'Lina' })!;
  room = step(room, 'white', { type: 'roll' }, 5);
  room = step(room, 'black', { type: 'roll' }, 2);
  return step(room, 'white', { type: 'roll' }, 6, 4);
};
const seenBy = (room: Room): RoomView => viewFor(room, 'white', { white: true, black: true });

class FakeSocket {
  static all: FakeSocket[] = [];
  static get last() {
    return FakeSocket.all.at(-1)!;
  }
  sent: string[] = [];
  closed = false;
  onopen?: () => void;
  onclose?: () => void;
  onerror?: () => void;
  onmessage?: (event: { data: string }) => void;
  constructor() {
    FakeSocket.all.push(this);
  }
  send(text: string) {
    this.sent.push(text);
  }
  close() {
    this.closed = true;
  }
  deliver(message: ServerMessage | 'pong') {
    this.onmessage!({ data: typeof message === 'string' ? message : JSON.stringify(message) });
  }
}

describe('the connection to a room', () => {
  let now: RoomSnapshot;
  let room: RoomConnection;
  beforeEach(() => {
    vi.useFakeTimers();
    FakeSocket.all = [];
    room = new RoomConnection({ open: () => new FakeSocket() as unknown as WebSocket, token: TOKEN, onChange: (s) => (now = s) });
  });
  afterEach(() => {
    room.close();
    vi.useRealTimers();
  });
  const enter = (state: Room) => {
    FakeSocket.last.onopen!();
    FakeSocket.last.deliver({ type: 'state', view: seenBy(state), ack: 0 });
  };
  const moves = () => now.view!.match.game!.turn!.moves.length;

  test('says hello first, and shows own moves before the server answers', () => {
    enter(rolled());
    expect(JSON.parse(FakeSocket.last.sent[0]!)).toEqual({ type: 'hello', token: TOKEN });
    room.send({ type: 'move', moves: [{ from: 24, die: 6 }] });
    room.send({ type: 'move', moves: [{ from: 24, die: 4 }] });
    expect(moves()).toBe(2);
    // The answer to the first move must not hide the second.
    const first = step(rolled(), 'white', { type: 'move', moves: [{ from: 24, die: 6 }] });
    FakeSocket.last.deliver({ type: 'state', view: seenBy(first), ack: 1 });
    expect(moves()).toBe(2);
    expect(now.waiting).toBe(false);
  });

  test('a refused move goes back to what the server says', () => {
    enter(rolled());
    room.send({ type: 'move', moves: [{ from: 24, die: 6 }] });
    FakeSocket.last.deliver({ type: 'rejected', id: 1, view: seenBy(rolled()) });
    expect(moves()).toBe(0);
  });

  test('a roll has to wait for the server', () => {
    let state = rolled();
    state = step(state, 'white', { type: 'move', moves: [{ from: 24, die: 6 }, { from: 18, die: 4 }] });
    state = step(state, 'white', { type: 'end-turn' });
    enter(state);
    expect(now.waiting).toBe(false);
    room.send({ type: 'roll' });
    expect(now.waiting).toBe(true);
  });

  test('a silent line is noticed, and the player returns with the same token', () => {
    enter(rolled());
    const old = FakeSocket.last;
    room.check();
    vi.advanceTimersByTime(5001);
    expect(now.connected).toBe(false);
    expect(old.closed).toBe(true);
    expect(now.view).not.toBeNull();
    vi.advanceTimersByTime(400);
    expect(FakeSocket.all).toHaveLength(2);
    enter(rolled());
    expect(JSON.parse(FakeSocket.last.sent[0]!)).toEqual({ type: 'hello', token: TOKEN });
    expect(now.connected).toBe(true);
  });

  test('an answered check keeps the line open', () => {
    enter(rolled());
    for (let i = 0; i < 20; i++) {
      vi.advanceTimersByTime(15_000);
      FakeSocket.last.deliver('pong');
    }
    expect(FakeSocket.all).toHaveLength(1);
    expect(now.connected).toBe(true);
  });

  test('a refusal stops it from trying again', () => {
    FakeSocket.last.onopen!();
    FakeSocket.last.deliver({ type: 'refused', reason: 'full' });
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.all).toHaveLength(1);
    expect(now.refused).toBe('full');
  });
});

describe('seats on this device', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
  });
  afterEach(() => void vi.unstubAllGlobals());

  test('are remembered, newest first, and forgotten', () => {
    rememberSeat({ code: 'ACDEF', token: TOKEN });
    rememberSeat({ code: '34679', token: TOKEN });
    expect(loadSeats().map(({ code }) => code)).toEqual(['34679', 'ACDEF']);
    expect(findSeat('ACDEF')?.token).toBe(TOKEN);
    nameOpponent('ACDEF', 'Rami');
    expect(loadSeats().map(({ opponent }) => opponent)).toEqual([undefined, 'Rami']);
    expect(findSeat('ACDEF')?.token).toBe(TOKEN);
    forgetSeat('ACDEF');
    expect(findSeat('ACDEF')).toBeNull();
  });

  test('matches open together get different looks, and a freed one is used again', () => {
    const looks = ['ACDEF', '34679', 'HJKMN', 'PQRTU'].map((code) => rememberSeat({ code, token: TOKEN }).look);
    expect(new Set(looks).size).toBe(4);
    forgetSeat('34679');
    expect(rememberSeat({ code: 'VWXYA', token: TOKEN }).look).toBe(looks[1]);
    expect(findSeat('HJKMN')?.look).toBe(looks[2]);
  });

  test('a week of matches does not push out an older one', () => {
    rememberSeat({ code: 'ACDEF', token: TOKEN });
    for (const letter of 'ACDEFHJKMNPQRTU') rememberSeat({ code: `3467${letter}`, token: TOKEN });
    expect(findSeat('ACDEF')?.token).toBe(TOKEN);
  });

  test('the shared link holds the code and nothing private', () => {
    vi.stubGlobal('location', { origin: 'https://example.com', pathname: '/mahbouseh/' });
    rememberSeat({ code: 'ACDEF', token: TOKEN });
    expect(roomLink('ACDEF')).toBe('https://example.com/mahbouseh/?room=ACDEF');
  });
});

describe('showing the opponent', () => {
  test('one checker moved with both dice is one journey', () => {
    const before = rolled().match;
    const after = step(rolled(), 'white', { type: 'move', moves: [{ from: 24, die: 6 }, { from: 18, die: 4 }] }).match;
    expect(legalMoves(before.game!).length).toBeGreaterThan(0);
    expect(latestTravel(before, after)).toMatchObject({ player: 'white', path: { from: 24, to: 14 } });
    expect(latestTravel(before, after)?.path.stones).toBe(1);
    expect(latestTravel(after, before)).toBeNull();
    expect(latestTravel(after, structuredClone(after))).toBeNull();
  });

  test('sentences name the opponent, whichever colour they have', () => {
    const asBlack = stringsFor('en', { you: 'black', name: 'Sami' });
    expect(asBlack.openingResult('5', '2', 'white').replace(/[\u2068\u2069]/g, '')).toBe('You 2, Sami 5. Sami starts.');
    expect(asBlack.gameWon('black')).toBe('You win the game');
    expect(stringsFor('ar', { you: 'white', name: 'لينا' }).matchWon('black')).toContain('لينا');
  });
});
