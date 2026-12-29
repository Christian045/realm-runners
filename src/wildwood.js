import {TILE} from './data.js';
import {ROOM_W as W,ROOM_H as H,seeded} from './dungeon.js';

// Stable landmarks let players learn the forest, even when the encampments move.
const sites=[
 [0,4,'Aschenwacht'],[0,3,'Stadttor'],[1,3,'Waldlichtung'],[1,2,'Holzfällerlager'],
 [2,3,'Wolfswald'],[2,4,'Wolfshöhle'],[3,4,'Fenjas Versteck'],[2,2,'Alte Ruinen'],
 [0,2,'Harzquelle'],[0,1,'Sägemühle'],[1,1,'Karrenfurt'],[2,1,'Köhlerei'],
 [3,1,'Dornwall'],[3,2,'Ahnenhain'],[3,3,'Wagenbruch'],[4,3,'Mondbrunnen'],
 [4,2,'Verdorbener Hain'],[4,1,'Herzbaum'],[1,0,'Schmugglerloch'],[2,0,'Wanderlager'],
 [3,0,'Waldschrein'],[4,0,'Minenschacht'],[0,0,'Felsgrotte'],[1,4,'Fuchsbau']
];
// Each leg begins at the last unlocked waypoint. Only named objectives are mandatory.
const story=[
 [0,'Borin in Gefahr','Halte die Angreifer am Tor auf. Folge den Spuren und befreie Borin.',1,2,3],
 [3,'Die vermissten Holzfäller','Borin hört Hilferufe. Rette seine Leute an der Quelle und der Mühle.',8,9],
 [9,'Die gestohlene Glut','Bewache die Furt. Bring die Glut über das Lager bis zum Tor.',10,3,1],
 [1,'Heulen im Süden','Vertreibe das Rudel bei der Lichtung und finde seinen Bau.',2,23,4],
 [4,'Das Zeichen im Stein','Säubere die Ruinen und entzünde die beiden alten Siegel.',7,3,10],
 [10,'Stimmen im Holz','Befreie die Fuhrleute. Einer kennt den Wagen mit Borins Hammer.',9,8,3,2],
 [2,'Eine verlorene Ladung','Folge der Wagenspur durch den Wolfswald. Halte die Räuber auf.',4,14,15],
 [15,'Das Gift im Brunnen','Verteidige den Brunnen und den Ahnenhain gegen die Sporenwache.',14,13],
 [13,'Eine Spur aus Ruß','Jage die Hauptleute zu den Ruinen und zur Furt.',7,3,10],
 [10,'Der falsche Weg','Sichere die Mühle und folge den schwarzen Spuren bis zur Lichtung.',9,8,1,2],
 [2,'Die letzte Karawane','Rette die Händler und finde den Eingang zur Köhlerei.',4,7,3,10],
 [10,'Der gestohlene Hammer','Säubere die Ruinen. Besiege die Moorklaue bei der Köhlerei.',3,7,11],
 [11,'Der eiserne Dorn','Schütze Borin, während er mit dem Hammer den Dornwall öffnet.',12,13],
 [13,'Stumme Ahnen','Befreie die Wächter und lies die Schrift am Mondbrunnen.',14,15,16],
 [16,'Vareks Siegel','Vareks Zeichen nährt den Fluch. Löse die Siegel bis zu den Ruinen.',13,12,11,7],
 [7,'Der letzte Zimmermann','Befreie den Zimmermann und seine Lehrlinge aus den Wurzeln.',4,14,15],
 [15,'Der schwarze Saft','Schalte Vareks Hauptleute aus und erreiche den verdorbenen Hain.',14,13,16],
 [16,'Das Herz des Waldes','Löse den Bann am Ahnenhain und am Dornwall. Besiege den Wurzeltitan.',13,12,17]
];
const tasks=['rescue','rescue','guard','hunt','seal','rescue','patrol','guard','hunt','patrol','rescue','warden','guard','rescue','seal','rescue','hunt','boss'];
export function forestChapter(m){
 const n=m.step*6+m.leg,[start,title,storyText,...targets]=story[n],kind=tasks[n];
 return {...m,n,start,title,story:storyText,kind,targets,size:sites.length,need:targets.length,marks:0,
  place:sites[targets.at(-1)][2],zone:zones[m.step],goal:targets.map(id=>sites[id][2]).join(n?' · ':' → ')};
}
export function forestTarget(g){
 return g.journey.targets.map(i=>g.dungeon.rooms[i]).find(r=>!r.cleared);
}
export const zones=['Grünwacht','Die Ascheschlucht','Nachtwurz'];
// Landmarks in tile coordinates. The three valleys have independent silhouettes and links.
const maps=[
 [[12,79],[14,63],[34,65],[37,44],[59,60],[76,77],[96,74],[55,38],[17,40],[12,21],[31,22],[51,14],[74,17],[73,35],[78,53],[103,57],[101,37],[98,23],[29,7],[64,7],[86,9],[98,6],[9,7],[48,78]],
 [[9,56],[20,41],[15,72],[46,38],[34,69],[17,9],[35,10],[65,43],[10,25],[31,26],[52,19],[75,11],[92,23],[83,50],[55,76],[75,68],[101,61],[108,27],[106,78],[65,26],[101,43],[108,9],[87,78],[41,52]],
 [[21,17],[8,39],[17,60],[39,16],[39,68],[9,76],[26,80],[37,43],[23,31],[56,7],[61,22],[81,9],[82,32],[63,46],[60,76],[90,69],[108,48],[102,23],[46,56],[75,59],[94,48],[102,6],[48,32],[108,77]]
];
const routesByZone=[
 [[0,1,2,3,7,13,16,17],[2,4,7,11,12,13,14,4,5,6],[1,8,9,10,3],[8,3],[10,11,19,20,12],[10,18,22],[14,15,16],[2,23,5],[1,3],[3,4],[12,17],[6,15]],
 [[2,0,1,8,5,6,9,1,23,4,2],[4,14,15,13,7,23],[14,7,3,10,9,3,1],[10,19,11,12,17,20,13,12],[19,7],[15,22,18,16,15],[16,20],[23,3],[19,12]],
 [[11,10,3,0,8,7,18,4,14,15,16,17,12,11],[0,1,2,5,6,4,2],[1,8,3,9,10,22,7,2],[10,12,13,22],[13,7],[13,19,14],[12,20,16],[19,20],[15,23],[19,15],[3,22]]
];
function landscape(seed,m){
 const width=120,height=88,tiles=new Uint8Array(width*height).fill(1),tracks=[],zone=m.step;
 const random=seeded(seed),coords=maps[zone];
 const rooms=coords.map(([x,y],id)=>({
  id,gx:(x+.5)/W-.5,gy:(y+.5)/H-.5,cx:(x+.5)*TILE,cy:(y+.5)*TILE,links:[],roomLabel:sites[id][2],
  type:({0:'start',5:'elite',6:'treasure',18:'secret',19:'camp',20:'shrine',21:'start',22:'secret'})[id]||'combat',
  theme:'fungal',biome:'fungal',encounterTier:Math.min(3,Math.floor(m.n/5)),discovered:![6,18,22,21].includes(id),
  encounterStyle:['mixed','ambush','ranged','fortified','arcane'][Math.floor(random()*5)]
 }));
 const owner=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let best=Infinity;
  for(let id=0;id<coords.length;id++){
   if(id===21&&m.n!==17)continue;
   const [u,v]=coords[id],dist=(x-u)**2+(y-v)**2;
   if(dist<best){owner[y*width+x]=id;best=dist}
  }
 }
 const roomAt=(x,y)=>rooms[owner[Math.floor(y/TILE)*width+Math.floor(x/TILE)]];
 function carve(u,v,w,h,phase){
  for(let y=Math.max(2,Math.floor(v-h*1.3));y<=Math.min(height-3,v+h*1.3);y++)
   for(let x=Math.max(2,Math.floor(u-w*1.3));x<=Math.min(width-3,u+w*1.3);x++){
    const dx=x-u,dy=y-v,a=Math.atan2(dy,dx);
    if(Math.hypot(dx/w,dy/h)<1+.12*Math.sin(a*3+phase)+.08*Math.cos(a*5-phase))tiles[y*width+x]=0;
   }
 }
 for(const [id,[x,y]] of coords.entries()){
  if(id===21&&m.n!==17)continue;
  const wide=[2,3,4,7,13,14,15,16,17].includes(id);
  carve(x,y,wide?12:8,wide?9:7,id+zone);
 }
 const roads=routesByZone[zone].slice();
 if(m.n===17)roads.push([17,21]);
 for(const route of roads)for(let k=1;k<route.length;k++){
  const a=route[k-1],b=route[k],r=rooms[a],s=rooms[b];
  if(r.links.includes(b))continue;
  r.links.push(b);s.links.push(a);
  const points=[],dx=s.cx-r.cx,dy=s.cy-r.cy,len=Math.hypot(dx,dy);
  for(let j=0;j<=60;j++){
   const t=j/60,bend=(b===21?0:Math.sin(t*Math.PI)*Math.sin((a+b)*71)*145+Math.sin(t*Math.PI*2)*36);
   const x=r.cx+t*dx-bend*dy/len,y=r.cy+t*dy+bend*dx/len;
   points.push({x,y});
   if(j%2===0)carve(x/TILE-.5,y/TILE-.5,zone===1?4:5,3.8+Math.sin(t*6+a),a);
  }
  tracks.push({a,b,points});
 }
 return {rooms,tiles,roomAt,width,height,tracks,random,zone};
}
export function woodland(seed,m,previous){
 const {rooms,tiles,roomAt,width,height,tracks,random,zone}=landscape(seed,m);
 const start=rooms[m.start];
 start.type='start';start.visited=start.cleared=true;
 const required=new Set(m.targets);
 for(const r of rooms){
  r.main=required.has(r.id);
  if(r.main){
   if(m.kind==='boss'&&r.id===17)r.type='boss';
   else if(m.kind==='warden'&&r.id===11){r.type='elite';r.champion='Die Moorklaue'}
   else if(!m.n)r.task=r.id===3?'rescue':null;
   else r.task=m.kind==='warden'?'hunt':m.kind==='boss'?'seal':m.kind==='patrol'?null:m.kind;
  }else if(r.type==='combat'){
   r.type='meadow';
  }
 }
 const optional=rooms.filter(r=>r.type==='meadow'&&r.id!==17);
 const event=optional[Math.floor(random()*optional.length)];
 event.type='event';event.eventKind=random()<.5?'trial':'forge';
 const spring=optional.find(r=>r!==event&&![4,7,14].includes(r.id));
 spring.type='combat';spring.spring=true;
 if(m.n>0&&random()<.25){
  const rare=optional.find(r=>r.type==='meadow'&&r.id!==4);
  rare.type='combat';rare.hoard=true;rare.champion='Harzschreck';
 }
 rooms[5].hoard=true;rooms[5].champion='Graufang';

 const carry=previous?.forest&&previous.zone===zone&&previous.leg+1===m.leg;
 if(carry){
  for(const r of rooms){
   const old=previous.rooms[r.id];
   if(r.main||r.type==='start'||r.id===21)continue;
   if(old.cleared&&old.type!=='meadow'||old.pack?.every(e=>e.hp<=0)){
    r.cleared=r.visited=r.discovered=true;
    r.type=old.type==='treasure'?'treasure':'meadow';
    r.spent=true;
   }else if(!old.main&&old.type!=='start'){
    for(const key of ['type','spring','hoard','champion','eventKind','discovered','pack'])r[key]=old[key];
   }
  }
 }
 const last=carry&&previous.camp;
 const resume=last&&!rooms[last.id].main;
 return {forest:true,leg:m.leg,terrain:carry&&m.n!==17?previous.terrain:null,tutorial:m.n===0,zone,tracks,seed,random,width,height,tiles,rooms,roomAt,bossId:17,columns:8,rows:8,doors:new Set(),gates:[],
  start:resume?{x:last.x,y:last.y}:{x:start.cx,y:start.cy},  tileAt(x,y){return x<0||y<0||x>=width||y>=height?1:tiles[y*width+x]},
  isBlocked(x,y,seal=false){
   return (!this.mineOpen&&roomAt(x,y)?.id===21)||!!this.tileAt(Math.floor(x/TILE),Math.floor(y/TILE));
  },
  canMove(x,y,r=13,seal=false){
   for(const a of [-.72,.72])for(const b of [-.72,.72])if(this.isBlocked(x+a*r,y+b*r,seal))return false;
   return true;
  }
 };
}

export function available(g,r){
 if(!r.main)return true;
 if(g.dungeon.tutorial)return forestTarget(g)===r;
 return !['boss','elite'].includes(r.type)||g.journey.targets.every(i=>i===r.id||g.dungeon.rooms[i].cleared);
}
export function forestEntry(g,r){
 const d=g.dungeon;
 if(!available(g,r))return false;
 const range=Math.hypot(g.player.x-r.cx,g.player.y-r.cy);
 if(range>(r.pack?440:112))return false;
 if(r.type==='meadow'){r.visited=r.cleared=true;return false}
 if(r.pack)d.arena=r;
 return true;
}
// Pre-place every pack, including optional guards. Activation only hands existing actors to combat AI.
export function populate(g){
 const d=g.dungeon;
 for(const r of d.rooms){
  if(r.spent||r.pack||!['combat','elite','boss','meadow'].includes(r.type))continue;
  if(r.type==='meadow'&&[1,8,17].includes(r.id))continue;
  const progress=g.clearCount;
  if(!d.forest)g.clearCount=Math.min(g.journey.need,r.type==='boss'?g.journey.need:r.encounterTier||0);
  g.spawnRoom(r);
  g.clearCount=progress;
  r.pack=g.enemies.splice(0);
  for(const e of r.pack){e.postX=e.x;e.postY=e.y}
 }
 g.effects.length=0;
}
export function wilderness(g,dt){
 const d=g.dungeon,p=g.player;
 for(const r of d.rooms){
  if(!r.pack)continue;
  const distance=Math.hypot(p.x-r.cx,p.y-r.cy);
  if(!r.awake){
   for(const e of r.pack)if(e.type!=='boss'&&e.hp>0){
    const t=g.time*.7+e.spawnIndex*2;
    const tx=e.postX+Math.cos(t)*38,ty=e.postY+Math.sin(t)*25;
    const stride=Math.min(1,dt*95/Math.max(1,Math.hypot(tx-e.x,ty-e.y)));
    const x=e.x+(tx-e.x)*stride,y=e.y+(ty-e.y)*stride;
    if(d.canMove(x,y,e.radius)){e.x=x;e.y=y}
    e.gaze={x:-Math.sin(t),y:Math.cos(t)};e.moving=true;
   }
   if(distance<420&&available(g,r))wake(g,r);
  }else if(distance>790&&r.type!=='boss'&&r.pack.every(e=>e.hp<=0||Math.hypot(e.x-p.x,e.y-p.y)>460)){
   g.enemies=g.enemies.filter(e=>!r.pack.includes(e));
   for(const e of r.pack)e.alert=false;
   r.awake=false;
  }
 }
}
function wake(g,r){
 if(r.awake)return;
 r.awake=true;
 for(const e of r.pack)if(e.hp>0)g.enemies.push(e);
}
export function activate(g,r){
 if(!r.pack)return false;
 wake(g,r);
 if(r.champion)g.createEffect('text',r.cx,r.cy-95,r.champion,g.region.color,2);
 return true;
}
export function patrol(g,e,dt){
 const r=g.dungeon.rooms[e.homeRoom];
 const inArea=g.dungeon.roomAt(g.player.x,g.player.y)===r;
 if(inArea&&(e.alert||e.hp<e.maxHp||Math.hypot(e.x-g.player.x,e.y-g.player.y)<194)){
  e.alert=true;return false;
 }
 e.alert=false;
 const a=g.time*.76+e.spawnIndex*1.5;
 const dx=r.cx+132*Math.cos(a)-e.x,dy=r.cy+85*Math.sin(a)-e.y;
 const f=Math.min(1,dt*82/Math.max(1,Math.hypot(dx,dy)));
 e.moving=true;e.gaze={x:Math.sign(dx),y:0};
 if(g.dungeon.canMove(e.x+f*dx,e.y+f*dy,e.radius)){e.x+=f*dx;e.y+=f*dy}
 return true;
}
export function forestHint(g){
 const d=g.dungeon,r=d.roomAt(g.player.x,g.player.y),next=forestTarget(g);

 if(!next&&d.mineOpen&&r.id!==21)return 'Folge dem Gleis nach Norden zum Minenschacht.';
 if(!next)return g.exitPortal?.ready?'Am Feuer kannst du weiterreisen.':'Geh ein paar Schritte vom Feuer weg und dann zurück.';
 if(!r.cleared&&r.called)return d.arena.task==='rescue'?'Bleib bei den Gefangenen, um sie zu befreien.':'Bleib im Kreis, bis das Siegel leuchtet.';
 if(d.arena===r&&r.task==='guard')return 'Vertreibe die Angreifer an dieser Stellung.';
 if(d.arena===r&&r.spring)return 'Besiege die Wache für 30 % Leben.';
 if(d.arena===r&&r.champion==='Harzschreck')return 'Seltene Begegnung · Besiege Harzschreck für zusätzliche Beute.';
 if(d.arena===r&&r.id===5)return 'Besiege Graufang für zusätzliche Beute.';
 if(!g.journey.n){
  if(next.id===1)return d.arena?'Verteidige das Tor! Greife mit der Maustaste oder dem rechten Stick an.':'Folge dem goldenen Pfad nach Norden. Bewege dich mit Pfeiltasten oder Stick.';
  if(next.id===2)return 'Folge der Spur zur Lichtung. Weiche mit Shift oder dem Pfeilknopf aus.';
  return 'Borin ruft um Hilfe! Besiege seine Wachen im Holzfällerlager.';
 }
 const open=g.journey.targets.map(id=>d.rooms[id]).filter(v=>!v.cleared&&available(g,v));
 if(!r.main||r.cleared||!available(g,r))return open.map(v=>v.roomLabel).join(' · ');
 return r.roomLabel+' · '+({rescue:'Befreie die Gefangenen',seal:'Löse das Siegel',hunt:'Besiege den Hauptmann',guard:'Verteidige den Ort'}[r.task]|| (r.champion?'Besiege die Moorklaue':r.type==='boss'?'Besiege den Wurzeltitan':'Sichere den Weg'));
}
