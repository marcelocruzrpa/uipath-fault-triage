#!/usr/bin/env bash
# Rebuild solution/FaultTriage/FaultTriage.flow from source/FaultTriage.flow.ts: scripts/build.sh
# The source is merged into the 1.0.5 flow, which keeps the layout and the connector settings.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
project="$root/solution/FaultTriage"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
mkdir "$work/FaultTriage"; cd "$work/FaultTriage"
git -C "$root" show v1.0.5:solution/FaultTriage/FaultTriage.flow > ../base.flow
git -C "$root" show v1.0.5:solution/FaultTriage/bindings_v2.json > bindings_v2.json
cp "$project/activity-configurations.json" "$project/project.uiproj" .
cp ../base.flow FaultTriage.flow
cp "$root/source/FaultTriage.flow.ts" .
# The merge cannot read references to activity-configurations.json: put their content in, and back after.
python "$root/source/refs.py" inline FaultTriage.flow
uip maestro flow merge FaultTriage.flow.ts --original FaultTriage.flow
python "$root/source/refs.py" restore FaultTriage.flow ../base.flow
cp FaultTriage.flow bindings_v2.json "$project/"
