import {validateBuild} from './discipline.js';
import {slots} from './workshop.js';
const check=ok=>{if(!ok)throw Error('Ungültiger Build.')};
export function validateSets(h){
 h.sets??=[null,null,null];
 check(Array.isArray(h.sets)&&h.sets.length===3);
 for(const s of h.sets){
  if(s===null)continue;
  check(s?.build&&s.gear&&typeof s.gear==='object'&&!Array.isArray(s.gear));
  validateBuild({...h,build:s.build});
  for(const [key,item] of Object.entries(s.gear)){
   check(Object.hasOwn(slots,key)&&typeof item.id==='string'&&/^[\w-]{1,120}$/.test(item.id)&&typeof item.name==='string'&&item.name.length<120);
  }
 }
}
export function missing(h,set){
 return Object.entries(set.gear).filter(([slot,i])=>!h.bag.some(v=>v.slot===slot&&v.id===i.id)).map(([,i])=>i.name);
}
export function editSet(h,index,action){
 validateSets(h);
 check(Number.isInteger(index)&&index>=0&&index<3);
 if(action==='save'){
  const gear={};
  for(const [slot,id] of Object.entries(h.equipped))gear[slot]={id,name:h.bag.find(i=>i.id===id).name};
  h.sets[index]={build:structuredClone(h.build),gear};
 }else{
  const s=h.sets[index];check(s&&action==='load');
  if(missing(h,s).length)throw Error('Ausrüstung fehlt im Rucksack.');
  h.build=structuredClone(s.build);
  h.equipped=Object.fromEntries(Object.entries(s.gear).map(([slot,i])=>[slot,i.id]));
 }
}
