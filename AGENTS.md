# Working on FaultTriage

How to change this repo, for people and coding agents. What the flow does and how to deploy it: [README.md](README.md).

| Path | What |
|---|---|
| `source/FaultTriage.flow.ts` | The readable source of the flow, for the UiPath Maestro builder SDK |
| `source/definitions.ts` | The versions of the UiPath nodes that the flow uses. Not edited by hand |
| `solution/` | The solution that gets deployed. `FaultTriage.flow` is built from the source |
| `scripts/` | Build and package |
| `tests/` | Tests of the flow's scripts, and the measurement behind the Jev thresholds |

```bash
scripts/build.sh                                          # source -> solution/
node --test tests/flow.test.mjs                           # needs Node 22.18 or newer
FAULTTRIAGE_CONTACT=<e-mail> scripts/pack.sh 1.0.0        # solution/ -> dist/
```

- **Former name:** versions 1.0.5 to 1.0.7 of the solution were called `CodingAgentTriage`.
- **The contact** (`cfgContact`) is a placeholder in this repo. `pack.sh` fills in the real address.
- **Build after every change to `source/`.** `build.sh` notes in `source/built.sha256` which source it built, and the tests fail when that is no longer the source. GitHub runs the tests for every pull request.
- **CLI and SDK:** `uip` 1.207.0 cannot pack this flow; 1.208.0 can. `uip` takes `@uipath/maestro-builder-sdk` from the global npm folder. Build with 6.141.14 or newer: 6.130.2 leaves the exits of the human tasks out of the `.flow`, and `uip maestro flow validate` then refuses it. A newer SDK can build the same source differently, so look at what changed in `FaultTriage.flow` after an update.
- **Retries** are set with `retryCount` in the source. `build.sh` gives them the names that the package keeps.
- **What makes two faults the same** is decided here and in `triage/src/signature.ts` of uipath-autofix. Change both together.
- **Settings** are the variables that start with `cfg`: the models, the thresholds and the name of the Action's workflow file. Jev's thresholds were measured on `jev-1.14.0`: [measure again](tests/jev/README.md) before you change one of them, a question to Jev or `cfgJevModel`. The thresholds for asking Gemini Decision 1 and for its answers were not measured.
- **Package from this repo, not from Studio Web.** Its designer drops the filter of the webhook trigger when it saves.
- **The canvas:** each step of [How it decides](README.md#how-it-decides) has its sub-flows and a note above it. The decisions and the final task are on the main flow, which reads from left to right. The layout is in the source. The button in Studio Web that arranges the steps leaves the notes where they are, so they no longer fit. Undo it, or upload again.
- **Test on a copy** with new solution and project ids. `uip maestro flow debug` on the real solution overwrites the one in Studio Web.
- **The webhook is the only start**, and `uip` can't send it a message. In the copy, replace the `.trigger(...)` line with `.input({ request_body: types.string })` and pass the message of a job that really failed.
