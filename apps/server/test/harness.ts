/** Runs the real server on this computer, and devices that connect to it. */
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Match, DEFAULT_HOUSE_RULES, legalMoves, mustPass } from '@mahbouseh/engine';
import type { Intent, RoomView, ServerMessage } from '@mahbouseh/room';
import { afterAll, beforeAll, expect } from 'vitest';

// Test files run side by side, each with its own server.
const PORT = 18780 + Number(process.env.VITEST_POOL_ID ?? 0);
export const HERE = `http://127.0.0.1:${PORT}`;
const root = fileURLToPath(new URL('../../..', import.meta.url));
const storage = mkdtempSync(join(tmpdir(), 'mahbouseh-'));
let server: ChildProcess;
// The site itself is not needed here. An empty folder also keeps a build of the site, which
// would restart the server, from disturbing the tests.
const site = join(storage, 'site');
mkdirSync(site);

export async function startServer(...extra: string[]) {
  server = spawn(
    process.execPath,
    [join(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--port', String(PORT), '--inspector-port', String(PORT + 100), '--ip', '127.0.0.1', '--assets', site, '--persist-to', storage, ...extra],
    { cwd: root, stdio: 'ignore', detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } },
  );
  for (let i = 0; i < 150; i++) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (await fetch(`${HERE}/api/rooms/ACDEF`).then((r) => r.status === 404, () => false)) return;
  }
  throw new Error('The server did not start');
}
export async function stopServer() {
  if (server.exitCode !== null) return;
  const ended = new Promise((resolve) => server.once('exit', resolve));
  process.kill(-server.pid!, 'SIGTERM');
  await ended;
}
beforeAll(() => startServer(), 60_000);
afterAll(async () => {
  await stopServer();
  rmSync(storage, { recursive: true, force: true });
}, 20_000);

export const token = (letter: string) => letter.repeat(32);
export const makeRoom = async (body: object = { name: 'Sami', token: token('a'), rules: DEFAULT_HOUSE_RULES }) =>
  fetch(`${HERE}/api/rooms`, { method: 'POST', body: JSON.stringify(body) });
export const newCode = async () => ((await (await makeRoom()).json()) as { code: string }).code;

/** A device: keeps every message, and waits for the one a test needs. */
export class Device {
  readonly messages: ServerMessage[] = [];
  view: RoomView | null = null;
  closed = false;
  private nextId = 1;
  private constructor(private readonly socket: WebSocket) {
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data as string) as ServerMessage;
      this.messages.push(message);
      if ('view' in message) this.view = message.view;
      if (message.type === 'presence' && this.view) this.view = { ...this.view, online: message.online };
    };
    socket.onclose = () => (this.closed = true);
  }
  static async open(code: string, hello?: object): Promise<Device> {
    const socket = new WebSocket(`${HERE.replace('http', 'ws')}/api/rooms/${code}/live`);
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = reject;
    });
    const device = new Device(socket);
    if (hello) device.raw(JSON.stringify({ type: 'hello', ...hello }));
    return device;
  }
  raw(text: string) {
    this.socket.send(text);
  }
  close() {
    this.socket.close();
  }
  /** Sends an intent and waits for the answer to that very intent. */
  async ask(intent: Intent) {
    const id = this.nextId++;
    this.raw(JSON.stringify({ type: 'intent', id, intent }));
    return this.until(() => this.messages.find((m) => (m.type === 'state' && m.ack === id) || (m.type === 'rejected' && m.id === id)));
  }
  async until<T>(check: () => T | undefined | null | false): Promise<T> {
    for (let i = 0; i < 500; i++) {
      const found = check();
      if (found) return found;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error(`Nothing came. ${JSON.stringify({ closed: this.closed, count: this.messages.length, last: this.messages.at(-1) })}`);
  }
}
const same = (a: Device, b: Device) => JSON.stringify(a.view?.match) === JSON.stringify(b.view?.match);

/** Plays whoever's turn it is, until the check passes. Both devices must always agree. */
export async function playUntil(devices: { white: Device; black: Device }, done: (match: Match) => boolean) {
  for (let step = 0; step < 5000; step++) {
    const { match } = devices.white.view!;
    if (done(match)) return;
    const { game } = match;
    if (!game) {
      for (const player of ['white', 'black'] as const) {
        const { opening } = devices.white.view!;
        if (devices.white.view!.match.game) break;
        if (opening[player] === null || opening.white === opening.black) await devices[player].ask({ type: 'roll' });
        await devices.white.until(() => JSON.stringify(devices.white.view!.opening) === JSON.stringify(devices.black.view!.opening));
      }
      continue;
    }
    if (game.outcome) {
      await devices.white.ask({ type: 'ready', game: match.gameNumber });
      await devices.black.ask({ type: 'ready', game: match.gameNumber });
    } else {
      const mover = devices[game.player];
      const move = legalMoves(game)[0];
      const intent: Intent = !game.turn ? { type: 'roll' } : mustPass(game) ? { type: 'pass' } : move ? { type: 'move', moves: [{ from: move.from, die: move.die }] } : { type: 'end-turn' };
      expect((await mover.ask(intent)).type).toBe('state');
    }
    await devices.white.until(() => same(devices.white, devices.black));
  }
  throw new Error('The match did not finish');
}
