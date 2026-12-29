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
const paths=[[0,1,2,3,7,13,16,17],[2,4,7,11,12,13,14,4,5,6],[1,8,9,10,3],[8,3],[10,11,19,20,12],[10,18,22],[14,15,16],[2,23,5]];
// Each leg begins at the last unlocked waypoint. Only named objectives are mandatory.
const story=[
 [0,'Borin in Gefahr','Halte die Angreifer am Tor auf. Folge den Spuren und befreie Borin.',1,2,3],
 [3,'Die vermissten Holzfäller','Borin hört Hilferufe. Rette seine Leute an der Quelle und der Mühle.',8,9],
 [9,'Die gestohlene Glut','Bewache die Furt. Bring die Glut über das Lager bis zum Tor.',10,3,1],
 [1,'Heulen im Süden','Vertreibe das Rudel bei der Lichtung und finde seinen Bau.',2,23,4],
 [4,'Das Zeichen im Stein','Säubere die Ruinen und entzünde die beiden alten Siegel.',7,3,10],
 [10,'Stimmen im Holz','Befreie die Fuhrleute. Einer kennt den Wagen mit Borins Hammer.',9,8,3,2],
 [2,'Eine verlorene Ladung','Folge der Wagenspur durch den Wolfswald. Halte die Räuber auf.',4,14,15],
 [15,'Das Gift im Brunnen','Verteidige den Brunnen und den Ahnenhain gegen Wellen von Sporen.',14,13],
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
  place:sites[targets.at(-1)][2],goal:targets.map(id=>sites[id][2]).join(' → ')};
}
export function forestTarget(g){
 return g.journey.targets.map(i=>g.dungeon.rooms[i]).find(r=>!r.cleared);
}
export function woodland(seed,m){
 const random=seeded(seed),width=W*5,height=H*5,tiles=new Uint8Array(width*height).fill(1);
 const rooms=sites.map(([gx,gy,name],id)=>({
  id,gx,gy,cx:(gx+.5)*W*TILE,cy:(gy+.5)*H*TILE,links:[],roomLabel:name,
  type:({0:'start',5:'elite',6:'treasure',18:'secret',19:'camp',20:'shrine',21:'start',22:'secret'})[id]||'combat',
  theme:'fungal',biome:'fungal',encounterTier:Math.min(3,Math.floor(m.n/5)),discovered:![6,18,22].includes(id),
  encounterStyle:['mixed','ambush','ranged','fortified','arcane'][Math.floor(random()*5)]
 }));
 const cells=new Map(rooms.map(r=>[r.gx+5*r.gy,r]));
 const roomAt=(x,y)=>x>=0&&y>=0&&x<width*TILE&&y<height*TILE?cells.get(Math.floor(x/TILE/W)+5*Math.floor(y/TILE/H)):null;
 const routes=paths.map(p=>p.slice());
 if(m.n===17)routes.push([17,21]);
 if(m.n>=4)routes.push([0,23]);
 if(m.n>=11)routes.push([14,6]);
 if(m.n>=12)routes.push([12,17]);
 for(const path of routes)for(let i=1;i<path.length;i++){
  const a=rooms[path[i-1]],b=rooms[path[i]];
  if(!a.links.includes(b.id)){a.links.push(b.id);b.links.push(a.id)}
 }
 // Offset clearings and rasterize the same meandering trails the player sees.
 const offsets=[[1,0],[-1,1],[1,-1],[-1,0],[-1,1],[1,0],[-1,1],[2,1],[1,1],[-1,-1],[0,1],[-1,-1],[2,0],[-1,-1],[-2,0],[1,1],[0,1],[0,0],[1,0],[2,0],[-1,-1],[0,0],[-1,1],[-1,1]];
 const tracks=[];
 for(const r of rooms){
  if(r.id===21&&m.n!==17)continue;
  const [ox,oy]=offsets[r.id];r.cx+=ox*TILE;r.cy+=oy*TILE;
  const phase=random()*6;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const dx=x-7-ox,dy=y-5-oy,rad=Math.hypot(dx/6.55,dy/4.85);
   if(Math.abs(dx)<5&&Math.abs(dy)<4||rad<.96+.12*Math.sin(phase+Math.atan2(dy,dx)*4))
    tiles[(r.gy*H+y)*width+r.gx*W+x]=0;
  }
 }
 for(const r of rooms)for(const id of r.links){
  if(id<r.id)continue;
  const other=rooms[id],vertical=r.gx===other.gx,points=[];
  const bend=([18,56,-48,-32,45][(id+r.id)%5]);
  for(let j=0;j<=60;j++){
   const t=j/60,v=bend*Math.sin(t*Math.PI*2);
   const x=r.cx+t*(other.cx-r.cx)+(vertical?v:0),y=r.cy+t*(other.cy-r.cy)+(vertical?0:v);
   points.push({x,y});
   const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);
   for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
    const X=tx+dx,Y=ty+dy,cell=roomAt((X+.5)*TILE,(Y+.5)*TILE);
    if((cell===r||cell===other)&&dx*dx+dy*dy<=5&&X%W>0&&X%W<W-1&&Y%H>0&&Y%H<H-1)tiles[Y*width+X]=0;
    if(vertical?X%W===0||X%W===W-1:Y%H===0||Y%H===H-1)continue;
    if((cell===r||cell===other)&&dx*dx+dy*dy<=5&&Math.abs((vertical?Y+.5:X+.5)-(vertical?Math.max(r.gy,other.gy)*H:Math.max(r.gx,other.gx)*W))<=1)
      tiles[Y*width+X]=0;
   }
  }
  tracks.push({a:r.id,b:id,points,vertical});
 }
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

 return {forest:true,tracks,seed,random,width,height,tiles,rooms,roomAt,bossId:17,columns:5,rows:5,doors:new Set(),gates:[],
  start:{x:start.cx,y:start.cy},stones:[...new Set([0,...[3,7,13,16].filter(i=>story.slice(0,m.n).some(s=>s[0]===i)),m.start])],
  tileAt(x,y){return x<0||y<0||x>=width||y>=height?1:tiles[y*width+x]},
  isBlocked(x,y,seal=false){
   return (!this.mineOpen&&roomAt(x,y)?.id===21)||!!this.tileAt(Math.floor(x/TILE),Math.floor(y/TILE))||!!(seal&&this.arena&&roomAt(x,y)!==this.arena);
  },
  canMove(x,y,r=13,seal=false){
   for(const a of [-.72,.72])for(const b of [-.72,.72])if(this.isBlocked(x+a*r,y+b*r,seal))return false;
   return true;
  }
 };
}

export function forestEntry(g,r){
 const d=g.dungeon;
 if(r.main&&forestTarget(g)!==r)return false;
 const range=Math.hypot(g.player.x-r.cx,g.player.y-r.cy);
 if(range>(r.main?238:r.type==='meadow'?390:124))return false;
 if(r.type==='meadow'){
  r.visited=r.cleared=true;
  if([2,4,7,9,10,12,13,14,16,23].includes(r.id))g.spawnRoom(r);
  return false;
 }
 if(r.type==='combat'||r.type==='boss'||r.type==='elite')d.arena=r;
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
export function waystone(g,dt){
 const d=g.dungeon,r=d.roomAt(g.player.x,g.player.y);
 if(!r||!d.stones.includes(r.id)||d.arena||Math.hypot(g.player.x-r.cx+126,g.player.y-r.cy-84)>38){
  d.channel=0;return;
 }
 const to=d.stones[(d.stones.indexOf(r.id)+1)%d.stones.length];
 if(r.id===to)return;
 d.channel=(d.channel||0)+dt;
 if(d.channel<1.4)return;
 const target=d.rooms[to];
 g.player.x=target.cx;g.player.y=target.cy;
 for(const pet of [g.servant,g.giant])if(pet){pet.x=target.cx;pet.y=target.cy}
 g.playSound('portal');d.channel=0;
}
export function forestHint(g){
 const d=g.dungeon,r=d.roomAt(g.player.x,g.player.y),next=forestTarget(g);
 if(d.channel)return 'Wegstein → '+d.rooms[d.stones[(d.stones.indexOf(r.id)+1)%d.stones.length]].roomLabel+' · Bleib stehen';
 if(!next&&d.mineOpen&&r.id!==21)return 'Folge dem Gleis nach Norden zum Minenschacht.';
 if(!next)return 'Tritt kurz zur Seite und dann durch das lila Tor.';
 if(d.arena?.called)return d.arena.task==='rescue'?'Bleib bei den Gefangenen, um sie zu befreien.':'Bleib im Kreis, bis das Siegel leuchtet.';
 if(d.arena?.task==='guard')return 'Halte die Stellung · Welle '+((d.arena.round||0)+1)+' von 3';
 if(d.arena?.spring)return 'Besiege die Wache für 30 % Leben.';
 if(d.arena?.champion==='Harzschreck')return 'Seltene Begegnung · Besiege Harzschreck für zusätzliche Beute.';
 if(d.arena?.id===5)return 'Besiege Graufang für zusätzliche Beute.';
 if(!g.journey.n){
  if(next.id===1)return d.arena?'Verteidige das Tor! Greife mit der Maustaste oder dem rechten Stick an.':'Folge dem goldenen Pfad nach Norden. Bewege dich mit Pfeiltasten oder Stick.';
  if(next.id===2)return 'Folge der Spur zur Lichtung. Weiche mit Shift oder dem Pfeilknopf aus.';
  return 'Borin ruft um Hilfe! Besiege seine Wachen im Holzfällerlager.';
 }
 return next.roomLabel+' · '+({rescue:'Befreie die Gefangenen',seal:'Löse das Siegel',hunt:'Besiege den Hauptmann',guard:'Verteidige den Ort'}[next.task]|| (next.champion?'Besiege die Moorklaue':next.type==='boss'?'Besiege den Wurzeltitan':'Sichere den Weg'));
}
