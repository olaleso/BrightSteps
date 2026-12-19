export type Subject='maths'|'english';
export type Difficulty='fluency'|'reasoning'|'stretch';
export type Question={id:string;topic:string;prompt:string;options:string[];answer:number;explanation:string;difficulty?:Difficulty};
export type Raw={topic:string;prompt:string;correct:string;wrong:string[];explanation:string};
export type RNG={ n:(a:number,b:number)=>number;pick:<T>(a:readonly T[])=>T;shuffle:<T>(a:readonly T[])=>T[] };
export type Recipe=(r:RNG)=>Raw;
export type Recipes=Record<Difficulty,Recipe[]>;
export const rng=(seed:number):RNG=>{
 let s=seed>>>0||12345;
 const n=(a:number,b:number)=>{if(b<a)throw Error('RNG bounds');s^=s<<13;s^=s>>>17;s^=s<<5;return a+(s>>>0)%(b-a+1)};
 const shuffle=<T>(arr:readonly T[])=>{const b=[...arr];for(let i=b.length-1;i>0;i--){const j=n(0,i);[b[i],b[j]]=[b[j],b[i]];}return b};
 return {n,pick:<T>(a:readonly T[])=>a[n(0,a.length-1)],shuffle};
};
export const raw=(topic:string,prompt:string,correct:string|number,wrong:(string|number)[],explanation:string):Raw=>({topic,prompt,correct:String(correct),wrong:wrong.map(String),explanation});
export const num=(v:number)=>String(Number(v.toFixed(6)));
export const gcd=(a:number,b:number):number=>b?gcd(b,a%b):Math.abs(a);
export const frac=(a:number,b:number)=>{const g=gcd(a,b);if(b<0){a=-a;b=-b}return b/g===1?String(a/g):a/g+'/'+b/g};
export function numeric(topic:string,prompt:string,answer:number,wrong:number[],explanation:string,r:RNG,nonnegative=false):Raw{
 if(!Number.isFinite(answer))throw Error('Nonfinite answer');
 const delta=Math.max(1,Math.floor(Math.abs(answer)/10));
 const vs=[...wrong,answer+delta,answer-delta,answer+1,answer-1,answer+2,answer+3,answer+4].filter(v=>Number.isFinite(v)&&(!nonnegative||v>=0));
 return raw(topic,prompt,num(answer),[...new Set(vs.map(num))].filter(v=>v!==num(answer)).slice(0,3),explanation);
}
export const names=['Maya','Amir','Ella','Leo','Zara','Oliver','Sofia','Noah','Aisha','Ivy','Hugo','Isla','Yusuf','Lily','Omar','Grace','Ruby','Theo','Mila','Finn','Nina','Arun','Sam','Alex','Evie','Ben','Poppy','Adam','Hana','Joseph','Alfie','Priya','Freya','Max','Sana','Joel','Ava','Oscar','Esme','Kai'];
export const objects=['stickers','shells','marbles','cards','pencils','books','beads','stars','counters','buttons','pebbles','crayons','coins','blocks','apples','flowers','toy cars','seeds','conkers','balloons'];
export const difficultyPlan={fluency:450,reasoning:1650,stretch:900} as const;
