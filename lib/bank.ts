import {getBank as legacyBank} from './bank-v1';
import {rng,difficultyPlan,type Question,type Subject,type Difficulty} from './bank-types';
import {mathsRecipes} from './maths-v2';
import {englishRecipes} from './english-v2';
import {mathsV3,englishV3,planForYear} from './curriculum-v3';
export type {Subject,Question,Difficulty} from './bank-types';
export {questionSeconds} from './timing';
export const BANK_SIZE=3000;
export const BANK_VERSION=3;
const cache=new Map<string,Question[]>();
export function getBank(year:number,subject:Subject,version=BANK_VERSION):Question[]{
 if(version===1)return legacyBank(year,subject);
 const key=year+'-'+subject;
 const cacheKey=version+':'+key;
 if(cache.has(cacheKey))return cache.get(cacheKey)!;
 const r=rng(year*274763+(subject==='maths'?81791:202763)),bank:Question[]=[];
 const prompts=new Set(year<=10&&version===2?legacyBank(year,subject).map(q=>q.prompt):[]);
 const recipes=version===2?(subject==='maths'?mathsRecipes(year):englishRecipes(year)):(subject==='maths'?mathsV3(year):englishV3(year));
 const plan=version===2?difficultyPlan:planForYear(year);
 for(const difficulty of Object.keys(plan) as Difficulty[]){
  let count=0;
  const rs=recipes[difficulty];
  for(let it=0;count<plan[difficulty]&&it<100000;it++){
   const x=rs[it%rs.length](r);
   const wrong=[...new Set(x.wrong)].filter(a=>a!==x.correct&&a.trim());
   if(wrong.length<3||!x.correct.trim()||prompts.has(x.prompt))continue;
   prompts.add(x.prompt);
   const options=r.shuffle([x.correct,...wrong.slice(0,3)]);
   bank.push({id:'v'+version+'-'+key+'-'+(bank.length+1),topic:x.topic,prompt:x.prompt,options,answer:options.indexOf(x.correct),explanation:x.explanation,difficulty});
   count++;
  }
  if(count!==plan[difficulty])throw Error('Question bank incomplete: '+key+' '+difficulty+' '+count+'/'+plan[difficulty]);
 }
 if(cache.size>=4)cache.delete(cache.keys().next().value!);
 cache.set(cacheKey,bank);return bank;
}
