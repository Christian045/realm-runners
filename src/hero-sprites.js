import {getAlchemistAtlas} from './alchemist.js?v=0.127.0';
import {getSummonerAtlas} from './summoner.js?v=0.127.0';
import {getGlassRifleman} from './glass-rifleman.js?v=0.127.0';
import {getMageProduction} from './mage-production.js?v=0.127.0';
import {getHunterProduction} from './hunter-production.js?v=0.127.0';
import {getHeroRig,previewHeroRig} from './articulated-hero.js?v=0.68.0';
import {drawRobedWalk,isRobedWalker} from './robed-walk.js?v=0.39.0';
import {prepareWalkPivots,walkFrameAnchorY} from './grounded-walk.js?v=0.36.0';
import {heroShot} from './hero-aim.js?v=0.127.0';
import {HERO_KINDS,heroPose} from './hero-animation.js?v=0.127.0';

export class HeroSpriteAtlas{
 constructor(){
  this.alchemist=getAlchemistAtlas();
  this.summoner=getSummonerAtlas();this.rifleman=getGlassRifleman();this.mage=getMageProduction();this.hunter=getHunterProduction();
  this.rigs=Object.fromEntries(['warrior',...HERO_KINDS].map(kind=>[kind,this.fullBody(kind)?null:getHeroRig(kind)]));
  this.kind=null;this.ready=false;this.failed=false;this.images={};this.previews={};this.generation=0;
  this.useLegacyRobedWalk=typeof window!=='undefined'&&new URLSearchParams(window.location.search).has('oldRobedWalk');
  this.previewLoading=Promise.all(['warrior',...HERO_KINDS].map(async kind=>{
   try{
    const model=this.fullBody(kind);
    if(model){
     await model.previewLoading;
     if(model.spirit){this.previews[kind]=model.spirit;return;}
     if(model.sheets.idle){this.previews[kind]=model.sheets.idle;return;}
    }
    // Class selection uses the same character design as walking and idle.
    const path=kind==='warrior'?'../assets/knight/preview.png?v=0.28.0':'../assets/heroes/'+kind+'/preview.png?v=0.28.0';
    const legacy=await this.loadImage(new URL(path,import.meta.url));
    this.previews[kind]=legacy;
    if(isRobedWalker(kind)&&!this.useLegacyRobedWalk){
     try{
      this.previews[kind]=await this.loadImage(new URL('../assets/heroes/'+kind+'/walk-v035.png?v=0.35.0',import.meta.url));
     }catch{/* Legacy menu portrait remains when new artwork is unavailable. */}
    }
   }catch{/* Menus retain the small legacy preview on an asset failure. */}
  }));
 }
 fullBody(kind){
  return kind==='alchemist'?this.alchemist:kind==='summoner'?this.summoner:null;
 }
 async loadImage(url){
  const image=new Image();image.decoding='async';
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('hunterShortbow')==='1')image.crossOrigin='anonymous';
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url.href;});
  if(image.decode)await image.decode();return image;
 }
 select(kind){
  if(!HERO_KINDS.includes(kind)){this.release();return;}
  if(this.kind===kind)return;
  this.kind=kind;this.ready=false;this.failed=false;this.manifest=null;this.images={};this.walkPivots={};const generation=++this.generation;
  this.loading=(async()=>{
   try{
    const model=this.fullBody(kind);
    if(model){
     await model.loading;
     if(generation!==this.generation)return;
     if(model.ready){this.ready=true;return;}
    }
    if(kind==='glasscannon')await this.rifleman?.loading;
    if(kind==='mage')await this.mage?.loading;
    if(kind==='hunter')await this.hunter?.loading;
    const primary={glasscannon:this.rifleman,mage:this.mage,hunter:this.hunter}[kind];
    if(generation!==this.generation)return;
    if(primary?.ready){this.ready=true;return}
    await this.rigs?.[kind]?.loading;
    const base=new URL('../assets/heroes/'+kind+'/',import.meta.url);
    const response=await fetch(new URL('atlas.json?v=0.29.0',base));
    if(!response.ok)throw new Error('Hero manifest unavailable: '+kind);
    const manifest=await response.json(),images={};
    await Promise.all(['down','right','up','left'].map(async face=>{images[face]=await this.loadImage(new URL(face+'.png?v=0.28.0',base));}));
    if(manifest.aimRig)images.aim=await this.loadImage(new URL('aim.png?v=0.28.1',base));
    // Optional full-body art for the two robe classes. Keep the original
    // manifest sheets as a safe fallback and for every other action clip.
    if(isRobedWalker(kind)&&!this.useLegacyRobedWalk){
     try{
      const walk=await this.loadImage(new URL('walk-v035.png?v=0.35.0',base));
      if(walk.naturalWidth!==768||walk.naturalHeight!==384)
       throw new Error('Unexpected 8×4 robe walk sheet dimensions');
      images.walk=walk;
     }catch(error){console.warn('Robe walk art unavailable, retaining old walking frames.',error);}
    }
    if(generation!==this.generation)return;
    this.walkPivots=prepareWalkPivots(manifest,images,6);
    this.images=images;this.manifest=manifest;this.ready=true;
   }catch(error){if(generation===this.generation){this.failed=true;console.warn('Hero graphics unavailable; retaining legacy fallback.',error);}}
  })();
 }
 release(){this.generation++;this.kind=null;this.ready=false;this.images={};this.walkPivots={};this.manifest=null;}
 draw(ctx,p,time){
  if(this.fullBody(p.kind)?.draw(ctx,p,time))return true;
  if(p.kind==='glasscannon'&&this.rifleman?.draw(ctx,p,time))return true;
  if(p.kind==='hunter'&&this.hunter?.draw(ctx,p,time))return true;
  if(p.kind==='mage'&&this.mage?.draw(ctx,p,time))return true;
  if(this.rigs?.[p.kind]?.draw(ctx,p,time))return true;
  if(!this.ready||p.kind!==this.kind)return false;
  const pose=heroPose(p,time);pose.gaitTime=time;
  const aiming=this.manifest.aimRig&&(pose.clip==='idle'||pose.clip==='attack'||(p.kind==='hunter'&&pose.clip==='special'));
  // Walk uses the six complete hand-drawn leg strides. The aiming sheet is
  // for standing/attacking: its bracing poses do not contain a real walk.
  const f=aiming?this.manifest.aimRig.frames[pose.face][pose.frame]:this.manifest.frames[pose.face][pose.row*6+pose.frame];
  const image=aiming?this.images.aim:this.images[pose.face];
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)ctx.globalAlpha=.65;
  // All clips share the same full-body 96px character model. Damage timing,
  // aim geometry and release VFX remain in the separate gameplay engine.
  if(drawRobedWalk(ctx,p,pose,this.images.walk)){
   this.drawCasterGesture(ctx,p,pose);
   ctx.restore();return true;
  }
  const shot=aiming?heroShot(p):null;
  if(aiming&&shot.aim.y<-.3)this.drawWeapon(ctx,p,pose,shot);
  // Use each complete authored idle/walk/action frame. The independent
  // procedural legs and static clothes atlas did not share a consistent hip
  // pivot; they produced tiny feet, doubled seams and distorted robes.
  // The dedicated aim rig is retained so ranged weapons keep their mount.
  const rootX=pose.clip==='walk'?(f.walkRootX??f.anchorX):f.anchorX;
  if(f.flipX){
   ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(-1,1);
   ctx.drawImage(image,f.x,f.y,f.w,f.h,-rootX,-walkFrameAnchorY(this.walkPivots,pose,f),f.w,f.h);
  }else{
   ctx.drawImage(image,f.x,f.y,f.w,f.h,
    Math.round(p.x-rootX),Math.round(p.y-walkFrameAnchorY(this.walkPivots,pose,f)),f.w,f.h);
  }
  if(aiming&&shot.aim.y>=-.3)this.drawWeapon(ctx,p,pose,shot);
  ctx.restore();return true;
 }
 // Robe-safe cast layer: only sleeve/hand or staff focus moves.
 // The character remains the same authored standing sprite throughout.
 drawCasterGesture(ctx,p,pose){
  if(!['mage','summoner'].includes(p.kind)||
     !['attack','special'].includes(pose.clip))return;
  const shot=heroShot(p),face=pose.face,progress=Math.max(0,Math.min(1,pose.progress));
  const focus=progress<.5?progress*2:Math.max(0,(1-progress)*2);
  const mx=shot.mount.x,my=shot.mount.y;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(p.kind==='mage'){
   // The blue crystal belongs to the original staff artwork.
   // Channel light along that staff and emit at the very same crystal.
   const grip={
    down:[21,-38],right:[23,-39],up:[-21,-39],left:[-23,-39]
   }[face];
   const sx=p.x+grip[0],sy=p.y+grip[1];
   ctx.globalAlpha=.22+.42*focus;
   ctx.lineCap='square';ctx.strokeStyle='#74deff';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(mx,my);ctx.stroke();
   ctx.globalAlpha=.7+.3*focus;
   ctx.strokeStyle='#a6d9ff';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(mx,my,4+4*focus,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle='#edfdff';ctx.fillRect(Math.round(mx-2),Math.round(my-2),4,4);
   ctx.fillStyle='#ae91f9';
   ctx.fillRect(Math.round(mx+8*focus),Math.round(my-5*focus),3,3);
   ctx.fillRect(Math.round(mx-7*focus),Math.round(my+6*focus),2,2);
  }else{
   const shoulder={
    down:[14,-45],right:[15,-44],up:[-14,-45],left:[-15,-44]
   }[face];
   const sx=p.x+shoulder[0],sy=p.y+shoulder[1];
   // Sleeve stays attached to the shoulder while the hand extends.
   ctx.lineCap='square';ctx.strokeStyle='#21172f';ctx.lineWidth=13;
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(mx,my);ctx.stroke();
   ctx.strokeStyle='#624977';ctx.lineWidth=9;
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(mx-2*(face==='left'?-1:1),my+1);ctx.stroke();
   ctx.strokeStyle='#a58aa4';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(sx,sy-2);ctx.lineTo(mx, my-2);ctx.stroke();
   ctx.fillStyle='#c9a88d';ctx.fillRect(Math.round(mx-4),Math.round(my-4),8,8);
   ctx.fillStyle='#f0d2ad';ctx.fillRect(Math.round(mx-3),Math.round(my-4),5,5);
   // A compact orb centered precisely on the projectile spawn.
   ctx.globalAlpha=.45+.5*focus;
   ctx.strokeStyle='#a5eed9';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(mx,my,5+4*focus,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle='#b8ffee';ctx.fillRect(Math.round(mx-2),Math.round(my-2),4,4);
   ctx.fillStyle='#e5dcff';ctx.fillRect(Math.round(mx+7*focus),Math.round(my-3*focus),2,2);
  }
  ctx.restore();
 }
 drawWeapon(ctx,p,pose,shot){
  const f=this.manifest.aimRig.weapons[(pose.clip==='walk'||pose.clip==='idle')?0:pose.frame];
  ctx.save();ctx.translate(shot.mount.x,shot.mount.y);ctx.rotate(shot.angle);
  if(shot.aim.x<0)ctx.scale(1,-1);
  ctx.drawImage(this.images.aim,f.x,f.y,f.w,f.h,-f.anchorX,-f.anchorY,f.w,f.h);
  ctx.restore();
 }
 preview(ctx,kind,width,height,time){
  const model=this.fullBody(kind);
  if(model&&!model.failed)return model.preview(ctx,width,height,time);
  if(kind==='glasscannon'&&this.rifleman?.preview(ctx,width,height,time))return true;
  if(kind==='hunter'&&this.hunter?.preview(ctx,width,height,time))return true;
  if(kind==='mage'&&this.mage?.preview(ctx,width,height,time))return true;
  if(previewHeroRig(ctx,this.rigs?.[kind],width,height,time))return true;
  const image=this.previews[kind];if(!image)return false;
  ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=false;
  if(isRobedWalker(kind)&&image.naturalWidth===768&&image.naturalHeight===384){
   const scale=Math.min(width/96,height/90);
   // Class selection shows the same front-facing resting figure as the dungeon.
   ctx.drawImage(image,0,0,96,96,Math.round(width/2-48*scale),
    Math.round(height*.87-79*scale),96*scale,96*scale);
   return true;
  }
  const frame=Math.floor(time*4)%6,size=image.height,scale=Math.min(width/96,height/88);
  ctx.drawImage(image,frame*size,0,size,size,Math.round(width/2-size*scale/2),Math.round(height*.87-80*scale),size*scale,size*scale);
  return true;
 }
}

const COLORS={hunter:['#daf1ba','#81b46d'],mage:['#eaffff','#75e8f0'],glasscannon:['#fff3ff','#bb87d5'],summoner:['#e6ffdb','#86cba3'],alchemist:['#eeffce','#9fcd6a']};
export function drawHeroRelease(ctx,e,alpha){
 const colors=COLORS[e.kind]||COLORS.mage,t=1-alpha;
 ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle||0);ctx.globalAlpha=alpha;
 if(e.kind==='glasscannon'){
  const radius = 4 + alpha * 2;
  ctx.fillStyle = colors[1];
  ctx.beginPath();ctx.moveTo(-radius,0);ctx.lineTo(0,-radius);ctx.lineTo(radius*1.8,0);ctx.lineTo(0,radius);ctx.closePath();ctx.fill();
  ctx.fillStyle = colors[0];
  ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(0,-2);ctx.lineTo(radius,0);ctx.lineTo(0,2);ctx.closePath();ctx.fill();
 }else if(e.kind==='hunter'){
  ctx.strokeStyle=colors[0];ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(18+t*24,0);ctx.stroke();
 }else if(e.kind==='alchemist'){
  for(let i=0;i<5;i++){ctx.fillStyle=i%2?colors[0]:colors[1];ctx.fillRect(-t*18+i*3,Math.sin(i*2)*t*12,2,2);}
 }else{
  ctx.strokeStyle=colors[1];ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,6+t*11,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=colors[0];ctx.fillRect(-3,-2,6,4);
  for(let i=0;i<5;i++){const a=i*2.4+t;ctx.fillRect(Math.cos(a)*t*22,Math.sin(a)*t*22,2,2);}
 }
 ctx.restore();
}
