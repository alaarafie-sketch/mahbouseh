import type { Level, Situation } from '@mahbouseh/ai';
import type { Move } from '@mahbouseh/engine';
import type { Answer, Question } from '../lib/think.js';

let worker: Worker | null = null;
let failed = false;
let lastId = 0;

/** Asks the computer for its moves. It is told the dice already rolled and nothing else. */
export async function askComputer(situation: Situation, level: Level): Promise<readonly Move[]> {
  const question: Question = { id: ++lastId, situation, level };
  if (!failed) {
    try {
      return await askWorker(question);
    } catch {
      failed = true;
      worker = null;
    }
  }
  // A browser that cannot run the worker still gets an opponent, just less smoothly.
  const { answer } = await import('../lib/think.js');
  return answer(question).moves;
}

function askWorker(question: Question): Promise<readonly Move[]> {
  worker ??= new Worker(new URL('../ai.worker.ts', import.meta.url), { type: 'module' });
  const asked = worker;
  return new Promise((resolve, reject) => {
    const finish = (done: () => void) => {
      asked.removeEventListener('message', onMessage);
      asked.removeEventListener('error', onError);
      done();
    };
    const onMessage = ({ data }: MessageEvent<Answer>) => {
      if (data.id === question.id) finish(() => resolve(data.moves));
    };
    const onError = () => finish(() => reject(new Error('The computer opponent could not start')));
    asked.addEventListener('message', onMessage);
    asked.addEventListener('error', onError);
    asked.postMessage(question);
  });
}
