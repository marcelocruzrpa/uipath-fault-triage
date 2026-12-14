// old and new rules on the recorded answers, with the flow's own scripts (as when there is no screenshot)
import {readFileSync} from 'node:fs'; import {F} from '../functions.mjs';
const {cases,pairs}=JSON.parse(readFileSync('cases.json','utf8')); const runs=[1,2].map(i=>JSON.parse(readFileSync(`answers${i}.json`,'utf8')));
const base={cfgUiStep:0.5,cfgTextEnough:0.5,cfgCredScreen:0.6,cfgCredCause:0.7,cfgInfraScreen:0.6,cfgInfraCause:0.7,cfgCodeScreen:0.5,cfgSimpleMaxInvestigate:0.5,cfgSimpleModel:'sonnet',cfgComplexModel:'opus',cfgSimpleTurns:15,cfgComplexTurns:40};
const go=(a,neu)=>{const p=a.cause.probabilities,top=Math.max(p.credentials,p.infrastructure,p.code_defect);
 if(a.is_real.noul<0.3&&(!neu||top<0.5)) return 'closed';
 const r=F.script_route({...base,cfgCodeCause:neu?0.7:0.6,cfgCodeFix:neu?0.6:0.7,cfgSimpleMaxBig:0.3,findShot:{output:{found:false}},fault:{output:{processName:'P',processKey:'P',jobKey:'k',error:'E'}},buildJev:{output:{logTail:''}},askJev:{output:{answers:a}},handled:{output:{hint:''}}});
 const model=r.lane!=='code'?'':neu?r.model:(a.fix_complexity.score<=1.2&&a.needs_investigation.noul<0.5?'sonnet':'opus'); return r.lane+(model?' '+model:'');};
const T={old:{},new:{}}; const add=(t,k)=>t[k]=(t[k]||0)+1;
cases.forEach(([name,act,lane],i)=>{const o=runs.map(r=>go(r[i].answers,false)),n=runs.map(r=>go(r[i].answers,true));
 for(const [t,v] of [[T.old,o],[T.new,n]]) for(const x of v){const l=x.split(' ')[0]; add(t,l===lane?'right':!act?'deliberate outcome, but not closed':l==='closed'?'REAL FAULT CLOSED IN SILENCE':l==='unsure'?'to a person instead of its lane':'wrong lane');}
 const flag=String(o)!==String(n)?'  <== changed':''; console.log(name.padEnd(28),lane.padEnd(8),'old',[...new Set(o)].join('|').padEnd(14),'new',[...new Set(n)].join('|'),flag);});
console.log(T);
const old14=readFileSync('first-pairs1.txt','utf8').split(/\r?\n/).concat(readFileSync('first-pairs2.txt','utf8').split(/\r?\n/)).filter(l=>/ full /.test(l)).map(l=>[l.startsWith('SAME'),Number(l.trim().split(/\s+/).pop())]);
const all=old14.concat(...pairs.map(([same],k)=>runs.map(r=>[same,r[cases.length+k].answers.earlier_1.noul])));
const S=all.filter(x=>x[0]).map(x=>x[1]),D=all.filter(x=>!x[0]).map(x=>x[1]); console.log('answers on same',S.length,'on different',D.length,'highest different',Math.max(...D));
for(const t of [0.5,0.6,0.7,0.8,0.9]) console.log(t,'equal pairs recognised',S.filter(x=>x>=t).length+'/'+S.length,' wrong matches',D.filter(x=>x>=t).length+'/'+D.length);
const code=cases.map((c,i)=>[c,i]).filter(([c])=>c[1]); const miss=code.filter(([c,i])=>runs.some(r=>r[i].answers.app.choice!=='app_1'||r[i].answers.app.probabilities.app_1<0.6)); console.log('application not recognised at 0.6:',miss.map(([c])=>c[0]+' ('+c[2]+')').join(', '),'|',miss.length,'of',code.length);
