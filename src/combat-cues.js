import {flaskLanding,flaskRadius} from './flask-rules.js?v=0.128.0';
import {contactTime} from './action-time.js?v=0.128.0';

export const FAN_STEP=.14;
export const FAN_COUNT=7;
export const TECHNIQUE_BUFFER=.14;
const clamp=t=>Math.max(0,Math.min(1,t));

// Always sample the actor's current origin. A dash may move it during wind-up.
export function specialZone(g,a){
 const p=g.player,d=a.direction;
 switch(p.kind){
  case 'warrior':return {x:p.x,y:p.y,radius:145};
  case 'mage':return {x:p.x+d.x*165,y:p.y+d.y*165,radius:133};
  case 'glasscannon':return {x:p.x+d.x*130,y:p.y+d.y*130,radius:150};
  case 'summoner':{
   const x=p.x+d.x*56,y=p.y+d.y*56;
   return g.dungeon.canMove(x,y,25,false)?{x,y,radius:25}:{x:p.x,y:p.y,radius:25};
  }
  case 'alchemist':return {...flaskLanding(p,a.target,d,true,g.dungeon),radius:flaskRadius(p,true)};
  case 'hunter':{
   const shot=g.sockets.shot(p,{...a,elapsed:contactTime(a,false)});
   return {x:shot.x,y:shot.y,angle:Math.atan2(shot.aim.y,shot.aim.x),fan:FAN_COUNT};
  }
 }
}
export function windupZone(g){
 const p=g.player,a=p?.heroAction||p?.knightAction;
 if(!a||a.clip!=='special'||a.fired||p.hp<=0)return null;
 // Animation-only poses can omit targeting data. Never invent a landing point.
 if(!a.direction||(p.kind==='alchemist'&&!a.target))return null;
 return {...specialZone(g,a),progress:clamp(a.elapsed/contactTime(a,p.kind==='warrior')),recipe:a.recipe};
}

// Separate recoil from collision. Heavy actors recover with less displacement.
// The presentation consumes this at any refresh rate, including during hit stop.
export function reaction(e){
 const heavy=e.type==='boss'||e.elite||['brute','sentinel','bulwark'].includes(e.type);
 const mass=e.type==='boss'?.32:heavy?.63:1;
 const hit=clamp((e.hurtTimer||0)/.22);
 const reel=hit*hit*(e.heavyImpact?6:3)*mass;
 const tele=e.boss?.telegraph;
 const d=e.lockedAim||e.strikeAim||tele?.dir||e.strikeDir||e.lastFacing||e.gaze;
 const prep=tele?.duration?clamp(1-(tele.time??tele.duration)/tele.duration):e.windup>0?clamp(1-e.windup/(e.windupMax||.58)):0;
 const t=e.strikeLeft>0?1-clamp(e.strikeLeft/.32):1-clamp((e.attackTimer||0)/.24);
 const shot=['archer','cultist','hexer','scout','chanter'].includes(e.type);
 const swing=Math.sin(Math.PI*Math.sqrt(t))*(1-t);
 const lean=mass*((shot?-6:11)*swing-(shot?2:5)*prep*prep);
 return {x:(d?.x||0)*lean+(e.impact?.x||0)*reel,y:(d?.y||0)*lean+(e.impact?.y||0)*reel,
  prep,swing,shot,angle:Math.atan2(d?.y||0,d?.x||0)};
}
export function trailingHealth(e){
 const hp=e.hp/e.maxHp;
 const fade=clamp((e.damageTrail||0)/.36);
 return clamp(hp+Math.max(0,(e.trailStart??e.hp)/e.maxHp-hp)*fade*fade);
}
