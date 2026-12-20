import {encounterLocked} from './combat-tactics.js?v=0.84.0';
import {arena,landmark,design} from './realms.js?v=0.82.0';
import {furnishings} from './scenery.js?v=0.82.0';
import {TILE as T} from './data.js';
import {ROOM_W as W,ROOM_H as H} from './dungeon.js';
const width=W*T,height=H*T,top=96;
const scenes=typeof Image==='undefined'?[]:[0,1,2].map(n=>{
 const img=new Image();img.src=new URL('../assets/world081/'+n+'.webp',import.meta.url).href;return img;
});
const props=typeof Image==='undefined'?null:new Image();
if(props)props.src=new URL('../assets/world081/props.png',import.meta.url).href;
const cache=new WeakMap(),seals=new WeakMap();
const profiles=[
 {floor:[179,213,660,276],wall:198,side:[0,210,89,287],light:'#ff931e'},
 {floor:[245,174,534,254],wall:150,side:[0,140,126,356],light:'#e080ff'},
 {floor:[268,196,491,191],wall:176,side:[0,170,152,330],light:'#43ebf5'}
];
export function biomeIndex(room){return room.biome==='flooded'?2:room.biome==='fungal'?1:0}
export function geometry(d,r){
 const tile=(x,y)=>d.tileAt(r.gx*W+x,r.gy*H+y);
 const floor=[],edges=[],cover=[],walls=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=tile(x,y);
  if(t===2)cover.push([x,y]);
  if(t!==0)continue;
  floor.push([x,y]);
  for(const [u,v] of [[-1,0],[1,0],[0,1],[0,-1]]){
   if(tile(x+u,y+v)!==1)continue;
   edges.push([x,y,u,v]);
   if(v===-1){
    let depth=1;
    while(depth<3&&tile(x,y-depth-1)===1)depth++;
    walls.push([x,y,depth]);
   }
  }
 }
 return {floor,edges,cover,walls};
}
function glow(c,x,y,r,color,strength){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color+'00');
 c.save();c.globalAlpha=strength;c.globalCompositeOperation='screen';
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function bake(d,r,id){
 const img=scenes[id],p=profiles[id],geo=geometry(d,r);
 const surface=document.createElement('canvas');surface.width=width;surface.height=height+top;
 const c=surface.getContext('2d');c.translate(0,top);
 const water=[],lights=[],vines=[];
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 rect('#0b1019',0,0,width,height);
 // Dark continuous rock outside the navigable contour.
 // Recesses use shaded masonry, moss or water, behind the actual edges.
 const recess=[[5,6,104,72],[523,33,119,76],[67,317,76,87]][id];
 c.save();c.globalAlpha=.48;
 for(let y=0;y<height;y+=72)for(let x=0;x<width;x+=96){
  c.save();c.translate(x+((x/96)%2)*96,y+((y/72)%2)*72);
  c.scale(x%192?-1:1,y%144?-1:1);
  c.drawImage(img,...recess,0,0,96,72);c.restore();
 }
 c.restore();
 const path=new Path2D();
 for(const [x,y] of geo.floor)path.rect(x*T,y*T,T,T);
 c.save();c.clip(path);
 const [fx,fy,fw,fh]=p.floor;
 // Sample a continuous field with a seed-specific crop and scattered worn joints.
 const seed=r.sceneSeed>>>0,style=design(seed),inset=seed%45;
 if(seed&4){c.translate(width,0);c.scale(-1,1)}
 const trim=[0,24,44,12,34][style];
 c.drawImage(img,fx+inset+trim,fy+trim/2,fw-48-trim*2,fh-trim,0,0,width,height);
 // Worn stonework, clipped to walkable tiles, beneath all attack warnings.
 c.save();c.globalAlpha=.39;c.strokeStyle=['#a9947a','#95ba6a','#7fcbce'][id];
 c.lineWidth=2;
 for(const offset of [0,7]){
  c.beginPath();
  if(style===0)c.ellipse(360,264,172+offset,134+offset,0,0,Math.PI*2);
  if(style===1)c.rect(127+offset,104+offset,466-offset*2,320-offset*2);
  if(style===2)for(const x of [214,506])c.rect(x+offset,0,42-offset*2,height);
  if(style===3)for(const y of [145,383])c.rect(0,y+offset,width,32-offset*2);
  if(style===4){c.moveTo(360,81+offset);c.lineTo(612-offset,264);c.lineTo(360,447-offset);c.lineTo(108+offset,264);c.closePath()}
  c.stroke();
  if(offset===0){
   c.save();c.lineWidth=11;c.strokeStyle=['#311927','#14322a','#102643'][id];c.stroke();c.restore();
  }
 }
 c.restore();
 let state=seed;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<90;i++){
  let x=Math.floor(rand()*width),y=Math.floor(rand()*height);
  const dir=rand()<.5?1:-1;
  for(let j=0;j<3+rand()*5;j++){
   const len=2+Math.floor(rand()*5);
   rect('#060c183d',x,y,len,2);rect('#ddd9bf22',x,y+2,len,1);
   x+=len;y+=dir*Math.floor(rand()*4);
  }
 }
 c.restore();
 for(const [x,y,u,v] of geo.edges){
  const X=x*T,Y=y*T;
  if(u){
   const left=u<0,xx=X+u*T;
   if(xx<0||xx>=width)continue;
   const [sx,sy,sw,sh]=p.side;
   const band=Math.min(6,Math.max(0,y-1));
   const sourceX=left?sx+Math.floor((sw-66)*.42):1024-sw+Math.floor((sw-66)*.58);
   c.save();c.translate(xx,Y);
   if(y>7){c.translate(0,T);c.scale(1,-1)}
   c.drawImage(img,sourceX,sy+(y>7?Math.max(0,14-y):band)*sh/7,66,sh/7,0,0,T,T);
   c.restore();
   if(id===2)water.push([xx,Y]);
   if(id===0&&y===4)lights.push([xx+24,Y+18,'candle',40]);
   if(id===1&&y%3===0)vines.push([xx+24,Y+5]);
   rect('#05091666',left?X:X+T-5,Y,5,T);
   rect(id===2?'#7aa7a7':'#10131c',left?X:X+T-2,Y,2,T);
  }else if(v>0&&Y+T<height){
   const xx=Math.floor(x*1024/W);
   c.drawImage(img,xx,id===2?412:405,68,93,X,Y+T,T,T);
   rect('#080f1c99',X,Y+T,T,T);
   rect('#101621',X,Y+T,T,4);
   rect('#b9a88788',X,Y+T+4,T,2);
  }
  if(v<0)rect('#0b0c1e55',X,Y,T,7);
 }
 // Clip the facade to solid cells above the floor, leaving every corridor open.
 const boundary=new Path2D();
 for(const [x,y,depth] of geo.walls){
  const h=Math.min(depth*T,136);
  boundary.rect(x*T,y*T-h,T,h);
 }
 c.save();c.clip(boundary);
 const levels=new Map();
 for(const [x,y,depth] of geo.walls){
  const h=Math.min(depth*T,136),key=y*1000+h;
  if(!levels.has(key))levels.set(key,[]);
  levels.get(key).push(x);
 }
 for(const [key,cols] of levels){
  const y=Math.floor(key/1000)*T,clipHeight=key%1000,h=Math.max(96+seed%17,clipHeight);
  c.save();c.beginPath();
  for(const x of cols)c.rect(x*T,y-clipHeight,T,clipHeight);
  c.clip();
  const mirror=!!(r.sceneSeed%2);
  if(mirror){c.translate(width,0);c.scale(-1,1)}
  c.drawImage(img,0,0,1024,p.wall,0,y-h,width,h);
  const shade=c.createLinearGradient(0,y-h,0,y-h+16);
  shade.addColorStop(0,'#080d19dd');shade.addColorStop(1,'#080d1900');
  c.fillStyle=shade;c.fillRect(0,y-h,width,16);c.restore();
  const points=[[[96,105],[367,97],[654,97],[926,105]],[[431,83],[714,92],[795,65],[892,108]],[[327,100],[699,100],[158,127],[860,127]]][id];
  points.forEach(([a,b],i)=>{
   const X=Math.round((mirror?1024-a:a)*width/1024);
   if(cols.includes(Math.floor(X/T))&&h-b*h/p.wall<clipHeight)lights.push([X,y-h+Math.round(b*h/p.wall),id===2&&i>1?'stream':id===1?'spore':'flame',h]);
  });
 }
 c.restore();
 for(const [x,y] of geo.cover){
  const X=x*T,Y=y*T;
  rect('#0b0b16',X,Y,T,T);
  c.drawImage(img,fx+55,fy+38,58,58,X,Y,T,T);
  c.fillStyle='#060914a0';c.beginPath();c.ellipse(X+24,Y+35,25,11,0,0,Math.PI*2);c.fill();
  if(props.complete&&props.naturalWidth)c.drawImage(props,id*96,0,96,96,X-4,Y-13,56,60);
  else rect('#1a1b26',X+2,Y,T-4,T-3);
  if(id===1)lights.push([X+24,Y+8,'spore',40]);
 }
 const anchors=[];
 for(const side of [-1,1]){
  const choices=geo.walls.filter(([x,y])=>side*(x-7)>=2&&y<=4&&y>=1&&x>0&&x<W-1)
   .sort(([x],[u])=>side*(u-x)).slice(0,2);
  if(choices.length){
   const [x,y]=choices[seed%choices.length];anchors.push([x*T+24,y*T+6]);
  }
 }
 // Mount the boss monument on three adjacent solid tiles, never across a doorway.
 const span=geo.walls.filter(([x,y])=>y<=3&&[-1,1].every(dx=>geo.walls.some(([u,v])=>v===y&&u===x+dx)))
  .sort(([x],[u])=>Math.abs(x-7)-Math.abs(u-7))[0];
 const facade=span?[span[0]*T+24,span[1]*T+6,116]:null;
 cache.set(r,{surface,water,lights,vines,id,style,facade,path,anchors,cover:geo.cover});return cache.get(r);
}
function animate(c,r,b,t){
 const {water,lights,vines,id}=b;
 c.save();c.clip(b.path);
 const x0=95+b.style*103+Math.sin(t*.4)*11;
 const beam=c.createLinearGradient(0,40,0,350);
 beam.addColorStop(0,['#ffe8b029','#db9aff23','#a8f4ff28'][id]);beam.addColorStop(1,'#aacbff00');
 c.fillStyle=beam;
 for(const n of [0,37]){
  c.beginPath();c.moveTo(x0+n,0);c.lineTo(x0+n+16,0);
  c.lineTo(x0+n+179,350);c.lineTo(x0+n+112,350);c.fill();
 }
 for(let j=0;j<3;j++){
  c.save();c.translate(143+202*j+Math.sin(t*.32+j)*65,344+47*Math.sin(t*.48+j*5));
  c.scale(1,.24);const haze=c.createRadialGradient(0,0,0,0,0,166);
  haze.addColorStop(0,['#bbcee921','#e2baff1c','#75efff24'][id]);haze.addColorStop(1,'#c8dbee00');
  c.fillStyle=haze;c.fillRect(-166,-166,332,332);c.restore();
 }
 c.restore();
 for(const [x,y] of water){
  for(let j=0;j<4;j++){
   const k=t*2+x+y+j*15;
   c.fillStyle=j%2?'#9dfbf97a':'#24c9ec77';
   c.fillRect(x+16+Math.round(Math.sin(k)*10),y+j*11+4,Math.round(9+6*Math.cos(k)),1);
  }
 }
 for(const [x,y,type,h] of lights){
  const a=t*7+x;
  if(type==='stream'){
   const len=h*.25;
   for(let j=0;j<4;j++){
    c.fillStyle='#87fff6a0';c.fillRect(x+j-2,y+((t*42+j*8)%len),1,4);
   }
   c.strokeStyle='#9bfef2a0';c.beginPath();c.ellipse(x,y+len,5+(t*9)%10,2+(t*3)%3,0,0,Math.PI*2);c.stroke();
   glow(c,x,y+len,25,'#25eadd',.26);
  }else if(type==='candle'){
   glow(c,x,y,32,'#ffb351',.3+.08*Math.sin(a));
  }else if(type==='flame'){
   glow(c,x,y,60+5*Math.sin(a),'#ff8920',.29+.08*Math.sin(a*1.7));
   for(let j=0;j<5;j++){
    c.fillStyle=j>2?'#ff8b16':'#ffe587';
    c.fillRect(x-2+Math.round(Math.sin(a+j*.6)*j*.65),y-j*2,5-Math.floor(j*.8),3);
   }
   for(let j=0;j<3;j++)c.fillRect(x+Math.sin(j+a*.5)*5,y-(t*19+j*11)%34,1,2);
   if(id===2)for(let j=0;j<7;j++){
    c.fillStyle='#ffc77766';c.fillRect(x-8+Math.sin(a*.42+j)*7,y+h*.47+j*6,7+Math.sin(a+j)*5,1.5);
   }
  }else glow(c,x,y,41,'#cc5fff',.25+.14*Math.sin(a*.36));
 }
 for(const [x,y] of vines){
  c.save();c.translate(x,y);c.rotate(.14*Math.sin(t*1.9+y));
  c.drawImage(scenes[1],283,6,16,75,-5,0,10,44);c.restore();
 }
 for(let i=0;i<20;i++){
  const n=r.sceneSeed%97+i*37,period=height-50;
  const x=22+n*83%(width-44)+Math.sin(n+t*.8)*11;
  const y=25+(n*53+t*(id===1?17:8))%period;
  c.save();c.globalAlpha=.34+.26*Math.sin(n+t*2);c.fillStyle=['#ffd594','#ffc6ff','#82faff'][id];
  if(id===1&&i%4===0){
   c.translate(x,y);c.rotate(t+n);c.fillStyle='#c2b457';c.fillRect(-3,-1,6,2);c.fillRect(-2,-2,3,1);
  }else c.fillRect(x,id===1?height-y:y,i%3?2:3,2);
  c.restore();
 }
}
const atlas=typeof Image==='undefined'?null:new Image();
if(atlas)atlas.src=new URL('../assets/world081/details.webp',import.meta.url).href;
const motifs={shop:0,forge:1,treasure:2,secret:2,boss:3,library:4,shrine:5,camp:6,vault:7,elite:11,trial:11,start:5};
function decorate(c,game,r,b,t){
 const px=(game.player?.x??r.cx)-r.gx*width,py=(game.player?.y??r.cy)-r.gy*height;
 const color=profiles[b.id].light;
 function shadow(x,y,w){
  const dx=x-px,dy=y-py,k=16/(Math.hypot(dx,dy)+35);
  c.fillStyle='#06071390';c.beginPath();c.ellipse(x+dx*k,y+dy*k*.5,w*.38,Math.max(4,w*.09),0,0,Math.PI*2);c.fill();
 }
 function draw(i,x,y,w,lit=false){
  shadow(x,y-4,w);
  c.drawImage(atlas,i%4*144,Math.floor(i/4)*144,144,144,x-w/2,y-w,w,w);
  if(!lit)return;
  const fire=[1,6,11].includes(i),tint=fire?'#ff8427':i===3?'#ed2949':i===2?'#ffcb51':color;
  const h=y-w*(i===6?.19:i===11?.68:.4);
  glow(c,x,h,w*.72,tint,.22+.06*Math.sin((fire?8:3)*t+x));
  for(let n=0;n<6;n++){
   const f=(t*(fire?.68:.26)+n*.317)%1;
   c.save();c.globalAlpha=Math.sin(f*Math.PI);c.fillStyle=fire?'#ffe098':tint;
   c.fillRect(Math.round(x+w*.23*Math.sin(n*9+t+f)),Math.round(h-f*w*.48),2,2);c.restore();
  }
 }
 for(const [x,y] of b.cover)shadow(x*T+24,y*T+38,50);
 const i=motifs[r.type==='event'?r.eventKind:r.type];
 if(i===3)arena(c,game,b,t);
 else if(i!==undefined){
  const spent=r.cleared&&[2,7].includes(i);

  const x=width/2;
  if(!spent)draw(i,x,height/2-45,i===2?76:106,true);
  else {
   c.save();c.globalAlpha=.55;draw(i,x,height/2-52,66);c.restore();
   for(let j=0;j<7;j++){
   c.fillStyle=j%2?'#91612b':'#f7cb65';c.fillRect(width/2+Math.sin(j*4)*24,height/2-55+j%3*4,4,2);
   }
  }
 }
 for(const [x,y] of b.anchors){
  if(i===3&&b.facade&&Math.abs(x-b.facade[0])<100)continue;
  if(i===4||i===11)draw(i,x,y,76,i===11);
  else if(i===3)draw(11,x,y,76,true);
  else if(x===b.anchors[0][0]||b.style%2===0)landmark(c,b,x,y,t);
  else draw(10,x,y,60);
 }
 for(const o of furnishings(game.dungeon,r)){
  const x=o.x-r.gx*width,y=o.y-r.gy*height;
  if(!o.broken)draw(o.index,x,y+12,36);
  else for(let j=0;j<8;j++){
   const f=Math.min(1,(t-o.when)*3);
   c.fillStyle=j%2?'#71442e':'#bf9166';
   c.fillRect(x+Math.sin(j*7)*16*f,y+Math.cos(j*7)*8*f-36*f*(1-f),4,3);
  }
 }
 if(px>=0&&py>=0&&px<width&&py<height)glow(c,px,py,126,'#ffb460',.1+.012*Math.sin(6*t));
}
export function drawWorld(c,game){
 if(!atlas?.naturalWidth||!props?.naturalWidth||!scenes.length||!scenes.every(img=>img.complete&&img.naturalWidth))return false;
 const d=game.dungeon,cam=game.camera,t=game.time;
 const visible=d.rooms.filter(r=>(r.visited||r.discovered)&&Math.abs(r.cx-cam.x-cam.w/2)<width/2+cam.w/2&&Math.abs(r.cy-cam.y-cam.h/2)<height/2+cam.h/2+top).sort((a,b)=>a.gy-b.gy);
 c.save();c.imageSmoothingEnabled=false;
 for(const r of visible){
  const id=biomeIndex(r),old=cache.get(r),b=old?.id===id?old:bake(d,r,id);
  c.save();c.translate(r.gx*width,r.gy*height);
  c.drawImage(b.surface,0,-top);animate(c,r,b,t);decorate(c,game,r,b,t);c.restore();
 }
 const locked=encounterLocked(game);
 let seal=seals.get(d);
 if(!seal||seal.locked!==locked){seal={locked,start:seal?t:t-.3};seals.set(d,seal)}
 const f=Math.min(1,Math.max(0,(t-seal.start)/.26)),close=locked?f:1-f;
 for(const g of d.gates){
  if(![g.a,g.b].some(i=>d.rooms[i].visited||d.rooms[i].discovered))continue;
  if(Math.abs(g.x-cam.x-cam.w/2)>cam.w/2+90||Math.abs(g.y-cam.y-cam.h/2)>cam.h/2+90)continue;
  c.save();c.translate(g.x,g.y);if(g.orientation==='vertical')c.rotate(Math.PI/2);
  const blend=c.createLinearGradient(0,-62,0,62);
  const a=d.rooms[g.a],b=d.rooms[g.b];
  const first=g.orientation==='vertical'?a.gx>b.gx:a.gy<b.gy;
  for(const [n,stop] of [[g.a,first?0:1],[g.b,first?1:0]]){
   const tint=profiles[biomeIndex(d.rooms[n])].light;
   blend.addColorStop(stop,tint+'00');blend.addColorStop(stop ? .65 : .35,tint+'32');
  }
  c.fillStyle=blend;c.fillRect(-72,-62,144,124);
  c.fillStyle='#211c28';c.fillRect(-72,-6,144,12);
  for(let i=-72;i<72;i+=12){c.fillStyle='#776756';c.fillRect(i,-4,11,8);c.fillStyle='#d5b879';c.fillRect(i,-4,11,1)}
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   c.fillStyle='#11111d';c.fillRect(70,-21,14,42);c.fillStyle='#917553';c.fillRect(72,-19,10,38);
   c.fillStyle='#342b35';c.fillRect(74,-16,6,32);
   c.beginPath();c.rect(0,-20,72,40);c.clip();c.translate((1-close)*72,0);
   for(let x=0;x<72;x+=9){c.fillStyle='#151321';c.fillRect(x,-15,6,30);c.fillStyle='#99867c';c.fillRect(x+1,-14,2,27)}
   for(const y of [-10,8]){c.fillStyle='#543e37';c.fillRect(0,y,72,4);c.fillStyle='#d09c61';c.fillRect(0,y,72,1)}
   c.restore();
  }
  if(locked){c.fillStyle='#ff6969';c.fillRect(-72,-1,144,3);glow(c,0,0,32,'#ff4534',.6)}
  c.restore();
 }
 c.restore();return true;
}
