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
    A -->|already open on GitHub, nobody has a task for it| V
    A -->|already open on GitHub, someone has a task for it| E
    A -->|pull request| H{A person approves?}
    H -->|yes| M[Merge]
    H -->|no| N[Post the notes and close the pull request]
```

- **Jev** (TypeSafe) reads the text and answers with probabilities. Fixed rules in the flow turn those into a path.
- **Gemini Decision 1** (`gemini-decision-1`) looks at the screenshot, but only for UI automations: the job failed on a screen, the robot logged a screenshot and the text is not enough. It says which screen the robot was on: the normal one, a sign-in page, an error page or something else. It also answers with probabilities.
- **Claude** writes the fix, in the [uipath-autofix](https://github.com/marcelocruzrpa/uipath-autofix) Action. The flow picks the model: Sonnet for a small fix, Opus for the rest.
- **A person** approves every merge, in Action Center.

## Status

Version **1.0.0** is the first release under the name `UiPathFaultTriage`. No Orchestrator webhook points to it yet. Copies of it were tested with real faults in December 2026: from the webhook to the merged fix, a rejected fix, a repeated fault, and a coded workflow.

## How it decides

1. **Check the message.** It looks the job up in Orchestrator and uses only what it finds there. A job that does not exist, did not fail or is in a folder that the flow may not see ends the flow.
2. **Is someone already on it?** A fault ends quietly when the same one already failed in the same quarter of an hour, or when a task for it is open that is not older than 3 days. Closing the task lets the next one through. The same error of a process in another folder is another fault. Faults worded differently are compared by Jev: from 0.9 they count as the same, from 0.5 the task gets a hint.
3. **Find the cause.** The path follows from the probabilities of Jev and, if it was asked, Gemini Decision 1. What the screenshot shows counts first. Without a screenshot, the text decides alone.
4. **Fix a bug.** It starts the Action, follows that run for up to 12 hours and acts on [the result it reports](https://github.com/marcelocruzrpa/uipath-autofix#what-you-get). While a fault is open on GitHub, the Action starts no second fix for it. So close an issue there when you are done with it.
5. **Merge.** Only the commit that was approved. If the pull request changed or GitHub refuses, a person gets a task. One that was already merged by hand counts as merged.

On the canvas, each step is one or two sub-flows, with a note above it that says what it does. The decisions between them are on the main flow, so it can be read from left to right.

**Whatever needs a person becomes one task** that says what happened, with a link. If an owner is missing or the flow itself breaks, that is the contact in `cfgContact`.

**It only ends without a task** when the job is unknown, did not fail or is in a folder that the flow may not see, when the process has no rows in the table, when someone is already on it, or when Jev reads no real issue.

**Robots must not log personal data, keys or passwords.** The flow sends the error and the log as they are to Jev and to GitHub, where everyone who can read the project repo sees them in the run log. If a robot logs such data, fix the automation: it is in Orchestrator's logs too. Gemini Decision 1 gets the screenshot as it is. The notes of a person who rejects a fix are posted as written.

## What it needs

**Connections** in Integration Service: HTTP Webhook, UiPath Orchestrator, GitHub, TypeSafe, and an HTTP connection for Gemini Decision 1.

- **GitHub** needs write access to the project repos: the flow starts workflows, and it comments on, closes and merges pull requests.
- **Gemini Decision 1:** the base URL is `https://generativelanguage.googleapis.com`, and the API key goes into the header `x-goog-api-key`.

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

The connections in the flow belong to one UiPath tenant. To use others, link them when you [deploy](#deploy-it). That was tested inside this tenant, not yet in another one.

## Who runs it

**In your personal workspace** the flow runs as you and sees what you see. It needs no robot account.

**In a folder of its own** it needs a robot account, because a webhook can only start it there if an account in that folder may run unattended. Give the account the tenant role *Allow to be Automation User* and these folder roles:

| Folder | Role | Why |
|---|---|---|
| The flow's folder | *Automation User*, plus a role of your own with **Create** on Task Assignment | To run, to create tasks, to assign them to their owner and to see which ones are still open. *Automation User* alone leaves tasks unassigned |
| The folder of the connections | *Automation User* | To use the connections. A robot account cannot use those in a personal workspace |
| Each folder with processes to watch | A role of your own with **View** on Jobs, Logs and Processes. For screenshots also on Storage Buckets and Storage Files | The Orchestrator connection acts as the account that runs the flow, not as the person who signed in |

The reader role from the [uipath-autofix setup](https://github.com/marcelocruzrpa/uipath-autofix/blob/main/docs/SETUP.md) works for the watched folders. For screenshots, add **View** on Storage Buckets and Storage Files.

**Everyone who gets tasks** needs access to the flow's folder too, with **View** and **Edit** on Tasks: the owners in `FaultTriageConfig` and the contact. Orchestrator can't assign a task to anyone else. `uip tasks users --folder-path "<the flow's folder>"` lists who can get one. In your personal workspace that is only you.

**If you forget a watched folder,** the faults there end without a task: the flow can't tell them from those of folders that you do not watch. So after you add a folder, let a process in it fail once and check that its task comes.

## Deploy it

1. Create the table `FaultTriageConfig` from `data-fabric/` and fill in its rows.
2. For a folder of its own, create the robot account and give it the tenant role, the role in the folder of the connections and the one in each watched folder (see [Who runs it](#who-runs-it)). In your personal workspace you don't need this step.
3. Create the five connections, in a folder that the account may use.
4. Build the package with `scripts/pack.sh` (see [Change it](#change-it)) and publish it: `uip solution publish dist/UiPathFaultTriage_<version>.zip`.
5. Link your connections. Without this step, the deployment creates five empty ones and waits:

   ```bash
   uip solution deploy config get UiPathFaultTriage --package-version <version> -d config.json
   uip solution deploy config link config.json "<name in the file>" --name "<your connection>" --folder-path "<its folder>"   # for each of the five
   uip solution deploy config set config.json "FaultTriage_Receive the fault webhook-Receive the fault webhook" enabled true
   uip solution deploy run --name UiPathFaultTriage --package-name UiPathFaultTriage --package-version <version> --folder-name UiPathFaultTriage --config-file config.json
   ```

   For your personal workspace, add `--personal-workspace` to `publish`, `config get` and `deploy run`.

6. Give the robot account its two roles in the new folder, and the people who get tasks their access. Without the roles the trigger fires but the flow doesn't start, and only the history of the trigger shows that.
7. Check that the trigger in the new folder is on, and that no older copy of the flow listens to the same webhook connection. Otherwise each fault is handled twice.
8. Create an Orchestrator webhook for the event `job.faulted` with the address of your HTTP Webhook connection: `uip is webhooks config uipath-http-webhook --connection-id <id>`. Keep the address to yourself: whoever has it can send messages to the flow.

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
FAULTTRIAGE_CONTACT=<e-mail> scripts/pack.sh 1.0.0        # solution/ -> dist/
```

- **The contact** (`cfgContact`) is a placeholder in this repo. `pack.sh` fills in the real address. The package also holds the name and e-mail address of the person who is signed in to `uip`, so don't share it outside your tenant.
- **CLI version:** `uip` 1.207.0 cannot pack this flow. 1.208.0-preview.439 can. 1.209.0-preview.478 needs `@uipath/maestro-builder-sdk` 6.131.4 or newer.
- **Retries** are set with `retryCount` in the source. `build.sh` gives them the names that the package keeps.
- **What makes two faults the same** is decided here and in `triage/src/signature.ts` of uipath-autofix. Change both together.
- **Settings** are the variables that start with `cfg`: the models, the thresholds and the name of the Action's workflow file. The thresholds were measured on one version of Jev, so [measure again](tests/jev/README.md) before you change them, a question or the version.
- **Package from this repo, not from Studio Web.** Its designer drops the filter of the webhook trigger when it saves.
- **The layout of the canvas is in the source.** The button in Studio Web that arranges the steps leaves the notes where they are, so they no longer fit. Undo it, or upload again.
- **Test on a copy** with new solution and project ids. `uip maestro flow debug` on the real solution overwrites the one in Studio Web.
- **The webhook is the only start**, and `uip` can't send it a message. In the copy, replace the `.trigger(...)` line with `.input({ request_body: types.string })` and pass the message of a job that really failed.

The solution is called `UiPathFaultTriage`, the flow in it `FaultTriage`. Versions 1.0.5 to 1.0.7 are older: they belong to the solution's former name, `CodingAgentTriage`.

## Related

| Repo | What it does |
|---|---|
| **uipath-fault-triage** (this repo) | The Maestro flow: decides what to do with a fault, starts the fix and asks for approval |
| [uipath-autofix](https://github.com/marcelocruzrpa/uipath-autofix) | The GitHub Action: finds the cause and opens a pull request with the fix |

## License

[MIT](LICENSE)
