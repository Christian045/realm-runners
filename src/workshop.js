import {RARITIES,generateItem,itemValue} from './loot.js?v=0.121.0';
import {AFFIXES} from './affixes.js';
import {ITEM_SETS} from './buildcraft.js';

export const slots={weapon:'Waffe',armor:'Rüstung',charm:'Relikt',amulet:'Amulett',ring1:'Ring I',ring2:'Ring II'};
export const tiers=Object.keys(RARITIES);
export const traits={
 damage:['Kraft',2],hp:['Vitalität',8],speed:['Wind',5],
 crit:['Präzision',.015],guard:['Wacht',.012],leech:['Blut',.006]
};
export const gems={ruby:['Rubin','damage',3],jade:['Jade','hp',14],opal:['Opal','crit',.025],onyx:['Onyx','guard',.02]};
const requireRule=(ok,msg='Ungültige Ausrüstung')=>{if(!ok)throw Error(msg)};
const pick=(array,random)=>array[Math.floor(random()*array.length)];
const keys=Object.keys(traits);
export const maxMods=i=>[0,1,3,3,3,3][tiers.indexOf(i.rarity)];
export const maxSockets=i=>[0,1,1,2,2,2][tiers.indexOf(i.rarity)];
export const maxRank=i=>Math.min(3,1+Math.floor(i.level/4));
export const format=(k,v)=>['crit','guard','leech'].includes(k)?+(v*100).toFixed(2)+' %':String(+v.toFixed(2));
export function validateGear(i){
 const mods=i.mods??[],sockets=i.sockets??[];
 for(const k of ['origin','relic'])requireRule(i[k]===undefined||Number.isInteger(i[k])&&i[k]>=0&&i[k]<6);
 requireRule(i.relic===undefined||i.slot==='weapon'&&i.origin===i.relic);
 requireRule(Array.isArray(mods)&&mods.length<=maxMods(i)&&new Set(mods.map(m=>m.key)).size===mods.length);
 for(const m of mods)requireRule(keys.includes(m.key)&&Number.isInteger(m.rank)&&m.rank>=1&&m.rank<=maxRank(i));
 requireRule(Array.isArray(sockets)&&sockets.length<=maxSockets(i)&&sockets.every(s=>s===null||typeof s==='string'&&Object.hasOwn(gems,s)));
 requireRule(i.locked===undefined||typeof i.locked==='boolean');
 requireRule(i.revision===undefined||Number.isSafeInteger(i.revision)&&i.revision>=0);
}
function change(i,k,n){
 i.stats[k]=+((i.stats[k]||0)+n).toFixed(5);
}
function mod(i,key,rank,index){
 const old=i.mods[index];
 if(old)change(i,old.key,-old.rank*traits[old.key][1]);
 change(i,key,rank*traits[key][1]);i.mods[index]={key,rank};
}
export function extras(i){
 return [...(i.mods||[]).map(m=>traits[m.key][0]+' '+['I','II','III'][m.rank-1]+' (+'+format(m.key,traits[m.key][1]*m.rank)+')'),
 ...(i.sockets||[]).map(s=>s?'◆ '+gems[s][0]:'◇ Frei')].join(' · ');
}
export function enrich(i,random){
 i.id=crypto.randomUUID();i.mods=[];i.sockets=[];
 const count=Math.min(maxMods(i),[0,1,1,2,2,3][tiers.indexOf(i.rarity)]);
 for(let j=0;j<count;j++)mod(i,pick(keys.filter(k=>!i.mods.some(m=>m.key===k)),random),1+Math.floor(random()*maxRank(i)),j);
 if(maxSockets(i)&&random()<.22)i.sockets.push(null);
 return i;
}
export function rollGear(random,level,kind,rare,boss,target){
 if(!boss||!Object.hasOwn(slots,target))return enrich(generateItem(random,level,kind,rare,boss),random);
 return enrich(generateItem(random,level,kind,true,true,target),random);
}
export function recipes(i){
 const list=[],mods=i.mods||[],holes=i.sockets||[];
 const add=(id,label,stage,gold,iron,shards,apply)=>list.push({id,label,stage,gold,iron,shards,apply});
 if(i.rarity==='common'||i.rarity==='uncommon')add('rare','Veredeln → Selten · neue Affixplätze',1,35,3,2,w=>{w.rarity='rare'});
 if(mods.length<maxMods(i))for(const k of keys.filter(k=>!mods.some(m=>m.key===k)))
  add('add-'+k,traits[k][0]+' I · +'+format(k,traits[k][1]),1,20,2,1,w=>mod(w,k,1,w.mods.length));
 mods.forEach(({key,rank},j)=>{
  const choices=keys.filter(k=>!mods.some(m=>m.key===k));
  add('roll-'+j,traits[key][0]+' ersetzen → '+choices.map(k=>traits[k][0]).join(' / ')+' · Rang 1–'+maxRank(i),2,18,0,2,(w,r)=>mod(w,pick(choices,r),1+Math.floor(r()*maxRank(i)),j));
  if(rank<maxRank(i))add('rank-'+j,traits[key][0]+' auf Rang '+(rank+1),3,30,3,3,w=>mod(w,key,rank+1,j));
 });
 if(holes.length<maxSockets(i))add('drill','Sockel bohren',2,25,4,2,w=>w.sockets.push(null));
 holes.forEach((s,j)=>{
  if(s){
   const [label,k,n]=gems[s];
   add('clear-'+j,label+' entfernen → Stein geht verloren',2,5,0,0,w=>{change(w,k,-n);w.sockets[j]=null});
  }else for(const [id,[label,k,n]] of Object.entries(gems))
   add('gem-'+j+'-'+id,'Sockel '+(j+1)+' · '+label+' +'+format(k,n)+' '+traits[k][0],2,10,1,2,w=>{change(w,k,n);w.sockets[j]=id});
 });
 if(tiers.indexOf(i.rarity)>=2){
  for(const id of ['burn','poison','frost','shield','execute','critHeal'])if(i.affix!==id)
   add('effect-'+id,'Effekt ersetzen → '+AFFIXES[id].name+' · '+AFFIXES[id].description,3,60,5,6,w=>w.affix=id);
  for(const [id,set] of Object.entries(ITEM_SETS))if(i.setId!==id)
   add('set-'+id,'Set wechseln → '+set.name+' · '+set.description,4,90,8,8,w=>{
    const prefix=ITEM_SETS[w.setId]?.name+' · ';
    if(w.setId&&w.name.startsWith(prefix))w.name=set.name+' · '+w.name.slice(prefix.length);
    w.setId=id;
   });
 }
 if(i.rarity==='legendary')add('ascend','Mythisch · Raumschild und +20 LP',5,240,20,20,w=>{w.rarity='mythic';change(w,'hp',20)});
 return list;
}
export function work(p,id,action,revision,random=Math.random){
 const h=p.heroes.find(v=>v.id===p.active),i=h.bag.find(v=>v.id===id),t=p.town;
 requireRule(i&&(i.revision||0)===revision,'Gegenstand wurde geändert.');
 const worn=h.equipped[i.slot]===id;
 if(action==='equip'){h.equipped[i.slot]=id;return}
 if(action==='remove'&&worn){delete h.equipped[i.slot];return}

 if(action==='lock'){i.revision=revision+1;i.locked=!i.locked;return}
 requireRule(!i.locked,'Zuerst entsperren.');
 if(action==='sell'||action==='break'){
  requireRule(!worn,'Zuerst ablegen.');
  const v=itemValue(i);
  if(action==='sell')t.gold+=v.gold;else h.shards+=v.shards;
  h.bag.splice(h.bag.indexOf(i),1);return;
 }
 const r=recipes(i).find(v=>v.id===action);
 requireRule(r&&t.forge&&t.stage>=r.stage,'Ausbaustufe fehlt.');
 requireRule(t.gold>=r.gold&&t.iron>=r.iron&&h.shards>=r.shards,'Material fehlt.');
 i.revision=revision+1;t.gold-=r.gold;t.iron-=r.iron;h.shards-=r.shards;
 i.mods??=[];i.sockets??=[];r.apply(i,random);
}
