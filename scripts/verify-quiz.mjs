import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import ts from 'typescript';
const dir=await mkdtemp(join(tmpdir(),'brightsteps-'));
try{
 for(const name of ['bank-types','bank-v1','critical-reading','maths-v2','english-v2','timing','curriculum-v3','bank','hints','achievements','quiz']){
  const code=(await readFile('lib/'+name+'.ts','utf8')).replace(/(from\s+['"]\.\/)([a-z0-9-]+)(['"])/gi,'$1$2.mjs$3');
  await writeFile(join(dir,name+'.mjs'),ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);
 }
 const {getBank,BANK_SIZE,BANK_VERSION}=await import(pathToFileURL(join(dir,'bank.mjs')));
 const {empty,start,repeatQuiz,answer,navigate,pause,cancel,submitQuiz,view}=await import(pathToFileURL(join(dir,'quiz.mjs')));
 const {quickHint}=await import(pathToFileURL(join(dir,'hints.mjs')));
 const {planForYear,tierPattern}=await import(pathToFileURL(join(dir,'curriculum-v3.mjs')));
 let total=0;
 for(let year=1;year<=11;year++)for(const subject of ['maths','english']){
  const bank=getBank(year,subject);assert.equal(bank.length,3000);assert.equal(new Set(bank.map(x=>x.id)).size,3000);assert.equal(new Set(bank.map(x=>x.prompt)).size,3000);
  assert.ok(bank.every(x=>x.options.length===4&&new Set(x.options).size===4&&x.answer>=0&&x.answer<4&&x.explanation.length>0));total+=bank.length;
  assert.ok(bank.every(x=>{const hint=quickHint(x.topic,subject);return hint.length>0&&hint.length<200&&hint!==x.explanation}));
  const counts=Object.fromEntries(['fluency','reasoning','stretch'].map(d=>[d,bank.filter(x=>x.difficulty===d).length]));assert.deepEqual(counts,planForYear(year));console.log(year,subject,counts,new Set(bank.map(q=>q.topic)).size+' topics');
 }
 assert.equal(total,66000);
 const state=empty(),settings={year:3,subject:'maths',amount:100,relaxed:false},bank=getBank(3,'maths');
 const seen=new Set();let now=Date.now();
 for(let attempt=0;attempt<30;attempt++){
  start(state,settings,now);
  for(let position=1;position<=100;position++){
   const q=view(state,'test',now).quiz;
   assert(!seen.has(q.index),'Question repeated before exhaustion');seen.add(q.index);
   assert.equal(q.position,position);assert(!('feedback' in q));assert(!('answer' in q.question));assert(!('explanation' in q.question));assert.equal(q.hint,null);
   answer(state,q.id,q.index,bank[q.index].answer,now+10);
   const answered=view(state,'test',now+10).quiz;assert.equal(answered.hint,quickHint(bank[q.index].topic,'maths'));assert(!('feedback' in answered));assert(!('answer' in answered.question));assert(!('explanation' in answered.question));
   if(position<100)navigate(state,q.id,position+1,now+=20,q.index);
  }
  assert(state.active,'Quiz must not submit automatically');
  submitQuiz(state,state.active.id,now+=20);
 }
 assert.equal(seen.size,BANK_SIZE);assert.equal(state.total,30);assert.equal(state.latest.score,100);assert.ok(state.badges.includes('perfect'));
 start(state,{...settings,amount:20},now);assert.equal(state.seen['v3:3-maths'].length,1);
 let q=view(state,'test',now).quiz;
 answer(state,q.id,q.index,bank[q.index].answer,now+10);
 const oldIndex=q.index,oldId=q.id;cancel(state,oldId);
 assert.equal(state.active,null);assert.equal(state.total,30);
 start(state,{...settings,amount:20},now+=100);q=view(state,'test',now).quiz;
 assert.notEqual(q.index,oldIndex);assert.notEqual(q.id,oldId);
 cancel(state,oldId);assert.equal(state.active.id,q.id,'Stale cancel cannot affect a new quiz');
 // Cancel even before answering, and replace directly from the dashboard.
 const cancelled=new Set([oldIndex,q.index]);
 cancel(state,q.id);start(state,{...settings,amount:20},now+=100);q=view(state,'test',now).quiz;assert(!cancelled.has(q.index));cancelled.add(q.index);
 start(state,{...settings,amount:20},now+=100,q.id);q=view(state,'test',now).quiz;assert(!cancelled.has(q.index));
 // Skipping preserves the question and remaining time. A selected answer is
 // persisted without marking and may be changed while time remains.
 const id=q.id,first=q.index,firstPrompt=q.question.prompt;
 navigate(state,id,2,now+=20000,first);q=view(state,'test',now).quiz;
 assert.equal(q.hint,null);assert.equal(q.questions[0].status,'skipped');assert.equal(q.answered,0);assert.notEqual(q.index,first);
 const second=q.index;
 answer(state,id,second,bank[second].answer,now+=1000);
 assert.equal(view(state,'test',now).quiz.answered,1);
 navigate(state,id,1,now+=1000,second);q=view(state,'test',now).quiz;
 assert.equal(q.index,first);assert.equal(q.question.prompt,firstPrompt);assert.equal(q.remainingMs,70000);
 answer(state,id,first,(bank[first].answer+1)%4,now+=10);
 const incorrectHint=view(state,'test',now).quiz.hint;assert.ok(incorrectHint);
 answer(state,id,first,bank[first].answer,now+=10);
 assert.equal(view(state,'test',now).quiz.hint,incorrectHint,'Hint must not depend on answer correctness');
 assert.equal(view(state,'test',now).quiz.answered,2);
 navigate(state,id,2,now+=10,first);q=view(state,'test',now).quiz;assert.equal(q.selected,bank[second].answer);assert.equal(q.hint,quickHint(bank[second].topic,'maths'));
 pause(state,id,now+=1000,second);const paused=view(state,'test',now).quiz;
 assert.equal(paused.paused,true);assert.equal(view(state,'test',now+60000).quiz.remainingMs,paused.remainingMs);
 navigate(state,id,2,now+=60000,second);q=view(state,'test',now).quiz;
 assert.equal(q.remainingMs,paused.remainingMs);
 navigate(state,id,3,now+=1,second);q=view(state,'test',now).quiz;
 answer(state,id,q.index,bank[q.index].answer,q.deadline+1);
 assert.equal(view(state,'test',q.deadline+1).quiz.expired,true);
 assert.equal(view(state,'test',q.deadline+1).quiz.selected,null);assert.equal(view(state,'test',q.deadline+1).quiz.hint,null);
 now+=100000;
 submitQuiz(state,id,now);assert(state.active,'Cannot submit before every question has been visited');
 for(let position=4;position<=20;position++){
  navigate(state,id,position,now+=1);q=view(state,'test',now).quiz;
  assert(!('answer' in q.question));assert(!('explanation' in q.question));
  if(position!==4)answer(state,id,q.index,bank[q.index].answer,now+=1);
 }
 assert.equal(state.total,30);q=view(state,'test',now).quiz;assert.equal(q.answered,18);
 pause(state,id,now);assert.equal(view(state,'test',now).quiz.paused,true);
 submitQuiz(state,id,now+=1);assert.equal(state.latest.score,90);assert.equal(state.latest.review.length,2);assert(state.latest.review.every(x=>x.explanation&&x.correct));
 submitQuiz(state,id,now);assert.equal(state.total,31,'Submission is idempotent');
 // Migrate an already-active quiz without changing bank, preserved responses,
 // or revealing solutions. Older marked answers remain locked.
 const legacy=empty(),legacyBank=getBank(3,'maths',1);
 legacy.active={id:'old-quiz',settings:{...settings,amount:20},answers:[{index:5,choice:legacyBank[5].answer,correct:true,timeout:false}],current:10,deadline:now+75000,waiting:false,started:now};
 const legacyView=view(legacy,'legacy',now).quiz;assert.equal(legacyView.question.prompt,legacyBank[10].prompt);assert.equal(legacyView.seconds,75);assert.equal(legacyView.answered,1);assert.deepEqual(legacy.seen['3-maths'],[10]);
 answer(legacy,'old-quiz',10,legacyBank[10].answer,now+10);
 for(let i=3;i<=20;i++){navigate(legacy,'old-quiz',i,now+=20);const q=view(legacy,'test',now).quiz;answer(legacy,q.id,q.index,legacyBank[q.index].answer,now+1);}
 submitQuiz(legacy,'old-quiz',now);assert.equal(legacy.latest.score,100);start(legacy,{...settings,amount:20},now);assert.equal(legacy.active.bankVersion,3);assert.equal(legacy.total,1);
 const mixed=empty(),tenBank=getBank(10,'maths');start(mixed,{year:10,subject:'maths',amount:20,relaxed:false},now);const tierCounts={fluency:0,reasoning:0,stretch:0};
 assert.equal(view(mixed,'test',now).quiz.seconds,180);
 for(let i=1;i<=20;i++){const q=view(mixed,'test',now).quiz;const item=tenBank[q.index];tierCounts[item.difficulty]++;answer(mixed,q.id,q.index,item.answer,now+1);if(i<20)navigate(mixed,q.id,i+1,now+=2);}
 submitQuiz(mixed,mixed.active.id,now);assert.deepEqual(tierCounts,{fluency:5,reasoning:9,stretch:6});assert.equal(mixed.latest.score,100);
 // Version 2 quizzes still resolve the exact previous bank and use its seen cycle.
 const v2=empty(),v2bank=getBank(3,'english',2),v2Item=v2bank[123];
 v2.active={id:'v2-active',settings:{year:3,subject:'english',amount:20,relaxed:false},slots:[{index:123,choice:v2Item.answer,remainingMs:90000}],cursor:0,deadline:now+90000,started:now,bankVersion:2};
 assert.equal(view(v2,'test',now).quiz.question.id,v2Item.id);
 navigate(v2,'v2-active',2,now+1,123);
 assert.match(view(v2,'test',now+1).quiz.question.id,/^v2-/);
 cancel(v2,'v2-active');start(v2,{year:3,subject:'english',amount:20,relaxed:false},now+2);
 assert.match(view(v2,'test',now+2).quiz.question.id,/^v3-/);
 for(const subject of ['maths','english']){
 const junior=empty();start(junior,{year:1,subject,amount:20,relaxed:false},now);
 const b=getBank(1,subject),mix={fluency:0,reasoning:0,stretch:0};
 for(let i=1;i<=20;i++){const q=view(junior,'test',now).quiz;mix[b[q.index].difficulty]++;if(i<20)navigate(junior,q.id,i+1,now,q.index);}
 assert.deepEqual(mix,{fluency:12,reasoning:6,stretch:2});
 const senior=empty();start(senior,{year:11,subject,amount:20,relaxed:false},now);
 assert.match(view(senior,'test',now).quiz.question.id,/^v3-11-/);
 assert.equal(view(senior,'test',now).quiz.seconds,195);
 }
 // Short quizzes, remembered settings, clearing/changing answers, and reward criteria.
 const short=empty();
 for(const amount of [5,10]){
  const prefs={year:4,subject:'english',amount,relaxed:true};
  start(short,prefs,now);
  assert.deepEqual(view(short,'short',now).preferences,prefs);
  const b=getBank(4,'english');
  for(let i=1;i<=amount;i++){
   const q=view(short,'short',now).quiz;
   answer(short,q.id,q.index,(b[q.index].answer+1)%4,now);
   assert.ok(view(short,'short',now).quiz.hint);
   answer(short,q.id,q.index,null,now);
   assert.equal(view(short,'short',now).quiz.hint,null);
   answer(short,q.id,q.index,b[q.index].answer,now);
   if(i<amount)navigate(short,q.id,i+1,now,q.index);
  }
  submitQuiz(short,short.active.id,now);
  assert.equal(short.latest.score,100);
  assert.deepEqual(view(short,'short',now).preferences,prefs);
 }
 assert.equal(short.total,2);
 // A completed question sequence is saved server-side, including correct
 // answers' indices (not only missed questions). Replay survives a round trip.
 const replayState=empty(),replaySettings={year:4,subject:'english',amount:5,relaxed:true};
 start(replayState,replaySettings,now);
 const sequence=[];
 for(let i=1;i<=5;i++){
  const q=view(replayState,'retry',now).quiz;sequence.push({index:q.index,question:q.question});
  answer(replayState,q.id,q.index,getBank(4,'english')[q.index].answer,now);
  if(i<5)navigate(replayState,q.id,i+1,now,q.index);
 }
 const firstId=replayState.active.id;submitQuiz(replayState,firstId,now);
 const restored=JSON.parse(JSON.stringify(replayState));
 assert.equal(view(restored,'retry',now).canRetry,true);
 assert(!('lastQuiz' in view(restored,'retry',now)),'Saved indices must remain server-side');
 assert.equal(repeatQuiz(restored,'stale','same',now),false);
 assert.equal(repeatQuiz(restored,firstId,'same',now),true);
 const retryId=restored.active.id;
 assert.notEqual(retryId,firstId);assert.equal(restored.total,1);assert.deepEqual(restored.active.settings,replaySettings);
 assert.equal(repeatQuiz(restored,firstId,'new',now),false,'Do not replace an active attempt');
 for(let i=1;i<=5;i++){
  const q=view(restored,'retry',now).quiz;
  assert.equal(q.index,sequence[i-1].index);assert.deepEqual(q.question,sequence[i-1].question);
  assert.equal(q.selected,null);assert.equal(q.answered,0);assert.equal(q.remainingMs,q.seconds*1000);assert.equal(q.visited,i);
  if(i<5)navigate(restored,retryId,i+1,now,q.index);
 }
 submitQuiz(restored,retryId,now);
 assert.equal(restored.total,2);assert.equal(restored.latest.score,0);assert.equal(restored.recent[1].id,firstId);assert.equal(restored.recent[1].score,100);
 // Deliberately exhaust the cycle to verify no overlap on the new set.
 restored.seen['v3:4-english']=Array.from({length:BANK_SIZE},(_,i)=>i);
 assert.equal(repeatQuiz(restored,retryId,'new',now),true);
 assert.deepEqual(restored.active.settings,replaySettings);
 const newIndices=new Set();
 for(let i=1;i<=5;i++){
  const q=view(restored,'retry',now).quiz;assert(!sequence.some(x=>x.index===q.index));assert(!newIndices.has(q.index));newIndices.add(q.index);
  if(i<5)navigate(restored,q.id,i+1,now,q.index);
 }
 cancel(restored,restored.active.id);
 // Previous-release results have no full question sequence.
 const oldResult=JSON.parse(JSON.stringify(replayState));delete oldResult.lastQuiz;
 assert.equal(view(oldResult,'retry',now).canRetry,false);
 assert.equal(repeatQuiz(oldResult,firstId,'same',now),false);
 assert.equal(repeatQuiz(oldResult,firstId,'new',now),true);
 // A replay of a legacy question bank must keep its original version.
 const oldBankResult=JSON.parse(JSON.stringify(legacy));cancel(oldBankResult,oldBankResult.active.id);
 assert.equal(repeatQuiz(oldBankResult,'old-quiz','same',now),true);
 assert.equal(oldBankResult.active.bankVersion,1);assert.equal(view(oldBankResult,'retry',now).quiz.question.prompt,legacyBank[5].prompt);
 console.log('PASS: exact replay, fresh answers/timers, preserved history, stale/active guard, older records, and non-overlapping fresh set at cycle rollover.');
 const {awardAchievements}=await import(pathToFileURL(join(dir,'achievements.mjs')));
 const earned=new Set(['first']);
 const day=86400000,base=20000*day;
 const summary={year:4,subject:'english',amount:10,score:40,date:base,relaxed:false};
 let achievements=awardAchievements(undefined,[],summary,{'4:english:Reading':{attempted:5,correct:1}},earned);
 assert.equal(earned.size,1);
 achievements=awardAchievements(achievements,[summary],{...summary,score:80,date:base+day},{'4:english:Reading':{attempted:5,correct:5}},earned);
 assert(earned.has('personal-best'));assert(earned.has('comeback'));assert(!earned.has('topic-master'));
 achievements=awardAchievements(achievements,[],{...summary,score:90,date:base+2*day},{'4:english:Spelling':{attempted:10,correct:9}},earned);
 assert(earned.has('topic-master'));assert(earned.has('learning-streak'));assert(earned.has('weekly-champion'));assert(earned.has('first'));
 assert.equal(achievements.topics['4:english:Reading'].attempted,10);
 const independent=empty();assert.equal(Object.keys(independent.seen).length,0);
 console.log('PASS: 66,000 unique items; 3,000-question cycle; fresh cancellation/replacement; skip/revisit, preserved timers and choices; answer-gated concept hints, explicit submission and post-submit review; scoring, badges, legacy migration and difficulty mix.');
}finally{await rm(dir,{recursive:true,force:true})}
