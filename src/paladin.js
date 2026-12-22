import {knightPose,KNIGHT_CLIPS} from './knight-animation.js?v=0.75.1';

let ready=false;
export async function loadPaladin(){
 const image=new Image();
 image.src=new URL('../assets/crusader992.webp',import.meta.url).href;
 await image.decode();
 if(image.width!==1600||image.height!==3200)throw Error('Incomplete knight atlas');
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
 const col=Math.min(row,8-row),side=row<4?-1:1;
 const rest=-pi/2+(row===7?-1:row===3?1:side)*(col===2?.55:.32);

 let angle=rest,key=0,heat=0,sweep=0,lift=0;
 if(clip==='walk'){
  const f=pose.frame%8;
  key=[3,1,2,0,14,12,13,11][f];

  lift=[0,-1.7,-.6,.6,0,-1.7,-.6,.6][f];
  angle+=Math.sin(f*pi/4)*.13;
 }else if(clip.startsWith('attack')){
  const hit=impact(clip),heavy=clip==='attack3';
  const sign=side*(clip==='attack2'?-1:1);
  const start=heavy?-pi/2+side*.3:aim-sign*weapons[id][3];
  const wind=hit*(id==='duelist'?.39:.55),end=hit+(id==='greatsword'||id==='axe'?.24:.18);
  const follow=aim+sign*weapons[id][3]*(heavy?.54:.83);
  const raised=clip==='attack2'?15:4;
  if(t<wind){key=t<wind*.32?11:raised;angle=turn(rest,start,t/wind)}
  else if(t<hit){key=t<(wind+hit)/2?raised:5;angle=turn(start,aim,(t-wind)/(hit-wind))}
  else if(t<end){key=t<hit+.08?5:6;angle=turn(aim,follow,(t-hit)/(end-hit))}
  else{key=t<end+.06?6:t>.91?11:15;angle=turn(follow,rest,(t-end)/(1-end))}
  heat=Math.max(0,1-Math.abs(t-hit)/.2);sweep=sign*heat;
  lift=(heavy?-3:-1.3)*Math.sin(pi*Math.min(1,t/hit));
  if(t>=hit)lift+=(heavy?1.5:.65)*Math.sin(pi*ease((t-hit)/.2));
 }else if(clip==='special'){
  key=t<.15?11:t<.86?7:0;angle=aim+spin;heat=sweep=Math.sin(t*pi);lift=-3*heat;
 }else if(clip==='dash'){key=t<.86?8:3;angle=col<2?(row===7||side<0?-2.65:-.49):aim+pi;lift=-2*Math.sin(pi*t)}
 else if(clip==='hurt'){key=t<.68?9:11;angle+=side*.45*Math.sin(pi*t)}
 else if(clip==='recovery'){key=t<.55?11:0;angle+=side*.3*(1-t)}
 else if(clip==='death'){key=t<.25?9:10;angle=turn(rest,side<0?-pi:0,t/.55)}
 const [gx,gy]=hands[row][key];
 const breath=clip==='idle'?.85*Math.sin(time*2.7):0;
 const grip={x:Math.round(p.x)+(gx-50)*.8,y:Math.round(p.y)+(gy-97)*.8+lift+breath*(97-gy)/94};
 const tip={x:grip.x+weapons[id][0]*Math.cos(angle),y:grip.y+weapons[id][0]*Math.sin(angle)};
 return {id,row,col,key,angle,grip,tip,lift,heat,sweep,breath};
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
  c.drawImage(image,row*200,key*200,200,200,-40,-77.6+breath,80,80-breath);
  plume(c,m,pose,time);
  c.restore();
 };
 const guard=shieldPose(m,pose,p);
 shieldArm(c,guard);
 if(guard.behind)shield(c,guard);
 body();
 if(!guard.behind)shield(c,guard);
 blade(c,m);
 if(key!==10){
  c.save();c.beginPath();c.arc(grip.x,grip.y,3.8,0,2*pi);c.clip();body();c.restore();
 }
 c.restore();return true;
}
export function drawPaladin(c,p,time,image){
 return paintPaladin(c,p,knightPose(p,time),time,image);
}
// Short overlapping locks attached to the red crest of each individual drawing.
// The tips lag behind the roots. The helmet and feet stay rigid.
function plume(c,m,pose,time){
 const {key,row,breath}=m;
 const i=(row*16+key)*2;
 const x=(crests[i]-50)*.8,y=(crests[i+1]-97)*(.8-breath/94);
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
// Each view has its own projected centre, face radius, rim depth, rake
// and arm depth. A west-facing knight exposes the outside of his left arm.
const views=[
 //   x    y   rx   rim   tilt   far    inner face
 [   15, -24, 11.6,  1,   .04, false, false], // S
 [    9, -25, 10.8, -2,  -.12, false, false], // SW
 [   -3, -24,  8.6, -4,  -.19, false, false], // W
 [  -16, -24,  6.7, -4,  -.25, false, false], // NW
 [  -18, -25,  6.2,  3,  -.14, true,  true ], // N
 [   -9, -25, 10.2,  2,   .17, false, true ], // NE
 [   23, -22,  7.5,  4,   .22, false,  false], // E
 [   17, -24,  8.9,  3,   .13, false, false]  // SE
];
// Shoulder motion is smaller than the travel of the wrist. Keep the
// guard braced near the torso during the sword's follow-through.
export function shieldPose(m,pose,p){
 const {key,row,breath,lift}=m;
 const [x,y,rx,rim,rake,behind,inside]=views[row];
 const [,,ax,ay]=hands[row][key];
 const dy=ay-hands[row][0][3];
 const t=pose.progress,clip=pose.clip;
 const dir=Math.sign(rim),forward=-Math.sin(row*pi/4);
 const gait=clip==='walk'?Math.sin(pose.frame*pi/4):0;
 const weight={axe:1.15,greatsword:1.25,duelist:.78}[m.id]??1;
 const recoil=clip==='hurt'?Math.sin(pi*t):0;
 const brace=clip==='dash'?Math.sin(pi*t):0;
 const fall=clip==='death'?ease((t-.18)/.57):0;
 const spin=clip==='special'?Math.sin(pi*t):0;
 const swing=clip.startsWith('attack')?Math.sin(pi*t)*weight:0;
 const shift=forward*(brace*4-recoil*3-swing*2)+gait*1.6;
 // Bring the rim back with the free arm when the sword is extended.
 const wrist=(ax-50)*.8+rim;
 const follow=key===7?.86:row===6||row===3?.64:.52;
 const guardX=x+(wrist-x)*follow;
 const cx=Math.round(p.x)+guardX+shift+Math.sign(guardX)*(spin*3+fall*4);
 const cy=Math.round(p.y)+y+lift+breath*.38+dy*.46+gait*1.1-3*brace-4*recoil+2*swing;
 const baseY=cy+(Math.round(p.y)-6-cy)*fall;
 return {cx,cy:baseY,rx,ry:12.4-fall*7,rim,inside,behind,
  tilt:rake+dir*(gait*.08+brace*.21-recoil*.31+swing*.17+spin*.22-rake*dir*fall),
  elbowX:Math.round(p.x)+(ax-50)*.8,
  elbowY:Math.round(p.y)+(ay-97)*.8+lift+breath*.38};
}

function shieldArm(c,g){
 const {cx,cy,rim,elbowX,elbowY}=g;
 c.save();c.lineCap='round';
 const wrist=[cx-rim,cy+1];
 line(c,ink,8,[elbowX,elbowY],wrist);
 line(c,'#615269',5,[elbowX,elbowY],wrist);
 line(c,'#efcab0',1.5,[elbowX,elbowY-2],[wrist[0],wrist[1]-2]);
 c.restore();
}
// Cache hand-shaded texels per angle, without blurring the bronze rim on zoom.
const shields=new Map();
function shield(c,g){
 const {cx,cy,rx,ry,rim,tilt,inside}=g;
 const code=rx+':'+rim;
 if(!shields.has(code)){
  const pixels=[];
  for(let y=-14;y<=14;y++)for(let x=-17;x<=17;x++){
   const u=x/rx,v=y/12.4,d=Math.hypot(u,v);
   const side=Math.hypot((x+rim)/rx,v);
   const shine=-u*.5-v;
   const band=(colors)=>colors[shine>1?0:shine>.36?1:shine>-.34?2:shine>-.86?3:4];
   const metal=band(['#fffbe0','#ffda7e','#f2a939','#b45b22','#793425']);
   let color;
   if(d<1.09||side<1.09)color=ink;
   if(side<.98)color=band(['#dba364','#ad6430','#7e4131','#602c24','#48202b']);
   if(d<1)color=metal;
   if(d<.82)color=ink;
   if(d<.73){
    if(inside){
     color=x%3===0?'#472432':'#82402b';
     if(Math.abs(y)===4)color='#d1864c';
     if(Math.abs(x)<2)color=ink;
     if(Math.hypot(x,y)<3.6)color=band(['#ffeece','#bbb1ac','#766776','#4e435c','#392a43']);
    }else{
     color=band(['#ffedcb','#afa6ae','#6e6988','#474461','#322a4c']);
     if(Math.abs(u)<.23||Math.abs(y)<2.5)color=ink;
     if(Math.abs(u)<.14||Math.abs(y)<1.5)color=metal;
     const boss=Math.hypot((x-rim*.36)/(rx*.43),y/4.7);
     if(boss<=1)color=ink;
     if(boss<.81)color=y<0?'#ffcd56':'#bb561b';
     if(boss<.54)color=y<0?'#fff5b4':'#ffaf27';
    }
   }
   if(d>.83&&d<1&&Math.abs(Math.abs(u)-.65)<.09)color=y<0?light:'#582332';
   if(color){
    const last=pixels.at(-1);
    if(last&&last[0]===color&&last[2]===y&&last[1]+last[3]===x)last[3]++;
    else pixels.push([color,x,y,1]);
   }
  }
  // Rasterize once per direction on browsers, even in the equipment lab.
  if(typeof OffscreenCanvas!=='undefined'){
   const tile=new OffscreenCanvas(35,29),ctx=tile.getContext('2d');
   for(const [color,x,y,w] of pixels){
    ctx.fillStyle=color;ctx.fillRect(x+17,y+14,w,1);
   }
   shields.set(code,tile);
  }else shields.set(code,pixels);
 }
 c.save();c.translate(cx,cy);c.rotate(tilt);c.scale(1,ry/12.4);
 const tile=shields.get(code);
 if(!Array.isArray(tile)){
  c.imageSmoothingEnabled=false;c.drawImage(tile,-17.5,-14.5);
 }else for(const [color,x,y,w] of tile){
  c.fillStyle=color;c.fillRect(x-.5,y-.5,w+.18,1.18);
 }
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
