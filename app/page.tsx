"use client";
import {useState,useEffect,useRef,useCallback} from 'react';
import type {View,Settings} from '../lib/quiz';
import type {Subject} from '../lib/bank';
import {questionSeconds} from '../lib/timing';
import {quickHint} from '../lib/hints';
import {BookOpen,Calculator,Star,Sparkles,Trophy,Clock,ShieldCheck,Check,ChevronLeft,LogOut,Home,History,Lightbulb,Target,Flame,Heart,GraduationCap,Timer,CheckCircle2,RefreshCw,ArrowRight,Lock,Volume2,Menu} from 'lucide-react';
const badges=[
 {id:'first',name:'First Steps',desc:'Complete your first quiz',emoji:'🌱',color:'mint'},
 {id:'star',name:'Shining Star',desc:'Reach 70% or more',emoji:'⭐',color:'yellow'},
 {id:'champion',name:'Super Scholar',desc:'Reach 90% or more',emoji:'🏆',color:'purple'},
 {id:'perfect',name:'Perfect Score',desc:'Get every answer right',emoji:'💎',color:'blue'},
 {id:'explorer',name:'Curious Explorer',desc:'Complete 5 quizzes',emoji:'🧭',color:'orange'},
 {id:'persistent',name:'Keep Going!',desc:'Complete 10 quizzes',emoji:'🚀',color:'pink'},
 {id:'hundred',name:'Century Club',desc:'Answer 100 questions correctly',emoji:'🎯',color:'mint'},
 {id:'allrounder',name:'All-Rounder',desc:'Complete both subjects',emoji:'📚',color:'blue'},
 {id:'learning-streak',name:'Learning Streak',desc:'Practise 3 days in a row',emoji:'🔥',color:'orange'},
 {id:'topic-master',name:'Topic Master',desc:'90% on 10+ topic questions',emoji:'🧠',color:'purple'},
 {id:'personal-best',name:'Personal Best',desc:'Beat your previous best score',emoji:'📈',color:'mint'},
 {id:'comeback',name:'Comeback Star',desc:'Improve a weak topic',emoji:'🚀',color:'pink'},
 {id:'weekly-champion',name:'Weekly Champion',desc:'Practise on 3 days in a week',emoji:'🏆',color:'yellow'}
];
const featuredIds=['learning-streak','topic-master','personal-best','perfect','comeback','weekly-champion'];
const featuredBadges=featuredIds.map(id=>badges.find(b=>b.id===id)!);
const otherBadges=badges.filter(b=>!featuredIds.includes(b.id));
const subjectTitle=(s:Subject)=>s==='maths'?'Mathematics':'English';
const years=Array.from({length:11},(_,i)=>i+1);
const stage=(y:number)=>y<=2?'Key Stage 1':y<=6?'Key Stage 2':y<=9?'Key Stage 3':'Key Stage 4';
const label=(s:string)=>s;
const fmt=(sec:number)=>`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
const date=(time:number)=>new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const randomNickname=()=>{let x=new Uint32Array(1);crypto.getRandomValues(x);return ['Bright','Clever','Happy','Swift','Curious','Brave'][x[0]%6]+['Panda','Owl','Fox','Star','Otter','Tiger'][(x[0]>>>5)%6]+'-'+(x[0].toString(36).slice(-6).padStart(6,'0'))};
function Brand(){return <div className="brand"><span className="brand-mark"><Sparkles size={24} strokeWidth={2.8}/></span><span>bright<span className="brand-accent">steps</span><span className="brand-dot">.</span></span></div>}
function Sticker({b,unlocked=true}:{b:typeof badges[number];unlocked?:boolean}){return <div className={'sticker '+b.color+(unlocked?'':' locked')}><span aria-hidden="true">{b.emoji}</span>{!unlocked&&<i><Lock size={12}/></i>}</div>}

type ConfirmKind='leave'|'restart'|'submit'|'expiry';
function QuizDialog({kind,quiz,onClose,onConfirm}:{kind:ConfirmKind;quiz:NonNullable<View['quiz']>;onClose:()=>void;onConfirm:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>{if(dialog?.open)dialog.close()}},[]);
 const unanswered=quiz.settings.amount-quiz.answered;
 const title=kind==='leave'?'Leave this quiz?':kind==='restart'?'Start a new quiz?':kind==='expiry'?'Time is up!':'Submit your quiz?';
 const description=kind==='expiry'?'This question’s time has ended. You can keep going and review the other questions before submitting.':kind==='submit'?(unanswered?`You have ${unanswered} unanswered question${unanswered===1?'':'s'}. Submit anyway, or go back to review.`:'You have answered every question. Ready to see your results?'):'Your current quiz progress will be lost. Your next quiz will have fresh questions.';
 return <dialog ref={ref} className="quiz-dialog" aria-labelledby="quiz-dialog-title" aria-describedby="quiz-dialog-desc" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===ref.current)onClose()}}>
 <div className="quiz-dialog-content">
 <button className="dialog-close" aria-label="Close confirmation" onClick={onClose}>×</button>
 <div className={'dialog-emblem '+(kind==='submit'?'submit-emblem':'')}>{kind==='submit'?<Check size={28}/>:kind==='restart'?<RefreshCw size={28}/>:kind==='expiry'?<Clock size={28}/>:<LogOut size={28}/>}</div>
 <h2 id="quiz-dialog-title">{title}</h2><p id="quiz-dialog-desc">{description}</p>
 <div className="dialog-progress"><div><strong>Your progress</strong><b>{quiz.answered} of {quiz.settings.amount} answered</b></div><progress aria-label="Quiz progress" value={quiz.answered} max={quiz.settings.amount}/><small>{Math.round(100*quiz.answered/quiz.settings.amount)}% complete · {unanswered} unanswered</small></div>
 {kind==='leave'&&!quiz.paused&&!quiz.expired&&<p className="dialog-time">The question timer keeps running while this window is open.</p>}
 <div className="dialog-actions"><button autoFocus className="primary wide" onClick={onClose}>{kind==='submit'?'Back to review':kind==='restart'?'Keep current quiz':kind==='expiry'?'Stay here':'Continue quiz'}</button><button className={kind==='submit'||kind==='expiry'?'secondary wide':'dialog-danger'} onClick={onConfirm}>{kind==='leave'?'Leave quiz':kind==='restart'?'Start new quiz':kind==='expiry'?(quiz.position===quiz.settings.amount?'Review quiz':'Next question'):'Submit quiz'}</button></div>
 </div></dialog>
}

function App(){
 const [name,setName]=useState(''),[data,setData]=useState<View|null>(null),[screen,setScreen]=useState<'home'|'quiz'|'review'|'result'|'rewards'|'history'>('home');
 const [year,setYear]=useState(3),[subject,setSubject]=useState<Subject>('maths'),[amount,setAmount]=useState(10),[relaxed,setRelaxed]=useState(false);
 const [busy,setBusy]=useState(false),[err,setErr]=useState(''),[remaining,setRemaining]=useState(0),[review,setReview]=useState(false);
 const [confirmKind,setConfirmKind]=useState<ConfirmKind|null>(null);
 const expirySeen=useRef(new Set<string>());
 const busyRef=useRef(false),[loaded,setLoaded]=useState(false);
 const api=useCallback(async(action:string,extra:Record<string,unknown>={},handle?:string)=>{
  if(busyRef.current)return null;busyRef.current=true;setBusy(true);setErr('');
  try{
   const res=await fetch('/api/quiz',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:handle??data?.username??name,action,...extra})});
   const result=await res.json() as View & {error?:string};if(!res.ok)throw new Error(result.error||'Please try again.');
   setData(result);return result;
  }catch(e){setErr(e instanceof Error?e.message:'Please try again.');return null}finally{setBusy(false);busyRef.current=false}
 },[name,data?.username]);
 const login=async(handle:string)=>{const v=await api('login',{},handle);if(v){sessionStorage.setItem('brightsteps-nickname',v.username);setName(v.username);const prefs=v.preferences??v.quiz?.settings??{year:3,subject:'maths' as const,amount:10,relaxed:false};setYear(prefs.year);setSubject(prefs.subject);setAmount(prefs.amount);setRelaxed(prefs.relaxed);setScreen('home')}};
 useEffect(()=>{const saved=sessionStorage.getItem('brightsteps-nickname');if(saved){setName(saved);void login(saved)}setLoaded(true)},[]);
 const quiz=data?.quiz;
 const chooseAnswer=async(choice:number|null)=>{if(quiz&&!busyRef.current&&remaining>0&&!quiz.paused)await api('answer',{id:quiz.id,index:quiz.index,choice})};
 useEffect(()=>{
  if(!quiz||screen!=='quiz')return;
  function tick(){setRemaining(quiz!.deadline?Math.max(0,Math.ceil((quiz!.deadline-Date.now())/1000)):Math.ceil(quiz!.remainingMs/1000))}
  tick();const t=setInterval(tick,250);return()=>clearInterval(t)
 },[quiz?.id,quiz?.position,quiz?.deadline,quiz?.remainingMs,screen]);
 useEffect(()=>{
  if(!quiz||screen!=='quiz'||confirmKind||busy||!quiz.deadline||quiz.deadline>Date.now()||remaining!==0)return;
  const id=quiz.id+':'+quiz.index;
  if(!expirySeen.current.has(id)){expirySeen.current.add(id);setConfirmKind('expiry')}
 },[quiz?.id,quiz?.index,quiz?.deadline,screen,remaining,confirmKind,busy]);
 useEffect(()=>{if(screen==='quiz'){const el=document.getElementById('question-heading');el?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}},[screen,quiz?.id,quiz?.position]);
 const begin=async(confirmed=false)=>{
  if(busyRef.current)return;
  if(quiz&&!confirmed){setConfirmKind('restart');return;}
  const v=await api('start',{settings:{year,subject,amount,relaxed},...(quiz?{replaceId:quiz.id}:{})});
  if(v?.quiz){setRemaining(Math.ceil(v.quiz.remainingMs/1000));setScreen('quiz')}
 };
 const go=async(position:number)=>{
  if(!quiz||busyRef.current)return;
  const v=await api('navigate',{id:quiz.id,index:quiz.index,position});
  if(v?.quiz){setRemaining(Math.ceil(v.quiz.remainingMs/1000));setScreen('quiz')}
 };
 const openReview=async()=>{
  if(!quiz||busyRef.current||quiz.visited!==quiz.settings.amount)return;
  const v=await api('pause',{id:quiz.id,index:quiz.index});
  if(v?.quiz){setRemaining(Math.ceil(v.quiz.remainingMs/1000));setScreen('review')}
 };
 const finish=async(confirmed=false)=>{
  if(!quiz||busyRef.current)return;
  if(!confirmed){setConfirmKind('submit');return;}
  const v=await api('submit',{id:quiz.id});
  if(v&&!v.quiz){setReview(false);setScreen('result')}
 };
 const cancelQuiz=async(confirmed=false)=>{
  if(!quiz||busyRef.current)return;
  if(!confirmed){setConfirmKind('leave');return;}
  const v=await api('cancel',{id:quiz.id});
  if(v&&!v.quiz){setRemaining(0);setScreen('home')}
 };
 const home=()=>{if(busyRef.current)return;if(quiz&&(screen==='quiz'||screen==='review'))void cancelQuiz();else setScreen('home')};
 const signout=()=>{if(busyRef.current)return;sessionStorage.removeItem('brightsteps-nickname');setData(null);setName('');setScreen('home');setErr('');setRemaining(0)};
 const result=data?.latest;
 const repeat=async(mode:'same'|'new')=>{
  if(!result||quiz||busyRef.current)return;
  const v=await api('repeat',{id:result.id,mode});
  if(v?.quiz){
   const prefs=v.quiz.settings;setYear(prefs.year);setSubject(prefs.subject);setAmount(prefs.amount);setRelaxed(prefs.relaxed);
   setReview(false);setRemaining(Math.ceil(v.quiz.remainingMs/1000));setScreen('quiz');
  }
 };

 return <div className="site-shell">
 <header className="top"><div className="top-inner"><button className="brand-btn" onClick={home} disabled={busy} aria-label="BrightSteps home"><Brand/></button>
 {!data?<div className="top-note"><ShieldCheck size={18}/> No password needed</div>:<><nav aria-label="Main navigation"><button className={screen==='home'?'nav-active':''} onClick={home} disabled={busy}><Home size={18}/><span>Practice</span></button><button className={screen==='rewards'?'nav-active':''} onClick={()=>setScreen('rewards')} disabled={busy}><Trophy size={18}/><span>Stickers</span></button><button className={screen==='history'?'nav-active':''} onClick={()=>setScreen('history')} disabled={busy}><History size={18}/><span>Progress</span></button></nav><div className="profile"><div className="avatar">{data.username[0].toUpperCase()}</div><span className="profile-name">{label(data.username)}</span><button className="icon-btn" onClick={signout} disabled={busy} aria-label="Sign out" title="Sign out"><LogOut size={19}/></button></div></>}
 </div></header>
 <main className={'main '+(!data?'welcome-main':(screen==='quiz'||screen==='review')?'quiz-main':'')}>
 {!data ? <><div className="welcome">
 <section className="welcome-left"><div className="school-pill"><span>✦</span> LEARNING FOR YEARS 1–11</div><h1>Little steps.<br/>Big <span>discoveries<span className="period">.</span></span></h1><p>Explore Maths and English, one question at a time. Every try helps your brain grow!</p>
 <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="art-dot art-dot-1"></div><div className="art-dot art-dot-2"></div><div className="art-spark">✦</div><div className="art-star">✧</div><div className="art-tile tile-math"><span>×</span><span>+</span><span>÷</span><span>−</span></div><div className="art-tile tile-english"><span>Aa</span><i></i><i></i><i></i></div><div className="art-tile tile-star"><span>★</span><div className="star-eyes">• •</div><div className="star-smile">⌣</div></div><div className="art-tile tile-rocket">🚀</div><div className="mini-text">You've got this!</div></div>
 <div className="welcome-features"><div><span className="feature-icon mint"><Calculator size={19}/></span><b>Maths</b></div><div><span className="feature-icon purple"><BookOpen size={19}/></span><b>English</b></div><div><span className="feature-icon yellow"><Star size={19}/></span><b>Earn stickers</b></div></div>
 </section>
 <section className="login-card"><div className="hello-icon">👋</div><h2>Hi, learner!</h2><p>Choose a fun nickname to start your adventure or continue where you left off.</p>
 <form onSubmit={e=>{e.preventDefault();void login(name)}}><label htmlFor="nickname">Your nickname</label><input id="nickname" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9_-]{4,29}" placeholder="e.g. CleverOwl-23" value={name} onChange={e=>setName(e.target.value)} required/><div className="nickname-help">5–30 letters, numbers, hyphens or underscores.</div><button type="button" className="text-btn suggest" onClick={()=>setName(randomNickname())}><Sparkles size={16}/> Suggest a unique nickname</button>
 {err&&<div className="error" role="alert">{err}</div>}<button className="primary wide" disabled={busy||!loaded||name.trim().length<5} type="submit">{busy?'Getting ready…':"Let's begin!"} <Sparkles size={19}/></button></form>
 <div className="privacy"><ShieldCheck size={20}/><span>Use a made-up nickname, not your real name. Keep it private and remember it to return. Anyone who knows your nickname can open your progress. The BrightSteps administrator can view your nickname and quiz progress to monitor learning. No email or school name needed.</span></div>
 </section></div><section className="intro-strip"><div><span>66,000</span><p>practice questions</p></div><div><span>11</span><p>school years</p></div><div><span>2</span><p>exciting subjects</p></div><div><span>{badges.length}</span><p>collectible stickers</p></div></section></> :
 screen==='home'?<>
 <div className="student-heading"><div><h1>Hi, {label(data.username)}! 👋</h1><p>Ready to practise?</p></div><div className="student-stats"><button className="secondary" onClick={()=>setScreen('history')}><Star size={18}/> {data.total} quizzes</button><button className="secondary" onClick={()=>setScreen('rewards')}><Trophy size={18}/> {data.badges.length} stickers</button></div></div>
 {quiz&&<div className="resume compact-resume"><div><b>Continue your quiz</b><p>Year {quiz.settings.year} · {subjectTitle(quiz.settings.subject)} · {quiz.answered}/{quiz.settings.amount} answered</p></div><div className="resume-actions"><button className="secondary" onClick={()=>cancelQuiz()} disabled={busy}>Cancel</button><button className="primary" onClick={()=>go(quiz.position)} disabled={busy}>Continue <ArrowRight size={18}/></button></div></div>}
 <section className="setup-card simple-setup"><h2>New quiz</h2>
 <div className="setup-field"><label htmlFor="school-year">School year</label><select id="school-year" value={year} onChange={e=>setYear(Number(e.target.value))}>{years.map(y=><option key={y} value={y}>Year {y}</option>)}</select></div>
 <div className="setup-field"><span id="subject-label">Subject</span><div className="subject-grid compact-subjects" role="group" aria-labelledby="subject-label"><button className={'subject-card maths '+(subject==='maths'?'chosen':'')} onClick={()=>setSubject('maths')} aria-pressed={subject==='maths'}><Calculator size={25}/><b>Maths</b>{subject==='maths'&&<Check size={17}/>}</button><button className={'subject-card english '+(subject==='english'?'chosen':'')} onClick={()=>setSubject('english')} aria-pressed={subject==='english'}><BookOpen size={25}/><b>English</b>{subject==='english'&&<Check size={17}/>}</button></div></div>
 <div className="setup-field"><span id="amount-label">Questions</span><div className="amount-grid compact-amounts" role="group" aria-labelledby="amount-label">{[5,10,20,50,100].map(n=><button key={n} className={amount===n?'chosen':''} aria-pressed={amount===n} onClick={()=>setAmount(n)}>{n}</button>)}</div></div>
 <label className="compact-time"><input type="checkbox" checked={relaxed} onChange={e=>setRelaxed(e.target.checked)}/><span>Extra thinking time</span><small>{questionSeconds(year,subject)*(relaxed?2:1)}s per question</small></label>
 <button className="primary wide start-quiz" onClick={()=>begin()} disabled={busy}>{busy?'Getting ready…':'Start quiz'} <ArrowRight size={20}/></button>
 {err&&<div className="error" role="alert">{err}</div>}</section>
 </>:
 screen==='quiz'&&quiz?<><div className="quiz-header"><button className="text-btn back" onClick={()=>cancelQuiz()} disabled={busy}><ChevronLeft size={19}/> Cancel quiz</button><div className="quiz-tag">{subjectTitle(quiz.settings.subject)} · Year {quiz.settings.year}</div></div>
 <div className="quiz-progress-label"><b>Question {quiz.position} of {quiz.settings.amount}</b><span>{quiz.answered} answered</span></div><div className="progress-track quiz-track"><span style={{width:quiz.answered/quiz.settings.amount*100+'%'}}/></div>
 <section className="question-card"><div className="question-meta"><span className="question-kicker inline-kicker">Choose one answer</span><div className={'timer '+(remaining<=10?'low':'')}><Clock size={20}/><b>{remaining===0?'Time’s up':fmt(remaining)}</b></div></div><h1 id="question-heading" tabIndex={-1}>{quiz.question.prompt}</h1><div className="answer-grid">{quiz.question.options.map((option,i)=><button type="button" className={'answer'+(quiz.selected===i?' selected':'')} key={i} disabled={busy||remaining===0||quiz.paused} onClick={()=>chooseAnswer(i)} aria-pressed={quiz.selected===i}><span className="answer-letter">{'ABCD'[i]}</span><span>{option}</span></button>)}</div>
 {remaining===0?<p className="quiz-note" role="status">Time is up. Continue to another question.</p>:quiz.selected!==null?<p className="quiz-note" role="status"><Check size={17}/> <span>Saved. Tap another answer to change it.</span><button className="text-btn clear-answer" disabled={busy||quiz.paused} onClick={()=>chooseAnswer(null)}>Clear answer</button></p>:<p className="quiz-note">You can skip and come back.</p>}
 {quiz.selected!==null&&quiz.hint&&<p className="quiz-note short-hint" role="status"><Lightbulb size={19} aria-hidden="true"/><span><strong>Quick hint: </strong>{quiz.hint}</span></p>}
 {err&&<div className="error" role="alert">{err}</div>}
 <div className="question-actions quiz-actions"><button className="secondary" onClick={()=>go(quiz.position-1)} disabled={busy||quiz.position===1}><ChevronLeft size={19}/> Previous</button>
 {quiz.position<quiz.settings.amount?<button className="primary" onClick={()=>go(quiz.position+1)} disabled={busy}>{quiz.selected===null&&remaining>0?'Skip for now':'Next question'} <ArrowRight size={19}/></button>:<button className="primary" onClick={openReview} disabled={busy}>Review &amp; submit <ArrowRight size={19}/></button>}</div></section>
 <section className="question-navigator"><details key={quiz.id} open={quiz.settings.amount<=20}><summary className="navigator-summary">Questions <small>{quiz.visited} of {quiz.settings.amount} visited</small></summary><div className="question-numbers">{Array.from({length:quiz.settings.amount},(_,i)=>{const q=quiz.questions[i];const status=q&&quiz.position===i+1&&remaining===0&&quiz.selected===null?'expired':q?.status??'not visited';return <button key={i} disabled={busy||!q} className={'question-number '+status+(quiz.position===i+1?' current':'')} aria-label={`Question ${i+1}, ${status}`} aria-current={quiz.position===i+1?'step':undefined} onClick={()=>go(i+1)}>{i+1}</button>})}</div><div className="navigator-legend"><span><i className="answered"/> Answered</span><span><i className="skipped"/> Skipped</span><span><i className="expired"/> Time up</span></div></details>{quiz.visited===quiz.settings.amount&&quiz.position!==quiz.settings.amount&&<button className="secondary review-return" onClick={openReview} disabled={busy}>Review &amp; submit <ArrowRight size={18}/></button>}</section>
 </>:
 screen==='review'&&quiz?<><div className="quiz-header"><button className="text-btn back" onClick={()=>cancelQuiz()} disabled={busy}><ChevronLeft size={19}/> Cancel quiz</button><div className="quiz-tag">{subjectTitle(quiz.settings.subject)} · Year {quiz.settings.year}</div></div>
 <section className="question-card review-submit"><div className="review-heading"><h1>Ready to submit?</h1><p>You answered <b>{quiz.answered} of {quiz.settings.amount}</b> questions. {quiz.answered<quiz.settings.amount?'Tap a number to revisit it.':'Tap a number to change your answer while time remains.'}</p></div>
 <div className="question-numbers review-numbers">{quiz.questions.map(q=><button key={q.position} className={'question-number '+q.status} onClick={()=>go(q.position)} disabled={busy} aria-label={`Question ${q.position}, ${q.status}`}>{q.position}</button>)}</div><div className="navigator-legend"><span><i className="answered"/> Answered</span><span><i className="skipped"/> Skipped</span><span><i className="expired"/> Time up</span></div>
 {err&&<div className="error" role="alert">{err}</div>}<div className="question-actions quiz-actions"><button className="secondary" onClick={()=>go(quiz.position)} disabled={busy}><ChevronLeft size={19}/> Back to quiz</button><button className="primary" onClick={()=>finish()} disabled={busy}>Submit quiz <Check size={20}/></button></div></section></>:
 screen==='result'&&result?<><section className="result-card"><div className="result-art">{result.score>=90?'🏆':result.score>=70?'🌟':'🌱'}</div><h1>{result.score>=90?'Amazing achievement!':result.score>=70?'Look at you shine!':'Every step counts!'}</h1><div className="score-ring" style={{'--score':result.score+'%'} as React.CSSProperties}><div><b>{result.score}%</b><span>Your score</span></div></div><div className="result-stats"><div><b>{result.correct}/{result.amount}</b><span>Correct answers</span></div><div><b>70%</b><span>Practice goal</span></div><div><b>Year {result.year}</b><span>{subjectTitle(result.subject)}</span></div></div><div className="result-buttons">{quiz?<button className="primary" onClick={()=>go(quiz.position)} disabled={busy}>Continue quiz <ArrowRight size={18}/></button>:<><button className="primary" onClick={()=>repeat('new')} disabled={busy}>New questions <Sparkles size={18}/></button>{data.canRetry&&<button className="secondary" onClick={()=>repeat('same')} disabled={busy}><RefreshCw size={18}/> Retry this quiz</button>}</>}</div>{err&&<div className="error" role="alert">{err}</div>}</section>
 {result.review.length>0&&<section className="review-card"><div className="section-title"><span className="step-icon yellow"><Lightbulb size={24}/></span><div><h2>Review missed questions</h2></div><button className="secondary review-toggle" onClick={()=>setReview(!review)}>{review?'Hide':'Show'} {result.review.length} questions</button></div>{review&&<div className="review-list">{result.review.map((r,i)=><article key={i}><span className="topic-tag">Revise: {r.topic}</span><h3>{r.prompt}</h3><p>Your answer: <b>{r.selected??'Skipped / time ran out'}</b></p><p className="right-answer">Correct answer: <b>{r.correct}</b></p><details className="lesson-note"><summary><BookOpen size={17}/> Short lesson note</summary><div><h4>{r.topic}</h4><p><b>Remember:</b> {quickHint(r.topic,result.subject)}</p><p><b>Worked answer:</b> {r.explanation}</p></div></details></article>)}</div>}</section>}</>:
 screen==='rewards'?<><div className="dashboard-head"><div><h1>My stickers</h1></div><div className="reward-count"><Trophy size={26}/> {data.badges.length} of {badges.length} earned</div></div><section className="sticker-grid featured-stickers">{featuredBadges.map(b=><article className="sticker-card" key={b.id}><Sticker b={b} unlocked={data.badges.includes(b.id)}/><h2>{b.name}</h2><p>{b.desc}</p><span className={data.badges.includes(b.id)?'earned':'not-earned'}>{data.badges.includes(b.id)?'✓ Earned':'Not yet earned'}</span></article>)}</section><details className="more-stickers"><summary>More stickers <small>{otherBadges.filter(b=>data.badges.includes(b.id)).length}/{otherBadges.length} earned</small></summary><section className="sticker-grid">{otherBadges.map(b=><article className="sticker-card" key={b.id}><Sticker b={b} unlocked={data.badges.includes(b.id)}/><h2>{b.name}</h2><p>{b.desc}</p><span className={data.badges.includes(b.id)?'earned':'not-earned'}>{data.badges.includes(b.id)?'✓ Earned':'Not yet earned'}</span></article>)}</section></details><button className="primary reward-back" onClick={()=>setScreen('home')}>Back to practice <Sparkles size={18}/></button></>:
 screen==='history'?<><div className="dashboard-head"><div><h1>My progress</h1></div></div><div className="history-stats"><div><Star/><b>{data.total}</b><span>Quizzes completed</span></div><div><CheckCircle2/><b>{data.correctTotal}</b><span>Correct answers</span></div><div><Trophy/><b>{data.badges.length}</b><span>Stickers earned</span></div></div><section className="history-card"><h2>Recent quizzes</h2>{data.recent.length===0?<div className="empty"><span>🌱</span><h3>Your adventure starts here</h3><p>Complete a quiz and your progress will appear here.</p><button className="primary" onClick={()=>setScreen('home')}>Start practising</button></div>:<div className="history-list">{data.recent.map((r,i)=><button key={r.id} className="history-row" onClick={()=>{if(i===0&&result){setReview(false);setScreen('result')}}} disabled={i!==0}><span className={'feature-icon '+(r.subject==='maths'?'mint':'purple')}>{r.subject==='maths'?<Calculator size={24}/>:<BookOpen size={24}/>}</span><div className="history-label"><b>{subjectTitle(r.subject)} · Year {r.year}</b><small>{date(r.date)} · {r.amount} questions</small></div><div><b className="history-score">{r.score}%</b><small>{r.correct} correct</small></div>{i===0&&<span className="view-result">View result</span>}</button>)}</div>}</section></>:
 <div className="empty"><h2>Ready for another quiz?</h2><button className="primary" onClick={()=>setScreen('home')}>Back to practice</button></div>}
 </main>{confirmKind&&quiz&&<QuizDialog kind={confirmKind} quiz={quiz} onClose={()=>setConfirmKind(null)} onConfirm={()=>{const kind=confirmKind;setConfirmKind(null);if(kind==='leave')void cancelQuiz(true);else if(kind==='restart')void begin(true);else if(kind==='expiry'){if(quiz.position===quiz.settings.amount)void openReview();else void go(quiz.position+1)}else void finish(true)}}/>}<footer><span>BrightSteps <span className="footer-heart">♥</span> Learn a little every day.</span><span>England National Curriculum-inspired · Years 1–11</span></footer></div>
}
export default App;
