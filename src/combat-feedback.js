import {MELEE_DOT,meleeReach} from './combat-tactics.js?v=0.83.0';

export function attackWarnings(c,game){
 const p=game.player;
 for(const e of game.enemies){
  if(e.hp<=0||(!e.lockedAim&&e.eliteAim==null))continue;
  c.save();c.translate(e.x,e.y);
  if(e.eliteAim!=null){
   for(const offset of e.eliteMod==='arcane'?[-.24,0,.24]:[0])
    line(c,game.dungeon,e,e.eliteAim+offset,375,1-e.eliteShot/.42,'#ffb660');
  }
  if(e.windup>0&&e.lockedAim){
   const angle=Math.atan2(e.lockedAim.y,e.lockedAim.x),f=1-e.windup/(e.windupMax||.58);
   if(e.attackType==='melee'){
    const half=Math.acos(MELEE_DOT),reach=meleeReach(e,p);
    c.rotate(angle);c.beginPath();c.moveTo(0,0);c.arc(0,0,reach,-half,half);c.closePath();
    c.fillStyle='#ff452a';c.globalAlpha=.13+.22*f;c.fill();
    c.strokeStyle='#ff975e';c.lineWidth=2;c.globalAlpha=.85;c.stroke();
    c.beginPath();c.arc(0,0,reach*f,-half,half);c.strokeStyle='#ffe2a8';c.stroke();
   }else line(c,game.dungeon,e,angle,500,f,'#e1b4ff');
  }
  c.restore();
 }
}
function line(c,d,e,a,length,f,color){
 const dx=Math.cos(a),dy=Math.sin(a);
 for(let i=4;i<length;i+=6){
  if(d.isBlocked(e.x+i*dx,e.y+i*dy,true)){length=i;break}
 }
 c.save();c.rotate(a);c.strokeStyle=color;c.lineWidth=2;
 c.globalAlpha=.34+.48*f;c.setLineDash([9,7]);c.lineDashOffset=-24*f;
 c.beginPath();c.moveTo(0,0);c.lineTo(length,0);c.stroke();
 c.fillStyle=color;c.fillRect(0,-2,length*f,4);c.restore();
}
export function dashTrail(c,p){
 if(!p.dashTimer||!p.dashVector)return;
 const length=Math.min(67,Math.max(0,(.18-p.dashTimer)*690));
 c.save();c.translate(p.x,p.y-10);c.rotate(Math.atan2(p.dashVector.y,p.dashVector.x));
 for(const y of [-9,0,9]){
  const n=y?length*.68:length;
  c.fillStyle=p.dodgeConfirmed?'#85ffcf':'#a6d8ff';
  c.globalAlpha=.55*p.dashTimer/.18;
  c.beginPath();c.moveTo(-n,y);c.lineTo(0,y-3);c.lineTo(0,y+3);c.closePath();c.fill();
 }
 c.restore();
}

// Short readouts at the feet keep the weapon and target in view.
export function attackRhythm(c,p){
 if(p.hp<=0||p.dashTimer>0)return;
 const combo=p.kind==='warrior'&&p.comboTime>0&&p.comboStep;
 const bow=p.kind==='hunter'&&(p.hunterCharge>.08||p.heroAction?.charged);
 if(!combo&&!bow)return;
 c.save();c.translate(Math.round(p.x),Math.round(p.y)+9);
 c.fillStyle='#070e1ed9';c.fillRect(-18,-1,36,6);
 if(combo){
  c.globalAlpha=Math.min(1,p.comboTime*6);
  for(let i=0;i<3;i++){
   c.fillStyle=i<combo?(combo===3?'#ffc763':'#a7dfff'):'#3c4656';
   c.fillRect(-16+11*i,0,10,3);
  }
 }else{
  c.fillStyle=p.heroAction?.charged?'#fff192':'#bde78e';
  c.fillRect(-16,0,p.heroAction?.charged?32:Math.min(32,32*p.hunterCharge/.9),3);
 }
 c.restore();
}
