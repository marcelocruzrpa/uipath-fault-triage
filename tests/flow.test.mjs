// Tests of the flow's scripts: node --test tests/flow.test.mjs
import assert from 'node:assert/strict'; import {test} from 'node:test'; import {F} from './functions.mjs';
const K='11111111-2222-4333-8444-555555555555';
const NRE='Object reference not set to an instance of an object.\r\n\r\nin Main.xaml\r\n    at Assign "Normalize Customer Note"\r\n    at Main "Main"\r\n\r\nSystem.NullReferenceException: Object reference not set to an instance of an object.\r\n   at X.Y()';
const hook=(o={})=>JSON.stringify({Type:'job.faulted',OrganizationUnitId:1234567,Job:{Key:K,Info:'made up',EndTime:'2026-11-23T12:55:48.243Z',Release:{Name:'Evil',ProcessKey:'Evil'}},...o});
const job={Id:9,Key:K,State:'Faulted',ReleaseName:'AutofixDemo',Release:{ProcessKey:'AutofixDemo'},EndTime:'2026-11-23T12:55:48.243Z',Info:NRE};
const facts=(body,lookup,replay=false)=>{const readEvent={output:F.script_readEvent({eventBody:body})}; return F.script_fault({readEvent,replayed:replay,lookupJob:lookup});};
const found=(j)=>({output:{body:{value:j?[j]:[]}}});
test('facts come from Orchestrator, not from the message',()=>{const f=facts(hook(),found(job)); assert.equal(f.known,true); assert.equal(f.processName,'AutofixDemo'); assert.equal(f.error,NRE); assert.match(f.faultsFilter,/ReleaseName eq 'AutofixDemo' and EndTime le 2026-11-23T12:55:48\.243Z and EndTime ge 2026-11-16T/);});
test('refuses: unknown job, job that did not fail, unreadable message, unknown folder',()=>{
  assert.equal(facts(hook(),found(null)).known,false); assert.equal(facts(hook(),found({...job,State:'Successful'})).known,false);
  for(const b of ['','{','null','[]','{"Job":{"Key":"1 or true"}}']){const e=F.script_readEvent({eventBody:b}); assert.equal(e.jobKey,'00000000-0000-0000-0000-000000000000',b); assert.equal(e.folderId,'0');}
  for(const status of [400,403,404]) assert.equal(facts(hook(),{error:true,output:{status}}).known,false);});
test('a broken Orchestrator is not a refusal',()=>assert.throws(()=>facts(hook(),{error:true,output:{status:502,message:'Bad gateway'}}),/502/));
test('replay takes the message, with readable text',()=>{const f=facts(hook({Job:{Key:K,Info:'A \\r\\n at \\"B\\"',Release:{Name:"O'Neil",ProcessKey:'P'}},Timestamp:'2026-12-09T10:00:00Z'}),undefined,true); assert.equal(f.error,'A \n at "B"'); assert.match(f.tasksFilter,/contains\(Title, 'O''Neil'\)/); assert.equal(f.faultedAt,'2026-12-09T10:00:00.000Z');});
const cmp=(me,others=[],titles=[],cfg=0)=>F.script_compare({cfgSameFault:cfg,fault:{output:{jobKey:K,jobId:9,processName:'AutofixDemo',error:NRE,faultedAt:'2026-11-23T12:55:48.243Z',...me}},readFaults:{output:{body:{value:others}}},readTasks:{output:{body:{value:titles.map(Title=>({Id:1,Title}))}}}});
const o=(EndTime,Info=NRE,Id=5)=>({Id,Key:'k'+EndTime+Id,EndTime,Info});
test('the six real faults: the first in each quarter goes on',()=>{const T=['12:03:19.707','12:44:56.987','12:49:39.210','12:50:59.143','12:54:14.660','12:55:48.243'].map(t=>`2026-11-23T${t}Z`);
  const r=T.map((t,i)=>cmp({faultedAt:t,jobId:i+1,jobKey:'k'+t+(i+1)},T.slice(0,i+1).map((x,k)=>o(x,NRE,k+1))).quiet); assert.deepEqual(r,[false,false,false,true,true,true]);});
test('an equal fault in the quarter before does not hide this one',()=>assert.equal(cmp({},[o('2026-11-23T12:44:59Z')]).quiet,false));
test('two faults at the same moment: only the first job goes on',()=>{const t='2026-11-23T12:55:48.243Z'; assert.equal(cmp({jobId:9},[o(t,NRE,8)]).quiet,true); assert.equal(cmp({jobId:8},[o(t,NRE,9)]).quiet,false);});
test('an open task hides it, a closed one does not, whatever the earlier faults',()=>{const n=cmp({}).title; assert.match(n,/^AutofixDemo, Object reference not set .* \(#[0-9a-z]{6}\)$/); assert.equal(cmp({},[],['Approve the fix: '+n]).quiet,true);
  for(let d=1;d<6;d++) assert.equal(cmp({},[o(`2026-11-${23-d}T12:55:00Z`)]).quiet,false);});
test('another activity, HTTP status or process is another fault; ids, dates, long numbers are not',()=>{const n=(e,p='P')=>cmp({error:e,processName:p}).number;
  assert.notEqual(n(NRE),n(NRE.replace('Normalize Customer Note','Calculate VAT'))); assert.notEqual(n('HTTP 401'),n('HTTP 503')); assert.notEqual(n('x','A'),n('x','B'));
  assert.equal(n('String 2026-12-10 was not valid, order 445566'),n('String 2026-11-30 was not valid, order 998877')); assert.equal(n('Job 3f1c2a9e-1111-4222-8333-444455556666 failed at 10:20:30'),n('Job 9a9a9a9a-1111-4222-8333-444455556666 failed at 08:00:01'));});
test('personal data stays out of the title',()=>assert.match(cmp({error:'No customer jo.doe@example.com found'}).title,/No customer \[EMAIL\] found/));
test('Jev is asked only when switched on, about other faults of this burst or with an open task',()=>{const x=o('2026-11-23T12:50:00Z','HTTP 503'); assert.equal(cmp({},[x],[],0).askSame,false);
  const c=cmp({},[x,o('2026-11-23T12:51:00Z','HTTP 503',6),o('2026-11-20T12:50:00Z','HTTP 401')],[],0.8); assert.equal(c.askSame,true); assert.deepEqual(Object.keys(c.questions),['earlier_1']); assert.equal(c.state.earlier_1,'HTTP 503');
  const num=cmp({error:'HTTP 401'}).number; assert.equal(cmp({},[o('2026-11-20T12:50:00Z','HTTP 401')],[`Approve the fix: AutofixDemo, HTTP 401 (#${num})`],0.8).askSame,true);});
test('Jev: a clear yes is quiet, a maybe goes on with a hint, anything else is a new fault',()=>{const h=(answers,cfg=0.9,x={},c={})=>F.script_handled({cfgSameFault:cfg,cfgMaybeSame:0.5,compare:{output:{quiet:false,askSame:true,numbers:{earlier_1:'aaaaaa',earlier_2:'bbbbbb'},...c}},askSameFault:{output:{answers},...x}}); const n=(p,q)=>({earlier_1:{noul:p},...(q===undefined?{}:{earlier_2:{noul:q}})});
  assert.equal(h(n(0.9)).quiet,true); assert.match(h(n(0.2,0.95)).reason,/#bbbbbb.*0\.95/); assert.equal(h(n(0.95)).hint,'');
  let r=h(n(0.89)); assert.equal(r.quiet,false); assert.match(r.hint,/^Possibly the same problem as fault #aaaaaa \(0\.89\)/); assert.match(h(n(0.3,0.5)).hint,/#bbbbbb/);
  assert.deepEqual(h(n(0.49)),{quiet:false,reason:'',hint:''}); assert.deepEqual(h(n(0.99),0.9,{error:{message:'x'}}),{quiet:false,reason:'',hint:''}); assert.deepEqual(h(n(0.99),0),{quiet:false,reason:'',hint:''});
  assert.deepEqual(F.script_handled({cfgSameFault:0,cfgMaybeSame:0.5,compare:{output:{quiet:true,reason:'r',askSame:false}}}),{quiet:true,reason:'r',hint:''});});
const jev=(o={})=>({is_real:{noul:0.9},ui_step:{noul:0.1},text_enough:{noul:0.8},fix_in_code:{noul:0.8},needs_investigation:{noul:0.1},cause:{choice:'code_defect',probabilities:{credentials:0,infrastructure:0,code_defect:0.8,other:0.2}},fix_complexity:{score:0.4,confidence:0.6,probabilities:{0:0.6,1:0.4,2:0,3:0}},...o});
const CFG={cfgUiStep:0.5,cfgTextEnough:0.5,cfgCredScreen:0.6,cfgCredCause:0.7,cfgInfraScreen:0.6,cfgInfraCause:0.7,cfgCodeCause:0.7,cfgCodeFix:0.6,cfgCodeScreen:0.5,cfgSimpleMaxBig:0.3,cfgSimpleMaxInvestigate:0.5,cfgSimpleModel:'sonnet',cfgComplexModel:'opus',cfgSimpleTurns:15,cfgComplexTurns:40};
const rt=(a,hint='',cfg={})=>F.script_route({...CFG,findShot:{output:{found:false}},...cfg,fault:{output:{processName:'P',processKey:'P',jobKey:K,error:'E'}},buildJev:{output:{logTail:'l'}},askJev:{output:{answers:a}},handled:{output:{hint}}});
test('the score of the fix size cannot hide a split answer',()=>{assert.equal(rt(jev()).model,'sonnet');
  assert.equal(rt(jev({fix_complexity:{score:1.2,confidence:0,probabilities:{0:0.6,1:0,2:0,3:0.4}}})).model,'opus');});
test('a fix starts only from 0.7, as the other lanes',()=>{const c=(p)=>jev({cause:{choice:'code_defect',probabilities:{credentials:0,infrastructure:0,code_defect:p,other:1-p}}}); assert.equal(rt(c(0.69)).lane,'unsure'); assert.equal(rt(c(0.7)).lane,'code'); assert.equal(rt(jev({fix_in_code:{noul:0.59}})).lane,'unsure'); assert.equal(rt(jev({fix_in_code:{noul:0.6}})).lane,'code');});
test('the hint opens the evidence in the task and stays out of GitHub',()=>{const r=rt(jev(),'Possibly the same problem as fault #aaaaaa (0.73).'); assert.match(r.evidence.jev,/^Possibly the same problem as fault #aaaaaa \(0\.73\)\.\nis_real 0\.9/); assert.doesNotMatch(JSON.stringify(r.dispatchBody),/Possibly/); assert.match(rt(jev()).evidence.jev,/^is_real/);});
// The screenshot: its place comes from the robot's log
const LINE='Failure screenshot uploaded to bucket CodingAgentTriage as '+K+'.png';
const shot=(...messages)=>F.script_findShot({getLogs:{output:{body:{value:messages.map((Message)=>({Level:'Info',Message}))}}}});
test('the bucket and the path of the screenshot come from the log, the newest line first',()=>{
  const s=shot('InvoiceEntry execution ended',LINE,'Invoice entry failed: x'); assert.equal(s.found,true); assert.equal(s.bucket,'CodingAgentTriage'); assert.equal(s.path,K+'.png'); assert.equal(s.mimeType,'image/png');
  assert.equal(decodeURIComponent(s.bucketFilter),"Name eq 'CodingAgentTriage'");
  assert.equal(shot(LINE.replace(K,'retry-2'),LINE.replace(K,'retry-1')).path,'retry-2.png');});
test('any bucket name, folder and picture type survives the address',()=>{const s=shot("Failure screenshot uploaded to bucket O'Neil & Co as 2026/a b&c#1.JPG"); assert.equal(s.bucket,"O'Neil & Co"); assert.equal(s.mimeType,'image/jpeg');
  assert.equal(decodeURIComponent(s.bucketFilter),"Name eq 'O''Neil & Co'"); assert.equal(decodeURIComponent(s.pathQuery),'2026/a b&c#1.JPG'); assert.doesNotMatch(s.bucketFilter+s.pathQuery,/[&#\s]/);});
test('no screenshot: another message, the words inside other text, another file type, no log',()=>{
  for(const m of ['Invoice 12 confirmed by the portal','Note: '+LINE,LINE.replace('.png','.mp4'),LINE+' and more','']) assert.equal(shot(m).found,false,m); assert.equal(shot().found,false);});
test('the log has up to 100 lines, Jev and the people read the newest 20',()=>{const value=Array.from({length:100},(_,i)=>({Level:'Info',Message:'line '+i})); value[60].Message=LINE;
  const b=F.script_buildJev({fault:{output:{processName:'P',error:'E'}},configOf:{output:{results:[]}},getLogs:{output:{body:{value}}}}).logTail.split('\n'); assert.equal(b.length,20); assert.equal(b[0],'[Info] line 19'); assert.equal(b[19],'[Info] line 0');
  assert.equal(F.script_findShot({getLogs:{output:{body:{value}}}}).found,true);});
test('Gemini counts only for a failure on a screen with a screenshot that opens',()=>{
  const screen=jev({ui_step:{noul:0.9},text_enough:{noul:0.2}}), found={findShot:{output:{found:true,bucket:'B',path:'x.png'}},shotLink:'https://shot',geminiAnswers:{screen_state:{probabilities:{app_normal:0.02,login_or_password_expired:0.95,error_page:0.02,other:0.01}}}};
  let r=rt(screen,'',found); assert.equal(r.lane,'creds'); assert.equal(r.evidence.screenshot,'https://shot'); assert.ok(r.verdicts.gemini);
  r=rt(jev(),'',found); assert.equal(r.lane,'code'); assert.equal(r.verdicts.gemini,null); assert.equal(r.evidence.screenshot,'x.png in bucket B'); assert.match(r.evidence.screen,/^not asked/);
  r=rt(screen); assert.equal(r.lane,'code'); assert.equal(r.verdicts.gemini,null); assert.equal(r.evidence.screenshot,'none in the robot log'); assert.match(r.evidence.screen,/^no screenshot in the robot log/);
  for(const step of ['findBucket','getShotLink']){r=rt(screen,'',{...found,[step]:{error:true}}); assert.equal(r.verdicts.gemini,null); assert.equal(r.evidence.screenshot,'x.png in bucket B'); assert.match(r.evidence.screen,/^screenshot could not be opened/);}});
// Choosing the row of FaultTriageConfig
const row=(appName,o={})=>({appName,appDescription:'d',platformOwner:'plat@x',credentialsOwner:'cred@x',codeReviewer:'rev@x',repo:'a/b',baseBranch:'',...o});
const own=(lane,pick,rows,p=0.9)=>F.script_findOwner({cfgAppPick:0.6,route:{output:{lane}},configOf:{output:{results:rows}},
  askJev:{output:{answers:{app:{choice:pick,probabilities:{app_1:p,app_2:p}}}}},buildJev:{output:{apps:rows.map((r,i)=>({key:'app_'+(i+1),name:r.appName}))}}});
const two=[row('Portal'),row('Robot',{platformOwner:'plat2@x',repo:'a/c',baseBranch:'dev'})];
test('each lane takes its own owner column, from the row of the application',()=>{
  assert.deepEqual(['infra','creds','code','unsure'].map((l)=>own(l,'app_1',two).ownerEmail),['plat@x','cred@x','rev@x','rev@x']);
  const o=own('infra','app_2',two); assert.equal(o.app,'Robot'); assert.equal(o.ownerEmail,'plat2@x'); assert.equal(o.repo,'a/c'); assert.equal(o.baseBranch,'dev');});
test('an empty branch means main; only owner/name is a repository',()=>{assert.equal(own('code','app_1',two).baseBranch,'main'); assert.equal(own('code','app_1',two).repoMissing,false);
  for(const repo of ['','b','a/b/c','https://github.com/a/b','a/b ?x']) assert.equal(own('code','app_1',[row('Portal',{repo})]).repoMissing,true,repo);});
test('no owner: application not recognised, empty cell, or the same application twice',()=>{
  for(const o of [own('code','none_of_these',two),own('code','app_1',two,0.59)]){assert.equal(o.ownerMissing,true); assert.equal(o.matches,0); assert.equal(o.repoMissing,true);}
  let o=own('creds','app_1',[row('Portal',{credentialsOwner:''})]); assert.equal(o.ownerMissing,true); assert.equal(o.matches,1); assert.equal(o.ownerColumn,'credentialsOwner');
  o=own('code','app_1',[row('Portal'),row('Portal')]); assert.equal(o.ownerMissing,true); assert.equal(o.matches,2);});
test('an unsure fault without an application goes to the reviewer only when all rows name the same one',()=>{
  assert.equal(own('unsure','none_of_these',two).ownerEmail,'rev@x'); assert.equal(own('unsure','none_of_these',[row('Portal'),row('Robot',{codeReviewer:'other@x'})]).ownerMissing,true);
  assert.equal(own('unsure','none_of_these',[row('Portal',{codeReviewer:''}),row('Robot',{codeReviewer:''})]).ownerMissing,true);});
test('rows of the table: missing and blank cells are empty, a broken answer is an error',()=>{const l=(results)=>F.script_configList({configRows:{output:{results}}});
  assert.deepEqual(l([{appName:' Portal ',appDescription:'d',codeReviewer:'  ',repo:null}]).results,[{appName:'Portal',appDescription:'d',platformOwner:'',credentialsOwner:'',codeReviewer:'',repo:'',baseBranch:''}]); assert.throws(()=>l(undefined),/FaultTriageConfig returned no list/);});
test('result of the Action: newest name wins, anything else is none',()=>{const r=(...n)=>F.script_runResult({findOwner:{output:{repo:'a/b'}},readArtifacts:{output:{body:{artifacts:n.map((name,i)=>({name,created_at:`2026-12-13T10:0${i}:00Z`}))}}}});
  assert.deepEqual(r('triage','result-issue-18'),{kind:'issue',number:18,url:'https://github.com/a/b/issues/18'}); assert.equal(r('result-comment-7','result-pr-25').kind,'pr'); assert.equal(r('triage','result-pr-x').kind,'none'); assert.equal(r().kind,'none');});
test('reject: notes are cleaned, empty notes are said',()=>{const b=(n)=>JSON.parse(F.script_rejectNote({mergeApproval:{output:{mergenotes:n}}}).body).body; assert.equal(b(''),'Rejected without notes.'); assert.equal(b(undefined),'Rejected without notes.'); assert.equal(b('ask jo@example.com, job '+K),'Rejected:\n\nask [EMAIL], job '+K);});
const base={cfgContact:'me@x',fault:{output:{processName:'P',jobKey:K,error:'E'}},compare:{output:{title:'P, E (#abc123)'}},findOwner:{output:{ownerEmail:'rev@x',app:'A',matches:1,ownerMissing:false,repo:'a/b',repoMissing:false}},route:{output:{lane:'code',evidence:{logTail:'l'},verdicts:{}}},runEnded:true,pr:{}};
const ex=(x)=>F.script_explain({...base,...x});
test('explain: each ending names the right person, reason and link',()=>{
  const url='https://github.com/a/b/issues/18'; let e=ex({runResult:{output:{kind:'issue',number:18,url}}}); assert.equal(e.to,'rev@x'); assert.equal(e.link,url); assert.equal(e.title,'Read the diagnosis: P, E (#abc123)');
  assert.match(ex({runResult:{output:{kind:'merged',number:12,url}}}).title,/^Fixed, but the fault is back/);
  e=ex({dispatch:{output:{body:{html_url:'https://run'}}},runResult:{output:{kind:'none'}}}); assert.equal(e.link,'https://run'); assert.match(e.what,/failed, was stopped/);
  assert.match(ex({runEnded:false,runResult:{output:{kind:'none'}}}).what,/12 hours/);
  const noRepo={ownerEmail:'rev@x',app:'A',matches:1,ownerMissing:false,repo:'',repoMissing:true};
  e=ex({findOwner:{output:noRepo}}); assert.equal(e.to,'me@x'); assert.match(e.title,/^Add the repository/); assert.match(e.what,/has no repository for process P, application A/);
  assert.match(ex({findOwner:{output:{...noRepo,repo:'https://github.com/a/b'}}}).what,/"https:\/\/github\.com\/a\/b"/);
  assert.match(ex({findOwner:{output:noRepo},route:{output:{lane:'unsure',evidence:{},verdicts:{}}}}).title,/^Decide what to do/);
  e=ex({findOwner:{output:{ownerMissing:true,matches:0,ownerColumn:'platformOwner',app:'',repoMissing:true}}}); assert.equal(e.to,'me@x'); assert.match(e.title,/^Add the owner/); assert.match(e.what,/not clear which application of process P failed/);
  assert.match(ex({findOwner:{output:{ownerMissing:true,matches:2,ownerColumn:'codeReviewer',app:'A',repoMissing:true}}}).what,/has 2 rows for process P, application A\. It needs exactly one\./);
  e=ex({findOwner:{output:{ownerMissing:true,matches:1,ownerColumn:'codeReviewer',app:'A',repoMissing:true}}}); assert.match(e.title,/^Add the owner/); assert.match(e.what,/has no codeReviewer for process P, application A/);
  assert.match(ex({route:{output:{lane:'unsure',evidence:{},verdicts:{}}}}).title,/^Decide what to do/);
  e=ex({pr:{number:25,url:'u'},merge:{error:true,output:{status:409,message:'Received failure from vendor system',detail:'HTTP Status: 409 - Head branch was modified'}},runResult:{output:{kind:'pr',number:25}}}); assert.match(e.title,/^Not merged/); assert.match(e.what,/409 · Head branch was modified/); assert.equal(e.to,'rev@x');
  e=F.script_explain({cfgContact:'me@x',pr:{},readEvent:{output:{jobKey:K,processName:''}},fault:{error:{message:'Orchestrator did not return the job (502)'}}}); assert.equal(e.to,'me@x'); assert.match(e.title,/^FaultTriage stopped: unknown process/); assert.match(e.what,/502/);
  e=ex({route:undefined,findOwner:undefined,askJev:{error:{status:500,message:'down'}}}); assert.match(e.what,/Asking Jev\nProblem: 500 · down/); assert.equal(e.to,'me@x');});
