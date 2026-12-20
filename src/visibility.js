export function framing(player,enemies){
 let left=player.x,right=player.x;
 for(const e of enemies)if(e.hp>0){
  const radius=e.radius||0;left=Math.min(left,e.x-radius);right=Math.max(right,e.x+radius);
 }
 const limit=(v,n)=>Math.max(-n,Math.min(v,n));
 return {zoom:1-Math.min(.24,Math.max(0,right-left-112)/920),
  offset:limit((left+right)*.5-player.x,86)};
}
export function edgeMarkers(cam,enemies){
 const result=[];
 for(const e of enemies){
  if(e.hp<=0)continue;
  const dx=e.x-cam.x-cam.w/2,dy=e.y-cam.y-cam.h/2;
  if(Math.abs(dx)<=cam.w/2&&Math.abs(dy)<=cam.h/2)continue;
  const k=Math.min((cam.w/2-19)/Math.abs(dx),(cam.h*.36)/Math.abs(dy));
  const x=cam.x+cam.w/2+dx*k,y=cam.y+cam.h/2+dy*k;
  if(result.some(o=>Math.hypot(o.x-x,o.y-y)<22))continue;
  result.push({x,y,angle:Math.atan2(dy,dx)});
 }
 return result;
}
export function drawMarkers(c,game){
 for(const m of edgeMarkers(game.camera,game.enemies)){
  c.save();c.translate(m.x,m.y);c.rotate(m.angle);
  c.beginPath();c.moveTo(10,0);c.lineTo(-6,8);c.lineTo(-3,0);c.lineTo(-6,-8);c.closePath();
  c.lineWidth=4;c.strokeStyle='#1f101b';c.stroke();c.fillStyle='#ff9979';c.fill();c.restore();
 }
}
export function portalHint(p){
 return !p.ready?'Abstand nehmen':p.arming>0?'Portal lädt …':'Eintreten';
}
export function portalCue(c,p){
 const active=p.ready&&p.arming===0;
 if(!p.ready){
  c.strokeStyle='#eadcffac';c.setLineDash([6,7]);c.beginPath();c.arc(0,0,82,0,2*Math.PI);c.stroke();c.setLineDash([]);
 }
 c.fillStyle='#0a081ce8';c.fillRect(-75,-74,150,22);
 c.font='bold 14px system-ui';c.textAlign='center';c.fillStyle=active?'#aaffda':'#f1d8ff';
 c.fillText(portalHint(p),0,-58);
}
