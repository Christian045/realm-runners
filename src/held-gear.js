import {designReady,costume} from './hero-design.js?v=0.93.0';
import {blades} from './blade-poses.js?v=0.93.0';
import {MAGE_SOCKETS} from './mage-sockets.js?v=0.67.1';
import {MAGE_LOCOMOTION_SOCKETS} from './mage-locomotion-sockets.js?v=0.67.1';
import {BOOK_POINTS,REST_POINTS} from './summoner-book.js?v=0.77.0';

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
function blade(c,id,clip,row,frame){
 const segment=blades[clip]?.[row]?.[frame];if(!segment)return;
 const [x,y,a,b]=segment,L=Math.hypot(a-x,b-y)+2;
 c.translate(x,y);c.rotate(Math.atan2(b-y,a-x));
 const w=id==='greatsword'?6:id==='duelist'?2:3.6;
 const hue={axe:'#94b1c8',sword:'#70edff',greatsword:'#a991ff',duelist:'#ffb16a'}[id];
 if(id==='axe'){
  line(c,ink,7,[-1,0],[L,0]);line(c,'#a15830',4,[0,0],[L,0]);
  polygon(c,'#52789a',[[L-10,-10],[L,-13],[L+3,-5],[L+3,4],[L-1,11],[L-9,8],[L-6,1]]);
  line(c,'#e1fbff',2,[L,-12],[L+2,-5],[L+2,4],[L-1,10]);
  line(c,gold,1,[L-8,-9],[L-6,-3],[L-6,5]);
  gem(c,L-4,0,3,gold);
 }else{
  polygon(c,'#454376',[[-2,-w],[L-5,-w],[L+1,0],[L-5,w],[-2,w]]);
  polygon(c,hue,[[-1,-w],[L-5,-w],[L,0],[-1,0]],hue,.5);
  line(c,'#fff9e2',1,[0,-w],[L-5,-w],[L,0]);
  line(c,'#222148',1,[2,1],[L-4,1]);
  if(id==='greatsword')for(let t=6;t<L-4;t+=6)gem(c,t,0,1.8,light);
  if(id==='duelist'){c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.arc(-1,0,6,-1.7,1.7);c.stroke()}
 }
 line(c,ink,4,[-1,-6],[0,0],[-1,6]);line(c,gold,2,[-1,-6],[0,0],[-1,6]);gem(c,0,0,2.4,hue);
}

// Native grip coordinates for lowered bows and the six intermediate draw poses.
const rest=[[65,67,-53],[61,67,-45],[56,65,-40],[37,67,-42],[30,65,57],[29,65,57],[60,66,21],[62,66,23]];
const archery=[
 [[59,50,78],[54,51,75],[45,48,0],[45,48,0],[46,48,0],[49,53,78]],
 [[41,61,55],[32,61,66],[25,62,70],[27,63,70],[32,63,67],[37,61,62]],
 [[31,53,77],[29,50,84],[25,45,90],[26,45,90],[26,45,90],[28,55,80]],
 [[26,51,79],[25,44,74],[23,39,75],[23,39,75],[23,39,75],[25,53,81]],
 [[48,37,0],[47,31,0],[48,28,0],[48,28,0],[48,28,0],[49,37,0]],
 [[28,53,92],[29,48,90],[65,26,52],[64,27,52],[29,48,90],[26,56,85]],
 [[70,54,111],[69,51,106],[73,45,100],[71,45,100],[72,45,100],[68,56,100]],
 [[67,56,109],[66,54,110],[69,50,102],[69,50,102],[67,52,105],[66,61,110]]
];
function bow(c,id,clip,row,frame){
 const draw=clip==='attack'&&frame>0&&frame<7;
 const [x,y,angle]=draw?archery[row][frame-1]:rest[row];
 const back=(row===4||row===5)&&draw,side=[2,3,6,7].includes(row);
 const l=draw?18:id==='longbow'?17:12;
 // In north-facing shots the hood covers the centre of the bow.
 if(back){
  c.beginPath();c.rect(0,0,96,96);
  c.ellipse(row===4?48:51,34,16,19,0,0,Math.PI*2);
  c.clip('evenodd');
 }
 c.translate(x,y);c.rotate(angle*Math.PI/180);
 if(!draw||row===0||row===1)c.scale(1,-1);
 const hue={starter:'#ae6932',bow:'#ffc26a',crossbow:'#7de3ff',longbow:'#99e4a1',thornbow:'#ec7aae'}[id];
 if(id==='crossbow'&&!back){
  polygon(c,'#764031',[[-3,-7],[3,-7],[3,12],[0,16],[-3,12]]);
  line(c,'#bddeff',2,[0,-9],[0,10]);gem(c,0,-8,2,hue);
 }
 for(const s of [-1,1]){
  const branch=[[s*2,0],[s*l*.55,1],[s*l*.85,5],[s*l,4]];
  line(c,ink,4,...branch);line(c,hue,2.2,...branch);line(c,light,.8,branch[1],branch[2]);
  if(!back)line(c,'#fbedd5',.8,[s*l,4],[0,draw&&side&&frame<4?14:7]);
  if(id==='thornbow')polygon(c,hue,[[s*6,1],[s*10,-4],[s*9,2]]);
  if(id==='longbow'||id==='crossbow')gem(c,s*l*.8,4,2,gold);
 }
 if(!back){line(c,'#472839',4,[-3,0],[3,0]);line(c,gold,1,[-2,-1],[2,0])}
}

function focus(c,id,clip,row,frame){
 const [dx,dy]=(clip==='motion'?MAGE_LOCOMOTION_SOCKETS:MAGE_SOCKETS)[row][frame];
 c.translate(48+dx,88+dy);
 if(id==='starter'){gem(c,0,0,6,'#21deff');line(c,light,1,[0,-5],[0,4]);line(c,gold,2,[-6,3],[0,7],[6,3]);return}
 if(id==='grimoire')return book(c,false,1);
 if(id==='orb'){
  c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fillStyle='#594aa4';c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke();
  c.beginPath();c.arc(1,-1,5,.3,4.6);c.fillStyle='#fff9bf';c.fill();
  c.beginPath();c.arc(3,-3,4,0,7);c.fillStyle='#6859bd';c.fill();
 }else if(id==='flamestaff'){
  polygon(c,'#ff5426',[[-6,4],[-7,-4],[-3,-2],[0,-11],[3,-3],[6,-6],[6,4],[0,8]]);
  gem(c,0,2,4,'#ffdf51');
 }else{
  polygon(c,gold,[[-8,-5],[-3,2],[0,6],[8,-5],[5,6],[0,9],[-6,6]]);
  gem(c,0,-2,6,'#46bcff');
 }
}
function book(c,bell,s){
 c.scale(s,s);
 if(bell){
  polygon(c,'#b76722',[[-10,6],[-7,1],[-6,-6],[0,-9],[6,-6],[7,1],[10,6]]);
  line(c,light,2,[-5,0],[-4,-5],[-1,-7]);line(c,gold,3,[-10,5],[10,5]);line(c,light,1,[-9,4],[5,4]);
  gem(c,0,-1,3,'#60ffd3');gem(c,0,8,2,gold);return;
 }
 for(const d of [-1,1]){
  polygon(c,'#573579',[[0,-3],[d*11,-6],[d*11,5],[0,8]]);
  line(c,light,2,[0,-3],[d*5,-6],[d*11,-6]);gem(c,d*6,1,2,'#83fed9');
 }
 line(c,gold,2,[0,-3],[0,8]);gem(c,0,2,2.6,'#af5eff');
}
function tome(c,id,clip,row,frame){
 const [x,y]=BOOK_POINTS[clip]?.[row]?.[frame]||REST_POINTS[row];
 if(clip==='death'){
  const side=row<=4?1:-1;
  const [u,v]=frame<4?[x,y+[3,5,11,18][frame]]:
   frame<6?[[55,77],[47,77],[49,73],[54,72],[62,69],[32,69],[41,75],[41,77]][row]:
    [[51,84],[49,84],[51,84],[54,84],[56,84],[40,84],[43,84],[43,84]][row];
  c.translate(u,v);c.rotate(side*[0,0,.15,.4,.7,.85,1.4,1.4][frame]);
  return book(c,id==='summonBell',id==='starter'?.68:frame<3?.94:.77);
 }
 const shift=clip==='dash'?[0,3,5,6,6,5,3,0][frame]:clip==='hurt'?[0,2,3,3,2,1,0,0][frame]:0;
 const dx=Math.sin(-row*Math.PI/4);
 c.translate(x+Math.round(dx*(clip==='hurt'?-shift:shift)),y+3+(clip==='dash'&&row>=3&&row<=5?0:shift));
 if([3,4,5].includes(row)){
  c.scale(.69,.85);
  c.beginPath();c.rect(row===3?-12:-5,-12,17,26);c.clip();
 }
 if(id==='starter'){
  polygon(c,'#472447',[[-11,-3],[0,0],[11,-3],[10,6],[0,8],[-10,6]]);
  line(c,light,2,[-11,-4],[0,-1],[11,-4]);line(c,gold,1,[-10,5],[0,8],[10,5]);gem(c,0,3,3,gold);return;
 }
 book(c,id==='summonBell',row===0||row===7?1.12:.87);
}

// Cache only one equipped design per source sheet. Camera transforms, damage
// flashes, breathing and death rotations apply to the composite as a whole.
const frames=new WeakMap();
export function gearFrame(image,p,clip,sx,sy,size=96){
 const id=p.equipment?.weapon?.baseId;
 if((!id&&!designReady())||!p.kind||typeof document==='undefined')return null;
 let sheet=frames.get(image);
 if(!sheet||sheet.id!==id||sheet.ready!==designReady()){sheet={id,ready:designReady(),cells:new Map()};frames.set(image,sheet)}
 const key=sy*image.width+sx;
 if(sheet.cells.has(key))return sheet.cells.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 c.drawImage(image,sx,sy,size,size,0,0,size,size);
 let row=sy/size,frame=sx/size;
 costume(c,p.kind,clip,row,frame);
 if(id&&p.kind==='warrior')blade(c,id,clip,row,frame);
 if(p.kind==='hunter')bow(c,id||'starter',clip,clip==='idle'?frame:row,frame);
 if(p.kind==='mage')focus(c,id||'starter',clip,row,frame);
 if(p.kind==='summoner')tome(c,id||'starter',clip,row,frame);
 sheet.cells.set(key,canvas);return canvas;
}
export function drawGear(ctx,p,clip,image,sx,sy,size,height,...dest){
 const variant=gearFrame(image,p,clip,sx,sy,size);
 ctx.drawImage(variant||image,variant?0:sx,variant?0:sy,size,height,...dest);
}
