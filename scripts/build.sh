#!/usr/bin/env bash
# Rebuild solution/FaultTriage/FaultTriage.flow and its bindings from source/: scripts/build.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
project="$root/solution/FaultTriage"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cp "$root"/source/*.ts "$work"; cd "$work"
uip maestro flow compile FaultTriage.flow.ts -o FaultTriage.flow
cp FaultTriage.flow bindings_v2.json "$project/"
