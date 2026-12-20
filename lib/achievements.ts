export type TopicStat={attempted:number;correct:number};
export type AchievementState={
 topics:Record<string,TopicStat>;
 best:Record<string,number>;
 days:number[];
};
type QuizSummary={year:number;subject:string;amount:number;score:number;date:number;relaxed:boolean};
const day=(date:number)=>Math.floor(date/86400000);
const bestKey=(q:QuizSummary)=>[q.year,q.subject,q.amount,q.relaxed?'extra':'standard'].join(':');
export function awardAchievements(previous:AchievementState|undefined, history:QuizSummary[], summary:QuizSummary, outcomes:Record<string,TopicStat>, badges:Set<string>):AchievementState{
 // Older learners have no topic-level history; begin tracking it from this release.
 const progress=previous??{topics:{},best:{},days:[]};
 const best={...progress.best};
 for(const q of history){const key=bestKey(q);best[key]=Math.max(best[key]??0,q.score)}
 const key=bestKey(summary),prior=best[key];
 if(prior!==undefined&&summary.score>prior)badges.add('personal-best');
 best[key]=Math.max(prior??0,summary.score);
 const today=day(summary.date);
 const days=[...new Set([...progress.days,...history.map(q=>day(q.date)),today])].filter(d=>d>=today-6&&d<=today).sort((a,b)=>a-b);
 if(days.length>=3)badges.add('weekly-champion');
 if(days.includes(today-1)&&days.includes(today-2))badges.add('learning-streak');
 const topics={...progress.topics};
 for(const [topic,session] of Object.entries(outcomes)){
  const old=topics[topic]??{attempted:0,correct:0};
  if(old.attempted>=3&&old.correct/old.attempted<0.6&&session.attempted>=3&&session.correct/session.attempted>=0.8)badges.add('comeback');
  const next={attempted:old.attempted+session.attempted,correct:old.correct+session.correct};
  if(next.attempted>=10&&next.correct/next.attempted>=0.9)badges.add('topic-master');
  topics[topic]=next;
 }
 return {topics,best,days};
}
