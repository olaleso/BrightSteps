import assert from 'node:assert/strict';
const base=process.env.BRIGHTSTEPS_TEST_URL||'http://127.0.0.1:8787';
const user='localtest-'+Date.now().toString(36);
let ready=false;
for(let i=0;i<30;i++){try{const res=await fetch(base);if(res.ok){assert.match(await res.text(),/BrightSteps/);ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}
assert.ok(ready,'Local server did not become ready');
async function call(action,extra={},username=user){const res=await fetch(base+'/api/quiz',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,action,...extra})});assert.equal(res.status,200,await res.clone().text());return res.json()}
const login=await call('login');assert.equal(login.total,0);
const settings={year:1,subject:'maths',amount:20,relaxed:false};
let v=await call('start',{settings});const cancelled=v.quiz.index,oldId=v.quiz.id;assert.equal(v.quiz.hint,null);
v=await call('cancel',{id:oldId});assert.equal(v.quiz,null);assert.equal(v.total,0);assert.equal(v.seen['1-maths'],1);
v=await call('start',{settings});assert.notEqual(v.quiz.id,oldId);assert.notEqual(v.quiz.index,cancelled);
const encountered=new Set();const first=v.quiz.index;
v=await call('navigate',{id:v.quiz.id,index:first,position:2});assert.equal(v.quiz.questions[0].status,'skipped');
v=await call('navigate',{id:v.quiz.id,index:v.quiz.index,position:1});assert.equal(v.quiz.index,first);assert(v.quiz.remainingMs<=60000);
let q=v.quiz;v=await call('answer',{id:q.id,index:q.index,choice:0});assert.equal(v.quiz.selected,0);assert.equal(v.quiz.answered,1);assert(!('feedback' in v.quiz));assert(!('explanation' in v.quiz.question));assert.equal(typeof v.quiz.hint,'string');assert(v.quiz.hint.length>0);assert(!('answer' in v.quiz.question));
v=await call('answer',{id:q.id,index:q.index,choice:null});assert.equal(v.quiz.answered,0);assert.equal(v.quiz.hint,null);
for(let i=1;i<=20;i++){q=v.quiz;assert(q);assert(q.question.options.length===4);assert(!encountered.has(q.index));assert.notEqual(q.index,cancelled);encountered.add(q.index);if(i<20)v=await call('navigate',{id:q.id,index:q.index,position:i+1})}
assert.equal(v.total,0);assert.equal(v.quiz.visited,20);assert.equal(v.quiz.answered,0);
v=await call('pause',{id:v.quiz.id,index:v.quiz.index});assert.equal(v.quiz.paused,true);
const saved=await call('login');assert.equal(saved.quiz.visited,20);assert.equal(saved.quiz.answered,0);
v=await call('submit',{id:v.quiz.id});assert.equal(v.total,1);assert.equal(v.latest.score,0);assert.equal(v.latest.review.length,20);assert(v.badges.includes('first'));assert(v.latest.review.every(r=>r.explanation));
const resumed=await call('login');assert.equal(resumed.total,1);assert.equal(resumed.seen['1-maths'],21);
const again=await call('start',{settings:{...settings,relaxed:true}});assert(!encountered.has(again.quiz.index));assert.notEqual(again.quiz.index,cancelled);assert.equal(again.quiz.seconds,120);
await call('cancel',{id:again.quiz.id});
assert.equal(resumed.canRetry,true);
assert(!('lastQuiz' in resumed));
let retry=await call('repeat',{id:resumed.latest.id,mode:'same'});
assert.equal(retry.total,1);assert.notEqual(retry.quiz.id,resumed.latest.id);
assert.deepEqual(retry.quiz.settings,settings);
const originalOrder=[...encountered];
for(let i=1;i<=20;i++){
 const q=retry.quiz;assert.equal(q.index,originalOrder[i-1]);assert.equal(q.selected,null);assert.equal(q.answered,0);
 if(i<20)retry=await call('navigate',{id:q.id,index:q.index,position:i+1});
}
retry=await call('submit',{id:retry.quiz.id});
assert.equal(retry.total,2);
let freshSet=await call('repeat',{id:retry.latest.id,mode:'new'});
assert.deepEqual(freshSet.quiz.settings,settings);
for(let i=1;i<=20;i++){
 const q=freshSet.quiz;assert(!encountered.has(q.index));
 if(i<20)freshSet=await call('navigate',{id:q.id,index:q.index,position:i+1});
}
await call('cancel',{id:freshSet.quiz.id});
console.log('PASS: D1 persisted exact replay and new question set via HTTP.');
const distinct=await call('login',{},user+'-b');assert.equal(distinct.total,0);
// Both Year 11 subjects must be accepted by the real Worker API.
for(const subject of ['maths','english']){
 const username=user+'-'+subject;
 await call('login',{},username);
 const senior=await call('start',{settings:{year:11,subject,amount:20,relaxed:false}},username);
 assert.equal(senior.quiz.settings.year,11);assert.equal(senior.quiz.seconds,195);
 assert.match(senior.quiz.question.id,/^v3-11-/);
 assert.equal(senior.quiz.question.options.length,4);
 await call('cancel',{id:senior.quiz.id},username);
 const fresh=await call('start',{settings:{year:11,subject,amount:20,relaxed:false}},username);
 assert.notEqual(fresh.quiz.index,senior.quiz.index);
}
console.log('PASS: local Worker HTTP API, D1 persistence, fresh cancellation, skip/revisit, saved answers, answer-gated hints, full explanations only after submission, rewards and relaxed timer');

// Short lengths supported by the live Worker; preferences are persisted in D1.
for(const amount of [5,10]){
 const username=user+'-short-'+amount;
 await call('login',{},username);
 const settings={year:2,subject:'maths',amount,relaxed:false};
 let v=await call('start',{settings},username);
 assert.equal(v.quiz.settings.amount,amount);
 assert.deepEqual(v.preferences,settings);
 for(let i=1;i<=amount;i++){
  let q=v.quiz;
  v=await call('answer',{id:q.id,index:q.index,choice:0},username);
  if(i===1){
   v=await call('answer',{id:q.id,index:q.index,choice:null},username);
   assert.equal(v.quiz.selected,null);assert.equal(v.quiz.hint,null);
   v=await call('answer',{id:q.id,index:q.index,choice:1},username);
   assert.equal(v.quiz.selected,1);
  }
  if(i<amount)v=await call('navigate',{id:q.id,index:q.index,position:i+1},username);
 }
 v=await call('submit',{id:v.quiz.id},username);
 assert.equal(v.latest.amount,amount);
 assert.deepEqual((await call('login',{},username)).preferences,settings);
}
console.log('PASS: short quizzes, editable choices and D1 preferences');
