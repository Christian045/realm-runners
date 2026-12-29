import {stridePose} from './combat-motion.js?v=0.127.0';
import {drawGear} from './held-gear.js?v=0.93.0';
import {heroPose,heroFacing} from './hero-animation.js?v=0.127.0';
import {locomotionFrame} from './locomotion.js?v=0.75.0';
import {FLASK_CENTRES} from './alchemist-grip.js?v=0.78.0';
import {paintFlask} from './alchemist-flask.js?v=0.93.0';

export const ALCHEMIST_CLIPS=['idle','walk','aim','attack','special','dash','hurt','death'];
const cell=96, rootX=48, rootY=88;
export const alchemistEnabled=typeof location==='undefined'||!new URLSearchParams(location.search).has('legacyHeroArt');

function directionTo(p,target,fallback) {
 if(!target) return fallback;
 const x=target.x-p.x, y=target.y-p.y, n=Math.hypot(x,y);
 return n>1 ? {x:x/n,y:y/n} : fallback;
}

export function alchemistPose(p,time=0,action=p.heroAction) {
 const sample=action===p.heroAction?p:{...p,heroAction:action?.clip?action:null};
 let {clip,direction,progress}=heroPose(sample,time);
 const free=clip==='walk'||clip==='idle';
 if(free&&p.flaskTarget) {
  clip='aim';direction=directionTo(p,p.flaskTarget,p.direction);
 } else if(clip==='walk'&&p.flaskMouseAim) direction=p.direction;
 else if(!action?.clip&&action?.direction) direction=action.direction;
 direction??={x:0,y:1};
 const row=(Math.round((Math.atan2(direction.y,direction.x)-Math.PI/2)/(Math.PI/4))+8)%8;
 const gait=locomotionFrame(p,direction);
 let frame=Math.min(7,Math.floor(progress*8));
 if(clip==='walk')frame=gait;
 if(clip==='idle'||clip==='aim')frame=Math.floor(time*8/2.4)%8;
 const throwing=clip==='attack'||clip==='special';
 const held=clip!=='death'&&(!throwing||frame<4||frame===7);
 const recipe=throwing&&frame<7?action.recipe||'burn':p.flaskRecipe||'burn';
 return {clip,row,frame,gait,progress,direction,face:heroFacing(direction),held,recipe,large:clip==='special'&&frame<7};
}

export function lockFlaskTarget(p,action,target,recipe) {
 action.target={...target};
 // A queued throw or a soft lock may differ from the current input direction.
 action.direction=directionTo(p,target,action.direction);
 action.recipe=recipe;
}

// Palm, floor contact and resting bottle, from the three fall keys.
const fallFlasks=[
 [[25,68],[19,76],[19,84],[43,85]],[[25,66],[20,74],[19,84],[43,85]],
 [[27,66],[21,73],[20,84],[39,84]],[[39,68],[36,78],[24,82],[34,81]],
 [[64,65],[68,73],[71,82],[70,85]],[[65,65],[67,74],[72,83],[72,83]],
 [[64,66],[68,74],[75,84],[70,84]],[[69,71],[74,77],[74,84],[60,86]]
];
function grip(p,pose) {
 const [x,y]=(FLASK_CENTRES[pose.clip]||FLASK_CENTRES.idle)[pose.row][pose.frame];
 return {x:Math.round(p.x)-rootX+x,y:Math.round(p.y)-rootY+y};
}

export function alchemistShot(p,action=p.heroAction,time=0) {
 const pose=alchemistPose(p,time,action), mount=grip(p,pose);
 const aim=directionTo(mount,action?.target||p.flaskTarget,pose.direction);
 return {...mount,mount,aim,face:pose.face,angle:Math.atan2(aim.y,aim.x),reach:0};
}

export class AlchemistAtlas {
 constructor() {
  this.sheets={};this.ready=false;
  this.previewLoading=this.read('idle');
 }
 async read(clip) {
  const img=new Image();
  img.decoding='async';
  img.src=new URL('../assets/heroes/alchemist/apothecary/'+clip+'.png?v=0.78.0',import.meta.url);
  try {
   await img.decode();
   if(img.width!==cell*8||img.height!==cell*8)throw Error('Invalid sheet '+clip);
   this.sheets[clip]=img;return true;
  } catch(error) {
   this.failed=true;console.warn('Alchemist konnte nicht geladen werden.',error);return false;
  }
 }
 get loading() {
  return this.pending??=Promise.all([this.previewLoading,...ALCHEMIST_CLIPS.slice(1).map(clip=>this.read(clip))])
   .then(done=>(this.ready=done.every(Boolean)));
 }
 draw(ctx,p,time=0) {
  const pose=alchemistPose(p,time);
  if(!this.sheets[pose.clip]){
   if(!this.sheets.idle)return false;
   Object.assign(pose,{clip:'idle',frame:0,held:true,large:false});
  }
  const sheet=this.sheets[pose.clip], sx=pose.frame*cell,sy=pose.row*cell;
  const x=Math.round(p.x)-rootX,y=Math.round(p.y)-rootY;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)ctx.globalAlpha*=.7;
  const gait=stridePose(p,pose);
  if(gait&&this.sheets.walk){
   const seam=68,dash=gait.dash&&this.sheets.dash;
   const frame=dash?4:gait.frame;
   ctx.save();ctx.translate(x,y+seam);ctx.transform(1,0,gait.trail/(cell-seam-gait.lift),1,0,0);
   ctx.drawImage(dash||this.sheets.walk,frame*cell,gait.row*cell+seam,cell,cell-seam,
    0,0,cell,cell-seam-gait.lift);
   ctx.restore();
   drawGear(ctx,p,pose.clip,sheet,sx,sy,cell,seam,x,y,cell,seam);
  }else if(p.moving&&this.sheets.walk&&['aim','attack','special'].includes(pose.clip)) {
   // All three gestures meet the gait inside the apron, below the belt.
   const seam=68;
   drawGear(ctx,p,pose.clip,sheet,sx,sy,cell,seam,x,y,cell,seam);
   ctx.drawImage(this.sheets.walk,pose.gait*cell,sy+seam,cell,cell-seam,x,y+seam,cell,cell-seam);
  } else drawGear(ctx,p,pose.clip,sheet,sx,sy,cell,cell,x,y,cell,cell);
  if(pose.clip==='death'&&p.equipment?.weapon){
   const f=pose.frame;
   const [u,v]=f<2?FLASK_CENTRES.idle[pose.row][0]:fallFlasks[pose.row][f<4?f-2:f<6?2:3];
   paintFlask(ctx,x+u,y+v,pose.recipe,false,[0,0,.2,.6,1.2,1.3,1.55,1.55][f],p.equipment.weapon.baseId);
  }
  if(pose.held) {
   const hand=grip(p,pose);
   paintFlask(ctx,hand.x,hand.y,pose.recipe,pose.large,0,p.equipment?.weapon?.baseId);
  }
  ctx.restore();return true;
 }
 preview(ctx,w,h,time=0) {
  if(!this.sheets.idle)return false;
  ctx.clearRect(0,0,w,h);ctx.save();
  ctx.translate(Math.round(w/2),Math.round(h*.92));
  const scale=Math.min(w/72,h/84);ctx.scale(scale,scale);
  this.draw(ctx,{kind:'alchemist',hp:1,x:0,y:0,direction:{x:-.7,y:1}},time);
  ctx.restore();return true;
 }
}

let atlas;
export function getAlchemistAtlas(){
 if(!alchemistEnabled||typeof Image==='undefined')return null;
 return atlas??=new AlchemistAtlas();
}
