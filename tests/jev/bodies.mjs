// the flow's own questions for every written case and pair
import {readFileSync,writeFileSync} from 'node:fs'; import {F} from '../functions.mjs';
const {cases,pairs}=JSON.parse(readFileSync('cases.json','utf8')); const K='00000000-0000-4000-8000-000000000001';
const own=[{appName:'Invoice portal',appDescription:'The web portal where the robot types the invoice header and lines and submits the invoice, including its sign-in, password and error pages.',team:'Code review',ownerEmail:'x'}];
const line=(s)=>{const m=/^\[(\w+)\] ([\s\S]*)$/.exec(s); return {Level:m[1],Message:m[2]}};
const out=cases.map(([name,act,lane,size,f])=>{const b=F.script_buildJev({fault:{output:{processName:'InvoiceEntry',error:f.error}},ownersOf:{output:{results:own}},getLogs:{output:{body:{value:f.log.slice().reverse().map(line)}}}}); return {kind:'case',name,body:{state:b.state,questions:b.questions,model:'jev-1.14.0'}}});
for(const [same,name,a,b] of pairs){const c=F.script_compare({cfgSameFault:0.8,fault:{output:{jobKey:K,jobId:9,processName:'InvoiceEntry',error:a,faultedAt:'2026-12-14T10:10:00.000Z'}},readFaults:{output:{body:{value:[{Id:5,Key:'k',EndTime:'2026-12-14T10:05:00.000Z',Info:b}]}}},readTasks:{output:{body:{value:[]}}}}).output??F.script_compare({cfgSameFault:0.8,fault:{output:{jobKey:K,jobId:9,processName:'InvoiceEntry',error:a,faultedAt:'2026-12-14T10:10:00.000Z'}},readFaults:{output:{body:{value:[{Id:5,Key:'k',EndTime:'2026-12-14T10:05:00.000Z',Info:b}]}}},readTasks:{output:{body:{value:[]}}}});
 if(!c.askSame) throw new Error('not asked: '+name); out.push({kind:'pair',name,body:{state:c.state,questions:c.questions,model:'jev-1.14.0'}});}
writeFileSync('bodies.json',JSON.stringify(out)); console.log(out.length);
