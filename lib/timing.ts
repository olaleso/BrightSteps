import type {Subject} from './bank-types';
export function questionSeconds(year:number,subject:Subject,version=3){
 if(version===1)return year<=2?60:year<=6?75:subject==='maths'?100:90;
 return [60,75,90,100,120,135,135,150,165,180,195][year-1]??120;
}
