import {hunterPose} from './hunter-motion.js?v=0.75.1';

let active=false;
export const rangerReady=()=>active;
export function createRanger(fallback){
 if(typeof document==='undefined'||typeof Image==='undefined')return fallback();
 const model={
  ready:false,failed:false,identity:true,
  draw(c,p,time=0){
   if(!this.ready)return false;
   if(this.legacy)return this.legacy.draw(c,p,time);
   return paintRanger(c,p,hunterPose(p,time),time,this.ranger);
  },
  preview(c,width,height,time=0){
   if(!this.ready)return false;
   c.clearRect(0,0,width,height);c.save();
   const scale=Math.min(width,height)/100;
   c.translate(width/2,height*.9);c.scale(scale,scale);
   this.draw(c,{kind:'hunter',hp:100,x:0,y:0,direction:{x:0,y:1}},time);
   c.restore();return true;
  }
 };
 model.loading=Promise.all(['ranger98','stride98'].map(async name=>{
  const img=new Image();
  img.src=new URL('../assets/'+name+'.webp',import.meta.url).href;
  await img.decode();
  if(img.width!==1920||img.height!==1920)throw Error('Invalid ranger sheet');
  return img;
 })).then(art=>{model.ranger=art;active=true;model.ready=true}).catch(async error=>{
  console.warn('Using hunter fallback',error);
  model.legacy=fallback();await model.legacy.loading;
  model.ready=model.legacy.ready;model.failed=!model.ready;
 });
 return model;
}
const equipment={
 starter:[16,7,'#ad5828','#ffca62'],
 bow:[19,8,'#894028','#ffe494'],
 crossbow:[13,5,'#53607b','#fcb652'],
 longbow:[24,10,'#9b4a1f','#ffe5a0'],
 thornbow:[20,9,'#347337','#baff79']
};
const line=(c,points,color,width)=>{
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.stroke();
};
function weapon(c,m){
 const {id,mount,angle,tension,armed,cast,progress,ult}=m;
 const [size,depth,wood,trim]=equipment[id],cross=id==='crossbow';
 const ink='#1c1020',nock=-depth-tension*(cross?6:11);
 c.save();c.translate(mount.x,mount.y);c.rotate(angle);
 c.lineJoin='round';c.lineCap='round';
 if((ult||m.charged)&&cast){c.shadowColor='#c3ff78';c.shadowBlur=6*tension}
 if(m.charged&&armed){
  c.strokeStyle='#ffe18a';c.lineWidth=1;
  c.beginPath();c.arc(m.reach,0,6-3*tension,0,Math.PI*2);c.stroke();
 }
 const tipX=-depth-tension*3,tipY=size-tension*1.6;
 const chord=[[tipX,-tipY],[nock,0],[tipX,tipY]];
 line(c,chord,ink,1.9);line(c,chord,armed?'#fff9c9':'#e4bc85',.85);
 for(const d of [-1,1]){
  const limb=cross?[[0,0],[0,d*6],[tipX,d*tipY]]:
    [[0,0],[-1,d*size*.43],[tipX*.68,d*size*.83],[tipX,d*tipY]];
  line(c,limb,ink,4.2);line(c,limb,wood,2.7);
  line(c,limb.map(([x,y])=>[x+.6,y]),trim,.9);
  line(c,[[tipX,d*tipY],[tipX+1.6,d*(tipY-1.6)]],trim,2);
  if(id==='thornbow'){
   for(const [x,y] of limb.slice(1,3)){
    line(c,[[x,y],[x+3,y-d*2],[x+1,y]],'#224526',2);
    line(c,[[x,y],[x+3,y-d*2]],trim,1);
   }
  }
  if(id==='bow')line(c,[[-1,d*6],[-2,d*9]],'#e58432',2.2);
 }
 if(cross){
  const stock=[[-17,2],[-12,0],[6,0]];
  line(c,stock,ink,7);line(c,stock,'#a4562d',5);line(c,stock,'#e6b369',2);
  for(const x of [-11,2])line(c,[[x,-2],[x,2]],'#a9c1d9',2);
 }else{
  line(c,[[0,-4],[0,4]],'#452326',4);
  for(let y=-4;y<=4;y+=4)line(c,[[-1,y],[1,y]],trim,1.3);
 }
 if(armed){
  const tip=m.reach;
  line(c,[[nock,0],[tip,0]],ink,2.6);
  line(c,[[nock,0],[tip,0]],ult?'#c1ff7f':'#ffdc96',1.25);
  for(const d of [-1,1]){
   line(c,[[nock+4,0],[nock,d*2]],'#fff4d5',1.5);
   line(c,[[tip-3,d*2],[tip,0]],'#ceeaf0',1.4);
  }
 }
 if(cast&&progress>=.5&&progress<.65){
  c.globalAlpha*=(.65-progress)/.15;
  for(let i=-1;i<=1;i++)line(c,[[4,i*2],[10,i*4]],ult?'#affb63':trim,1);
 }
 c.restore();
}
// One complete cycle per 96 world pixels, with alternating contact and passing drawings.
const steps=[3,8,2,9,13,14,12,15];
export function rangerPose(p,pose){
 const {row,clip,progress:t}=pose,ult=clip==='special',cast=ult||clip==='attack';
 const id=Object.hasOwn(equipment,p.equipment?.weapon?.baseId)?p.equipment.weapon.baseId:'starter';
 const direction=pose.direction,side=row>=1&&row<=4?-1:1;
 const phase=(p.hunterWalkDistance??p.walkDistance??0)/96;
 const stride=clip==='walk'||cast&&p.moving?Math.sin(phase*2*Math.PI):0;
 let key=clip==='walk'?steps[pose.frame]:0;
 if(cast)key=t<.09?1:t<.25?11:t<.6?4:t<.77?5:t<.9?11:1;
 if(clip==='dash')key=t<.14?1:t<.8?10:t<.94?9:0;
 if(clip==='hurt')key=t<.64?6:1;
 if(clip==='death')key=t<.2?6:t<.32?1:7;
 const cross=id==='crossbow';
 const tension=cast?Math.max(0,Math.min(1,cross?1:t/.43,(.565-t)/.065)):0;
 const armed=cast&&t>=.09&&t<=.5;
 let [gx,gy]=hands[key][row];
 if(row===0||row===4){
  const axial=vertical[key][row===0?0:1];
  if(axial)[gx,gy]=axial;
 }
 const lift=-Math.abs(stride)*1.6-(clip==='dash'?3*Math.sin(t*Math.PI):0);
 const mount={x:Math.round(p.x)+(gx-60)*2/3,y:Math.round(p.y)+(gy-115)*2/3+lift};
 const aim=Math.atan2(direction.y,direction.x);
 const angle=cast?aim:
  key===7?(cross?0:Math.PI/2):key===10?-Math.PI/2:
  Math.PI/2-side*((clip==='walk'?.24:.42)+.065*stride);
 const reach=cross?11:10;
 const charged=cast&&p.heroAction?.charged;
 return {row,key,side,id,angle,reach,mount,lift,cast,ult,armed,tension,charged,progress:t};
}
export function rangerShot(p,action=p.heroAction){
 const pose=hunterPose(p,0,action),m=rangerPose(p,pose);
 const {mount,reach,angle}=m;
 const x=mount.x+reach*Math.cos(angle),y=mount.y+reach*Math.sin(angle);
 const d=pose.direction,target=action?.target||{x:p.x+d.x*260,y:p.y+d.y*260-27};
 const dx=target.x-x,dy=target.y-y,length=Math.hypot(dx,dy);
 const aim=length>1e-6?{x:dx/length,y:dy/length}:{x:Math.cos(angle),y:Math.sin(angle)};
 return {x,y,mount,reach,aim,angle:Math.atan2(aim.y,aim.x),face:Math.abs(d.x)>Math.abs(d.y)?d.x<0?'left':'right':d.y<0?'up':'down'};
}
export function paintRanger(c,p,pose,time,art){
 const m=rangerPose(p,pose),{key,row,mount}=m;
 const sheet=art[key>>3],sx=row*240,sy=(key%8)*240;
 const x=Math.round(p.x)-40,y=Math.round(p.y)+m.lift-115*2/3;
 const idle=pose.clip==='idle';
 const breath=idle?Math.sin(time*2.35)*.8:0;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(p.hp>0&&p.invulnerable>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.65;
 const body=()=>{
  if(!idle)c.drawImage(sheet,sx,sy,240,240,x,y,80,80);
  else{
   // Keep the planted boots stationary while the scarf follows the shoulders.
   c.drawImage(sheet,sx,sy+172,240,68,x,y+172/3,80,68/3);
   c.drawImage(sheet,sx,sy+110,240,64,x+Math.sin(time*2-.25)*.35,y+110/3+breath,80,64/3-breath);
   c.drawImage(sheet,sx,sy,240,112,x,y+breath,80,112/3);
  }
 };
 const behind=key!==7&&(row>=3&&row<=5||key===10);
 if(behind)weapon(c,m);
 body();
 if(idle&&Math.abs((time+1.3)%3.7-2.5)<.073){
  for(const [u,v] of eyes[row]){
   const X=x+u*2/3,Y=y+v*2/3+breath;
   c.fillStyle='#ed9b63';c.fillRect(X-2,Y-1.6,4,3);
   c.fillStyle='#301914';c.fillRect(X-2,Y,4,1);
  }
 }
 if(!behind){
  weapon(c,m);
  if(key!==7){
   c.save();c.beginPath();c.arc(mount.x,mount.y,2.9,0,Math.PI*2);c.clip();body();c.restore();
  }
 }
 c.restore();return true;
}
// Grips measured in half-size cells, S SW W NW N NE E SE.
const hands=[
 [43,84,41,84,60,84,39,84,81,84,81,83,65,84,86,84],
 [48,73,41,73,40,70,37,70,83,70,82,68,82,68,83,70],
 [46,68,33,69,32,67,34,67,81,70,86,67,90,68,86,66],
 [50,70,38,69,37,68,37,70,77,68,85,66,84,66,82,66],
 [92,59,23,58,24,59,23,58,27,58,95,58,97,58,97,58],
 [99,59,20,59,21,59,20,59,25,58,99,58,100,58,100,58],
 [53,62,40,62,38,59,39,60,78,61,79,59,81,59,82,60],
 [48,110,39,110,37,110,38,110,81,110,82,110,83,110,80,110],
 [46,66,41,66,34,65,37,67,81,69,85,64,84,66,87,68],
 [49,72,38,74,35,70,37,72,80,74,82,73,82,70,87,72],
 [35,81,49,82,81,82,64,82,87,79,70,80,38,81,40,80],
 [89,70,25,73,18,70,16,68,86,68,99,68,103,68,101,68],
 [46,68,33,66,29,67,34,68,81,70,88,67,87,66,86,67],
 [50,70,38,68,37,67,35,66,77,68,84,69,82,68,83,67],
 [46,66,33,67,35,66,36,64,81,69,85,69,86,66,80,64],
 [49,72,33,74,38,70,36,72,80,74,84,72,84,70,82,74]
].map(points=>Array.from({length:8},(_,r)=>points.slice(2*r,2*r+2)));
// The two axial views keep the weapon on the shooting arm as the string is drawn.
const vertical=[
 [[88,84],[34,84]],[[81,73],[36,70]],[[88,73],[34,73]],[[87,70],[35,70]],
 [null,null],[null,null],[[78,63],[38,62]],[null,null],
 [[86,73],[34,70]],[[87,79],[34,74]],[[80,81],[42,78]],[null,[35,79]],
 [[88,73],[34,73]],[[87,70],[35,70]],[[86,73],[34,70]],[[87,79],[34,74]]
];
const eyes=[[[57,40],[70,40]],[[52,40],[63,40]],[[45,40]],[],[],[],[[78,40]],[[63,40],[75,40]]];
