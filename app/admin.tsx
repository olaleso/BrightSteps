import {useEffect,useRef,useState} from 'react';
import {Activity,ArrowLeft,BookOpen,CheckCircle2,ChevronLeft,ChevronRight,Clock,Lock,LogOut,RefreshCw,Search,ShieldCheck,Sparkles,Target,Trophy,Users} from 'lucide-react';
import type {AdminDashboard,LearnerDetail,LearnerRow,QuizRecord} from '../lib/admin-types';
import './admin.css';

const number=(n:number)=>n.toLocaleString('en-GB');
const day=(n:number)=>n?new Date(n).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'}):'—';
const subject=(s:string)=>s==='maths'?'Maths':'English';
const activity=(n:number)=>{const ms=Math.max(0,Date.now()-n),mins=Math.floor(ms/60000);return !n?'—':mins<1?'Just now':mins<60?mins+' min ago':mins<1440?Math.floor(mins/60)+' hr ago':Math.floor(mins/1440)+' d ago'};
class ApiError extends Error {constructor(message:string,readonly status:number){super(message)}}
async function request<T>(route:string,body?:Record<string,unknown>):Promise<T>{
 const response=await fetch('/api/admin/'+route,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 const result=await response.json() as T&{error?:string};
 if(!response.ok)throw new ApiError(result.error||'Something went wrong. Please try again.',response.status);
 return result;
}
function Score({value}:{value:number|null}){return value===null?<span className="admin-muted">—</span>:<span className={'admin-score '+(value>=70?'goal':'')}>{value}%</span>}
function ActiveStatus({row}:{row:LearnerRow}){return row.active?<span className="admin-state open"><span/> In progress</span>:row.completed?<span className="admin-state complete"><span/> Practised</span>:<span className="admin-state new"><span/> New learner</span>}
function Logo(){return <div className="admin-brand"><span className="admin-brand-icon"><Sparkles size={23}/></span><span>bright<span>steps.</span><small>Administrator</small></span></div>}
function QuizHistory({rows}:{rows:QuizRecord[]}){
 return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Completed</th><th>Year / subject</th><th>Questions</th><th>Correct</th><th>Score</th></tr></thead><tbody>{rows.map((q,i)=><tr key={q.date+'-'+i}><td>{day(q.date)}</td><td><strong>Year {q.year}</strong> · {subject(q.subject)}{q.relaxed&&<small className="admin-table-sub">Extra thinking time</small>}</td><td>{q.amount}</td><td>{q.correct}/{q.amount}</td><td><Score value={q.score}/></td></tr>)}</tbody></table>{!rows.length&&<div className="admin-empty">No completed quizzes yet.</div>}</div>
}

export default function Admin(){
 const [session,setSession]=useState<'checking'|'locked'|'ready'|'disabled'>('checking'),[expiresAt,setExpiresAt]=useState<number|null>(null);
 const [key,setKey]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[data,setData]=useState<AdminDashboard|null>(null),[detail,setDetail]=useState<LearnerDetail|null>(null);
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[page,setPage]=useState(1);
 const operation=useRef(false);
 const locked=()=>{setSession('locked');setData(null);setDetail(null);setKey('');setExpiresAt(null)};
 const handleError=(e:unknown)=>{if(e instanceof ApiError&&e.status===401){locked()}setError(e instanceof Error?e.message:'Please try again.')};
 async function load(p=page,q=query,f=filter){
  if(operation.current)return;operation.current=true;setBusy(true);setError('');
  try{const value=await request<AdminDashboard>('dashboard',{page:p,q,filter:f});setData(value);setPage(value.page);setQuery(q);setFilter(f)}
  catch(e){handleError(e)}finally{operation.current=false;setBusy(false)}
 }
 async function check(){
  setError('');
  try{const result=await request<{configured:boolean;authenticated:boolean;expiresAt:number|null}>('session');if(!result.configured){setSession('disabled');return}setSession(result.authenticated?'ready':'locked');setExpiresAt(result.expiresAt??null);if(result.authenticated)await load(1,'','all')}
  catch(e){setSession('locked');handleError(e)}
 }
 useEffect(()=>{void check()},[]);
 useEffect(()=>{
  if(session!=='ready'||expiresAt===null)return;
  const expire=()=>{if(Date.now()>=expiresAt){locked();setError('Your administrator session expired. Please sign in again.')}};
  const timer=window.setTimeout(expire,Math.max(0,expiresAt-Date.now()));
  window.addEventListener('focus',expire);document.addEventListener('visibilitychange',expire);
  return()=>{window.clearTimeout(timer);window.removeEventListener('focus',expire);document.removeEventListener('visibilitychange',expire)}
 },[session,expiresAt]);
 async function login(e:React.FormEvent){
  e.preventDefault();if(operation.current)return;operation.current=true;setBusy(true);setError('');
  let ok=false;
  try{const result=await request<{expiresAt:number}>('login',{key});setExpiresAt(result.expiresAt);setSession('ready');setKey('');setSearch('');setQuery('');setFilter('all');setPage(1);ok=true}
  catch(e){handleError(e)}finally{operation.current=false;setBusy(false)}
  if(ok)await load(1,'','all');
 }
 async function logout(){
  if(operation.current)return;operation.current=true;setBusy(true);setError('');
  try{await request('logout',{});locked()}
  catch(e){handleError(e)}finally{operation.current=false;setBusy(false)}
 }
 async function openLearner(nickname:string){
  if(operation.current)return;operation.current=true;setBusy(true);setError('');
  try{const row=await request<LearnerDetail>('learner',{nickname});setDetail(row);window.scrollTo({top:0,behavior:'auto'})}
  catch(e){handleError(e)}finally{operation.current=false;setBusy(false)}
 }
 const totalPages=data?Math.max(1,Math.ceil(data.totalMatches/data.pageSize)):1;
 return <div className="admin-shell"><header className="admin-top"><div className="admin-top-inner"><Logo/><div className="admin-top-actions">{session==='ready'?<><span className="admin-private"><ShieldCheck size={16}/> Private admin area</span><button className="admin-secondary" onClick={logout} disabled={busy}><LogOut size={17}/> Sign out</button></>:<span className="admin-private"><Lock size={16}/> Restricted access</span>}</div></div></header>
 {session!=='ready'?<main className="admin-login-wrap"><section className="admin-login-card"><span className="admin-lock-icon"><Lock size={28}/></span><h1>Administrator sign-in</h1><p>View learner progress and activity in your private BrightSteps dashboard.</p>
 {session==='checking'?<div className="admin-skeleton">Checking administrator access…</div>:session==='disabled'?<div className="admin-alert">Administrator access has not been configured. The platform owner must set the private access key in Cloudflare.<button className="admin-secondary" onClick={check}>Check again</button></div>:<form onSubmit={login}><label htmlFor="admin-key">Administrator access key</label><input id="admin-key" type="password" autoComplete="current-password" value={key} onChange={e=>setKey(e.target.value)} maxLength={128} required placeholder="Enter your private access key"/>{error&&<div className="admin-error" role="alert">{error}</div>}<button className="admin-primary admin-wide" type="submit" disabled={busy||!key}>{busy?'Signing in…':'Sign in'} <ArrowLeft size={18} className="admin-enter"/></button></form>}
 <div className="admin-login-note"><ShieldCheck size={17}/> Student nicknames cannot be used to sign in here.</div></section></main>:
 <main className="admin-main">
 {detail?<><button className="admin-back" disabled={busy} onClick={()=>{setDetail(null);setError('')}}><ArrowLeft size={17}/> All learners</button>
 <div className="admin-title-row"><div className="admin-title"><span className="admin-eyebrow">LEARNER PROGRESS</span><h1>{detail.nickname}</h1><p>Last activity: {day(detail.lastActivity)} · <ActiveStatus row={detail}/></p></div><button className="admin-secondary" disabled={busy} onClick={()=>openLearner(detail.nickname)}><RefreshCw size={16}/> Refresh</button></div>
 <div className="admin-stats detail-stats"><div className="admin-stat"><span className="admin-stat-label"><BookOpen size={19}/> Quizzes completed</span><strong>{number(detail.completed)}</strong><small>All time</small></div><div className="admin-stat"><span className="admin-stat-label"><CheckCircle2 size={19}/> Correct answers</span><strong>{number(detail.correctTotal)}</strong><small>All time</small></div><div className="admin-stat"><span className="admin-stat-label"><Target size={19}/> Average score</span><strong>{detail.recentAverage===null?'—':detail.recentAverage+'%'}</strong><small>Last {detail.history.length} retained quizzes</small></div><div className="admin-stat"><span className="admin-stat-label"><Trophy size={19}/> Stickers</span><strong>{detail.stickers}</strong><small>{detail.recentGoalCount} recent quizzes at 70%+</small></div></div>
 {detail.active&&<section className="admin-active-card"><div className="admin-active-icon"><Clock size={23}/></div><div><h2>Unfinished quiz</h2><p>Year {detail.active.year} · {subject(detail.active.subject)} · {detail.active.answered} of {detail.active.amount} answered</p><progress max={detail.active.amount||1} value={detail.active.answered} aria-label="Unfinished quiz progress"/><small>Started {day(detail.active.started)} · the learner may have left the app</small></div></section>}
 {error&&<div role="alert" className="admin-error">{error}</div>}
 <section className="admin-panel"><div className="admin-panel-head"><div><h2>Recent quiz results</h2><p>Up to the last 20 completed quizzes, newest first.</p></div><div className="admin-summary-chip">Best recent <Score value={detail.bestRecent}/></div></div><QuizHistory rows={detail.history}/></section>
 <section className="admin-panel"><div className="admin-panel-head"><div><h2>Topics to practise</h2><p>Lowest recorded accuracy first, with at least 3 questions per topic.</p></div></div>{detail.topics.length?<div className="admin-topic-list">{detail.topics.map(t=><div className="admin-topic-row" key={t.year+t.subject+t.topic}><div><strong>{t.topic}</strong><small>Year {t.year} · {subject(t.subject)} · {t.correct}/{t.attempted} correct</small></div><progress max={100} value={t.accuracy} aria-label={t.topic+' accuracy'}/><Score value={t.accuracy}/></div>)}</div>:<div className="admin-empty">Not enough topic-level practice yet. Older quizzes may not have topic statistics.</div>}</section>
 </>:<>
 <div className="admin-title-row"><div className="admin-title"><span className="admin-eyebrow">LEARNING OVERVIEW</span><h1>BrightSteps dashboard</h1><p>Track practice, progress and recent learner activity.</p></div><button className="admin-secondary" disabled={busy} onClick={()=>load()}><RefreshCw size={17}/> {busy?'Loading…':'Refresh'}</button></div>
 {error&&<div className="admin-error" role="alert">{error}</div>}
 {data?<><div className="admin-stats"><div className="admin-stat"><span className="admin-stat-label"><Users size={19}/> Learner profiles</span><strong>{number(data.overview.learners)}</strong><small>Nickname accounts</small></div><div className="admin-stat"><span className="admin-stat-label"><Activity size={19}/> Active in last 24h</span><strong>{number(data.overview.active24h)}</strong><small>{number(data.overview.active7d)} in last 7 days</small></div><div className="admin-stat"><span className="admin-stat-label"><CheckCircle2 size={19}/> Quizzes completed</span><strong>{number(data.overview.completed)}</strong><small>All time</small></div><div className="admin-stat"><span className="admin-stat-label"><Clock size={19}/> Unfinished quizzes</span><strong>{number(data.overview.inProgress)}</strong><small>Saved attempts, not live users</small></div></div>
 <section className="admin-panel"><div className="admin-panel-head"><div><h2>Learners</h2><p>Most recent activity first. Select a nickname to view progress.</p></div><small className="admin-updated">Updated {day(data.generatedAt)}</small></div>
 <form className="admin-filters" onSubmit={e=>{e.preventDefault();void load(1,search,filter)}}><label className="admin-search"><Search size={18}/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search nickname" aria-label="Search nickname" maxLength={30}/></label><button className="admin-primary" disabled={busy} type="submit">Search</button><label className="admin-filter"><span>Filter</span><select aria-label="Filter learners" value={filter} disabled={busy} onChange={e=>load(1,query,e.target.value)}><option value="all">All learners</option><option value="in-progress">Unfinished quiz</option><option value="completed">Completed quizzes</option><option value="new">New learners</option></select></label>{query&&<button className="admin-link" type="button" disabled={busy} onClick={()=>{setSearch('');void load(1,'',filter)}}>Clear search</button>}</form>
 <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Nickname</th><th>Last activity (UK)</th><th>Quizzes</th><th>Latest score</th><th>Status</th><th/></tr></thead><tbody>{data.learners.map(row=><tr key={row.nickname}><td><button className="admin-name" onClick={()=>openLearner(row.nickname)} disabled={busy}><span className="admin-avatar">{row.nickname[0].toUpperCase()}</span><span>{row.nickname}</span></button></td><td><strong>{activity(row.lastActivity)}</strong><small className="admin-table-sub">{day(row.lastActivity)}</small></td><td><strong>{number(row.completed)}</strong></td><td><Score value={row.latest?.score??null}/>{row.latest&&<small className="admin-table-sub">Y{row.latest.year} · {subject(row.latest.subject)}</small>}</td><td><ActiveStatus row={row}/>{row.active&&<small className="admin-table-sub">Y{row.active.year} · {subject(row.active.subject)} · {row.active.answered}/{row.active.amount}</small>}</td><td><button className="admin-row-view" aria-label={'View progress for '+row.nickname} disabled={busy} onClick={()=>openLearner(row.nickname)}>View <ChevronRight size={16}/></button></td></tr>)}</tbody></table>{!data.learners.length&&<div className="admin-empty">{data.totalMatches?'No learners on this page.':'No matching learners.'}</div>}</div>
 <div className="admin-pagination"><span>{number(data.totalMatches)} matching profiles · Page {data.page} of {totalPages}</span><div><button className="admin-secondary" disabled={busy||page<=1} onClick={()=>load(page-1)}><ChevronLeft size={17}/> Previous</button><button className="admin-secondary" disabled={busy||page>=totalPages} onClick={()=>load(page+1)}>Next <ChevronRight size={17}/></button></div></div></section>
 <p className="admin-footnote"><ShieldCheck size={16}/> Only nickname and learning records are shown. Activity reflects saved quiz interactions and sign-ins, not real-time presence. A nickname is not a verified student identity.</p></>:<div className="admin-panel admin-empty">{busy?'Loading learner progress…':'No dashboard data yet. Select Refresh.'}</div>}
 </>}
 </main>}
 <footer className="admin-footer">BrightSteps · Private administrator view · Read-only learning records</footer></div>
}
