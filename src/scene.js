import {position} from './space.js?v=0.128.0';
import {TILE} from './data.js';
import {contactPhase} from './action-time.js?v=0.128.0';

// Semantic mount names, independent of atlas cells and engine-specific bone names.
export const mounts=Object.freeze({
 weapon:'hand.main',shield:'hand.off',helmet:'head',armor:'chest',gloves:'hands',
 boots:'feet',charm:'belt',amulet:'neck',ring1:'hand.main',ring2:'hand.off'
});
export function appearance(p,resolve=()=>null){
 const parts=[];
 for(const [slot,mount] of Object.entries(mounts)){
  const item=p.equipment?.[slot];
  const base=item?.baseId??(slot==='weapon'||slot==='shield'&&p.kind==='warrior'?'starter':null);
  if(!base)continue;
  const key=[p.kind,slot,base].join('/');
  const asset=resolve(key);
  parts.push({key,slot,mount,model:asset?.model??key,material:asset?.material??item?.rarity??null,
   animation:asset?.animation??base,enchantment:item?.affix??null,gems:[...(item?.sockets??[])]});
 }
 return {parts,color:p.build?.color??0,seal:p.build?.seal??0,runes:[...(p.build?.runes??[])]};
}
const clamp=v=>Math.max(0,Math.min(1,v));
const angle=d=>Math.atan2(d.y,d.x);
export function actorState(p){
 const dead=p.hp<=0,a=p.knightAction||p.heroAction||p.companionAction;
 const windup=p.boss?.telegraph||p.windup>0;
 const aim=a?.direction||p.boss?.telegraph?.dir||p.direction||p.lastFacing||{x:p.flip?-1:1,y:0};
 const d=p.dashTimer>0?p.dashVector:p.heroMoveDirection||p.lastFacing;
 const move=dead?'death':p.dashTimer>0?'dash':p.moving||p.id==='person'?'walk':'idle';
 const progress=a?clamp(a.elapsed/a.duration):0;
 const upper=dead?'death':a?.clip||(p.hurtTimer>0?(p.blockedHit?'block':'hurt'):
  p.bladeGuard>0?'guard':windup?'windup':p.knightRecoveryTimer>0?'recovery':p.flaskTarget?'aim':move);
 return {kind:p.kind||p.type||p.id,position:position(p),facing:angle(aim),travel:angle(d||aim),
  upper,lower:move,phase:progress,actionWeight:dead?0:a?clamp(Math.min(progress,1-progress)*8):0,
  gaitWeight:dead?0:p.gaitBlend??Number(move==='walk'),stride:p.walkDistance??p.stride??0,
  eventAt:a&&a.clip!=='dash'?(p.companionAction?1/3:contactPhase(a,!!p.knightAction)):null,
  released:!!a?.fired,weaponWeight:p.weaponRaise??0};
}

// Borrowed data for a synchronous draw. Only non-Canvas consumers needing
// a portable frame pay for mapping actor states or resolving equipment.
export function worldFrame(g){
 return {version:1,mode:g.mode,time:g.time,region:g.region,level:g.dungeon,unit:TILE,
  camera:g.camera,player:g.player,enemies:g.enemies,servant:g.servant,giant:g.giant,
  hazards:g.hazards,projectiles:g.projectiles,effects:g.effects,loot:g.loot,
  exit:g.exitPortal,puddles:g.puddles,journey:g.journey,shake:g.shake,actorState,appearance};
}
export function presentation(game,view){
 if(typeof view.camera!=='function'||typeof view.draw!=='function')throw TypeError('Expected camera and draw');
 const frame=()=>worldFrame(game);
 return {
  step(dt){view.camera(frame());game.update(dt);return game.mode==='playing'},
  paint(){view.camera(frame());view.draw(frame())}
 };
}
