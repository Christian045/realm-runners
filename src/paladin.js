import {paintStride} from './combat-motion.js?v=0.127.0';
import {knightPose,KNIGHT_CLIPS} from './knight-animation.js?v=0.127.0';

let ready=false;
export async function loadPaladin(){
 const image=new Image();
 image.src=new URL('../assets/crusader994.webp',import.meta.url).href;
 await image.decode();
 if(image.width!==2400||image.height!==3200)throw Error('Incomplete knight atlas');
 ready=true;return image;
}
const ink='#201626',gold='#efae4c',light='#fff6cd';
function polygon(c,color,points,edge=ink,width=1.5){
 c.beginPath();c.moveTo(...points[0]);for(const pt of points.slice(1))c.lineTo(...pt);
 c.closePath();c.lineJoin='round';if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}c.fillStyle=color;c.fill();
}
function line(c,color,w,...points){
 c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
 c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function gem(c,x,y,r,color){
 polygon(c,color,[[x-r,y],[x,y-r],[x+r,y],[x,y+r]]);
 line(c,"#32152f99",1,[x-r*.6,y+1],[x,y+r*.7],[x+r*.5,y+1]);
 line(c,light,1,[x-r*.55,y],[x,y-r*.55],[x+r*.4,y]);
}

const pi=Math.PI;
const weapons={
 starter:[32,3.7,'#fff0c4',1.45], sword:[36,4.2,'#68f3ff',1.72],
 greatsword:[43,5.5,'#b295ff',2.2], duelist:[38,2.1,'#ff8383',.85], axe:[34,5,'#ffa33d',2.05]
};
function blade(c,m){
 const {id,grip,angle,heat,sweep}=m;
 const [L,w,hue]=weapons[id];
 c.save();c.translate(grip.x,grip.y);c.rotate(angle);
 c.lineCap='round';
 if(heat>.05){
  c.save();
  for(let i=0;i<5;i++){
   c.strokeStyle=i?hue:light;c.lineWidth=(5-i)*.8;
   c.beginPath();c.arc(0,0,L-1,-sweep*(i+1)*.18,-sweep*i*.18,sweep<0);c.stroke();
   c.globalAlpha*=.67;
  }
  c.restore();c.shadowColor=hue;c.shadowBlur=heat*4;
 }
 line(c,ink,6,[-8,0],[7,0]);line(c,'#8e4430',3,[-8,0],[7,0]);gem(c,-8,0,2.7,gold);
 if(id==='axe'){
  line(c,ink,6,[3,0],[L-3,0]);line(c,'#a15830',3.6,[3,0],[L-3,0]);
  polygon(c,'#526489',[[L-16,-12],[L-6,-10],[L,0],[L-6,10],[L-16,12],[L-11,4],[L-11,-4]]);
  line(c,'#e1fbff',1.8,[L-14,-12],[L-6,-10],[L,0],[L-6,10],[L-14,12]);
  gem(c,L-9,0,3.6,gold);gem(c,L-9,0,1.8,hue);
 }else{
  polygon(c,'#57658b',[[5,-w],[L-7,-w*.7],[L,0],[L-7,w*.7],[5,w]]);
  polygon(c,'#e1f3ff',[[6,-w],[L-7,-w*.7],[L,0],[6,0]],light,.6);
  line(c,ink,2,[7,0],[L-6,0]);line(c,hue,1,[7,0],[L-6,0]);
  if(id==='greatsword'||id==='sword')for(let t=13;t<L-6;t+=6)gem(c,t,0,1.6,hue);
  if(id==='duelist'){c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.arc(0,0,7,0,pi);c.stroke()}
  const h=w+4;
  polygon(c,gold,[[4,-3],[9,-h],[8,-3],[8,3],[9,h],[4,3]]);gem(c,6,0,2.6,hue);
 }
 c.restore();
}
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(t);
const impact=clip=>KNIGHT_CLIPS[clip].hitFrame/KNIGHT_CLIPS[clip].frames;
// Each track runs from ready to contact, then from contact to ready.
// Grip coordinates travel continuously between the painted gauntlets.
const tracks={
 attack1:[[11,16,17,18,5],[5,19,20,21,11]],
 attack2:[[11,22,15,17,23,5],[5,23,19,21,11]],
 attack3:[[11,16,17,4,18,5],[5,19,6,20,21,11]]
};
function socket(row,key){
 return key<16?hands[row][key]:betweenHands[row][key-16];
}
// Curved transfers clear the rim on poses where the shield crosses the torso.
// Each entry specifies the arc offset at mid-travel and the body changeover.
const transfer={
 '2:11:22':[0,-17,.57],
 '3:11:16':[0,21,.58],
 '3:21:11':[0,-22,.48],
 '6:16:17':[0,-7,.45],
 '6:20:21':[6,2,.21],
 '6:21:11':[0,-18,.41],
 '7:5:19':[-11,0,.57],
 '7:23:19':[-12,0,.57],
 '7:17:23':[0,-5,.43]
};
function sampleGrip(row,clip,t,hit){
 const keys=tracks[clip][t<hit?0:1];
 const phase=t<hit?t/hit:(t-hit)/(1-hit);
 const cursor=Math.min(1,Math.max(0,phase))*(keys.length-1);
 const i=Math.min(Math.floor(cursor),keys.length-2),f=cursor-i;
 const a=socket(row,keys[i]),b=socket(row,keys[i+1]);
 // Keep the glove on its painted hand for small moves. Reserve the
 // full interval for long transfers past the shoulder.
 const span=Math.min(1,Math.max(.35,Math.hypot(a[0]-b[0],a[1]-b[1])/32));
 const u=Math.min(1,Math.max(0,(f-.5)/span+.5));
 const w=u*.65+ease(u)*.35;
 const [dx,dy,change]=transfer[[row,keys[i],keys[i+1]].join(':')]??[0,0,.5];
 const bend=4*w*(1-w);
 return {key:keys[i+(f>=change?1:0)],x:a[0]+(b[0]-a[0])*w+dx*bend,y:a[1]+(b[1]-a[1])*w+dy*bend};
}

export function paladinPose(p,pose,time=0){
 const {direction,clip,progress:t}=pose;
 const item=p.knightAction?.blade??p.equipment?.weapon?.baseId;
 const id=Object.hasOwn(weapons,item)?item:'starter';
 const aim=Math.atan2(direction.y,direction.x);
 const spin=clip==='special'?2*pi*ease((t-.08)/.82):0;
 const row=(Math.round((aim+spin-pi/2)*4/pi)+8)%8;
 const col=Math.min(row,8-row),side=row<4?-1:1;
 const rest=-pi/2+(row===7?-1:row===3?1:side)*(col===2?.55:.32);

 let travel=null,angle=rest,key=0,heat=0,sweep=0,lift=0;
 if(clip==='walk'){
  const f=pose.frame%8;
  key=[3,1,2,0,14,12,13,11][f];

  lift=[0,-1.7,-.6,.6,0,-1.7,-.6,.6][f];
  angle+=Math.sin(f*pi/4)*.13;
 }else if(clip.startsWith('attack')){
  const hit=impact(clip),heavy=clip==='attack3';
  const sign=side*(clip==='attack2'?-1:1);
  const reach=weapons[id][3];
  const wind=hit*(id==='duelist'?.36:.46);
  const end=hit+(1-hit)*(heavy?.47:.4);
  const frontal=row===0||row===1;
  const start=heavy?-pi/2+side*.3:aim-sign*reach*(frontal&&clip==='attack2'?.25:.68);
  const follow=aim+sign*reach*(frontal&&clip!=='attack2'?.24:heavy?.45:.54);
  travel=sampleGrip(row,clip,t,hit);
  key=travel.key;
  // Keep front-facing recovery on the outside of the visor.
  if(t<wind)angle=frontal&&clip==='attack2'?rest-((rest-start+4*pi)%(2*pi))*ease(t/wind):turn(rest,start,t/wind);
  else if(t<hit)angle=turn(start,aim,(t-wind)/(hit-wind));
  else if(t<end)angle=turn(aim,follow,(t-hit)/(end-hit));
  else angle=frontal?follow+((rest-follow+4*pi)%(2*pi))*ease((t-end)/(1-end)):turn(follow,rest,(t-end)/(1-end));
  sweep=sign;
  heat=Math.max(0,1-Math.abs(t-hit)/.2);sweep*=heat;
  lift=(heavy?-3:-1.3)*Math.sin(pi*Math.min(1,t/hit));
  if(t>=hit)lift+=(heavy?1.5:.65)*Math.sin(pi*ease((t-hit)/.2));
 }else if(clip==='special'){
  key=t<.15?11:t<.86?7:0;angle=aim+spin;heat=sweep=Math.sin(t*pi);lift=-3*heat;
 }else if(clip==='dash'){key=t<.86?8:3;angle=col<2?(row===7||side<0?-2.65:-.49):aim+pi;lift=-2*Math.sin(pi*t)}
 else if(clip==='hurt'){key=t<.68?9:11;angle+=side*.45*Math.sin(pi*t)}
 else if(clip==='recovery'){key=t<.68?11:0;angle+=side*.09*Math.sin(t*pi)}
 else if(clip==='death'){key=t<.25?9:10;angle=turn(rest,side<0?-pi:0,t/.55)}
 const [gx,gy]=travel?[travel.x,travel.y]:socket(row,key);
 const breath=clip==='idle'?.85*Math.sin(time*2.7):0;
 const grip={x:Math.round(p.x)+(gx-50)*.8,y:Math.round(p.y)+(gy-97)*.8+lift+breath*(97-gy)/94};
 const [ax,ay]=socket(row,key);
 const wrist={x:grip.x+(ax-gx)*.8,y:grip.y+(ay-gy)*.8};
 const tip={x:grip.x+weapons[id][0]*Math.cos(angle),y:grip.y+weapons[id][0]*Math.sin(angle)};
 return {id,row,col,key,angle,grip,wrist,tip,lift,heat,sweep,breath};
}
export function paladinImpact(p,action){
 if(!ready||!action.clip.startsWith('attack'))return null;
 return paladinPose(p,{...action,progress:impact(action.clip)}).tip;
}

export function paintPaladin(c,p,pose,time,image){
 const m=paladinPose(p,pose,time),{row,key,grip,breath}=m;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(p.hp>0&&p.invulnerable>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.65;
 const body=()=>{
  c.save();c.translate(Math.round(p.x),Math.round(p.y)+m.lift);
  cape(c,m,pose,time);
  const x=key<16?row:8+Math.floor(row/2);
  const y=key<16?key:key-16+(row%2)*8;
  if(!paintStride(c,p,pose,[image,x*200,y*200,200],(r,k)=>[image,r*200,k*200,200],
   -40,-77.6+breath,-m.lift,[3,1,2,0,14,12,13,11],8))
   c.drawImage(image,x*200,y*200,200,200,-40,-77.6+breath,80,80-breath);
  plume(c,m,pose,time);
  c.restore();
 };
 // Far-side weapons pass behind the helmet while the arm retracts.
 body();
 const arm=m.wrist;
 if(Math.hypot(arm.x-grip.x,arm.y-grip.y)>2){
  c.save();c.lineCap='round';
  for(const [color,w] of [[ink,8],['#64536a',6],['#ac9591',3]]){
   line(c,color,w,[arm.x,arm.y],[grip.x,grip.y]);
  }
  c.translate(arm.x,arm.y);c.rotate(Math.atan2(grip.y-arm.y,grip.x-arm.x));
  line(c,gold,1.3,[1,-3],[1,3]);c.restore();
 }
 blade(c,m);
 if((row>=3&&row<=5&&[16,17,20,21,22].includes(key))||
    (row===7&&[20,21].includes(key))){
  c.save();c.beginPath();
  const x=Math.round(p.x)+(row===7?4:(row-4)*3);
  c.ellipse(x,Math.round(p.y)+m.lift-(key===20?41:51),10,10,0,0,2*pi);
  c.clip();body();c.restore();
 }
 if(key!==10){
  // The segmented steel glove closes over the handle, leaving the guard clear.
  c.save();c.translate(grip.x,grip.y);c.rotate(m.angle);
  polygon(c,'#53465b',[[-4,-2],[-1,-3.6],[2,-3.1],[3,0],[2,3],[-2,3.2],[-4,1]]);
  for(let i=-2;i<=2;i+=2){
   line(c,ink,1.7,[i,-1.7],[i,1.8]);
   line(c,'#d4c2b9',1.25,[i,-1.7],[i+.3,.6]);
  }
  line(c,light,.8,[-2,-2],[1,-2.4]);c.restore();
 }
 c.restore();return true;
}
export function drawPaladin(c,p,time,image){
 const pose=knightPose(p,time);
 return paintPaladin(c,p,turnPose(p,pose,time),time,image);
}
// Short overlapping locks attached to the red crest of each individual drawing.
// The tips lag behind the roots. The helmet and feet stay rigid.
function plume(c,m,pose,time){
 const {key,row,breath}=m;
 const i=(row*16+key)*2;
 const anchors=key<16?crests:betweenCrests;
 const j=key<16?i:(row*8+key-16)*2;
 const x=(anchors[j]-50)*.8,y=(anchors[j+1]-97)*(.8-breath/94);
 const t=pose.progress;
 const stride=pose.clip==='walk'?pose.frame*pi/4:0;
 const action=pose.clip.startsWith('attack')?Math.sin(2*pi*(t-.15)):
  pose.clip==='dash'?1.5*Math.sin(pi*t):pose.clip==='special'?Math.sin(4*pi*t):0;
 const decay=pose.clip==='death'?1-ease(t*2):1;
 const sign=[1,1,1,1,1,-1,-1,-1][row];
 c.save();c.translate(x,y);c.scale(sign,1);
 for(let j=0;j<3;j++){
  const bend=decay*(Math.sin(time*4-j*.7)*.75+Math.sin(stride*2-j*.6)*1.25+action*2.15);
  const reach=7+j*2+Math.abs(action);
  const tip=j*2-2+bend;
  const points=[[-4+j,1],[0,-3+j],[3+j,-4+j],[reach-2,tip-2],[reach,tip],[reach-4,tip-1],[3+j,-1+j],[0,2+j]];
  polygon(c,['#c52516','#f23818','#a61b20'][j],points,'#561320',.65);
  line(c,['#ffaf30','#ff7724','#ff3923'][j],.9,[-1+j,-2+j],[3+j,-3+j],[reach-3,tip-1.6]);
 }
 c.restore();
}
// The lower cape trails the pose independently of the rigid armour.
// Draw it behind the atlas so the arm and shield always mask it.
const hem=[
 [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],
 [null,null,[72,64],null,null,null,[77,73],[75,62],[73,61],null,null,null,null,[72,62],null,null],
 [[64,72],[63,68],[74,60],[64,69],[68,67],[78,64],[81,72],[70,64],[71,51],[65,75],null,[70,70],[68,69],[77,63],[68,69],[72,69]],
 [[60,59],[63,59],[66,57],[63,60],[64,60],[72,59],[68,66],[64,59],[65,52],[64,61],null,[65,60],[63,57],[68,58],[63,59],[65,59]],
 [[49,59],[50,60],[40,62],[49,59],[52,60],[54,59],[40,61],[50,57],[40,57],[48,65],null,[49,59],[51,58],[57,57],[51,59],[55,58]],
 [[45,78],[40,68],[36,63],[45,72],[46,75],[37,70],[34,67],[45,68],[36,67],[43,73],null,[38,72],[44,73],[35,60],[41,62],[36,69]],
 [[29,72],[31,68],[31,63],[32,69],[33,73],[32,65],[27,71],[35,66],[27,60],[35,69],null,[31,69],[34,69],[37,61],[37,69],[33,69]],
 [null,null,[28,66],null,null,null,[26,74],[31,65],[30,63],null,null,null,null,[28,67],null,null]
];
function cape(c,m,pose,time){
 const root=hem[m.row][m.key<16?m.key:[11,4,5,6,6,11,15,5][m.key-16]];if(!root)return;
 const [x,y]=root;
 const step=pose.clip==='walk'?Math.sin(pose.frame*Math.PI/2-.65)*1.6:0;
 const arc=pose.clip==='dash'?6:pose.clip.startsWith('attack')?3:pose.clip==='special'?5:0;
 const trail=arc*Math.sin(pi*pose.progress)+step;
 const ripple=Math.sin(time*4.8+.7*m.row);
 const flow=(m.row<4?1:m.row>4?-1:0)*(4+trail)+ripple*1.6;
 c.save();c.translate((x-50)*.8,(y-97)*(.8-m.breath/94));
 if(m.col<3){c.scale(.7,1);c.transform(1,0,m.row<4?.53:-.53,1,0,0)}
 const drop=4.4+ripple*.9-Math.abs(trail)*.43;
 polygon(c,'#8e1620',[[-4,-13],[3,-13],[flow+7,drop-2],[flow+2,drop],[flow-3,drop-1],[flow-8,drop+1]]);
 polygon(c,'#dc3520',[[-4,-6],[0,-5],[flow+1,drop-1],[flow-4,drop-2]],null);
 line(c,gold,1.1,[flow-7,drop],[flow-3,drop-1.6],[flow+2,drop-1],[flow+6,drop-2.5]);
 c.restore();
}
// Glove centres for sword and shield in each drawing, clockwise from south.
const hands=[
 [[29,66,68,66],[30,56,68,57],[29,55,70,57],[30,57,65,56],[30,21,68,61],[34,49,68,61],[42,91,76,62],[14,46,87,46],[25,57,73,55],[23,53,76,55],[39,91,61,91],[34,58,74,56],[29,57,62,55],[28,55,67,56],[30,57,67,58],[27,36,68,61]],
 [[29,70,65,68],[28,55,63,59],[23,54,71,62],[26,57,58,60],[36,13,66,61],[17,47,71,59],[19,90,67,61],[14,46,87,48],[17,66,67,63],[18,41,68,57],[28,90,53,91],[22,62,61,67],[26,51,74,65],[26,57,48,61],[28,62,52,68],[79,29,25,61]],
 [[29,65,52,66],[28,50,64,62],[26,55,72,61],[29,60,48,62],[47,12,26,63],[17,49,66,61],[13,88,70,56],[17,44,82,43],[23,65,62,61],[27,41,54,55],[26,91,44,90],[20,62,65,61],[27,48,68,61],[22,52,67,61],[31,59,48,58],[67,29,25,57]],
 [[67,68,27,68],[61,51,28,55],[60,55,23,51],[64,53,28,60],[70,16,25,60],[15,45,66,59],[17,79,63,51],[14,43,86,43],[21,64,55,49],[70,55,22,40],[68,82,24,90],[74,55,22,58],[72,56,27,48],[62,54,26,51],[62,52,28,57],[72,32,23,58]],
 [[72,66,27,65],[72,54,27,61],[74,54,26,54],[72,57,26,62],[76,15,24,58],[80,42,21,56],[79,87,20,55],[85,46,15,45],[77,54,50,53],[77,37,25,54],[63,91,36,91],[79,60,20,61],[66,51,28,49],[62,50,24,51],[65,51,25,61],[74,30,19,64]],
 [[73,66,25,64],[74,54,27,54],[81,49,32,49],[74,60,28,54],[70,16,27,57],[82,41,20,55],[82,85,32,50],[82,44,16,43],[80,65,36,47],[79,41,20,56],[75,86,35,78],[81,58,17,56],[74,54,27,52],[80,52,39,45],[74,63,29,53],[81,65,26,43]],
 [[47,69,72,65],[44,61,72,47],[74,47,24,53],[60,60,72,60],[45,22,77,57],[81,39,30,55],[79,89,54,75],[85,46,16,45],[80,57,36,47],[48,56,75,45],[56,90,81,90],[39,62,80,61],[74,43,48,57],[76,46,29,53],[71,54,45,57],[29,27,73,55]],
 [[34,68,73,67],[37,62,73,54],[24,57,76,53],[42,64,70,55],[30,21,75,60],[82,50,29,60],[57,90,78,73],[16,49,85,46],[33,54,83,63],[49,55,80,45],[48,90,71,91],[39,64,79,61],[31,65,73,49],[28,54,75,52],[69,56,30,54],[23,36,73,63]]
];
// Red plume anchors measured from the atlas.
const crests=[
 57,14,57,17,57,18,57,15,60,15,59,19,59,26,59,20,58,27,67,19,55,38,59,18,55,17,57,18,56,15,60,17,
 57,14,53,17,48,18,50,15,62,15,58,19,44,26,56,20,40,27,73,19,42,38,49,18,53,17,49,18,47,15,46,17,
 56,14,58,17,56,18,53,15,67,15,62,19,36,26,60,20,42,27,74,19,34,38,48,18,59,17,56,18,51,15,60,17,
 58,14,56,17,55,18,54,15,50,15,55,19,42,26,57,20,40,27,68,19,43,38,56,18,55,17,54,18,54,15,53,17,
 58,14,59,17,61,18,60,15,53,15,53,19,61,26,55,20,58,27,35,19,58,38,59,18,52,17,47,18,50,15,45,17,
 41,14,44,17,51,18,43,15,41,15,45,19,60,26,44,20,60,27,31,19,64,38,48,18,47,17,53,18,47,15,49,17,
 44,14,44,17,44,18,46,15,41,15,38,19,62,26,37,20,57,27,31,19,64,38,56,18,48,17,46,18,46,15,51,17,
 43,14,43,17,48,18,49,15,51,15,44,19,59,26,45,20,57,27,31,19,58,38,53,18,47,17,47,18,50,15,51,17
];

// Step through adjacent octants on abrupt changes of locomotion.
// Attacks, dashes, previews and teleports always use the requested facing.
const turns=new WeakMap();
export function turnPose(p,pose,time){
 const free=pose.clip==='idle'||pose.clip==='walk';
 const {x,y}=pose.direction;
 const target=Math.round(Math.atan2(y,x)*4/pi);
 const last=turns.get(p);
 let facing=target,since=time;
 if(free&&last&&time>=last.time&&time-last.time<.14&&!Number.isFinite(p.knightPreviewProgress)){
  const delta=((target-last.facing+12)%8)-4;
  if(delta===0)since=last.since;
  else if(Math.abs(delta)>1||last.turning){
   const advance=last.turning?Math.floor((time-last.since)/.026):1;
   facing=last.facing+Math.sign(delta)*Math.min(advance,Math.abs(delta));
   if(!advance)since=last.since;
  }
 }
 const turning=(target-facing)%8!==0;
 turns.set(p,{time,facing:(facing+8)%8,since,turning});
 return turning?{...pose,direction:{x:Math.cos(facing*pi/4),y:Math.sin(facing*pi/4)}}:pose;
}
const betweenHands=[
 [[31,59],[31,48],[30,48],[32,69],[35,70],[34,54],[24,50],[46,66]],
 [[28,60],[26,45],[21,46],[25,75],[31,72],[31,57],[25,52],[22,60]],
 [[31,67],[29,49],[26,47],[29,72],[26,81],[29,58],[66,56],[21,66]],
 [[30,68],[27,49],[23,44],[25,68],[23,85],[24,49],[72,50],[20,59]],
 [[71,66],[71,51],[69,43],[73,63],[72,70],[71,51],[66,61],[81,60]],
 [[70,66],[73,45],[76,39],[76,64],[74,71],[77,46],[71,75],[84,49]],
 [[56,60],[76,39],[78,40],[71,74],[60,89],[76,52],[26,61],[85,51]],
 [[48,63],[51,43],[76,42],[60,74],[48,90],[47,54],[23,42],[84,53]]
];
const betweenCrests=[57,17,57,15,58,17,55,23,55,23,57,18,61,16,58,20,54,17,58,15,60,17,58,23,52,23,53,18,58,16,59,20,55,17,57,15,59,17,57,23,50,23,50,18,61,16,56,20,58,17,57,15,59,17,56,23,48,23,53,18,59,16,57,20,55,17,55,15,54,17,51,23,54,23,54,18,58,16,52,20,44,17,43,15,45,17,45,23,52,23,48,18,55,16,47,20,45,17,42,15,41,17,46,23,47,23,42,18,42,16,37,20,47,17,44,15,41,17,48,23,52,23,45,18,46,16,38,20];
