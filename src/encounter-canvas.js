export function drawTowerBossWarnings(ctx,game,e){
 const s=e.boss,t=s.telegraph;
 if(s.transition>0){
  ctx.save();ctx.globalAlpha=.33;ctx.strokeStyle=s.color;ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(e.x,e.y,110+Math.sin(game.time*8)*15,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(s.exposed>0){
  ctx.save();ctx.globalAlpha=Math.min(.8,s.exposed)*.65;
  ctx.strokeStyle='#a9f3cf';ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(e.x,e.y,e.radius+21,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(s.gateActive){
  ctx.save();ctx.globalAlpha=.34+.15*Math.sin(game.time*8);
  ctx.strokeStyle='#c7a4ff';ctx.lineWidth=6;
  ctx.beginPath();ctx.arc(e.x,e.y,e.radius+21,0,Math.PI*2);ctx.stroke();
  ctx.restore();
 }
 if(!t)return;
 const f=1-t.time/t.duration;
 ctx.save();ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=3;
 ctx.globalAlpha=.19+f*.29;
 if(['fan','lances','dash','soulbeam'].includes(t.type)){
  const dir=t.dir,ang=Math.atan2(dir.y,dir.x);
  ctx.translate(e.x,e.y);ctx.rotate(ang);
  ctx.fillRect(0,-28,310,56);ctx.strokeRect(0,-28,310,56);
 }else if(['mark','meteor','eclipse'].includes(t.type)){
  const radius=t.type==='eclipse'?85:t.type==='mark'?74:78;
  ctx.beginPath();ctx.arc(t.target.x,t.target.y,radius,0,Math.PI*2);
  ctx.fill();ctx.stroke();
 }else if(t.type==='pincer'){
  const angle=t.angle+Math.PI/2;
  for(const sign of [-1,1]){
   const x=t.target.x+Math.cos(angle)*112*sign,y=t.target.y+Math.sin(angle)*112*sign;
   ctx.beginPath();ctx.arc(x,y,57,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
 }else if(t.type==='blades'){
  const room=game.dungeon.rooms[e.homeRoom];
  ctx.globalAlpha=.18+.28*f;
  ctx.fillRect(room.cx-294,room.cy-116,588,72);
  ctx.fillRect(room.cx-294,room.cy+44,588,72);
  ctx.strokeRect(room.cx-294,room.cy-116,588,72);
  ctx.strokeRect(room.cx-294,room.cy+44,588,72);
 }else if(['ring','cross','orbit','summon','spiralwall'].includes(t.type)){
  ctx.beginPath();ctx.arc(e.x,e.y,t.type==='summon'?145:125,0,Math.PI*2);
  ctx.fill();ctx.stroke();
 }
 ctx.restore();
}


export function drawWardenWarnings(ctx,game,boss){
 const s=boss.boss;if(s.transition>0){
  ctx.save();ctx.globalAlpha=.4+.2*Math.sin(game.time*13);ctx.strokeStyle='#90d8ff';ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(boss.x,boss.y,95+Math.sin(game.time*8)*15,0,Math.PI*2);ctx.stroke();ctx.restore();return;
 }
 if(s.exposed>0){
  ctx.save();ctx.globalAlpha=Math.min(.7,s.exposed)*.65;
  ctx.strokeStyle='#a3f6cd';ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(boss.x,boss.y,boss.radius+22,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 const t=s.telegraph;if(!t)return;
 const fraction=Math.max(0,t.time/t.duration);
 ctx.save();ctx.globalAlpha=.25+(1-fraction)*.2;
 ctx.strokeStyle='#b3dbff';ctx.fillStyle='#6e9aff';ctx.lineWidth=3;
 if(t.type==='lances'){
  ctx.translate(t.x,t.y);ctx.rotate(t.angle);
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillRect(0,-24,310,48);ctx.strokeRect(0,-24,310,48)}
 }else if(t.type==='triple'){
  for(const q of [t.target,{x:t.target.x-94,y:t.target.y+44},{x:t.target.x+94,y:t.target.y-44}]){
   ctx.beginPath();ctx.arc(q.x,q.y,48,0,2*Math.PI);ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.arc(q.x,q.y,48*fraction,0,2*Math.PI);ctx.stroke();
  }
 }else if(t.type==='sweep'){
  for(const offset of [-108,108]){
   ctx.beginPath();ctx.arc(t.target.x+offset,t.target.y,55,0,Math.PI*2);
   ctx.fill();ctx.stroke();
  }
 }else if(t.type==='charge'){
  ctx.translate(t.x,t.y);ctx.rotate(t.angle);ctx.fillRect(0,-46,485,92);ctx.strokeRect(0,-46,485,92);
 }else if(t.type==='spiral'){
  ctx.beginPath();ctx.arc(t.x,t.y,160,0,2*Math.PI);ctx.fill();ctx.stroke();
 }else if(t.type==='cage'){
  for(const [dx,dy] of [[-111,0],[111,0],[0,-111],[0,111]]){
   ctx.beginPath();ctx.arc(t.target.x+dx,t.target.y+dy,42,0,2*Math.PI);
   ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.arc(t.target.x+dx,t.target.y+dy,42*fraction,0,2*Math.PI);ctx.stroke();
  }
 }else if(t.type==='summon'){
  for(const dx of [-115,115]){
   ctx.beginPath();ctx.arc(t.x+dx,t.y,42,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
 }
 ctx.restore();
}


export function objectiveArt(c,g){
 const r=g.dungeon.roomAt(g.player.x,g.player.y);
 if(!r||r.cleared)return;
 if(r.cache){c.save();c.fillStyle='#ffdc80';c.font='bold 14px system-ui';c.fillText('Verschütteter Zug',r.cx-60,r.cy+85);c.restore()}
 if(!r.task)return;
 c.save();c.translate(r.cx,r.cy);c.lineWidth=4;c.strokeStyle=g.region.color;
 c.beginPath();c.arc(0,0,58,0,Math.PI*2);c.stroke();
 if(r.channel){c.strokeStyle='#fff';c.beginPath();c.arc(0,0,50,0,Math.PI*2*r.channel/(r.task==='seal'?2.4:.5));c.stroke()}
 c.font='bold 14px system-ui';c.fillStyle='#ffecb3';c.textAlign='center';c.fillText(r.called?'Im Kreis bleiben':r.roomLabel,0,-68);
 if(r.task==='rescue'){
  c.fillStyle='#d5975e';c.fillRect(-8,-18,16,19);c.fillStyle='#ffddae';c.fillRect(-6,-30,12,12);
  for(let j=-15;j<=15;j+=6){c.fillStyle='#767888';c.fillRect(j,-34,3,36)}
 }
 c.restore();
}
