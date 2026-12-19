import {raw,numeric,num,frac,gcd,names,objects,type RNG,type Raw,type Recipe,type Recipes} from './bank-types';
const q=(topic:string,prompt:string,value:number,distractors:number[],explanation:string,r:RNG,nonnegative=false)=>numeric(topic,prompt,value,distractors,explanation,r,nonnegative);
const money=(pence:number)=>'£'+(pence/100).toFixed(2);
const cash=(topic:string,prompt:string,answer:number,wrong:number[],why:string,r:RNG)=>raw(topic,prompt,money(answer),[...new Set([...wrong,answer+100,answer+50,answer+10,answer-10,answer+1].filter(x=>x>=0&&x!==answer))].slice(0,3).map(money),why);
const clock=(m:number)=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const timeq=(prompt:string,answer:number,wrong:number[],explanation:string)=>raw('Time',prompt,clock(answer),[...new Set([...wrong,answer+5,answer-5,answer+60].filter(x=>x>=0&&x<1440&&clock(x)!==clock(answer)))].slice(0,3).map(clock),explanation);
const things=(r:RNG)=>[r.pick(names),r.pick(objects)] as const;
const addsub=(lo:number,hi:number,subtract=false):Recipe=>r=>{const a=r.n(lo,hi),b=r.n(lo,hi),x=subtract?Math.max(a,b):a,y=subtract?Math.min(a,b):b,v=subtract?x-y:x+y;return q(subtract?'Subtraction':'Addition',`Calculate ${x.toLocaleString('en-GB')} ${subtract?'−':'+'} ${y.toLocaleString('en-GB')}.`,v,[v+10,v-10,subtract?x+y:x-y],`${x} ${subtract?'−':'+'} ${y} = ${v}.`,r, true)};
const multi=(lo:number,hi:number,ml:number,mh:number):Recipe=>r=>{const a=r.n(lo,hi),b=r.n(ml,mh);return q('Multiplication',`Work out ${a} × ${b}.`,a*b,[a*(b+1),a*(b-1),(a+1)*b],`Multiply ${a} by ${b} = ${a*b}.`,r,true)};
const divide=(lo:number,hi:number,dl:number,dh:number):Recipe=>r=>{const a=r.n(lo,hi),b=r.n(dl,dh);return q('Division',`Work out ${a*b} ÷ ${b}.`,a,[a+b,a-1,a+1],`${a} × ${b} = ${a*b}, so the quotient is ${a}.`,r,true)};
const numberWord=(lo:number,hi:number):Recipe=>r=>{let a=r.n(lo,hi),b=r.n(lo,hi),c=r.n(1,Math.max(2,Math.min(a,b)));const [name,item]=things(r);return q('Multi-step problems',`${name} has ${a} ${item}, collects ${b} more, then gives away ${c}. How many are left?`,a+b-c,[a+b,a-b+c,a+b+c],`First add ${a} + ${b}, then subtract ${c}.`,r,true)};
const rounding=(lo:number,hi:number,units:number[]):Recipe=>r=>{const a=r.n(lo,hi),u=r.pick(units),v=Math.round(a/u)*u;return q('Rounding',`Round ${a.toLocaleString('en-GB')} to the nearest ${u.toLocaleString('en-GB')}.`,v,[v-u,v+u,a],`Choose the nearest multiple of ${u}. The answer is ${v}.`,r,true)};
const fractionOf=(nums:number[],lo:number,hi:number):Recipe=>r=>{const d=r.pick(nums),a=r.n(1,d-1),b=r.n(lo,hi),[name,item]=things(r);return q('Fractions of amounts',`${name} has ${d*b} ${item}. They use ${a}/${d} of them. How many are left?`,(d-a)*b,[a*b,b,d*b-a],`Find one ${d}th: ${b}. Use ${a*b}; subtract from ${d*b}.`,r,true)};
const rect=(l:number,h:number,area=false):Recipe=>r=>{let a=r.n(l,h),b=r.n(l,h);return q('Measures and geometry',`A rectangle has ${area?'area':'perimeter'} ${area?a*b:2*(a+b)} ${area?'cm²':'cm'} and length ${a} cm. Find its width in cm.`,b,[area?a*b-a:2*(a+b)-a,a+b,b+2],`Use ${area?'area ÷ length':'half the perimeter minus the length'}.`,r,true)};
const table=(lo:number,hi:number):Recipe=>r=>{const a=r.n(lo,hi),b=r.n(lo,hi),c=r.n(lo,hi),d=r.n(lo,hi);return q('Interpreting data',`A school's library lends ${a} books on Monday, ${b} on Tuesday, ${c} on Wednesday and ${d} on Thursday. How many more were lent on the busiest day than the quietest?`,Math.max(a,b,c,d)-Math.min(a,b,c,d),[Math.max(a,b,c,d),Math.min(a,b,c,d),a+b+c+d], 'Find the greatest and least numbers, then subtract the least from the greatest.',r,true)};
const change=(min:number,max:number,countMax:number):Recipe=>r=>{const a=r.n(min,max),b=r.n(min,max),c=r.n(2,countMax),price=a*c+b,pay=Math.ceil((price+1)/100)*100;return cash('Money problems',`You buy ${c} items at ${money(a)} each and one item at ${money(b)}. You pay ${money(pay)}. How much change should you get?`,pay-price,[pay-a-b,pay-a*c,pay-b],`${c} × ${money(a)} + ${money(b)} = ${money(price)}. Subtract from ${money(pay)}.`,r)};
const duration=(step:number,lo:number,hi:number):Recipe=>r=>{const start=r.n(7*60/step,16*60/step)*step,d=r.n(lo,hi)*step;return timeq(`A club starts at ${clock(start)} and lasts ${Math.floor(d/60)} hour(s) and ${d%60} minutes. When does it finish (24-hour time)?`,start+d,[start+d+10,start+d-10,start+d+60],`Add ${d} minutes to ${clock(start)}.`)};
const percent=(values:number[],lo:number,hi:number):Recipe=>r=>{const p=r.pick(values),n=r.n(lo,hi)*100,v=n*p/100;return q('Percentages',`A school has ${n} books. ${p}% are fiction and the rest are non-fiction. How many are non-fiction?`,n-v,[v,n-p,n+v],`Calculate ${p}% of ${n} = ${v}, then subtract.`,r,true)};
const decimal=(scale:number,lo:number,hi:number):Recipe=>r=>{const a=r.n(lo,hi),c=r.n(1,9),b=r.n(lo,Math.min(hi,a*c)),v=(a*c-b)/scale;return q('Decimal calculations',`Calculate ${num(a/scale)} × ${c} − ${num(b/scale)}.`,v,[(a-b)*c/scale,(a*c+b)/scale,a/scale*c],`Multiply before subtracting: ${num(a*c/scale)} − ${num(b/scale)} = ${num(v)}.`,r)};
const fractionCalc=(ds:number[],sub=false):Recipe=>r=>{let a=r.pick(ds),b=r.pick(ds),c=r.n(1,a-1),d=r.n(1,b-1);if(sub&&c*b<d*a){[a,b]=[b,a];[c,d]=[d,c]}let v=sub?c*b-d*a:c*b+d*a;const prompt=`Calculate ${c}/${a} ${sub?'−':'+'} ${d}/${b}. Give the answer in simplest form.`;return raw('Fraction calculations',prompt,frac(v,a*b),[frac(sub?c+d:Math.max(c-d,0),a+b),frac(v+1,a*b),frac(v+2,a*b)],`Use a common denominator: ${c*b}/${a*b} ${sub?'−':'+'} ${d*a}/${a*b} = ${frac(v,a*b)}.`)};
const algebra=(lo:number,hi:number,twosides=false):Recipe=>r=>{const x=r.n(lo,hi),a=r.n(2,13),b=r.n(2,35),c=twosides?r.n(1,a-1):0,d=(a-c)*x+b;return q('Linear equations',`Solve ${a}x + ${b} = ${c?c+'x + ':''}${d}.`,x,[x+b,x-1,x+1],`Subtract ${c?'the x terms and ':''}${b} to leave ${a-c}x = ${d-b}; divide by ${a-c}.`,r)};
const ratio=(lo:number,hi:number,partMax:number):Recipe=>r=>{let a=r.n(2,partMax),b=r.n(2,partMax),c=r.n(lo,hi),total=(a+b)*c;return q('Ratio and proportion',`A club shares ${total} points between two teams in the ratio ${a} : ${b}. How many points does the team with ${b} parts receive?`,b*c,[a*c,total/b,total-b],`Total parts = ${a+b}; one part = ${c}; ${b} parts = ${b*c}.`,r,true)};
const meanMissing=(lo:number,hi:number):Recipe=>r=>{const a=r.n(lo,hi),b=r.n(lo,hi),c=r.n(lo,hi),mean=r.n(Math.ceil((a+b+c)/4)+1,Math.ceil((a+b+c)/4)+hi),x=4*mean-a-b-c;return q('Mean and averages',`Four scores have a mean of ${mean}. Three scores are ${a}, ${b} and ${c}. Find the missing score.`,x,[mean,a+b+c,mean*3-a-b-c],`The four values total ${4*mean}; subtract the three known scores.`,r,true)};
const speed=(lo:number,hi:number):Recipe=>r=>{const t=r.n(2,12)*15,v=r.n(lo,hi),distance=v*t/60;return q('Speed, distance and time',`A cyclist travels ${num(distance)} km in ${t} minutes at a constant speed. Find their speed in km/h.`,v,[distance/t,distance*60,t*distance],`Convert ${t} minutes to ${num(t/60)} hours. Speed = distance ÷ time = ${v} km/h.`,r,true)};
const probability=(lo:number,hi:number):Recipe=>r=>{let a=r.n(lo,hi),b=r.n(lo,hi),c=r.n(lo,hi);return raw('Probability',`A bag has ${a} red, ${b} blue and ${c} green counters. A counter is chosen at random. Find the probability it is NOT blue, in simplest form.`,frac(a+c,a+b+c),[frac(b,a+b+c),frac(a,a+b+c),frac(c,a+b+c)],`There are ${a+c} non-blue counters out of ${a+b+c}.`)};
const indices=(min:number,max:number):Recipe=>r=>{let a=r.n(min,max),b=r.n(2,6),c=r.n(1,a*b-1);return q('Index laws',`Simplify (x^${a})^${b} ÷ x^${c}. What is the exponent of x?`,a*b-c,[a+b-c,a*b+c,a*b],`A power of a power multiplies exponents; division subtracts them: ${a} × ${b} − ${c}.`,r)};
const compound=(lo:number,hi:number):Recipe=>r=>{const p=r.n(2,15),a=r.n(lo,hi)*100,v=a*(1+p/100)**2;return cash('Compound change',`A savings pot contains ${money(a*100)}. It grows by ${p}% each year for two years. What is its value to the nearest penny?`,Math.round(v*100),[Math.round(a*(1+2*p/100)*100),Math.round(a*(1+p/100)*100),Math.round(a*(1-p/100)**2*100)],`Multiply by ${num(1+p/100)} twice, not by a single ${2*p}% increase.`,r)};
const ages=(y:number):Recipes=>{
 switch(y){
 case 1:return {
 fluency:[
 r=>{let a=r.n(2,18),b=r.n(1,20-a);return q('Number bonds',`Which number makes □ + ${a} = ${a+b} correct?`,b,[a,a+b,b+1],`Subtract ${a} from ${a+b}.`,r,true)},
 r=>{let a=r.n(2,19),b=r.n(1,20-a);return q('Number bonds',`${a} + □ = ${a+b}. What is the missing number?`,b,[a,a+b,b+1],`Count on from ${a} to ${a+b}.`,r,true)},
 r=>{let a=r.n(1,9),b=r.n(0,9);return q('Place value',`A number has ${a} tens and ${b} ones. What is one less than this number?`,a*10+b-1,[a*10+b,a*10+b+1,a+b],`The number is ${a*10+b}; count back one.`,r,true)},
 r=>{let x=r.n(6,20),a=r.n(1,x-1);return q('Subtraction bonds',`□ − ${a} = ${x-a}. Which number belongs in the box?`,x,[x-a,x+a,a],`Add ${a} and ${x-a} to find the starting number.`,r,true)}
 ],
 reasoning:[
 r=>{let a=r.n(3,12),b=r.n(2,Math.min(8,20-a)),c=r.n(1,a+b-1),[name,item]=things(r);return q('Addition and subtraction',`${name} has ${a} ${item}. They get ${b} more and give ${c} away. How many are left?`,a+b-c,[a+b,a+b+c,a],`Add first, then take away ${c}.`,r,true)},
 r=>{let a=r.n(2,8),b=r.n(1,10-a),[name,item]=things(r);return q('Money',`${name} buys two things costing ${a}p and ${b}p. They pay with a 10p coin. What change do they get in pence?`,10-a-b,[a+b,10-a,10-b],`Add the prices, then count back from 10p.`,r,true)},
 r=>{let d=r.pick([2,4]),b=r.n(2,5),[name,item]=things(r);return q('Sharing',`${name} has ${d*b} ${item} to share equally between ${d} children. One child gives back one. How many does that child have now?`,b-1,[b,b+1,d*b-1],`Share equally to give ${b} each, then take one away.`,r,true)},
 r=>{let a=r.n(5,18),b=r.n(1,a-1),[name,item]=things(r);return q('Comparing amounts',`${name} has ${a} ${item}. A friend has ${b}. How many more does the friend need to have the same number?`,a-b,[a+b,a,b+1],`Find the difference between ${a} and ${b}.`,r,true)},
 r=>{let d=r.pick([2,5,10]),a=r.n(0,100/d-5),k=r.n(1,3);return q('Counting patterns',`The numbers follow the same rule: ${a*d}, ${(a+1)*d}, □, ${(a+3)*d}, ${(a+4)*d}. What is the missing number?`,(a+2)*d,[(a+1)*d,(a+3)*d,(a+2)*d+1],`Count in steps of ${d}.`,r,true)}
 ],
 stretch:[
 r=>{let a=r.n(3,12),b=r.n(1,Math.min(6,18-a)),c=r.n(1,a+b-1),[name,item]=things(r);return q('Missing-number problems',`${name} had some ${item}. They got ${b} more, then lost ${c}. Now there are ${a+b-c}. How many were there at the start?`,a,[a+b,a+c,a+b-c],`Work backwards: add ${c}, then take away ${b}.`,r,true)},
 r=>{let a=r.n(1,9),b=r.n(0,9),d=r.n(1,5),[name,item]=things(r);return q('Place-value reasoning',`${name} counts ${a} full bundles of ten ${item} and ${b} loose ones. They add ${d} more loose ones. How many altogether?`,a*10+b+d,[a+b+d,a*10+b,a*10+d],`Each bundle is ten. Add all the loose ones.`,r,true)},
 r=>{let a=r.n(2,9),b=r.n(2,Math.min(a,10)),[name,item]=things(r);return q('Equal groups',`${name} makes ${a} pairs of ${item}. Then ${b} single ones are added. How many ${item} are there now?`,2*a+b,[a+b,2*(a+b),2*a],`Each pair has two, so double ${a} and add ${b}.`,r,true)}
 ]};
 case 2:return {
 fluency:[r=>{let x=r.n(31,99),d=r.n(1,Math.floor(x/10));return q('Place value',`Start at ${x}. What number is ${d} tens less?`,x-d*10,[x-d,x+d*10,x],`Take away ${d*10}.`,r,true)},addsub(11,49),addsub(11,99,true),r=>{const a=r.n(2,12),b=r.pick([2,5,10]);return q('Times tables','Work out '+a+' × '+b+'.',a*b,[a+b,a*(b+1),(a+1)*b],'Use the '+b+' times table.',r,true)}],
 reasoning:[
 r=>{let a=r.n(12,60),b=r.n(5,Math.min(25,99-a)),c=r.n(3,a+b-1),[name,item]=things(r);return q('Two-step calculation',`${name} collects ${a} ${item} on Monday and ${b} on Tuesday. They use ${c}. How many remain?`,a+b-c,[a+b,a+b+c,a-c],`Add both amounts, then subtract the number used.`,r,true)},
 r=>{let d=r.pick([2,5,10]),a=r.n(3,10),b=r.n(1,8),[name,item]=things(r);return q('Multiplication and division',`${name} fills ${a} bags with ${d} ${item} in each. Then ${b} more are found. How many altogether?`,a*d+b,[a+d+b,a*d-b,a*d],`Multiply ${a} × ${d}, then add ${b}.`,r,true)},
 r=>{let a=r.n(10,55),b=r.n(5,99-a);return q('Money',`Two snacks cost ${a}p and ${b}p. How many pence of change would you receive from £1?`,100-a-b,[a+b,100-a,100-b],`£1 is 100p. Subtract both prices.`,r,true)},
 fractionOf([2,4,3],2,12),
 r=>{let a=r.n(6,40)*2,b=r.n(5,30);return q('Measurement',`A ribbon is ${a+b} cm long. ${b} cm is cut off. The remaining ribbon is cut into two equal pieces. How long is each piece (cm)?`,a/2,[a,a+b,b],`Subtract ${b} cm, then halve the remaining length.`,r,true)},
 r=>{let h=r.n(1,11),m=r.pick([5,10,15,20,25,30,35,40,45,50,55]),d=r.pick([5,10,15,20,25]);return timeq(`A lesson starts at ${clock(h*60+m)} and lasts ${d} minutes. When does it end?`,h*60+m+d,[h*60+m+d+5,h*60+m+d-5,(h+1)*60+m],`Count forwards ${d} minutes.`)},
 table(5,35)
 ],
 stretch:[
 r=>{let d=r.pick([2,5,10]),a=r.n(3,10),b=r.n(1,d-1),[name,item]=things(r);return q('Division reasoning',`${name} has ${d*a+b} ${item}. They put ${d} in each complete bag. How many are left over?`,b,[a,a+1,d-b],`${a} full bags use ${d*a}; ${b} remain.`,r,true)},
 r=>{let a=r.n(13,69),b=r.n(4,25),c=r.n(2,10),[name,item]=things(r);return q('Missing number reasoning',`${name} had some ${item}. They gave away ${b}, then received ${c}. Now they have ${a}. How many did they have originally?`,a+b-c,[a-b+c,a+b+c,a-b-c],`Reverse the steps: subtract the received amount, then add the amount given away.`,r,true)},
 r=>{let a=r.n(5,20),b=r.n(3,15),[name,item]=things(r);return q('Multiplicative reasoning',`${name} has ${a} ${item}. A friend has twice as many. Between them, they give away ${b}. How many do they have left together?`,3*a-b,[2*a-b,3*a+b,a+b],`Together they have three lots of ${a}; subtract ${b}.`,r,true)}
 ]};
 case 3:return {
 fluency:[addsub(100,499),addsub(100,999,true),multi(12,99,3,8),divide(12,80,3,8),rounding(101,999,[10,100])],
 reasoning:[
 numberWord(35,330),fractionOf([2,3,4,5,8,10],4,40),rect(3,45),change(15,150,5),duration(5,2,24),table(20,220),
 r=>{let a=r.n(12,79),b=r.pick([3,4,8]),c=r.n(3,40),[name,item]=things(r);return q('Multiplication problems',`${name} has ${b} boxes of ${a} ${item}. They sell ${c}. How many remain?`,a*b-c,[a*b+c,a+b-c,a*b],`Multiply ${a} × ${b}, then subtract ${c}.`,r,true)},
 r=>{let x=r.n(15,95),y=r.n(2,8),z=r.n(1,y-1);return q('Interpreting remainders',`There are ${x*y+z} pupils. Each minibus has ${y} seats. How many minibuses are needed for every pupil?`,x+1,[x,x+z,x-1],`There are ${x} full buses and ${z} pupils who need one more.`,r,true)}
 ],
 stretch:[
 r=>{let a=r.n(31,90),b=r.n(10,60),c=r.n(2,4);return q('Multi-step money and measure',`A stall has ${c} packs of ${a} stickers. ${b} stickers are damaged. The remaining stickers are shared between ${c} children as evenly as possible. How many does each child receive, ignoring any leftovers?`,Math.floor((a*c-b)/c),[a-b,a,Math.ceil((a*c-b)/c)+1],`Subtract damaged stickers and divide by ${c}; round down.`,r,true)},
 r=>{let a=r.n(3,40),b=r.n(2,35),c=r.n(1,12);return q('Perimeter reasoning',`A rectangular garden is ${a} m long and ${b} m wide. A ${c} m section of its boundary is left open for a gate. How many metres of fencing are needed?`,2*(a+b)-c,[a+b-c,2*(a+b)+c,2*a+b-c],`Find the perimeter and subtract the gate width.`,r,true)},
 r=>{let a=r.n(3,9),b=r.n(2,6),c=r.n(1,a-1);return raw('Equivalent fractions',`Which fraction is equivalent to ${c}/${a} when both numerator and denominator are multiplied by ${b}?`,`${c*b}/${a*b}`,[`${c*b}/${a}`,`${c}/${a*b}`,`${c+b}/${a+b}`], 'Multiply the numerator and denominator by the same number.')}
 ]};
 case 4:return {
 fluency:[addsub(1001,9999),addsub(1001,9999,true),multi(101,999,3,12),divide(20,150,4,12),rounding(1200,9999,[10,100,1000])],
 reasoning:[numberWord(250,2500),fractionOf([3,4,5,6,8,10,12],5,100),rect(5,60,true),change(75,950,8),duration(5,4,50),table(100,1000),
 r=>{let a=r.n(10,99),b=r.n(1,9),c=r.n(1,9);return q('Decimals and place value',`Write ${a} ones, ${b} tenths and ${c} hundredths as a decimal number.`,a+b/10+c/100,[a+b/100+c/10,a+b+c/100,a+b/100+c/1000], 'Tenths are worth 0.1 and hundredths are worth 0.01.',r,true)},
 r=>{let a=r.n(11,99),b=r.n(10,99);return q('Measurement',`A craft project uses ${a} cm of tape and ${b} cm of ribbon. How many millimetres of material is that in total?`,10*(a+b),[a+b,100*(a+b),a*10+b], 'Add lengths and multiply by ten to convert centimetres to millimetres.',r,true)}
 ],
 stretch:[
 r=>{let a=r.n(100,900),b=r.n(3,12),c=r.n(20,90);return q('Inverse multiplication and division',`A factory makes ${a*b} buttons. After discarding ${c}, it packs the rest into bags of ${b}. How many complete bags can it fill?`,Math.floor((a*b-c)/b),[Math.ceil((a*b-c)/b),a,a*b-c], 'Subtract the discarded buttons and divide, rounding down to complete bags.',r,true)},
 r=>{let d=r.pick([4,5,6,8,10,12]),a=r.n(1,d-2),b=r.n(1,d-a);return raw('Fractions with the same denominator',`Add ${a}/${d} + ${b}/${d}. Give the answer in simplest form.`,frac(a+b,d),[frac(a+b,2*d),frac(a+b+1,d),frac(a+b+2,d)],'Add the numerators, keeping the denominator, then simplify.')},
 r=>{let a=r.n(4,20),b=r.n(4,20),c=r.n(2,a-1),d=r.n(2,b-1);return q('Area reasoning',`A rectangular patio measures ${a} m by ${b} m. A ${c} m by ${d} m rectangle is covered by a flowerbed. Find the uncovered area in m².`,a*b-c*d,[a*b,c*d,(a-c)*(b-d)],`Subtract the flowerbed's area from the total area.`,r,true)}
 ]};
 case 5:return {
 fluency:[multi(201,9999,12,99),divide(45,400,4,9),rounding(10000,1000000,[100,1000,10000]),fractionCalc([2,4,8]),decimal(100,110,950)],
 reasoning:[numberWord(1000,8000),fractionOf([4,5,6,8,10,12,20],8,120),rect(15,150,true),change(150,1900,15),duration(5,10,80),percent([10,20,25,40,50,75],2,12),
 r=>{let x=r.n(10,40),n=r.n(2,20),z=r.n(2,Math.min(99,x*n-1));return q('Scaling decimals',`Each bottle contains ${num(x/10)} litres. A box contains ${n} bottles, and ${num(z/10)} litres are used. How many litres remain?`,(x*n-z)/10,[x*n/10,(x+z)*n/10,x/10-z/10],`Multiply volume by the number of bottles and subtract the amount used.`,r)},
 r=>{let a=r.n(20,80),b=r.n(20,80),c=r.n(20,80);return q('Angles',`Four angles around a point are ${a}°, ${b}°, ${c}° and x°. Find x in degrees.`,360-a-b-c,[180-a-b-c,360-a-b,a+b+c], 'Angles around a point add to 360°.',r,true)}
 ],
 stretch:[
 r=>{let a=r.n(12,50),b=r.n(2,8),c=r.n(12,50),d=r.n(2,8);return q('Volume',`A cuboid container measures ${a} cm × ${b} cm × ${c} cm. A rectangular block measuring ${a} cm × ${b} cm × ${d} cm is placed inside. How much volume remains in cm³?`,a*b*(c-d),[a*b*c,a*b*d,a*(c-d)], 'Subtract the volume of the block from the capacity of the container.',r,true)},
 r=>{let a=r.n(2,8),b=r.n(2,8),d=a*b,c=r.n(1,a-1),e=r.n(1,d-1);return raw('Fractions and mixed numbers',`Calculate ${a} ${c}/${a} + ${e}/${d}. Give your answer in simplest form (improper fraction is allowed).`,frac(a*d+c*b+e,d),[frac(a*d+c+e,d),frac(a*d+c*b-e,d),frac(a*d+c*b+e+1,d)], 'Convert the mixed number to an improper fraction and use the common denominator.')},
 r=>{let a=r.n(30,80),b=r.n(20,70),c=r.n(10,45);return q('Timetable reasoning',`A journey has two bus rides lasting ${a} and ${b} minutes, with ${c} minutes waiting in between. How many minutes is the whole journey?`,a+b+c,[a+b,a+c,b+c], 'Add both journey durations and the waiting time.',r,true)}
 ]};
 case 6:return {
 fluency:[multi(111,9999,12,99),divide(15,90,12,89),rounding(100000,10000000,[1000,10000,1000000]),fractionCalc([3,4,5,6,8,10,12]),decimal(100,120,999)],
 reasoning:[fractionOf([5,6,8,10,12,15,20],10,140),ratio(6,30,8),rect(15,160,true),change(300,2500,20),percent([12,15,18,24,35,45,65],5,25),algebra(2,30),meanMissing(10,60),
 r=>{let a=r.n(4,25),b=r.n(5,30),c=r.n(2,20);return q('Area and volume',`A cube has edge length ${a} cm. A cuboid has length ${b} cm, width ${c} cm and height ${a} cm. What is the difference between their volumes in cm³?`,Math.abs(a**3-a*b*c),[a**3+a*b*c,Math.abs(a*a-b*c),Math.abs(a**3-b*c)], 'Calculate both volumes using length × width × height, then find the difference.',r,true)}
 ],
 stretch:[
 r=>{let a=r.n(2,12),b=r.n(3,9),c=r.n(1,b-1);return raw('Multiply and divide fractions',`A length of ${c}/${b} m is shared equally among ${a} children. How many metres does each child receive, in simplest form?`,frac(c,a*b),[frac(c*a,b),frac(c,a+b),frac(c+1,a*b)],`Divide the fraction by ${a}: multiply its denominator by ${a}, then simplify.`)},
 r=>{let p=r.pick([10,15,20,25,30,40]),d=r.n(5,30),v=r.n(5,24)*10;return cash('Multi-step percentages',`A coat costs ${money(v*100)}. In a sale its price is reduced by ${p}%, then a voucher deducts another £${d}. What is the final price?`,Math.round((v*(1-p/100)-d)*100),[v*(1-p/100)*100,(v-d)*100,Math.round((v*(1-p/100)+d)*100)], 'Find the percentage reduction, subtract it from the original price, then deduct the voucher.',r)},
 r=>{let a=r.n(12,40),b=r.n(2,12),c=r.n(2,9);return q('Order of operations',`Evaluate (${a} + ${b}) × ${c} − ${b}².`,(a+b)*c-b*b,[a+b*c-b*b,(a+b)*(c-b),a+b*c-b], 'Work out the brackets and square, then multiply and subtract.',r)},
 r=>{let a=r.n(5,35),b=r.n(3,25),c=r.n(2,18);return q('Coordinates & geometry',`A triangle has a base from (0, 0) to (${a}, 0), and a third vertex at (${b}, ${c}). What is the triangle's area in square units?`,a*c/2,[a*c,b*c/2,a*b/2], 'Area = half × base × perpendicular height. The perpendicular height is the y-coordinate.',r,true)}
 ]};
 case 7:return {
 fluency:[r=>{let a=r.n(-45,-5),b=r.n(3,40),c=r.n(3,12);return q('Signed numbers',`Evaluate (${a} + ${b}) × ${c}.`,(a+b)*c,[a+b*c,(b-a)*c,a-b*c], 'Evaluate the brackets first and apply the sign.',r)},fractionCalc([3,4,5,6,8,10,12,15],true),decimal(100,80,999),algebra(-12,24)],
 reasoning:[ratio(7,40,9),percent([12,17,24,35,42,65],6,40),meanMissing(10,90),speed(5,30),probability(2,15),
 r=>{let x=r.n(3,15),c=r.n(3,40),n=r.n(6,25);return q('Sequences',`A sequence has first term ${c} and common difference ${x}. What is its ${n}th term?`,c+(n-1)*x,[c+n*x,c+(n-2)*x,x*n], 'The first term is position 1, so add the common difference n−1 times.',r,true)},
 r=>{let a=r.n(20,65),b=r.n(20,65);return q('Angles and parallel lines',`Two angles of a triangle are ${a}° and ${b}°. Find the exterior angle adjacent to the third interior angle.`,a+b,[180-a-b,a-b,180-a], 'An exterior angle equals the sum of the two opposite interior angles.',r,true)},
 r=>{let a=r.n(3,20),b=r.n(3,20),h=r.n(4,25);return q('Area of trapezia',`A trapezium has parallel sides of ${a} cm and ${b} cm and perpendicular height ${h} cm. Find the area in cm².`,(a+b)*h/2,[(a+b)*h,a*b/2,a*h/2], 'Area = ½ × sum of parallel sides × height.',r,true)}
 ],
 stretch:[
 algebra(-18,28,true),r=>{let a=r.n(4,16),b=r.n(2,12),c=r.n(3,20);return q('Algebraic reasoning',`A rectangle has length (x + ${a}) cm and width (x − ${b}) cm. Its perimeter is ${2*(2*(c+b)+a-b)} cm. What is x?`,c+b,[c,c+b+a,c+a], 'Write the perimeter as 2(2x + a − b), then solve the equation.',r,true)},
 r=>{let a=r.n(3,20),b=r.n(2,12),c=r.n(2,10),d=r.n(2,10);return raw('Fraction problem solving',`A tank is ${a}/${a+b} full. After using ${c}/${c+d} of the water currently in it, what fraction of the tank remains full?`,frac(a*d,(a+b)*(c+d)),[frac(a*c,(a+b)*(c+d)),frac(d,c+d),frac(a,a+b)], 'Multiply the initial fraction by the fraction of the water that remains.')},
 r=>{let a=r.n(4,25),b=r.n(2,20),c=r.n(2,8);return q('Scale drawings',`On a scale drawing of 1 : ${c*100}, a rectangle measures ${a} cm by ${b} cm. What is its real area in m²?`,a*b*c*c,[a*b*c,a*b*c/100,a*b*c*c*100], 'Each centimetre represents the scale factor c in metres; multiply both real lengths.',r,true)}
 ]};
 case 8:return {
 fluency:[indices(2,8),algebra(-18,35,true),fractionCalc([4,6,8,10,12,15,20],true),decimal(100,200,1500)],
 reasoning:[ratio(8,60,12),meanMissing(15,100),speed(12,60),probability(3,24),
 r=>{let a=r.n(2,10),b=r.n(-12,12),x=r.n(-8,12),c=r.n(2,10);return q('Substitution',`Evaluate ${a}x² ${b<0?'−':'+'} ${Math.abs(b)}x − ${c} when x = ${x}.`,a*x*x+b*x-c,[a*x+b*x-c,a*x*x+b-c,a*x*x-b*x+c], 'Square the value of x, multiply each term, then combine.',r)},
 r=>{let a=r.n(3,15),b=r.n(3,15),c=r.n(2,12);return q('Prisms',`A triangular prism has a cross-section with base ${a*2} cm and perpendicular height ${b} cm. The prism is ${c} cm long. Find its volume in cm³.`,a*b*c,[2*a*b*c,a*b,c*a], 'Find the triangular cross-sectional area, then multiply by the prism length.',r,true)},
 r=>{let m=r.n(-8,8)||2,c=r.n(-25,25),x=r.n(-20,20);return q('Straight-line graphs',`The line y = ${m}x ${c<0?'−':'+'} ${Math.abs(c)} passes through a point with x-coordinate ${x}. Find its y-coordinate.`,m*x+c,[m*(x+c),m+x+c,m*x-c], 'Substitute x into the equation of the line.',r)},
 r=>{let a=r.n(5,25),b=r.n(5,20);return q('Percentage change',`A price rises from £${a*10} to £${num(a*10+b*a/5)}. What is the percentage increase?`,b*2,[b,b*10,b*a/5], 'Percentage change = change ÷ original × 100.',r,true)}
 ],
 stretch:[
 r=>{let a=r.n(2,15),b=r.n(2,35),c=r.n(2,12),x=r.n(-12,18);return q('Algebraic equations',`Solve ${a}(x + ${b}) = ${a*(x+b)-c} + ${c}.`,x,[x+b,x-b,x+c], 'Combine the right side then divide by the coefficient; subtract the term inside brackets.',r)},
 r=>{let a=r.n(2,12),b=r.n(2,12),c=r.n(2,20);return q('Similarity',`Two similar rectangles have corresponding lengths ${a} cm and ${a*c} cm. The small rectangle's area is ${a*b} cm². Find the larger area in cm².`,a*b*c*c,[a*b*c,a*b*c*2,a*b+c*c], 'Area increases by the square of the length scale factor.',r,true)},
 r=>{let a=r.n(2,8),b=r.n(2,8),c=r.n(2,10),d=r.n(2,10),v=a*c+b*d;return q('Weighted mean',`A class has ${a} pupils scoring ${c} points each and ${b} pupils scoring ${d} points each. Calculate the mean to 2 decimal places.`,round2(v/(a+b)),[round2((c+d)/2),v,round2(v/b)], 'Total points divided by total number of pupils gives the weighted mean.',r,true)},
 r=>{let a=r.n(2,20),b=r.n(2,20),c=r.n(2,20);return raw('Combined probability',`A bag has ${a} red and ${b} blue counters. A counter is chosen, replaced, and another chosen. Find the probability that both are red.`,frac(a*a,(a+b)**2),[frac(a,a+b),frac(a*b,(a+b)**2),frac(a*(a-1),(a+b)*(a+b-1))], 'Replacement keeps the probabilities the same. Multiply the red probability by itself.')}
 ]};
 case 9:return {
 fluency:[indices(3,12),algebra(-24,42,true),r=>{let a=r.n(10,999),p=r.n(3,8);return q('Standard form',`Write ${num(a*10**p)} in standard form. What is the power of 10?`,Math.floor(Math.log10(a*10**p)),[p,p+1,p+3],'Standard form uses a coefficient from 1 up to (not including) 10.',r,true)},fractionCalc([4,6,9,10,12,15,20],true)],
 reasoning:[
 ratio(12,80,15),compound(2,30),speed(20,100),
 r=>{let a=r.n(2,15),b=r.n(2,15),x=r.n(2,10);return q('Expanding double brackets',`Expand (${a}x + ${b})(x − ${x}). What is the coefficient of x in the simplified expression?`,b-a*x,[b+a*x,a+b-x,a*x],`The x terms are ${b}x and −${a*x}x. Combine them.`,r)},
 r=>{let m=r.n(-9,9)||2,c=r.n(-20,20),x=r.n(2,12);return q('Gradient and intercept',`A straight line passes through (0, ${c}) and (${x}, ${m*x+c}). Find its gradient.`,m,[c,m*x,c/x],'Gradient is change in y divided by change in x.',r)},
 r=>{let t=r.pick([[3,4,5],[5,12,13],[8,15,17],[7,24,25]]),f=r.n(2,18);return q('Pythagoras',`A ladder is ${t[2]*f} m long and reaches ${t[1]*f} m up a wall. How far from the wall is its foot?`,t[0]*f,[t[2]*f-t[1]*f,t[1]*f,t[0]*f+f], 'Use the difference of the squares: √(hypotenuse² − vertical²).',r,true)},
 r=>{let rad=r.n(2,30),h=r.n(2,30);return raw('Circles and volume',`A cylinder has radius ${rad} cm and height ${h} cm. Give its volume in terms of π.`,`${rad*rad*h}π cm³`,[`${2*rad*h}π cm³`,`${rad*h}π cm³`,`${rad*rad*2*h}π cm³`],'Cylinder volume = πr²h.')},
 r=>{let a=r.n(3,20),b=r.n(3,20),c=r.n(3,20);return raw('Probability without replacement',`A bag contains ${a} green and ${b} yellow balls. Two are drawn without replacement. What is the probability of two greens?`,frac(a*(a-1),(a+b)*(a+b-1)),[frac(a*a,(a+b)**2),frac(a,a+b),frac(a*b,(a+b)*(a+b-1))],'Probability of green first × probability of green second after one green has been removed.')}
 ],
 stretch:[
 r=>{let a=r.n(1,8),b=r.n(2,15),c=r.n(1,8),d=r.n(2,15),x=r.n(-10,16);const l=a+c,z=(a+c)*x+b+d;return q('Multi-step linear equations',`Solve ${a}(x + ${b}) + ${c}(x − ${d}) = ${(a+c)*x+a*b-c*d}.`,x,[x+b,x-d,z/l], 'Expand each bracket, collect like terms and isolate x.',r)},
 r=>{let a=r.n(2,18),b=r.n(2,18),c=r.n(2,15);return q('Compound measures',`Two similar cuboids have length scale factor ${c}. The smaller has dimensions ${a} cm × ${b} cm × 2 cm. Find the volume of the larger cuboid.`,2*a*b*c**3,[2*a*b*c,2*a*b*c*c,a*b*c**3], 'Volume scale factor is the cube of length scale factor.',r,true)},
 r=>{let a=r.n(2,12),b=r.n(2,12),c=r.n(2,20);return q('Reverse percentages',`An item costs £${num(a*b*(100+c)/10)} after a ${c}% increase. Find the original price (£).`,a*b*10,[a*b*(100+c)/10*(1-c/100),a*b*(100+c)/10-c,a*b*(100+c)/10], 'Divide the new price by the multiplier 1 + percentage/100.',r,true)},
 r=>{let a=r.n(3,15),b=r.n(3,15),c=r.n(2,9);return q('Linear inequalities',`Find the smallest integer x satisfying ${a}x + ${b} > ${a*c+b}.`,c+1,[c,c-1,c+2], 'Subtract b and divide by the positive coefficient. x must be strictly greater than c.',r)}
 ]};
 default:return {
 fluency:[
 r=>{let a=r.n(2,12),b=r.n(2,12);return raw('Quadratic factorisation',`Factorise x² − ${a+b}x + ${a*b}.`,`(x − ${a})(x − ${b})`,[`(x + ${a})(x + ${b})`,`(x − ${a})(x + ${b})`,`(x − ${a+b})(x + 1)`], 'The factors must multiply to the constant and add to the coefficient of x.')},
 indices(3,14),algebra(-30,50,true),
 r=>{let a=r.n(2,18),b=r.n(2,15),c=r.n(2,20);return q('Rearranging formulae',`Given F = ${a}x + ${b}, calculate x when F = ${a*c+b}.`,c,[c+b,c-1,c+1], 'Subtract the constant and divide by the coefficient.',r)}
 ],
 reasoning:[
 r=>{let a=r.n(2,15),b=r.n(2,15),x=r.n(-8,18),y=r.n(-8,18);return q('Simultaneous equations',`Solve ${a}x + y = ${a*x+y} and ${a+b}x − y = ${(a+b)*x-y}. Find x.`,x,[y,x+y,x-b], 'Add the equations to eliminate y, then divide by the combined x coefficient.',r)},
 r=>{let a=r.n(2,12),b=r.n(2,12),c=r.n(2,12);return q('Quadratic graphs',`The curve y = x² − ${2*a}x + ${a*a+b} has its minimum at x = ${a}. Find the minimum y-value.`,b,[b+a,b+a*a,b-a], 'Complete the square: (x−a)² + b. The square is zero at the minimum.',r)},
 r=>{let t=r.pick([[3,4,5],[5,12,13],[8,15,17],[7,24,25]]),f=r.n(1,20);return raw('Trigonometry',`A right-angled triangle has an angle θ opposite the ${t[0]*f} cm side. The adjacent side is ${t[1]*f} cm and the hypotenuse is ${t[2]*f} cm. Which exact value is tan θ?`,frac(t[0],t[1]),[frac(t[0],t[2]),frac(t[1],t[2]),frac(t[1],t[0])], 'Tangent is opposite ÷ adjacent.')},
 compound(5,70),
 r=>{let a=r.n(2,12),b=r.n(2,12),m=r.n(2,9),c=r.n(-12,12);return q('Gradients and perpendicular lines',`A line has gradient ${m}. Find the gradient of a line perpendicular to it, to 3 decimal places.`,round3(-1/m),[round3(1/m),-m,m], 'Perpendicular gradients multiply to −1.',r)},
 r=>{let a=r.n(5,40),b=r.n(5,40),c=r.n(5,40);return raw('Conditional probability',`A bag contains ${a} red, ${b} blue and ${c} yellow balls. A yellow ball is removed. What is the probability the next ball is red, in simplest form?`,frac(a,a+b+c-1),[frac(a,a+b+c),frac(a-1,a+b+c-1),frac(a,a+b)], 'The number of red balls is unchanged; the total has decreased by one.')},
 r=>{let a=r.n(3,25),b=r.n(2,20),c=r.n(2,20),d=r.n(2,15);return q('Density',`A rectangular block has dimensions ${a} cm × ${b} cm × ${c} cm and mass ${a*b*c*d} g. Calculate its density in g/cm³.`,d,[a*b*c,d*a*b*c,1/d], 'Density is mass ÷ volume.',r,true)},
 r=>{let a=r.n(10,90),b=r.n(10,90),c=r.n(10,90),d=r.n(10,90);return q('Grouped statistics',`A frequency table has class midpoints ${a}, ${b}, ${c}, ${d} with frequencies 2, 3, 4, 1 respectively. Estimate the mean.`,(2*a+3*b+4*c+d)/10,[(a+b+c+d)/4,(2*a+3*b+4*c+d)/4,(a+b+c+d)/10], 'Multiply each midpoint by its frequency and divide by total frequency.',r,true)}
 ],
 stretch:[
 r=>{let a=r.n(2,10),b=r.n(1,18),c=r.n(2,12);return raw('Quadratic roots',`Solve (x − ${a})(x + ${b}) = 0. Give both solutions.`,`x = ${a} or x = −${b}`,[`x = −${a} or x = ${b}`,`x = ${a} or x = ${b}`,`x = −${a} or x = −${b}`],'For a zero product, at least one factor equals zero.')},
 r=>{let a=r.n(10,90),b=r.n(2,20),c=r.n(2,15);return q('Reverse compound change',`A population grows by ${b}% each year for two years, reaching ${round2(a*100*(1+b/100)**2)}. Estimate its original population to the nearest whole number.`,a*100,[Math.round(a*100*(1+b/100)),Math.round(a*100*(1-b/100)**2),a*100+c], 'Divide the final value by the square of the growth multiplier.',r,true)},
 r=>{let a=r.n(2,12),b=r.n(2,12),c=r.n(2,8),d=r.n(2,12);return raw('Algebraic fractions',`Simplify (${a}x² + ${a*b}x) / (${a}x), assuming x ≠ 0.`,`x + ${b}`,[`x + ${a*b}`,`${a}x + ${b}`,`x² + ${b}`],'Factorise the numerator as ax(x + b), then cancel the common non-zero factor ax.')},
 r=>{let a=r.n(3,20),b=r.pick(Array.from({length:18},(_,i)=>i+3).filter(v=>v!==a)),c=r.n(2,12);return q('Simultaneous equations in context',`Adult and child tickets cost £${a} and £${b}. A group buys ${c+4} tickets and pays £${a*c+4*b}. If the prices differ, how many adult tickets did they buy?`,c,[4,c+4,c-1], 'Let the adult ticket count be x. The child count is total − x; solve the total cost equation.',r,true)},
 r=>{let a=r.n(2,15),b=r.n(2,15),c=r.n(2,15);return q('Sectors and arc lengths',`A sector of a circle has radius ${a} cm and central angle ${b*10}°. Its area is kπ cm². Find k to 2 decimal places.`,round2(a*a*b/36),[round2(a*b/18),round2(a*a*b/18),a*a], 'Sector area = central angle/360 × πr².',r,true)},
 r=>{let a=r.n(5,20),b=r.n(3,15),c=r.n(2,9);return q('Bounds and error intervals',`A rectangle's length is ${a} cm and width is ${b} cm, both rounded to the nearest centimetre. Find the upper bound for its area in cm².`,(a+0.5)*(b+0.5),[a*b,(a-0.5)*(b-0.5),(a+1)*(b+1)], 'Each measurement is less than its rounded value plus 0.5. Multiply these upper bounds.',r,true)}
 ]};
 }
};
function round2(v:number){return Number(v.toFixed(2))}function round3(v:number){return Number(v.toFixed(3))}
export const mathsRecipes=(year:number)=>ages(year);
