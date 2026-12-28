import {normalizeRifts,launch,build,settle} from './endgame.js';
import {campaign,depart,rescue,constructPlan} from './campaign.js';
import {economy,produce,construct,assign} from './economy.js';
import {ITEM_BASES} from './loot.js';

export const sites=[
 {id:'chest',name:'Lagertruhe',x:119,y:160},
 {id:'portal',name:'Waldportal',x:360,y:137},
 {id:'market',name:'Händler',x:597,y:160},
 {id:'fire',name:'Lagerfeuer',x:360,y:310},
 {id:'forge',name:'Schmiede',x:587,y:353},
 {id:'hall',name:'Rathaus',x:125,y:353}
];
export function walkable(x,y){
 return x>=48&&y>=125&&x<=672&&y<=415&&!sites.some(s=>Math.abs(x-s.x)<(s.id==='fire'?29:54)&&y>s.y-54&&y<s.y+10);
}
export function normalizeTown(t){
 for(const k of ['wood','stone','iron','expedition','rooms']){
  t[k]??=0;
  if(!Number.isSafeInteger(t[k])||t[k]<0)throw Error('Ungültiger Stadtbestand');
 }
 for(const k of ['smith','forge','cleared']){
  t[k]??=false;
  if(typeof t[k]!=='boolean')throw Error('Ungültiger Ausbau');
 }
 economy(t);campaign(t);normalizeRifts(t);
 if(t.forge&&!t.smith)throw Error('Schmied fehlt');
}
export function award(t,event){
 if(t.rifts?.pending)return settle(t,event);
 const {id,rooms,boss,elite}=event;
 if(t.expedition!==id||t.cleared||rooms<t.rooms)return;
 const count=rooms-t.rooms;
 t.rooms=rooms;t.wood+=count*3;t.stone+=count*2;t.iron+=count;
 if(boss){
  rescue(t,elite);t.cleared=true;t.smith=true;t.wins++;
  t.wood+=5*t.levels.portal;t.stone+=3*t.levels.portal;t.iron+=2*t.levels.portal;
  t.wood+=20;t.stone+=12;t.iron+=9;
 }
}
export function townAction(profile,action,id,now=Date.now()){
 const t=profile.town,h=profile.heroes.find(v=>v.id===profile.active);
 normalizeTown(t);produce(t,now);
 if(!h)throw Error('Held fehlt');
 function pay(wood,stone,iron,gold){
  if(t.wood<wood||t.stone<stone||t.iron<iron||t.gold<gold)throw Error('Noch nicht genug Vorräte.');
  t.wood-=wood;t.stone-=stone;t.iron-=iron;t.gold-=gold;
 }
 switch(action){
 case 'tick':return;
 case 'construct':return construct(t,id,pay);
 case 'assign':return assign(t,id);
 case 'visit':{
  if(h.issued)return;
  const weapon=h.bag.find(i=>i.slot==='weapon');
  if(weapon){h.equipped.weapon??=weapon.id;h.issued=true;return}
  if(h.bag.length>=18)return;
  const b=ITEM_BASES.find(i=>i.slot==='weapon'&&i.classes?.includes(h.kind));
  const item={id:crypto.randomUUID(),baseId:b.id,kind:h.kind,slot:b.slot,name:b.name,rarity:'common',level:1,classes:b.classes,stats:{damage:3}};
  h.bag.push(item);h.equipped.weapon=item.id;h.issued=true;return;
 }
 case 'plan':constructPlan(t,id);return;
 case 'rift':return launch(t,id);
 case 'monument':return build(t,id);
 case 'depart':depart(t,id);t.rifts.pending=null;t.expedition++;t.rooms=0;t.cleared=false;return;
 case 'build':
  if(!t.smith||t.forge)throw Error('Bau nicht verfügbar.');
  pay(20,12,4,0);t.forge=true;return;
 case 'sharpen':{
  const w=h.bag.find(i=>i.id===id&&i.slot==='weapon');
  if(!t.forge||!w||w.locked||(w.quality||0)>=3+t.levels.forge)throw Error('Verbesserung nicht verfügbar.');
  pay(0,0,3,15);w.revision=(w.revision||0)+1;w.quality=(w.quality||0)+1;w.stats.damage=(w.stats.damage||0)+2;return;
 }
 case 'equip':{
  const w=h.bag.find(i=>i.id===id&&i.slot==='weapon');
  if(!w)throw Error('Waffe fehlt');
  h.equipped.weapon=w.id;return;
 }
 case 'wood':case 'stone':case 'iron':
  pay(0,0,0,10);t[action]+=(action==='iron'?2:5)+t.levels.market;return;
 default:throw Error('Unbekannte Aktion');
 }
}
