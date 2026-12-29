// The reticle, the held flask and its flight share the same recipe and geometry.
import {hasRunPower} from './buildcraft.js?v=0.21.0';

const order = ['burn', 'poison', 'frost'];
export const flaskRecipe = sequence => order[sequence % order.length];
export const flaskRadius = (p, large) => (large ? 137 : 91) * (hasRunPower(p,'catalyst') ? 1.22 : 1);
export const flaskArc = (t, large) => Math.sin(Math.PI * t) * (large ? 77 : 55);

export function flaskLanding(p, target, aim, large, dungeon) {
 const dx = target.x-p.x, dy = target.y-p.y, length = Math.hypot(dx,dy);
 const range = Math.min(large ? 315 : 260, Math.max(65,length));
 const dir = length > 1 ? {x:dx/length,y:dy/length} : aim;
 for (let distance=range; distance>=42; distance-=18) {
  const x = p.x + dir.x * distance, y = p.y + dir.y * distance;
  if (dungeon.canMove(x,y,12,false)) return {x,y,range};
 }
 return {x:p.x,y:p.y,range};
}

function directionTo(p,target,fallback) {
 if(!target) return fallback;
 const x=target.x-p.x, y=target.y-p.y, n=Math.hypot(x,y);
 return n>1 ? {x:x/n,y:y/n} : fallback;
}

export function lockFlaskTarget(p,action,target,recipe) {
 action.target={...target};
 // A queued throw or a soft lock may differ from the current input direction.
 action.direction=directionTo(p,target,action.direction);
 action.recipe=recipe;
}
