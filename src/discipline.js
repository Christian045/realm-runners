import {ITEM_BASES} from './loot.js';
import {hasLineOfSight} from './navigation.js';

export const colors=['Original','Moosgrün','Eisblau','Purpur','Glut','Silber'];
export const seals=['Ohne','Raute','Krone','Stern'];
export const inks=['#ffdc84','#91efca','#9fdcff','#deaeff','#ff9973','#dae8ed'];
export const resources={warrior:'Entschlossenheit',mage:'Mana',hunter:'Fokus',summoner:'Seelen',glasscannon:'Ladung',alchemist:'Reagenzien'};
export const runes=['Ungebunden','Echo · zweiter Impuls nach 0,6 s für 55 %, +20 Kosten','Frost · verlangsamt 3 s, −15 % Schaden','Eile · halbe Abklingzeit, −25 % Schaden'];
export const perks={
 hp:'Vitalität · +16 LP',speed:'Leichtfuß · +18 Tempo',guard:'Schutz · +5 % Abwehr',
 crit:'Präzision · +6 % Krit',leech:'Entzug · +2 % Lebensraub',power:'Kraft · +3 Schaden',
 quick:'Tempo · 8 % kürzere Angriffspause',reserve:'Vorrat · +20 Kapazität',flow:'Fluss · +3 Regeneration/s'
};
// Each path unlocks a signature technique, two permanent traits and a unique final modifier.
export const trees={
 warrior:[
 ['Wächter','Schildwall','guard','hp','18 Schild und Nahkampfwelle','Bollwerk · zusätzlich 12 Schild',160,1.3],
 ['Inquisitor','Richturteil','leech','flow','Lichtkreis heilt 3 LP je Ziel','Absolution · doppelte Heilung',205,1.6],
 ['Kriegsherr','Spalten','power','quick','Hieb im vorderen Halbkreis','Nachsetzen · 60 % mehr gegen Verwundete',190,2.5]],
 hunter:[
 ['Scharfschütze','Todesschuss','crit','power','Trifft das nächste Ziel in Blickrichtung','Henker · doppelter Schaden unter 35 % LP',490,3.8],
 ['Waldläufer','Pfeilfächer','speed','quick','Salve im vorderen Halbkreis','Rückenwind · Dash sofort bereit',370,1.85],
 ['Fallenmeister','Eisenfalle','flow','guard','Legt eine verzögerte Frostfalle ab','Widerhaken · vergiftet zusätzlich 5 s',175,2.3]],
 mage:[
 ['Pyromantie','Feuersturm','power','reserve','Flammenkreis brennt 4 s','Glutkern · 70 % mehr gegen brennende Ziele',230,1.8],
 ['Kryomantie','Blizzard','guard','flow','Kältefeld verlangsamt 5 s','Eispanzer · 5 Schild je Treffer, max. 30',265,1.35],
 ['Arkanmagie','Kettenblitz','crit','quick','Blitz trifft die drei nächsten Gegner','Leiter · bis zu sechs Ziele',410,2.2]],
 summoner:[
 ['Nekromant','Totenzug','reserve','flow','Drei Seelenwellen um deinen Diener','Legion · zwei zusätzliche Wellen',200,.85],
 ['Hexenmeister','Siegelbruch','leech','power','Fluch markiert Ziele für Diener 6 s','Verdammnis · 5 s Gift',320,1.65],
 ['Seelenbinder','Schutzpakt','hp','guard','Dieneraura gewährt 16 Schild','Seelenband · heilt zusätzlich 12 LP',240,2.1]],
 glasscannon:[
 ['Artillerist','Splitterladung','power','reserve','Explosion am nächsten Ziel','Streuladung · größerer Radius',420,2.3],
 ['Präzisionsschütze','Fernschuss','crit','speed','Trifft den entferntesten Gegner','Distanz · +80 % ab 250 px',510,3.4],
 ['Überlader','Überdruck','quick','flow','Opfert bis zu 8 LP für eine Druckwelle','Notventil · kein LP-Verlust',260,3.25]],
 alchemist:[
 ['Toxikologe','Giftwolke','leech','flow','Vergiftet Gegner für 6 s','Ätzend · doppelter Schaden gegen Vergiftete',255,1.55],
 ['Sprengmeister','Kettenbombe','power','crit','Zwei Explosionen im Abstand von 0,4 s','Zündsatz · dritte Explosion',210,1.3],
 ['Mutagenist','Lebenselixier','hp','speed','Heilt 15 LP und stößt eine Welle aus','Transmutation · zusätzlich 15 Schild',165,1.4]]
};
export const budget=h=>Math.min(9,1+Math.floor(h.xp/100));
export const rank=x=>[10,40,100].filter(n=>x>=n).length;
export const weapons=k=>ITEM_BASES.filter(b=>b.slot==='weapon'&&b.classes?.includes(k));
export const blank=()=>({color:0,seal:0,path:0,depth:[0,0,0],runes:[0,0,0]});
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
export function validateBuild(h){
 const b=h.build??=blank();h.practice??={};
 const triple=(a,max)=>Array.isArray(a)&&a.length===3&&a.every(v=>valid(v,max));
 if(!valid(b.color,5)||!valid(b.seal,3)||!valid(b.path,2)||!triple(b.depth,4)||!triple(b.runes,3)||
 b.depth.reduce((a,v)=>a+v,0)>budget(h)||b.depth.filter(v=>v===4).length>1||
 (b.depth.some(Boolean)&&!b.depth[b.path])||typeof h.practice!=='object'||Array.isArray(h.practice)||
 Object.entries(h.practice).some(([id,x])=>!weapons(h.kind).some(w=>w.id===id)||!valid(x,100)))throw Error('Ungültige Talentverteilung');
}
export function attach(p,h){
 p.build=structuredClone(h.build);p.practice={...h.practice};p.chargeMax=100;p.recovery=7;
 p.weaponHits=0;p.skillWait=0;p.impulses=[];
 p.build.depth.forEach((v,i)=>{
  for(const key of trees[p.kind][i].slice(2,2+Math.max(0,Math.min(2,v-1)))){
   switch(key){
    case 'hp':p.hp+=16;p.maxHp+=16;break;
    case 'speed':p.speed+=18;break;
    case 'guard':p.guard=Math.min(.65,p.guard+.05);break;
    case 'crit':p.crit=Math.min(.8,p.crit+.06);break;
    case 'leech':p.leech=Math.min(.5,p.leech+.02);break;
    case 'power':p.damage+=3;break;
    case 'quick':p.attackDelay*=.92;break;
    case 'reserve':p.chargeMax+=20;break;
    case 'flow':p.recovery+=3;break;
   }
  }
 });
 p.charge=p.chargeMax;p.lastWeapon=null;
}
export function practice(p){
 const id=p.equipment?.weapon?.baseId;
 if(p.build&&p.kind==="summoner")p.charge=Math.min(p.chargeMax,p.charge+8);
 if(p.practice&&id&&weapons(p.kind).some(w=>w.id===id))p.practice[id]=Math.min(100,(p.practice[id]||0)+1);
}
export function weaponHit(p,d){
 const id=p.equipment?.weapon?.baseId;
 if(p.lastWeapon!==id){p.weaponHits=0;p.lastWeapon=id}
 const r=rank(p.practice?.[id]||0);
 if(!r)return d;
 if(r>=2)p.charge=Math.min(p.chargeMax,p.charge+2);
 if(r===3&&++p.weaponHits%5===0)return d*1.55;
 return d*1.05;
}
export function technique(p){
 const i=p.build?.path;
 if(!p.build?.depth[i])return null;
 const row=trees[p.kind][i],r=p.build.runes[i];
 return {id:p.kind+i,name:row[1],reach:row[6],scale:row[7],master:p.build.depth[i]===4,r,cost:r===1?60:40};
}
function pulse(g,a){
 const p=g.player,{id,master:m,r}=a;
 let x=a.x,y=a.y,reach=a.reach;
 const dist=e=>Math.hypot(e.x-x,e.y-y);
 const targets=()=>g.enemies.filter(e=>e.hp>0&&dist(e)<=reach+e.radius&&hasLineOfSight(g.dungeon,x,y,e.x,e.y)).sort((a,b)=>dist(a)-dist(b));
 let list=targets();
 if(['warrior2','hunter0','hunter1'].includes(id))list=list.filter(e=>(e.x-x)*a.dx+(e.y-y)*a.dy>=0);
 if(id==='hunter0')list=list.slice(0,1);
 if(id==='glasscannon1')list=list.slice(-1);
 if(id==='mage2')list=list.slice(0,m?6:3);
 if(id==='glasscannon0'&&list.length){x=list[0].x;y=list[0].y;reach=m?195:115;list=targets()}
 const color=r===2?'#98efff':['#ffac69','#94e8dc','#cfadff'][p.build.path];
 // Sample positions before damage, death or knockback can move the targets.
 const cue={type:'technique',id,kind:p.kind,ownerX:p.x,ownerY:p.y,rune:r,master:m,x,y,radius:reach,
  angle:Math.atan2(a.dy,a.dx),life:.42,maxLife:.42,
  targets:list.slice(0,12).map(e=>({x:e.x,y:e.y}))};
 g.event?.('technique',cue);
 g.effects.push(cue);if(g.effects.length>110)g.effects.shift();
 for(const e of list){
  if(e.hp<=0)continue;
  let d=p.damage*a.scale;
  const fraction=e.hp/(e.maxHp||e.hp);
  if(m&&id==='hunter0'&&fraction<.35)d*=2;
  if(m&&id==='warrior2'&&fraction<1)d*=1.6;
  if(m&&id==='glasscannon1'&&dist(e)>=250)d*=1.8;
  if(m&&id==='mage0'&&e.burn>0)d*=1.7;
  if(m&&id==='alchemist0'&&e.poison>0)d*=2;
  if(id==='mage0')e.burn=Math.max(e.burn||0,4);
  if(id==='mage1'||id==='hunter2'||r===2)e.slow=Math.max(e.slow||0,id==='mage1'?5:3);
  if(id==='summoner1')e.sigilTime=6;
  if(id==='alchemist0'||m&&['hunter2','summoner1'].includes(id))e.poison=Math.max(e.poison||0,id==='alchemist0'?6:5);
  if(id==='warrior1')p.hp=Math.min(p.maxHp,p.hp+(m?6:3));
  if(id==='mage1'&&m)p.shield=Math.max(p.shield||0,Math.min(30,(p.shield||0)+5));
  if(list.length<=6)g.createEffect('ring',e.x,e.y,color,.25,26);
  g.hitEnemy(e,d,{x:(e.x-x)/(dist(e)||1),y:(e.y-y)/(dist(e)||1)},{proc:false,magic:true});
 }
}
export function cast(g){
 const p=g.player,a=p&&technique(p);
 if(!a||g.mode!=='playing'||p.hp<=0||p.skillWait>0||p.charge<a.cost||p.statuses?.stun>0)return false;
 p.charge-=a.cost;p.skillWait=a.r===3?2.5:5;
 const {id,master:m}=a;
 const at=['summoner0','summoner2'].includes(id)&&g.servant?g.servant:p;
 Object.assign(a,{x:at.x,y:at.y,dx:p.direction.x,dy:p.direction.y});
 a.scale*=a.r===2?.85:a.r===3?.75:1;
 if(id==='warrior0')p.shield=Math.max(p.shield||0,m?30:18);
 if(id==='hunter1'&&m)p.dashCooldown=0;
 if(id==='glasscannon2'&&!m)p.hp=Math.max(1,p.hp-8);
 if(id==='summoner2'){p.shield=Math.max(p.shield||0,16);if(m)p.hp=Math.min(p.maxHp,p.hp+12)}
 if(id==='alchemist2'){p.hp=Math.min(p.maxHp,p.hp+15);if(m)p.shield=Math.max(p.shield||0,15)}
 const count=id==='summoner0'?(m?5:3):id==='alchemist1'?(m?3:2):1;
 for(let i=0;i<count;i++)p.impulses.push({...a,delay:i*.4+(id==='hunter2'?.8:0)});
 if(a.r===1)p.impulses.push({...a,delay:.6,scale:a.scale*.55});
 g.playSound('ability');tickSkills(g,0);return true;
}
export function tickSkills(g,dt){
 const p=g.player;if(!p.build)return;
 p.skillWait=Math.max(0,p.skillWait-dt);p.charge=Math.min(p.chargeMax,p.charge+(p.recovery+(p.kind==="hunter"&&!p.moving?4:p.kind==="mage"&&p.skillWait===0?5:p.kind==="glasscannon"&&p.attackCooldown<=0?6:0))*dt);
 p.impulses=p.impulses.filter(a=>{a.delay-=dt;if(a.delay>0)return true;pulse(g,a);return false});
}
