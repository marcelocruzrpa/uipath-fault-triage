# UiPath Fault Triage

Decides what to do when a UiPath job fails, and sees it through.

**FaultTriage** is a UiPath Maestro flow. It reads the error and the logs of a failed job and picks one of these paths:

```mermaid
flowchart TD
    O[Orchestrator job faults] --> F[Read the error and the logs]
    F --> J{Jev: what is the cause?}
    J -->|no real issue| E[End]
    J -->|a system is down| P[Task for the platform team]
    J -->|sign-in problem| C[Task for the credential owner]
    J -->|bug in the code| A[Start the fix Action on GitHub]
    A --> R[Pull request]
    R --> H{A person approves?}
    H -->|yes| M[Merge]
    H -->|no| N[Post the notes on the pull request]
```

- **Jev** (TypeSafe) reads the text and answers with probabilities. Fixed rules in the flow turn those into a path.
- **Gemini** looks at the screenshot, but only when the failure happened on a screen and the text is not enough.
- **Claude** writes the fix, in the [uipath-autofix](https://github.com/marcelocruzrpa/uipath-autofix) Action. The flow picks the model: Sonnet for a small fix, Opus for the rest.
- **A person** approves every merge, in Action Center.

## Status

Version **1.0.5** is on `main` and deployed. No Orchestrator webhook points to it yet, so it has only run in tests.

Known gaps, all closed in 1.0.6:
- A fault that fits no path stops the flow without telling anyone. So does an Action run that ends without a pull request.
- The same fault is handled again each time it happens.
- Personal data is not removed before the error and logs go to GitHub.

## What it needs

**Connections** in Integration Service: HTTP Webhook, UiPath Orchestrator, GitHub, TypeSafe, and an HTTP connection for Gemini.

**Two Data Fabric tables**, with one or more rows for each process:

| Table | What it says | Files in `data-fabric/` |
|---|---|---|
| `SolutionTeamAssignee` | Who gets the task, per process, application and team (`Platform`, `Credentials`, `Code review`) | `SolutionTeamAssignee.json` has the fields, `.rows.json` the rows |
| `TriageProcess` | Which repo, workflow and branch to use for a code fix | `.addFields.json` has the two fields added for this flow, `.row.json` an example row |

- A process without rows in `SolutionTeamAssignee` is ignored.
- The e-mail addresses in the example rows are placeholders.

**A project repo** that calls the fix Action. [How to set one up](https://github.com/marcelocruzrpa/uipath-autofix/blob/main/docs/SETUP.md).

The connections, the folder and the screenshot bucket (`cfgBucketId`) in the flow belong to one UiPath tenant. Change them to use it in another.

## Change and package it

The solution is still called `CodingAgentTriage`, the name it is deployed under. The flow's settings are its variables that start with `cfg`: the models and the thresholds.

```bash
cp -r solution /tmp/pack      # packing writes into the folder
uip solution pack /tmp/pack dist --name CodingAgentTriage --version 1.0.5
```

- **CLI version:** `uip` 1.207.0 cannot pack this flow. 1.208.0-preview.439 can.
- **Package from this repo, not from Studio Web.** Its designer drops the filter of the webhook trigger when it saves.
- **Test on a copy** with new solution and project ids. `uip maestro flow debug` on the real solution overwrites the one in Studio Web.
- **The `debug` entry point** replays a saved fault message (`faultPayload`).

## Related

| Repo | What it does |
|---|---|
| **uipath-fault-triage** (this repo) | The Maestro flow: decides what to do with a fault, starts the fix and asks for approval |
| [uipath-autofix](https://github.com/marcelocruzrpa/uipath-autofix) | The GitHub Action: finds the cause and opens a pull request with the fix |
| [invoice-entry-demo](https://github.com/marcelocruzrpa/invoice-entry-demo) (private) | An example UiPath project that uses both |
