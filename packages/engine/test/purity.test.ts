import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the engine is pure: no random numbers, clock, network or outside imports', () => {
  const folder = new URL('../src/', import.meta.url);
  for (const file of readdirSync(folder)) {
    const source = readFileSync(new URL(file, folder), 'utf8');
    expect(source, file).not.toMatch(/Math\.random|\bDate\b|crypto|fetch\(|console\./);
    for (const [, target] of source.matchAll(/from '([^']+)'/g)) expect(target).toMatch(/^\.\//);
  }
});
