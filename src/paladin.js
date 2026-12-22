import {knightPose,KNIGHT_CLIPS} from './knight-animation.js?v=0.75.1';

let ready=false;
export async function loadPaladin(){
 const image=new Image();
 image.src=new URL('../assets/paladin.webp',import.meta.url).href;
 await image.decode();
 if(image.width!==1000||image.height!==2400)throw Error('Incomplete knight atlas');
 ready=true;return image;
}
const ink='#201626',gold='#efae4c',light='#fff6cd';
function polygon(c,color,points,edge=ink,width=1.5){
 c.beginPath();c.moveTo(...points[0]);for(const pt of points.slice(1))c.lineTo(...pt);
 c.closePath();c.lineJoin='round';c.lineWidth=width;c.strokeStyle=edge;c.stroke();c.fillStyle=color;c.fill();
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
 starter:[31,3,'#fff0c4',1.45], sword:[35,3.8,'#68f3ff',1.72],
 greatsword:[43,5.5,'#b295ff',2.2], duelist:[38,1.9,'#ff8383',.85], axe:[34,5,'#ffa33d',2.05]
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
export function paladinPose(p,pose,time=0){
 const {direction,clip,progress:t}=pose;
 const item=p.knightAction?.blade??p.equipment?.weapon?.baseId;
 const id=Object.hasOwn(weapons,item)?item:'starter';
 const aim=Math.atan2(direction.y,direction.x);
 const spin=clip==='special'?2*pi*ease((t-.08)/.82):0;
 const row=(Math.round((aim+spin-pi/2)*4/pi)+8)%8;
 const col=Math.min(row,8-row),side=row<=4?-1:1;
 const rest=-pi/2+side*(col===2?.55:.32);
 const flip=row>4;
 let angle=rest,key=0,heat=0,sweep=0,lift=0;
 if(clip==='walk'){
  const f=pose.frame%8;
  key=[3,1,2,0,3,1,2,0][f];

  lift=-Math.abs(Math.sin(f*pi/4))*1.6;
  angle+=Math.sin(f*pi/4)*.13;
 }else if(clip.startsWith('attack')){
  const hit=impact(clip),heavy=clip==='attack3';
  const sign=side*(clip==='attack2'?-1:1);
  const start=heavy?-pi/2+side*.3:aim-sign*weapons[id][3];
  const wind=hit*(id==='duelist'?.39:.55),end=hit+(id==='greatsword'||id==='axe'?.24:.18);
  const follow=aim+sign*weapons[id][3]*(heavy?.54:.83);
  if(t<wind){key=t<wind*.32?11:4;angle=turn(rest,start,t/wind)}
  else if(t<hit){key=t<(wind+hit)/2?4:5;angle=turn(start,aim,(t-wind)/(hit-wind))}
  else if(t<end){key=t<hit+.08?5:6;angle=turn(aim,follow,(t-hit)/(end-hit))}
  else{key=t<end+.09?6:11;angle=turn(follow,rest,(t-end)/(1-end))}
  heat=Math.max(0,1-Math.abs(t-hit)/.2);sweep=sign*heat;
  if(heavy)lift=-3*Math.sin(pi*Math.min(1,t/hit));
 }else if(clip==='special'){
  key=t<.15?11:t<.86?7:0;angle=aim+spin;heat=sweep=Math.sin(t*pi);lift=-3*heat;
 }else if(clip==='dash'){key=t<.86?8:3;angle=col<2?(side<0?-2.65:-.49):aim+pi;lift=-2*Math.sin(pi*t)}
 else if(clip==='hurt'){key=t<.68?9:11;angle+=side*.45*Math.sin(pi*t)}
 else if(clip==='recovery'){key=t<.55?11:0;angle+=side*.3*(1-t)}
 else if(clip==='death'){key=t<.25?9:10;angle=turn(rest,side<0?-pi:0,t/.55)}
 const [gx,gy]=sockets[key].slice(col*2,col*2+2);
 const breath=clip==='idle'?.85*Math.sin(time*2.7):0;
 const grip={x:Math.round(p.x)+(flip?50-gx:gx-50)*.8,y:Math.round(p.y)+(gy-97)*.8+lift+breath*(97-gy)/94};
 const tip={x:grip.x+weapons[id][0]*Math.cos(angle),y:grip.y+weapons[id][0]*Math.sin(angle)};
 return {id,row,col,key,angle,grip,tip,lift,heat,sweep,breath,flip};
}
export function paladinImpact(p,action){
 if(!ready||!action.clip.startsWith('attack'))return null;
 return paladinPose(p,{...action,progress:impact(action.clip)}).tip;
}

export function paintPaladin(c,p,pose,time,image){
 const m=paladinPose(p,pose,time),{col,key,grip,flip,breath}=m;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(p.hp>0&&p.invulnerable>0&&Math.floor(time*24)%4===0)c.globalAlpha*=.65;
 const body=()=>{
  c.save();c.translate(Math.round(p.x),Math.round(p.y)+m.lift);if(flip)c.scale(-1,1);
  if(pose.clip==='walk'&&pose.frame%8>=4&&(col===0||col===4)){
   // Alternate the leading boot without swapping the weapon hand.
   c.drawImage(image,col*200,key*200,200,135,-40,-77.6,80,54);
   c.scale(-1,1);
   c.drawImage(image,col*200,key*200+135,200,65,-40,-23.6,80,26);
  }else c.drawImage(image,col*200,key*200,200,200,-40,-77.6+breath,80,80-breath);
  c.restore();
 };
 if(col>=2)shield(c,m);
 body();
 if(col<2)shield(c,m);
 blade(c,m);
 if(key!==10){
  c.save();c.beginPath();c.arc(grip.x,grip.y,3.8,0,2*pi);c.clip();body();c.restore();
 }
 c.restore();return true;
}
export function drawPaladin(c,p,time,image){
 return paintPaladin(c,p,knightPose(p,time),time,image);
}
// Gauntlet centres in half-resolution cells, front through back.
const sockets=[
 [32,66,32,65,33,63,31,66,31,67],
 [33,56,30,51,30,54,31,56,30,66],
 [33,54,27,54,22,57,27,57,31,60],
 [36,64,31,64,32,64,30,66,31,61],
 [31,34,29,39,29,63,27,63,26,67],
 [35,51,25,50,24,50,24,49,28,60],
 [37,91,26,91,20,90,22,86,26,65],
 [19,45,22,43,27,52,20,50,17,52],
 [30,66,27,62,28,68,31,67,30,55],
 [25,55,22,51,24,49,20,50,24,39],
 [38,91,27,91,34,91,29,91,33,83],
 [28,66,20,66,21,66,24,68,28,61]
];

// Off-hand centres follow the free arm, including the stretched whirlwind pose.
const offhand=[
 [67,66,61,65,56,62,60,65,68,67],
 [68,61,69,61,58,60,67,61,70,62],
 [70,58,73,61,70,58,73,58,68,58],
 [66,66,63,65,62,65,64,65,68,65],
 [70,60,62,62,66,36,73,36,74,36],
 [66,62,74,61,65,61,72,58,71,41],
 [71,59,68,58,67,57,69,54,71,46],
 [80,46,76,48,66,45,79,44,82,52],
 [68,66,73,64,66,67,70,60,69,57],
 [74,56,65,59,62,60,61,55,76,39],
 [59,90,52,92,55,92,55,92,65,83],
 [74,65,66,66,44,67,63,67,72,61]
];
function shield(c,m){
 const {key,col,grip,flip,breath}=m;
 const [gx,gy]=sockets[key].slice(col*2,col*2+2);
 const [x,y]=offhand[key].slice(col*2,col*2+2);
 c.save();c.translate(grip.x+(x-gx)*.8*(flip?-1:1),grip.y+(y-gy)*(.8-breath/94));
 c.scale([1,.86,.54,.66,.72][col],1);
 const ring=(r,color)=>{
  c.beginPath();c.arc(0,0,r,0,2*pi);c.fillStyle=color;c.fill();
 };
 ring(12,ink);ring(10.7,'#ad5d1c');ring(9.8,gold);ring(8.2,ink);ring(7.5,'#485071');
 c.fillStyle='#8493ae';c.beginPath();c.arc(0,0,7.4,pi,2*pi);c.fill();
 for(let a=0;a<4;a++){
  c.rotate(pi/2);line(c,ink,3.8,[0,3],[0,8]);line(c,gold,2.4,[0,3],[0,8]);
 }
 ring(4.5,ink);ring(3.6,'#cf742d');ring(2.7,gold);
 line(c,light,1.3,[-2,-1],[0,-2]);
 c.strokeStyle=light;c.lineWidth=1.2;c.beginPath();c.arc(0,0,9.9,3.5,4.8);c.stroke();
 c.restore();
}
