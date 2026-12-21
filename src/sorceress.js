// Artwork uses two source pixels per authored coordinate. All poses share a
// 72px standing height. Positions below are local to the individual turnarounds.
const arms=[
 [55,109,61,84,-1],[56,109,62,85,-1],[78,109,81,84,-1],[60,108,66,84,-1],
 [114,108,108,84,1],[110,108,105,84,1],[83,109,80,84,1],[111,108,104,84,1]
];
const feet=[[68,103],[67,98],[77,89],[67,98],[69,103],[68,99],[76,89],[66,98]];
const focus={
 starter:[12,3,109,323,66,50],staff:[128,4,131,322,193,60],
 orb:[267,5,111,321,320,63],grimoire:[378,99,170,168,463,163],
 flamestaff:[542,3,114,323,598,55]
};
const unit=.46,pi=Math.PI;
function canvas(){
 const a=document.createElement('canvas');a.width=a.height=330;return a;
}
export async function loadSorceress(){
 const [atlas,weapons]=await Promise.all(['mage94','foci94'].map(async name=>{
  const image=new Image();image.src=new URL('../assets/'+name+'.webp',import.meta.url).href;
  await image.decode();if(image.width!==1320||image.height!==660)throw Error('Mage art dimensions');
  return image;
 }));
 const views=arms.map(([x,y,u,v,side],row)=>{
  const body=canvas(),sleeve=canvas(),g=body.getContext('2d'),a=sleeve.getContext('2d');
  g.drawImage(atlas,row%4*330,Math.floor(row/4)*330,330,330,0,0,330,330);
  const mask=new Path2D();
  mask.moveTo((u-9)*2,(v-2)*2);mask.lineTo((u+9)*2,(v-2)*2);
  mask.lineTo((x+10)*2,(y-4)*2);mask.lineTo((x+7)*2,(y+8)*2);
  mask.lineTo((x-8)*2,(y+8)*2);mask.lineTo((x-10)*2,(y-5)*2);mask.closePath();
  a.clip(mask);a.drawImage(body,0,0);
  g.globalCompositeOperation='destination-out';g.fill(mask);
  g.globalCompositeOperation='destination-over';g.fillStyle='#381545';
  g.beginPath();g.ellipse((x-side*9)*2,(y-10)*2,row%4===2?39:19,34,0,0,2*pi);g.fill();
  return {body,sleeve};
 });
 return {views,weapons};
}
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
export function spellPose(p,pose){
 const {row,clip,progress:t}=pose,[x,y,u,v,side]=arms[row];
 const gait=(p.mageWalkDistance??p.walkDistance??0)*2*pi/96;
 const walking=clip==='walk'||p.moving&&['attack','special'].includes(clip);
 const stride=walking?Math.sin(gait):0;
 const cast=clip==='attack'||clip==='special',ult=clip==='special';
 const wind=cast?smooth(t/.34)*(1-smooth((t-.34)/.16)):0;
 const fire=cast?smooth((t-.34)/.16)*(1-smooth((t-.62)/.36)):0;
 const dash=clip==='dash'?Math.sin(t*pi):0,hit=clip==='hurt'?Math.sin(pi*t):0;
 const fall=clip==='death'?smooth(t/.8):0;
 const spread=[.12,.28,.66,.45,.2,.45,.66,.28][row];
 const tilt=-side*(spread+wind*.36+fire*(1.55-spread)+dash*.42-hit*.3+stride*.13);
 const ax=u+(x-u)*Math.cos(tilt)-(y-v)*Math.sin(tilt);
 const ay=v+(x-u)*Math.sin(tilt)+(y-v)*Math.cos(tilt);
 const id=p.equipment?.weapon?.baseId||'starter',book=id==='grimoire';
 const angle=side*(spread*.58+stride*.045+wind*.03+fire*(ult?.2:1.18-spread*.58)-dash*.25-hit*.18+fall*.36);
 const reach=book?13:25;
 const dx=(ax-82)*unit+side*2+Math.sin(angle)*reach;
 const dy=(ay-159)*unit-6-Math.cos(angle)*reach;
 const lean=side*(fall*1.48+dash*.32-hit*.2+fire*.08-wind*.08);
 const oy=fall*8-Math.abs(stride)*1.6+dash*3-fire*(ult?4:0)+hit*2;
 const ox=-side*fall*32;
 return {row,id,book,angle,ax,ay,tilt,ox,oy,lean,stride,fire,wind,ult,dash,fall,
  tipX:dx*Math.cos(lean)-dy*Math.sin(lean)+ox,tipY:dx*Math.sin(lean)+dy*Math.cos(lean)+oy};
}
export function paintSorceress(c,p,pose,time,art){
 const m=spellPose(p,pose),{row,id,angle,ax,ay,stride,fire,wind,fall}=m;
 const [x,y,u,v,side]=arms[row],{body,sleeve}=art.views[row];
 const [left,top,w,h,cx,cy]=focus[id]||focus.starter;
 const step=-Math.sin(row*pi/4);
 const breath=pose.clip==='idle'?Math.sin(time*2.7):0;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.translate(Math.round(p.x)+m.ox,p.y+m.oy);c.rotate(m.lean);
 if(p.invulnerable>0&&p.hp>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.65;
 c.scale(unit,unit);c.translate(-82,-159);
 const weapon=()=>{
  c.save();c.translate(ax+side*2/unit,ay-6/unit);c.rotate(angle);
  c.translate(0,-(m.book?13:25)/unit);
  if(fire||wind){c.shadowColor=id==='flamestaff'?'#ff7335':'#82eaff';c.shadowBlur=6*(fire+wind)}
  const scale=(m.book?24:60)/(h*unit);
  c.drawImage(art.weapons,left*2,top*2,w*2,h*2,(left-cx)*scale,(top-cy)*scale,w*scale,h*scale);
  c.restore();
 };
 // Legs alternate around the planted foot. Their upper edges stay under the hem.
 const split=(feet[row][0]+feet[row][1])/2;
 for(const d of [-1,1]){
  const start=d<0?0:split,width=d<0?split:165-split;
  const advance=d*stride;
  c.drawImage(body,start*2,258,width*2,72,start+advance*step*9,129-Math.max(0,advance)*8+Math.abs(stride)*3,width,36);
 }
 const rear=row>=3&&row<=5;
 if(rear)weapon();
 // Independent cloth bands follow the pelvis with increasing lag toward the hem.
 for(let j=135;j>=91;j-=4){
  const shift=Math.round((j-91)/44*(stride*4-side*m.dash*6+side*fire*3));
  c.drawImage(body,0,j*2,330,10,shift,j,165,5);
 }
 c.drawImage(body,0,0,330,186,0,breath*1.6,165,93-breath*1.6);
 if(!rear)weapon();
 c.save();c.translate(u,v);c.rotate(m.tilt);c.drawImage(sleeve,-u,-v,165,165);c.restore();
 c.restore();
}
