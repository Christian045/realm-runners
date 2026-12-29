import {seeded} from './dungeon.js?v=0.125.0';
import {TILE} from './data.js';
import {trail} from './quest-guide.js?v=0.125.0';

function paint(d){
 const sheet=document.createElement('canvas'),s=TILE/2;
 sheet.width=d.width*s;sheet.height=d.height*s;
 const c=sheet.getContext('2d'),rand=seeded(709+d.zone);
 const ash=d.zone===1,night=d.zone===2;
 const grass=[['#203e37','#2a4a39','#39543d'],['#433333','#593d32','#644638'],['#162943','#243452','#293963']][d.zone];
 const b=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))};
 const oval=(x,y,w,h,t)=>{c.fillStyle=t;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()};
 const shadow=(x,y,w)=>oval(x,y,w,w*.36,'#07182680');
 function pine(x,y,f){
  shadow(x,y,18);b(x-3,y-17,7,18,'#372933');b(x,y-17,2,17,'#85513a');
  for(let i=0;i<4;i++){
   const w=17-i*3,Y=y-11-i*8;
   for(let j=0;j<4;j++){
    const a=w-j*3;
    b(x-a,Y-j*3,a*2,4,j===0?'#0c2628':f?'#16433f':'#163538');
    b(x-a+2,Y-j*3,a*.83,3,f?'#346149':'#25514a');
    if(j===2||i===3)b(x-a+3,Y-j*3,a*.58,2,f?'#578059':'#3e6e5f');
   }
  }
 }
 function pillar(x,y,h){
  shadow(x,y,17);
  for(let j=0;j<h;j++){b(x-8,y-j*9,16,9,'#364354');b(x-7,y-j*9,11,7,'#738088');b(x-6,y-j*9,5,7,'#969591')}
  b(x-11,y-h*9,22,7,'#63707b');b(x-11,y-h*9,22,3,'#b3b69e');b(x-9,y-h*9-1,12,4,'#667d42');
 }
 function hut(x,y){
  shadow(x,y,43);b(x-30,y-37,60,37,'#512f27');
  for(let j=-28;j<28;j+=7)b(x+j,y-35,5,35,'#9b6141');
  b(x-8,y-22,16,22,'#251f29');
  for(const a of [-23,14]){b(x+a,y-25,10,11,'#ffb55e');b(x+a+4,y-25,2,11,'#623327')}
  for(let j=0;j<7;j++){
   b(x-39+j*4,y-32-j*4,78-j*8,6,'#4e302d');b(x-38+j*4,y-33-j*4,76-j*8,3,j%2?'#b75833':'#d57c49');
  }
 }
 b(0,0,sheet.width,sheet.height,ash?'#1f1622':night?'#10152c':'#0c2229');
 for(let y=0;y<sheet.height;y+=4)for(let x=0;x<sheet.width;x+=4){
  if(d.tileAt(x/s|0,y/s|0))continue;
  const r=d.roomAt(x*2,y*2),grove=r.id===16||r.id===17,cave=[5,6,18,22].includes(r.id);
  const k=Math.sin(x*.06+y*.01)+Math.sin(y*.095+x*.035)+rand()*2;
  b(x,y,4,4,(cave?['#30303d','#363747','#404254']:grove?['#28263b','#3c304a','#463751']:grass)[k<.2?0:k<2?1:2]);
 }
 for(const edge of [true,false])for(const {points,a,b} of d.tracks)if((a+b)%3!==1||d.tutorial)for(const p of points){
  const x=p.x/2,y=p.y/2;
  if(edge)oval(x,y,18+rand()*5,18+rand()*5,night?'#28304b':ash?'#3a2730':'#48452e');
  else oval(x,y,14+rand()*4,14+rand()*4,night?'#414363':ash?'#735044':'#695d40');
 }
 for(let i=0;i<87000;i++){
  const x=rand()*sheet.width,y=rand()*sheet.height;
  if(d.tileAt(x/s|0,y/s|0))continue;
  b(x,y,rand()*6+1,2,rand()<.52?'#091b2642':'#dfc97626');
  if(i%18===0){b(x,y-3,1,5,'#8baa51');b(x+2,y-2,2,4,'#67945e');b(x,y-4,2,2,i%36?'#ffd882':'#caa4de')}
 }
 for(let y=0;y<d.height;y++)for(let x=0;x<d.width;x++)if(d.tileAt(x,y)){
  const X=x*s+5+rand()*14,Y=y*s+10+rand()*15;
  if(ash){
   const h=14+rand()*35;
   for(let j=0;j<h;j+=5)b(X-15+j*.12,Y-j,33-j*.28,7,j+5>=h?'#93594a':j%3?'#3b2730':'#513439');
   if(rand()<.18){b(X-6,Y-h,13,3,'#fc8344');b(X,Y-h-4,2,4,'#ffc075')}
   continue;
  }
  if(night){
   b(X-6,Y-55,13,58,'#32203b');
   for(let j=0;j<12;j++){
    const u=X+Math.sin(j*.35+Y)*9;
    b(u-4,Y-j*5,10,7,'#4e3154');b(u-4,Y-j*5,3,6,'#825578');
   }
   for(let j=0;j<6;j++)oval(X+rand()*35-18,Y-40-rand()*20,17,13,j%2?'#312653':'#392755');
   if(rand()<.3){oval(X,Y-14,4,8,'#9762cd');b(X-2,Y-18,3,6,'#e3bfec')}
   continue;
  }
  c.save();c.translate(X,Y);c.scale(1.34,1.52);pine(-8,-6,false);pine(6,4,rand()<.65);c.restore();
  if(rand()<.13){oval(X,Y-16,15,12,'#233c38');oval(X-2,Y-20,13,11,'#406143');oval(X-6,Y-25,7,5,'#69834d')}
 }
 for(const r of d.rooms){
  const x=r.cx/2,y=r.cy/2;
  if(r.id===21&&!d.rooms[17].links.includes(21))continue;
  if(r.id===21){
   for(const a of [-1,1])b(x+a*12,y,3,408,'#9b9483');
   for(let i=0;i<41;i++)b(x-17,y+i*10,36,3,'#765639');
   oval(x,y-26,36,37,'#131729');
   for(const a of [-1,1])b(x+a*33-4,y-56,8,58,'#925832');
   b(x-43,y-61,86,8,'#b17f4b');
  }else if(ash&&[0,1,7,11,13,20].includes(r.id)){
   for(const a of [-1,1]){
    const X=x+a*78;
    for(let i=0;i<9;i++){
     b(X-32+i*2,y-42-i*7,64-i*4,7,'#36242b');b(X-31+i*2,y-42-i*7,62-i*4,5,'#895546');
    }
    b(X-12,y-124,24,29,'#53363b');b(X-14,y-125,28,5,'#c77345');
    oval(X,y-43,16,19,'#ff632b');oval(X,y-40,11,14,'#ffc363');
   }
  }else if(night&&[0,1,3,7,12,13,19].includes(r.id)){
   for(let j=0;j<9;j++){
    const a=2*Math.PI*j/9,X=x+Math.cos(a)*102,Y=y+Math.sin(a)*71;
    pillar(X,Y,4+j%3);b(X-2,Y-26,5,16,'#60edd9');b(X-5,Y-22,11,3,'#91ffef');
   }
  }else if([0,1].includes(r.id)){
   for(const a of [-1,1]){
    for(let i=0;i<12;i++){const X=x+a*(36+i*7);b(X,y-50,6,32,'#663c31');b(X,y-53,4,33,'#ac6b44')}
    pillar(x+a*35,y-26,6);b(x+a*35,y-80,2,32,'#d7b467');b(x+a*35,y-79,16,19,'#9e3941');
   }
  }else if([3,9,19].includes(r.id)){
   c.save();c.translate(x-99,y-44);c.scale(1.65,1.65);hut(0,0);c.restore();
   for(let j=0;j<6;j++){b(x+47,y-38+j*4,42,4,'#754332');b(x+46,y-38+j*4,6,3,'#d29d63')}
  }else if([5,6,18,22].includes(r.id)){
   for(let j=-6;j<=6;j++){
    const X=x+j*10,Y=y-32+Math.abs(j)*4;
    b(X,Y-25,14,24,'#303245');b(X,Y-25,12,8,'#686d7e');b(X+1,Y-26,9,2,'#909099');
   }
   oval(x+4,y-23,28,21,'#101421');b(x-25,y-24,58,18,'#101421');
   for(const a of [-33,35]){b(x+a,y-29,3,22,'#6c4a31');b(x+a-1,y-31,5,8,'#ffb74b')}
  }else if([16,17].includes(r.id)){
   for(let i=0;i<11;i++){
    const a=i*.58;
    for(let j=0;j<28;j++){
     const X=x+Math.cos(a+j*.015)*j*4,Y=y-59+Math.sin(a+j*.015)*j*2;
     b(X,Y,9-j*.2,6,'#5e3b4e');b(X,Y,5,2,'#99637a');
    }
   }
   for(let i=0;i<14;i++){b(x-19+i,y-50-i*5,39-i*2,6,'#43283b');b(x-11+i,y-50-i*5,6,6,'#955471')}
   oval(x,y-69,7,13,'#ed75b3');oval(x,y-69,3,9,'#ffe7bb');
  }else if([8,15].includes(r.id)){
   for(const [w,t] of [[43,'#304153'],[38,'#246472'],[31,'#449c97']])oval(x+51,y-48,w,w*.48,t);
   for(let j=0;j<12;j++)b(x+30+rand()*39,y-56+rand()*13,8,1,'#9cd9b6');
  }else if([7,10,11,12,13,20].includes(r.id)){
   for(const a of [-1,1]){pillar(x+a*64,y-49,r.id%4+3);pillar(x+a*95,y+48,2)}
  }else if(r.id===14){
   b(x+40,y-50,47,19,'#75432c');for(const a of [46,78]){oval(x+a,y-29,10,10,'#332534');oval(x+a,y-29,6,6,'#af7846')}
  }
 }
 return sheet;
}
function label(c,x,y,text,color='#ffdfa1'){
 c.font='bold 15px system-ui';c.textAlign='center';const w=c.measureText(text).width+18;
 c.fillStyle='#081620d9';c.fillRect(x-w/2,y-18,w,26);c.fillStyle=color;c.fillText(text,x,y);
}
function ring(c,x,y,r,color,part=1){
 c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(x,y,r,-Math.PI/2,Math.PI*(2*part-.5));c.stroke();
}
export function drawForest(c,g){
 const d=g.dungeon,cam=g.camera;
 d.terrain??=paint(d);
 c.save();c.imageSmoothingEnabled=false;c.drawImage(d.terrain,0,0,d.width*TILE,d.height*TILE);
 const path=trail(g);
 c.lineWidth=3;c.strokeStyle='#ffdc78aa';c.setLineDash([4,13]);c.lineDashOffset=-g.time*20;
 c.beginPath();c.moveTo(g.player.x,g.player.y);
 if(path.length===1)c.lineTo(path[0].cx,path[0].cy);
 for(let i=1;i<path.length;i++){
  const r=path[i-1],s=path[i],track=d.tracks.find(t=>t.a===r.id&&t.b===s.id||t.b===r.id&&t.a===s.id);
  const pts=track.a===r.id?track.points:[...track.points].reverse();
  let first=0;
  if(i===1){
   const dist=p=>Math.hypot(p.x-g.player.x,p.y-g.player.y);
   for(let j=1;j<pts.length;j++)if(dist(pts[j])<dist(pts[first]))first=j;
  }
  for(let j=first;j<pts.length;j++)c.lineTo(pts[j].x,pts[j].y);
 }
 c.stroke();c.setLineDash([]);
 for(const r of d.rooms){
  const x=r.cx,y=r.cy;
  if(x<cam.x-280||x>cam.x+cam.w+280||y<cam.y-200||y>cam.y+cam.h+220)continue;
  if(r.id===21&&!d.mineOpen){
   if(r.links.length)label(c,x,y+250,'Versiegelt · Besiege den Wurzeltitan');
   continue;
  }
  const icon=r.cleared?'':r.spring?'+ ':r.hoard?'★ ':r.type==='treasure'?'▣ ':r.type==='event'?'? ':r.main?'◆ ':'';
  label(c,x,y-134,icon+r.roomLabel,r.main&&!r.cleared?'#ffde87':'#d3e6cc');
  if(r===path.at(-1)&&!g.exitPortal)ring(c,x,y,66+3*Math.sin(g.time*3),'#ffdf78');
  if(!r.cleared&&['secret','treasure'].includes(r.type)){
   c.fillStyle='#7d462d';c.fillRect(x-23,y-13,46,30);c.fillStyle='#ffcf70';c.fillRect(x-23,y,46,4);c.fillRect(x-4,y-3,8,13);
  }
 }
 for(let j=0;j<45;j++){
  const x=cam.x+(j*277+g.time*9)%cam.w,y=cam.y+(j*137+10*Math.sin(g.time+j))%cam.h;
  c.fillStyle='rgba(254,239,130,'+(.34+.3*Math.cos(g.time*2+j))+')';c.fillRect(x,y,3,3);
 }
 if(g.exitPortal){
  const {x,y}=g.exitPortal;
  ring(c,x,y,36,'#ffbe63');
  for(let i=0;i<7;i++){
   const h=21+14*Math.sin(i+g.time*9);
   c.fillStyle=i%2?'#ff8b38':'#ffce61';c.fillRect(x-18+i*5,y-h,6,h);
  }
  label(c,x,y+58,'Lagerfeuer · Weiterreisen');
 }
 c.restore();return true;
}
export function wolf(c,e,t){
 c.save();c.translate(e.x,e.y);c.scale((e.gaze?.x<0?-1:1)*(e.elite?1.32:1),e.elite?1.32:1);
 const coat=e.flash>0?'#fff':e.elite?'#a87858':'#778796';
 for(const a of [-16,-9,8,15]){c.fillStyle='#293349';c.fillRect(a,e.moving?Math.sin(t*16+a)*4:0,5,13)}
 c.fillStyle='#303444';c.fillRect(-21,-14,40,20);c.fillRect(-29,-18,11,9);c.fillRect(7,-26,20,25);
 c.fillStyle=coat;c.fillRect(-20,-14,35,13);c.fillRect(-28,-20,11,8);c.fillRect(8,-27,6,14);c.fillRect(18,-28,6,12);c.fillRect(9,-20,17,14);
 c.fillStyle='#ded9c6';c.fillRect(6,-7,14,9);c.fillRect(22,-12,10,7);c.fillStyle='#1a202d';c.fillRect(29,-13,4,4);
 c.fillStyle='#ffb04e';c.fillRect(20,-16,5,3);c.restore();return true;
}

export function forestMap(c,g,dp,width){
 const d=g.dungeon,scale=dp*1.1,x=width-d.width*scale-12*dp,y=74*dp;
 c.setTransform(1,0,0,1,0,0);c.save();c.translate(x,y);c.scale(scale,scale);
 if(!d.overview){
  const map=document.createElement('canvas');map.width=d.width;map.height=d.height;
  const mc=map.getContext('2d');
  mc.fillStyle='#061320d9';mc.fillRect(0,0,d.width,d.height);
  mc.fillStyle=['#406457','#805646','#514974'][d.zone];
  for(let j=0;j<d.tiles.length;j++)if(!d.tiles[j])mc.fillRect(j%d.width,Math.floor(j/d.width),1,1);
  d.overview=map;
 }
 c.drawImage(d.overview,0,0);
 const route=trail(g);
 if(route.length){
  c.strokeStyle='#ffde71';c.lineWidth=1.6;c.beginPath();c.moveTo(g.player.x/TILE,g.player.y/TILE);
  for(const r of route)c.lineTo(r.cx/TILE,r.cy/TILE);
  c.stroke();
 }
 for(const r of d.rooms){
  if(!r.discovered||r.cleared)continue;
  if(!r.main&&!r.hoard&&!r.spring)continue;
  c.save();c.translate(r.cx/TILE,r.cy/TILE);c.rotate(Math.PI/4);
  c.fillStyle=r.hoard?'#fea073':r.spring?'#78f8cc':r.type==='boss'?'#ff596f':'#ffe785';
  c.fillRect(-2,-2,4,4);c.restore();
 }
 if(g.exitPortal){c.fillStyle='#ff973d';c.fillRect(g.exitPortal.x/TILE-3,g.exitPortal.y/TILE-3,6,6)}
 c.fillStyle='white';c.beginPath();c.arc(g.player.x/TILE,g.player.y/TILE,2.4,0,7);c.fill();c.restore();
}
