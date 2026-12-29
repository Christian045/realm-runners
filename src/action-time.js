// Simulation time in seconds. Neither atlas indices nor animation speed drive contact.
export const DASH_SECONDS=.18;
export const HERO_KINDS=Object.freeze(['hunter','mage','glasscannon','summoner','alchemist']);
const timing={idle:1.5,walk:.54,dash:DASH_SECONDS,hurt:.34,death:1.04,recovery:.12};
export function contactTime(a,knight){return a.duration*contactPhase(a,knight)}
export function contactPhase(a,knight){
 if(a.clip==='attack1'||knight&&a.clip==='special')return 3/8;
 if(['attack','attack2','attack3','special'].includes(a.clip))return .5;
 return Infinity;
}
export function beginHeroAction(p,clip,duration,direction=p.direction){

 return p.heroAction={clip,duration:Math.max(.09,duration||timing[clip]),elapsed:0,direction:{...direction},fired:false};
}
export function advanceHeroAction(p,dt,onRelease){
 const a=p.heroAction;if(!a)return;
 const nextElapsed=Math.min(a.duration,a.elapsed+Math.max(0,dt));
 const eventTime=contactTime(a,false);
 if(!a.fired&&nextElapsed+1e-9>=eventTime){
  // Sample moving hands at the exact authored release, even after a long frame.
  a.elapsed=eventTime;a.fired=true;onRelease(a);
 }
 a.elapsed=nextElapsed;
 if(p.heroAction===a&&a.elapsed+1e-9>=a.duration)p.heroAction=null;
}
export function beginKnightAction(p,clip,duration,direction=p.direction){

 p.knightRecoveryTimer=0;
 p.knightAction={clip,elapsed:0,duration:Math.max(.09,duration||timing[clip]),
  direction:{...direction},fired:false};
 return p.knightAction;
}
export function advanceKnightAction(p,dt,onHit){
 p.knightRecoveryTimer=Math.max(0,(p.knightRecoveryTimer||0)-Math.max(0,dt));
 const a=p.knightAction;if(!a)return;
 const nextElapsed=Math.min(a.duration,a.elapsed+Math.max(0,dt));
 const eventTime=contactTime(a,true);
 if(!a.fired&&nextElapsed+1e-9>=eventTime){
  // Sample moving hands at the exact authored release, even after a long frame.
  a.elapsed=eventTime;a.fired=true;onHit(a);
 }
 a.elapsed=nextElapsed;
 if(p.knightAction===a&&a.elapsed+1e-9>=a.duration){
  p.knightAction=null;
  if(a.clip.startsWith('attack')||a.clip==='special'){
   p.knightRecoveryTimer=timing.recovery;
   p.knightRecoveryDirection={...a.direction};
  }
 }
}
// Speed up only the remaining wind-up, never the damage cooldown or recovery.
// Preserve the authored release boundary even on a long frame.
export function actionDelta(p,dt){
 const a=p.knightAction||p.heroAction;
 if(!a||a.fired||a.clip==='dash'||!(p.dashTimer>0))return dt;
 const contact=contactTime(a,p.kind==='warrior');
 const left=contact-a.elapsed;
 if(left<=0)return dt;
 a.dashRate??=Math.max(1,left/.095);
 return dt+Math.min(dt,left/a.dashRate)*(a.dashRate-1);
}
