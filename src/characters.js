import {editSet,validateSets} from './loadouts.js';
import {validateGear,work,slots,tiers} from './workshop.js?v=0.120.0';
import {validateBuild,attach,blank} from './discipline.js';
import {produce} from './economy.js?v=0.120.0';
import {normalizeTown,townAction,award} from './settlement.js?v=0.120.0';
import {CLASSES} from './data.js';
import {defaultProgress,normalizeProgress} from './progression.js';
import {ITEM_BASES,RARITIES,equipItem} from './loot.js?v=0.120.0';
import {AFFIXES} from './affixes.js';
import {ITEM_SETS} from './buildcraft.js';

export const KEY='realm-runners-campaign-v2';
const check=(ok,message='Ungültiger Spielstand')=>{if(!ok)throw Error(message)};
const number=n=>Number.isSafeInteger(n)&&n>=0;
export const level=h=>Math.min(100,1+Math.floor(h.xp/100));
export function validName(name){
 check(typeof name==='string'&&/^[\p{L}\p{M}\d .’'_-]{1,24}$/u.test(name.trim()),'Name mit 1–24 Buchstaben oder Zahlen eingeben.');
 return name.trim();
}
function validateBag(bag,kind,allIds){
  const items=new Map();
  for(const item of bag){
   const base=ITEM_BASES.find(b=>b.id===item.baseId);
   check(base&&item.slot===base.slot&&(kind===null||!base.classes||base.classes.includes(kind)));
   check(/^[\w-]{1,120}$/.test(item.id)&&typeof item.id==='string'&&!allIds.has(item.id));
   check(typeof item.name==='string'&&item.name.length<120&&!/[<>&"]/.test(item.name)&&number(item.level));
   check(Object.hasOwn(RARITIES,item.rarity)&&(!item.affix||Object.hasOwn(AFFIXES,item.affix))&&(!item.setId||Object.hasOwn(ITEM_SETS,item.setId)));
   check(number(item.quality??0)&&(item.quality??0)<=9);
   check(number(item.forges??0)&&Object.values(item.stats).every(Number.isFinite));
   validateGear(item);
   allIds.add(item.id);item.classes=base.classes;items.set(item.id,item);
  }
  return items;
}
function validate(p){
 normalizeTown(p.town);
 check(p.version===2&&number(p.revision)&&number(p.town.gold)&&Array.isArray(p.heroes));
 check(Array.isArray(p.stash)&&p.stash.length<=60);
 const ids=new Set();
 const allIds=new Set();
 validateBag(p.stash,null,allIds);
 for(const h of p.heroes){
  check(typeof h.id==='string'&&/^[a-z0-9-]{1,64}$/.test(h.id)&&!ids.has(h.id));ids.add(h.id);
  check(validName(h.name)===h.name&&Object.hasOwn(CLASSES,h.kind)&&h.progress.selectedClass===h.kind);
  check([0,2,3].includes(h.recycle??0));
  check(number(h.xp)&&number(h.shards)&&Array.isArray(h.bag)&&h.bag.length<=18);
  validateBuild(h);validateSets(h);h.progress=normalizeProgress(h.progress);
  check((h.target===undefined||h.target===''||Object.hasOwn(slots,h.target))&&tiers.includes(h.threshold??'common'));
  const items=validateBag(h.bag,h.kind,allIds);
  for(const [slot,id] of Object.entries(h.equipped))check(items.get(id)?.slot===slot);
 }
 check(p.active===null||ids.has(p.active));
 return p;
}
export function roster(storage,clock=Date.now){
 let raw=storage.getItem(KEY);
 const parse=s=>{check(typeof s==='string'&&s.length<2000000);return validate(JSON.parse(s))};
 let state=raw===null?{version:2,revision:0,active:null,heroes:[],stash:[],town:{stage:1,gold:0},imported:false}:parse(raw);
 function commit(change){
  const next=structuredClone(state);
  change(next);next.revision=state.revision+1;
  const data=JSON.stringify(validate(next));parse(data);
  check(storage.getItem(KEY)===raw,'Anderer Tab hat gespeichert. Bitte neu laden.');
  if(raw&&JSON.stringify({...next,revision:state.revision})===raw)return;
  if(raw)storage.setItem(KEY+'.backup',raw);
  storage.setItem(KEY,data);raw=data;state=next;
 }
 return {
  get state(){return structuredClone(state)},
  get active(){return structuredClone(state.heroes.find(h=>h.id===state.active))},
  create(name,kind,legacy,build=blank()){
   check(Object.hasOwn(CLASSES,kind));
   commit(p=>{
    if(legacy){
     check(!p.imported&&legacy.selectedClass===kind);p.imported=true;p.town.gold+=legacy.gold;
     p.legacy=normalizeProgress(legacy);
    }
    const progress=legacy?normalizeProgress(legacy):defaultProgress();
    progress.selectedClass=kind;progress.gold=0;
    p.active=crypto.randomUUID();
    p.heroes.push({id:p.active,name:validName(name),kind,build:structuredClone(build),appearance:'standard',progress,xp:0,bag:[],equipped:{},shards:0});
   });
  },
  work(id,action,revision){commit(p=>work(p,id,action,revision))},
  filters(target,threshold){commit(p=>Object.assign(p.heroes.find(h=>h.id===p.active),{target,threshold}))},
  deposit(item){commit(p=>{check(p.stash.length<60,'Lager voll.');p.stash.push(structuredClone(item))})},
  transfer(id,withdraw){
   commit(p=>{
    const h=p.heroes.find(h=>h.id===p.active);
    const [from,to]=withdraw?[p.stash,h.bag]:[h.bag,p.stash];
    const index=from.findIndex(i=>i.id===id);
    check(index>=0&&!Object.values(h.equipped).includes(id)&&!to.some(i=>i.id===id));
    check(!withdraw||!from[index].classes||from[index].classes.includes(h.kind),'Andere Klasse erforderlich.');
    check(to.length<(withdraw?18:60),'Kein Platz mehr.');
    to.push(from.splice(index,1)[0]);
   });
  },
  loadout(index,action){commit(p=>editSet(p.heroes.find(h=>h.id===p.active),index,action))},
  customize(build){commit(p=>{p.heroes.find(h=>h.id===p.active).build=structuredClone(build)})},
  select(id){commit(p=>p.active=id)},
  rename(id,name){commit(p=>p.heroes.find(h=>h.id===id).name=validName(name))},
  remove(id){commit(p=>{check(p.heroes.some(h=>h.id===id));p.heroes=p.heroes.filter(h=>h.id!==id);if(id===p.active)p.active=null})},
  restore(s){const data=parse(s);commit(p=>Object.assign(p,data))},
  backup(){return storage.getItem(KEY+'.backup')},
  town(action,id){commit(p=>townAction(p,action,id,clock()))},
  save(progress,player,reward){
   commit(p=>{
    const h=p.heroes.find(h=>h.id===p.active);
    check(h.kind===progress.selectedClass);
    if(p.town.jobs.length)produce(p.town,clock());
    if(reward)award(p.town,reward);
    p.town.gold=progress.gold;h.progress=normalizeProgress(progress);h.progress.gold=0;
    if(player){
     check(player.kind===h.kind);
     if(player.practice)h.practice=structuredClone(player.practice);
     h.bag=structuredClone(player.inventory);h.shards=player.shards||0;
     h.equipped=Object.fromEntries(Object.entries(player.equipment).filter(([,v])=>v).map(([k,v])=>[k,v.id]));
    }
    h.xp=Math.max(h.xp,h.progress.runs*25+h.progress.bossKills*75);
   });
  }
 };
}
export function restoreGear(player,h){
 player.target=h.target||'';player.threshold=h.threshold||'common';
 attach(player,h);player.inventory=structuredClone(h.bag);player.shards=h.shards;
 for(const id of Object.values(h.equipped))check(equipItem(player,player.inventory.find(i=>i.id===id)));
}
