// The town owns the portal chain. Expedition IDs are the idempotency key.
export const regions=[
 ['Verfluchter Wald','Wurzeltitan','Schmied und Zimmermann','Kernholz','Palisade','+8 LP','fungal','#98dc80','Wurzelfächer','Unter den Wurzeln lag ein Gleis. Es führt zu den Minen.','Werkzeug'],
 ['Verlassene Minen','Erzkoloss','Bergbaumeister','Sternenerz','Schleifrad','+2 Schaden','crypt','#ffb56a','Steinschlag','Die Pumpen stehen still. Schwarzes Wasser sickert in die Sümpfe.','Grubenlampe'],
 ['Verseuchte Sümpfe','Moderherz','Alchemistin','Mondkraut','Kräutergarten','+1 % Lebensraub','flooded','#d3ea62','Sporenring','Der Nebel stammt aus einer zerbrochenen Rune im Eis.','Gegengift'],
 ['Frostgebirge','Frostwächter','Runenmeister','Eiskristall','Frostpfad','+8 Tempo','flooded','#83e7ff','Eiskreuz','Das Siegel trägt das Wappen der Kathedrale. Jemand öffnete es von innen.','Runentafel'],
 ['Gefallene Kathedrale','Siegelhüter','Gelehrte','Seelenessenz','Reliquiar','+3 % Schutz','crypt','#ffdf96','Siegelkreis','Der Rat wollte alle Portale zugleich öffnen. Der Kern zerbrach unter der Last.','Chronik'],
 ['Abgrund','Varek, König des Bruchs','Portalhüterin','Bruchsplitter','Portalanker','+4 % Krit','fungal','#dc96ff','Bruchspirale','Varek ist besiegt. Alle sechs Splitter sind wieder vereint. Aschenwacht ist frei.','Ankerstein']
].map(([name,boss,npc,material,plan,bonus,biome,color,attack,story,quest],id)=>({id,name,boss,npc,material,plan,bonus,biome,color,attack,story,quest}));
const check=(ok,message='Ungültiger Portalstand')=>{if(!ok)throw Error(message)};
export function campaign(t){
 t.atlas??={progress:t.smith?1:0,region:0,stock:regions.map(()=>0),quests:[],built:[]};
 const a=t.atlas;
 check(Number.isInteger(a.progress)&&a.progress>=0&&a.progress<=6&&Number.isInteger(a.region)&&a.region>=0&&a.region<=Math.min(a.progress,5));
 check(Array.isArray(a.stock)&&a.stock.length===6&&a.stock.every(n=>Number.isSafeInteger(n)&&n>=0));
 for(const list of [a.quests,a.built])check(Array.isArray(list)&&new Set(list).size===list.length&&list.every(i=>Number.isInteger(i)&&i>=0&&i<a.progress));
 return a;
}
export function depart(t,i=0){
 const a=campaign(t);
 check(Number.isInteger(i)&&i>=0&&i<6&&i<=a.progress,'Wegpunkt gesperrt.');
 a.region=i;
}
export function rescue(t,elite){
 const a=campaign(t),i=a.region;
 a.progress=Math.max(a.progress,i+1);a.stock[i]+=2;
 if(elite&&!a.quests.includes(i)){a.quests.push(i);a.stock[i]++;t.iron+=5}
}
export const costs=i=>regions.slice(0,i+1).map(r=>r.id===i?2:1);
export function constructPlan(t,i){
 const a=campaign(t);
 check(Number.isInteger(i)&&i>=0&&i<a.progress&&!a.built.includes(i),'Bauplan fehlt oder bereits gebaut.');
 const price=costs(i);
 check(price.every((n,j)=>a.stock[j]>=n),'Regionale Materialien fehlen.');
 price.forEach((n,j)=>a.stock[j]-=n);a.built.push(i);
}
export function applyPlans(p,built){
 for(const i of built){
  if(i===0){p.hp+=8;p.maxHp+=8}
  if(i===1)p.damage+=2;
  if(i===2)p.leech=Math.min(.5,p.leech+.01);
  if(i===3)p.speed+=8;
  if(i===4)p.guard=Math.min(.65,p.guard+.03);
  if(i===5)p.crit=Math.min(.8,p.crit+.04);
 }
}
export function prepareRegion(d,r){
 const shrine=d.rooms.find(x=>x.type==='shrine');
 if(r.id===1)shrine.type='shop';
 if(r.id===2)shrine.type='camp';
 if(r.id===3)shrine.type='trap';
 if(r.id===4)shrine.type='library';
 if(r.id===5)shrine.type='event',shrine.eventKind='trial';
 shrine.roomLabel=['SCHREIN','HÄNDLER','LAGER','FALLENHALLE','BIBLIOTHEK','PRÜFUNG'][r.id];
 for(const room of d.rooms){
  room.biome=r.biome;
  if(['crypt','fungal','flooded'].includes(room.theme))room.theme=r.biome;
  if(room.type==='boss'){room.rescue=r.npc;room.discovered=true}
  if(room.type==='elite'){room.quest=r.quest;room.discovered=true}
 }
}
export function pattern(game,e,dt){
 const r=game.region,b=e.boss;
 if(!r||b.transition>0||e.arrival>0)return;
 b.pulse=(b.pulse??2.3)-dt;
 if(b.pulse>0||b.telegraph||b.charge)return;
 b.pulse=6.5-r.id*.35;
 const p=game.player;
 const mark=(dx,dy,radius,delay=0)=>{
  const x=p.x+dx,y=p.y+dy,time=1.55+delay;
  if(game.dungeon.canMove(x,y,5))game.hazards.push({x,y,radius,time,maxTime:time,damage:12+2*r.id,color:r.color,regional:true});
 };
 if(game.dungeon.forest){
  const phase=e.hp>e.maxHp*.66?1:e.hp>e.maxHp*.33?2:3;
  if(b.roots!==phase){
   game.createEffect('text',e.x,e.y-92,['','Wurzelfächer · Weiche seitlich aus','Dornenring · Lauf durch die Lücke','Wurzelsturm · Bleib in Bewegung'][phase],r.color,2);
   b.roots=phase;
  }
  b.pulse=6-phase;
  const angle=Math.atan2(p.y-e.y,p.x-e.x);
  if(phase===2){
   for(let j=1;j<10;j++)mark(112*Math.cos(angle+j*.63),112*Math.sin(angle+j*.63),32);
   mark(0,0,39,.32);
  }else for(let j=-1;j<=1;j++)for(const dist of [76,146,216]){
   const a=angle+j*.65;
   mark(e.x-p.x+Math.cos(a)*dist,e.y-p.y+Math.sin(a)*dist,31,dist/360);
  }
  if(phase===3)mark(0,0,48,.15);
  return;
 }
 if(r.id===5&&game.journey?.kind==='boss'){
  // The boss alternates expanding rings with a rotating cross. Leave two escape lanes.
  const rage=e.hp<=e.maxHp*.35;
  b.cast=(b.cast||0)+1;
  b.pulse=rage?3.5:4.7;
  const ring=b.cast%2===1;
  for(let j=0;j<(ring?10:4);j++){
   if(ring&&j%5===b.cast%5)continue;
   const a=j*2*Math.PI/(ring?10:4)+b.cast*.35;
   for(const radius of (ring?[110]:[64,128,192]))mark(Math.cos(a)*radius,Math.sin(a)*radius,32,radius/300);
  }
  if(rage||!ring)mark(0,0,42);
  game.createEffect('text',p.x,p.y-78,ring?(rage?'Durch die Lücke!':'Bleib in der Mitte!'):'Raus aus dem Kreuz!',r.color,1.3);
  return;
 }
 mark(0,0,r.id===1?80:47);
 for(let j=0;j<[2,2,6,4,6,7][r.id];j++){
  const angle=j*Math.PI/[1,1,3,2,3,3][r.id]+(r.id===1?Math.PI/2:0);
  const radius=[98,128,150,86,180,60+j*20][r.id];
  mark(Math.cos(angle)*radius,Math.sin(angle)*radius,r.id===4?54:36,r.id===5?j*.21:r.id===2?.55:0);
 }
 game.createEffect('text',p.x,p.y-78,r.attack+' · Ausweichen',r.color,1.3);
}
