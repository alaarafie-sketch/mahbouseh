/** Plays through the real server with two live connections. */
import { DEFAULT_HOUSE_RULES, legalMoves, mustPass } from '@mahbouseh/engine';
import { type Intent, readClientMessage, readCode } from '@mahbouseh/room';
import { expect, test } from 'vitest';
import { Device, HERE, makeRoom, newCode, playUntil, token } from './harness.js';

test('a room has a readable code, and shows a guest the host and rules but no token', async () => {
  const code = await newCode();
  expect(readCode(code)).toBe(code);
  const preview = await (await fetch(`${HERE}/api/rooms/${code}`)).text();
  expect(JSON.parse(preview)).toEqual({ host: 'Sami', rules: DEFAULT_HOUSE_RULES, full: false, free: 'black' });
});

test('a host can play Black, and the friend who joins is White', async () => {
  const response = await makeRoom({ name: 'Sami', token: token('a'), rules: DEFAULT_HOUSE_RULES, color: 'black' });
  const { code } = (await response.json()) as { code: string };
  const host = await Device.open(code, { token: token('a') });
  const guest = await Device.open(code, { token: token('b'), name: 'Lina' });
  await host.until(() => host.view?.names.white && guest.view);
  expect(host.view).toMatchObject({ you: 'black', names: { white: 'Lina', black: 'Sami' } });
  expect(guest.view?.you).toBe('white');
  const third = await Device.open(code, { token: token('c'), name: 'Third' });
  await third.until(() => third.messages.some((message) => message.type === 'refused' && message.reason === 'full'));
});

test('bad requests are refused', async () => {
  expect((await makeRoom({ name: '', token: token('a'), rules: DEFAULT_HOUSE_RULES })).status).toBe(400);
  expect((await makeRoom({ name: 'A', token: 'x', rules: DEFAULT_HOUSE_RULES })).status).toBe(400);
  expect((await makeRoom({ name: 'A'.repeat(5000) })).status).toBe(413);
  expect((await fetch(`${HERE}/api/rooms`)).status).toBe(405);
  expect((await fetch(`${HERE}/api/rooms/00000`)).status).toBe(404);
  expect((await fetch(`${HERE}/api/rooms/${await newCode()}/live`)).status).toBe(426);
});

test('two players complete a match, a third is told the room is full, and a rematch starts', { timeout: 120_000 }, async () => {
  const code = await newCode();
  const white = await Device.open(code, { token: token('a') });
  await white.until(() => white.view);
  expect(white.view).toMatchObject({ you: 'white', names: { white: 'Sami', black: null } });
  expect((await white.ask({ type: 'roll' })).type).toBe('rejected');

  const black = await Device.open(code, { token: token('b'), name: 'Lina' });
  await white.until(() => white.view?.names.black === 'Lina' && white.view.online.black);
  expect(black.view?.you).toBe('black');

  const third = await Device.open(code, { token: token('c'), name: 'Third' });
  await third.until(() => third.messages[0]);
  expect(third.messages).toEqual([{ type: 'refused', reason: 'full' }]);
  await third.until(() => third.closed);

  await playUntil({ white, black }, (match) => match.winner !== null);
  await playUntil({ white, black }, (match) => match.winner === null && match.game?.turn != null);
  expect(white.view!.match.score).toEqual({ white: 0, black: 0 });
  const everything = JSON.stringify([white.messages, black.messages]);
  expect(everything).not.toContain(token('a'));
  expect(everything).not.toContain(token('b'));
});

test('a reminder reaches only the player whose turn it is, and not too often', { timeout: 30_000 }, async () => {
  const code = await newCode();
  const white = await Device.open(code, { token: token('a') });
  const black = await Device.open(code, { token: token('b'), name: 'Lina' });
  await white.until(() => white.view?.names.black && black.view);
  await playUntil({ white, black }, (match) => match.game?.player === 'white');
  const nudges = (device: Device) => device.messages.filter(({ type }) => type === 'nudge').length;
  const before = JSON.stringify(white.view);
  for (const device of [white, black, black]) device.raw('{"type":"nudge"}');
  await white.until(() => nudges(white));
  await black.ask({ type: 'undo' });
  await white.ask({ type: 'undo' });
  expect([nudges(white), nudges(black)]).toEqual([1, 0]);
  expect(JSON.stringify(white.view)).toBe(before);
});

test('teasing: one line at a time, no words of their own, and either player can turn it off', { timeout: 30_000 }, async () => {
  const code = await newCode();
  const white = await Device.open(code, { token: token('a') });
  const black = await Device.open(code, { token: token('b'), name: 'Lina' });
  await white.until(() => white.view?.names.black && black.view);
  expect(white.view!.teasing).toEqual({ white: true, black: true });
  const lines = (device: Device) => device.messages.flatMap((message) => (message.type === 'tease' ? [message.line] : []));
  white.raw('{"type":"tease","line":"pinned-0"}');
  white.raw('{"type":"tease","line":"pinned-1"}');
  await black.until(() => lines(black).length);
  // Turned off by the one being teased: the other one is told, and can no longer tease.
  white.raw('{"type":"teasing","on":false}');
  await black.until(() => black.view?.teasing?.white === false);
  black.raw('{"type":"tease","line":"friendly-0"}');
  await black.ask({ type: 'undo' });
  await white.ask({ type: 'undo' });
  expect([lines(white), lines(black)]).toEqual([[], ['pinned-0']]);
  for (const line of ['<b>hello</b>', 'you are bad', 'pinned-0'.repeat(9), 5]) {
    expect(readClientMessage(JSON.stringify({ type: 'tease', line }))).toBeNull();
  }
});

test('cheating is refused and changes nothing', { timeout: 30_000 }, async () => {
  const code = await newCode();
  const white = await Device.open(code, { token: token('a') });
  const black = await Device.open(code, { token: token('b'), name: 'Lina' });
  await white.until(() => white.view?.names.black && black.view);
  await playUntil({ white, black }, (match) => match.game?.turn != null && !mustPass(match.game));
  const { game } = white.view!.match;
  const mover = game!.player === 'white' ? white : black;
  const other = mover === white ? black : white;
  const before = JSON.stringify(mover.view!.match);
  for (const [device, intent] of [
    [other, { type: 'roll' }],
    [other, { type: 'move', moves: [{ from: legalMoves(game!)[0]!.from, die: legalMoves(game!)[0]!.die }] }],
    [other, { type: 'pass' }],
    [mover, { type: 'roll' }],
    [mover, { type: 'end-turn' }],
    [mover, { type: 'move', moves: [{ from: 12, die: 6 }] }],
    [mover, { type: 'ready', game: 1 }],
  ] as [Device, Intent][]) {
    expect((await device.ask(intent)).type).toBe('rejected');
    expect(JSON.stringify(device.view!.match)).toBe(before);
  }
  // A message that makes no sense ends that connection, but not the room.
  mover.raw('{"type":"set-dice","dice":[6,6]}');
  await mover.until(() => mover.closed);
  await other.until(() => !other.view!.online[mover === white ? 'white' : 'black']);
});
