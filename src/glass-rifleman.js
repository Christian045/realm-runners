import {stridePose} from './combat-motion.js?v=0.127.0';
import {dress,designHead,designReady} from './hero-design.js?v=0.93.0';
import {heroPose,heroFacing} from './hero-animation.js?v=0.127.0';
import {WALK_STRIDE} from './locomotion.js?v=0.75.0';

const cell=96, atlasScale=3, sole=88, hip=69;
const turn=d=>Math.round(Math.atan2(d.x,d.y)/(Math.PI/4));
const clamp=x=>Math.max(0,Math.min(1,x));

// The same five views as the body atlas, mirrored for the three left views.
const rifleViews = [
 {carry: -12, fire: 90, shoulder: 0, reach: 30},
 {carry: 10, fire: 45, shoulder: 0, reach: 33},
 {carry: -12, fire: 0, shoulder: 0, reach: 37},
 {carry: -32, fire: -45, shoulder: 9, reach: 31},
 {carry: -48, fire: -70, shoulder: 18, reach: 35}
];

function riflePose(player, direction, clip, progress) {
 const row = turn(direction);
 // North is one view even when the cursor crosses the vertical centerline.
 const facing = Math.abs(row) === 4 ? 4 : row;
 const view = rifleViews[Math.abs(facing)];
 const hand = facing < 0 ? -1 : 1;
 const firing = clip === 'attack' || clip === 'special';
 const ready = firing || clip==='walk' || clip==='idle' ? player.weaponRaise||0 : 0;
 const raised = Math.max(ready, firing ? Math.min(clamp(progress / .32), clamp((1 - progress) / .32)) : 0);
 const degrees = view.carry + raised * (view.fire - view.carry);
 const angle = (hand === 1 ? degrees : 180 - degrees) * Math.PI / 180;
 const kick = clip === 'attack' && progress > .5 ? 4 * Math.sin((progress - .5) * 2 * Math.PI) : 0;
 const reach = view.reach - kick - (clip === 'dash' ? 5 : 0);
 const mount = {x: player.x + hand * view.shoulder, y: player.y - 32};
 return {facing, hand, angle, reach, mount,
  x: mount.x + reach * Math.cos(angle), y: mount.y + reach * Math.sin(angle)};
}

export function rifleShot(player, action = player.heroAction) {
 const pose = heroPose(player);
 const direction = action?.direction ?? pose.direction ?? {x: 0, y: 1};
 const clip = action?.clip ?? pose.clip;
 const progress = action?.duration ? clamp(action.elapsed / action.duration) : pose.progress;
 const muzzle = riflePose(player, direction, clip, progress);
 // As with the hunter, the pose sets the origin and the selected target sets the trajectory.
 const dx = action?.target ? action.target.x - muzzle.x : direction.x;
 const dy = action?.target ? action.target.y - muzzle.y : direction.y;
 const length = Math.hypot(dx, dy);
 const aim = length > .001 ? {x: dx / length, y: dy / length}
  : {x: Math.cos(muzzle.angle), y: Math.sin(muzzle.angle)};
 return {x: muzzle.x, y: muzzle.y, mount: muzzle.mount, reach: muzzle.reach,
  aim, angle: muzzle.angle, face: heroFacing(direction)};
}

// The rightmost point of the painted barrel is the release anchor.
function drawFocus(ctx, player, shot, pose, image) {
 ctx.save();
 ctx.translate(shot.mount.x - player.x, shot.mount.y - player.y);
 ctx.rotate(shot.angle);
 ctx.scale(1, shot.hand);
 ctx.translate(shot.reach, 0);
 // The stock recedes in the front and back views while the tip stays on the release point.
 const depth = 1 - .34 * Math.sin(shot.angle) ** 2;
 const length = 54 * depth;
 const handScale = 1 - .18 * Math.max(0, Math.abs(shot.facing) - 2);
 // Connect each wrist to its shoulder before the torso occludes the upper arms.
 const shoulderX = shot.hand * 12 - (shot.mount.x - player.x);
 const shoulderY = -36 - (shot.mount.y - player.y);
 const armX = shoulderX * Math.cos(shot.angle) + shoulderY * Math.sin(shot.angle) - shot.reach;
 const armY = (-shoulderX * Math.sin(shot.angle) + shoulderY * Math.cos(shot.angle)) * shot.hand;
 ctx.lineCap = 'round';
 for (const [x, y] of [[-38 * depth, 7], [-22 * depth, 3.3]]) {
  ctx.beginPath();
  ctx.moveTo(armX, armY);
  ctx.quadraticCurveTo((armX + x) / 2 - 2, Math.max(armY, y) + 3, x - 2, y + 2);
  ctx.strokeStyle = '#3e2c27';
  ctx.lineWidth = 8 * handScale;
  ctx.stroke();
  ctx.strokeStyle = '#78513a';
  ctx.lineWidth = 5.5 * handScale;
  ctx.stroke();
 }

 // A thin warm outline separates the carved wood from the similarly colored poncho.
 ctx.shadowColor = '#30202ce0';
 ctx.shadowBlur = .9;
 ctx.shadowOffsetY = .65;
 const design=player.equipment?.weapon?.baseId;
 if(design==='glassShard'){
  ctx.fillStyle='#271631';ctx.fillRect(-length,-3,length,7);
  ctx.fillStyle='#d5914d';ctx.fillRect(-length,-1,length,2);
  ctx.fillStyle='#8de4ff';ctx.fillRect(-18,-3,13,3);
  ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(-8,-7);ctx.lineTo(0,0);ctx.lineTo(-8,7);ctx.closePath();
  ctx.fillStyle='#4373be';ctx.fill();ctx.strokeStyle='#c6ffff';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillRect(-10,-2,4,4);
 }else{
  ctx.drawImage(image, -length, -3.8, length, 15);
  if(!design){
   ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(-8,-6);ctx.lineTo(0,0);ctx.lineTo(-8,6);ctx.closePath();
   ctx.fillStyle='#9f3de9';ctx.fill();ctx.strokeStyle='#ffceff';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle='#5b1b94';ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(-8,5);ctx.lineTo(-1,0);ctx.fill();
   ctx.fillStyle='#fbe5ff';ctx.fillRect(-9,-3,4,1.5);
   ctx.fillStyle='#f4ac52';ctx.fillRect(-15,-4,3,8);ctx.fillStyle='#fff6d5';ctx.fillRect(-15,-3,3,2);
  }
  if(design==='glassFocus'){
   for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(-24,side*2);ctx.lineTo(-12,side*8);ctx.lineTo(-2,side*5);ctx.lineTo(-10,side*2);ctx.closePath();
    ctx.fillStyle='#ac4ee0';ctx.fill();ctx.strokeStyle='#ffcb85';ctx.lineWidth=1.5;ctx.stroke();
   }
   ctx.fillStyle='#ffcfff';ctx.fillRect(-15,-1,15,2);
  }
 }
 if(design){
  ctx.fillStyle='#321932';ctx.fillRect(-21,-4,4,9);
  ctx.fillStyle='#ffc361';ctx.fillRect(-20,-4,2,8);
  ctx.fillStyle='#fff5bd';ctx.fillRect(-20,-4,2,2);
 }
 ctx.shadowColor = 'transparent';

 // One hand closes around the leather grip, the other supports the fore-end from below.
 for (const [x, y, tilt] of [[-38 * depth, 7, -.38], [-22 * depth, 3.3, -.68]]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(handScale, handScale);
  const leather = ctx.createLinearGradient(0, -3, 0, 5);
  leather.addColorStop(0, '#9d7152');
  leather.addColorStop(.55, '#6c4b39');
  leather.addColorStop(1, '#48332d');
  ctx.fillStyle = leather;
  ctx.strokeStyle = '#463026';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-5, .5);
  ctx.quadraticCurveTo(-4, -3, -1.5, -3);
  ctx.quadraticCurveTo(1, -3.6, 3.3, -1.3);
  ctx.quadraticCurveTo(4.1, .8, 1.6, 2.6);
  ctx.lineTo(-1.7, 4.9);
  ctx.lineTo(-5.4, 3.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const skin = ctx.createLinearGradient(0, -3.5, 0, 1.8);
  skin.addColorStop(0, '#e2ad7e');
  skin.addColorStop(1, '#ad7854');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-1.8, -2.2);
  ctx.quadraticCurveTo(-.7, -4.2, .3, -3.2);
  ctx.quadraticCurveTo(2.5, -4, 3.1, -2.1);
  ctx.quadraticCurveTo(4.6, -.5, 2.5, 1.3);
  ctx.quadraticCurveTo(.2, 2.4, -.8, .6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#966a50';
  ctx.lineWidth = .6;
  ctx.beginPath();ctx.moveTo(.5,-2.6);ctx.lineTo(1.4,-1);ctx.stroke();
  ctx.restore();
 }
 if (pose.clip === 'special') {
  ctx.globalAlpha *= .65 * Math.sin(pose.progress * Math.PI);
  const center = -35.5 * depth;
  const glint = ctx.createRadialGradient(center, 0, 0, center, 0, 6);
  glint.addColorStop(0, '#fff2ff');
  glint.addColorStop(1, 'rgba(221,176,249,0)');
  ctx.fillStyle = glint;
  ctx.fillRect(center - 6, -6, 12, 12);
 }
 ctx.restore();
}

export class GlassRifleman{
 constructor(){
  this.ready=false;
  if(typeof Image==='undefined')return;
  this.image = new Image();
  this.focus = new Image();
  this.image.src = new URL('../assets/heroes/glasscannon/rifleman/body-carbine.png', import.meta.url).href;
  this.focus.src = new URL('../assets/heroes/glasscannon/rifleman/enchanted-carbine.png', import.meta.url).href;
  this.loading = Promise.all([this.image.decode(), this.focus.decode()]).then(() => {
   this.ready = this.image.naturalWidth === 5 * cell * atlasScale && this.focus.naturalWidth === 240;
  }).catch(() => { this.ready = false; });
 }
 draw(c,p,time=0){
  if(!this.ready)return false;
  const pose=heroPose(p,time),motion=p.heroMoveDirection||pose.direction;
  const shot=riflePose(p,pose.direction,pose.clip,pose.progress);
  const facing=shot.facing, moving=p.moving&&!['dash','death'].includes(pose.clip);
  const phase=(p.walkDistance||0)/WALK_STRIDE*2*Math.PI;
  const stride=moving?Math.sin(phase):0;
  const gait=stridePose(p,pose);
  const lower=gait?(8-gait.row+4)%8-4:moving?turn(motion):facing;
  const part=(view,x,y,w,h,dx,dy,dw=w,dh=h)=>{
   c.save();if(view<0)c.scale(-1,1);
   c.drawImage(this.image,(Math.abs(view)*cell+x)*atlasScale,y*atlasScale,w*atlasScale,h*atlasScale,dx,dy,dw,dh);c.restore();
  };
  c.save();c.translate(p.x,p.y);c.imageSmoothingEnabled=true;
  if(pose.clip==='death'){c.rotate(shot.hand*1.47*pose.progress);c.scale(1,1-.2*pose.progress);}
  if(pose.clip==='hurt')c.rotate(.11*Math.sin(Math.PI*pose.progress)*shot.hand);
  if(pose.clip==='dash')c.transform(1,0,-.15*pose.direction.x,1,0,0);
  if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.66;
  const behind = Math.abs(facing) >= 3;
  if(behind)drawFocus(c,p,shot,pose,this.focus);
  // A swing foot lifts while the other stays planted. Both meet the torso under the belt.
  for(const side of [-1,1]){
   const swing=(gait?.back?-1:1)*stride*side;
   const lift=Math.max(0,swing)*2.8+(gait?.lift||0);
   const x=side<0?0:48,travel=swing*Math.abs(motion.x)*2.7+(gait?.trail||0)*(lower<0?-1:1);
   const height=sole-hip+1-lift;
   c.save();c.translate(0,hip-sole-1);
   c.transform(1,0,travel*(lower<0?-1:1)/height,1,0,0);
   part(lower,x,hip,48,sole-hip,x-48,0,48,height);c.restore();
  }
  const breath=pose.clip==='idle'?.45*Math.sin(time*3):0;
  const bob=breath-Math.abs(stride)*1.1;
  part(facing,0,0,96,hip+1,-48,-sole+bob,96,hip+1-bob);
  if(designReady()){
   dress(c,'glasscannon',(8-facing)%8,0,-sole+28+bob,phase);
   designHead(c,'glasscannon',(8-facing)%8,0,-sole+28+bob);
  }
  if(!behind)drawFocus(c,p,shot,pose,this.focus);
  c.restore();return true;
 }
 preview(c,w,h,time){
  if(!this.ready)return false;
  c.clearRect(0,0,w,h);c.save();c.translate(w*.46,h*.90);
  const scale=Math.min(w/96,h/86);c.scale(scale,scale);
  this.draw(c,{x:0,y:0,hp:1,direction:{x:.96,y:.28}},time);c.restore();return true;
 }
}
let model;
export const riflemanEnabled=()=>typeof location==='undefined'||!new URLSearchParams(location.search).has('legacyHeroArt');
export const getGlassRifleman=()=>riflemanEnabled()?(model??=new GlassRifleman()):null;
