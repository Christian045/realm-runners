import {initChronicle,checkpoint,legOf} from './odyssey.js?v=0.122.0';
import {normalizeRifts,launch,build,settle} from './endgame.js?v=0.122.0';
import {campaign,depart,rescue,constructPlan} from './campaign.js?v=0.122.0';
import {economy,produce,construct,assign} from './economy.js?v=0.122.0';
import {ITEM_BASES} from './loot.js?v=0.122.0';

export const sites=[
 {id:'chest',name:'Lagertruhe',x:119,y:160},
 {id:'portal',name:'Portalhalle',x:360,y:137},
 {id:'market',name:'Händler',x:597,y:160},
 {id:'fire',name:'Lagerfeuer',x:360,y:310},
 {id:'board',name:'Questtafel',x:587,y:353},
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
 initChronicle(t);t.atlas.step??=0;t.meal??=false;
 if(t.atlas.replay!=null&&(t.atlas.progress!==6||!Number.isInteger(t.atlas.replay)||t.atlas.replay<0||t.atlas.replay>=18))throw Error('Ungültige Chronik');
 if(![0,1,2].includes(t.atlas.step)||typeof t.meal!=='boolean')throw Error('Ungültiger Reiseplan');
 if(t.forge&&!t.smith)throw Error('Schmied fehlt');
}
export function award(t,event){
 if(t.rifts?.pending)return settle(t,event);
 const {id,rooms,boss,elite}=event;
 if(t.expedition!==id||t.cleared||rooms<t.rooms)return;
 const count=rooms-t.rooms;
 t.rooms=rooms;t.wood+=count*3;t.stone+=count*2;t.iron+=count;
 if(t.mission!=null){
  if(t.voyage&&Number.isFinite(event.elapsed)&&event.elapsed>(t.voyage.seconds||0)){
   t.atlas.playSeconds+=event.elapsed-(t.voyage.seconds||0);
   t.voyage.seconds=event.elapsed;
  }
  if(!event.returned||event.step!==t.mission)return;
  const a=t.atlas,final=t.mission===2;
  if(!t.voyage||event.leg!==t.voyage.leg)return;
  if(event.leg===5&&((final&&!boss)||(t.mission===1&&!elite)))return;
  t.cleared=true;t.wins++;
  if(!t.smith){t.smith=true;t.wood+=20;t.stone+=12;t.iron+=9}
  if(!checkpoint(t,event))return;
  if(a.replay===3*a.region+t.mission){
   if(a.replay===17)delete a.replay;
   else a.replay++;
  }
  if(a.region===a.progress)a.step=final?0:t.mission+1;
  if(final){
   rescue(t,elite||a.traced===a.region);
   t.wood+=10+5*t.levels.portal;t.stone+=6+3*t.levels.portal;t.iron+=4+2*t.levels.portal;
  }else{
   if(t.mission===1&&a.region===a.progress)a.traced=a.region;
   a.stock[a.region]++;
  }
  return;
 }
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
  const item={id:crypto.randomUUID(),baseId:b.id,kind:h.kind,slot:b.slot,name:b.name,rarity:'common',level:1,classes:b.classes,stats:{damage:3},mods:[],sockets:[],issued:true};
  h.bag.push(item);h.equipped.weapon=item.id;h.issued=true;return;
 }
 case 'plan':constructPlan(t,id);return;
 case 'rift':return launch(t,id);
 case 'monument':return build(t,id);
 case 'replay':
  if(t.atlas.progress!==6||t.atlas.replay!=null)throw Error('Chronik bereits aktiv.');
  t.atlas.replay=0;return;
 case 'errand':{
  if(!Number.isInteger(id)||id<0||id>Math.min(5,t.atlas.progress))throw Error('Quest noch gesperrt.');
  const state=t.atlas.errands[id];
  if(state===0)t.atlas.errands[id]=1;
  else if(state===2){t.atlas.errands[id]=3;t.atlas.stock[id]+=2;h.shards+=6}
  else throw Error('Quest nicht verfügbar.');
  return;
 }
 case 'patron':{
  if(![0,1,2].includes(id)||t.patrons[id]>=6)throw Error('Projekt abgeschlossen.');
  const n=t.patrons[id]+1;pay(4*n,3*n,n,40*n);t.patrons[id]=n;return;
 }
 case 'recycle':
  if(![0,2,3].includes(id))throw Error('Filter ungültig.');
  h.recycle=id;return;
 case 'meal':
  if(t.meal)throw Error('Proviant bereits gepackt.');
  pay(0,0,0,8);t.meal=true;return;
 case 'depart':{
  const mission=typeof id==='object';
  depart(t,mission?id.region:id);
  if(mission&&(![0,1,2].includes(id.step)||(id.region===t.atlas.progress&&id.step!==t.atlas.step)))throw Error('Kapitel gesperrt.');
  t.mission=mission?id.step:null;
  if(mission){
   const leg=legOf(t.atlas,id.region,id.step),mode=id.mode??0;
   if(mode!==0&&id.region>=t.atlas.progress)throw Error('Schließe zuerst die Geschichte dieser Region ab.');
   if(![0,1,2].includes(mode)||id.leg!=null&&id.leg!==leg)throw Error('Etappe gesperrt.');
   if(id.step===2&&t.atlas.choices[id.region]===null){
    if(![0,1].includes(id.choice))throw Error('Entscheide über das Schicksal der Region.');
    t.atlas.choices[id.region]=id.choice;
   }
   t.voyage={leg,mode};t.meal=false;
  }
  t.rifts.pending=null;t.expedition++;t.rooms=0;t.cleared=false;return;
 }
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
  pay(0,0,0,action==='iron'?14:10);t[action]+=(action==='iron'?2:5)+t.levels.market;return;
 default:throw Error('Unbekannte Aktion');
 }
}
