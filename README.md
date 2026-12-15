# UiPath Fault Triage

Decides what to do when a UiPath job fails, and sees it through.

**FaultTriage** is a UiPath Maestro flow. It reads the error and the logs of a failed job and picks one of these paths:

```mermaid
flowchart TD
    O[Orchestrator job faults] --> K{Is someone already on it?}
    K -->|yes| E[End]
    K -->|no| J[Jev reads the error and the logs]
    J -->|no real issue| E
    J -->|the text is enough| L{What is the cause?}
    J -->|failed on a screen, with a screenshot, text not enough| G[Gemini Decision 1 looks at the screenshot]
    G --> L
    L -->|a system is down| P[Task for the platform team]
    L -->|sign-in problem| C[Task for the credential owner]
    L -->|not sure| V[Task for the code reviewer]
    L -->|bug in the code| A[Start the fix Action on GitHub]
    A -->|an issue, or the run failed| V
    A -->|fault already open on GitHub| E
    A -->|pull request| H{A person approves?}
    H -->|yes| M[Merge]
    H -->|no| N[Post the notes and close the pull request]
```

- **Jev** (TypeSafe) reads the text and answers with probabilities. Fixed rules in the flow turn those into a path.
- **Gemini Decision 1** (`gemini-decision-1`) looks at the screenshot, but only for UI automations: the job failed on a screen, the robot logged a screenshot and the text is not enough. It says which screen the robot was on: the normal one, a sign-in page, an error page or something else. It also answers with probabilities.
- **Claude** writes the fix, in the [uipath-autofix](https://github.com/marcelocruzrpa/uipath-autofix) Action. The flow picks the model: Sonnet for a small fix, Opus for the rest.
- **A person** approves every merge, in Action Center.

## Status

Version **1.0.7** is on `main` and deployed. No Orchestrator webhook points to it yet, so it has only run in tests.

## How it decides

1. **Check the message.** It looks the job up in Orchestrator and uses only what it finds there. A job that does not exist or did not fail ends the flow.
2. **Is someone already on it?** A fault ends quietly when the same one already failed in the same quarter of an hour, or when a task for it is still open. Closing the task lets the next one through. Faults worded differently are compared by Jev: from 0.9 they count as the same, from 0.5 the task gets a hint.
3. **Find the cause.** The path follows from the probabilities of Jev and, if it was asked, Gemini Decision 1. What the screenshot shows counts first. Without a screenshot, the text decides alone.
4. **Fix a bug.** It starts the Action, follows that run for up to 12 hours and acts on [the result it reports](https://github.com/marcelocruzrpa/uipath-autofix#what-you-get).
5. **Merge.** Only the commit that was approved. If the pull request changed or GitHub refuses, a person gets a task.

On the canvas, each step is one or two sub-flows. The decisions between them are on the main flow, so it can be read from left to right.

**Nothing ends in silence.** Whatever needs a person becomes one task that says what happened, with a link. If an owner is missing or the flow itself breaks, that is the contact in `cfgContact`.

**Personal data and credentials** are removed from the text before it goes to GitHub, with the same patterns as `scripts/lib/scrub.mjs` in uipath-autofix. Change both together. This is pattern matching, so it misses things, such as a person's name. Jev and Gemini Decision 1 get the data as it is.

## What it needs

**Connections** in Integration Service: HTTP Webhook, UiPath Orchestrator, GitHub, TypeSafe, and an HTTP connection for Gemini Decision 1.

**One Data Fabric table**, `FaultTriageConfig`, with a row for each application that a process uses:

| Column | What it says |
|---|---|
| `processName` | The process, exactly as it is called in Orchestrator |
| `appName`, `appDescription` | The application. Jev reads the description to recognise it |
| `platformOwner` | Who gets the task when the application is down |
| `credentialsOwner` | Who gets the task when the sign-in fails |
| `codeReviewer` | Who approves a fix, and who gets the unsure faults |
| `repo` | The GitHub repository of the project, as `owner/name` |
| `baseBranch` | The branch to fix. Empty means `main` |

- A process without rows is ignored.
- Add a row for the robot's own work too, such as reading files and calculating. Otherwise a fault there has no application, and so no owner.
- An empty owner or repository doesn't stop a fault in silence: the contact gets a task that says what to add.
- `data-fabric/` has the table's definition and the example rows. The e-mail addresses in them are placeholders.

**A screenshot from UI automations.** When the robot fails on a screen, it uploads a screenshot to a storage bucket in the folder of the job and then logs where it is:

```text
Failure screenshot uploaded to bucket <bucket> as <job key>.png
```

- The flow takes the bucket and the path from this line, so every process can use its own. A path can have folders, and `.jpg` works too.
- The path has to contain the key of the failed job. Otherwise the line is ignored, so that it can't point to the picture of another job.
- The message has to start with these words and be one of the last 100 lines of the log. With several screenshots, the newest counts.
- Without this line Gemini Decision 1 is not asked, and the text decides alone.

**A project repo** that calls the fix Action. [How to set one up](https://github.com/marcelocruzrpa/uipath-autofix/blob/main/docs/SETUP.md).

The connections and their folder in the flow belong to one UiPath tenant. Change them to use it in another.

## Change it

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
FAULTTRIAGE_CONTACT=<e-mail> scripts/pack.sh 1.0.7        # solution/ -> dist/
```

- **The contact** (`cfgContact`) is a placeholder in this repo. `pack.sh` fills in the real address.
- **CLI version:** `uip` 1.207.0 cannot pack this flow. 1.208.0-preview.439 can.
- **Settings** are the variables that start with `cfg`: the models, the thresholds and the name of the Action's workflow file. The thresholds were measured on one version of Jev, so [measure again](tests/jev/README.md) before you change them, a question or the version.
- **Package from this repo, not from Studio Web.** Its designer drops the filter of the webhook trigger when it saves.
- **Test on a copy** with new solution and project ids. `uip maestro flow debug` on the real solution overwrites the one in Studio Web.
- **The webhook is the only start**, and `uip` can't send it a message. In the copy, replace the `.trigger(...)` line with `.input({ request_body: types.string })` and pass the message of a job that really failed.

The solution is still called `CodingAgentTriage`, the name it is deployed under.

## Related

| Repo | What it does |
|---|---|
| **uipath-fault-triage** (this repo) | The Maestro flow: decides what to do with a fault, starts the fix and asks for approval |
| [uipath-autofix](https://github.com/marcelocruzrpa/uipath-autofix) | The GitHub Action: finds the cause and opens a pull request with the fix |
