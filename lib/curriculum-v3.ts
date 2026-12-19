import { raw, numeric, frac, names, objects, type Recipe, type Recipes, type RNG } from './bank-types';
import { mathsRecipes } from './maths-v2';
import { englishRecipes } from './english-v2';
import { criticalReading } from './critical-reading';

export const planForYear=(y:number)=>y<=2?{fluency:1800,reasoning:900,stretch:300}:y<=4?{fluency:1350,reasoning:1200,stretch:450}:y<=6?{fluency:1050,reasoning:1350,stretch:600}:y<=9?{fluency:900,reasoning:1350,stretch:750}:{fluency:750,reasoning:1350,stretch:900};
// Interleave tiers, so even short sessions start accessibly and build confidence.
export function tierPattern(y:number){
 const p=planForYear(y),out:(keyof typeof p)[]=[];
 const counts={fluency:0,reasoning:0,stretch:0};
 for(let i=0;i<20;i++){
  const tiers=Object.keys(p) as (keyof typeof p)[];
  const t=i===0?'fluency':tiers.sort((a,b)=>(p[b]*(i+1)/3000-counts[b])-(p[a]*(i+1)/3000-counts[a]))[0];
  counts[t]++;out.push(t);
 }
 return out;
}
const q=(r:RNG,t:string,p:string,a:number,w:number[],e:string)=>numeric(t,p,a,w,e,r,true);
const item=(r:RNG)=>r.pick(objects);
const who=(r:RNG)=>r.pick(names);
const shapes=[['triangle',3],['square',4],['rectangle',4],['pentagon',5],['hexagon',6]] as const;
const add=(max:number):Recipe=>r=>{const a=r.n(1,max-1),b=r.n(1,max-a),n=who(r),o=item(r);return q(r,'Addition',`${n} has ${a} ${o}. They get ${b} more. How many now?`,a+b,[a,b,a+b+1],`Count on ${b} from ${a}. ${a}+ ${b} = ${a+b}.`)};
const sub=(max:number):Recipe=>r=>{const a=r.n(2,max),b=r.n(1,a),n=who(r),o=item(r);return q(r,'Subtraction',`${n} has ${a} ${o}. They give away ${b}. How many are left?`,a-b,[a+b,a-b+1,b],`Take away ${b} from ${a}. ${a-b} remain.`)};
const compare:Recipe=r=>{const a=r.n(1,99),b=r.pick(Array.from({length:99},(_,i)=>i+1).filter(x=>x!==a)),n=who(r);const c=Math.max(a,b),d=Math.min(a,b);return q(r,'Comparing numbers',`${n} sees numbers ${a} and ${b}. Which is bigger?`,c,[d,c+1,c+2],`${c} is the greater number.`)};
const count:Recipe=r=>{const a=r.n(1,15),n=who(r),symbol=r.pick(['●','★','■','▲','♥']);return q(r,'Counting',`${n} counts these shapes. How many are there?\n${Array(a).fill(symbol).join(' ')}`,a,[a+1,a-1,a+2],`Count each shape once. There are ${a}.`)};
const sequence:Recipe=r=>{const d=r.pick([1,2,5,10]),a=r.n(0,Math.floor(100/d)-4)*d;return q(r,'Counting patterns',`${who(r)} counts: ${a}, ${a+d}, □, ${a+3*d}. What comes next in the box?`,a+2*d,[a+d,a+3*d,a+2*d+1],`Count on in steps of ${d}.`)};
const place:Recipe=r=>{const a=r.n(1,99),d=r.pick([-1,1]);return q(r,'Counting to 100',`What number is one ${d===1?'more':'less'} than ${a}?`,a+d,[a,a-d,a+d+2],`Count ${d===1?'forward':'back'} one.`)};
const sides:Recipe=r=>{const [shape,a]=r.pick(shapes.slice(0,3));return q(r,'Shapes',`${who(r)} draws a ${shape}. How many straight sides does it have?`,a,[a-1,a+1,a+2],`A ${shape} has ${a} sides.`)};
const sharing:Recipe=r=>{const b=r.n(1,10),o=item(r);return q(r,'Halves and sharing',`${who(r)} shares ${2*b} ${o} equally between 2 children. How many each?`,b,[2*b,b+1,b-1],`Half of ${2*b} is ${b}.`)};
const coin:Recipe=r=>{const a=r.pick([1,2,5,10,20,50]),b=r.pick([1,2,5,10,20,50].filter(x=>x!==a));return q(r,'Money',`${who(r)} has a ${a}p coin and a ${b}p coin. Which coin is worth more?`,Math.max(a,b),[Math.min(a,b),a+b,100],`The ${Math.max(a,b)}p coin has the greater value.`)};
const time:Recipe=r=>{const h=r.n(1,12),n=who(r),half=r.n(0,1)===1;return raw('Time',`${n} sees a clock with the minute hand on ${half?6:12} and the hour hand ${half?'halfway between':'on'} ${h}${half?' and '+(h%12+1):''}. What time is it?`,half?`Half past ${h}`:`${h} o’clock`,[half?`${h} o’clock`:`Half past ${h}`,`${h%12+1} o’clock`,`Half past ${h%12+1}`],'The minute hand on 12 means o’clock; on 6 it means half past.')};
const measure:Recipe=r=>{const a=r.n(1,20),b=r.pick(Array.from({length:20},(_,i)=>i+1).filter(x=>x!==a)),n=who(r);return q(r,'Length',`${n} has ribbons ${a} cm and ${b} cm long. How long is the longer ribbon?`,Math.max(a,b),[Math.min(a,b),a+b,Math.max(a,b)+1],`Compare the two lengths.`)};
const quarter:Recipe=r=>{const b=r.n(1,5),o=item(r);return q(r,'Quarters',`${who(r)} puts ${4*b} ${o} into 4 equal groups. How many in one group?`,b,[4*b,b+1,b-1],`One quarter is one of four equal groups. Each group has ${b}.`)};
const bonds:Recipe=r=>{const t=r.n(5,20),a=r.n(1,t-1),n=who(r);return q(r,'Number bonds',`${n} needs ${t} ${item(r)}. They have ${a}. How many more do they need?`,t-a,[t,a,t-a+1],`Count up from ${a} to ${t}: ${t-a} more.`)};
const pair:Recipe=r=>{const a=r.n(2,10);return q(r,'Equal groups',`${who(r)} has ${a} pairs of socks. How many socks is that?`,a*2,[a,a+1,2*a+1],`There are 2 socks in a pair. Count in twos.`)};
const twoStep:Recipe=r=>{const a=r.n(3,12),b=r.n(1,20-a),c=r.n(1,a+b),n=who(r),o=item(r);return q(r,'Two-step reasoning',`${n} has ${a} ${o}, gets ${b} more, then gives away ${c}. How many are left?`,a+b-c,[a+b,a+c,b],`First add ${a}+ ${b}, then take away ${c}.`)};
const sum:Recipe=r=>{const a=r.n(1,19),b=r.n(1,20-a),minus=r.n(0,1)===1;const x=minus?a+b:a,y=minus?b:b,ans=minus?a:a+b;return q(r,minus?'Subtraction':'Addition',`Work out ${x} ${minus?'−':'+'} ${y}.`,ans,[ans+1,ans-1,x+y],`${x} ${minus?'−':'+'} ${y} = ${ans}.`)};
const shape3d:Recipe=r=>{const n=who(r),examples=[['football','sphere'],['die','cube'],['tin can','cylinder'],['party hat','cone'],['shoebox','cuboid'],['marble','sphere'],['building block with equal square faces','cube'],['drinks can','cylinder']] as const;const [thing,shape]=r.pick(examples);return raw('3D shapes',`${n} sees a ${thing}. What shape is it most like?`,shape,['sphere','cube','cylinder','cone','cuboid'].filter(x=>x!==shape).slice(0,3),`A ${thing} is most like a ${shape}.`)};
const week:Recipe=r=>{const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],i=r.n(0,6),next=r.n(0,1)===1;const a=days[(i+(next?1:6))%7];return raw('Days of the week',`${who(r)} says today is ${days[i]}. What day was ${next?'tomorrow':'yesterday'}?`.replace('was tomorrow','is tomorrow'),a,r.shuffle(days.filter(x=>x!==a)).slice(0,3),`The days go in order: ${days.join(', ')}.`)};
const lengthWord:Recipe=r=>{const n=who(r),o=r.pick(['ribbons','pencils','sticks','strings']),a=r.n(2,15),b=r.n(1,a-1);return q(r,'Measurement',`${n} has two ${o}: ${a} cm and ${b} cm. How much longer is the first?`,a-b,[a+b,a,b],`Compare lengths by subtracting ${b} from ${a}.`)};
const y1:Recipes={fluency:[add(10),sub(10),sum,count,place,compare,sides,shape3d,coin,measure,week],reasoning:[add(20),sub(20),sequence,sharing,lengthWord,time,bonds],stretch:[quarter,pair,bonds,twoStep]};
const y2:Recipes={fluency:[add(20),sub(20),add(100),sub(100),place,compare,sequence,coin,measure,time],reasoning:[sharing,quarter,pair,bonds,add(100),sub(100),r=>{const n=r.n(2,10),d=r.pick([2,5,10]),o=item(r);return q(r,'Multiplication',`${who(r)} puts ${d} ${o} in each of ${n} bags. How many altogether?`,d*n,[d+n,n,d*n+1],`${n} groups of ${d} make ${n*d}.`)}],stretch:[twoStep,...mathsRecipes(2).reasoning.slice(0,2)]};
const mental=(y:number):Recipe=>r=>{const m=y<=4?1000:y<=6?10000:100000,a=r.n(10,m),b=r.n(2,Math.min(a,999)),n=who(r);return q(r,'Arithmetic',`${n} calculates ${a} − ${b}. What is the answer?`,a-b,[a+b,a-b+10,a-b-1],`Subtract ${b} from ${a}.`)};
const measureUpper=(y:number):Recipe=>r=>{const a=r.n(2,100),b=r.n(1,99),n=who(r);return q(r,'Measurement',`${n} has ${a} whole metres of ribbon and ${b} cm more. How many centimetres altogether?`,100*a+b,[a+b,10*a+b,100*a-b],`1 metre is 100 centimetres. ${a} × 100 + ${b} = ${100*a+b}.`)};
const gcse11:Recipes={
 fluency:[
 r=>{const a=r.n(2,99),c=r.n(1,9);return q(r,'Standard form',`Write ${a*10**c} in standard form. What is the exponent of 10?`,Math.floor(Math.log10(a*10**c)),[c,c+2,c-1],'The coefficient must be between 1 and 10.')},
 r=>{const a=r.n(2,30),b=r.n(2,35),c=r.n(1,10);return raw('Quadratic factorisation',`Factorise x² + ${a+b}x + ${a*b}.`,`(x + ${a})(x + ${b})`,[`(x − ${a})(x − ${b})`,`(x + ${a})(x − ${b})`,`(x + ${a+b})(x + ${c})`],'Find two numbers that multiply to the constant and add to the coefficient of x.')},
 ...mathsRecipes(10).fluency
 ],
 reasoning:[
 r=>{const a=r.n(2,20),d=r.n(2,15),n=r.n(5,30);return q(r,'Sequences',`A sequence starts ${a}, ${a+d}, ${a+2*d}. Find term ${n}.`,a+(n-1)*d,[a+n*d,n*d,a+(n-2)*d],'Add the common difference n−1 times.')},
 r=>{const a=r.n(10,150),b=r.n(5,40),c=r.n(2,12);return q(r,'Reverse percentages',`After a ${b}% discount a coat costs £${(a*(100-b)).toFixed(2)}. Find its original price in pounds.`,a*100,[a*(100-b),a*100+c,a*(100+b)],'Divide the sale price by the decimal multiplier (100−discount)/100.')},
 r=>{const a=r.n(2,28),b=r.n(2,28),c=r.n(2,28),d=r.n(2,28);return raw('Probability tree',`A bag contains ${a} red and ${b} blue balls. Two are drawn without replacement. Find P(red then blue).`,frac(a*b,(a+b)*(a+b-1)),[frac(a*b,(a+b)**2),frac(a,a+b),frac((a-1)*b,(a+b)*(a+b-1))],'Multiply P(red first) by P(blue second given a red was removed).')},
 ...mathsRecipes(10).reasoning
 ],
 stretch:[
 r=>{const a=r.n(2,25),b=r.n(2,25),c=r.n(2,15);return raw('Completing the square',`Write x² + ${2*a}x + ${a*a+b} as (x + p)² + q. Find p and q.`,`p = ${a}, q = ${b}`,[`p = ${2*a}, q = ${b}`,`p = ${a}, q = ${a*a+b}`,`p = ${a}, q = ${b+c}`],'Half the x coefficient to complete the square, then subtract its square from the constant.')},
 r=>{const a=r.n(2,12),b=r.n(2,20),c=r.n(2,15);return q(r,'Direct proportion',`y is directly proportional to x². When x = ${a}, y = ${b*a*a}. Find y when x = ${c}.`,b*c*c,[b*c,b*a*c,b+c*c],'Find k in y=kx², then substitute the new x.')},
 r=>{const a=r.n(2,14),b=r.n(2,20),c=r.n(2,15);return raw('Surds',`Simplify √${a*a*b} in the form k√${b}. What is k?`,a,[a*a,b,a+c],'Take the square factor out of the square root.')},
 r=>{const a=r.n(2,20),b=r.n(2,20),c=r.n(2,20);return q(r,'Volume and similarity',`Two similar solids have lengths in ratio 1:${c}. The smaller volume is ${a*b} cm³. Find the larger volume.`,a*b*c**3,[a*b*c,a*b*c*c,a*b+c],'Volume scales by the cube of the length scale factor.')},
 ...mathsRecipes(10).stretch
 ]};
export function mathsV3(year:number):Recipes{
 if(year===1)return y1;if(year===2)return y2;if(year===11)return gcse11;
 const old=mathsRecipes(year);
 return {fluency:[mental(year),...old.fluency],reasoning:[...(year<=6?[measureUpper(year)]:[]),...old.reasoning],stretch:old.stretch};
}
const words=['cat','dog','sun','hat','cup','pen','pig','fish','ship','shop','chair','rain','train','boat','moon','book','tree','feet','sheep','shell','duck','sock','bell','ring','king','wing','park','farm','star','car','coat','goat','light','night','cake','bike','home','time','red','blue','green','pink','black','white','bed','bag','jam','map','tap','hen','fox','box','log','frog','nest','wet','mud','bus','run','jump','sing','milk','sand','hand','pond','wind','hill','ball','wall','play','day'];
const simpleLetters:Recipe=r=>{const w=r.pick(words),n=who(r),p=r.n(0,1);return raw('Letter recognition',`${n} reads “${w}”. Which letter is at the ${p===0?'start':'end'}?`,w[p===0?0:w.length-1],r.shuffle('abcdefghijklmnopqrstuvwxyz'.split('').filter(x=>x!==w[p===0?0:w.length-1])).slice(0,3),'Look at the first or last letter in the word.')};
const graphemes=[['ship','sh'],['shop','sh'],['shell','sh'],['fish','sh'],['chair','ch'],['chip','ch'],['chop','ch'],['much','ch'],['ring','ng'],['sing','ng'],['king','ng'],['wing','ng'],['rain','ai'],['train','ai'],['pain','ai'],['boat','oa'],['coat','oa'],['goat','oa'],['moon','oo'],['book','oo'],['food','oo'],['tree','ee'],['feet','ee'],['sheep','ee']];
const phonics:Recipe=r=>{const [w,g]=r.pick(graphemes),n=who(r);return raw('Phonics and graphemes',`${n} reads “${w}”. Which pair of letters makes one sound in this word?`,g,r.shuffle(['sh','ch','ng','ai','oa','oo','ee'].filter(x=>x!==g)).slice(0,3),`The letters ${g} work together to make one sound in ${w}.`)};
const simpleSpelling:Recipe=r=>{const w=r.pick(words),i=r.n(0,w.length-1),l=w[i],n=who(r);return raw('Spelling',`${n} is spelling “${w}”. Fill the gap: ${w.slice(0,i)}□${w.slice(i+1)}`,l,r.shuffle('abcdefghijklmnopqrstuvwxyz'.split('').filter(x=>x!==l)).slice(0,3),`The missing letter is ${l}.`)};
const subjects=['cat','dog','bird','duck','frog','rabbit','fox','hen','goat','cow','pig','horse','sheep','mouse','fish','bee'];
const actions=['ran','jumped','sat','slept','hid','walked','played','rested','looked','stopped'];
const places=['in the garden','by the gate','near the tree','at the park','by the pond','on the grass','near the door','in the yard'];
const punctuation:Recipe=r=>{const n=who(r),a=r.pick(subjects),v=r.pick(actions),where=r.pick(places),s=`The ${a} ${v} ${where}`;return raw('Capital letters and full stops',`${n} wrote “${s.toLowerCase()}”. Which line is correct?`,s+'.',[s.toLowerCase()+'.',s,s+'?'],'Use a capital letter to start and a full stop to finish a statement.')};
const read:Recipe=r=>{const n=who(r),a=r.pick(subjects),v=r.pick(actions),where=r.pick(places);return raw('Reading',`Read: ${n} saw a ${a}. It ${v} ${where}. What did ${n} see?`,a,r.shuffle(subjects.filter(x=>x!==a)).slice(0,3),`The first sentence tells us it was a ${a}.`)};
const readWhere:Recipe=r=>{const n=who(r),a=r.pick(subjects),v=r.pick(actions),where=r.pick(places);return raw('Reading detail',`${n} saw a ${a}. It ${v} ${where}. Where was the animal?`,where,r.shuffle(places.filter(x=>x!==where)).slice(0,3),`The words “${where}” tell us where.`)};
const ending:Recipe=r=>{const a=r.pick(['play','look','jump','help','walk','talk','paint','wash','climb','cook','open','turn','wait','call','listen','watch']),n=who(r),where=r.pick(['at home','at school','at the park','after lunch','in the garden','yesterday']);return raw('Word endings',`Yesterday ${n} ___ ${where==='yesterday'?'with a friend':where}. Choose the past-tense form of “${a}”.`,a+'ed',[a,a+'s',a+'ing'],'Add -ed to this regular verb to show it happened in the past.')};
const y1e:Recipes={fluency:[simpleLetters,phonics,simpleSpelling,read,punctuation],reasoning:[readWhere,punctuation,...englishRecipes(1).reasoning.filter((_,i)=>i!==2)],stretch:[ending,readWhere,...englishRecipes(1).stretch.slice(0,1)]};
const y2e:Recipes={fluency:[simpleSpelling,punctuation,read,...englishRecipes(2).fluency],reasoning:[readWhere,ending,...englishRecipes(2).reasoning.slice(0,5)],stretch:[...englishRecipes(2).stretch,ending]};
const literary:Recipe=r=>{const n=who(r),where=r.pick(['the station','the street','the garden','the hall','the theatre','the classroom','the library','the harbour']),obj=r.pick(['door','window','gate','curtain','shutter','bridge','path','wall']),a=r.pick(['silent','empty','dark','cold','still','deserted']);return raw('GCSE language and structure',`Read: “The ${obj} at ${where} was ${a}. ${n} took a hesitant step, then another, towards the light.” Which interpretation best links the change in focus to the character’s mood?`,'The contrast between the bleak setting and movement towards light suggests cautious hope.',['The description establishes that the setting is full of crowds.','The movement proves the character has no doubts.','The final image confirms that nothing changes.'],'The shift from an uneasy setting towards light mirrors the character’s tentative progress.')};
const evaluate:Recipe=r=>{const n=who(r),a=r.n(10,60),b=r.n(1,a-1),ctx=r.pick(['transport','reading','recycling','sports','school meals','library use','public parks']);return raw('GCSE evaluation and viewpoint',`A report on ${ctx} quotes ${n}: “Everyone supports the plan.” The report then says ${b} of ${a} respondents supported it. Which evaluation is best supported?`,'The absolute claim overstates the evidence; the figures show some disagreement.',['The sample proves universal support.','The statistics prove that nobody supports the plan.','The quotation makes the writer’s claim automatically objective.'],'Compare the absolute wording with the actual figures; the claim is not justified by the sample.')};
const punctuationUpper:Recipe=r=>{const n=who(r),o=r.pick(['books','pens','flowers','cards','shells','pencils','coins','letters']),a=r.pick(['red','blue','green','yellow','small','large','new','old']),b=r.pick(['shiny','dull','striped','spotted','bright','dark','pretty','smooth']);return raw('Commas in lists',`Which sentence correctly lists ${a}, ${b} and plain ${o} for ${n}?`,`${n} found ${a} ${o}, ${b} ${o} and plain ${o}.`,[`${n} found, ${a} ${o} ${b} ${o} and plain ${o}.`,`${n} found ${a} ${o} ${b} ${o}, and plain ${o}.`,`${n} found ${a}, ${o} ${b} ${o} and plain ${o}.`],'A comma separates the items in the list.')};
const conjunction:Recipe=r=>{const n=who(r),a=r.pick(['went home','put on a coat','sat down','opened a book','went to the shop','looked for a pencil']),b=r.pick(['it was late','it was raining','they were tired','they wanted to read','they needed something','they were ready']),c=r.pick(['because','when','although'] as const);const prompts={because:'gives a reason',when:'tells us when something happened',although:'shows a contrast'};return raw('Conjunctions',`In ${n}’s writing, which conjunction ${prompts[c]}? Example: “${n} ${a} ___ ${b}.”`,c,['because','when','although','and'].filter(x=>x!==c),'Choose the conjunction that expresses the required relationship.')};
export function englishV3(year:number):Recipes{
 if(year===1)return y1e;if(year===2)return y2e;
 const old=englishRecipes(year===11?10:year);
 if(year===11)return {fluency:[...old.fluency, literary],reasoning:[...old.reasoning,literary,evaluate,r=>criticalReading(r,10)],stretch:[evaluate,literary,...old.stretch]};
 if(year<=4)return {fluency:[punctuationUpper,...old.fluency],reasoning:[conjunction,...old.reasoning],stretch:old.stretch};
 if(year<=6)return {fluency:[punctuationUpper,...old.fluency],reasoning:[conjunction,...old.reasoning],stretch:old.stretch};
 return {fluency:old.fluency,reasoning:[literary,...old.reasoning],stretch:[evaluate,...old.stretch]};
}
