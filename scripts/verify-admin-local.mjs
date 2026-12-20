import assert from 'node:assert/strict';
const base=process.env.BRIGHTSTEPS_TEST_URL||'http://127.0.0.1:8787';
const key=process.env.BRIGHTSTEPS_ADMIN_TEST_KEY;
assert(key&&/^[A-Za-z0-9_-]{32,128}$/.test(key),'Provide a local-only random BRIGHTSTEPS_ADMIN_TEST_KEY matching the local Worker secret.');
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname),'Never run against production.');
let ready=false;for(let i=0;i<60;i++){try{const r=await fetch(base);if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,250))}
assert(ready,'Local server did not start');
const shell=await fetch(base+'/admin');assert.equal(shell.status,200);assert.match(shell.headers.get('x-robots-tag'),/noindex/);assert.match(shell.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.match(await shell.text(),/BrightSteps/);
async function admin(route,body,cookie,expected=200,origin=base){
 const r=await fetch(base+'/api/admin/'+route,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 assert.equal(r.status,expected,await r.clone().text());assert.match(r.headers.get('cache-control'),/no-store/);return r;
}
const student='adminlocal-'+Date.now().toString(36);
const child=async(action,extra={})=>{const r=await fetch(base+'/api/quiz',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:student,action,...extra})});assert.equal(r.status,200,await r.clone().text());return r.json()};
await admin('dashboard',{},undefined,401);
await admin('login',{key:'not-the-admin'},undefined,401);
const logged=await admin('login',{key});
const cookie=logged.headers.get('set-cookie').split(';')[0];assert.match(logged.headers.get('set-cookie'),/HttpOnly/);
assert.equal((await (await admin('session',undefined,cookie)).json()).authenticated,true);
await child('login');const settings={year:1,subject:'maths',amount:5,relaxed:false};let v=await child('start',{settings});
const first=await (await admin('dashboard',{q:student,filter:'in-progress',page:1},cookie)).json();
assert.equal(first.totalMatches,1);assert.equal(first.learners[0].nickname,student);assert.equal(first.learners[0].active.visited,1);assert.equal(first.learners[0].active.answered,0);
v=await child('answer',{id:v.quiz.id,index:v.quiz.index,choice:0});
for(let pos=2;pos<=5;pos++)v=await child('navigate',{id:v.quiz.id,index:v.quiz.index,position:pos});
v=await child('submit',{id:v.quiz.id});assert.equal(v.total,1);
const d=await (await admin('dashboard',{q:student,filter:'completed',page:1},cookie)).json();
assert.equal(d.totalMatches,1);assert.equal(d.learners[0].completed,1);assert(d.learners[0].latest);assert.equal(d.learners[0].active,null);
const result=await (await admin('learner',{nickname:student},cookie)).json();assert.equal(result.history.length,1);assert.equal(result.history[0].amount,5);assert.equal(result.completed,1);assert(!('state' in result));assert(!('review' in result.history[0]));assert(!('seen' in result));
await admin('learner',{nickname:'not-a-real-test'},cookie,404);
await admin('learner',{nickname:student},cookie,403,'https://other.test');
await admin('dashboard',{q:'%',page:1},cookie,400);
await admin('logout',{},cookie);
await admin('dashboard',{},undefined,401);
console.log('PASS: actual Worker/D1 admin authentication, private shell, filtered aggregate and learner views; existing quiz completion and privacy-safe projected responses.');
