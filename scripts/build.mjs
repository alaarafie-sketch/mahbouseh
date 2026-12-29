/**
 * Builds the site. On Cloudflare the tests run first, so that a broken change never goes live:
 * a failed build there leaves the version that was running in place. GitHub runs the tests as
 * its own step, and on your own computer you choose when to run them.
 */
import { execSync } from 'node:child_process';

const run = (command) => execSync(command, { stdio: 'inherit' });

try {
  if (process.env.WORKERS_CI) {
    run('npm run typecheck');
    run('npm test');
  }
  run('npm run build --workspace @mahbouseh/web');
} catch {
  // The command has already said what went wrong.
  process.exit(1);
}
