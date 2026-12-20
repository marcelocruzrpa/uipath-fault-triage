#!/usr/bin/env bash
# Rebuild solution/FaultTriage/FaultTriage.flow and its bindings from source/: scripts/build.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
project="$root/solution/FaultTriage"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cp "$root"/source/*.ts "$work"; cd "$work"
uip maestro flow compile FaultTriage.flow.ts -o FaultTriage.flow
# The builder SDK writes retryCount, but version 2.7 of the HTTP step reads other names and packing
# drops what it does not know, without a word. A minute is long enough for a limit per minute to pass.
node - FaultTriage.flow <<'JS'
const fs = require('node:fs');
const file = process.argv[2];
const flow = JSON.parse(fs.readFileSync(file, 'utf8'));
let changed = 0;
(function walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.inputs?.retryCount > 0) {
    const { retryCount, ...inputs } = node.inputs;
    node.inputs = { ...inputs, retryEnabled: true, retryMaxCount: retryCount, retryInitialDelay: 'PT1M', retryBackoffType: 'Static' };
    changed++;
  }
  Object.values(node).forEach(walk);
})(flow);
if (changed === 0) throw new Error('No retryCount found. If the SDK writes the new names itself now, remove this step.');
fs.writeFileSync(file, JSON.stringify(flow, null, 2) + '\n');
console.log(`${changed} steps retry`);
// Which source this build is of. The tests work it out in the same way, and fail when the source has changed since.
const hash = require('node:crypto').createHash('sha256');
for (const name of fs.readdirSync('.').filter((f) => f.endsWith('.ts')).sort()) hash.update(name + '\n' + fs.readFileSync(name, 'utf8').replace(/\r\n/g, '\n'));
fs.writeFileSync('built.sha256', hash.digest('hex') + '\n');
JS
cp FaultTriage.flow bindings_v2.json "$project/"
cp built.sha256 "$root/source/"
