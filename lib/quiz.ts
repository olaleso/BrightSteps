import { BANK_SIZE,getBank,questionSeconds,type Subject,type Question } from './bank';
export type Settings={year:number;subject:Subject;amount:number;relaxed:boolean};
type Answer={index:number;choice:number|null;correct:boolean;timeout:boolean};
type Active={id:string;settings:Settings;answers:Answer[];current:number;deadline:number;waiting:boolean;started:number;bankVersion?:number};
type Summary={id:string;year:number;subject:Subject;amount:number;correct:number;score:number;date:number;relaxed:boolean};
type Result=Summary&{review:{prompt:string;correct:string;selected:string|null;explanation:string;topic:string}[]};
export type Learner={seen:Record<string,number[]>;active:Active|null;recent:Summary[];latest:Result|null;total:number;correctTotal:number;badges:string[]};
export const empty=():Learner=>({seen:{},active:null,recent:[],latest:null,total:0,correctTotal:0,badges:[]});
const key=(s:Settings,version=2)=>(version===1?'':'v2:')+s.year+'-'+s.subject;
const seconds=(s:Settings,version=2)=>questionSeconds(s.year,s.subject,version)*(s.relaxed?2:1);
function choose(state:Learner,settings:Settings,answers:Answer[],version=2){
 const k=key(settings,version),seen=state.seen[k]||[];
 if(seen.length>=BANK_SIZE)state.seen[k]=[];
 const excluded=new Set([...(state.seen[k]||[]),...answers.map(a=>a.index)]);
 const available=Array.from({length:BANK_SIZE},(_,i)=>i).filter(i=>!excluded.has(i));
 if(!available.length)throw Error('No question available');
 const pattern=['reasoning','fluency','reasoning','stretch','reasoning','stretch','reasoning','reasoning','fluency','stretch','reasoning','stretch','reasoning','reasoning','stretch','fluency','reasoning','stretch','reasoning','reasoning'];
 const bank=version===2?getBank(settings.year,settings.subject,version):null;
 const preferred=bank?available.filter(i=>bank[i].difficulty===pattern[answers.length%20]):available;
 const pool=preferred.length?preferred:available;
 const recentTopics=new Set(bank?answers.slice(-4).map(a=>bank[a.index].topic):[]);
 const diverse=bank?pool.filter(i=>!recentTopics.has(bank[i].topic)):pool;
 const candidates=diverse.length?diverse:pool;
 return candidates[crypto.getRandomValues(new Uint32Array(1))[0]%candidates.length];
}
export function start(state:Learner,settings:Settings,now=Date.now()){
 if(state.active)return;
 const current=choose(state,settings,[]);
 state.active={id:crypto.randomUUID(),settings,answers:[],current,deadline:now+seconds(settings)*1000,waiting:false,started:now,bankVersion:2};
}
export function answer(state:Learner,id:string,index:number,choice:number|null,now=Date.now()){
 const a=state.active;
 if(!a||a.id!==id||a.current!==index||a.waiting)return;
 const bank=getBank(a.settings.year,a.settings.subject,a.bankVersion??1);
 const question=bank[a.current];
 const timeout=now>a.deadline+1500||choice===null;
 const selected=timeout?null:choice;
 a.answers.push({index:a.current,choice:selected,correct:selected===question.answer,timeout});
 const k=key(a.settings,a.bankVersion??1);state.seen[k]=[...new Set([...(state.seen[k]||[]),a.current])];
 if(a.answers.length===a.settings.amount){
   const correct=a.answers.filter(x=>x.correct).length,score=Math.round(correct/a.settings.amount*100);
   const summary:Summary={id:a.id,year:a.settings.year,subject:a.settings.subject,amount:a.settings.amount,correct,score,date:now,relaxed:a.settings.relaxed};
   state.total++;state.correctTotal+=correct;
   const badges=new Set(state.badges);
   badges.add('first');if(score>=70)badges.add('star');if(score>=90)badges.add('champion');if(score===100)badges.add('perfect');if(state.total>=5)badges.add('explorer');if(state.total>=10)badges.add('persistent');if(state.correctTotal>=100)badges.add('hundred');if(state.recent.some(x=>x.subject!==summary.subject))badges.add('allrounder');state.badges=[...badges];
   state.latest={...summary,review:a.answers.filter(x=>!x.correct).map(x=>{const q=bank[x.index];return {prompt:q.prompt,correct:q.options[q.answer],selected:x.choice===null?null:q.options[x.choice],explanation:q.explanation,topic:q.topic}})};
   state.recent=[summary,...state.recent].slice(0,20);state.active=null;
 }else a.waiting=true;
}
export function next(state:Learner,id:string,now=Date.now()){
 const a=state.active;if(!a||a.id!==id||!a.waiting)return;
 a.current=choose(state,a.settings,a.answers,a.bankVersion??1);a.waiting=false;a.deadline=now+seconds(a.settings,a.bankVersion??1)*1000;
}
export function sanitiseQuestion(q:Question){return {id:q.id,topic:q.topic,prompt:q.prompt,options:q.options}}
export function view(state:Learner,username:string){
 const active=state.active;
 let quiz=null;
 if(active){
  const q=getBank(active.settings.year,active.settings.subject,active.bankVersion??1)[active.current];
  const last=active.waiting?active.answers.at(-1):null;
  quiz={id:active.id,settings:active.settings,index:active.current,position:active.waiting?active.answers.length:active.answers.length+1,answered:active.answers.length,deadline:active.deadline,seconds:seconds(active.settings,active.bankVersion??1),question:sanitiseQuestion(q),feedback:last?{correct:last.correct,selected:last.choice,correctIndex:q.answer,explanation:q.explanation,timeout:last.timeout}:null};
 }
 return {username,quiz,recent:state.recent,latest:state.latest,total:state.total,correctTotal:state.correctTotal,badges:state.badges,seen:Object.fromEntries(Object.entries(state.seen).filter(([k])=>k.startsWith("v2:")).map(([k,v])=>[k.slice(3),v.length]))};
}
export type View=ReturnType<typeof view>;
