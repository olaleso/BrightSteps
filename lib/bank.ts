import {getBank as legacyBank} from './bank-v1';
import {rng,difficultyPlan,type Question,type Subject,type Difficulty} from './bank-types';
import {mathsRecipes} from './maths-v2';
import {englishRecipes} from './english-v2';
export type {Subject,Question,Difficulty} from './bank-types';
export {questionSeconds} from './timing';
export const BANK_SIZE=3000;
export const BANK_VERSION=2;
const cache=new Map<string,Question[]>();
export function getBank(year:number,subject:Subject,version=2):Question[]{
 if(version===1)return legacyBank(year,subject);
 const key=year+'-'+subject;
 if(cache.has(key))return cache.get(key)!;
 const r=rng(year*274763+(subject==='maths'?81791:202763)),bank:Question[]=[];
 const prompts=new Set(legacyBank(year,subject).map(q=>q.prompt));
 const recipes=subject==='maths'?mathsRecipes(year):englishRecipes(year);
 for(const difficulty of Object.keys(difficultyPlan) as Difficulty[]){
  let count=0;
  const rs=recipes[difficulty];
  for(let it=0;count<difficultyPlan[difficulty]&&it<100000;it++){
   const x=rs[it%rs.length](r);
   const wrong=[...new Set(x.wrong)].filter(a=>a!==x.correct&&a.trim());
   if(wrong.length<3||!x.correct.trim()||prompts.has(x.prompt))continue;
   prompts.add(x.prompt);
   const options=r.shuffle([x.correct,...wrong.slice(0,3)]);
   bank.push({id:'v2-'+key+'-'+(bank.length+1),topic:x.topic,prompt:x.prompt,options,answer:options.indexOf(x.correct),explanation:x.explanation,difficulty});
   count++;
  }
  if(count!==difficultyPlan[difficulty])throw Error('Question bank incomplete: '+key+' '+difficulty+' '+count+'/'+difficultyPlan[difficulty]);
 }
 if(cache.size>=4)cache.delete(cache.keys().next().value!);
 cache.set(key,bank);return bank;
}
