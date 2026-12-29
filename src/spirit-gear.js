import {paintStride} from './combat-motion.js?v=0.127.0';
// The painting, projectile and servant link use the same weapon transform.
const ink='#160f23',gold='#efaa40',cream='#fff0b0',pi=Math.PI;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const steps=[3,1,2,12,15,13,14,18];
const poses={
 attack:[0,4,16,9,5,10,17,0],
 special:[4,16,9,6,6,5,17,0],
 summon:[0,4,16,6,6,9,17,0],
 dash:[1,11,11,11,11,11,2,3],
 hurt:[10,10,10,10,8,4,0,0],
 death:[10,10,8,7,7,7,7,7]
};
function poly(c,fill,pts,edge=ink,width=1.15){
 c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fillStyle=fill;c.fill();
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function line(c,color,w,...pts){
 c.beginPath();for(const p of pts)c.lineTo(...p);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function dot(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill();
}
function sigil(c,x,y,size,color){
 const points=Array.from({length:5},(_,i)=>[x+size*Math.sin(i*pi*.8),y-size*Math.cos(i*pi*.8)]);
 c.strokeStyle=color;c.lineWidth=.85;c.beginPath();c.arc(x,y,size+.6,0,pi*2);c.stroke();
 line(c,color,.7,...points,points[0]);
}
function book(c,m){
 const royal=m.id==='summonTome',width=royal?12:10;
 const leather=royal?'#5c1745':'#39244b';
 const hinge=1.8+m.open*4.4;
 const depth=royal?12:10;
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  poly(c,leather,[[0,-2],[width,-hinge-1],[width,depth-hinge+2],[0,depth+1]]);
  line(c,gold,1,[1,depth],[width-1,depth-hinge+1],[width-1,1-hinge]);
  const top=-hinge-1-3*m.open;
  poly(c,'#b37759',[[0,-2],[width,-hinge-1],[width,top-2],[2,-5],[0,-4]]);
  poly(c,'#ffdea0',[[0,-2],[width-1,-hinge-1],[width-1,top-2],[5,top],[0,-4]],null);
  line(c,cream,.9,[0,-4],[4,top],[width-1,top-2]);
  if(royal){
   poly(c,'#b74558',[[2,1],[width-2,-hinge+1],[width-2,depth-hinge-1],[2,depth-1]],gold,.75);
   dot(c,6,4-hinge*.4,2,ink);dot(c,6,4-hinge*.4,1.35,m.color);
  }else sigil(c,5.3,3.8-hinge*.43,3.05,gold);
  c.restore();
 }
 line(c,ink,3,[0,-2],[0,depth+1]);line(c,gold,1,[0,-2],[0,depth]);
 if(royal)poly(c,'#ec4565',[[3,depth-1],[6,depth-2],[6,depth+5],[4,depth+3],[3,depth+5]]);
 if(m.open>.15){
  // Page edges follow separate arcs around the spine.
  for(let leaf=0;leaf<(royal?3:2);leaf++){
   const u=ease((m.t-.11-leaf*.105)/.43),turn=Math.cos(pi*u);
   const lift=Math.sin(pi*u)*m.open;
   if(lift<.01)continue;
   const tip=turn*(width-1),h=-6-8*lift-3*m.open;
   poly(c,leaf%2?'#efd093':'#ffefbf',[[0,-3],[tip,-hinge-1],[tip+lift*2,h+2],[tip*.45,h],[0,-6]],'#ad633e',.65);
   line(c,'#aa7351',.55,[tip*.28,h+2],[tip*.75,h+3]);
  }
 }
}
function bell(c,m){
 c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.arc(0,-4,3,0,2*pi);c.stroke();
 line(c,ink,5,[0,-2],[0,4]);line(c,'#f8be5b',2.4,[0,-2],[0,4]);
 poly(c,'#ad5525',[[-9,15],[-7,12],[-5,5],[-3,3],[3,3],[5,5],[7,12],[9,15]]);
 poly(c,'#ffbd42',[[-7,13],[-5,8],[-4,5],[-1,4],[1,13]],null);
 line(c,cream,1.4,[-5,10],[-3,5],[-1,5]);
 line(c,ink,3.3,[-7,11],[7,11]);line(c,m.color,1.6,[-7,11],[7,11]);
 dot(c,0,8,3,ink);dot(c,0,8,1.9,m.color);
 poly(c,'#45213a',[[-10,15],[-8,13],[8,13],[10,15],[9,17],[-9,17]]);
 line(c,cream,1.4,[-9,14],[9,14]);line(c,gold,1.2,[-8,17],[8,17]);
 dot(c,m.clapper,18,2.4,ink);dot(c,m.clapper,18,1.6,gold);
}

const castTypes=['attack','special','summon'];
export function spiritPose(p,pose,time=0){
 const {row,clip,gait,frame}=pose;
 const t=Math.max(0,Math.min(1,pose.progress||0));
 const gear=p.equipment?.weapon?.baseId;
 const id=gear==='summonTome'||gear==='summonBell'?gear:'starter';
 const isBell=id==='summonBell';
 const color=isBell?'#79f8cb':id==='summonTome'?'#ff8adb':'#ea8cff';
 const casting=castTypes.includes(clip);
 const turning=p.spiritTurn>0&&(clip==="idle"||clip==="walk");
 const key=turning?19:clip==='walk'?steps[gait]:poses[clip]?.[frame]??0;
 const move=clip==='walk'||(p.moving&&casting);
 const bob=move?[0,-1.2,-.55,0,.2,-1,-.55,0][gait]:0;
 const breath=clip==='idle'?.76*Math.sin(time*2.65):0;
 const open=casting?ease(t/.45)*(1-ease((t-.62)/.38)):0;
 const pulse=casting?Math.max(0,1-Math.abs(t-.5)*5):0;
 const side=row>4?1:row===0?0:-1;
 const drop=clip==='death'?ease(t/.55):0;
 const sway=move?Math.sin(gait*pi/4):0;
 const [gx,gy]=sockets[row][key];
 const x=Math.round(p.x)+(gx-50)*.8,y=Math.round(p.y)+(gy-97)*.8+bob+breath*.35;
 const wave=casting?Math.sin(2*pi*t):0;
 const angle=(isBell?.16:.055)*sway+(side||1)*(drop*1.15+wave*(isBell?.78:.19))+(isBell?wave*.18:0);
 const clapper=2.2*sway+wave*4;
 const localX=isBell?clapper:0,localY=isBell?18:-5-5*open;
 const source={x:x+localX*Math.cos(angle)-localY*Math.sin(angle),y:y+localX*Math.sin(angle)+localY*Math.cos(angle)};
 return {id,isBell,color,clip,row,key,gait,move,t,casting,x,y,angle,open,pulse,clapper,source,bob,breath};
}
function glow(c,x,y,rad,color){
 const g=c.createRadialGradient(x,y,0,x,y,rad);
 g.addColorStop(0,color+'c0');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);
}
function gear(c,m){
 c.save();c.translate(m.x,m.y);c.rotate(m.angle);
 if(m.isBell)bell(c,m);else book(c,m);
 for(const sign of m.isBell?[1]:[-1,1]){
  const x=m.isBell?0:sign*(m.id==='summonTome'?11:9),y=m.isBell?0:3-m.open*2;
  c.save();c.translate(x,y);c.scale(sign,1);
  const curl=m.isBell?Math.abs(m.angle):m.open;
  poly(c,'#492348',[[-2,-3],[2,-3.6],[4,0],[2,3.4],[-2,3]]);
  for(let j=0;j<3;j++){
   const yy=j*1.65-1.6,reach=1.6+curl*(j===1?1.5:.7);
   line(c,ink,1.9,[2,yy],[-reach,yy+.4]);
   line(c,'#ac6b95',1,[1.6,yy-.2],[-reach,yy+.1]);
  }
  line(c,ink,2.7,[1,-2],[-1,-3-curl]);
  line(c,'#dc9cba',1.45,[1,-2.4],[-1,-3.2-curl]);c.restore();
 }
 c.restore();
 const {x,y}=m.source;
 if(m.casting){
  glow(c,x,y,6+12*m.open,m.color);
  if(m.isBell&&m.pulse){
   c.save();c.globalAlpha*=m.pulse;c.strokeStyle=m.color;c.lineWidth=1.2;
   c.beginPath();c.ellipse(x,y,11+14*(1-m.pulse),5+6*(1-m.pulse),0,0,2*pi);c.stroke();c.restore();
  }
  for(let i=0;i<5;i++){
   const a=m.t*pi*2+i*2*pi/5,r=12*m.open;
   dot(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.58,m.open,m.color);
  }
  if(!m.isBell&&m.open>0){
   c.save();
   for(let i=0;i<6;i++){
    const u=(m.t*1.45+i/6)%1;
    const px=x+Math.sin(7*u+i*4)*(4+6*u),py=y-2-u*23;
    c.globalAlpha=m.open*Math.sin(pi*u)*.85;
    glow(c,px,py,4,'#af49ff');
    line(c,'#cb82ff',1,[px,py],[px+Math.cos(i+u*5),py+2.5]);
    dot(c,px,py,.9,'#ffdeff');
   }
   c.restore();
  }
  dot(c,x,y,m.pulse*3,'#fffada');
 }
}

function sleeve(c,from,to){
 if(Math.hypot(from[0]-to[0],from[1]-to[1])<3)return;
 for(const [color,width] of [[ink,9],['#562260',6],['#a04c93',2]])line(c,color,width,from,to);
 c.save();c.translate(...to);c.rotate(Math.atan2(to[1]-from[1],to[0]-from[0]));
 line(c,gold,1.3,[-3,-3],[-3,3]);c.restore();
}
export function drawSpirit(c,p,pose,time,image){
 const m=spiritPose(p,pose,time);
 const {row,key,breath,bob}=m;
 const ox=Math.round(p.x),oy=Math.round(p.y);
 c.save();c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(p.hp>0&&p.invulnerable>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.7;
 if((m.clip==='summon'||m.clip==='special')&&m.open>.01){
  c.save();c.translate(ox,oy);c.scale(1,.38);c.rotate(m.t*pi);
  c.globalAlpha*=m.open*.9;sigil(c,0,0,22+8*m.open,m.color);
  c.restore();
 }
 const stride=!p.combatMotion&&m.move&&m.casting?steps[m.gait]:key;
 const high=key===6;
 const width=80;
 const back=row>=3&&row<=5;
 const [hx,hy]=sockets[row][stride];
 const palm=[ox+(hx-50)*.8,oy+(hy-97)*.8+bob+breath*.35];
 const body=()=>{
  if(!paintStride(c,p,pose,[image,row*200,stride*200,200],(r,k)=>[image,r*200,k*200,200],
   ox-width/2,oy-77.6+bob+breath,oy,steps,11))
   c.drawImage(image,row*200,stride*200,200,200,ox-width/2,oy-77.6+bob+breath,width,80-breath);
 };
 if(back&&!high&&key!==7&&key!==11){
  sleeve(c,palm,[m.x,m.y]);gear(c,m);body();
 }else{
  body();
  if(stride!==key)sleeve(c,palm,[m.x,m.y]);
  gear(c,m);
 }
 if(m.casting&&m.pulse>0){
  const {x,y}=m.source;
  glow(c,x,y,6*m.pulse,m.color);
  dot(c,x,y,2.1*m.pulse,'#fffcec');
 }
 c.restore();return true;
}

// Native glove centres, by view and painted key.
const sockets=[
 [[50,65],[51,62],[52,62],[51,64],[50,60],[49,59],[25,37],[46,86],[50,63],[49,59],[49,55],[46,68],[50,64],[52,60],[49,62],[50,65],[47,61],[47,59],[50,64],[53,63]],
 [[48,65],[46,62],[39,63],[45,65],[46,61],[34,56],[24,42],[43,86],[46,63],[36,59],[34,56],[39,70],[45,65],[39,60],[41,61],[39,73],[43,60],[44,60],[45,63],[43,64]],
 [[38,65],[34,62],[27,64],[37,65],[38,61],[22,56],[26,47],[36,86],[40,65],[29,60],[28,58],[27,74],[36,65],[39,62],[36,62],[38,66],[34,58],[32,61],[35,65],[34,65]],
 [[27,62],[23,54],[18,56],[26,60],[27,58],[16,47],[17,35],[27,84],[27,60],[23,53],[18,49],[23,69],[25,60],[22,52],[18,45],[21,66],[22,56],[24,60],[25,63],[23,62]],
 [[24,60],[23,58],[20,57],[25,61],[26,57],[20,51],[18,37],[28,83],[24,60],[20,57],[18,55],[18,68],[24,67],[22,62],[20,60],[25,65],[23,57],[24,61],[24,60],[24,60]],
 [[71,60],[76,54],[78,60],[72,62],[73,59],[82,47],[81,37],[72,82],[72,60],[77,54],[76,60],[74,68],[69,61],[77,54],[77,59],[76,64],[78,55],[79,60],[77,61],[77,63]],
 [[54,64],[56,64],[70,65],[57,64],[52,60],[72,56],[77,42],[55,85],[54,63],[76,56],[68,59],[56,72],[53,63],[55,60],[64,63],[55,64],[67,60],[68,63],[63,62],[65,62]],
 [[50,65],[54,63],[61,64],[55,63],[53,63],[71,57],[77,42],[57,86],[50,65],[68,60],[69,58],[56,71],[51,62],[62,60],[69,64],[56,72],[54,58],[56,63],[56,62],[59,63]]
];
