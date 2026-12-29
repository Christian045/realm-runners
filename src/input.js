import {TECHNIQUE_BUFFER} from './combat-cues.js?v=0.129.0';
import {groundPick} from './space.js?v=0.128.0';
import {translate,defaults} from './controls.js';
import { normalized } from './data.js';
export class Input {
 constructor(canvas){
  this.bindings=defaults().keys;
  this.canvas=canvas;this.keys=new Set();this.mouse={x:0,y:0,down:false,active:false};
  this.stick={x:0,y:0};this.aim={x:1,y:0};this.attackAim=null;
  this.movePointer=null;
  this.dashQueued=false;this.abilityQueued=false;this.mobileAttack=false;this.attackPointer=null;
  this.attackTapQueued=false;this.attackTapAim=null;
  this.lobReleaseQueued=false;this.touchLobAim=null;
  const block=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
  window.addEventListener('keydown',e=>{
   if(e.target?.closest?.('dialog,input,select,textarea'))return;
   const code=this.code(e.code);
   if(block.has(code))e.preventDefault();
   if(!e.repeat&&['Space','ShiftLeft','ShiftRight'].includes(code))this.dashQueued=true;
   if(!e.repeat&&['KeyQ','KeyE'].includes(code))this.abilityQueued=true;
   if(!e.repeat&&['KeyF','KeyJ'].includes(code))this.attackTapQueued=true;
   this.keys.add(code);
  });
  window.addEventListener('keyup',e=>{
   if(e.target?.closest?.('dialog,input,select,textarea'))return;
   const code=this.code(e.code);
   if(['KeyF','KeyJ'].includes(code)&&this.keys.has(code))this.lobReleaseQueued=true;
   this.keys.delete(code);
  });
  // Release buttons and queued actions when focus is lost or a menu opens.
  // Otherwise a held attack or dash can fire unexpectedly when play resumes.
  window.addEventListener('blur',()=>this.resetTransient());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.resetTransient()});
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){this.mouse.x=e.clientX;this.mouse.y=e.clientY;this.mouse.active=true}});
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){canvas.focus?.({preventScroll:true});this.mouse.x=e.clientX;this.mouse.y=e.clientY;this.mouse.down=true;this.attackTapQueued=true;this.mouse.active=true}});
  window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){
   if(this.mouse.down)this.lobReleaseQueued=true;
   this.mouse.down=false;
  }});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  const stick=document.querySelector('#joystick');
  const update=e=>{
   const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   const dx=(e.clientX-cx)/(r.width*.34),dy=(e.clientY-cy)/(r.height*.34);
   const n=normalized(dx,dy),length=Math.min(1,Math.hypot(dx,dy));
   this.stick={x:n.x*length,y:n.y*length};
   stick.style.setProperty('--sx',(this.stick.x*30)+'px');
   stick.style.setProperty('--sy',(this.stick.y*30)+'px');
  };
  stick.addEventListener('pointerdown',e=>{
   e.preventDefault();
   if(this.movePointer!==null)return;
   this.movePointer=e.pointerId;stick.setPointerCapture(e.pointerId);update(e);
  });
  stick.addEventListener('pointermove',e=>{if(e.pointerId===this.movePointer)update(e)});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{
   if(e.pointerId!==this.movePointer)return;
   this.movePointer=null;this.stick={x:0,y:0};stick.style.setProperty('--sx','0px');stick.style.setProperty('--sy','0px');
  });
  const attack=document.querySelector('#attackTouch');
  const updateAttackAim=e=>{
   const r=attack.getBoundingClientRect();
   const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
   if(Math.hypot(dx,dy)<12){
    this.attackAim=null;
    attack.style.setProperty('--ax','0px');attack.style.setProperty('--ay','0px');
    return;
   }
   this.attackAim=normalized(dx,dy);
   this.aim={...this.attackAim};
   this.attackTapAim={...this.attackAim};
   const reach=Math.min(r.width*.24,Math.hypot(dx,dy));
   attack.style.setProperty('--ax',(this.attackAim.x*reach)+'px');
   attack.style.setProperty('--ay',(this.attackAim.y*reach)+'px');
  };
  attack.addEventListener('pointerdown',e=>{
   if(this.attackPointer!==null)return;
   e.preventDefault();this.attackPointer=e.pointerId;attack.setPointerCapture(e.pointerId);
   this.mobileAttack=true;
   this.attackTapQueued=true;this.attackTapAim=null;
   this.touchLobAim={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY};
   updateAttackAim(e);
  });
  attack.addEventListener('pointermove',e=>{
   if(e.pointerId!==this.attackPointer||!this.mobileAttack||!this.touchLobAim)return;
   e.preventDefault();this.touchLobAim.x=e.clientX;this.touchLobAim.y=e.clientY;
   updateAttackAim(e);
  });
  const stopAttack=e=>{
   if(e.pointerId!==this.attackPointer)return;
   if(e.type!=='pointerup'){this.attackTapQueued=false;this.attackTapAim=null;this.touchLobAim=null;}
   if(this.mobileAttack&&e.type==='pointerup')this.lobReleaseQueued=true;
   this.mobileAttack=false;this.attackAim=null;this.attackPointer=null;
   attack.style.setProperty('--ax','0px');attack.style.setProperty('--ay','0px');
  };
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])
   attack.addEventListener(evt,stopAttack);
  document.querySelector('#dashTouch').addEventListener('pointerdown',e=>{
   e.preventDefault();this.dashQueued=true;
  });
  document.querySelector('#abilityTouch').addEventListener('pointerdown',e=>{
   e.preventDefault();this.abilityQueued=true;
  });
 }
 resetTransient(){
  this.keyAim=null;this.padMove=this.padAim=null;this.padFire=false;
  this.keys.clear();this.pending={};
  this.mouse.down=false;
  this.mouse.active=false;
  this.mobileAttack=false;
  this.attackAim=null;
  this.attackPointer=null;
  this.attackTapQueued=false;this.attackTapAim=null;
  this.lobReleaseQueued=false;this.touchLobAim=null;
  this.dashQueued=false;
  this.abilityQueued=false;
  this.movePointer=null;
  this.stick={x:0,y:0};
  const stick=document.querySelector('#joystick');
  if(stick){
   stick.style.setProperty('--sx','0px');
   stick.style.setProperty('--sy','0px');
  }
  const attack=document.querySelector('#attackTouch');
  if(attack){
   attack.style.setProperty('--ax','0px');
   attack.style.setProperty('--ay','0px');
  }
 }
 code(key){return translate(this.bindings,key)}
 movement(){
  const x=Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'))+this.stick.x+(this.padMove?.x||0);
  const y=Number(this.keys.has('KeyS')||this.keys.has('ArrowDown'))-Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'))+this.stick.y+(this.padMove?.y||0);
  const length=Math.min(1,Math.hypot(x,y));const n=normalized(x,y);return {x:n.x*length,y:n.y*length};
 }
 aiming(player,camera){
  const held=this.keys?.has('KeyF')||this.keys?.has('KeyJ');
  if(!held)this.keyAim=null;
  if((this.mobileAttack&&this.attackAim)||((this.attackTapQueued||this.pending?.attack>0)&&this.attackTapAim)){
   this.aim={...(this.attackAim||this.attackTapAim)};
  }else if(this.padAim){this.aim=normalized(this.padAim.x,this.padAim.y)}else if(!this.mobileAttack&&this.mouse.active){
   const {x:wx,y:wy}=groundPick(this.mouse,this.canvas,camera);
   this.aim=normalized(wx-player.x,wy-player.y);
  }else if(!this.mobileAttack){
   // Keyboard only: hold F/J to keep the initial shot direction while strafing.
   const m=this.movement();
   if(held&&this.keyAim)this.aim=this.keyAim;
   else if(Math.hypot(m.x,m.y)>.15)this.aim=normalized(m.x,m.y);
   if(held)this.keyAim=this.aim;
  }
  return this.aim;
 }
 target(player,camera,maxRange=260){
  // World-space cursor target for lobbed grenades; phones use directional aim.
  const direction=this.aiming(player,camera);
  if(this.mouse.active){
   const rect=this.canvas.getBoundingClientRect();
   if(rect.width&&rect.height&&camera.scale){
    const {x,y}=groundPick(this.mouse,this.canvas,camera,rect);
    const dx=x-player.x,dy=y-player.y,len=Math.hypot(dx,dy);
    if(len>0)return {x:player.x+dx/len*Math.min(maxRange,len),
     y:player.y+dy/len*Math.min(maxRange,len)};
   }
  }
  return {x:player.x+direction.x*maxRange,y:player.y+direction.y*maxRange};
 }
 lobTarget(player,camera,maxRange=260,enemies=[]){
  // Mouse: exact screen/world-space reticle. Finger: hold ATTACK and drag
  // in the desired direction, with soft enemy targeting when not dragging.
  const drag=this.touchLobAim;
  if(drag){
   const dx=drag.x-drag.startX,dy=drag.y-drag.startY;
   const length=Math.hypot(dx,dy);
   if(length>=16){
    const scale=Math.min(maxRange,Math.max(65,length*2.1))/length;
    return {x:player.x+dx*scale,y:player.y+dy*scale};
   }
   const nearby=enemies.filter(e=>e.hp>0&&Math.hypot(e.x-player.x,e.y-player.y)<=maxRange)
    .sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
   if(nearby)return {x:nearby.x,y:nearby.y};
  }
  return this.target(player,camera,maxRange);
 }
 consumeLobRelease(){
  const result=this.lobReleaseQueued;this.lobReleaseQueued=false;return result;
 }
 clearLobAim(){this.touchLobAim=null;}
 // One short-lived slot per action. Held attacks never extend a released tap.
 buffered(name,pressed,ready,dt,window){
  this.pending??={};
  const remaining=pressed?window:(this.pending[name]||0)-dt;
  this.pending[name]=ready?0:Math.max(0,remaining);
  return ready&&remaining>0;
 }
 attacking(kind,ready=true,dt=0){
  // A quick tap may begin and end between game frames. Preserve one shot,
  // without treating an alchemist's release-to-throw as a held attack.
  const tapped=this.buffered('attack',this.attackTapQueued&&kind!=='alchemist',ready,dt,.12);
  this.attackTapQueued=false;
  if(!this.pending.attack)this.attackTapAim=null;
  return this.padFire||this.mouse.down||this.mobileAttack||this.keys.has('KeyF')||this.keys.has('KeyJ')||tapped;
 }
 queueTechnique(){this.pending??={};this.pending.technique=TECHNIQUE_BUFFER}
 consumeTechnique(ready,dt){return this.buffered('technique',false,ready,dt,TECHNIQUE_BUFFER)}
 consumeDash(ready=true,dt=0){const result=this.buffered("dash",this.dashQueued,ready,dt,.13);this.dashQueued=false;return result}
 consumeAbility(ready=true,dt=0){const result=this.buffered("ability",this.abilityQueued,ready,dt,.16);this.abilityQueued=false;return result}
}
