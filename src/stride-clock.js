export const KNIGHT_VISUAL_STRIDE=96,ROBED_WALK_STRIDE=240;
const isRobedWalker=kind=>kind==='mage'||kind==='summoner';
// A complete stride advances with distance actually travelled, never key state.
export const WALK_STRIDE=72;
export const LEG_HEIGHTS=Object.freeze([27,26,25,24,19,17,21,25]);
export function advanceLocomotion(p,fromX,fromY,dashing=false,dt=1/60){
 const dx=p.x-fromX,dy=p.y-fromY,distance=Math.hypot(dx,dy);
 p.moving=!dashing&&distance>.01;
 const previous=p.gaitBlend??0,target=p.moving?1:0,step=Math.max(0,Math.min(.1,dt))*12;
 p.gaitBlend=previous+Math.max(-step,Math.min(step,target-previous));
 if(!p.moving)return;
 // Match the stride to the projected footprint: vertical views are foreshortened.
 const stride=60+12*Math.abs(dx/distance);
 p.walkDistance=((p.walkDistance||0)+distance*WALK_STRIDE/stride)%WALK_STRIDE;
 p.walkCycle=p.walkDistance/WALK_STRIDE*.54*14;
 // Knight art follows actual movement, but at a slower visual stride.
 if(p.kind==='warrior'){
  p.knightWalkDistance=((p.knightWalkDistance||0)+distance)%KNIGHT_VISUAL_STRIDE;
  // Separate actual-distance clock for the opt-in illustrated animation.
  p.knightPreviewDistance=(p.knightPreviewDistance||0)+distance;
 }
 if(p.kind==='hunter')p.hunterWalkDistance=((p.hunterWalkDistance||0)+distance)%KNIGHT_VISUAL_STRIDE;
 if(p.kind==='mage')p.mageWalkDistance=((p.mageWalkDistance||0)+distance)%KNIGHT_VISUAL_STRIDE;
 if(isRobedWalker(p.kind))p.robedWalkDistance=((p.robedWalkDistance||0)+distance)%ROBED_WALK_STRIDE;
 p.heroMoveDirection={x:dx/distance,y:dy/distance};
 p.knightMoveDirection={...p.heroMoveDirection};
}
