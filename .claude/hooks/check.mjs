// Stop hook of Claude Code: a session in this repo ends only when the flow's tests pass.
// Exit 2 sends the failures back to Claude. After three tries in a row it may stop anyway, and you see why.
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`The tests need Node 22.18 or newer, this is ${process.versions.node}. They did not run.`);
  process.exit(1);
}
let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8')); } catch {}
const tries = join(tmpdir(), `faulttriage-stop-${String(input.session_id ?? 'none').replace(/\W/g, '')}`);
const run = spawnSync(process.execPath, ['--test', '--test-reporter=dot', 'tests/flow.test.mjs'],
  { cwd: process.env.CLAUDE_PROJECT_DIR || process.cwd(), encoding: 'utf8' });
if (run.status === 0) { rmSync(tries, { force: true }); process.exit(0); }

let n = 1;
if (input.stop_hook_active) try { n = Number(readFileSync(tries, 'utf8')) + 1; } catch {}
const out = `${run.stdout}${run.stderr}${run.error ?? ''}`.trim().slice(-4000);
if (n > 3) {
  rmSync(tries, { force: true });
  console.error(`The flow's tests still fail after 3 tries:\n${out}`);
  process.exit(1);
}
writeFileSync(tries, String(n));
console.error(`The flow's tests fail (try ${n} of 3). Fix the cause, or say why it is not yours to fix:\n${out}`);
process.exit(2);
