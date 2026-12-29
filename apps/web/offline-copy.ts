import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import type { Plugin } from 'vite';

/** Writes sw.js with the list of every file of the site, and a version that changes when any of them does. */
export function offlineCopy(): Plugin {
  const here = (path: string) => new URL(path, import.meta.url);
  return {
    name: 'offline-copy',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const hash = createHash('sha256');
      const files = ['./'];
      for (const [name, item] of Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b))) {
        hash.update(name).update(item.type === 'chunk' ? item.code : item.source);
        if (name !== 'index.html') files.push(`./${name}`);
      }
      for (const name of readdirSync(here('public')).sort()) {
        hash.update(name).update(readFileSync(here(`public/${name}`)));
        files.push(`./${name}`);
      }
      const source = readFileSync(here('src/service-worker.js'), 'utf8')
        .replace("'__VERSION__'", JSON.stringify(hash.update(readFileSync(here('src/service-worker.js'))).digest('hex').slice(0, 12)))
        .replace("['__FILES__']", JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
