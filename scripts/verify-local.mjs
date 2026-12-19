import assert from 'node:assert/strict';
const base=process.env.BRIGHTSTEPS_TEST_URL||'http://127.0.0.1:8787';
const user='localtest-'+Date.now().toString(36);
let ready=false;
for(let i=0;i<30;i++){try{const res=await fetch(base);if(res.ok){assert.match(await res.text(),/BrightSteps/);ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}
assert.ok(ready,'Local server did not become ready');
async function call(action,extra={},username=user){const res=await fetch(base+'/api/quiz',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,action,...extra})});assert.equal(res.status,200,await res.clone().text());return res.json()}
const login=await call('login');assert.equal(login.total,0);
let v=await call('start',{settings:{year:1,subject:'maths',amount:20,relaxed:false}});const encountered=new Set();
for(let i=0;i<20;i++){const q=v.quiz;assert(q);assert(q.question.options.length===4);assert(!encountered.has(q.index));encountered.add(q.index);v=await call('answer',{id:q.id,index:q.index,choice:null});if(v.quiz)v=await call('next',{id:q.id})}
assert.equal(v.total,1);assert.equal(v.latest.score,0);assert.equal(v.latest.review.length,20);assert(v.badges.includes('first'));
const resumed=await call('login');assert.equal(resumed.total,1);assert.equal(resumed.seen['1-maths'],20);
const again=await call('start',{settings:{year:1,subject:'maths',amount:20,relaxed:true}});assert(!encountered.has(again.quiz.index));assert.equal(again.quiz.seconds,120);
const distinct=await call('login',{},user+'-b');assert.equal(distinct.total,0);
console.log('PASS: local Cloudflare Worker HTTP API, D1 persistence, quiz cycle, separate learner, badges, and relaxed timer');
