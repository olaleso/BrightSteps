import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import ts from 'typescript';
const dir=await mkdtemp(join(tmpdir(),'brightsteps-'));
try{
 for(const name of ['bank-types','bank-v1','critical-reading','maths-v2','english-v2','timing','bank','quiz']){
  const code=(await readFile('lib/'+name+'.ts','utf8')).replace(/(from\s+['"]\.\/)([a-z0-9-]+)(['"])/gi,'$1$2.mjs$3');
  await writeFile(join(dir,name+'.mjs'),ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);
 }
 const {getBank,BANK_SIZE}=await import(pathToFileURL(join(dir,'bank.mjs')));
 const {empty,start,answer,next,view}=await import(pathToFileURL(join(dir,'quiz.mjs')));
 let total=0;
 for(let year=1;year<=10;year++)for(const subject of ['maths','english']){
  const bank=getBank(year,subject);assert.equal(bank.length,3000);assert.equal(new Set(bank.map(x=>x.id)).size,3000);assert.equal(new Set(bank.map(x=>x.prompt)).size,3000);
  assert.ok(bank.every(x=>x.options.length===4&&new Set(x.options).size===4&&x.answer>=0&&x.answer<4&&x.explanation.length>0));total+=bank.length;
  const counts=Object.fromEntries(['fluency','reasoning','stretch'].map(d=>[d,bank.filter(x=>x.difficulty===d).length]));assert.deepEqual(counts,{fluency:450,reasoning:1650,stretch:900});const old=new Set(getBank(year,subject,1).map(q=>q.prompt));assert(!bank.some(q=>old.has(q.prompt)));console.log(year,subject,counts,new Set(bank.map(q=>q.topic)).size+' topics');
 }
 assert.equal(total,60000);
 const state=empty(), settings={year:3,subject:'maths',amount:100,relaxed:false},bank=getBank(3,'maths');
 const seen=new Set();let now=Date.now();
 for(let a=0;a<30;a++){
  start(state,settings,now);
  for(let i=0;i<100;i++){
   const q=state.active, index=q.current;
   assert(!seen.has(index),'Question repeated before exhaustion');
   seen.add(index);answer(state,q.id,index,bank[index].answer,now+10);
   if(state.active)next(state,q.id,now+=20);
  }
 }
 assert.equal(seen.size,BANK_SIZE);assert.equal(state.total,30);assert.equal(state.latest.score,100);assert.ok(state.badges.includes('perfect'));
 start(state,{...settings,amount:20},now);assert.equal(state.seen['v2:3-maths'].length,0);
 const first=state.active;answer(state,first.id,first.current,bank[first.current].answer,first.deadline+5000);
 assert.equal(state.active.answers[0].timeout,true);assert.equal(state.active.answers[0].correct,false);assert.ok(view(state,'test').quiz.feedback.timeout);
 const legacy=empty();const legacyBank=getBank(3,'maths',1);
 legacy.active={id:'old-quiz',settings:{...settings,amount:20},answers:[],current:10,deadline:now+75000,waiting:false,started:now};
 const legacyView=view(legacy,'legacy');assert.equal(legacyView.quiz.question.prompt,legacyBank[10].prompt);assert.equal(legacyView.quiz.seconds,75);
 answer(legacy,'old-quiz',10,legacyBank[10].answer,now+10);assert.equal(legacy.active.answers[0].correct,true);assert.deepEqual(legacy.seen['3-maths'],[10]);
 for(let i=1;i<20;i++){next(legacy,'old-quiz',now+=20);const q=legacy.active;answer(legacy,'old-quiz',q.current,legacyBank[q.current].answer,now+10);}
 assert.equal(legacy.latest.score,100);start(legacy,{...settings,amount:20},now);assert.equal(legacy.active.bankVersion,2);assert.equal(legacy.total,1);
 const mixed=empty(), tenBank=getBank(10,'maths');start(mixed,{year:10,subject:'maths',amount:20,relaxed:false},now);const tierCounts={fluency:0,reasoning:0,stretch:0};
 assert.equal(view(mixed,'test').quiz.seconds,180);
 for(let i=0;i<20;i++){const q=mixed.active;const item=tenBank[q.current];tierCounts[item.difficulty]++;answer(mixed,q.id,q.current,item.answer,now+1);if(mixed.active)next(mixed,q.id,now+=2);}
 assert.deepEqual(tierCounts,{fluency:3,reasoning:11,stretch:6});assert.equal(mixed.latest.score,100);
 const independent=empty();assert.equal(Object.keys(independent.seen).length,0);
 console.log('PASS: 60,000 unique items within 20 banks; valid options; full 3,000-question cycle; scoring, achievements, timing, restart, version migration and challenge mix.');
}finally{await rm(dir,{recursive:true,force:true})}
