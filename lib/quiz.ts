import {tierPattern} from './curriculum-v3';
import {quickHint} from './hints';
import {awardAchievements,type AchievementState,type TopicStat} from './achievements';
import { BANK_SIZE,BANK_VERSION,getBank,questionSeconds,type Subject,type Question } from './bank';
export type Settings={year:number;subject:Subject;amount:number;relaxed:boolean};
type LegacyAnswer={index:number;choice:number|null;correct:boolean;timeout:boolean};
type LegacyActive={id:string;settings:Settings;answers:LegacyAnswer[];current:number;deadline:number;waiting:boolean;started:number;bankVersion?:number};
type Slot={index:number;choice:number|null;remainingMs:number};
type Active={id:string;settings:Settings;slots:Slot[];cursor:number;deadline:number;started:number;bankVersion:number;replay?:number[];avoid?:number[]};
type Summary={id:string;year:number;subject:Subject;amount:number;correct:number;score:number;date:number;relaxed:boolean};
type Result=Summary&{review:{prompt:string;correct:string;selected:string|null;explanation:string;topic:string}[]};
type CompletedSet={id:string;bankVersion:number;indices:number[]};
export type Learner={lastQuiz?:CompletedSet;seen:Record<string,number[]>;active:Active|LegacyActive|null;recent:Summary[];latest:Result|null;total:number;correctTotal:number;badges:string[];preferences?:Settings;achievements?:AchievementState};
export const empty=():Learner=>({seen:{},active:null,recent:[],latest:null,total:0,correctTotal:0,badges:[]});
const key=(s:Settings,version=BANK_VERSION)=>(version===1?'':'v'+version+':')+s.year+'-'+s.subject;
const seconds=(s:Settings,version=BANK_VERSION)=>questionSeconds(s.year,s.subject,version)*(s.relaxed?2:1);
const markSeen=(state:Learner,s:Settings,version:number,index:number)=>{
 const k=key(s,version);const seen=state.seen[k]??(state.seen[k]=[]);
 if(!seen.includes(index))seen.push(index);
};
// Record a question when it is served, not when it is answered. Cancelling a
// quiz cannot reset this history, even if the learner never selected an answer.
function allocate(state:Learner,settings:Settings,slots:Slot[],version=BANK_VERSION,avoid:number[]=[]):Slot{
 const k=key(settings,version);
 if((state.seen[k]?.length??0)>=BANK_SIZE)state.seen[k]=[];
 const used=new Set([...avoid,...slots.map(a=>a.index)]);
 const availableIndices=()=>{const excluded=new Set([...(state.seen[k]||[]),...used]);return Array.from({length:BANK_SIZE},(_,i)=>i).filter(i=>!excluded.has(i))};
 let available=availableIndices();
 // A fresh set must not overlap the immediately preceding set, including
 // when the question-bank cycle rolls over during that quiz.
 if(!available.length){state.seen[k]=[];available=availableIndices()}
 if(!available.length)throw Error('No question available');
 const pattern=version===3?tierPattern(settings.year):['reasoning','fluency','reasoning','stretch','reasoning','stretch','reasoning','reasoning','fluency','stretch','reasoning','stretch','reasoning','reasoning','stretch','fluency','reasoning','stretch','reasoning','reasoning'];
 const bank=version>=2?getBank(settings.year,settings.subject,version):null;
 const preferred=bank?available.filter(i=>bank[i].difficulty===pattern[slots.length%20]):available;
 const pool=preferred.length?preferred:available;
 const recentTopics=new Set(bank?slots.slice(-4).map(a=>bank[a.index].topic):[]);
 const diverse=bank?pool.filter(i=>!recentTopics.has(bank[i].topic)):pool;
 const candidates=diverse.length?diverse:pool;
 const index=candidates[crypto.getRandomValues(new Uint32Array(1))[0]%candidates.length];
 markSeen(state,settings,version,index);
 return {index,choice:null,remainingMs:seconds(settings,version)*1000};
}
// Existing D1 records are upgraded in place on the next mutation. Previously
// marked questions (whose solutions were already shown) retain their answers
// and are locked; the current unseen/unfinished question retains its deadline.
function current(state:Learner):Active|null{
 const old=state.active;
 if(!old||'slots' in old)return old;
 const version=old.bankVersion??1;
 const slots:Slot[]=old.answers.map(a=>({index:a.index,choice:a.choice,remainingMs:0}));
 if(!old.waiting)slots.push({index:old.current,choice:null,remainingMs:seconds(old.settings,version)*1000});
 if(!slots.length)slots.push({index:old.current,choice:null,remainingMs:seconds(old.settings,version)*1000});
 markSeen(state,old.settings,version,old.current);
 const upgraded:Active={id:old.id,settings:old.settings,slots,cursor:slots.length-1,deadline:old.waiting?0:old.deadline,started:old.started,bankVersion:version};
 state.active=upgraded;return upgraded;
}
function remaining(a:Active,now:number){
 const slot=a.slots[a.cursor];
 return a.deadline?Math.max(0,Math.min(slot.remainingMs,a.deadline-now)):slot.remainingMs;
}
function freeze(a:Active,now:number){
 a.slots[a.cursor].remainingMs=remaining(a,now);a.deadline=0;
}
export function start(state:Learner,settings:Settings,now=Date.now(),replaceId?:string){
 const existing=current(state);
 if(existing&&existing.id!==replaceId)return;
 if(replaceId&&!existing)return; // stale replacement request must not restart another quiz
 const slot=allocate(state,settings,[]);
 state.preferences={...settings};
 state.active={id:crypto.randomUUID(),settings,slots:[slot],cursor:0,deadline:now+slot.remainingMs,started:now,bankVersion:BANK_VERSION};
}
function completedSet(state:Learner):CompletedSet|null{
 const last=state.lastQuiz,result=state.latest;
 if(!last||!result||last.id!==result.id||!Number.isInteger(last.bankVersion)||last.bankVersion<1||last.bankVersion>BANK_VERSION||!Array.isArray(last.indices)||last.indices.length!==result.amount||new Set(last.indices).size!==last.indices.length||last.indices.some(i=>!Number.isInteger(i)||i<0||i>=BANK_SIZE))return null;
 return last;
}
function replaySlot(state:Learner,settings:Settings,version:number,index:number):Slot{
 markSeen(state,settings,version,index);
 return {index,choice:null,remainingMs:seconds(settings,version)*1000};
}
// Derive the settings and question indices only from the saved result.
export function repeatQuiz(state:Learner,id:string,mode:'same'|'new',now=Date.now()):boolean{
 const result=state.latest;
 if(state.active||!result||result.id!==id)return false;
 const saved=completedSet(state);
 if(mode==='same'&&!saved)return false;
 const settings:Settings={year:result.year,subject:result.subject,amount:result.amount,relaxed:result.relaxed};
 const version=mode==='same'?saved!.bankVersion:BANK_VERSION;
 const replay=mode==='same'?[...saved!.indices]:undefined;
 const avoid=mode==='new'&&saved?.bankVersion===version?[...saved.indices]:undefined;
 const slot=replay?replaySlot(state,settings,version,replay[0]):allocate(state,settings,[],version,avoid);
 state.preferences={...settings};
 state.active={id:crypto.randomUUID(),settings,slots:[slot],cursor:0,deadline:now+slot.remainingMs,started:now,bankVersion:version,replay,avoid};
 return true;
}
export function cancel(state:Learner,id:string){
 const a=current(state);if(a?.id===id)state.active=null;
}
export function answer(state:Learner,id:string,index:number,choice:number|null,now=Date.now()){
 const a=current(state);
 if(!a||a.id!==id||a.slots[a.cursor].index!==index||!a.deadline)return;
 if(remaining(a,now)<=0){freeze(a,now);return;}
 // Save the choice without marking it; view() supplies only a concept hint.
 a.slots[a.cursor].choice=choice;
}
export function navigate(state:Learner,id:string,position:number,now=Date.now(),expectedIndex?:number){
 const a=current(state);
 if(!a||a.id!==id||(expectedIndex!==undefined&&a.slots[a.cursor].index!==expectedIndex)||!Number.isInteger(position)||position<1||position>a.settings.amount||position>a.slots.length+1)return;
 const cursor=position-1;
 if(cursor===a.cursor&&a.deadline)return;
 freeze(a,now);
 if(cursor===a.slots.length)a.slots.push(a.replay?replaySlot(state,a.settings,a.bankVersion,a.replay[cursor]):allocate(state,a.settings,a.slots,a.bankVersion,a.avoid));
 a.cursor=cursor;
 const budget=a.slots[cursor].remainingMs;
 a.deadline=budget>0?now+budget:0;
}
export function pause(state:Learner,id:string,now=Date.now(),expectedIndex?:number){
 const a=current(state);if(a?.id===id&&(expectedIndex===undefined||a.slots[a.cursor].index===expectedIndex))freeze(a,now);
}
export function submitQuiz(state:Learner,id:string,now=Date.now()){
 const a=current(state);if(!a||a.id!==id||a.slots.length!==a.settings.amount)return;
 freeze(a,now);
 const bank=getBank(a.settings.year,a.settings.subject,a.bankVersion);
 const correct=a.slots.filter(x=>x.choice===bank[x.index].answer).length,score=Math.round(correct/a.settings.amount*100);
 const summary:Summary={id:a.id,year:a.settings.year,subject:a.settings.subject,amount:a.settings.amount,correct,score,date:now,relaxed:a.settings.relaxed};
 state.total++;state.correctTotal+=correct;
 const badges=new Set(state.badges);
 badges.add('first');if(score>=70)badges.add('star');if(score>=90)badges.add('champion');if(score===100)badges.add('perfect');if(state.total>=5)badges.add('explorer');if(state.total>=10)badges.add('persistent');if(state.correctTotal>=100)badges.add('hundred');if(state.recent.some(x=>x.subject!==summary.subject))badges.add('allrounder');
 const outcomes:Record<string,TopicStat>={};
 for(const slot of a.slots){const q=bank[slot.index],key=summary.year+':'+summary.subject+':'+q.topic;const stat=outcomes[key]??(outcomes[key]={attempted:0,correct:0});stat.attempted++;if(slot.choice===q.answer)stat.correct++;}
 state.achievements=awardAchievements(state.achievements,state.recent,summary,outcomes,badges);
 state.badges=[...badges];
 state.latest={...summary,review:a.slots.filter(x=>x.choice!==bank[x.index].answer).map(x=>{const q=bank[x.index];return {prompt:q.prompt,correct:q.options[q.answer],selected:x.choice===null?null:q.options[x.choice],explanation:q.explanation,topic:q.topic}})};
 state.lastQuiz={id:a.id,bankVersion:a.bankVersion,indices:a.slots.map(slot=>slot.index)};
 state.recent=[summary,...state.recent].slice(0,20);state.active=null;
}
export function sanitiseQuestion(q:Question){return {id:q.id,prompt:q.prompt,options:q.options}}
export function view(state:Learner,username:string,now=Date.now()){
 const a=current(state);
 let quiz=null;
 if(a){
  const slot=a.slots[a.cursor],q=getBank(a.settings.year,a.settings.subject,a.bankVersion)[slot.index];
  const budget=remaining(a,now);
  quiz={id:a.id,settings:a.settings,index:slot.index,position:a.cursor+1,answered:a.slots.filter(x=>x.choice!==null).length,visited:a.slots.length,deadline:a.deadline,remainingMs:budget,seconds:seconds(a.settings,a.bankVersion),question:sanitiseQuestion(q),selected:slot.choice,hint:slot.choice===null?null:quickHint(q.topic,a.settings.subject),expired:budget<=0,paused:a.deadline===0&&budget>0,questions:a.slots.map((x,i)=>({position:i+1,status:x.choice!==null?'answered':(i===a.cursor?budget:x.remainingMs)<=0?'expired':'skipped'}))};
 }
 return {username,quiz,canRetry:completedSet(state)!==null,preferences:state.preferences??a?.settings??(state.recent[0]?{year:state.recent[0].year,subject:state.recent[0].subject,amount:state.recent[0].amount,relaxed:state.recent[0].relaxed}:null),recent:state.recent,latest:state.latest,total:state.total,correctTotal:state.correctTotal,badges:state.badges,seen:Object.fromEntries(Object.entries(state.seen).filter(([k])=>k.startsWith("v"+BANK_VERSION+":")).map(([k,v])=>[k.slice(3),v.length]))};
}
export type View=ReturnType<typeof view>;
