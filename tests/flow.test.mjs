// Tests of the flow's scripts: node --test tests/flow.test.mjs
import assert from 'node:assert/strict'; import {createHash} from 'node:crypto'; import {readFileSync, readdirSync, statSync} from 'node:fs'; import {test} from 'node:test'; import {stripTypeScriptTypes} from 'node:module'; import {F} from './functions.mjs';
const K='11111111-2222-4333-8444-555555555555';
const NRE='Object reference not set to an instance of an object.\r\n\r\nin Main.xaml\r\n    at Assign "Normalize Customer Note"\r\n    at Main "Main"\r\n\r\nSystem.NullReferenceException: Object reference not set to an instance of an object.\r\n   at X.Y()';
const hook=(o={})=>JSON.stringify({Type:'job.faulted',OrganizationUnitId:1234567,Job:{Key:K,Info:'made up',EndTime:'2026-11-23T12:55:48.243Z',Release:{Name:'Evil',ProcessKey:'Evil'}},...o});
const job={Id:9,Key:K,State:'Faulted',ReleaseName:'AutofixDemo',Release:{ProcessKey:'AutofixDemo'},EndTime:'2026-11-23T12:55:48.243Z',Info:NRE};
const event=(message)=>F.script_readEvent({start:{output:{message}}});
const facts=(body,lookup)=>F.script_facts({readEvent:{output:event(body)},lookupJob:lookup});
const found=(j)=>({output:{body:{value:j?[j]:[]}}});
test('facts come from Orchestrator, not from the message',()=>{const f=facts(hook(),found(job)); assert.equal(f.known,true); assert.equal(f.processName,'AutofixDemo'); assert.equal(f.error,NRE); assert.match(decodeURIComponent(f.faultsFilter),/ReleaseName eq 'AutofixDemo' and EndTime le 2026-11-23T12:55:48\.243Z and EndTime ge 2026-11-16T/);});
test('refuses: unknown job, job that did not fail, unreadable message, unknown folder, folder that the flow may not see',()=>{
  assert.equal(facts(hook(),found(null)).known,false); assert.equal(facts(hook(),found({...job,State:'Successful'})).known,false);
  for(const b of ['','{','null','[]','{"Job":{"Key":"1 or true"}}']){const e=event(b); assert.equal(e.jobKey,'00000000-0000-0000-0000-000000000000',b); assert.equal(e.folderId,'0');}
  for(const status of [400,403,404]) assert.equal(facts(hook(),{error:true,output:{status,message:'Received failure from vendor system'}}).known,false);});
test('a broken Orchestrator is not a refusal, and the error names the job',()=>assert.throws(()=>facts(hook(),{error:true,output:{status:502,message:'Bad gateway'}}),new RegExp(K+'.*502.*Bad gateway')));
test('a connection that the flow may not use is not a refusal, and the error says why',()=>{ // the real answer of 2026-12-17
  const refused={code:'403',message:'Integration Services operation failed',detail:"Unified HttpRequest failed with status code '403', message: Forbidden instance 1 for user 2",status:403};
  assert.throws(()=>facts(hook(),{error:true,output:refused}),new RegExp(K+' \\(403\\)\\. Integration Services operation failed · .*Forbidden instance'));
  for(const status of [400,401,404]) assert.throws(()=>facts(hook(),{error:true,output:{status}}));});
test('a quote in the process name does not break the search for its tasks',()=>assert.match(decodeURIComponent(facts(hook(),found({...job,ReleaseName:"O'Neil"})).tasksFilter),/contains\(Title, ': O''Neil, '\)/));
test('an open task counts for 3 days before the fault, then the fault goes through',()=>assert.match(decodeURIComponent(facts(hook(),found(job)).tasksFilter),/^Status ne 'Completed' and contains\(Title, ': AutofixDemo, '\) and CreationTime ge 2026-11-20T12:55:48\.243Z$/));
test('the task names the folder of the job',()=>{assert.equal(facts(hook(),found({...job,OrganizationUnitFullyQualifiedName:'Shared/PT'})).place,'AutofixDemo, folder Shared/PT'); assert.equal(facts(hook(),found(job)).place,'AutofixDemo, folder 1234567');});
const cmp=(me,others=[],titles=[],cfg=0)=>F.script_compare({start:{output:{sameFault:cfg,fault:{jobKey:K,jobId:9,processName:'AutofixDemo',error:NRE,faultedAt:'2026-11-23T12:55:48.243Z',...me}}},readFaults:{output:{body:{value:others}}},readTasks:{output:{body:{value:titles.map(Title=>({Id:1,Title}))}}}});
const arrives=(filter)=>new URL('https://x/odata?$filter='+filter+'&$top=100').searchParams.get('$filter'); // the connection puts the value into the address as it is
const NAMES=['R&D Report','R&D','Order #2','C++ Loader','50% check','100%25',"O'Neil",'Überweisung','Faturação & IVA #1 (50%+)','&#+','a/b?c=d;e','日本 😀','a&b'.repeat(33)];
test('any process name survives the address of the search for earlier faults',()=>{for(const name of NAMES){const f=arrives(facts(hook(),found({...job,ReleaseName:name})).faultsFilter); assert.ok(f.includes("'"+name.replace(/'/g,"''")+"'")&&/Z$/.test(f),f);}});
test('the search for tasks finds the titles of the flow, whether Orchestrator decodes it once or twice on the way',()=>{ // twice on 2026-12-17: "Orders & Taxes" gave 400
  const holds=(filter,title)=>{assert.match(filter,/^Status ne 'Completed'( and contains\(Title, '([^']|'')+'\)){1,5} and CreationTime ge \S+Z$/); return [...filter.matchAll(/contains\(Title, '((?:[^']|'')+)'\)/g)].every((m)=>title.includes(m[1].replace(/''/g,"'")));};
  for(const name of NAMES){const f=facts(hook(),found({...job,ReleaseName:name})).tasksFilter, once=arrives(f), title='Approve the fix #7: '+cmp({processName:name}).title;
    for(const x of [once,arrives(once)]) assert.ok(holds(x,title),x);}
  const f=arrives(facts(hook(),found({...job,ReleaseName:'R&D'})).tasksFilter); assert.ok(!holds(f,'Approve the fix #7: '+cmp({processName:'Report'}).title)); assert.ok(!holds(f,'Approve the fix #7: '+cmp({processName:'HR'}).title));});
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
test('the same error in another folder is another fault',()=>{const t=cmp({folderId:'1234567'}).title; assert.equal(cmp({folderId:'1234567'},[],[t]).quiet,true); assert.equal(cmp({folderId:'7654321'},[],[t]).quiet,false);});
const CS=(file,line,message='Object reference not set to an instance of an object.')=>`${message}\r\n\r\nSystem.NullReferenceException: ${message}\r\n   at System.Linq.Enumerable.First[TSource](IEnumerable\`1 source)\r\n   at Shop.${file}.Execute() in C:\\p\\1.0.${line}\\${file}.cs:line ${line}\r\n   at UiPath.CodedWorkflows.Run()`;
const PY=(file,line,fn='load')=>`Traceback (most recent call last):\n  File "/app/main.py", line 10, in main\n    run()\n  File "/app/v${line}/${file}", line ${line}, in ${fn}\n    return data["id"]\n  File "/usr/lib/python3.12/json/decoder.py", line 9, in decode\nKeyError: 'id'`;
const XA=(message,activity='Throw')=>`${message}\r\n\r\nin Main.xaml\r\n    at Throw "${activity}"\r\n\r\nSystem.Exception: ${message}\r\n   at Namespace_m4jghhguw7.Main_Expressions.__Expr1Get()`;
test('code: the place in the project tells two faults with the same message apart, a line or folder number does not',()=>{const n=(error)=>cmp({error}).number;
  assert.notEqual(n(CS('Login',40)),n(CS('Report',12))); assert.equal(n(CS('Login',40)),n(CS('Login',57)));
  assert.notEqual(n(PY('orders.py',22)),n(PY('suppliers.py',22))); assert.notEqual(n(PY('orders.py',22)),n(PY('orders.py',22,'save'))); assert.equal(n(PY('orders.py',22)),n(PY('orders.py',31)));
  assert.equal(cmp({error:CS('Report',12)},[],['Approve the fix: '+cmp({error:CS('Login',40)}).title]).quiet,false);});
// The layout of real coded workflows, 2026-12: the robot runs them inside generated activities.
const CODED=(file,fn,error)=>`${error}\r\n\r\nin ${file}.cs\r\n    at ${file}ActivityChild "${file}"\r\n    at ${file}Activity "${file}"\r\n    at MainActivityChild "Main"\r\n    at MainActivity "Main"\r\n\r\nSystem.NullReferenceException: ${error}\r\n   at CallSite.Target(Closure , CallSite , Object )\r\n   at Shop.${fn}(String path) in C:\\w\\${file}.cs:line 12\r\n   at Shop.${file}ActivityChild.<>c__DisplayClass13_0.<ExecuteAsync>b__5() in C:\\w\\.local\\install\\${file}+${file}Activity.cs:line 57`;
test('a real coded workflow: another function is another fault, also with a library call on top, and in the layout of the robot log',()=>{const n=(error)=>cmp({error}).number, E='Object reference not set to an instance of an object.';
  assert.notEqual(n(CODED('Main','LoadConfig.Execute',E)),n(CODED('Main','LoadData.Execute',E))); assert.equal(n(CODED('Main','LoadConfig.Execute',E)),n(CODED('Main','LoadConfig.Execute',E).replace('line 12','line 99')));
  assert.notEqual(n(CODED('Facturação','A.Execute',E)),n(CODED('Facturação','B.Execute',E)));
  const bare=(fn)=>CODED('Main',fn,E).replace(/ in C:.*$/gm,''); assert.notEqual(n(bare('LoadConfig.Execute')),n(bare('SendMail.Execute')));
  const log=(fn,message)=>CODED('Main',fn,message).replace(/System\.NullReferenceException: .*/,'System.NullReferenceException'); assert.notEqual(n(log('A.Execute','Main: x')),n(log('B.Execute','Main: x'))); assert.notEqual(n(log('A.Execute','Main: x')),n(log('A.Execute','Main: y')));
  const js=(fn)=>`TypeError: x is undefined\n    at JSON.parse (<anonymous>)\n    at get (/app/node_modules/a/b.js:1:1)\n    at ${fn} (/app/o.js:10:5)`; assert.notEqual(n(js('load')),n(js('save')));});
test('the second line of a message counts, unless it is data; a quote in an activity name does no harm',()=>{const n=(error)=>cmp({error}).number;
  assert.notEqual(n(XA('Validation failed:\r\nTotal is missing')),n(XA('Validation failed:\r\nDate is missing'))); assert.notEqual(n(XA('x','Say "hi" to A')),n(XA('x','Say "hi" to B')));
  assert.equal(n(XA('HTTP 500\r\n{"trace":"a8fZ"}')),n(XA('HTTP 500\r\n{"trace":"k2Lq"}'))); assert.equal(n(XA('x').replace('m4jghhguw7','zz9')),n(XA('x')));
  for(const [a,b] of [['Trace ID: 0HN8ABCDEF','Trace ID: 0HN9ABCDXY'],['job 3f1c2a9e-1111-4a2b-8333-444455556666','job 9a9a9a9a-1111-4c3d-8333-444455556667'],['C:\\Temp\\a1b2xk3q.tmp','C:\\Temp\\z9y8xk3q.tmp']]) assert.equal(n(XA('x\r\n'+a)),n(XA('x\r\n'+b)),a);
  assert.notEqual(n(XA('x\r\nORA-01017')),n(XA('x\r\nORA-12541'.replace('12541','942')))); assert.notEqual(n(XA('x\r\nReturn code 12')),n(XA('x\r\nReturn code 47'))); assert.notEqual(n(XA('x\r\nField Address1Line')),n(XA('x\r\nField CustomerVat2')));
  const long='a'.repeat(250)+'\r\n'+'b'.repeat(300); assert.notEqual(n(XA(long,'Post the invoice')),n(XA(long,'Cancel the order')));
  assert.notEqual(n('Login failed\r\n   at Shop.Login.Execute()'),n('Mail failed\r\n   at Shop.Login.Execute()'));});
test('two jobs without an error text have the same fault',()=>{const f=facts(hook(),found({...job,Info:null})); assert.equal(cmp({...f,jobId:9},[o('2026-11-23T12:50:00Z',null)]).quiet,true);});
test('the title has the first line of the error as it is',()=>assert.match(cmp({error:'\nNo customer jo.doe@example.com\tfound\nmore'}).title,/No customer jo\.doe@example\.com found \(#/));
test('Jev is asked only when switched on, about other faults of this burst or with an open task',()=>{const x=o('2026-11-23T12:50:00Z','HTTP 503'); assert.equal(cmp({},[x],[],0).askSame,false);
  const c=cmp({},[x,o('2026-11-23T12:51:00Z','HTTP 503',6),o('2026-11-20T12:50:00Z','HTTP 401')],[],0.8); assert.equal(c.askSame,true); assert.deepEqual(Object.keys(c.questions),['earlier_1']); assert.equal(c.state.earlier_1,'HTTP 503');
  const num=cmp({error:'HTTP 401'}).number; assert.equal(cmp({},[o('2026-11-20T12:50:00Z','HTTP 401')],[`Approve the fix: AutofixDemo, HTTP 401 (#${num})`],0.8).askSame,true);});
test('Jev: a clear yes is quiet, a maybe goes on with a hint, anything else is a new fault',()=>{const h=(answers,cfg=0.9,x={},c={})=>F.script_handled({start:{output:{sameFault:cfg,maybeSame:0.5}},compare:{output:{quiet:false,askSame:true,numbers:{earlier_1:'aaaaaa',earlier_2:'bbbbbb'},...c}},askSameFault:{output:{answers},...x}}); const n=(p,q)=>({earlier_1:{noul:p},...(q===undefined?{}:{earlier_2:{noul:q}})});
  assert.equal(h(n(0.9)).quiet,true); assert.match(h(n(0.2,0.95)).reason,/#bbbbbb.*0\.95/); assert.equal(h(n(0.95)).hint,'');
  let r=h(n(0.89)); assert.equal(r.quiet,false); assert.match(r.hint,/^Possibly the same problem as fault #aaaaaa \(0\.89\)/); assert.match(h(n(0.3,0.5)).hint,/#bbbbbb/);
  assert.deepEqual(h(n(0.49)),{quiet:false,reason:'',hint:''}); assert.deepEqual(h(n(0.99),0.9,{error:{message:'x'}}),{quiet:false,reason:'',hint:''}); assert.deepEqual(h(n(0.99),0),{quiet:false,reason:'',hint:''});
  assert.deepEqual(F.script_handled({start:{output:{sameFault:0,maybeSame:0.5}},compare:{output:{quiet:true,reason:'r',askSame:false}}}),{quiet:true,reason:'r',hint:''});});
const jev=(o={})=>({is_real:{noul:0.9},ui_step:{noul:0.1},text_enough:{noul:0.8},fix_in_code:{noul:0.8},needs_investigation:{noul:0.1},cause:{choice:'code_defect',probabilities:{credentials:0,infrastructure:0,code_defect:0.8,other:0.2}},fix_complexity:{score:0.4,confidence:0.6,probabilities:{0:0.6,1:0.4,2:0,3:0}},...o});
const CFG={cfgUiStep:0.5,cfgTextEnough:0.5,cfgCredScreen:0.6,cfgCredCause:0.7,cfgInfraScreen:0.6,cfgInfraCause:0.7,cfgCodeCause:0.7,cfgCodeFix:0.6,cfgCodeScreen:0.5,cfgSimpleMaxBig:0.3,cfgSimpleMaxInvestigate:0.5,cfgSimpleModel:'sonnet',cfgComplexModel:'opus'};
// screen: the output of the askScreen sub-flow; absent when Gemini was not asked
const rt=(answers,hint='',{shot={found:false},screen}={})=>F.script_route({...CFG,check:{output:{fault:{processName:'P',processKey:'P',jobKey:K,error:'E'}}},onIt:{output:{hint}},askText:{output:{answers,shot,logTail:'l'}},...(screen?{askScreen:{output:screen}}:{})});
test('the score of the fix size cannot hide a split answer',()=>{assert.equal(rt(jev()).model,'sonnet');
  assert.equal(rt(jev({fix_complexity:{score:1.2,confidence:0,probabilities:{0:0.6,1:0,2:0,3:0.4}}})).model,'opus');});
test('a fix starts only from 0.7, as the other lanes',()=>{const c=(p)=>jev({cause:{choice:'code_defect',probabilities:{credentials:0,infrastructure:0,code_defect:p,other:1-p}}}); assert.equal(rt(c(0.69)).lane,'unsure'); assert.equal(rt(c(0.7)).lane,'code'); assert.equal(rt(jev({fix_in_code:{noul:0.59}})).lane,'unsure'); assert.equal(rt(jev({fix_in_code:{noul:0.6}})).lane,'code');});
test('the hint opens the evidence in the task and stays out of GitHub',()=>{const r=rt(jev(),'Possibly the same problem as fault #aaaaaa (0.73).'); assert.match(r.evidence.jev,/^Possibly the same problem as fault #aaaaaa \(0\.73\)\.\nis_real 0\.9/); assert.doesNotMatch(JSON.stringify(r.dispatchBody),/Possibly/); assert.match(rt(jev()).evidence.jev,/^is_real/);});
// The screenshot: its place comes from the robot's log
const LINE='Failure screenshot uploaded to bucket CodingAgentTriage as '+K+'.png';
const shot=(...messages)=>F.script_findShot({start:{output:{fault:{jobKey:K}}},getLogs:{output:{body:{value:messages.map((Message)=>({Level:'Info',Message}))}}}});
test('the bucket and the path of the screenshot come from the log, the newest line first',()=>{
  const s=shot('InvoiceEntry execution ended',LINE,'Invoice entry failed: x'); assert.equal(s.found,true); assert.equal(s.bucket,'CodingAgentTriage'); assert.equal(s.path,K+'.png'); assert.equal(s.mimeType,'image/png');
  assert.equal(decodeURIComponent(s.bucketFilter),"Name eq 'CodingAgentTriage'");
  assert.equal(shot(LINE.replace(K,K+'/retry-2'),LINE.replace(K,K+'/retry-1')).path,K+'/retry-2.png');});
test('a screenshot counts only with the key of this job in its path',()=>{const other='99999999-2222-4333-8444-555555555555';
  for(const path of ['latest',other,K+'/../'+other,'..\\'+K]) assert.equal(shot(LINE.replace(K,path)).found,false,path);
  assert.equal(shot(LINE.replace(K,other),LINE).path,K+'.png'); assert.equal(shot(LINE.replace(K,K.toUpperCase())).found,true); assert.equal(shot(LINE.replace(K,'2026/InvoiceEntry_'+K+'_1')).found,true);});
test('any bucket name, folder and picture type survives the address',()=>{const s=shot("Failure screenshot uploaded to bucket O'Neil & Co as 2026/a b&c#"+K+".JPG"); assert.equal(s.bucket,"O'Neil & Co"); assert.equal(s.mimeType,'image/jpeg');
  assert.equal(decodeURIComponent(s.bucketFilter),"Name eq 'O''Neil & Co'"); assert.equal(decodeURIComponent(s.pathQuery),'2026/a b&c#'+K+'.JPG'); assert.doesNotMatch(s.bucketFilter+s.pathQuery,/[&#\s]/);});
test('no screenshot: another message, the words inside other text, another file type, no log',()=>{
  for(const m of ['Invoice 12 confirmed by the portal','Note: '+LINE,LINE.replace('.png','.mp4'),LINE+' and more','']) assert.equal(shot(m).found,false,m); assert.equal(shot().found,false);});
test('the log has up to 100 lines, Jev and the people read the newest 20',()=>{const value=Array.from({length:100},(_,i)=>({Level:'Info',Message:'line '+i})); value[60].Message=LINE;
  const b=F.script_buildJev({start:{output:{fault:{processName:'P',error:'E'},rows:[]}},getLogs:{output:{body:{value}}}}).logTail.split('\n'); assert.equal(b.length,20); assert.equal(b[0],'[Info] line 19'); assert.equal(b[19],'[Info] line 0');
  assert.equal(F.script_findShot({start:{output:{fault:{jobKey:K}}},getLogs:{output:{body:{value}}}}).found,true);});
test('Jev gets the start of a huge error and of huge lines, the people get all of it',()=>{const value=Array.from({length:20},(_,i)=>({Level:'Info',Message:i+'x'.repeat(9999)}));
  const b=F.script_buildJev({start:{output:{fault:{processName:'P',error:'E'.repeat(90000)},rows:[]}},getLogs:{output:{body:{value}}}}); assert.ok(b.state.length<62000,String(b.state.length)); assert.ok(b.logTail.length>200000);});
test('Gemini counts only for a failure on a screen with a screenshot that opens',()=>{
  const onScreen=jev({ui_step:{noul:0.9},text_enough:{noul:0.2}}), shot={found:true,bucket:'B',path:'x.png'};
  const screen={asked:true,link:'https://shot',answers:{screen_state:{probabilities:{app_normal:0.02,login_or_password_expired:0.95,error_page:0.02,other:0.01}}}};
  let r=rt(onScreen,'',{shot,screen}); assert.equal(r.lane,'creds'); assert.equal(r.evidence.screenshot,'https://shot\nThe link works for 24 hours. The file is x.png in bucket B.'); assert.ok(r.verdicts.gemini);
  r=rt(jev(),'',{shot}); assert.equal(r.lane,'code'); assert.equal(r.verdicts.gemini,null); assert.equal(r.evidence.screenshot,'x.png in bucket B'); assert.match(r.evidence.screen,/^not asked/);
  r=rt(onScreen); assert.equal(r.lane,'code'); assert.equal(r.verdicts.gemini,null); assert.equal(r.evidence.screenshot,'none of this job in the robot log'); assert.match(r.evidence.screen,/^no screenshot of this job in the robot log/);
  r=rt(onScreen,'',{shot,screen:{asked:false,link:'',answers:{}}}); assert.equal(r.verdicts.gemini,null); assert.equal(r.evidence.screenshot,'x.png in bucket B'); assert.match(r.evidence.screen,/^screenshot could not be opened/);});
test('when Gemini does not answer, the text decides alone and the task has the screenshot',()=>{
  const at={ui_step:{noul:0.9},text_enough:{noul:0.2}}, shot={found:true,bucket:'B',path:'x.png'}, down={asked:false,link:'https://shot',answers:{},problem:'503'};
  let r=rt(jev(at),'',{shot,screen:down}); assert.equal(r.lane,'code'); assert.match(r.verdicts.laneReason,/Gemini did not answer$/); assert.equal(r.verdicts.gemini,null);
  assert.match(r.evidence.screen,/^Gemini did not answer \(503\): ui_step 0\.9/); assert.match(r.evidence.screenshot,/^https:\/\/shot\n/); assert.match(r.dispatchBody.triage_notes,/Gemini did not answer \(503\)/);
  r=rt(jev(at),'',{shot,screen:{asked:true,link:'https://shot',answers:{},problem:''}}); assert.equal(r.lane,'code'); assert.match(r.evidence.screen,/^Gemini did not answer \(no probabilities\)/);});
test('Gemini gets the link and the type of the screenshot',()=>{const b=JSON.parse(F.script_buildGemini({start:{output:{geminiModel:'g',shot:{mimeType:'image/jpeg'}}},getShotLink:{output:{body:{Uri:'https://shot'}}}}).requestBody);
  assert.equal(b.model,'g'); assert.deepEqual(b.input[1],{type:'image',uri:'https://shot',mime_type:'image/jpeg'});});
// Choosing the row of FaultTriageConfig
const row=(appName,o={})=>({appName,appDescription:'d',platformOwner:'plat@x',credentialsOwner:'cred@x',codeReviewer:'rev@x',repo:'a/b',baseBranch:'',...o});
const own=(lane,pick,rows,p=0.9)=>F.script_findOwner({cfgAppPick:0.6,route:{output:{lane}},config:{output:{rows}},
  askText:{output:{answers:{app:{choice:pick,probabilities:{app_1:p,app_2:p}}},apps:rows.map((r,i)=>({key:'app_'+(i+1),name:r.appName}))}}});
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
test('a cell that is not one e-mail address counts as no owner, and says what it holds',()=>{
  for(const c of ['Jane Doe','a@x; b@y','a@x,b@y','@x','a@']){const o=own('code','app_1',[row('Portal',{codeReviewer:c})]); assert.equal(o.ownerMissing,true,c); assert.equal(o.ownerInvalid,c); assert.equal(o.matches,1);}
  assert.equal(own('code','app_1',two).ownerInvalid,''); assert.equal(own('creds','app_1',[row('Portal',{credentialsOwner:''})]).ownerInvalid,'');});
test('an unsure fault without an application goes to the reviewer only when all rows name the same one',()=>{
  assert.equal(own('unsure','none_of_these',two).ownerEmail,'rev@x'); assert.equal(own('unsure','none_of_these',[row('Portal'),row('Robot',{codeReviewer:'other@x'})]).ownerMissing,true);
  assert.equal(own('unsure','none_of_these',[row('Portal',{codeReviewer:''}),row('Robot',{codeReviewer:''})]).ownerMissing,true);});
test('a bug without an application gets its fix when all rows have the same reviewer, repository and branch',()=>{const none=(...rows)=>own('code','none_of_these',rows);
  for(const rows of [[row('Portal')],[row('Portal'),row('Robot')],[row('Portal'),row('Robot',{baseBranch:'main',platformOwner:'plat2@x'})]]){const o=none(...rows); assert.equal(o.ownerEmail,'rev@x'); assert.equal(o.repo,'a/b'); assert.equal(o.baseBranch,'main'); assert.equal(o.app,''); assert.equal(o.ownerMissing||o.repoMissing,false);}
  for(const other of [{repo:'a/c'},{baseBranch:'dev'},{codeReviewer:'other@x'}]) assert.equal(none(row('Portal'),row('Robot',other)).ownerMissing,true,JSON.stringify(other));
  assert.equal(own('code','app_1',[row('Portal'),row('Robot')],0.59).repo,'a/b'); for(const lane of ['infra','creds']) assert.equal(own(lane,'none_of_these',[row('Portal'),row('Robot')]).ownerMissing,true,lane);});
test('rows of the table: missing and blank cells are empty, a broken answer is an error',()=>{const l=(results)=>F.script_configList({configRows:{output:{results}}});
  assert.deepEqual(l([{appName:' Portal ',appDescription:'d',codeReviewer:'  ',repo:null}]).results,[{appName:'Portal',appDescription:'d',platformOwner:'',credentialsOwner:'',codeReviewer:'',repo:'',baseBranch:''}]); assert.throws(()=>l(undefined),/FaultTriageConfig returned no list/);});
test('result of the Action: newest name wins, anything else is none',()=>{const r=(...n)=>F.script_runResult({start:{output:{repo:'a/b'}},readArtifacts:{output:{body:{artifacts:n.map((name,i)=>({name,created_at:`2026-12-13T10:0${i}:00Z`}))}}}});
  assert.deepEqual(r('triage','result-issue-18'),{kind:'issue',number:18,url:'https://github.com/a/b/issues/18'}); assert.equal(r('result-comment-7','result-pr-25').kind,'pr'); assert.equal(r('triage','result-pr-x').kind,'none'); assert.equal(r().kind,'none');
  assert.equal(r('result-pr-25').url,'https://github.com/a/b/pull/25'); assert.equal(r('result-merged-12').url,'https://github.com/a/b/pull/12'); assert.equal(r('result-comment-7').url,'https://github.com/a/b/issues/7'); assert.equal(r().url,'');});
test('only an open task for this fault, or for the same thread on GitHub, means that someone is on it',()=>{const s=(...titles)=>F.script_sameTask({start:{output:{title:'P, E (#abc123)',process:'P',thread:7}},readTasksAgain:{output:{body:{value:titles.map(Title=>({Title}))}}}}).found;
  assert.equal(s('Read the diagnosis: P, E (#zzzzzz)','Approve the fix: P, E (#abc123) '),true); assert.equal(s('Approve the fix: P, E (#abc124)','About (#abc123) and more',null),false); assert.equal(s(),false);
  assert.equal(s('Approve the fix #7: P, E (#zzzzzz)'),true); assert.equal(s('Approve the fix #70: P, E (#zzzzzz)','Approve the fix #17: P, x #7: y (#zzzzzz)','Decide what to do: P, Row #7: bad (#zzzzzz)'),false);
  assert.equal(s('Approve the fix #7: P2, E (#zzzzzz)','Read the diagnosis #7: Re P, E (#zzzzzz)'),false); // another process, whose #7 is in another repository
  assert.equal(F.script_sameTask({start:{output:{title:'',process:'P',thread:7}},readTasksAgain:{output:{body:{value:[{Title:'x'}]}}}}).found,false);});
test('reject: the notes go out as written, empty notes are said',()=>{const b=(n)=>JSON.parse(F.script_rejectNote({mergeApproval:{output:{mergenotes:n}}}).body).body; assert.equal(b(''),'Rejected without notes.'); assert.equal(b(undefined),'Rejected without notes.'); assert.equal(b('ask jo@example.com, job '+K),'Rejected:\n\nask jo@example.com, job '+K);});
const base={cfgContact:'me@x',check:{output:{known:true,fault:{processName:'P',jobKey:K,error:'E'}}},onIt:{output:{title:'P, E (#abc123)'}},askText:{output:{logTail:'l'}},
  findOwner:{output:{ownerEmail:'rev@x',app:'A',matches:1,ownerMissing:false,repo:'a/b',repoMissing:false}},route:{output:{lane:'code',evidence:{screenshot:'s'},verdicts:{}}}};
const ex=(x)=>F.script_explain({...base,...x});
const came=(kind,number=0,url='',finished=true)=>({waitForFix:{output:{kind,number,url,finished}}});
test('explain: what came out of the fix names the right person, reason and link',()=>{
  const url='https://github.com/a/b/issues/18', dispatch={output:{body:{html_url:'https://run'}}};
  let e=ex({dispatch,...came('issue',18,url)}); assert.equal(e.to,'rev@x'); assert.equal(e.link,url); assert.equal(e.title,'Read the diagnosis #18: P, E (#abc123)'); assert.equal(e.logTail,'l'); assert.equal(e.jobKey,K); assert.equal(e.screenshot,'s'); assert.equal(e.pullRequestUrl,'');
  assert.match(e.what,/opened no pull request\. Issue #18 says why.*\nClose the issue when you are done/);
  e=ex({dispatch,...came('comment',5,url)}); assert.match(e.title,/^Still open on GitHub #5: P, E/); assert.match(e.what,/as #5, so .*no open task for #5 from the last 3 days.*\nIf you still have an older task for #5, use that one\. If not, finish or close #5/); assert.equal(e.to,'rev@x'); assert.equal(e.link,url);
  assert.match(ex(came('merged',12,url)).title,/^Fixed, but the fault is back/);
  e=ex({dispatch,...came('none')}); assert.equal(e.link,'https://run'); assert.match(e.what,/failed, was stopped/); assert.match(ex(came('none',0,'',false)).what,/12 hours/);
  const reviewFix={output:{result:'not_merged',answer:{status:409,message:'Received failure from vendor system',detail:'HTTP Status: 409 - Head branch was modified'}}};
  e=ex({dispatch,...came('pr',25,'u'),reviewFix}); assert.match(e.title,/^Not merged/); assert.match(e.what,/#25, .*: 409 · Head branch was modified/); assert.equal(e.to,'rev@x'); assert.equal(e.link,'u'); assert.equal(e.pullRequestUrl,'u');
  assert.match(ex({...came('pr',25,'u'),reviewFix:{output:{result:'not_merged',answer:{body:{merged:false}}}}}).what,/no confirmation/);});
test('explain: a system, a sign-in or an unsure fault goes to its owner',()=>{const lane=(l)=>ex({route:{output:{lane:l,evidence:{},verdicts:{}}}});
  assert.match(lane('infra').title,/^Restore the system: P, E/); assert.match(lane('creds').title,/^Fix the sign-in: P, E/); assert.match(lane('unsure').title,/^Decide what to do: P, E/);
  for(const l of ['infra','creds','unsure']){assert.equal(lane(l).to,'rev@x'); assert.match(lane(l).what,/No fix was started\.$/);}});
test('explain: a missing owner or repository goes to the contact',()=>{
  const noRepo={ownerEmail:'rev@x',app:'A',matches:1,ownerMissing:false,repo:'',repoMissing:true}, noOwner=(x)=>({findOwner:{output:{ownerMissing:true,ownerColumn:'codeReviewer',app:'A',repoMissing:true,...x}}});
  let e=ex({findOwner:{output:noRepo}}); assert.equal(e.to,'me@x'); assert.match(e.title,/^Add the repository/); assert.match(e.what,/has no repository for process P, application A/);
  assert.match(ex({findOwner:{output:{...noRepo,repo:'https://github.com/a/b'}}}).what,/"https:\/\/github\.com\/a\/b"/);
  assert.match(ex({findOwner:{output:{...noRepo,app:''}}}).what,/has no repository for process P\. It must/);
  assert.match(ex({findOwner:{output:noRepo},route:{output:{lane:'unsure',evidence:{},verdicts:{}}}}).title,/^Decide what to do/);
  e=ex(noOwner({matches:0,app:''})); assert.equal(e.to,'me@x'); assert.match(e.title,/^Add the owner/); assert.match(e.what,/not clear which application of process P failed/);
  assert.match(ex(noOwner({matches:2})).what,/has 2 rows for process P, application A\. It needs exactly one\./); assert.match(ex(noOwner({matches:1})).what,/has no codeReviewer for process P, application A/);
  e=ex(noOwner({matches:1,ownerInvalid:'Jane Doe'})); assert.equal(e.to,'me@x'); assert.match(e.what,/the codeReviewer of process P, application A is "Jane Doe"\. It must be the e-mail address of one user\./);});
test('explain: when a step breaks, the contact reads which one and why',()=>{
  let e=F.script_explain({cfgContact:'me@x',check:{error:{message:'Error invoking script task',detail:'Orchestrator did not return job '+K+' (502)'}}});
  assert.equal(e.to,'me@x'); assert.match(e.title,/^FaultTriage stopped: unknown process/); assert.match(e.what,new RegExp('Step: Looking up the job in Orchestrator\nProblem: .*'+K+' \\(502\\)'));
  e=ex({route:undefined,findOwner:undefined,askText:{error:{status:500,message:'down'}}}); assert.match(e.what,/Step: Reading the robot log and asking Jev\nProblem: 500 · down/); assert.equal(e.to,'me@x'); assert.equal(e.jobKey,K); assert.match(e.title,/P, E/);
  e=ex({dispatch:{error:true,output:{status:404,message:'Received failure from vendor system',detail:'HTTP Status: 404 - Not Found'}}}); assert.match(e.what,/Step: Starting the fix Action on GitHub\nProblem: 404 · Not Found/);
  e=ex({dispatch:{output:{body:{html_url:'https://run'}}},waitForFix:{error:{message:'y'}}}); assert.equal(e.link,'https://run'); assert.equal(e.to,'me@x'); assert.doesNotMatch(e.what,/Reject/);
  e=ex({...came('pr',25,'u'),reviewFix:{error:{status:429,message:'limit'}}}); assert.match(e.what,/completed with Reject, do not merge/); assert.equal(e.link,'u');
  e=ex({...came('comment',5,'u'),tracked:{error:{status:500,message:'down'}}}); assert.match(e.what,/Step: Looking for an open task of this fault\nProblem: 500 · down/);});
// Seen live: the End of a sub-flow returns null for an output with the name of one of its steps. No check of the CLI finds it.
test('no output of a sub-flow has the name of one of its steps or variables',()=>{const source=readFileSync(new URL('../source/FaultTriage.flow.ts',import.meta.url),'utf8');
  const flows=source.split(/^(?=const \w+Flow = flow\()/m).slice(1).map(f=>f.slice(0,f.indexOf(';\n'))); assert.equal(flows.length,(source.match(/subflow\(\w+Flow,/g)||[]).length);
  for(const f of flows){const outputs=[...f.match(/\.output\(\{(.*?)\}\)/)[1].matchAll(/(\w+):/g)].map(m=>m[1]), names=[...f.matchAll(/\.(?:step|stepSwitch|branch|switch|doWhile|var)\("(\w+)"/g)].map(m=>m[1]);
    assert.ok(outputs.length>0&&names.length>1); assert.deepEqual(outputs.filter(o=>names.includes(o)),[],f.slice(0,40));}});
// scripts/build.sh notes which source it built. A change to the wiring, a threshold or the layout needs a new build too.
test('the solution was built from this source',()=>{const at=(f)=>new URL('../source/'+f,import.meta.url), hash=createHash('sha256');
  for(const name of readdirSync(at('')).filter((f)=>f.endsWith('.ts')).sort()) hash.update(name+'\n'+readFileSync(at(name),'utf8').replace(/\r\n/g,'\n'));
  assert.equal(readFileSync(at('built.sha256'),'utf8').trim(),hash.digest('hex'),'the source was changed after the last build: run scripts/build.sh');});
// Packing drops retryCount without a word, see scripts/build.sh.
test('the built flow is the one of this source, and its retries have the names that the package keeps',()=>{const text=readFileSync(new URL('../solution/FaultTriage/FaultTriage.flow',import.meta.url),'utf8'), source=readFileSync(new URL('../source/FaultTriage.flow.ts',import.meta.url),'utf8');
  assert.doesNotMatch(text,/"retryCount"/); const n=(text.match(/"retryEnabled": true/g)||[]).length; assert.ok(n>0); assert.equal(n,(source.match(/retryCount: \d/g)||[]).length); assert.equal((text.match(/"retryInitialDelay": "PT1M"/g)||[]).length,n);
  // The scripts in it are those of the source, without the types. A sub-flow's start has a name of its own there.
  const plain=(t)=>t.replace(/\$vars\.\w*[sS]tart\b/g,'$vars.start').replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm,'').replace(/[\s;]+/g,''); const built=[]; (function walk(o){if(!o||typeof o!=='object') return; if(typeof o.inputs?.script==='string') built.push(plain(o.inputs.script)); Object.values(o).forEach(walk);})(JSON.parse(text));
  const bodies=[...stripTypeScriptTypes(source).matchAll(/^function (script_\w+)\(\$vars\s*\) \{\n([^]*?)\n\}$/gm)]; assert.equal(bodies.length,built.length);
  for(const [,name,body] of bodies) assert.ok(built.some(b=>b.includes(plain(body))),name+' was changed after the last build: run scripts/build.sh');
  for(const post of ['dispatch','merge','commentReject','closePr']) assert.doesNotMatch(source.split('.step("'+post+'"')[1].split('.step')[0],/retryCount/,post);});
// An older SDK leaves the exits of the outcomes out of the node, and uip 1.208.0 then refuses the flow.
test('each human task of the built flow declares the exits of its outcomes and its error',()=>{const f=JSON.parse(readFileSync(new URL('../solution/FaultTriage/FaultTriage.flow',import.meta.url),'utf8'));
  const nodes=[f,...Object.values(f.subflows||{})].flatMap(g=>g.nodes||[]).filter(n=>n.type==='uipath.human-in-the-loop.quick-form'); assert.equal(nodes.length,3);
  for(const n of nodes){const exits=(n.handleCustomization||{groups:[]}).groups.flatMap(g=>g.handles.map(h=>h.id));
    assert.deepEqual(exits,[...n.inputs.schema.outcomes.map(o=>'outcome-'+o.id),'error'],n.id);}});
// The repo is public. The contact and the owners stay placeholders: scripts/pack.sh fills in the contact.
test('no real e-mail address in the source, the solution or the rows, and the contact placeholder once in the flow',()=>{const at=(p)=>new URL('../'+p,import.meta.url);
  for(const dir of ['source','solution','data-fabric']) for(const f of readdirSync(at(dir),{recursive:true})){const p=dir+'/'+f.replace(/\\/g,'/'); if(statSync(at(p)).isFile()) for(const [a] of readFileSync(at(p),'utf8').matchAll(/[\w.%+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}\b/g)) assert.match(a,/@example\.com$/,p);}
  for(const p of ['source/FaultTriage.flow.ts','solution/FaultTriage/FaultTriage.flow']) assert.equal(readFileSync(at(p),'utf8').split('"owner@example.com"').length,2,p);});
