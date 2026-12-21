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
 [28,69,75,71,74,72,57,74,86,71,88,71,50,71,46,71]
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
 const [atlas,weapons]=await Promise.all(['mage96','foci94'].map(async name=>{
  const image=new Image();image.src=new URL('../assets/'+name+'.webp',import.meta.url).href;
  await image.decode();return image;
 }));
 if(atlas.width!==1920||atlas.height!==grips.length*240||weapons.width!==1320||weapons.height!==660)throw Error('Mage art dimensions');
 return {atlas,weapons};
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
 const wind=casting?Math.max(0,1-Math.abs(t-.29)/.22):0;
 const fire=casting?Math.max(0,Math.min(1,(t-.32)/.18,(.92-t)/.26)):0;
 const dash=clip==='dash'?Math.sin(t*pi):0,hit=clip==='hurt'?Math.sin(t*pi):0;
 const rest=Math.sin(time*2.7);
 let key=walk?[8,1,1,8,8,2,2,8][Math.floor(phase)]:7;
 if(casting&&t>=.1&&t<.89)key=t<.4?start:t<.76?end:start;
 if(clip==='dash')key=t<.12?8:t<.84?9:8;
 if(clip==='idle'&&rest<-.82)key=0;
 if(clip==='hurt')key=t<.77?4:0;
 if(clip==='death')key=t<.2?4:6;
 const floor=key===6,profile=row%4===2;
 const x=grips[key][row*2],y=grips[key][row*2+1];
 const bent=profile&&[0,7,8].includes(key);
 const ax=bent?60+side*30:x,ay=bent?y-6:y;
 const angle=side*(key===9?-1.35:floor?1.56:book?.08+wind*charge+fire*(ult?high:release):
  (bent?.27:profile?.58:.53)*(1-fire-wind)+wind*charge+fire*(ult?high:release)+.09*stride+.42*dash+.22*hit);
 const lean=side*(dash*.13-hit*.13+fire*(id==='flamestaff'?.075:.045)-wind*.055);
 const ox=walk?stride*1.1:0,oy=floor?0:-Math.abs(stride)*2-dash*3-fire*(ult?4:0);
 const reach=book?0:floor?20:25-fire*6;
 const dx=(ax-60)*unit+(book?side*(floor?9:13):0)+Math.sin(angle)*reach;
 const dy=(ay-115)*unit-(book&&!floor?4:0)-Math.cos(angle)*reach;
 return {row,key,side,bent,x,y,ax,ay,id,book,angle,color,dx,dy,lean,ox,oy,fire,wind,ult,dash,stride,rest,
  tipX:dx*Math.cos(lean)-dy*Math.sin(lean)+ox,tipY:dx*Math.sin(lean)+dy*Math.cos(lean)+oy};
}
export function paintSorceress(c,p,pose,time,art){
 const m=spellPose(p,pose,time),{row,key,id,book,angle,color,dx,dy,fire,wind}=m;
 const [left,top,w,h,cx,cy]=focus[id];
 const sx=row*240,sy=key*240;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.translate(Math.round(p.x)+m.ox,p.y+m.oy);c.rotate(m.lean);
 if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.65;
 const weapon=()=>{
  c.save();c.translate(dx,dy);c.rotate(angle);
  const energy=fire+wind*.65,scale=(book?22:54)/h;
  if(energy){c.shadowColor=color;c.shadowBlur=5*energy}
  c.drawImage(art.weapons,left*2,top*2,w*2,h*2,(left-cx)*scale,(top-cy)*scale,w*scale,h*scale);
  if(energy){
   c.fillStyle=c.strokeStyle=color;c.lineWidth=1;c.globalAlpha*=energy;
   drawAccent(c,id,pose.progress,color);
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
  const bob=pose.clip==='idle'?m.rest*.9:0;
  c.drawImage(art.atlas,sx,sy,240,240,-40,-115*unit+bob,80,80-bob);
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
