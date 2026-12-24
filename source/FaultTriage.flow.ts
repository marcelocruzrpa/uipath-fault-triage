// The FaultTriage flow: scripts/build.sh turns it into solution/FaultTriage/FaultTriage.flow.
// The main flow holds the decisions. The work is in sub-flows, one for each step of "How it decides"
// in the README. A sub-flow sees only its inputs. When a step in it fails, the sub-flow fails with the
// error of that step, so one error exit covers them all. An output must not have the name of a step in
// the same sub-flow: the End then returns null.
import { at, connector, dataFabricRead, delay, dim, flow, hitl, http, input, js, onEvent, out, script, subflow, types, v, type FlowVars } from "@uipath/maestro-builder-sdk";
import { DEFS } from "./definitions.ts";

const FOLDER = "fa6e8c3a-a09b-423b-8d6d-40335ce26e70";
const ORCHESTRATOR = { managed: true, connection: "492aeb15-59a0-4e5c-bc65-e5dd247be6d5", folder: FOLDER, targetConnector: "uipath-uipath-orchestrator" } as const;
const GITHUB = { managed: true, connection: "6a0f3ba7-b68f-4de6-8885-e81fb3b53ee6", folder: FOLDER, targetConnector: "uipath-microsoft-github" } as const;
const GEMINI = { managed: true, connection: "19aa98b4-01ea-41c3-bbe0-c2ccec27a0f8", folder: FOLDER } as const;
const JSON_BODY = { "Content-Type": "application/json" };
const JEV = { connection: "1b00a5d4-57c9-4791-b828-f84e61fd369f", folder: FOLDER, carried: { method: "POST", endpoint: "/systemone", operation: "create", fields: [{ name: "state", location: "body" }, { name: "questions", location: "body" }, { name: "model", location: "body" }] } } as const;

// The canvas is a grid: columns of 192, rows of 160, the main line on row 0. A new step needs a place in
// the layout of its flow. Notes end 64 above the highest step and do not run. The button in Studio Web
// that arranges the steps leaves the notes where they are, so it breaks this.
const column = (c: number) => 256 + 192 * c;
const row = (r: number) => 144 + 160 * r;
const place = (c: number, r = 0, size?: { width: number; height: number }) => at(column(c), row(r), size);
// A note as wide as the columns it explains, above the main flow unless y says otherwise.
const note = (id: string, color: string, first: number, last: number, content: string, y = row(-1) - 64 - 208, height = 208) =>
  ({ id, color, content, x: column(first), y, width: 192 * (last - first) + 96, height });
// Inside a sub-flow the note says what its canvas does not show: the rule or the reason.
const rule = (id: string, content: string, highest = row(0)) => [note(id, "white", 0, 3, content, highest - 64 - 160, 160)];
// A line that goes down next to its step, from the lower one of its two exits, and then along the target's row.
const down = (c: number, r: number, target: number, exit = 64) => {
  const x = column(c) + (r < 0 ? 128 : 144);
  return { routedWaypoints: [{ x, y: row(r) + exit }, { x, y: row(target) + 48 }] };
};

// 1. Nothing in the webhook message is trusted: the facts come from Orchestrator.
const checkFlow = flow("check").name("Check the message")
  .input({ message: types.string }).output({ known: types.boolean, fault: types.object })
  .step("readEvent", script(script_readEvent, { returns: { jobKey: "string", folderId: "string" } }), { version: "1.1", label: "Read the message" })
  .step("lookupJob", http({ ...ORCHESTRATOR, url: "/odata/Jobs", headers: { "X-UIPATH-OrganizationUnitId": out("readEvent", "folderId") }, query: { $filter: js`\`Key eq \${$vars.readEvent.output.jobKey}\``, $expand: "Release", $top: "1" }, retryCount: 2, returns: { value: "array" } }), { version: "2.7", label: "Look up the job in Orchestrator" })
  .stepToRef("error", "facts")
  .step("facts", script(script_facts, { returns: { known: "boolean", jobKey: "string", jobId: "number", folderId: "string", processName: "string", place: "string", processKey: "string", error: "string", faultedAt: "string", faultsFilter: "string", tasksFilter: "string" } }), { version: "1.1", label: "Take the facts from Orchestrator" })
  .return({ known: out("facts", "known"), fault: js`($vars.facts.output)` }, { name: "checkEnd", version: "1.0", label: "End" })
  .layout({ nodes: { checkStart: place(0), readEvent: place(1), lookupJob: place(2), facts: place(3), checkEnd: place(4) } })
  .stickyNotes(rule("ruleCheck", "**The webhook message isn't trusted.** It only says which job to look up.\n\nIf the job is unknown, did not fail or is in a folder that the flow may not see, the flow ends. If Orchestrator itself fails, a person gets a task."));

// Data Fabric steps cannot report their own errors; the sub-flow around them can. An End returns
// null when it maps a Data Fabric result directly, so a script hands the rows on.
const configFlow = flow("config").name("Read the setup of the process")
  .input({ processName: types.string }).output({ rows: types.array })
  .step("configRows", dataFabricRead({ entity: "FaultTriageConfig", filters: [{ field: "processName", value: input("processName") }], resultMode: "multiple" }), { version: "1.4", label: "Read FaultTriageConfig" })
  .step("configList", script(script_configList, { returns: { results: "array" } }), { version: "1.1", label: "Clean the rows" })
  .return({ rows: out("configList", "results") }, { name: "configEnd", version: "1.0", label: "End" })
  .layout({ nodes: { configStart: place(0), configRows: place(1), configList: place(2), configEnd: place(3) } });

// 2. The same fault, or Jev says it is about the same: then the flow ends without a task.
// Only the "ForAdmin" list has the tasks of everybody. The other one has those of the account that asks.
const onItFlow = flow("onIt").name("Is someone already on it?")
  .input({ fault: types.object, sameFault: types.number, maybeSame: types.number, jevModel: types.string }).output({ title: types.string, quiet: types.boolean, reason: types.string, hint: types.string })
  .step("readFaults", http({ ...ORCHESTRATOR, url: "/odata/Jobs", headers: { "X-UIPATH-OrganizationUnitId": js`$vars.start.output.fault.folderId` }, query: { $filter: js`$vars.start.output.fault.faultsFilter`, $orderby: "EndTime desc", $top: "100", $select: "Id,Key,EndTime,Info" }, retryCount: 2, returns: { value: "array" } }), { version: "2.7", label: "Read the earlier faults of this process" })
  .step("readTasks", http({ ...ORCHESTRATOR, url: "/odata/Tasks/UiPath.Server.Configuration.OData.GetTasksAcrossFoldersForAdmin", query: { $filter: js`$vars.start.output.fault.tasksFilter`, $orderby: "Id desc", $top: "100", $select: "Id,Title" }, retryCount: 2, returns: { value: "array" } }), { version: "2.7", label: "Read the open tasks of this process" })
  .step("compare", script(script_compare, { returns: { number: "string", title: "string", quiet: "boolean", reason: "string", askSame: "boolean", state: "object", questions: "object", numbers: "object" } }), { version: "1.1", label: "Compare with the earlier faults" })
  .branch("askSame", js`$vars.compare.output.askSame === true`, (t) => t
    .step("askSameFault", connector("uipath-typesafe-typesafe", "evaluate-system-one-", { state: js`($vars.compare.output.state)`, questions: js`($vars.compare.output.questions)`, model: js`($vars.start.output.jevModel)` }, JEV), { version: "1.0.0", label: "Ask Jev if it is about the same" })
    .stepToRef("error", "handled"), (e) => e, { version: "1.4", label: "Ask Jev about similar faults?" })
  .step("handled", script(script_handled, { returns: { quiet: "boolean", reason: "string", hint: "string" } }), { version: "1.1", label: "Is someone already on it?" })
  .return({ title: out("compare", "title"), quiet: out("handled", "quiet"), reason: out("handled", "reason"), hint: out("handled", "hint") }, { name: "onItEnd", version: "1.0", label: "End" })
  .layout({ nodes: { onItStart: place(0), readFaults: place(1), readTasks: place(2), compare: place(3), askSame: place(4), askSameFault: place(5, -1), handled: place(6), onItEnd: place(7) } })
  .stickyNotes(rule("ruleOnIt", "**Same fault** means the same process, folder and error, ignoring ids, dates and long numbers.\n\nJev is only asked about faults that are worded differently: from 0.9 they count as the same, from 0.5 the task gets a hint. Without an answer from Jev, the fault counts as new.", row(-1)));

// 3a. Jev reads the error and the log.
const askTextFlow = flow("askText").name("Ask Jev")
  .input({ fault: types.object, rows: types.array, jevModel: types.string }).output({ logTail: types.string, apps: types.array, answers: types.object, shot: types.object })
  .step("getLogs", http({ ...ORCHESTRATOR, url: "/odata/RobotLogs", headers: { "X-UIPATH-OrganizationUnitId": js`$vars.start.output.fault.folderId` }, query: { $filter: js`\`JobKey eq \${$vars.start.output.fault.jobKey}\``, $orderby: "TimeStamp desc", $top: "100" }, retryCount: 2, returns: { value: "array" } }), { version: "2.7", label: "Read the job's log tail" })
  .step("findShot", script(script_findShot, { returns: { found: "boolean", bucket: "string", path: "string", mimeType: "string", bucketFilter: "string", pathQuery: "string" } }), { version: "1.1", label: "Find the screenshot in the log" })
  .step("buildJev", script(script_buildJev, { returns: { logTail: "string", state: "string", questions: "object", apps: "array" } }), { version: "1.1", label: "Build the Jev request" })
  .step("askJev", connector("uipath-typesafe-typesafe", "evaluate-system-one-", { state: js`($vars.buildJev.output.state)`, questions: js`($vars.buildJev.output.questions)`, model: js`($vars.start.output.jevModel)` }, JEV), { version: "1.0.0", label: "Ask Jev what went wrong" })
  .return({ logTail: out("buildJev", "logTail"), apps: out("buildJev", "apps"), answers: js`($vars.askJev.output.answers)`, shot: js`($vars.findShot.output)` }, { name: "askTextEnd", version: "1.0", label: "End" })
  .layout({ nodes: { askTextStart: place(0), getLogs: place(1), findShot: place(2), buildJev: place(3), askJev: place(4), askTextEnd: place(5) } })
  .stickyNotes(rule("ruleText", "**Finds the screenshot** through this line in the robot's log:\n`Failure screenshot uploaded to bucket <bucket> as <path>`\n\nIt only counts if the path contains this job's key. Jev reads the newest 20 log lines."));

// 3b. Gemini looks at the screenshot. When that fails, the text decides alone: a screenshot that cannot be
// opened and a Gemini that does not answer are no errors.
const askScreenFlow = flow("askScreen").name("Ask Gemini")
  .input({ folderId: types.string, shot: types.object, geminiModel: types.string }).output({ asked: types.boolean, link: types.string, answers: types.object, problem: types.string })
  .step("findBucket", http({ ...ORCHESTRATOR, url: "/odata/Buckets", headers: { "X-UIPATH-OrganizationUnitId": input("folderId") }, query: { $filter: js`$vars.start.output.shot.bucketFilter`, $top: "1", $select: "Id,Name" }, retryCount: 2, returns: { value: "array" } }), { version: "2.7", label: "Find the bucket in the job's folder" })
  .onError((h) => h.return({ asked: js`false`, link: js`""`, answers: js`({})`, problem: js`""` }, { name: "endNoShot", version: "1.0", label: "End: screenshot cannot be opened" }))
  .step("getShotLink", http({ ...ORCHESTRATOR, url: js`\`/odata/Buckets(\${($vars.findBucket.output.body.value[0] || { Id: 0 }).Id})/UiPath.Server.Configuration.OData.GetReadUri\``, headers: { "X-UIPATH-OrganizationUnitId": input("folderId") }, query: { path: js`$vars.start.output.shot.pathQuery`, expiryInMinutes: "1440" }, retryCount: 2, returns: { Uri: "string" } }), { version: "2.7", label: "Get the screenshot link" })
  .stepToRef("error", "endNoShot")
  .step("buildGemini", script(script_buildGemini, { returns: { requestBody: "string" } }), { version: "1.1", label: "Build the Gemini request" })
  // It only reads, so trying again changes nothing on the other side. When it still fails, a person gets the link.
  .step("askGemini", http({ ...GEMINI, url: "/v1beta/decisions", method: "POST", headers: JSON_BODY, body: js`($vars.buildGemini.output.requestBody)`, retryCount: 2, returns: { answers: "object" } }), { version: "2.7", label: "Ask Gemini which screen it is" })
  .onError((h) => h.return({ asked: js`false`, link: out("getShotLink", "body.Uri"), answers: js`({})`, problem: js`String($vars.askGemini.output?.status || $vars.askGemini.output?.message || "no details")` }, { name: "endNoAnswer", version: "1.0", label: "End: Gemini did not answer" }))
  .return({ asked: js`true`, link: out("getShotLink", "body.Uri"), answers: out("askGemini", "body.answers"), problem: js`""` }, { name: "askScreenEnd", version: "1.0", label: "End" })
  .layout({
    nodes: { askScreenStart: place(0), findBucket: place(1), getShotLink: place(2), buildGemini: place(3), askGemini: place(4), askScreenEnd: place(5), endNoShot: place(3, 1), endNoAnswer: place(5, 1) },
    edges: { "findBucket->endNoShot": down(1, 0, 1), "askGemini->endNoAnswer": down(4, 0, 1) },
  })
  .stickyNotes(rule("ruleScreen", "**The bucket must be in the job's folder.**\n\nIf the bucket or the screenshot can't be opened, or Gemini still doesn't answer after two more tries, the flow goes on with Jev's answers alone."));

// 4. The fix Action runs on GitHub. Its artifact says what came out.
const waitFlow = flow("waitForFix").name("Wait for the fix Action")
  .input({ repo: types.string, runId: types.number }).output({ kind: types.string, number: types.number, url: types.string, finished: types.boolean })
  .var("runEnded", types.boolean, false)
  .doWhile("waitRun", js`$vars.runEnded !== true`, (w) => w
    .step("pause", delay({ duration: "PT2M" }), { version: "1.0", label: "Wait 2 minutes" })
    .step("readRun", http({ ...GITHUB, url: js`\`/repos/\${$vars.start.output.repo}/actions/runs/\${$vars.start.output.runId}\``, retryCount: 3, returns: { status: "string" } }), { version: "2.7", label: "Read the Action's run", updates: { runEnded: js`$vars.readRun.output.body.status === "completed"` } }), { limit: 360, version: "1.0", label: "Wait for the fix Action, up to 12 hours" })
  .step("readArtifacts", http({ ...GITHUB, url: js`\`/repos/\${$vars.start.output.repo}/actions/runs/\${$vars.start.output.runId}/artifacts\``, query: { per_page: "100" }, retryCount: 3, returns: { artifacts: "array" } }), { version: "2.7", label: "Read the result of the fix Action" })
  .step("runResult", script(script_runResult, { returns: { kind: "string", number: "number", url: "string" } }), { version: "1.1", label: "Pull request, issue, comment or nothing" })
  .return({ kind: out("runResult", "kind"), number: out("runResult", "number"), url: out("runResult", "url"), finished: v("runEnded") }, { name: "waitForFixEnd", version: "1.0", label: "End" })
  .layout({ nodes: {
    // The steps in the loop have places relative to it. On the canvas they are in columns 2 and 3 of row 0.
    waitForFixStart: place(0), waitRun: at(column(1), 32, dim(672, 320)), pause: at(192, 112), readRun: at(384, 112), readArtifacts: place(5), runResult: place(6), waitForFixEnd: place(7),
  } })
  .stickyNotes(rule("ruleWait", "**Checks every 2 minutes, for up to 12 hours.**\n\nThe result comes from the name of the Action's artifact, for example `result-pr-25`. Without one, a person gets a task.", 32));

// The Action only commented, because the fault is already open on GitHub. That alone is no reason to
// end in silence: the task for it may be closed or forgotten. The wait gives a second run of the flow,
// whose Action has just opened the pull request or issue, the time to create its task.
const trackedFlow = flow("tracked").name("Is someone on it already?")
  .input({ title: types.string, process: types.string, thread: types.number, tasksFilter: types.string }).output({ withSomeone: types.boolean })
  .step("pauseTracked", delay({ duration: "PT5M" }), { version: "1.0", label: "Wait 5 minutes" })
  .step("readTasksAgain", http({ ...ORCHESTRATOR, url: "/odata/Tasks/UiPath.Server.Configuration.OData.GetTasksAcrossFoldersForAdmin", query: { $filter: input("tasksFilter"), $orderby: "Id desc", $top: "100", $select: "Id,Title" }, retryCount: 2, returns: { value: "array" } }), { version: "2.7", label: "Read the open tasks of this process" })
  .step("sameTask", script(script_sameTask, { returns: { found: "boolean" } }), { version: "1.1", label: "Look for this fault" })
  .return({ withSomeone: out("sameTask", "found") }, { name: "trackedEnd", version: "1.0", label: "End" })
  .layout({ nodes: { trackedStart: place(0), pauseTracked: place(1), readTasksAgain: place(2), sameTask: place(3), trackedEnd: place(4) } })
  .stickyNotes(rule("ruleTracked", "**Open on GitHub does not mean that someone works on it.**\n\nOnly an open task for this fault, or for the same pull request or issue, lets the flow end quietly. It may not be older than 3 days. Otherwise a person gets a task."));

// 5. Only the commit that was approved gets merged. When GitHub refuses, its answer goes into the task.
// A pull request that somebody already merged by hand is no refusal: GitHub answers that it is merged
// (200 with merged: true, seen on 2026-12-20).
const reviewFlow = flow("reviewFix").name("Review the pull request")
  .input({ repo: types.string, number: types.number, title: types.string, owner: types.string, app: types.string, modelReason: types.string, evidence: types.object }).output({ result: types.string, answer: types.object })
  .step("readPr", http({ ...GITHUB, url: js`\`/repos/\${$vars.start.output.repo}/pulls/\${$vars.start.output.number}\``, retryCount: 3, returns: { number: "number", html_url: "string", title: "string", body: "string", head: "object" } }), { version: "2.7", label: "Read the pull request" })
  .stepSwitch("mergeApproval", hitl({ variant: "quick-form", title: js`"Approve the fix #" + $vars.start.output.number + ": " + $vars.start.output.title`, priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: input("owner") } }, fields: [{ id: "prlink", label: "Pull request", type: "string", direction: "input", value: out("readPr", "body.html_url") }, { id: "prsummary", label: "Fix summary (what broke, root cause, change, build)", type: "string", direction: "input", value: out("readPr", "body.body"), controlType: "textarea" }, { id: "model", label: "Model used and why", type: "string", direction: "input", value: input("modelReason") }, { id: "process", label: "Process", type: "string", direction: "input", value: js`$vars.start.output.evidence.process`, controlType: "textarea" }, { id: "application", label: "Application", type: "string", direction: "input", value: input("app") }, { id: "jobkey", label: "Job key", type: "string", direction: "input", value: js`$vars.start.output.evidence.jobKey`, controlType: "textarea" }, { id: "error", label: "Error", type: "string", direction: "input", value: js`$vars.start.output.evidence.error`, controlType: "textarea" }, { id: "jev", label: "Jev's answers", type: "string", direction: "input", value: js`$vars.start.output.evidence.jev`, controlType: "textarea" }, { id: "screen", label: "Gemini's screen answer", type: "string", direction: "input", value: js`$vars.start.output.evidence.screen`, controlType: "textarea" }, { id: "screenshot", label: "Screenshot link", type: "string", direction: "input", value: js`$vars.start.output.evidence.screenshot`, controlType: "textarea" }, { id: "mergenotes", label: "Notes", type: "string", direction: "output", controlType: "textarea", description: "Expected when you reject: they are posted on the pull request." }], outcomes: ["Approve merge", "Reject"], outcomePorts: true }), [
    { value: "Approve merge", body: (a) => a
      .step("merge", http({ ...GITHUB, returns: { merged: "boolean", message: "string" }, url: js`\`/repos/\${$vars.start.output.repo}/pulls/\${$vars.start.output.number}/merge\``, method: "PUT", headers: JSON_BODY, body: js`JSON.stringify({ merge_method: "squash", sha: $vars.readPr.output.body.head.sha })` }), { version: "2.7", label: "Squash-merge the approved commit" })
      .stepToRef("error", "endReview") },
    { value: "Reject", body: (r) => r
      .step("rejectNote", script(script_rejectNote, { returns: { body: "string" } }), { version: "1.1", label: "Write the comment for GitHub" })
      .step("commentReject", http({ ...GITHUB, url: js`\`/repos/\${$vars.start.output.repo}/issues/\${$vars.start.output.number}/comments\``, method: "POST", headers: JSON_BODY, body: js`($vars.rejectNote.output.body)` }), { version: "2.7", label: "Post the notes on the pull request" })
      .step("closePr", http({ ...GITHUB, url: js`\`/repos/\${$vars.start.output.repo}/pulls/\${$vars.start.output.number}\``, method: "PATCH", headers: JSON_BODY, body: "{\"state\":\"closed\"}", returns: { state: "string" } }), { version: "2.7", label: "Close the pull request" }) },
  ], { version: "1.9", label: "Review the fix pull request" })
  .return({ result: js`$vars.closePr?.output ? "rejected" : $vars.merge?.output?.body?.merged === true ? "merged" : "not_merged"`, answer: js`($vars.merge?.output || {})` }, { name: "endReview", version: "1.0", label: "End: merged, rejected or refused by GitHub" })
  .layout({ nodes: { reviewFixStart: place(0), readPr: place(1), mergeApproval: place(2), merge: place(3), rejectNote: place(3, 1), commentReject: place(4, 1), closePr: place(5, 1), endReview: place(6) } })
  .stickyNotes(rule("ruleReview", "**Merges only the approved commit.** If the pull request changed or GitHub refuses, a person gets a task.\n\nOne that was already merged by hand counts as merged."));

const NOTHING = { lane: js`""`, verdicts: js`({})`, model: js`""`, modelReason: js`""`, pullRequestUrl: js`""` };
const DECIDED = { lane: out("route", "lane"), verdicts: out("route", "verdicts"), model: out("route", "model"), modelReason: out("route", "modelReason"), pullRequestUrl: out("waitForFix", "url") };
// What the final task says, to the person who can act or to the contact.
const TOLD = [
  { id: "what", label: "What happened", type: "string", direction: "input", value: out("explain", "what"), controlType: "textarea" },
  { id: "link", label: "Link", type: "string", direction: "input", value: out("explain", "link") },
  { id: "process", label: "Process", type: "string", direction: "input", value: out("explain", "process") },
  { id: "application", label: "Application", type: "string", direction: "input", value: out("explain", "application") },
  { id: "jobkey", label: "Job key", type: "string", direction: "input", value: out("explain", "jobKey") },
  { id: "error", label: "Error", type: "string", direction: "input", value: out("explain", "jobError"), controlType: "textarea" },
  { id: "logtail", label: "Log tail", type: "string", direction: "input", value: out("explain", "logTail"), controlType: "textarea" },
  { id: "jev", label: "Jev's answers", type: "string", direction: "input", value: out("explain", "jev"), controlType: "textarea" },
  { id: "screen", label: "Gemini's screen answer", type: "string", direction: "input", value: out("explain", "screen"), controlType: "textarea" },
  { id: "screenshot", label: "Screenshot link", type: "string", direction: "input", value: out("explain", "screenshot"), controlType: "textarea" },
  { id: "reasons", label: "Why this lane", type: "string", direction: "input", value: out("explain", "reasons"), controlType: "textarea" },
  { id: "personnote", label: "Note", type: "string", direction: "output", controlType: "textarea", description: "What you did outside the flow." }
];

export default flow("50bf435b-effc-4b3e-9a8b-ecdbcd2c68d8")
  .schemaVersion("1.9").name("FaultTriage").definitions(DEFS).openTails()
  .trigger(onEvent({ connector: "uipath-http-webhook", event: "http-webhook", filters: [{ field: "request_body", contains: "job.faulted" }], connection: "6cac6605-f52b-4b8e-bc61-3d06bc4972c9", folder: FOLDER }), { version: "1.0.0", label: "Receive the fault webhook" })
  .output({ outcome: types.string, lane: types.string, verdicts: types.object, model: types.string, modelReason: types.string, pullRequestUrl: types.string })
  .var("cfgJevModel", types.string, "jev-1.14.0")
  .var("cfgGeminiModel", types.string, "gemini-decision-1")
  .var("cfgSimpleModel", types.string, "claude-sonnet-5-5")
  .var("cfgComplexModel", types.string, "claude-opus-5-5")
  .var("cfgCloseBelow", types.number, 0.3)
  .var("cfgAppPick", types.number, 0.6)
  .var("cfgUiStep", types.number, 0.5)
  .var("cfgTextEnough", types.number, 0.5)
  .var("cfgCredScreen", types.number, 0.6)
  .var("cfgCredCause", types.number, 0.7)
  .var("cfgInfraScreen", types.number, 0.6)
  .var("cfgInfraCause", types.number, 0.7)
  .var("cfgCodeCause", types.number, 0.7)
  .var("cfgCodeFix", types.number, 0.6)
  .var("cfgCodeScreen", types.number, 0.5)
  .var("cfgSimpleMaxBig", types.number, 0.3)
  .var("cfgSimpleMaxInvestigate", types.number, 0.5)
  .var("cfgContact", types.string, "owner@example.com")
  .var("cfgWorkflowFile", types.string, "uipath-autofix.yml")
  .var("cfgSameFault", types.number, 0.9)
  .var("cfgMaybeSame", types.number, 0.5)
  .var("cfgCloseCause", types.number, 0.5)
  .step("check", subflow(checkFlow, { message: out("start", "request_body") }), { label: "Check the message" })
  .stepToRef("error", "explain")
  .step("config", subflow(configFlow, { processName: out("check", "fault.processName") }), { label: "Read the setup of the process" })
  .stepToRef("error", "explain")
  .branch("notOurs", js`$vars.check.output.known !== true || $vars.config.output.rows.length === 0`, (t) => t
    .return({ ...NOTHING, outcome: js`$vars.check.output.known === true ? "not_mapped" : "refused"` }, { name: "endNotOurs", version: "1.0", label: "End: unknown job or process" }), (e) => e, { version: "1.4", label: "Unknown job or process?" })
  .step("onIt", subflow(onItFlow, { fault: out("check", "fault"), sameFault: v("cfgSameFault"), maybeSame: v("cfgMaybeSame"), jevModel: v("cfgJevModel") }), { label: "Is someone already on it?" })
  .stepToRef("error", "explain")
  .branch("isHandled", js`$vars.onIt.output.quiet === true`, (t) => t
    .return({ ...NOTHING, outcome: js`"already_handled"`, modelReason: out("onIt", "reason") }, { name: "endHandled", version: "1.0", label: "End: already being handled" }), (e) => e, { version: "1.4", label: "Already being handled?" })
  .step("askText", subflow(askTextFlow, { fault: out("check", "fault"), rows: out("config", "rows"), jevModel: v("cfgJevModel") }), { label: "Jev reads the error and the log" })
  .stepToRef("error", "explain")
  // A missing answer makes both conditions false, without an error: a decision has no error exit. The route step then reports it.
  .branch("closeIt", js`$vars.askText.output.answers?.is_real?.noul < $vars.cfgCloseBelow && Math.max($vars.askText.output.answers?.cause?.probabilities?.credentials, $vars.askText.output.answers?.cause?.probabilities?.infrastructure, $vars.askText.output.answers?.cause?.probabilities?.code_defect) < $vars.cfgCloseCause`, (t) => t
    .return({ ...NOTHING, outcome: js`"closed"`, lane: js`"closed"`, verdicts: js`({ jev: $vars.askText.output.answers, gemini: "not asked: Jev reads no real issue" })` }, { name: "endClosed", version: "1.0", label: "End: no real issue, closed" }), (e) => e, { version: "1.4", label: "Jev reads no real issue?" })
  .branch("needScreen", js`$vars.askText.output.shot.found === true && $vars.askText.output.answers?.ui_step?.noul >= $vars.cfgUiStep && $vars.askText.output.answers?.text_enough?.noul < $vars.cfgTextEnough`, (t) => t
    .step("askScreen", subflow(askScreenFlow, { folderId: out("check", "fault.folderId"), shot: out("askText", "shot"), geminiModel: v("cfgGeminiModel") }), { label: "Gemini looks at the screenshot" })
    .stepToRef("error", "explain"), (e) => e, { version: "1.4", label: "Look at the screenshot?" })
  .step("route", script(script_route, { returns: { lane: "string", model: "string", modelReason: "string", verdicts: "object", evidence: "object", dispatchBody: "object" } }), { version: "1.1", label: "Pick the fix lane and Claude model" })
  .stepToRef("error", "explain")
  .step("findOwner", script(script_findOwner, { returns: { app: "string", appProbability: "number", ownerColumn: "string", ownerEmail: "string", matches: "number", ownerMissing: "boolean", ownerInvalid: "string", repo: "string", baseBranch: "string", repoMissing: "boolean" } }), { version: "1.1", label: "Find the owner and the repository" })
  .stepToRef("error", "explain")
  .branch("canFix", js`$vars.route.output.lane === "code" && !$vars.findOwner.output.ownerMissing && !$vars.findOwner.output.repoMissing`, (t) => t
    .step("dispatch", http({ ...GITHUB, returns: { workflow_run_id: "number", html_url: "string" }, url: js`\`/repos/\${$vars.findOwner.output.repo}/actions/workflows/\${$vars.cfgWorkflowFile}/dispatches\``, method: "POST", headers: JSON_BODY, body: js`(JSON.stringify({ ref: $vars.findOwner.output.baseBranch, inputs: $vars.route.output.dispatchBody, return_run_details: true }))` }), { version: "2.7", label: "Start the fix Action" })
    .stepToRef("error", "explain")
    .step("waitForFix", subflow(waitFlow, { repo: out("findOwner", "repo"), runId: out("dispatch", "body.workflow_run_id") }), { label: "Wait for the fix Action" })
    .stepToRef("error", "explain")
    .switch("byResult", out("waitForFix", "kind"), [
      // In the order of the exits: the first goes up, the second straight on, the rest down.
      { value: "comment", label: "Comment", body: (c) => c
        .step("tracked", subflow(trackedFlow, { title: out("onIt", "title"), process: out("check", "fault.processName"), thread: js`$vars.config.output.rows.every((r) => r.repo === $vars.findOwner.output.repo) ? $vars.waitForFix.output.number : 0`, tasksFilter: out("check", "fault.tasksFilter") }), { label: "Is someone on it already?" })
        .stepToRef("error", "explain")
        .branch("onGitHub", js`$vars.tracked.output.withSomeone === true`, (t2) => t2
          .return({ ...DECIDED, outcome: js`"already_tracked"` }, { name: "endTracked", version: "1.0", label: "End: someone is on it" }), (n) => n.stepToRef("explain"), { version: "1.4", label: "Someone has a task for it?" }) },
      { value: "pr", label: "Pull request", body: (p) => p
        .step("reviewFix", subflow(reviewFlow, { repo: out("findOwner", "repo"), number: out("waitForFix", "number"), title: out("onIt", "title"), owner: out("findOwner", "ownerEmail"), app: out("findOwner", "app"), modelReason: out("route", "modelReason"), evidence: out("route", "evidence") }), { label: "A person reviews the pull request" })
        .stepToRef("error", "explain")
        .branch("reviewed", js`$vars.reviewFix.output.result !== "not_merged"`, (t2) => t2
          .return({ ...DECIDED, outcome: out("reviewFix", "result") }, { name: "endReviewed", version: "1.0", label: "End: merged, or rejected and closed" }), (n) => n.stepToRef("explain"), { version: "1.4", label: "Merged or rejected?" }) },
    ], (d) => d, { version: "1.4", label: "What did the fix Action do?" }), (n) => n, { version: "1.4", label: "Can the code be fixed?" })
  .step("explain", script(script_explain, { returns: { to: "string", title: "string", what: "string", link: "string", process: "string", application: "string", jobKey: "string", jobError: "string", logTail: "string", jev: "string", screen: "string", screenshot: "string", reasons: "string", lane: "string", verdicts: "object", pullRequestUrl: "string" } }), { version: "1.1", label: "Say what happened and who can act" })
  .step("tellPerson", hitl({ variant: "quick-form", title: "=js:$vars.explain.output.title", priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: "=js:$vars.explain.output.to" } }, fields: TOLD, outcomes: ["Done"] }), { version: "1.9", label: "Tell the person who can act" })
  // A task that cannot be given to its person goes to the contact, with the reason. If that fails too, the run fails.
  .onError((h) => h
    .step("tellContact", hitl({ variant: "quick-form", title: "=js:$vars.explain.output.title", priority: "Medium", recipient: { channels: ["ActionCenter"], assignee: { type: "user", value: "=js:$vars.cfgContact" } }, fields: [
      { id: "undelivered", label: "Why it came to you", type: "string", direction: "input", value: js`"This task could not be given to " + $vars.explain.output.to + ": " + (($vars.tellPerson?.error?.message) || "no details") + "\\nPass it on, or correct the address in FaultTriageConfig."`, controlType: "textarea" },
      ...TOLD], outcomes: ["Done"] }), { version: "1.9", label: "Give the task to the contact" })
    .return({ ...NOTHING, outcome: js`"handed_to_contact"`, lane: out("explain", "lane"), verdicts: out("explain", "verdicts"), pullRequestUrl: out("explain", "pullRequestUrl") }, { name: "endToldContact", version: "1.0", label: "End: handed to the contact" }))
  .return({ ...NOTHING, outcome: js`"handed_to_person"`, lane: out("explain", "lane"), verdicts: out("explain", "verdicts"), pullRequestUrl: out("explain", "pullRequestUrl") }, { name: "endTold", version: "1.0", label: "End: handed to a person" })
  // The main line is one row. Quiet endings and detours are above it, the way to a person below it: there
  // all lines run into one. A column stays free after a quiet ending, so that it is under its own note.
  .layout({
    nodes: {
      start: place(0), check: place(1), config: place(2), notOurs: place(3), endNotOurs: place(4, -1),
      onIt: place(5), isHandled: place(6), endHandled: place(7, -1),
      askText: place(8), closeIt: place(9), endClosed: place(10, -1), needScreen: place(10), askScreen: place(11, -1), route: place(12), findOwner: place(13),
      // Three exits need a higher step; its middle stays on the row.
      canFix: place(14), dispatch: place(15), waitForFix: place(16), byResult: at(column(17), row(0) - 16, dim(96, 128)),
      reviewFix: place(18), reviewed: place(19), endReviewed: place(20), tracked: place(18, -1), onGitHub: place(19, -1), endTracked: place(20, -1),
      explain: place(20, 1), tellPerson: place(21, 1), endTold: place(22, 1), tellContact: place(21, 2), endToldContact: place(22, 2),
    },
    edges: {
      "check->explain": down(1, 0, 1), "config->explain": down(2, 0, 1), "onIt->explain": down(5, 0, 1), "askText->explain": down(8, 0, 1), "askScreen->explain": down(11, -1, 1),
      "route->explain": down(12, 0, 1), "findOwner->explain": down(13, 0, 1), "canFix->explain": down(14, 0, 1), "dispatch->explain": down(15, 0, 1), "waitForFix->explain": down(16, 0, 1),
      "byResult->explain": down(17, 0, 1, 80), "reviewFix->explain": down(18, 0, 1), "reviewed->explain": down(19, 0, 1), "tracked->explain": down(18, -1, 1), "onGitHub->explain": down(19, -1, 1),
      "tellPerson->tellContact": down(21, 1, 2),
    },
  })
  // The numbers and names are those of "How it decides" in the README.
  .stickyNotes([
    note("noteCheck", "blue", 0, 4, "### 1. Check the message\nLooks the job up in Orchestrator and uses only what it finds there. Then reads the owners and the repository of the process from FaultTriageConfig.\n\n**Ends here** if the job is unknown, did not fail or is in a folder that the flow may not see, or if the process has no rows in the table."),
    note("noteOnIt", "yellow", 5, 7, "### 2. Is someone on it?\n**Ends here** if the same fault failed just before, or has an open task from the last 3 days."),
    note("noteCause", "green", 8, 13, "### 3. Find the cause\nJev reads the error and the log. Gemini looks at the screenshot only if the robot failed on a screen and the text is not enough.\nTheir answers decide: sign-in, system, code or unsure. That picks the owner and, for code, the Claude model.\n\n**Ends here** if Jev reads no real issue."),
    note("noteFix", "blue", 14, 17, "### 4. Fix a bug\nOnly if the cause is in the code and the owner and repository are known. Starts the fix Action on GitHub and waits up to 12 hours for its result."),
    note("noteMerge", "yellow", 18, 20, "### 5. Merge\nThe code reviewer approves or rejects the pull request. Only the approved commit is merged. A rejected pull request is closed with the reviewer's notes.\n\n**Ends here** too if the fault was already open on GitHub and someone has an open task for it."),
    note("notePerson", "pink", 20, 22, "### A person takes over\nWhatever the flow cannot finish becomes one task that says what happened, with a link: a sign-in or system problem, an unsure cause, no pull request, a refused merge, a fault that is open on GitHub without a task, or a step that broke.\n\nA task that cannot be given to its person goes to the contact.", row(3) + 16),
  ])
  .build();

function script_readEvent($vars: FlowVars) {
  // Anyone who knows the webhook address can send a message, so nothing in it is trusted: it only
  // says which job to look up. A message that cannot be read looks up a job that does not exist.
  let e = Object.create(null);
  try { e = JSON.parse($vars.start.output.message) || e; } catch (x) { /* not JSON: e stays empty */ }
  const key = String((e.Job || {}).Key || "");
  const folder = String(e.OrganizationUnitId || "");
  return {
    jobKey: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key) ? key.toLowerCase() : "00000000-0000-0000-0000-000000000000",
    folderId: /^\d{1,15}$/.test(folder) ? folder : "0",
  };
}

function script_facts($vars: FlowVars) {
  const ev = $vars.readEvent.output;
  // Orchestrator's own record of the job, or null when there is no such failed job.
  let job: any = null;
  if ($vars.lookupJob?.error) {
    const problem = $vars.lookupJob?.output || {};
    const status = Number(problem.status || 0);
    // Orchestrator itself says 400, 403 or 404: the folder does not exist, or the flow may not see it. That
    // counts as an unknown job. The same status from the connection stops every fault, so it needs a person.
    const answered = problem.message === "Received failure from vendor system";
    if (!answered || (status !== 400 && status !== 403 && status !== 404)) {
      throw new Error("Orchestrator did not return job " + ev.jobKey + " (" + (status || "no status") + "). "
        + [problem.message, problem.detail].filter(Boolean).join(" · ").slice(0, 600));
    }
  } else {
    job = $vars.lookupJob?.output.body.value[0] || null;
  }
  const known = job !== null && job.State === "Faulted";
  const processName = known ? String(job.ReleaseName) : "";
  const time = Date.parse(known ? String(job.EndTime) : "");
  const end = isNaN(time) ? Date.now() : time;
  const quoted = "'" + processName.replace(/'/g, "''") + "'";
  // Orchestrator hands the search for tasks on to another service and decodes it on the way, so an & or #
  // breaks it, also when encoded. Only the parts of the name without such characters are searched for, the
  // five longest. The number in the title then decides.
  const inTitle = (": " + processName + ", ").split(/[!-&*+\/;-@[-^`{-~]+/).filter((x) => x.trim() !== "")
    .sort((x, y) => y.length - x.length).slice(0, 5)
    .map((x) => " and contains(Title, '" + x.replace(/'/g, "''") + "')").join("");
  return {
    known: known,
    jobKey: ev.jobKey,
    jobId: known ? Number(job.Id) : 0,
    folderId: ev.folderId,
    processName: processName,
    // What a person reads: one process can run in several folders, each with its own accounts.
    place: processName + ", folder " + String((known && job.OrganizationUnitFullyQualifiedName) || ev.folderId),
    processKey: known ? String((job.Release && job.Release.ProcessKey) || job.ReleaseName) : "",
    error: known ? String(job.Info || "Orchestrator has no error text for this job.") : "",
    faultedAt: new Date(end).toISOString(),
    // Encoded, because the Orchestrator connection passes query values on as they are: an & in the name of
    // a process would cut the filter off.
    faultsFilter: encodeURIComponent("State eq 'Faulted' and ReleaseName eq " + quoted
      + " and EndTime le " + new Date(end).toISOString() + " and EndTime ge " + new Date(end - 7 * 864e5).toISOString()),
    // A task that nobody closed in 3 days no longer hides its fault: it may be forgotten.
    tasksFilter: encodeURIComponent("Status ne 'Completed'" + inTitle + " and CreationTime ge " + new Date(end - 3 * 864e5).toISOString()),
  };
}

function script_explain($vars: FlowVars) {
  // Everything that needs a person comes here: one task, for the one who can act on it. Nothing
  // ends in silence. The order matters: what happened last counts.
  const f = $vars.check?.output?.fault || {};
  const route = $vars.route?.output || { lane: "", evidence: {}, verdicts: {} };
  const owner = $vars.findOwner?.output || {};
  const result = { kind: $vars.waitForFix?.output?.kind, number: $vars.waitForFix?.output?.number, url: $vars.waitForFix?.output?.url || "" };
  const evidence = route.evidence;
  const contact = $vars.cfgContact;
  const says = (e: any) => [e.status, e.message, e.detail]
    .filter((x) => x !== undefined && x !== null && x !== "" && x !== "Received failure from vendor system")
    .map((x) => String(x).replace(/^HTTP Status: \d+ - /, "")).join(" · ").slice(0, 900);
  // Only an HTTP step keeps its error in output. A sub-flow's error is that of the step that failed in it.
  const steps: [string, any][] = [
    ["Looking up the job in Orchestrator", $vars.check?.error],
    ["Reading the setup of the process from Data Fabric (FaultTriageConfig)", $vars.config?.error],
    ["Comparing the fault with earlier faults and open tasks", $vars.onIt?.error],
    ["Reading the robot log and asking Jev", $vars.askText?.error],
    ["Asking Gemini about the screenshot", $vars.askScreen?.error],
    ["Reading the answers of Jev and Gemini", $vars.route?.error],
    ["Finding the owner and the repository", $vars.findOwner?.error],
    ["Starting the fix Action on GitHub", $vars.dispatch?.error ? $vars.dispatch?.output : null],
    ["Waiting for the fix Action on GitHub", $vars.waitForFix?.error],
    ["Looking for an open task of this fault", $vars.tracked?.error],
    ["Handling the pull request on GitHub", $vars.reviewFix?.error],
  ];
  const broken = steps.find((x) => Boolean(x[1]));
  // In the title, so that the same bug in another folder finds this task (script_sameTask).
  const thread = " #" + result.number;

  let ask = "Decide what to do";
  let what = "The evidence does not say clearly whether this is a problem with the system, the sign-in or the code. No fix was started.";
  let to = owner.ownerEmail || contact;
  const link = result.url || $vars.dispatch?.output?.body?.html_url || "";
  if (broken) {
    ask = "FaultTriage stopped";
    what = "FaultTriage could not finish, so this fault needs you.\nStep: " + broken[0] + "\nProblem: " + (says(broken[1]) || "no details")
      // Posting the notes or closing can fail after the decision. Then the pull request still looks open.
      + ($vars.reviewFix?.error ? "\nIf its approval task is already completed with Reject, do not merge the pull request: read the notes in that task and close it on GitHub." : "");
    to = contact;
  } else if ($vars.reviewFix?.output?.result === "not_merged") {
    ask = "Not merged" + thread;
    what = "You approved pull request #" + result.number + ", but GitHub did not merge it: " + (says($vars.reviewFix?.output?.answer || {}) || "no confirmation")
      + "\nIf it changed after you approved it, look at the new changes first, then merge or close it on GitHub.";
  } else if (result.kind === "issue") {
    ask = "Read the diagnosis" + thread;
    what = "The fix Action opened no pull request. Issue #" + result.number + " says why, and what it found."
      + "\nClose the issue when you are done. While it is open, the Action may only add a comment there when the fault comes back.";
  } else if (result.kind === "comment") {
    ask = "Still open on GitHub" + thread;
    what = "This fault is already open on GitHub as" + thread + ", so the fix Action only added a comment there. There is no open task for" + thread + " from the last 3 days, so maybe nobody is working on it."
      + "\nIf you still have an older task for" + thread + ", use that one. If not, finish or close" + thread + " on GitHub. While it is open, the Action starts no new fix for this fault.";
  } else if (result.kind === "merged") {
    ask = "Fixed, but the fault is back";
    what = "The fix for this fault, pull request #" + result.number + ", is already merged, but the job still failed. Check that the new version is published and that the process uses it. If it is, the fix was not enough.";
  } else if (result.kind === "none") {
    ask = "No result from the fix Action";
    what = $vars.waitForFix?.output?.finished
      ? "The fix Action ended without a pull request, an issue or a comment. It failed, was stopped, is switched off or reached its daily limit. The run says which."
      : "The fix Action has not finished after 12 hours.";
  } else if (owner.ownerMissing) {
    ask = "Add the owner";
    const at = "process " + f.processName + ", application " + owner.app;
    what = (!owner.app
      ? "It is not clear which application of process " + f.processName + " failed, so FaultTriage could not pick an owner from FaultTriageConfig. If an application is missing there, add it. If not, describe it better in appDescription."
      : owner.matches === 1 && owner.ownerInvalid
        ? "In FaultTriageConfig, the " + owner.ownerColumn + " of " + at + " is \"" + owner.ownerInvalid + "\". It must be the e-mail address of one user."
      : owner.matches === 1
        ? "FaultTriageConfig has no " + owner.ownerColumn + " for " + at + "."
        : "FaultTriageConfig has " + owner.matches + " rows for " + at + ". It needs exactly one.")
      + "\nNobody else was told about this fault.";
    to = contact;
  } else if (route.lane === "code") {
    ask = "Add the repository";
    what = "This is a fault in the code, but FaultTriageConfig has " + (owner.repo ? "the repository \"" + owner.repo + "\"" : "no repository") + " for process " + f.processName + (owner.app ? ", application " + owner.app : "") + ". It must look like owner/name. No fix was started.";
    to = contact;
  } else if (route.lane === "infra") {
    ask = "Restore the system";
    what = "The target system or the network looks down. No fix was started.";
  } else if (route.lane === "creds") {
    ask = "Fix the sign-in";
    what = "The robot's sign-in failed or its password has expired. No fix was started.";
  }
  return {
    to: to,
    title: ask + ": " + ($vars.onIt?.output?.title || f.processName || "unknown process"),
    what: what,
    link: link,
    process: f.place || f.processName || "",
    application: owner.app || "",
    jobKey: f.jobKey || "",
    jobError: f.error || "",
    logTail: $vars.askText?.output?.logTail || "",
    jev: evidence.jev || "",
    screen: evidence.screen || "",
    screenshot: evidence.screenshot || "",
    reasons: evidence.reasons || "",
    lane: route.lane,
    verdicts: route.verdicts,
    pullRequestUrl: result.kind === "pr" ? result.url : "",
  };
}

function script_configList($vars: FlowVars) {
  const rows = $vars.configRows.output.results;
  if (!Array.isArray(rows)) throw new Error("FaultTriageConfig returned no list.");
  // A cell that only looks filled counts as empty.
  const text = (x: any) => String(x === undefined || x === null ? "" : x).trim();
  return { results: rows.map((r: any) => ({
    appName: text(r.appName), appDescription: text(r.appDescription), platformOwner: text(r.platformOwner), credentialsOwner: text(r.credentialsOwner),
    codeReviewer: text(r.codeReviewer), repo: text(r.repo), baseBranch: text(r.baseBranch),
  })) };
}

function script_compare($vars: FlowVars) {
  const f = $vars.start.output.fault;
  // The part of an error that stays the same when the fault comes back: the exception, the next line
  // of its message and the place, without ids, dates, times and long numbers. Short numbers stay,
  // because HTTP 401 and HTTP 503 are different faults. uipath-autofix tells faults apart by the same
  // parts (canonicalInfo in triage/src/signature.ts). Change both together.
  const essence = (info: string) => {
    const lines = info.split(/\r?\n/);
    const first = lines.findIndex((l) => /^\s*[A-Za-z_][\w.`]*(Exception|Error)\b[^:]*:/.test(l));
    const activities = lines.filter((l) => /^\s*at [^\s"(][^"(]*".*"\s*$/.test(l));
    // The robot runs a coded workflow inside an activity of its own: at MainActivityChild "Main".
    const inCode = activities.length === 0 || activities.some((l) => /^\s*at \S+ActivityChild "/.test(l));
    const code = inCode ? codePlace(lines) : [];
    if (first < 0 && activities.length === 0) return info;
    if (first < 0) return code.concat(inCode ? lines.filter((l) => l.trim() !== "").slice(0, 1) : [], activities).join("\n");
    // "Validation failed:" says nothing without its next line. Data such as JSON, and a long id, differ each time.
    const next = lines.slice(first + 1).filter((l) => l.trim() !== "").slice(0, 1).filter((l) => !/^\s*(at |File "|---|[{[<])/.test(l))
      .map((l) => l.replace(/\b[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, "<id>").replace(/\b(?=[A-Za-z_]*\d[\d_]*[A-Za-z][A-Za-z_]*\d)\w{8,}\b/g, "<id>"));
    // That line comes last: a long one must not push the activities out of what is compared.
    return code.concat([lines[first]], activities, next).join("\n");
  };
  // Code has no activity names. The innermost function of the project's own code tells two faults with
  // the same message apart. The path and the line number are left out: they change with each version.
  const codePlace = (lines: string[]) => {
    const calls = lines.filter((l) => /^\s*at [^\s"(][^"(]*\(/.test(l) && !/node_modules|node:|\(<anonymous>\)/.test(l));
    const own = calls.filter((l) => !/^\s*at (System|Microsoft|UiPath|Newtonsoft|CallSite)\./.test(l));
    // .NET knows the file of the project's own code, but not that of a library.
    const call = own.find((l) => / in .+:line \d+\s*$/.test(l)) || own[0] || calls[0];
    if (call !== undefined) return [call.slice(0, call.indexOf("(")).trim().replace(/\bNamespace_\w+/, "Namespace")];
    const python = lines.filter((l) => /^\s*File "[^"]+", line \d+/.test(l)).reverse();
    const frame = python.find((l) => !/site-packages|dist-packages|[\\/]lib[\\/]python|[\\/]python\d+[\\/]lib[\\/]|"</i.test(l)) || python[0];
    return frame === undefined ? [] : [frame.trim().replace(/^File ".*?([^"\\/]+)", line \d+/, "$1")];
  };
  const stable = (info: string) => essence(info).toLowerCase()
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<id>")
    .replace(/\d{4}-\d{2}-\d{2}([t ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?z?/g, "<date>")
    .replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/g, "<date>")
    .replace(/\b\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?\b/g, "<time>")
    .replace(/\b0x[0-9a-f]+\b/g, "<hex>")
    .replace(/\d{4,}/g, "<n>")
    .replace(/\s+/g, " ").trim().slice(0, 500);
  // The fault number: equal faults of one process in one folder get the same one. It is in every task
  // title. The folder counts, because the same process in another folder may have other accounts.
  const numberOf = (info: string) => {
    const text = f.processName + "\n" + f.folderId + "\n" + stable(info);
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return ("000000" + h.toString(36)).slice(-6);
  };
  const quarter = (iso: string) => Math.floor(Date.parse(iso) / 9e5);

  const number = numberOf(f.error);
  const others = $vars.readFaults.output.body.value
    .filter((j: any) => j.Key !== f.jobKey && j.EndTime)
    .map((j: any) => ({ id: Number(j.Id), end: String(j.EndTime), info: String(j.Info || "Orchestrator has no error text for this job.") }))
    .map((j: any) => ({ ...j, number: numberOf(j.info) }));
  const open: string[] = $vars.readTasks.output.body.value
    .map((t: any) => (/\(#([0-9a-z]{6})\)\s*$/.exec(String(t.Title)) || ["", ""])[1])
    .filter((n: string) => n !== "");

  // Same burst: failed earlier in the same quarter of an hour. The first one in a quarter goes on.
  const now = Date.parse(f.faultedAt);
  const burst = others.filter((o: any) => quarter(o.end) === quarter(f.faultedAt)
    && (Date.parse(o.end) < now || (Date.parse(o.end) === now && o.id < f.jobId)));
  const inBurst = burst.some((o: any) => o.number === number);
  const withSomeone = open.indexOf(number) >= 0;

  // Differently worded faults that Jev may compare with: one example per fault number, from this
  // burst or with an open task. Only the full error texts tell them apart, not the task titles.
  const seen: string[] = [];
  const candidates = burst.concat(others.filter((o: any) => open.indexOf(o.number) >= 0))
    .filter((o: any) => o.number !== number && seen.indexOf(o.number) < 0 && seen.push(o.number) > 0)
    .slice(0, 5);
  const names = candidates.map((_: any, i: number) => "earlier_" + (i + 1));

  const firstLine = (f.error.split(/\r?\n/).find((l) => l.trim() !== "") || "no error text").trim().replace(/\s+/g, " ");
  const short = firstLine.length > 70 ? firstLine.slice(0, 69).trim() + "…" : firstLine;
  return {
    number: number,
    // Ends every task title. readTasks finds the open tasks of a process by it.
    title: f.processName + ", " + short + " (#" + number + ")",
    quiet: inBurst || withSomeone,
    reason: withSomeone ? "A task for this fault is still open." : inBurst ? "The same fault already failed in this quarter of an hour." : "",
    askSame: !inBurst && !withSomeone && $vars.start.output.sameFault > 0 && candidates.length > 0,
    state: Object.assign({ process: f.processName, new_error: f.error.slice(0, 2000) },
      Object.fromEntries(candidates.map((c: any, i: number) => [names[i], c.info.slice(0, 2000)]))),
    numbers: Object.fromEntries(candidates.map((c: any, i: number) => [names[i], c.number])),
    questions: Object.fromEntries(names.map((n: string) => [n, {
      type: "noul",
      instructions: "`new_error` and `" + n + "` come from two runs of the same robot process. Do both runs fail because of the same underlying problem, so that solving it once would stop both errors?",
      criteria: {
        true: "One problem explains both errors, even when the wording, the step or the values differ. Example: the same system is down, the same password has expired, or the same line of code fails.",
        false: "They are separate problems that each need their own solution, even when the error type or the wording is alike. Example: the same exception at two unrelated steps.",
      },
    }])),
  };
}

function script_handled($vars: FlowVars) {
  const c = $vars.compare.output;
  // Without an answer from Jev the fault counts as a new one.
  const answers = c.askSame && !$vars.askSameFault?.error && $vars.askSameFault?.output ? $vars.askSameFault.output.answers || {} : {};
  const closest = Object.keys(answers).reduce((top, k) => (Number(answers[k].noul) || 0) > top.p ? { p: Number(answers[k].noul), fault: c.numbers[k] } : top, { p: 0, fault: "" });
  // Three outcomes. Staying quiet tells nobody, so it needs a clear yes. In between, the fault goes
  // on as usual and its task says which fault it may belong to.
  const on = $vars.start.output.sameFault > 0;
  const same = on && closest.p >= $vars.start.output.sameFault;
  const maybe = on && !same && closest.p >= $vars.start.output.maybeSame;
  return {
    quiet: c.quiet || same,
    reason: c.quiet ? c.reason : same ? "Jev: the same problem as fault #" + closest.fault + ", which is already being handled (" + closest.p + ")." : "",
    hint: maybe && !c.quiet ? "Possibly the same problem as fault #" + closest.fault + " (" + closest.p + "). If that one has a task, look there first." : "",
  };
}

function script_findShot($vars: FlowVars) {
  // A robot that works on a screen takes a screenshot when it fails, puts it in a storage bucket and
  // logs where: "Failure screenshot uploaded to bucket <bucket> as <path>". The newest line counts.
  // The path must contain the job key, so that a log line cannot point to the picture of another job.
  // No such line means no screenshot, and then Gemini is not asked.
  const jobKey = $vars.start.output.fault.jobKey.toLowerCase();
  const line = /^Failure screenshot uploaded to bucket (.+?) as (.+\.(png|jpe?g))\s*$/i;
  const hits = $vars.getLogs.output.body.value.map((r: any) => line.exec(String(r.Message)))
    .filter((m: any) => m !== null && m[2].toLowerCase().includes(jobKey) && !m[2].split(/[\\/]/).includes(".."));
  const bucket = hits.length > 0 ? hits[0][1].trim() : "";
  const path = hits.length > 0 ? hits[0][2].trim() : "";
  return {
    found: hits.length > 0,
    bucket: bucket,
    path: path,
    mimeType: /\.png$/i.test(path) ? "image/png" : "image/jpeg",
    // Encoded, because the Orchestrator connection passes query values on as they are.
    bucketFilter: encodeURIComponent("Name eq '" + bucket.replace(/'/g, "''") + "'"),
    pathQuery: encodeURIComponent(path),
  };
}

function script_buildJev($vars: FlowVars) {
  const ev = $vars.start.output.fault;
  // The newest 20 lines; Jev and the people read them oldest to newest. Jev refuses a text that is too
  // long, so it gets the start of a huge error and of a huge line.
  const rows: any[] = $vars.getLogs.output.body.value.slice(0, 20).reverse();
  const tail = (max: number) => rows.map((r: any) => "[" + r.Level + "] " + String(r.Message).slice(0, max)).join("\n");
  const logTail = tail(1e6);
  const state = "Process: " + ev.processName + "\n"
    + "Error: " + ev.error.slice(0, 20000) + "\n"
    + "Robot log tail, oldest to newest:\n" + tail(2000);
  // One option per application mapped to this process in FaultTriageConfig.
  const owners = $vars.start.output.rows;
  const apps = owners
    .filter((r, i) => owners.findIndex((x) => x.appName === r.appName) === i)
    .map((r, i) => ({ key: "app_" + (i + 1), name: r.appName, text: r.appName + ": " + r.appDescription }));
  const appQuestion = apps.length === 0 ? {} : {
    app: {
      type: "choice",
      instructions: "Which application did the robot fail on?",
      criteria: {
        ...Object.fromEntries(apps.map((x) => [x.key, x.text])),
        none_of_these: "None of the listed applications.",
      },
    },
  };
  const questions = {
    is_real: {
      type: "noul",
      instructions: "Does this failure need someone to act? Answer no for an outcome the process reported on purpose, such as an invoice refused as already submitted.",
      criteria: { true: "Someone has to act: the run failed for a reason nobody intended.", false: "The process reported this outcome on purpose; nobody has to act." },
    },
    cause: {
      type: "choice",
      instructions: "Which cause explains this failure?",
      criteria: {
        infrastructure: "The target system or the network is down or erroring.",
        credentials: "The robot's sign-in failed or its password expired.",
        code_defect: "The automation's logic is wrong for valid input.",
        other: "Something else.",
      },
    },
    ui_step: {
      type: "noul",
      instructions: "Did the robot fail on a screen step: finding, clicking, typing into or reading something on screen?",
    },
    text_enough: {
      type: "noul",
      instructions: "Do the error and the log alone show what went wrong, without seeing the screen? Answer no when the screen could show something the text doesn't, such as a changed page, a sign-in or expired-password page, or an error page.",
    },
    fix_in_code: {
      type: "noul",
      instructions: "Can a change to the automation's code alone fix this failure, with no change to the target system, its data or the robot's credentials?",
    },
    fix_complexity: {
      type: "score",
      instructions: "How big is the code change that would fix this failure?",
      criteria: [
        "One-line change at the failing line.",
        "Small change in one workflow.",
        "New logic or changes across workflows.",
        "Redesign, or not scopable from the evidence.",
      ],
    },
    needs_investigation: {
      type: "noul",
      instructions: "Is the root cause not visible in the error or the log, so the fixer must explore the code, the data or the target app first?",
    },
    ...appQuestion,
  };
  return {
    logTail: logTail,
    state: state,
    questions: questions,
    apps: apps,
  };
}

function script_buildGemini($vars: FlowVars) {
  const body = {
    model: $vars.start.output.geminiModel,
    input: [
      { type: "text", text: "Screenshot of the browser at the moment an unattended robot failed:\n" },
      { type: "image", uri: $vars.getShotLink.output.body.Uri, mime_type: $vars.start.output.shot.mimeType },
    ],
    questions: {
      screen_state: {
        type: "choice",
        instructions: "Which screen is the robot on in this screenshot?",
        criteria: {
          app_normal: "The normal working screen, possibly showing a validation or rejection message.",
          login_or_password_expired: "A sign-in page or a page saying the password has expired.",
          error_page: "An error page, such as a 503 or a browser error.",
          other: "Anything else.",
        },
      },
    },
  };
  return { requestBody: JSON.stringify(body) };
}

function script_route($vars: FlowVars) {
  const ev = $vars.check.output.fault;
  const a: any = $vars.askText.output.answers;
  // Asked when the screen gate (needScreen) let Gemini run, the screenshot could be opened and Gemini
  // answered. Otherwise the lane follows from the text alone, and the evidence says why.
  const shot = $vars.askText.output.shot;
  const onScreen = a.ui_step.noul >= $vars.cfgUiStep && a.text_enough.noul < $vars.cfgTextEnough;
  const seen = $vars.askScreen?.output || {};
  const gem = seen.answers || {};
  // An answer without probabilities is no answer.
  const asked = seen.asked === true && Boolean(gem.screen_state?.probabilities);
  // There was a link to the screenshot, but no answer about it.
  const silent = !asked && Boolean(seen.link);
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const file = shot.found ? shot.path + " in bucket " + shot.bucket : "";

  const j = {
    isReal: a.is_real.noul,
    uiStep: a.ui_step.noul,
    textEnough: a.text_enough.noul,
    credentials: a.cause.probabilities.credentials,
    infrastructure: a.cause.probabilities.infrastructure,
    codeDefect: a.cause.probabilities.code_defect,
    fixInCode: a.fix_in_code.noul,
    complexity: a.fix_complexity.score,
    // The chance that the fix is more than a small change. The score alone can hide a split answer.
    bigChange: a.fix_complexity.probabilities["2"] + a.fix_complexity.probabilities["3"],
    investigate: a.needs_investigation.noul,
  };
  const g: any = asked ? gem.screen_state.probabilities : {};

  // Lane: first match wins, screen evidence first. Gemini not asked is by design, not a failure.
  let lane = "unsure";
  let why = "no rule matched";
  if (asked && g.login_or_password_expired >= $vars.cfgCredScreen) {
    lane = "creds"; why = "Gemini login_or_password_expired " + r2(g.login_or_password_expired) + " >= " + $vars.cfgCredScreen;
  } else if (asked && g.error_page >= $vars.cfgInfraScreen) {
    lane = "infra"; why = "Gemini error_page " + r2(g.error_page) + " >= " + $vars.cfgInfraScreen;
  } else if (j.credentials >= $vars.cfgCredCause) {
    lane = "creds"; why = "Jev credentials " + r2(j.credentials) + " >= " + $vars.cfgCredCause;
  } else if (j.infrastructure >= $vars.cfgInfraCause) {
    lane = "infra"; why = "Jev infrastructure " + r2(j.infrastructure) + " >= " + $vars.cfgInfraCause;
  } else if (j.codeDefect >= $vars.cfgCodeCause && j.fixInCode >= $vars.cfgCodeFix && (!asked || g.app_normal >= $vars.cfgCodeScreen)) {
    lane = "code";
    why = "Jev code_defect " + r2(j.codeDefect) + ", fix_in_code " + r2(j.fixInCode)
      + (asked ? ", Gemini app_normal " + r2(g.app_normal) : silent ? ", Gemini did not answer" : ", Gemini not asked");
  }

  // Claude model (code lane only).
  let model = "";
  let modelReason = "";
  if (lane === "code") {
    const simple = j.bigChange < $vars.cfgSimpleMaxBig && j.investigate < $vars.cfgSimpleMaxInvestigate;
    model = simple ? $vars.cfgSimpleModel : $vars.cfgComplexModel;
    modelReason = model + ": complexity " + r2(j.complexity) + ", chance of a larger change " + r2(j.bigChange) + ", needs investigation " + r2(j.investigate);
  }

  const jevText = "is_real " + r2(j.isReal) + "; ui_step " + r2(j.uiStep) + "; text_enough " + r2(j.textEnough)
    + "; cause: credentials " + r2(j.credentials) + ", infrastructure " + r2(j.infrastructure) + ", code_defect " + r2(j.codeDefect)
    + "; fix_in_code " + r2(j.fixInCode) + "; fix_complexity " + r2(j.complexity) + "; needs_investigation " + r2(j.investigate);
  const screenText = asked
    ? "login_or_password_expired " + r2(g.login_or_password_expired) + ", error_page " + r2(g.error_page) + ", app_normal " + r2(g.app_normal)
    : (!onScreen ? "not asked: ui_step " : silent ? "Gemini did not answer (" + (seen.problem || "no probabilities") + "): ui_step " : shot.found ? "screenshot could not be opened: ui_step " : "no screenshot of this job in the robot log: ui_step ") + r2(j.uiStep) + ", text_enough " + r2(j.textEnough);

  const logTail: string = $vars.askText.output.logTail;
  return {
    lane: lane,
    model: model,
    modelReason: modelReason,
    verdicts: { jev: a, gemini: asked ? gem : null, laneReason: why },
    evidence: {
      process: ev.place || ev.processName,
      jobKey: ev.jobKey,
      error: ev.error,
      logTail: logTail,
      // First what matters to the person: this may be a fault that is already being handled.
      jev: ($vars.onIt.output.hint ? $vars.onIt.output.hint + "\n" : "") + jevText,
      screen: screenText,
      reasons: "Lane " + lane + ": " + why + (modelReason ? ". Model " + modelReason : ""),
      screenshot: seen.link ? seen.link + "\nThe link works for 24 hours. The file is " + file + "." : file || "none of this job in the robot log",
    },
    // Inputs of the uipath-autofix caller (all strings); the log tail keeps its newest 4,000 characters.
    // GitHub prints them in the run log as they are: robots must not log personal data or secrets.
    dispatchBody: {
      job_key: ev.jobKey,
      process_key: ev.processKey,
      decided_action: "fix",
      decided_model: model,
      info: ev.error.slice(0, 20000),
      log_tail: logTail.slice(-4000),
      triage_notes: "Jev: " + jevText + "\nScreen (Gemini): " + screenText + "\nModel: " + modelReason,
      pr_branch: "fix/" + ev.jobKey,
    },
  };
}

function script_findOwner($vars: FlowVars) {
  const lane = $vars.route.output.lane;
  const column = lane === "infra" ? "platformOwner" : lane === "creds" ? "credentialsOwner" : "codeReviewer";
  // Jev's pick counts only for a mapped application and from cfgAppPick up.
  const answer = $vars.askText.output.answers.app;
  const picked = $vars.askText.output.apps.find((x) => answer && x.key === answer.choice);
  const appProbability = picked ? answer.probabilities[picked.key] : 0;
  const app = picked && appProbability >= $vars.cfgAppPick ? picked.name : "";
  const all = $vars.config.output.rows;
  // A fault often does not name its application. It does not have to when the choice changes nothing: for an
  // unsure fault when all applications of the process have the same code reviewer, for a fix when they also
  // have the same repository and branch.
  const same = (value: (r: any) => string) => all.every((r: any) => value(r) === value(all[0]));
  const anyRow = same((r) => r.codeReviewer) && (lane === "unsure" || (lane === "code" && same((r) => r.repo) && same((r) => r.baseBranch || "main")));
  const rows = app === "" && anyRow ? all.slice(0, 1) : all.filter((r: any) => r.appName === app);
  const row: any = rows.length === 1 ? rows[0] : {};
  // A task for an address that is not one fails, and then reaches nobody. Such a cell goes to the contact.
  const cell = row[column] || "";
  const ownerEmail = /^[^\s@,;]+@[^\s@,;]+$/.test(cell) ? cell : "";
  const repo = row.repo || "";
  return {
    app: app,
    appProbability: appProbability,
    ownerColumn: column,
    ownerEmail: ownerEmail,
    matches: rows.length,
    ownerMissing: ownerEmail === "",
    ownerInvalid: ownerEmail === "" ? cell : "",
    repo: repo,
    baseBranch: row.baseBranch || "main",
    // Only a code fix needs the repository.
    repoMissing: !/^[\w.-]+\/[\w.-]+$/.test(repo),
  };
}

function script_runResult($vars: FlowVars) {
  // The fix Action names an artifact after its result: result-pr-25, result-issue-18,
  // result-comment-7 or result-merged-12. None means that it failed, was stopped or was skipped.
  const repo = "https://github.com/" + $vars.start.output.repo;
  const hits = $vars.readArtifacts.output.body.artifacts
    .map((a: any) => ({ at: Date.parse(a.created_at) || 0, m: /^result-(pr|issue|comment|merged)-(\d+)$/.exec(String(a.name)) }))
    .filter((a: any) => a.m !== null)
    .sort((a: any, b: any) => b.at - a.at);
  const kind = hits.length > 0 ? hits[0].m[1] : "none";
  const number = hits.length > 0 ? Number(hits[0].m[2]) : 0;
  return {
    kind: kind,
    number: number,
    // A comment can be on an issue or a pull request. GitHub sends /issues/ on to the pull request, not back.
    url: kind === "none" ? "" : repo + (kind === "pr" || kind === "merged" ? "/pull/" : "/issues/") + number,
  };
}

function script_sameTask($vars: FlowVars) {
  // Every task title ends with the number of its fault. The same bug in another folder has another
  // number but the same pull request or issue: "Approve the fix #7: <process>, ...". The search for the
  // tasks also finds processes with a longer name, and their #7 is another one, in another repository. The
  // thread is 0, which matches nothing, when the applications of this process have several repositories.
  const number = (/\(#[0-9a-z]{6}\)\s*$/.exec($vars.start.output.title) || [""])[0].trim();
  const thread = new RegExp("^[A-Za-z ]+ #" + Number($vars.start.output.thread) + ": ");
  const ours = (title: string) => thread.test(title) && title.replace(thread, "").startsWith($vars.start.output.process + ", ");
  return { found: $vars.readTasksAgain.output.body.value.map((t: any) => String(t.Title).trim())
    .some((title: string) => (number !== "" && title.endsWith(number)) || ours(title)) };
}

function script_rejectNote($vars: FlowVars) {
  const notes = String($vars.mergeApproval.output.mergenotes || "").trim();
  return { body: JSON.stringify({ body: notes === "" ? "Rejected without notes." : "Rejected:\n\n" + notes }) };
}
