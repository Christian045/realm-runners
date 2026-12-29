import {soloDash} from './combat-motion.js?v=0.127.0';
import {loadSorceress,spellPose,paintSorceress} from './sorceress.js?v=0.127.0';
import {drawGear} from './held-gear.js?v=0.93.0';
import {KNIGHT_VISUAL_STRIDE} from './knight-walk.js?v=0.46.0';
import {MAGE_LOCOMOTION_SOCKETS} from './mage-locomotion-sockets.js?v=0.67.1';
import {MAGE_SOCKETS} from './mage-sockets.js?v=0.67.1';
import {alignMageRobePalette} from './mage-palette.js?v=0.67.1';
export const mageFacing=d=>(Math.round((Math.atan2(d?.y??1,d?.x??0)-Math.PI/2)/(Math.PI/4))+8)%8;
const clamp=n=>Math.max(0,Math.min(1,n));
// Column zero is a dedicated balanced standing pose, never a paused stride.
export const MAGE_IDLE_FRAME=0;
export function magePose(p,time=0,action=p.heroAction){
 action??=soloDash(p);
 let clip=action?.clip||(p.hurtTimer>0?'hurt':p.moving?'walk':'idle');
 let t=action?clamp(action.elapsed/action.duration):clip==='hurt'?clamp(1-p.hurtTimer/.34):0;
 if(p.hp<=0){clip='death';t=clamp((p.heroDeathElapsed||0)/1.04);}
 const direction=(clip==='death'?p.heroDeathDirection:action?.direction)||(clip==='walk'&&!p.touchAiming?p.heroMoveDirection:null)||p.direction;
 const row=mageFacing(direction);let frame=0;
 if(clip==='walk')frame=[1,2,3,4][Math.floor((((p.walkDistance||0)%72)+72)%72/18)];
 if(clip==='attack')frame=t<.16?0:t<.5?5:t<.68?6:t<.9?7:0;
 if(clip==='special')frame=t<.12?0:t<.5?8:t<.7?9:t<.9?10:0;
 if(clip==='dash')frame=t<.85?11:0;
 if(clip==='hurt')frame=t<.6?12:t<.9?13:0;
 if(clip==='death')frame=t<.15?12:t<.55?14:15;
 // Whole-body breathing only. Feet and the staff socket share this transform.
 const stretch=clip==='idle'?(1-Math.cos(time*Math.PI*2/2.8))*.009:0;
 // The original east/SE rows show the back of the hood and reuse a left-side
 // staff. Use the matching west/SW poses reflected as a complete body instead.
 // The three back-facing directions have dedicated connected robe/leg poses.
 const mirrored=row>=6,sourceRow=mirrored?(8-row)%8:row;
 const walkDistance=p.mageWalkDistance??p.walkDistance??0;
 const walkFrame=clip==='walk'?Math.floor(((walkDistance%KNIGHT_VISUAL_STRIDE+KNIGHT_VISUAL_STRIDE)%KNIGHT_VISUAL_STRIDE)/KNIGHT_VISUAL_STRIDE*8):null;
 const motionFrame=walkFrame!==null?walkFrame+1:frame===0&&clip!=='death'?MAGE_IDLE_FRAME:null;
 return {walkFrame,motionFrame,clip,row,sourceRow,mirrored,frame,stretch,direction:direction||{x:0,y:1},progress:t};
}
let atlas;
export const mageReady=()=>Boolean(atlas?.ready);
export function mageShot(p,action=p.heroAction){
 const pose=magePose(p,0,action),motion=pose.motionFrame!==null&&atlas?.locomotionImage;
 const tip=motion?MAGE_LOCOMOTION_SOCKETS[pose.sourceRow][pose.motionFrame]:MAGE_SOCKETS[pose.sourceRow][pose.frame];
 const rig=atlas?.art&&spellPose(p,pose);
 const x=Math.round(p.x)+(rig?rig.tipX:pose.mirrored?-tip[0]-1:tip[0]),y=p.y+(rig?rig.tipY:tip[1]),d=pose.direction;
 const target=action?.target||{x:p.x+d.x*260,y:p.y+d.y*260-27};
 const dx=target.x-x,dy=target.y-y,length=Math.hypot(dx,dy),fallback=Math.hypot(d.x,d.y)||1;
 const aim=length>1e-6?{x:dx/length,y:dy/length}:{x:d.x/fallback,y:d.y/fallback};
 return {x,y,mount:{x,y},aim,angle:Math.atan2(aim.y,aim.x),reach:0,
 face:Math.abs(d.x)>Math.abs(d.y)?d.x<0?'left':'right':d.y<0?'up':'down'};
}
export class MageProductionAtlas{
 constructor(){this.ready=false;this.loading=this.load();}
 async load(){try{
  if(typeof document!=='undefined'){
   try{this.art=await loadSorceress();this.ready=true;return}
   catch(error){console.warn('Mage art fallback',error)}
  }
  const preview=typeof location!=='undefined'&&new URLSearchParams(location.search).get('hunterShortbow')==='1';
  const image=new Image();if(preview)image.crossOrigin='anonymous';await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=new URL('../assets/heroes/mage/knight-style-063/atlas.png?v=0.67.1',import.meta.url).href;});
  await image.decode?.();if(image.width!==1536||image.height!==768)throw Error('Mage atlas dimensions');
  const locomotionImage=new Image();if(preview)locomotionImage.crossOrigin='anonymous';await new Promise((resolve,reject)=>{locomotionImage.onload=resolve;locomotionImage.onerror=reject;locomotionImage.src=new URL('../assets/heroes/mage/locomotion-067/locomotion.png?v=0.67.1',import.meta.url).href;});
  await locomotionImage.decode?.();if(locomotionImage.width!==864||locomotionImage.height!==768)throw Error('Mage locomotion dimensions');
  this.image=alignMageRobePalette(image,locomotionImage);
  this.locomotionImage=alignMageRobePalette(locomotionImage,locomotionImage);
  this.ready=true;
 }catch(e){this.failed=true;console.warn('Mage artwork unavailable, retaining fallback',e);}}
 draw(ctx,p,time=0){if(!this.ready)return false;
  const pose=magePose(p,time),height=96*(1+pose.stretch);
  if(this.art){paintSorceress(ctx,p,pose,time,this.art);return true}
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)ctx.globalAlpha=.65;
  const motion=pose.motionFrame!==null&&this.locomotionImage,mirrored=pose.mirrored;
  ctx.translate(Math.round(p.x),p.y);if(mirrored)ctx.scale(-1,1);
  drawGear(ctx,p,motion?"motion":"action",motion||this.image,(motion?pose.motionFrame:pose.frame)*96,pose.sourceRow*96,96,96,-48,-88*(1+pose.stretch),96,height);
  // Effects and sockets remain in world coordinates, outside the sprite reflection.
  if(mirrored)ctx.scale(-1,1);ctx.translate(-Math.round(p.x),-p.y);
  if(pose.clip==='special'&&pose.progress<.7){
   const s=mageShot(p),power=Math.sin(pose.progress/.7*Math.PI);
   ctx.globalAlpha=.6*power;ctx.fillStyle=p.specialization==='pyromancer'?'#ffb866':p.specialization==='cryomancer'?'#a4efff':'#d8b0ff';
   ctx.beginPath();ctx.arc(s.x,s.y,3+5*power,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();return true;
 }
 preview(ctx,width,height,time){if(!this.ready)return false;ctx.clearRect(0,0,width,height);ctx.save();const scale=Math.min(width/100,height/100);ctx.translate(width/2,height*.9);ctx.scale(scale,scale);this.draw(ctx,{kind:'mage',x:0,y:0,hp:100,direction:{x:0,y:1}},time);ctx.restore();return true;}
}
export function getMageProduction(){if(typeof location!=='undefined'&&new URLSearchParams(location.search).has('legacyHeroArt'))return null;return atlas??=new MageProductionAtlas();}
