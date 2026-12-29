/** Runs the computer opponent away from the screen, so nothing freezes while it thinks. */
import { answer, type Question } from './lib/think.js';

self.onmessage = ({ data }: MessageEvent<Question>) => self.postMessage(answer(data));
