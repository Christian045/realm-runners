import {paintStride} from './combat-motion.js?v=0.127.0';
import {matchSorceressCloth} from './mage-palette.js?v=0.99.8';
const focus={
 starter:[12,3,109,323,66,50],staff:[128,4,131,322,193,60],
 orb:[267,5,111,321,320,63],grimoire:[378,99,170,168,463,163],
 flamestaff:[542,3,114,323,598,55]
};
// Local palm centres in half-resolution cells, ordered S SW W NW N NE E SE.
// Each drawing has its own grip. Rendering and projectile spawning share it.
const grips=[
 [39,80,42,79,59,80,43,79,81,79,78,79,62,80,79,79],
 [53,60,28,60,28,58,25,61,83,56,94,49,89,55,94,55],
 [37,63,29,57,32,55,29,50,78,53,94,58,89,59,86,59],
 [47,62,22,64,15,62,19,58,84,54,94,52,105,58,93,59],
 [51,61,46,61,44,59,43,55,78,58,76,54,78,57,76,61],
 [22,51,17,51,17,51,17,51,99,50,103,50,103,50,103,50],
 [59,110,54,110,45,109,33,109,87,108,91,109,81,109,82,109],
 [32,74,34,74,59,74,34,74,89,74,84,73,55,73,87,73],
 [40,76,34,77,59,79,37,78,80,72,83,74,62,73,82,79],
 [28,69,75,71,74,72,57,74,86,71,88,71,50,71,46,71],
 [42,68,38,68,37,69,35,69,82,66,82,65,81,66,82,65],
 [37,72,36,74,35,74,34,74,85,71,84,73,86,72,84,74],
 [34,69,30,68,35,66,30,68,87,68,91,67,86,66,91,67],
 [41,68,38,65,38,67,38,66,82,65,85,69,83,69,82,68],
 [36,74,35,75,35,72,35,73,85,72,85,74,86,74,84,74],
 [40,75,36,74,58,74,37,73,81,73,82,78,61,79,85,77]
];
const unit=2/3,pi=Math.PI;
const styles={
 // wind-up, release, special, first key, second key, colour
 starter:[.18,1.10,.28,5,3,'#77faff'],
 staff:[.12,1.30,.16,5,3,'#87baff'],
 orb:[.68,.37,.09,3,5,'#ce99ff'],
 grimoire:[.08,.14,.02,5,3,'#ffce5c'],
 flamestaff:[.95,1.58,.72,3,5,'#ff8134']
};
// Three tiny pixel drawings per focus follow the charge, release and decay.
const accents={
 staff:[
  ['   +   ','   #   ','  +*+  ','   #   ','   +   '],
  ['   *   ','  +#+  ','   #   ','*##*##*','   #   ','  +#+  ','   *   '],
  ['+     +','   #   ','       ',' + * + ','       ','   #   ','+     +']],
 orb:[
  ['   +#','  #  ',' +   ','  #  ','   +#'],
  ['  +#*  ',' #     ','#     +','*     #','#     +',' #     ','  +#*  '],
  [' #   + ','      #','       ','       ','       ','#      ',' +   # ']],
 grimoire:[
  ['  +  ','  #  ','  +  '],
  ['  *  ',' # # ','+ * +',' # # ','  *  '],
  [' +   + ','   *   ','       ','+     +']],
 flamestaff:[
  ['   # ','  ## ','+ #* ',' ##*#','  #  '],
  ['  +    ','   #  +','   ##  ',' # ## +',' ##*## ',' #***# ','  #*#  '],
  ['    +  ',' #     ','     # ','   *   ',' + # + ','  #*#  ']]
};
function drawAccent(c,id,progress,color){
 const frames=accents[id];if(!frames)return;
 const frame=frames[progress<.4?0:progress<.67?1:2];
 const y=id==='grimoire'?-12:id==='flamestaff'?-6:0;
 for(let j=0;j<frame.length;j++)for(let i=0;i<frame[j].length;i++){
  const ink=frame[j][i];if(ink===' ')continue;
  c.fillStyle=ink==='*'?'#fffde5':ink==='#'?color:'#ffc67e';
  c.fillRect(2*i-frame[j].length,2*j-frame.length+y,2,2);
 }
}
export async function loadSorceress(){
 const [atlas,weapons,motion]=await Promise.all(['mage96','foci94','motion97'].map(async name=>{
  const image=new Image();image.src=new URL('../assets/'+name+'.webp',import.meta.url).href;
  await image.decode();return image;
 }));
 if(atlas.width!==1920||atlas.height!==2400||motion.width!==1920||motion.height!==(grips.length-10)*240||weapons.width!==1320||weapons.height!==660)throw Error('Mage art dimensions');
 return {...matchSorceressCloth(atlas,motion),weapons};
}
// Local eye centres on the standing drawing. Rear views show the hood only.
const eyes=[[[53,37],[66,37]],[[50,38],[62,38]],[[43,37]],[],[],[],[[77,37]],[[62,37],[72,37]]];
function idleBody(c,art,sx,sy,row,time){
 const breath=Math.sin(time*2.35)*.75;
 // Keep the sole and belt fixed. The hood follows the shoulders slightly later.
 const drift=Math.sin(time*1.72-.65)*.85;
 const band=(from,to,offset,height,x=0)=>c.drawImage(art,sx,sy+from*2,240,(to-from)*2,-40+x,offset,80,height);
 const Y=n=>(n-115)*unit;
 band(94,120,Y(94),26*unit);
 band(82,96,Y(82),14*unit,drift);
 band(58,83,Y(58)+breath,25*unit-breath);
 band(0,59,Y(0)+breath,59*unit);
 const phase=time%7.1;
 const blink=Math.min(Math.abs(phase-2.4),Math.abs(phase-5.8),Math.abs(phase-6.06));
 if(blink<.085){
  for(const [x,y] of eyes[row]){
   const X=(x-60)*unit,top=Y(y)+breath;
   c.fillStyle='#ed9b67';c.fillRect(X-2.1,top-1.6,4.2,blink<.052?3:1.6);
   c.fillStyle='#37172b';c.fillRect(X-2.1,top+(blink<.052?.1:-.8),4.2,.9);
  }
 }
}
function focusMotion(c,id,progress,energy,color){
 if(id==='grimoire'){
  // Turn the page about the spine, showing its reverse after the midpoint.
  const phase=Math.min(1,progress*1.9),edge=8*Math.cos(phase*pi),lift=Math.sin(phase*pi)*6;
  c.fillStyle=phase<.5?'#ffedaa':'#efb860';c.strokeStyle='#8c482f';c.lineWidth=.55;
  c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(edge*.5,-9-lift,edge,-7-lift);
  c.lineTo(edge,-2-lift);c.quadraticCurveTo(edge*.5,-4-lift,0,0);c.closePath();c.fill();c.stroke();
 }else if(id==='staff'||id==='starter'){
  c.fillStyle=color;
  for(let k=0;k<4;k++){
   const a=progress*pi*2+k*pi/2,r=3+9*(1-energy);
   c.fillRect(Math.cos(a)*r-1,Math.sin(a)*r-1,2,2);
  }
  c.fillStyle='#fcffff';c.beginPath();c.moveTo(0,-5*energy);c.lineTo(3*energy,0);
  c.lineTo(0,5*energy);c.lineTo(-3*energy,0);c.fill();
 }else if(id==='orb'){
  for(let d of [-1,1]){
   const a=progress*2*pi+d*pi/2;
   c.beginPath();c.arc(0,0,10-energy*2,a,a+1.9);c.stroke();
   c.fillStyle='#ffecff';c.fillRect(Math.cos(a)*(10-energy*2)-1,Math.sin(a)*(10-energy*2)-1,2,2);
  }
 }else{
  c.fillStyle='#ffdf68';
  for(let i=0;i<5;i++){
   const t=(progress*2+i*.2)%1;
   c.fillRect(Math.sin(i*3+t*4)*5,-4-10*t,1.3,2);
  }
 }
}
export function spellPose(p,pose,time=0){
 const {row,clip,progress:t}=pose,side=row<4?-1:1;
 const id=Object.hasOwn(styles,p.equipment?.weapon?.baseId)?p.equipment.weapon.baseId:'starter';
 const [charge,release,high,start,end,color]=styles[id];
 const book=id==='grimoire',ult=clip==='special',casting=ult||clip==='attack';
 const gait=(p.mageWalkDistance??p.walkDistance??0)/96;
 const phase=(gait-Math.floor(gait))*8;
 const walk=clip==='walk'||(casting&&p.moving);
 const stride=walk?Math.sin(phase*pi/4):0;
 const wind=casting?Math.max(0,Math.min(1,(t-.06)/.22,(.5-t)/.18)):0;
 const fire=casting?Math.max(0,Math.min(1,(t-.32)/.18,(.92-t)/.26)):0;
 const dash=clip==='dash'?Math.sin(t*pi):0,hit=clip==='hurt'?Math.sin(t*pi):0;
 const rest=Math.sin(time*2.35);
 let key=walk?[8,10,1,11,15,13,2,14][Math.floor(phase)]:7;
 if(casting&&t>=.055&&t<.945){
  // The actual release frame spans the game's hit time at 50%.
  key=t<.2?12:t<.4?start:t<.735?end:t<.86?12:0;
 }
 if(clip==='dash')key=t<.14?12:t<.79?9:t<.91?11:8;
 
 if(clip==='hurt')key=t<.6?4:t<.81?12:0;
 if(clip==='death')key=t<.15?4:t<.29?12:6;
 const floor=key===6,profile=row%4===2;
 const x=grips[key][row*2],y=grips[key][row*2+1];
 const bent=profile&&[0,7,8,15].includes(key);
 const ax=bent?60+side*30:x,ay=bent?y-6:y;
 let angle=side*(key===9?-1.35:floor?1.56:book?.08+wind*charge+fire*(ult?high:release):
  (bent?.27:profile?.58:.53)*(1-fire-wind)+wind*charge+fire*(ult?high:release)+.09*stride+.42*dash+.22*hit);
 const lean=side*(dash*.13-hit*.13+fire*(id==='flamestaff'?.075:.045)-wind*.055);
 // The long-stride artwork has a wider cape. Keep the hood over the same
 // screen position as the passing poses instead of centering the whole cape.
 const step=key===1||key===2;
 const shift=step?[0,3,5,4,0,-4,-5,-3][row]:0;
 const ox=shift+(walk?stride*.65:0),oy=floor?0:-Math.abs(stride)*2-dash*3-fire*(ult?4:0);
 let reach=book?0:floor?20:25-fire*6;
 // Slide the staff through the closed fist rather than fixing it to one
 // point on the shaft. Never let the hand leave the wrapped portion.
 const locomotion=walk&&(!casting||t<.055||t>=.945);
 if(!book&&(locomotion||clip==='idle')){
  const target=profile?37:row===0||row===4?30:34;
  const rx=side*(target+1.2*stride)-ox-(ax-60)*unit;
  const ry=52+Math.abs(stride)*2+oy+(ay-115)*unit;
  angle=Math.atan2(rx,ry);
  reach=Math.max(14,Math.min(31,Math.hypot(rx,ry)));
 }
 if(!book&&key===12)angle=side*Math.max(.52,Math.abs(angle));
 let dx=(ax-60)*unit+(book?side*(floor?9:13):0)+Math.sin(angle)*reach;
 let dy=(ay-115)*unit-(book&&!floor?4:0)-Math.cos(angle)*reach;
 if(book&&locomotion){
  // The open folio floats beside the wrist through the two contact poses.
  dx=side*(profile?32:29)-ox+stride;
  dy=-35-oy-2*Math.abs(stride);
 }
 return {row,key,side,bent,x,y,ax,ay,id,book,angle,color,dx,dy,lean,ox,oy,fire,wind,ult,dash,stride,rest,
  tipX:dx*Math.cos(lean)-dy*Math.sin(lean)+ox,tipY:dx*Math.sin(lean)+dy*Math.cos(lean)+oy};
}
export function paintSorceress(c,p,pose,time,art){
 const m=spellPose(p,pose,time),{row,key,id,book,angle,color,dx,dy,fire,wind}=m;
 const [left,top,w,h,cx,cy]=focus[id];
 const sx=row*240,sy=(key%10)*240,sheet=key>=10?art.motion:art.atlas;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.translate(Math.round(p.x)+m.ox,p.y+m.oy);c.rotate(m.lean);
 if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.65;
 const weapon=()=>{
  if(book&&pose.clip==='walk'){
   c.save();c.fillStyle='#ffce5c';
   for(const f of [.35,.58,.78]){
    c.globalAlpha=.55;
    c.fillRect(dx*f+(m.ax-60)*unit*(1-f),dy*f+(m.ay-115)*unit*(1-f),1.2,1.2);
   }
   c.restore();
  }
  c.save();c.translate(dx,dy);c.rotate(angle);
  const energy=Math.min(1,fire+wind*.65),scale=(book?22:54)/h;
  if(energy){c.shadowColor=color;c.shadowBlur=5*energy}
  c.drawImage(art.weapons,left*2,top*2,w*2,h*2,(left-cx)*scale,(top-cy)*scale,w*scale,h*scale);
  if(energy){
   c.fillStyle=c.strokeStyle=color;c.lineWidth=1;c.globalAlpha*=energy;
   drawAccent(c,id,pose.progress,color);
   focusMotion(c,id,pose.progress,energy,color);
   if(book){
    for(let i=0;i<3;i++){const y=-7-i*2-fire*4;c.fillRect(-6+i*4,y,2,2)}
   }else if(id==='orb'){
    c.beginPath();c.arc(0,0,6+energy*4,0,2*pi);c.stroke();
   }else if(id==='flamestaff'){
    for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*3-2,-3);c.lineTo(i*4,-8-fire*(i?3:7));c.lineTo(i*3+2,-3);c.fill()}
   }else{
    c.rotate(energy*pi/2);c.fillRect(-8,-.6,16,1.2);c.fillRect(-.6,-8,1.2,16);
   }
  }
  c.restore();
 };
 const behind=key===9||(row>=3&&row<=5&&key!==6&&!book);
 if(behind)weapon();
 const body=()=>{
  if(pose.clip==='idle')idleBody(c,sheet,sx,sy,row,time);
  else if(!paintStride(c,p,pose,[sheet,sx,sy,240],(r,k)=>[k>=10?art.motion:art.atlas,r*240,(k%10)*240,240],
   -40,-115*unit,-m.oy,[8,10,1,11,15,13,2,14],9))
   c.drawImage(sheet,sx,sy,240,240,-40,-115*unit,80,80);
 };
 body();
 if(m.bent){
  // The near arm bends forward, with the cuff behind the fingers.
  c.save();c.translate((m.x-60)*unit,(m.y-115)*unit);c.scale(m.side,1);
  c.lineCap='round';
  for(const [width,ink,offset] of [[9,'#190d21',0],[7,'#562054',0],[3,'#932e72',-1]]){
   c.lineWidth=width;c.strokeStyle=ink;c.beginPath();c.moveTo(0,offset);
   c.lineTo(7,offset);c.lineTo(17,-4+offset);c.stroke();
  }
  c.rotate(-.34);c.fillStyle='#ffb846';c.fillRect(13,-2,2,8);
  c.restore();
 }
 if(!behind){
  weapon();
  if(!book&&key!==6){
   c.save();c.beginPath();c.arc((m.ax-60)*unit,(m.ay-115)*unit,2.7,0,2*pi);c.clip();
   if(m.bent)c.translate((m.ax-m.x)*unit,(m.ay-m.y)*unit);
   body();c.restore();
  }
 }
 c.restore();
}
