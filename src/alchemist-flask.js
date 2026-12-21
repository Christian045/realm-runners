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

// Silhouettes are registered at the centre of the round glass reservoir.
// The same pixels leave the hand and tumble in the air.
const small = [
 '...###...', '...cg#...', '..#ggg#..', '...#w#...',
 '..#wpl#..', '.#wpppl#.', '#wplllls#', '#wlhhaas#', '#plhaaads',
 '#phaaadd#', '.#aaads#.', '..#sss#..', '...###...'
];
const grand = [
 '....####....', '....#cg#....', '...#gggg#...', '...#bbgb#...',
 '....#wp#....', '...#wppl#...', '..#wppppl#..', '.#wpllllla#.',
 '#wplhhhaaas#', '#wphhaaaaad#', '#wphaaahadd#', '#plhaaagadd#',
 '.#aaaaaadd#.', '.#bggaaggb#.', '..#bggggb#..', '...######...'
];
const glass = {'#':'#201b21',c:'#8a4c29',g:'#f5c46e',b:'#95532b',w:'#fffee5',p:'#99b9ba'};
const colors = {
 burn:   {l:'#ff9f4b', h:'#fff0a0', a:'#f9631b', d:'#ac2c1e', s:'#6b2823'},
 poison: {l:'#bdee62', h:'#f6ffae', a:'#75c838', d:'#24854a', s:'#1c5340'},
 frost:  {l:'#9fe9ff', h:'#ecffff', a:'#43b7ec', d:'#2364c5', s:'#293f73'}
};
const bottles = new Map();
function bottle(recipe, large) {
 const key = recipe + (large ? '-grand' : '');
 if (bottles.has(key)) return bottles.get(key);
 const rows = large ? grand : small, palette = {...glass, ...colors[recipe]};
 const canvas = document.createElement('canvas');
 canvas.width = rows[0].length; canvas.height = rows.length;
 const g = canvas.getContext('2d');
 for (const [y,row] of rows.entries()) for (let x=0;x<row.length;x++) {
  if (row[x]==='.') continue;
  g.fillStyle=palette[row[x]]; g.fillRect(x,y,1,1);
 }
 bottles.set(key,canvas);
 return canvas;
}

export function paintFlask(ctx, x, y, recipe, large=false, spin=0, design=null) {
 const img = bottle(recipe,large);
 ctx.save();
 ctx.translate(Math.round(x),Math.round(y));
 ctx.imageSmoothingEnabled=false;
 if (spin) ctx.rotate(spin);
 if (large) {ctx.shadowColor=colors[recipe].l;ctx.shadowBlur=5;}
 if(design==='alchemyKit'){
  const r=large?8:6;
  ctx.fillStyle='#37202b';ctx.fillRect(-r-1,-r-1,r*2+2,r*2+2);
  ctx.fillStyle='#c17439';ctx.fillRect(-r,-r,r*2,r*2);
  ctx.fillStyle='#ffd385';ctx.fillRect(-r,-r,2,r*2);ctx.fillRect(-3,-r-4,6,4);
  ctx.fillStyle='#422335';ctx.fillRect(-r+2,-r+2,2*r-4,2*r-4);
  ctx.fillStyle=colors[recipe].l;ctx.fillRect(-r+3,-2,r*2-6,r-1);
  ctx.fillStyle='#ffdf86';ctx.fillRect(-r+1,r-2,2,1);ctx.fillRect(r-3,r-2,2,1);
  ctx.fillStyle='#fff';ctx.fillRect(-2,-2,2,2);
 }else{
  ctx.drawImage(img,-Math.floor(img.width/2),large?-10:-8);
  if(design==='alchemyFlask'){
   ctx.fillStyle='#75ff94';ctx.fillRect(-4,large?-8:-6,8,2);
   ctx.fillStyle='#ffc961';ctx.fillRect(-2,large?-12:-10,4,3);
   ctx.fillRect(-4,3,8,2);ctx.fillStyle="#ffffcc";ctx.fillRect(-3,3,3,1);
  }
 }
 ctx.restore();
}

export function paintFlight(ctx, b) {
 const progress = 1-b.flight/b.flightTotal;
 ctx.save();
 ctx.fillStyle='#080f16';ctx.globalAlpha=.38;
 ctx.beginPath();ctx.ellipse(b.x,b.y+7,b.large?9:6,3,0,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=.5;ctx.lineWidth=1.5;ctx.strokeStyle=colors[b.alchemy].l;
 ctx.beginPath();ctx.arc(b.targetX,b.targetY,b.large?22:16,0,Math.PI*2);ctx.stroke();
 ctx.restore();
 const spin=progress*Math.PI*3*(b.targetX<b.startX?-1:1);
 paintFlask(ctx,b.x,b.y-b.arcHeight-9,b.alchemy,b.large,spin,b.weaponId);
}

export function paintLobGuide(ctx, game, hand) {
 const p=game.player, color=colors[flaskRecipe(game.attackSequence)].l;
 const target=flaskLanding(p,game.alchemyTarget,p.direction,false,game.dungeon);
 const radius=flaskRadius(p,false);
 ctx.save();
 ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=2;
 ctx.globalAlpha=.13;
 ctx.beginPath();ctx.arc(target.x,target.y,radius,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=.85;ctx.stroke();
 ctx.beginPath();ctx.moveTo(target.x-10,target.y);ctx.lineTo(target.x+10,target.y);
 ctx.moveTo(target.x,target.y-10);ctx.lineTo(target.x,target.y+10);ctx.stroke();
 // Probe the same parabolic height and flight offset as the live projectile.
 for (let n=1;n<14;n++) {
  const t=n/14;
  const x=hand.x+(target.x-hand.x)*t;
  const y=hand.y+(target.y-9-hand.y)*t-flaskArc(t,false);
  ctx.globalAlpha=.46+.36*t;
  ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);
 }
 ctx.restore();
}
