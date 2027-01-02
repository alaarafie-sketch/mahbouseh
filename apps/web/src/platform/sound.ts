/**
 * The sounds of the game. Dice and checkers are recordings of a real table, in ../sounds, with
 * several takes of each. The rest are plucked tones made on the spot.
 */
export const SOUNDS = ['dice', 'die', 'move', 'pair', 'pin', 'off', 'turn', 'nudge', 'tease', 'win', 'lose'] as const;
export type Sound = (typeof SOUNDS)[number];

/** Addresses of the recordings, named after the sound and the take, such as dice-1.mp3. */
const FILES = import.meta.glob<string>('../sounds/*.mp3', { eager: true, query: '?url', import: 'default' });
const takes = new Map<string, AudioBuffer[]>();
const lastTake = new Map<string, AudioBuffer>();

/** Loads the recordings, so the first roll is not silent. One that fails to load is left out. */
export async function loadTakes(): Promise<void> {
  // Decoding needs no permission to play, so it can be done before the person touches the page.
  const decoder = new OfflineAudioContext(1, 1, 44100);
  await Promise.all(
    Object.entries(FILES).map(async ([path, address]) => {
      const name = /(\w+)-\d+\.mp3$/.exec(path)![1]!;
      try {
        const take = await decoder.decodeAudioData(await (await fetch(address)).arrayBuffer());
        takes.set(name, [...(takes.get(name) ?? []), take]);
      } catch {
        // The other takes are used instead.
      }
    }),
  );
}

let context: AudioContext | null = null;

/** Browsers stay silent until the person touches the page, and phones fall silent again after a call. */
export function prepareSound(): void {
  if (typeof OfflineAudioContext !== 'undefined') void loadTakes();
  const wake = () => {
    if (typeof AudioContext === 'undefined') return;
    if (!context) {
      context = new AudioContext();
      // Where the browser allows it, play alongside the person's music and respect the silent switch.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
    }
    if (context.state !== 'running') void context.resume().catch(() => {});
  };
  for (const gesture of ['pointerup', 'keydown']) window.addEventListener(gesture, wake, { capture: true });
}

export function playSound(sound: Sound, delay = 0): void {
  if (context?.state === 'running') writeSound(context, sound, context.currentTime + delay);
}

/** Schedules a sound. Separate from playing it, so it can also be measured without a loudspeaker. */
export function writeSound(audio: BaseAudioContext, sound: Sound, at: number): void {
  const knock = (time: number, pitch: number, volume: number) => woodKnock(audio, time, pitch, volume);
  const pluck = (time: number, pitch: number, volume: number) => pluckString(audio, time, pitch, volume);
  switch (sound) {
    case 'dice':
    case 'die':
    case 'move':
    case 'pair':
    case 'pin':
    case 'off':
      playTake(audio, sound, at);
      break;
    case 'turn':
      pluck(at, 440, 0.16);
      pluck(at + 0.13, 587.33, 0.16);
      break;
    case 'nudge':
      // A knock on the door, then a call.
      for (const time of [0, 0.16, 0.32]) knock(at + time, 700, 0.75);
      pluck(at + 0.52, 587.33, 0.24);
      pluck(at + 0.66, 440, 0.24);
      break;
    case 'tease':
      // A cheeky little hop.
      pluck(at, 587.33, 0.14);
      pluck(at + 0.09, 880, 0.14);
      pluck(at + 0.2, 739.99, 0.12);
      break;
    case 'win':
      // Up the Hijaz scale from D.
      [293.66, 311.13, 369.99, 392, 440, 587.33].forEach((pitch, i) => pluck(at + i * 0.11, pitch, 0.24));
      break;
    case 'lose':
      [392, 369.99, 311.13, 293.66].forEach((pitch, i) => pluck(at + i * 0.17, pitch, 0.18));
      break;
  }
}

/** One of the recordings, never the same one twice running. */
function playTake(audio: BaseAudioContext, sound: Sound, at: number): void {
  const all = takes.get(sound) ?? [];
  const others = all.filter((take) => all.length === 1 || take !== lastTake.get(sound));
  const buffer = others[Math.floor(Math.random() * others.length)];
  if (!buffer) return;
  lastTake.set(sound, buffer);
  const source = new AudioBufferSourceNode(audio, { buffer });
  source.connect(audio.destination);
  source.start(at);
}

/** A knock on wood. */
function woodKnock(audio: BaseAudioContext, at: number, pitch: number, volume: number): void {
  const length = 0.09;
  const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.009));
  const burst = new AudioBufferSourceNode(audio, { buffer: noise });
  const wood = new BiquadFilterNode(audio, { type: 'bandpass', frequency: pitch, Q: 2.2 });
  burst.connect(wood).connect(fade(audio, at, volume * 1.6, length));
  burst.start(at);

  const body = new OscillatorNode(audio, { type: 'sine', frequency: pitch * 0.42 });
  body.frequency.exponentialRampToValueAtTime(pitch * 0.25, at + length);
  body.connect(fade(audio, at, volume * 0.5, length));
  body.start(at);
  body.stop(at + length);
}

/** A plucked string, a little like an oud. */
function pluckString(audio: BaseAudioContext, at: number, pitch: number, volume: number): void {
  const length = 0.55;
  const tone = new BiquadFilterNode(audio, { type: 'lowpass', frequency: pitch * 6 });
  tone.frequency.setValueAtTime(pitch * 6, at);
  tone.frequency.exponentialRampToValueAtTime(pitch * 1.5, at + length);
  tone.connect(fade(audio, at, volume, length));
  for (const detune of [-4, 4]) {
    const string = new OscillatorNode(audio, { type: 'triangle', frequency: pitch, detune });
    string.connect(tone);
    string.start(at);
    string.stop(at + length);
  }
}

function fade(audio: BaseAudioContext, at: number, volume: number, length: number): AudioNode {
  const gain = new GainNode(audio, { gain: 0 });
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(audio.destination);
  return gain;
}
