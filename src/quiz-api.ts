import { empty, start, repeatQuiz, answer, navigate, pause, cancel, submitQuiz, view, type Learner, type Settings } from "../lib/quiz";
const headers={'Cache-Control':'no-store','Content-Type':'application/json'};
const send=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
type Row={state:string;revision:number};
export async function handleQuiz(req:Request, db:D1Database){
 try{
  const body=await req.json() as Record<string,unknown>;
  const username=String(body.username||'').trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9_-]{4,29}$/.test(username))return send({error:'Choose a nickname with 5–30 letters, numbers, underscores or hyphens.'},400);
  // Username is the only input. No name, email, birth date or school is collected.
  if(!db)return send({error:'Progress storage is temporarily unavailable. Please try again.'},503);
  const now=Date.now(),action=String(body.action||'login');
  if(action==='login'){
    await db.prepare("INSERT INTO learners(username,state,revision,updated_at) VALUES(?,?,0,?) ON CONFLICT(username) DO UPDATE SET updated_at=MAX(learners.updated_at,excluded.updated_at)").bind(username,JSON.stringify(empty()),now).run();
  }
  for(let retry=0;retry<4;retry++){
   const row=await db.prepare('SELECT state, revision FROM learners WHERE username=?').bind(username).first<Row>();
   if(!row)return send({error:'Please enter your nickname to get started.'},404);
   const state=JSON.parse(row.state) as Learner;
   if(action==='login'||action==='status')return send(view(state,username,now));
   if(action==='start'){
    const s=body.settings as Settings;
    if(!s||!Number.isInteger(s.year)||s.year<1||s.year>11||!['maths','english'].includes(s.subject)||![5,10,20,50,100].includes(s.amount))return send({error:'Choose a year, subject and quiz length.'},400);
    if(body.replaceId!==undefined&&typeof body.replaceId!=='string')return send({error:'Quiz not found.'},400);
    if(state.active&&body.replaceId!==undefined&&state.active.id!==body.replaceId)return send({error:'A different quiz is already open. Please sign in again.'},409);
    start(state,{year:s.year,subject:s.subject,amount:s.amount,relaxed:s.relaxed===true},now,body.replaceId as string|undefined);
   }else if(action==='repeat'){
    if(typeof body.id!=='string'||(body.mode!=='same'&&body.mode!=='new'))return send({error:'Choose how to practise again.'},400);
    if(state.active)return send({error:'A quiz is already open. Go to Practice to continue it.'},409);
    if(!repeatQuiz(state,body.id,body.mode,now))return send({error:'This result is no longer available to retry. Start a new quiz from Practice.'},409);
   }else if(action==='answer'){
    const choice=body.choice,index=body.index;
    if(!(choice===null||Number.isInteger(choice)&&Number(choice)>=0&&Number(choice)<=3)||!Number.isInteger(index)||typeof body.id!=='string')return send({error:'Choose an answer or skip.'},400);
    answer(state,body.id as string,index as number,choice as number|null,now);
   }else if(action==='navigate'||action==='pause'){
    if(typeof body.id!=='string'||!Number.isInteger(body.index)||(action==='navigate'&&!Number.isInteger(body.position)))return send({error:'Quiz not found.'},400);
    if(action==='navigate')navigate(state,body.id,body.position as number,now,body.index as number);
    else pause(state,body.id,now,body.index as number);
   }else if(action==='cancel'||action==='submit'){
    if(typeof body.id!=='string')return send({error:'Quiz not found.'},400);
    if(state.active&&state.active.id!==body.id)return send({error:'A different quiz is already open. Please sign in again.'},409);
    if(action==='cancel')cancel(state,body.id);
    else submitQuiz(state,body.id,now);
   }else return send({error:'Unknown action.'},400);
   const res=await db.prepare("UPDATE learners SET state=?,revision=revision+1,updated_at=MAX(updated_at,?) WHERE username=? AND revision=?").bind(JSON.stringify(state),now,username,row.revision).run();
   if(res.meta.changes===1)return send(view(state,username,now));
  }
  return send({error:'Your progress is busy on another device. Try again.'},409);
 }catch(e){console.error('Quiz request failed', e instanceof Error?e.message:'unknown');return send({error:'Something went wrong. Your saved progress is safe. Please try again.'},500)}
}
