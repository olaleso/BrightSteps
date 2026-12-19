export type Subject = 'maths'|'english';
export type Question = { id:string; topic:string; prompt:string; options:string[]; answer:number; explanation:string };
type Raw = Omit<Question,'id'|'answer'|'options'> & {correct:string; wrong:string[]};
type RNG = { n:(lo:number,hi:number)=>number; pick:<T>(a:T[])=>T; shuffle:<T>(a:T[])=>T[] };
const rng=(seed:number):RNG=>{
 let s=(seed>>>0)||12345;
 const n=(l:number,h:number)=>{s^=s<<13;s^=s>>>17;s^=s<<5;return l+((s>>>0)%(h-l+1))};
 const shuffle=<T>(a:T[])=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=n(0,i);[b[i],b[j]]=[b[j],b[i]];}return b};
 return {n,pick:<T>(a:T[])=>a[n(0,a.length-1)],shuffle};
};
const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const names=['Maya','Amir','Ella','Leo','Zara','Oliver','Sofia','Noah','Aisha','Ivy','Hugo','Isla','Yusuf','Lily','Omar','Grace','Ruby','Theo','Mila','Finn','Nina','Arun','Sam','Alex','Evie','Ben','Poppy','Adam','Hana','Joseph','Alfie','Priya','Freya','Max','Sana','Joel','Ava','Oscar','Esme','Kai'];
const objects=['stickers','shells','marbles','cards','pencils','books','beads','stars','counters','buttons','pebbles','crayons','coins','blocks','apples','flowers','toy cars','seeds','conkers','balloons'];
const num=(v:number)=>String(Number(v.toFixed(5)));
const gcd=(a:number,b:number):number=>b===0?Math.abs(a):gcd(b,a%b);
const frac=(a:number,b:number)=>{const g=gcd(a,b);return b/g===1?String(a/g):a/g+'/'+b/g};
function raw(topic:string,prompt:string,correct:string|number,wrong:(string|number)[],explanation:string):Raw{
 return {topic,prompt,correct:String(correct),wrong:wrong.map(String),explanation};
}
function numeric(topic:string,prompt:string,v:number,explanation:string,r:RNG,nonnegative=false):Raw{
 let delta=Math.max(1,Math.round(Math.abs(v)*0.1)), wrong=new Set<string>();
 for(const d of [-delta,delta,-1,1,2*delta,-2*delta,3,4,5]){const val=v+d;if(!nonnegative||val>=0)wrong.add(num(val))}
 return raw(topic,prompt,num(v),r.shuffle([...wrong]).slice(0,3),explanation);
}
function maths(y:number,k:number,r:RNG):Raw{
 const n=r.n,p=r.pick;const name=p(names),item=p(objects);
 const lim=[0,20,100,1000,10000,100000,1000000,1000000,1000000,1000000,1000000][y];
 let a=n(1,y===1?19:y===2?90:y<=4?Math.min(lim/10,999):9999),b=n(1,y===1?20-a:y===2?100-a:y<=4?Math.min(lim/10,999):9999);
 const times=y<=2?[2,5,10]:y===3?[2,3,4,5,8,10]:[2,3,4,5,6,7,8,9,10,11,12];
 const t=p(times),m=n(2,y<=2?10:12),den=p(y===1?[2,4]:y<=3?[2,3,4,5,8,10]:[2,3,4,5,6,8,10,12]),q=n(2,y===1?5:25);
 if(k>=10){
  const c=k-10;
  if(y<=2){
   if(c===0){let x=n(1,5),z=n(1,5),step=p([2,5,10]);return numeric('Grouping',`${name} makes ${x} groups of ${step} ${item}. How many ${item} altogether?`,x*step,`Count ${x} groups of ${step}.`,r,true)}
   if(c===1){let x=n(2,20);return numeric('Number bonds',`${name} has ${x-1} ${item}. How many more make ${x}?`,1,`One more makes ${x}.`,r,true)}
   if(c===2){let x=n(1,12);return raw('Time',`At ${x}:00, where is the long minute hand on an analogue clock?`,'12',['3','6','9'],'At an exact hour, the minute hand points to 12.')}
   if(c===3){let sh=p([['triangle',3],['square',4],['rectangle',4],['pentagon',5],['hexagon',6]] as [string,number][]);return numeric('Shapes',`${name} draws a ${sh[0]}. How many straight sides does it have?`,sh[1],`A ${sh[0]} has ${sh[1]} sides.`,r,true)}
   if(c===4){let x=n(1,y===1?9:49),z=n(1,y===1?9:49);return raw('Comparing numbers',`Which number is greater: ${x} or ${z+50}?`,z+50,[x,z+50+1,z+50-1],`${z+50} is greater than ${x}.`)}
   return numeric('Word problems',`${name} had ${a+b} ${item} and gave away ${b}. How many are left?`,a,`Subtract ${b} from ${a+b}.`,r,true);
  }
  if(y<=6){
   if(c===0){let x=n(10,999),z=n(1,9);return numeric('Rounding',`Round ${x*10+z} to the nearest 10.`,Math.round((x*10+z)/10)*10,'Look at the ones digit. Five or more rounds up.',r,true)}
   if(c===1){let x=n(1,12),z=n(1,12);return numeric('Measurement',`${x} m and ${z} cm is how many centimetres?`,100*x+z,'One metre equals 100 centimetres.',r,true)}
   if(c===2){let x=n(1,20),z=n(1,20);return numeric('Money',`${name} has £${x+z}. After spending £${z}, how much is left (£)?`,x,`Subtract ${z} from ${x+z}.`,r,true)}
   if(c===3){let x=n(2,12),z=n(2,20);if(y>=5)return numeric('Decimals',`Calculate ${num(x/10)} × ${z}.`,x*z/10,'Multiply as whole numbers, then divide by ten.',r,true);return numeric('Sequences',`What is the next number: ${z}, ${z+x}, ${z+2*x}, ${z+3*x}?`,z+4*x,`Add ${x} each time.`,r,true)}
   if(c===4){let x=n(1,20),z=n(1,20);if(y>=6)return numeric('Ratio and proportion',`A recipe for ${x} people uses ${x*z} g of oats. How many grams are needed for twice as many people?`,2*x*z,'Double the amount for double the number of people.',r,true);if(y>=4)return numeric('Fractions and decimals',`Write ${x*z}/100 as a decimal.`,x*z/100,'Hundredths are two decimal places.',r,true);return numeric('Number facts',`Find the missing number: ${x+z} − ? = ${x}.`,z,'Subtract the result from the starting number.',r,true)}
   let x=n(1,11),z=n(1,11);if(y>=6)return numeric('Algebra',`Find the missing number: ${x} × (n + 2) = ${x*(z+2)}. What is n?`,z,`Divide by ${x}, then subtract 2.`,r,true);return numeric('Multiplication',`${name} reads ${x} pages a day for ${z} days. How many pages?`,x*z,'Multiply pages by days.',r,true);
  }
  let x=n(2,20),z=n(2,20),w=n(2,12);
  if(c===0){if(y===7)return numeric('Order of operations',`Evaluate ${x} + ${z} × ${w}.`,x+z*w,'Multiply before adding.',r,true);if(y===8)return numeric('Expanding brackets',`Expand ${x}(a + ${z}). What is the constant term?`,x*z,'Multiply each term inside the bracket.',r,true);if(y===9)return numeric('Indices',`Simplify a^${x} × a^${z}. What is the new exponent?`,x+z,'When multiplying powers of the same base, add the exponents.',r,true);return numeric('Quadratics',`The roots of (x − ${x})(x − ${z}) = 0 are ${x} and what other value?`,z,'Each factor equals zero at one root.',r,true)}
  if(c===1){if(y>=9)return numeric('Straight-line graphs',`For y = ${x}x + ${z}, what is y when x = ${w}?`,x*w+z,'Substitute the x-value into the equation.',r,true);return numeric('Decimals',`Calculate ${num(x/10)} + ${num(z/100)}.`,x/10+z/100,'Align decimal place values before adding.',r,true)}
  if(c===2){if(y===10){let t= p([[3,4,5],[5,12,13],[8,15,17]]),f=n(1,20);return raw('Trigonometry',`In a right triangle, the side opposite angle θ is ${t[0]*f} and the hypotenuse is ${t[2]*f}. What is sin θ in simplest form?`,frac(t[0],t[2]),[frac(t[1],t[2]),frac(t[2],t[0]),frac(t[0],t[1])],'Sine = opposite ÷ hypotenuse.')}return numeric('Angles',`Two angles on a straight line are ${x*5}° and x°. Find x.`,180-x*5,'Angles on a straight line sum to 180°.',r,true)}
  if(c===3){return numeric('Area',`Find the area of a triangle with base ${x*2} cm and perpendicular height ${z} cm (cm²).`,x*z,'Area = ½ × base × perpendicular height.',r,true)}
  if(c===4){if(y>=9)return numeric('Standard form',`Write ${x*100000+z*1000} in standard form. What is the exponent of 10?`,Math.floor(Math.log10(x*100000+z*1000)),'The coefficient must be at least 1 and less than 10.',r,true);return numeric('Percentages',`Decrease ${x*100} by ${z}%.`,x*(100-z),'Multiply by (100 − percentage)/100.',r,true)}
  if(y===10)return numeric('Simultaneous equations',`Solve x + y = ${x+z} and x − y = ${x-z}. What is x?`,x,'Add the equations to eliminate y, then divide by 2.',r,true);
  return numeric('Coordinates',`Point A is (${x}, ${z}). Move it ${w} units left. What is the new x-coordinate?`,x-w,'Moving left decreases the x-coordinate.',r);
 }
 if(y<=2){
 switch(k){
 case 0: {let x=n(1,99),d=p([-1,1]);return numeric('Counting',`What number comes just ${d===1?'after':'before'} ${x}?`,x+d,`Count ${d===1?'forwards':'backwards'} by one from ${x}.`,r,true)} // replaced below
 case 1: return numeric('Addition',`What is ${a} + ${b}?`,a+b,`Add ${a} and ${b} to make ${a+b}.`,r,true);
 case 2: {let x=Math.max(a,b),z=Math.min(a,b);return numeric('Subtraction',`What is ${x} − ${z}?`,x-z,`Take ${z} away from ${x}.`,r,true)}
 case 3: return numeric('Word problems',`${name} has ${a} ${item} and gets ${b} more. How many now?`,a+b,`There are ${a} + ${b} = ${a+b} in total.`,r,true);
 case 4: {let step=p([2,5,10]),x=n(2,Math.min(10,100/step-3));return numeric('Number patterns',`What comes next: ${x*step}, ${(x+1)*step}, ${(x+2)*step}, ...?`,(x+3)*step,`Count on in ${step}s.`,r,true)}
 case 5: {let x=n(1,9),z=n(0,9);return numeric('Place value',`What number has ${x} tens and ${z} ones?`,x*10+z,`${x} tens are ${x*10}; add ${z} ones.`,r,true)}
 case 6: {let d=p([2,4]),x=n(1,5);return numeric('Fractions & sharing',`${name} shares ${d*x} ${item} equally between ${d} children. How many does each get?`,x,`Share into ${d} equal groups: ${d*x} ÷ ${d} = ${x}.`,r,true)}
 case 7: {let x=n(1,9),z=n(1,9);return numeric('Money',`${name} has ${x}p and finds ${z}p. How much money now (in pence)?`,x+z,`Add the two amounts: ${x+z}p.`,r,true)}
 case 8: {let x=n(1,15),z=n(1,15);return numeric('Measurement',`A ${p(['ribbon','piece of string','strip of paper'])} is ${x} cm long. Another is ${z} cm long. How long are they together (cm)?`,x+z,`Add ${x} cm and ${z} cm.`,r,true)}
 default:{let x=n(1,12),z=p(['morning','afternoon']);return raw('Time',`It is ${x} o’clock in the ${z}. Which number is the short hand pointing to?`,x,[(x%12)+1,((x+1)%12)+1,((x+5)%12)+1],`The short hand shows the hour: ${x}.`)}
 }
 }
 if(y<=6){
 switch(k){
 case 0:{let x=n(1,lim-1),d=p([10,100,1000].filter(v=>v<=lim/10));return numeric('Place value',`What is ${x.toLocaleString('en-GB')} + ${d}?`,x+d,`Add ${d} to ${x}.`,r,true)}
 case 1: return numeric('Addition and subtraction',`${a} + ${b} = ?`,a+b,`Add the two numbers to get ${a+b}.`,r,true);
 case 2:{let x=Math.max(a,b),z=Math.min(a,b);return numeric('Addition and subtraction',`${x} − ${z} = ?`,x-z,`Subtract ${z} from ${x}.`,r,true)}
 case 3: return numeric('Multiplication and division',`${name} puts ${m} ${item} in each of ${t} bags. How many in total?`,m*t,`Multiply ${m} by ${t}.`,r,true);
 case 4: return numeric('Multiplication and division',`${m*t} ÷ ${t} = ?`,m,`${t} × ${m} = ${m*t}.`,r,true);
 case 5: {let x=n(1,den-1);return numeric('Fractions',`Find ${x}/${den} of ${den*q}.`,q*x,`Divide by ${den}, then multiply by ${x}.`,r,true)}
 case 6: {let x=n(3,40),z=n(2,35);return numeric('Geometry & measures',`A rectangle is ${x} cm long and ${z} cm wide. What is its ${y===3?'perimeter':'area'} in ${y===3?'cm':'cm²'}?`,y===3?2*(x+z):x*z,y===3?'Add all four sides.':'Multiply length by width.',r,true)}
 case 7: {let x=n(1,12),z=n(1,11),min=p([5,10,15,20,25,30,35,40,45,50,55]);return numeric('Time',`${name} reads for ${x} hours and ${min} minutes. How many minutes is that?`,x*60+min,`There are 60 minutes in an hour. ${x} × 60 + ${min}.`,r,true)}
 case 8: {let x=n(2,20),z=n(1,19);if(y<=4)return numeric('Statistics',`A tally chart shows ${x} votes for cats and ${z} votes for dogs. How many votes altogether?`,x+z,'Add the two frequencies.',r,true);let pct=p([10,20,25,50,75]);let total=n(2,100)*20;return numeric('Percentages',`What is ${pct}% of ${total}?`,total*pct/100,`Multiply ${total} by ${pct}/100.`,r,true)}
 default: {let x=n(2,30),z=n(1,20);return numeric('Measurement',`${name} buys ${x} packs of ${z} ${item}. After giving away ${z}, how many are left?`,(x-1)*z,`Multiply first, then subtract ${z}.`,r,true)}
 }
 }
 switch(k){
 case 0:{let x=n(-30,30),z=n(1,30);return numeric('Number',`Calculate ${x} − ${z}.`,x-z,`Move ${z} units left from ${x} on the number line.`,r)}
 case 1:{let x=n(2,15),z=n(1,12),c=n(1,50);return numeric('Algebra',`Solve ${x}x + ${c} = ${x*z+c}. What is x?`,z,`Subtract ${c}, then divide by ${x}.`,r,true)}
 case 2:{let x=n(1,den-1),z=n(1,den-1);return raw('Fractions',`Calculate ${x}/${den} + ${z}/${den}. Give your answer in simplest form.`,frac(x+z,den),[frac(x+z,den*2),frac(x+z+1,den),frac(x+z+2,den)],'With the same denominator, add numerators and simplify.')}
 case 3:{let x=n(5,95),z=n(2,90)*20;return numeric('Percentages',`An item costs £${z}. Its price increases by ${x}%. What is the new price in pounds?`,z*(1+x/100),`Multiply the original price by ${1+x/100}.`,r,true)}
 case 4:{let x=n(2,12),z=n(2,12),f=n(2,20);return numeric('Ratio & proportion',`Red and blue beads are in the ratio ${x}:${z}. There are ${x*f} red beads. How many blue beads?`,z*f,`One ratio part is ${f}, so blue beads = ${z} × ${f}.`,r,true)}
 case 5:{let x=n(3,15),z=n(2,15),w=n(2,15);return numeric('Geometry',`Find the volume of a cuboid with length ${x} cm, width ${z} cm and height ${w} cm (cm³).`,x*z*w,'Volume = length × width × height.',r,true)}
 case 6:{let x=n(2,20),z=n(2,20),w=n(2,20),v=n(2,20);return numeric('Statistics',`Find the mean of ${x}, ${z}, ${w} and ${v}.`,(x+z+w+v)/4,'Add the values, then divide by 4.',r,true)}
 case 7:{let x=n(2,20),z=n(2,20);return raw('Probability',`A bag contains ${x} red counters and ${z} blue counters. What is the probability of drawing a red counter?`,frac(x,x+z),[frac(x,x+z+1),frac(z,x+z),frac(x,x+z+2)].filter(v=>v!==frac(x,x+z)),`Probability = favourable outcomes ÷ total outcomes = ${x}/${x+z}.`)}
 case 8:{let x=n(2,15),z=n(1,20);if(y<=8)return numeric('Sequences',`An arithmetic sequence begins ${z}, ${z+x}, ${z+2*x}. What is its 5th term?`,z+4*x,`Add ${x} each time.`,r,true);return numeric('Algebra',`Evaluate 2x² − 3x + ${z} when x = ${x}.`,2*x*x-3*x+z,'Substitute x and apply the order of operations.',r)}
 default:{let x=n(2,16),z=n(2,16);if(y<=8)return numeric('Angles',`Two angles in a triangle are ${x*4}° and ${z*4}°. What is the third angle in degrees?`,180-4*x-4*z,'Angles in a triangle total 180°.',r,true);let h=p([3,5,6,8,9,10,12,15]),factor=n(2,30);let triple=h%3===0?[3,4,5]:[5,12,13];return numeric('Pythagoras',`A right-angled triangle has perpendicular sides ${triple[0]*factor} cm and ${triple[1]*factor} cm. Find the hypotenuse (cm).`,triple[2]*factor,'Use a² + b² = c².',r,true)}
 }
}
const nouns=['cat','dog','rabbit','bird','frog','fox','horse','duck','goat','mouse','owl','fish','tiger','lion','bear','deer','squirrel','hedgehog','butterfly','bee','child','teacher','farmer','driver','sailor','artist','baker','gardener','doctor','pilot','runner','dancer','friend','singer','painter'];
const adjectives=['small','bright','quiet','happy','gentle','cold','soft','green','brave','little','tall','warm','shiny','quick','slow','kind','strong','calm','proud','curious','careful','cheerful','sleepy','noisy','clever','colourful','smooth','rough','tiny','huge','friendly','tired'];
const verbs=[['jump','jumps','jumped','jumping'],['walk','walks','walked','walking'],['play','plays','played','playing'],['look','looks','looked','looking'],['climb','climbs','climbed','climbing'],['paint','paints','painted','painting'],['help','helps','helped','helping'],['cook','cooks','cooked','cooking'],['wash','washes','washed','washing'],['watch','watches','watched','watching'],['carry','carries','carried','carrying'],['dance','dances','danced','dancing'],['run','runs','ran','running'],['swim','swims','swam','swimming'],['sing','sings','sang','singing'],['write','writes','wrote','writing'],['read','reads','read','reading'],['bring','brings','brought','bringing'],['catch','catches','caught','catching'],['open','opens','opened','opening'],['listen','listens','listened','listening'],['smile','smiles','smiled','smiling'],['laugh','laughs','laughed','laughing'],['travel','travels','travelled','travelling'],['study','studies','studied','studying'],['draw','draws','drew','drawing'],['build','builds','built','building'],['find','finds','found','finding'],['think','thinks','thought','thinking'],['speak','speaks','spoke','speaking']];
const places=['the park','the garden','the school','the library','the beach','the woods','the playground','the shop','the station','the village','the farm','the market','the museum','the sports hall','the kitchen','the field','the classroom','the river','the village hall','the town square'];
const adverbs=['quietly','quickly','slowly','carefully','happily','loudly','gently','bravely','neatly','calmly','eagerly','patiently','suddenly','politely','gracefully','silently','softly','proudly'];
const synonymPairs=[['happy','pleased','unhappy','cold','hungry'],['big','large','tiny','quick','soft'],['small','little','huge','rough','loud'],['fast','quick','slow','warm','dark'],['quiet','silent','noisy','heavy','bright'],['brave','courageous','afraid','tired','weak'],['kind','caring','cruel','shy','sharp'],['angry','cross','pleased','tall','smooth'],['cold','chilly','warm','dry','sweet'],['easy','simple','difficult','dark','wet'],['begin','start','finish','wait','hide'],['finish','complete','begin','stop','lose'],['look','glance','forget','sleep','shout'],['clever','intelligent','foolish','slow','weak'],['calm','peaceful','frantic','bitter','heavy'],['sad','unhappy','delighted','careful','colourful'],['tired','weary','energetic','angry','alert'],['strange','unusual','ordinary','simple','kind'],['careful','cautious','reckless','cheerful','ordinary'],['beautiful','lovely','ugly','plain','sharp'],['ancient','old','modern','tiny','warm'],['difficult','challenging','easy','gentle','pleasant'],['valuable','precious','worthless','ordinary','soft'],['clear','obvious','uncertain','bitter','heavy'],['necessary','essential','optional','unusual','loud'],['honest','truthful','dishonest','careless','proud'],['persuasive','convincing','unconvincing','ancient','colourful']];
const homophones=[['sea','see','The boat sailed across the ___ .'],['see','sea','I can ___ the moon.'],['sun','son','The ___ shines brightly.'],['son','sun','Her ___ is six years old.'],['one','won','I have ___ apple.'],['won','one','Our team ___ the match.'],['blue','blew','The sky is ___ .'],['blew','blue','The wind ___ the leaves away.'],['right','write','Turn ___ at the corner.'],['write','right','Please ___ your answer.'],['night','knight','The stars shine at ___ .'],['knight','night','The ___ wore armour.'],['two','too','There are ___ chairs.'],['too','two','I would like to come ___ .'],['hear','here','Can you ___ the music?'],['here','hear','Please come ___ .'],['flower','flour','A red ___ grew in the garden.'],['flour','flower','We used ___ to bake bread.'],['peace','piece','She ate a ___ of cake.'],['piece','peace','They wanted ___ after the argument.']].filter(a=>!['peace','piece'].includes(a[0]));
const plurals=[['cat','cats'],['dog','dogs'],['book','books'],['box','boxes'],['bus','buses'],['fox','foxes'],['brush','brushes'],['dish','dishes'],['baby','babies'],['city','cities'],['berry','berries'],['story','stories'],['party','parties'],['child','children'],['mouse','mice'],['foot','feet'],['tooth','teeth'],['man','men'],['woman','women'],['person','people'],['leaf','leaves'],['wolf','wolves'],['knife','knives'],['loaf','loaves'],['shelf','shelves']];
const rhymes=[['cat','hat','dog','cup','bed'],['dog','log','hat','pen','pig'],['bee','tree','box','ship','cake'],['cake','lake','fish','sun','car'],['light','night','bed','apple','boat'],['rain','train','cup','fish','book'],['blue','true','red','moon','leaf'],['ball','wall','fox','sun','dog'],['star','car','bird','cat','moon'],['book','look','ball','cat','red'],['play','day','bed','dog','cup'],['moon','soon','hat','cake','fish'],['chair','hair','book','cat','sun'],['brown','town','leaf','rain','tree'],['shop','top','ship','cat','pen'],['frog','log','tree','fish','rain'],['shell','bell','dog','sun','boat'],['king','ring','cat','pen','fish'],['boat','coat','dog','house','star'],['mouse','house','rain','boat','pen']];
const cap=(s:string)=>s[0].toUpperCase()+s.slice(1);
const lower=(s:string)=>s[0].toLowerCase()+s.slice(1);
function english(y:number,k:number,r:RNG):Raw{
 const p=r.pick,n=r.n, name=p(names), other=p(names.filter(x=>x!==name)), noun=p(nouns), adj=p(adjectives), v=p(verbs), place=p(places), adv=p(adverbs), item=p(objects);
 const sentence=`The ${adj} ${noun} ${v[1]} ${adv}.`;
 if(k>=10){
  const c=k-10;
  if(y>=9&&c===5){
    const examples=[['The rain hammered against the windows','a forceful, threatening mood','a gentle celebration','a factual list','a comic introduction'],['The moon hung like a silver coin','a visual comparison that emphasises shape and colour','a literal statement about money','a claim about the economy','a direct command'],['The hallway stretched on and on','a sense of length and anticipation','a sharp change of viewpoint','a cheerful rhyme','a precise scientific measurement'],['Hope flickered like a candle','a fragile sense of optimism','a literal instruction to light candles','a statement about the weather','a comic exaggeration'],['The silence swallowed every word','a powerful impression of isolation','the literal act of eating','a direct factual report','a celebration of noise']];
    let e=p(examples);return raw('GCSE-style language analysis',`${name} describes ${place}: “${e[0]}.” Which interpretation of the language is most strongly supported?`,e[1],e.slice(2),'Choose the interpretation that connects the language choice to its effect.');
  }
  if(y===8&&c===5)return raw('Punctuation for effect',`${name} writes, “The door creaked — then everything went silent.” What effect does the dash most clearly create?`,'A pause that builds suspense.',['A list of three items.','A question about the reader.','A change to plural nouns.'],'The dash creates a deliberate break in the flow.');
  if(y===7&&c===5)return raw('Word classes',`“${name} travelled ${adv} towards ${place}.” Which word is a preposition?`,'towards',[name,adv,'travelled'],'A preposition can show direction or position.');
  if(y===1){
   if(c===0){let word=p(nouns);return raw('Letters & sounds',`${name} writes the word “${word}”. Which letter is at the end?`,word.at(-1)!,r.shuffle('abcdefghijklmnopqrstuvwxyz'.split('').filter(x=>x!==word.at(-1))).slice(0,3),'Look at the last letter.')}
   if(c===1){return raw('Sentence building',`Which group of words makes a complete sentence about ${name}?`,`${name} likes ${item}.`,[`Likes ${item}.`,`The ${item}.`,`${name} and ${item}.`],'A sentence needs a subject and a verb.')}
   if(c===2){return raw('Reading comprehension',`${name} saw a ${noun} near ${place}. What did ${name} see?`,noun,r.shuffle(nouns.filter(x=>x!==noun)).slice(0,3),'Find the animal or person in the sentence.')}
   if(c===3){return raw('Punctuation',`${name} writes “I like ${item}”. Which mark belongs at the end?`,'.',['?',';',','],'A statement normally ends in a full stop.')}
   if(c===4){let a=p(rhymes);return raw('Phonics & rhyme',`Finish ${name}’s rhyme: “${a[0]}, ___”.`,a[1],a.slice(2),'Rhyming words end in the same sound.')}
   return raw('Reading comprehension',`${name} gave ${item} to ${other}. Who received them?`,other,[name,'Nobody','A teacher'],'The second name is the person receiving the item.');
  }
  if(y<=3){
   if(c===0)return raw('Compound words',`${name} reads “${p(['sunflower','raincoat','football','bedroom','toothbrush','playground','moonlight','snowman'])}”. What is a compound word?`,'A word made by joining two words.',['A letter by itself.','A word that always rhymes.','A word ending in a question mark.'],'Compound words join two existing words.');
   if(c===1)return raw('Noun phrases',`Which phrase uses an adjective to describe the ${noun}?`,`the ${adj} ${noun}`,[`the ${noun} ${v[1]}`,`the ${noun} and ${name}`,`the ${noun} ${adv}`],'An adjective describes a noun.');
   if(c===2)return raw('Present & past tense',`Today ${name} ___ at ${place}. Which form of “${v[0]}” fits?`,v[1],r.shuffle([...new Set([v[0],v[2],v[3],v[0]+'ing'])]).filter(x=>x!==v[1]).slice(0,3),'A singular third-person subject takes this present-tense form.');
   if(c===3)return raw('Comprehension',`${name} was excited to visit ${place} but ${other} was worried. Who felt excited?`,name,[other,'Both children','Neither child'],'The sentence directly states who was excited.');
   if(c===4)return raw('Contractions',`${name} says “I do not have ${item}.” Which contraction replaces “do not”?`,'don’t',['doesn’t','didn’t','isn’t'],'The apostrophe replaces the missing o in “not”.');
   return raw('Conjunctions',`${name} wants to go to ${place}, ___ it is closed. Which word shows contrast?`,'but',['and','or','because'],'“But” introduces a contrasting idea.');
  }
  if(y<=6){
   if(c===0){let pair=p([['happy','happiness','happyness','happines','happyment'],['kind','kindness','kindnes','kindment','kindful'],['dark','darkness','darknes','darkment','darkful'],['sad','sadness','sadnes','sadment','sadful'],['easy','easiness','easyness','easyment','easeful'],['weak','weakness','weaknes','weakment','weakful'],['careful','carefulness','carefullness','carefulment','carefulnes'],['quiet','quietness','quietnes','quietment','quietful']]);return raw('Spelling & suffixes',`${name} wants to use a noun ending in -ness based on “${pair[0]}”. Which is correctly spelt?`,pair[1],pair.slice(2),'Add -ness to form a noun; a final y often changes to i.')}
   if(c===1)return raw('Direct speech',`Which sentence correctly punctuates dialogue?`,`“I like ${item},” said ${name}.`,[`“I like ${item}” said, ${name}.`,`I like ${item}, said “${name}”.`,`“I like ${item}, said ${name}.”`],'The spoken words and their punctuation go inside the speech marks.');
   if(c===2)return raw('Cohesion',`${name} visited ${place}. ___, ${name} went home. Which word clearly shows sequence?`,'Afterwards',['Although','Because','Despite'],'“Afterwards” shows the next event in time.');
   if(c===3)return raw('Inference',`${name} ran towards ${other} with a ${p(['happy','warm','wide','bright','cheerful','gentle'])} smile and hugged them. What is most likely true?`,'They were pleased to see each other.',['They were asleep.','They did not notice each other.','They were miles apart.'],'A smile and hug suggest pleasure at meeting.');
   if(c===4)return raw('Sentence types',`“Please put the ${item} away, ${name}.” What type of sentence is this?`,'Command',['Question','Exclamation','Statement'],'It tells someone to do something.');
   return raw('Modal verbs',`“${name} might travel to ${place} tomorrow.” Which word expresses possibility?`,'might',[name,'travel','tomorrow'],'“Might” is a modal verb indicating possibility.');
  }
  if(c===0){let examples=[['The shutters rattled as the storm came closer','unease','joy','relief','celebration'],['Sunlight spilled through the curtains','calm optimism','terror','anger','disgust'],['Every footstep echoed in the deserted corridor','suspense','celebration','humour','triumph'],['The flowers nodded in the warm breeze','peacefulness','despair','fear','outrage'],['The room fell silent as the verdict was read','tension','excitement about a party','boredom','playfulness']];let a=p(examples);return raw('Atmosphere',`In a story set near ${place}, ${name} writes: “${a[0]}.” Which mood is most strongly suggested?`,a[1],a.slice(2),'Consider the imagery and emotional associations in the sentence.')}
  if(c===1)return raw('Persuasive writing',`${name} writes “Join us today and make a difference at ${place}!” Which technique directly encourages the reader to act?`,'Imperative / call to action',['Flashback','Passive narration','Third-person description'],'The command “Join us” addresses the reader and invites action.');
  if(c===2)return raw('Text organisation',`In an article about ${place}, ${name} uses headings, subheadings and a summary. What is their main purpose?`,'To organise information and help readers navigate.',['To conceal the topic.','To create an unrelated fictional character.','To replace every piece of evidence.'],'Organisational features signpost ideas and make information accessible.');
  if(c===3)return raw('Critical reading',`A report about ${place} quotes a named researcher, gives a date and explains the sample size. Which feature most strengthens its reliability?`,'Transparent evidence and attribution.',['Very large capital letters.','The writer’s favourite colour.','An unsupported rumour.'],'Readers can evaluate the evidence when its source and method are clear.');
  if(c===4)return raw('Literary viewpoint',`“I had never seen ${place} look so different,” ${name} explains. Which narrative viewpoint is used?`,'First person',['Second person','Third-person omniscient','Third-person limited'],'The narrator refers to themselves as “I”.');
  return raw('Cohesion & contrast',`${name} praises the facilities at ${place}. ___, ${other} criticises the cost. Which linking word best signals a contrast?`,'Nevertheless',['Furthermore','Similarly','Consequently'],'“Nevertheless” introduces a contrast to the previous point.');
 }
 if(y===1){
 switch(k){
 case 0:{const a=p(rhymes);return raw('Phonics & rhyme',`${name} is reading the word “${a[0]}”. Which word rhymes with it?`,a[1],a.slice(2),`“${a[0]}” and “${a[1]}” have the same ending sound.`)}
 case 1:{const w=p([...nouns,...objects.filter(s=>!s.includes(' ')),...adjectives]);const letter=w[0];return raw('Letters & sounds',`${name} writes “${w}”. Which letter comes first?`,letter,r.shuffle('abcdefghijklmnopqrstuvwxyz'.split('').filter(x=>x!==letter)).slice(0,3),`The first letter in “${w}” is ${letter}.`)}
 case 2:{const s=`${name} sees the ${noun}.`;return raw('Capital letters',`Which sentence starts with a capital letter and ends correctly?`,s,[lower(s),s.slice(0,-1),s.toUpperCase().slice(0,-1)],'A sentence starts with a capital letter and ends with a full stop.')}
 case 3:return raw('Punctuation',`Which mark finishes this question? “Can ${name} see the ${noun}”`,'?',['.','!',','],'A question ends with a question mark.');
 case 4:{let a=p(plurals.slice(0,8));return raw('Plural words',`${name} has one ${a[0]}. ${other} has two ___. Which word fits?`,a[1],[a[0],a[1]+'s',a[0]+'ing'],'A plural word describes more than one.')}
 case 5:return raw('Reading comprehension',`${name} went to ${place} with ${other}. Where did they go?`,place,r.shuffle(places.filter(x=>x!==place)).slice(0,3),'Find the place named in the sentence.');
 case 6:return raw('Reading comprehension',`${name} has a ${adj} bag and ${other} has a new bag. Whose bag is ${adj}?`,name,[other,'Both children','Neither child'],`The sentence says ${name} has the ${adj} bag.`);
 case 7:return raw('Word meaning',`The ${adj} ${noun} is here. Which word names the animal or person?`,noun,[adj,'here','the'],`“${noun}” is the naming word.`);
 case 8:return raw('Sentence building',`${name} ___ to ${place}. Which word makes sense?`,'goes',['going','go','gone'],'Use “goes” after one person in the present tense.');
 default:return raw('Reading & sequencing',`${name} put on shoes, picked up a bag and went to ${place}. What did ${name} do first?`,'Put on shoes',['Picked up a bag','Went to '+place,'Took off shoes'],'The first action is at the beginning of the sentence.');
 }
 }
 if(y===2||y===3){
 switch(k){
 case 0:{const a=p(synonymPairs.slice(0,20));return raw('Vocabulary',`${name} chose “${a[0]}”. Which word has a similar meaning?`,a[1],a.slice(2),`“${a[0]}” and “${a[1]}” are similar in meaning.`)}
 case 1:{const a=p(plurals.slice(0,y===2?13:25));return raw('Spelling & plurals',`At ${place}, ${name} writes about two ${a[0]}. What is the correct plural of “${a[0]}”?`,a[1],[a[0],a[0]+'ing',a[1]+'s'],'Use the correct plural form.')}
 case 2:return raw('Verbs & tense',`Yesterday ${name} ___ at ${place}. Which form of “${v[0]}” fits?`,v[2],r.shuffle([...new Set([v[0],v[1],v[3],v[0]+'ing'])]).filter(x=>x!==v[2]).slice(0,3),`“Yesterday” signals the past tense: ${v[2]}.`);
 case 3:return raw('Word classes',`“${sentence}” Which word is the adjective?`,adj,[noun,v[1],adv],`“${adj}” describes the noun.`);
 case 4:return raw('Word classes',`“${sentence}” Which word is the verb?`,v[1],[adj,noun,adv],`“${v[1]}” tells what the subject does.`);
 case 5:{const a=p(homophones);return raw('Homophones',`${name} is completing a sentence: “${a[2]}” Choose the correct spelling.`,a[0],[a[1],a[0]+'s',a[0]+'e'].filter(x=>x!==a[0]),`“${a[0]}” is the word that fits the meaning.`)}
 case 6:return raw('Punctuation',`Which is correctly punctuated? ${name} asked a question about ${place}.`,`“Are we going to ${place}?”`,[`“Are we going to ${place}.”`,`“are we going to ${place}?”`,`“Are we going to ${place}!”`],'A direct question needs a capital and a question mark.');
 case 7:return raw('Reading comprehension',`${name} packed ${item} for a trip to ${place}. ${other} packed a snack. What did ${name} pack?`,item,['A snack','A coat','A ball'],'Look for the item associated with the first person.');
 case 8:return raw('Conjunctions',`${name} put on a coat ___ it was cold at ${place}. Which joining word best shows the reason?`,'because',['or','but','although'],'“Because” introduces a reason.');
 default:return raw('Possession',`${name} owns a ${noun}. Which phrase shows that it belongs to ${name}?`,`${name}’s ${noun}`,[`${name}s ${noun}`,`${name}s’ ${noun}`,`${name} is ${noun}`],'Use apostrophe + s for singular possession.');
 }
 }
 if(y<=6){
 switch(k){
 case 0:{const a=p(synonymPairs);return raw('Vocabulary',`${name} wants to replace “${a[0]}” in a piece of writing. Which is closest in meaning?`,a[1],a.slice(2),`“${a[0]}” and “${a[1]}” are synonyms.`)}
 case 1:return raw('Word classes',`Read: “${sentence}” Which word modifies the verb?`,adv,[adj,noun,v[1]],`“${adv}” is an adverb describing how the action happens.`);
 case 2:return raw('Apostrophes',`Which phrase shows that a ${noun} belongs to ${name}?`,`${name}’s ${noun}`,[`${name}s ${noun}`,`${name}s’ ${noun}`,`${name} is ${noun}`],'A singular owner takes apostrophe + s.');
 case 3:return raw('Clauses & conjunctions',`${name} stayed at ${place} ___ the rain stopped. Which conjunction shows time?`,'until',['although','because','unless'],'“Until” indicates when something ends.');
 case 4:return raw('Fronted adverbials',`Which sentence correctly punctuates a fronted adverbial?`,`After lunch, ${name} went to ${place}.`,[`After, lunch ${name} went to ${place}.`,`After lunch ${name}, went to ${place}.`,`After lunch ${name} went, to ${place}.`],'A comma follows the introductory adverbial.');
 case 5:if(y===4)return raw('Noun phrases',`“The ${adj} ${noun}” is a noun phrase. Which word is the head noun?`,noun,[adj,'the',adv],'The noun is the central word of a noun phrase.');return raw('Relative clauses',`The ${noun} ___ was resting near ${place} looked ${adj}. Which relative pronoun fits a person or animal?`,'that',['where','when','whose'],'“That” introduces a relative clause describing the noun.');
 case 6:return raw('Reading inference',`${name} arrived at ${place}, saw puddles and opened an umbrella. What is most likely happening?`,'It is raining or has just rained.',['It is snowing heavily.','The ground is completely dry.','There is a heatwave.'],'Puddles and an umbrella are clues about rain.');
 case 7:return raw('Tense & agreement',`The ${noun} has ___ near ${place}. Which form of “${v[0]}” is appropriate after “has”? `,({run:'run',swim:'swum',sing:'sung',write:'written',bring:'brought',catch:'caught',draw:'drawn',build:'built',find:'found',think:'thought',speak:'spoken',read:'read'} as Record<string,string>)[v[0]]||v[2],r.shuffle([...new Set([v[0],v[1],v[3],v[0]+'s',v[0]+'ing'])]).filter(x=>x!==(({run:'run',read:'read'} as Record<string,string>)[v[0]])).slice(0,3),'The present perfect uses has/have plus the past participle.');
 case 8:{let a=p(homophones);return raw('Spelling',`${name} checks this sentence: “${a[2]}” Which word makes sense?`,a[0],[a[1],a[0]+'s',a[0]+'e'],'Choose the spelling that matches the meaning.')}
 default: if(y<=4)return raw('Pronouns',`${name} and ${other} went to ${place}. Which pronoun can replace both names?`,'They',['He','She','It'],'“They” refers to more than one person.');return raw('Standard English',`Which sentence uses Standard English?`,`${name} and ${other} were at ${place}.`,[`${name} and ${other} was at ${place}.`,`${name} and ${other} is at ${place}.`,`${name} and ${other} be at ${place}.`],'A plural subject takes “were” in the past tense.');
 }
 }
 const techniques=[
 ['The wind whispered through the trees near','personification','simile','hyperbole','alliteration','A non-human thing is given a human action.'],
 ['The stars shone like diamonds above','simile','metaphor','alliteration','onomatopoeia','The comparison uses “like”.'],
 ['A thousand thoughts raced through her mind at','hyperbole','simile','rhyme','alliteration','Exaggeration emphasises intensity.'],
 ['Wild winds whistled around','alliteration','simile','metaphor','contrast','Repeated initial consonant sounds create alliteration.'],
 ['The classroom was a furnace near','metaphor','simile','rhetorical question','onomatopoeia','One thing is described as another to create a comparison.'],
 ['The door slammed with a bang at','onomatopoeia','simile','metaphor','contrast','The word “bang” imitates a sound.'],
 ['Why should anyone ignore this problem at','rhetorical question','simile','alliteration','metaphor','The question invites thought rather than expecting an answer.']
 ];
 switch(k){
 case 0:{const a=p(synonymPairs.slice(y>=9?13:5));return raw('Vocabulary in context',`In an essay about ${place}, ${name} uses “${a[0]}”. Which alternative preserves the meaning most closely?`,a[1],a.slice(2),`“${a[1]}” is the closest synonym in this set.`)}
 case 1:{const t=p(techniques);return raw('Language techniques',`“${t[0]} ${place}${t[1]==='rhetorical question'?'?':'.'}” Which technique is most clearly used?`,t[1],t.slice(2,5),t[5])}
 case 2:return raw('Inference & evidence',`${name} stepped inside ${place}. The hands shook, and the eyes fixed on the door. Which interpretation is best supported?`,'The character may feel anxious.',['The character is definitely asleep.','The character is delighted about everything.','The character is reading a book.'],'Shaking hands and watching the door suggest nervousness.');
 case 3:return raw('Audience & register',`${name} is writing to the manager of ${place} to request information. Which opening is most appropriate for a formal letter?`,'Dear Sir or Madam,',['Hey mate!','Yo, what’s up?','Hiya pal!'],'A formal salutation suits an unknown professional recipient.');
 case 4:return raw('Sentence structure',`“Although ${name} was tired, ${other} continued to work at ${place}.” What is the function of the opening clause?`,'It is a subordinate clause expressing contrast.',['It is an independent imperative.','It is a noun phrase with no verb.','It is a rhetorical question.'],'The clause beginning with “Although” depends on the main clause and introduces contrast.');
 case 5:return raw('Punctuation & cohesion',`Which sentence correctly uses a semicolon to join two related independent clauses?`,`${name} arrived at ${place}; ${other} was already waiting.`,[`${name}; arrived at ${place}, ${other} was waiting.`,`${name} arrived; at ${place} ${other} was waiting.`,`${name} arrived at ${place}; because ${other} waited.`],'A semicolon can connect two complete, closely related clauses.');
 case 6:return raw('Active & passive voice',`“The report was written by ${name} at ${place}.” Which rewrite uses the active voice?`,`${name} wrote the report at ${place}.`,[`The report has been written at ${place}.`,`The report was being written by ${name}.`,`The report will be written at ${place}.`],'The active subject performs the action.');
 case 7:return raw('Structure & viewpoint',`A story begins with ${name} arriving at ${place}, then returns to describe an event from years earlier. What structural technique is used?`,'Flashback',['Chronological narration only','Direct address','Alliteration'],'A flashback interrupts the present narrative to recount an earlier event.');
 case 8:return raw('Argument & evidence',`${name} argues that ${place} should extend its opening hours. Which piece of evidence would best support the argument?`,'A survey showing local demand for longer opening hours.',['A list of unrelated favourite colours.','A personal insult directed at the manager.','A rumour with no source.'],'Relevant, verifiable evidence strengthens an argument.');
 default: if(y>=9)return raw('Critical reading',`A narrator describes ${place} as “a prison of silence” and says ${name} cannot escape. What effect does this metaphor most strongly create?`,'A sense of confinement and isolation.',['A literal description of a prison building.','A cheerful atmosphere of freedom.','A precise measurement of the room.'],'The metaphor suggests emotional or social entrapment.');return raw('Connectives',`${name} studied carefully for the quiz at ${place}. ___, the questions were challenging. Which connective signals contrast?`,'However',['Therefore','Furthermore','Similarly'],'“However” introduces a contrasting point.');
 }
}
const cache=new Map<string,Question[]>();
export const BANK_SIZE=3000;
export function getBank(year:number,subject:Subject):Question[]{
 const key=year+'-'+subject;
 if(cache.has(key))return cache.get(key)!;
 const r=rng(year*98371+(subject==='maths'?8128:901384)), bank:Question[]=[], prompts=new Set<string>();
 for(let it=0; bank.length<BANK_SIZE && it<150000;it++){
   const k=it%16, x=subject==='maths'?maths(year,k,r):english(year,k,r);
   const wrong=[...new Set(x.wrong)].filter(a=>a!==x.correct);
   if(wrong.length<3||prompts.has(x.prompt))continue;
   prompts.add(x.prompt);
   const opts=r.shuffle([x.correct,...wrong.slice(0,3)]);
   bank.push({id:`${key}-${bank.length+1}`,topic:x.topic,prompt:x.prompt,options:opts,answer:opts.indexOf(x.correct),explanation:x.explanation});
 }
 if(bank.length!==BANK_SIZE)throw Error('Question bank incomplete: '+key+' ('+bank.length+')');
 if(cache.size>=5)cache.delete(cache.keys().next().value!);cache.set(key,bank);return bank;
}
export function questionSeconds(year:number,subject:Subject){return year<=2?60:year<=6?75:subject==='maths'?100:90}
