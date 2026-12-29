// Body and weapon clocks are independent. Screen octants start at south.
export const DASH_SECONDS=.18;
const rowOf=d=>(Math.round((Math.atan2(d.y,d.x)-Math.PI/2)*4/Math.PI)+8)%8;
const leap={warrior:1,hunter:3,mage:4,glasscannon:3,summoner:4,alchemist:5};
export function stridePose(p,pose){
 if(!p.combatMotion||!(p.hp>0)||!(p.dashTimer>0||p.moving)||
    !/^(walk|aim|attack[123]?|special)$/.test(pose.clip))return null;
 const dash=p.dashTimer>0,d=dash?p.dashVector:p.heroMoveDirection;
 if(!d)return null;
 const aim=pose.direction||p.direction;
 const back=d.x*aim.x+d.y*aim.y<-.3;
 const row=(rowOf(d)+(back?4:0))%8;
 const phase=dash?1-p.dashTimer/DASH_SECONDS:(p.walkDistance||0)/72;
 const step=Math.floor(phase*8)%8;
 const frame=back?(8-step)%8:step;
 const arc=dash?Math.sin(Math.PI*phase):0;
 return {row,frame,back,dash,arc,lift:arc*leap[p.kind],trail:-d.x*arc*5};
}

// Split only the unarmed artwork under the coat. Weapons, hands and spell
// sockets stay in the original coordinate system, including on release.
export function paintStride(c,p,pose,body,feet,x,y,sole,steps,dodge){
 const gait=stridePose(p,pose);
 if(!gait)return false;
 const [sheet,sx,sy,size]=body;
 const [walk,u,v,s]=feet(gait.row,gait.dash?dodge:steps[gait.frame]);
 const robe=p.kind==='mage'||p.kind==='summoner';
 const seam=robe?.825:.8,h=80*seam;
 const footY=sole+3.2-gait.lift;
 // The boot toes trail the dash while the top stays tucked under the belt.
 const height=Math.max(7,footY-y-h);
 c.save();c.translate(x,y+h);c.transform(1,0,gait.trail/height,1,0,0);
 c.drawImage(walk,u,v+s*seam,s,s*(1-seam),0,0,80,height);
 c.restore();
 if(robe){
  // Let the illustrated folds overlap the boots. Preserve more of each
  // outside panel so a sideways stride cannot cut the cloak in a straight line.
  c.save();c.beginPath();c.moveTo(x,y);c.lineTo(x+80,y);c.lineTo(x+80,y+h+7);
  c.quadraticCurveTo(x+40,y+h-5,x,y+h+7);c.closePath();c.clip();
  c.drawImage(sheet,sx,sy,size,size,x,y,80,80);c.restore();
 }else c.drawImage(sheet,sx,sy,size,size*seam,x,y,80,h);
 return true;
}

// The dash no longer occupies the attack slot. Sample its solo clip only
// when the upper body has no job. Never alter the live action during paint.
export function soloDash(p){
 if(!(p.dashTimer>0)||p.hp<=0||p.knightAction||p.heroAction||p.flaskTarget)return null;
 return {clip:'dash',direction:p.dashVector||p.direction,
  elapsed:DASH_SECONDS-p.dashTimer,duration:DASH_SECONDS};
}

// Speed up only the remaining wind-up, never the damage cooldown or recovery.
// Preserve the authored release boundary even on a long frame.
export function actionDelta(p,dt){
 const a=p.knightAction||p.heroAction;
 if(!a||a.fired||a.clip==='dash'||!(p.dashTimer>0))return dt;
 const contact=a.duration*(['attack1','special'].includes(a.clip)&&p.kind==='warrior'?3/8:.5);
 const left=contact-a.elapsed;
 if(left<=0)return dt;
 a.dashRate??=Math.max(1,left/.095);
 return dt+Math.min(dt,left/a.dashRate)*(a.dashRate-1);
}
