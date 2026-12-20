import type {Learner} from '../lib/quiz';
import type {AdminActive,AdminDashboard,AdminOverview,LearnerDetail,LearnerRow,QuizRecord,TopicProgress} from '../lib/admin-types';

export interface AdminEnv {
 DB:D1Database;
 ADMIN_ACCESS_KEY?:string;
 ADMIN_LOGIN_LIMIT?:{limit(input:{key:string}):Promise<{success:boolean}>};
}
const COOKIE='__Host-brightsteps-admin';
const TTL=2*60*60;
const encoder=new TextEncoder();
const validKey=(key:unknown):key is string=>typeof key==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(key);
const securityHeaders={
 'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
 'Pragma':'no-cache','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',
 'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
};
function respond(body:unknown,status=200,extra:HeadersInit={}){
 const headers=new Headers(securityHeaders);
 for(const [name,value] of new Headers(extra))headers.set(name,value);
 return new Response(JSON.stringify(body),{status,headers});
}
const fail=(error:string,status:number,extra:HeadersInit={})=>respond({error},status,extra);
const encode=(value:ArrayBuffer|Uint8Array)=>btoa(String.fromCharCode(...new Uint8Array(value))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
function decode(value:string){return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(value.length/4)*4,'=')),c=>c.charCodeAt(0));}
async function hmac(key:string){return crypto.subtle.importKey('raw',encoder.encode('brightsteps-admin-session-v1:'+key),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function checkKey(key:string,candidate:string){
 // Verify a fixed HMAC challenge rather than comparing secret strings.
 const challenge=encoder.encode('brightsteps-admin-login-v1');
 const signature=await crypto.subtle.sign('HMAC',await hmac(candidate),challenge);
 return crypto.subtle.verify('HMAC',await hmac(key),signature,challenge);
}
function cookieValue(req:Request){
 return req.headers.get('Cookie')?.split(';').map(c=>c.trim()).find(c=>c.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)??'';
}
const cookie=(value:string,maxAge:number)=>`${COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;
async function issueSession(key:string,host:string,now=Date.now()){
 const expiry=Math.floor(now/1000)+TTL;
 const payload=expiry+'.'+encode(crypto.getRandomValues(new Uint8Array(24)));
 const signature=await crypto.subtle.sign('HMAC',await hmac(key),encoder.encode(host+'|'+payload));
 return payload+'.'+encode(signature);
}
export async function authenticated(req:Request,key:string,now=Date.now()){
 const value=cookieValue(req);
 if(!/^\d{10,12}\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43}$/.test(value))return false;
 const [expiry,nonce,signature]=value.split('.');
 const ts=Math.floor(now/1000);
 if(Number(expiry)<=ts||Number(expiry)>ts+TTL)return false;
 try{return await crypto.subtle.verify('HMAC',await hmac(key),decode(signature),encoder.encode(new URL(req.url).origin+'|'+expiry+'.'+nonce))}
 catch{return false}
}
type RawRow={username:string;state:string;updated_at:number};
type RawOverview={learners:number;active24h:number;active7d:number;completed:number;inProgress:number};
type RawList={username:string;updated_at:number;completed:number;correctTotal:number;stickers:number;latest:string|null;settings:string|null;answered:number;visited:number;started:number};
const DAY=86400000;
const integer=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:0;
function record(value:unknown):QuizRecord|null{
 if(!value||typeof value!=='object')return null;
 const q=value as Partial<QuizRecord>;
 if(!Number.isInteger(q.year)||q.year!<1||q.year!>11||!['maths','english'].includes(q.subject??'')||!Number.isFinite(q.score)||!Number.isInteger(q.amount)||!Number.isFinite(q.date))return null;
 return {year:q.year!,subject:q.subject!,amount:integer(q.amount),correct:integer(q.correct),score:Math.max(0,Math.min(100,Math.round(q.score!))),date:q.date!,relaxed:q.relaxed===true};
}
function activeRecord(s:Learner):AdminActive|null{
 const a=s.active;
 if(!a||!a.settings)return null;
 const {year,subject,amount}=a.settings;
 const slots='slots' in a?a.slots:a.answers;
 if(!Array.isArray(slots)||!Number.isInteger(year)||!['maths','english'].includes(subject))return null;
 return {year,subject,amount:integer(amount),answered:slots.filter(x=>x.choice!==null).length,visited:'slots' in a?slots.length:Math.min(amount,slots.length+(a.waiting?0:1)),started:integer(a.started)};
}
function summarise(row:RawRow):LearnerRow{
 const s=JSON.parse(row.state) as Learner;
 return {nickname:row.username,lastActivity:integer(row.updated_at),completed:integer(s.total),correctTotal:integer(s.correctTotal),stickers:Array.isArray(s.badges)?s.badges.length:0,latest:record(s.recent?.[0]??s.latest),active:activeRecord(s)};
}
function detail(row:RawRow):LearnerDetail{
 const state=JSON.parse(row.state) as Learner;
 const history=(Array.isArray(state.recent)?state.recent:[]).map(record).filter((q):q is QuizRecord=>q!==null).slice(0,20);
 const topics:TopicProgress[]=[];
 for(const [name,v] of Object.entries(state.achievements?.topics??{})){
  const [year,subject,...topic]=name.split(':');const attempted=integer(v?.attempted),correct=Math.min(attempted,integer(v?.correct));
  if(attempted<3||!/^([1-9]|10|11)$/.test(year)||!['maths','english'].includes(subject)||!topic.join(':'))continue;
  topics.push({year:Number(year),subject,topic:topic.join(':'),attempted,correct,accuracy:Math.round(100*correct/attempted)});
 }
 topics.sort((a,b)=>a.accuracy-b.accuracy||b.attempted-a.attempted||a.topic.localeCompare(b.topic));
 return {...summarise(row),history,topics:topics.slice(0,12),recentAverage:history.length?Math.round(history.reduce((n,q)=>n+q.score,0)/history.length):null,recentGoalCount:history.filter(q=>q.score>=70).length,bestRecent:history.length?Math.max(...history.map(q=>q.score)):null};
}
const activeSQL="json_type(state,'$.active')='object'";
const totalSQL="COALESCE(CAST(json_extract(state,'$.total') AS INTEGER),0)";
function summariseList(row:RawList):LearnerRow{
 const settings=row.settings?JSON.parse(row.settings) as {year:number;subject:'maths'|'english';amount:number}:null;
 return {nickname:row.username,lastActivity:integer(row.updated_at),completed:integer(row.completed),correctTotal:integer(row.correctTotal),stickers:integer(row.stickers),
  latest:row.latest?record(JSON.parse(row.latest)):null,
  active:settings?{year:settings.year,subject:settings.subject,amount:settings.amount,answered:integer(row.answered),visited:integer(row.visited),started:integer(row.started)}:null};
}
async function dashboard(db:D1Database,body:Record<string,unknown>,now=Date.now()):Promise<AdminDashboard>{
 const q=typeof body.q==='string'?body.q.trim().toLowerCase().slice(0,30):'';
 if(q&&!/^[a-z0-9_-]+$/.test(q))throw new RangeError('Search using letters, numbers, hyphens or underscores.');
 const filter=typeof body.filter==='string'?body.filter:'all';
 const where=filter==='in-progress'?activeSQL:filter==='completed'?totalSQL+'>0':filter==='new'?totalSQL+'=0 AND NOT COALESCE('+activeSQL+',0)':'1=1';
 if(!['all','in-progress','completed','new'].includes(filter))throw new RangeError('Choose a valid filter.');
 const page=Math.max(1,Math.min(100000,Number.isInteger(body.page)?Number(body.page):1)),pageSize=25;
 // Project the small summary in D1 rather than transferring complete learner
 // state or question histories for every list row.
 const statements=[
  db.prepare(`SELECT COUNT(*) AS learners, COALESCE(SUM(updated_at>=?),0) AS active24h, COALESCE(SUM(updated_at>=?),0) AS active7d, COALESCE(SUM(${totalSQL}),0) AS completed, COALESCE(SUM(CASE WHEN ${activeSQL} THEN 1 ELSE 0 END),0) AS inProgress FROM learners`).bind(now-DAY,now-7*DAY),
  db.prepare(`SELECT COUNT(*) AS totalMatches FROM learners WHERE instr(username,?)>0 AND (${where})`).bind(q),
  db.prepare(`SELECT username,updated_at,${totalSQL} AS completed,
    COALESCE(json_extract(state,'$.correctTotal'),0) AS correctTotal,
    COALESCE(json_array_length(state,'$.badges'),0) AS stickers,
    COALESCE(json_extract(state,'$.recent[0]'),json_extract(state,'$.latest')) AS latest,
    json_extract(state,'$.active.settings') AS settings,
    COALESCE(json_extract(state,'$.active.started'),0) AS started,
    (SELECT COUNT(*) FROM json_each(COALESCE(json_extract(state,'$.active.slots'),json_extract(state,'$.active.answers'),'[]')) WHERE json_type(value,'$.choice') IN ('integer','real')) AS answered,
    COALESCE(json_array_length(state,'$.active.slots'),json_array_length(state,'$.active.answers')+CASE WHEN json_extract(state,'$.active.waiting')=0 THEN 1 ELSE 0 END,0) AS visited
    FROM learners WHERE instr(username,?)>0 AND (${where}) ORDER BY updated_at DESC,username ASC LIMIT ? OFFSET ?`).bind(q,pageSize,(page-1)*pageSize),
 ];
 const [overview,count,list]=await db.batch<RawOverview|{totalMatches:number}|RawList>(statements);
 const summary=overview.results[0] as RawOverview|undefined;
 const totals:AdminOverview={learners:integer(summary?.learners),active24h:integer(summary?.active24h),active7d:integer(summary?.active7d),completed:integer(summary?.completed),inProgress:integer(summary?.inProgress)};
 return {overview:totals,totalMatches:integer((count.results[0] as {totalMatches:number}|undefined)?.totalMatches),learners:(list.results as RawList[]).map(summariseList),page,pageSize,generatedAt:now};
}
const sameOrigin=(req:Request)=>req.headers.get('Origin')===new URL(req.url).origin;
async function readBody(req:Request):Promise<Record<string,unknown>>{
 if(!sameOrigin(req)||!req.headers.get('Content-Type')?.startsWith('application/json'))throw new RangeError('Invalid request.');
 if(Number(req.headers.get('Content-Length')||0)>1024)throw new RangeError('Request too large.');
 const reader=req.body?.getReader();if(!reader)throw new RangeError('Invalid request.');
 let data='';const decoder=new TextDecoder();let size=0;
 for(;;){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>1024){await reader.cancel();throw new RangeError('Request too large.')}data+=decoder.decode(next.value,{stream:true})}
 data+=decoder.decode();
 try{const value=JSON.parse(data);if(!value||typeof value!=='object'||Array.isArray(value))throw Error();return value as Record<string,unknown>}catch{throw new RangeError('Invalid request.')}
}
export async function handleAdmin(req:Request,env:AdminEnv):Promise<Response>{
 const url=new URL(req.url),route=url.pathname.slice('/api/admin/'.length);
 const key=env.ADMIN_ACCESS_KEY;
 // All admin routes fail closed if the operator has not configured a key.
 if(!validKey(key))return route==='session'&&req.method==='GET'?respond({configured:false,authenticated:false}):fail('Administrator access is not configured.',503);
 try{
  if(route==='session'&&req.method==='GET'){const ok=await authenticated(req,key);return respond({configured:true,authenticated:ok,expiresAt:ok?Number(cookieValue(req).split('.')[0])*1000:null})}
  if(route==='login'&&req.method==='POST'){
   if(!sameOrigin(req)||!req.headers.get('Content-Type')?.startsWith('application/json'))return fail('Invalid request.',403);
   if(!env.ADMIN_LOGIN_LIMIT)return fail('Administrator access temporarily unavailable.',503);
   const ip=req.headers.get('CF-Connecting-IP')||'unknown';
   const rate=await env.ADMIN_LOGIN_LIMIT.limit({key:'brightsteps-admin-login:'+ip});
   if(!rate.success)return fail('Too many attempts. Please wait a minute before trying again.',429,{'Retry-After':'60'});
   const candidate=(await readBody(req)).key;
   if(!validKey(candidate)||!await checkKey(key,candidate))return fail('Incorrect administrator access key.',401);
   const token=await issueSession(key,url.origin);
   return respond({authenticated:true,expiresAt:Number(token.split('.')[0])*1000},200,{'Set-Cookie':cookie(token,TTL)});
  }
  if(route==='logout'&&req.method==='POST'){
   if(!sameOrigin(req))return fail('Invalid request.',403);
   return respond({authenticated:false},200,{'Set-Cookie':cookie('',0)});
  }
  if(!await authenticated(req,key))return fail('Administrator sign-in required.',401);
  if(req.method!=='POST')return fail('Method not allowed.',405,{'Allow':'POST'});
  if(!sameOrigin(req))return fail('Invalid request.',403);
  // Query pseudonyms in a POST body, not a URL or access log.
  if(route==='dashboard')return respond(await dashboard(env.DB,await readBody(req)));
  if(route==='learner'){
   const supplied=(await readBody(req)).nickname;
   const nickname=typeof supplied==='string'?supplied:'';

   if(!/^[a-z0-9][a-z0-9_-]{4,29}$/.test(nickname))return fail('Invalid nickname.',400);
   const row=await env.DB.prepare('SELECT username,state,updated_at FROM learners WHERE username=?').bind(nickname).first<RawRow>();
   return row?respond(detail(row)):fail('Learner not found.',404);
  }
  return fail('Not found.',404);
 }catch(e){
  if(e instanceof RangeError)return fail(e.message,400);
  // Do not log keys, cookies, requests, learner names or records.
  console.error('Admin request failed');
  return fail('Unable to load administrator data. Please try again.',500);
 }
}
