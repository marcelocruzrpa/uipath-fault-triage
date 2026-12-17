#!/usr/bin/env bash
# Package the solution into dist/: FAULTTRIAGE_CONTACT=<e-mail> scripts/pack.sh <version>
# The contact gets a task when the flow itself breaks. The repo only holds a placeholder for it.
set -euo pipefail
version="${1:?Give the version, for example 1.0.0}"
: "${FAULTTRIAGE_CONTACT:?Set it to the e-mail address of a user in the tenant}"
[[ "$FAULTTRIAGE_CONTACT" =~ ^[^[:space:]\"\\]+@[^[:space:]\"\\]+$ ]] || { echo "FAULTTRIAGE_CONTACT is not an e-mail address" >&2; exit 1; }
root="$(cd "$(dirname "$0")/.." && pwd)"
copy="$(mktemp -d)"; trap 'rm -rf "$copy"' EXIT
# A copy, because packing writes into the folder.
cp -r "$root/solution/." "$copy"
node - "$copy/FaultTriage/FaultTriage.flow" <<'JS'
const fs = require('node:fs');
const file = process.argv[2];
const parts = fs.readFileSync(file, 'utf8').split('"owner@example.com"');
if (parts.length !== 2) throw new Error(`Expected the contact placeholder once in the flow, found it ${parts.length - 1} times`);
fs.writeFileSync(file, parts.join(JSON.stringify(process.env.FAULTTRIAGE_CONTACT)));
JS
mkdir -p "$root/dist"
uip solution pack "$copy" "$root/dist" --name UiPathFaultTriage --version "$version"
