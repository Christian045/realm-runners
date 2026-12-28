import {regions,depart} from './campaign.js?v=0.122.0';
import {CLASSES} from './data.js';
export const goals=['Bossprüfung','Kopfgeld','Expedition','Stadtverteidigung'];
export const tasks=['Besiege den Gebietsboss','Räume die Elitekammer','Räume drei Kampf-, Elite- oder Bosskammern','Verteidige den Vorposten in der Elitekammer gegen drei Wellen'];
export const modifiers=[
 ['Panzerung · +25 % LP','hp',2],['Titanen · Elite und Boss +45 % LP','hp',2],
 ['Zorn · +15 % Schaden','attack',2],['Jagd · +12 % Tempo','attack',1]
];
export const works=[
 ['Handelsviertel',12,'+4 Eisen pro Sieg'],['Werkviertel',16,'+1 regionales Material pro Sieg'],
 ['Säule der Wacht',25,'Goldene Portalsäulen'],['Sternentor',40,'Sternenkranz über dem Portal']
];
const check=(v,m='Ungültiger Portalstand')=>{if(!v)throw Error(m)};
const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function validate(q,limit=12){
 check(q&&int(q.region,5)&&int(q.goal,3)&&int(q.rank,limit)&&q.rank>0&&int(q.reward,1),'Rang oder Ziel gesperrt.');
 check(Array.isArray(q.mods)&&q.mods.length<=2&&q.mods.every(i=>int(i,3))&&new Set(q.mods.map(i=>modifiers[i][1])).size===q.mods.length,'Nur eine Wahl pro Gruppe.');
 check(!(q.mods.includes(0)&&q.mods.includes(2)),'Panzerung und Zorn schließen sich aus.');
}
export function normalizeRifts(t){
 const a=t.rifts??={rank:1,fame:0,wins:0,works:[],log:[],best:regions.map(()=>0),goals:goals.map(()=>0),pending:null};
 check(int(a.rank,12)&&a.rank&&int(a.fame)&&int(a.wins));
 for(const [list,n] of [[a.best,6],[a.goals,4]])check(Array.isArray(list)&&list.length===n&&list.every(x=>int(x)));
 check(Array.isArray(a.works)&&a.works.every(i=>int(i,3))&&new Set(a.works).size===a.works.length);
 check(Array.isArray(a.log)&&a.log.length<=30);
 for(const l of a.log){
  validate(l);check(Object.hasOwn(CLASSES,l.kind)&&typeof l.win==='boolean'&&[l.seconds,l.fame,l.drops,l.legendary,l.iron,l.stock].every(n=>int(n)));
 }
 if(a.pending)validate(a.pending,a.rank);
 return a;
}
export function payout(q,works=[]){
 validate(q);
 const risk=q.rank+[2,0,2,1][q.goal]+q.mods.reduce((s,i)=>s+modifiers[i][2],0);
 return {fame:risk+2,iron:(q.reward?4+risk*2:0)+(works.includes(0)?4:0),
  stock:(q.reward?0:1+Math.floor(risk/3))+(works.includes(1)?1:0),bonus:1+Math.floor(risk/7)};
}
export function launch(t,q){
 check(t.atlas.progress===6,'Stabilisiere zuerst den Bruch.');
 validate(q,t.rifts.rank);depart(t,q.region);
 t.expedition++;t.rooms=0;t.cleared=false;t.rifts.pending=structuredClone(q);
}
export function build(t,i){
 const a=t.rifts;
 check(t.atlas.progress===6&&int(i,3)&&!a.works.includes(i)&&a.fame>=works[i][1],'Ruhm fehlt oder bereits gebaut.');
 a.fame-=works[i][1];a.works.push(i);
}
export function settle(t,event){
 const a=t.rifts,q=a.pending;
 if(!q||t.cleared||event.id!==t.expedition||!event.result)return;
 const {win,kind,drops,legendary,seconds,done}=event.result;
 check(!win||done,'Auftrag offen.');
 const {fame,iron,stock}=win?payout(q,a.works):{fame:0,iron:0,stock:0};
 if(win){
  a.wins++;a.goals[q.goal]++;a.fame+=fame;t.iron+=iron;t.atlas.stock[q.region]+=stock;
  a.best[q.region]=Math.max(a.best[q.region],q.rank);
  a.rank=Math.min(12,Math.max(a.rank,q.rank+1));
 }
 a.log.unshift({...q,win,kind,drops,legendary,seconds,fame,iron,stock});a.log.length=Math.min(30,a.log.length);
 a.pending=null;t.cleared=true;
}
export function begin(q){
 if(!q)return null;
 validate(q);
 return {...q,need:[1,1,3,3][q.goal],count:0,drops:0,legendary:0,done:false};
}
export function tune(q,e){
 if(!q)return;
 const tough=q.mods.includes(1)&&(e.elite||e.type==='boss');
 e.hp=e.maxHp=Math.round(e.maxHp*(1+.07*(q.rank-1)+(tough?.45:q.mods.includes(0)?.25:0)));
 e.damage*=1+.025*(q.rank-1)+(q.mods.includes(2)?.15:0);
 if(q.mods.includes(3))e.speed*=1.12;
}
export function advance(g,room){
 const q=g.rift;
 if(!q||q.done)return false;
 const elite=room.type==='elite';
 if(![room.type==='boss',elite,['combat','elite','boss'].includes(room.type),elite][q.goal])return false;
 q.count++;
 if(q.goal===3&&q.count<3){
  room.reinforcements=q.count+2;room.waveTimer=2;room.waveWarned=false;
  g.createEffect('text',room.cx,room.cy-75,'Welle '+(q.count+1)+' / 3','#ffcc87',1.8);
  return true;
 }
 if(q.count===q.need){
  q.done=true;
  const n=payout(q).bonus;
  for(let i=0;i<n;i++)g.dropGear(room.cx-38+i*30,room.cy+38,true,i>0);
  g.exitPortal={x:room.cx,y:room.cy,arming:1.1,ready:false};
  g.createEffect('text',room.cx,room.cy-108,'Ziel erreicht · Rückportal','#b4ffe1',3);
  g.playSound('portal');
 }
 return false;
}
export function result(g){
 const q=g.rift;
 return q&&['victory','dead'].includes(g.mode)?{win:g.mode==='victory',kind:g.player.kind,done:q.done,
  seconds:Math.ceil(g.time),drops:q.drops,legendary:q.legendary}:null;
}
export function rewardText(q,built){
 const v=payout(q,built);
 return [v.fame+' Ruhm',v.iron&&v.iron+' Eisen',v.stock&&v.stock+' '+regions[q.region].material].filter(Boolean).join(' · ');
}
