import {TOWER_STAGES} from './tower.js?v=0.17.0';
export const bosses=['Schleimkönig','Runenwächter',...TOWER_STAGES.map(s=>s.boss)];
const colors=['#ff79a1','#70e7ff',...TOWER_STAGES.map(s=>s.color)];
const sizes=[106,120,125,112,124,111,118,123,116,124,125,144];
const sheets=typeof Image==='undefined'?[]:[0,1,2].map(n=>{
 const img=new Image();
 img.src=new URL('../assets/boss080-'+n+'.png',import.meta.url).href;
 return img;
});
export function bossIndex(e){
 if(e.campaignArt)return e.campaignArt;
 if(e.type==='death'){
  if(e.kind==='slimeking')return 0;
  if(e.kind==='warden')return 1;
  if(e.kind==='sovereign')return 11;
  return /^tower[1-9]$/.test(e.kind)?1+Number(e.kind.slice(5)):-1;
 }
 if(e.type!=='boss'||!e.boss)return -1;
 const b=e.boss;
 return b.variant==='sovereign'?11:b.variant==='tower'?b.floor+1:b.variant==='warden'?1:0;
}
export function bossBarY(e){return e.y+e.radius*.76-(sizes[bossIndex(e)]||110)-19}
export function bossPose(e){
 const s=e.boss;
 if(e.type==='death')return 'death';
 if(s.transition>0)return 'phase';
 if(s.charge)return 'rush';
 if(s.telegraph)return 'windup';
 if(e.strikeLeft>0)return 'strike';
 return e.moving?'move':'idle';
}
const ready=img=>img?.complete&&img.naturalWidth;
const art=new Map(),variants=new Map();
export function bearing(e){
 const s=e.boss||{};
 const d=e.bossView||s.charge?.dir||s.telegraph?.dir||(e.strikeLeft>0&&e.strikeDir)||e.gaze||e.lastFacing;
 return d&&(d.x||d.y)?(Math.round(Math.atan2(d.y,d.x)*4/Math.PI)+8)%8:2;
}
export function spriteView(octant){
 return {view:[2,1,0,1,2,3,4,3][octant],flip:[0,1,7].includes(octant)};
}
function tileFor(id,view,pose,phase){
 if(!art.has(id)){
  const img=new Image();
  img.src=new URL('../assets/boss801/'+id+'.png',import.meta.url).href;
  art.set(id,img);
 }
 const sheet=art.get(id);
 const custom=view>0&&ready(sheet);
 const cell=custom?view-1+(pose===2?4:0):pose;
 const key=[id,custom,cell,phase].join('/');
 if(variants.has(key))return variants.get(key);
 const source=custom?sheet:ready(sheets[cell])?sheets[cell]:sheets[0];
 const index=custom?cell:id;
 const tile=document.createElement('canvas');tile.width=tile.height=144;
 const g=tile.getContext('2d');
 g.drawImage(source,index%4*144,Math.floor(index/4)*144,144,144,0,0,144,144);
 if(phase>1){
  const pixels=g.getImageData(0,0,144,144),p=pixels.data;
  const dye=phase===3?[255,74,185]:['ff5a90','66ffff','bbff54','8edaff','ff690c','fa89ff','43ffda','ff4314','cca2ff','7efcee','ffcc36','bf6bff'][id].match(/../g).map(n=>parseInt(n,16));
  for(let i=0;i<p.length;i+=4){
   if(!p[i+3])continue;
   const x=(i/4)%144,y=Math.floor(i/576),l=Math.max(p[i],p[i+1],p[i+2]);
   const fissure=Math.abs(Math.sin(x*.092+Math.sin(y*.16+id)*.61+y*.054))<.055&&l>55;
   const mix=fissure?.83:l>180?.34:phase===3?.24:.09;
   for(let j=0;j<3;j++)p[i+j]=p[i+j]*(1-mix)+dye[j]*mix;
  }
  g.putImageData(pixels,0,0);
 }
 if(custom||ready(sheets[cell]))variants.set(key,tile);
 return tile;
}
const tau=2*Math.PI;
const clamp=t=>Math.max(0,Math.min(1,t));
export const gestures={
 volley:[5,.16,0],fan:[5,.25,0],lances:[3,.26,0],soulbeam:[3,.29,1],
 spiral:[9,.65,1],spiralwall:[14,.42,1],ring:[12,tau/12,0],nova:[16,tau/16,0],
 cross:[8,tau/8,0],orbit:[6,tau/6,1],eclipse:[10,tau/10,-1],
 blades:[2,Math.PI,0],pincer:[2,Math.PI,0],cage:[4,Math.PI/2,0],
 mark:[1,0,0],meteor:[3,.58,0],summon:[5,tau/5,-1],
 charge:[2,.42,0],dash:[3,.32,0],sweep:[7,.34,0],triple:[3,.54,0],
 slam:[1,0,0],echo:[3,.76,0],fracture:[4,Math.PI/2,0]
};
// Keep all decorative cues close to the sprite. Danger zones remain in the world renderer.
function cast(c,type,angle,wind,power,size,ink,time){
 const [count,spread,spin]=gestures[type]||gestures.mark;
 c.save();c.translate(0,-size*.44);c.fillStyle=ink;
 const radial=spread*count>=tau-.01;
 const upwards=['meteor','summon','mark'].includes(type);
 for(let i=0;i<count;i++){
  const theta=(upwards?-Math.PI/2:type==='cross'?0:angle)+(i-(radial?0:(count-1)/2))*spread+spin*time*2;
  const r=size*(.27+.12*wind+.14*power);
  c.save();c.rotate(theta);c.translate(r,0);
  const blade=['lances','dash','charge','soulbeam','blades','sweep','triple'].includes(type);
  const len=blade?6+wind*10:4+wind*4;
  c.globalAlpha=.5+.46*Math.max(wind,power);
  c.fillRect(-len/2,-2,len,4);c.fillStyle='#fffbda';c.fillRect(0,-1,3,2);
  c.restore();
 }
 c.restore();
}
function halo(c,id,size,phase,time,amount){
 const ink=colors[id];
 c.save();c.translate(0,-size*.48);c.fillStyle=ink;
 const count=phase===3?12:6;
 for(let j=0;j<count;j++){
  c.save();c.rotate(j*tau/count+time*(phase===3?1.25:.55));
  c.translate(size*(.43+.06*amount),0);
  c.rotate(Math.PI/4);c.fillRect(-3,-3,6,6);
  c.restore();
 }
 if(phase===3){
  // The sovereign unfurls three layers of void feathers on either side.
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   for(let i=0;i<6;i++){
    const y=-52+i*16+Math.sin(time*4+i*.7)*5;
    c.fillStyle=['#511384','#8e36be','#f5a1ff'][i%3];
    c.beginPath();c.moveTo(20,12);c.lineTo(82-i*4,y);c.lineTo(49,y+12);c.closePath();c.fill();
   }
   c.restore();
  }
 }
 c.restore();
}
const endings=['splash','rubble','leaves','foam','forge','spores','whirlpool','embers','stars','souls','sun','void'];
function dissolve(c,tile,id,t){
 const effect=endings[id],ink=colors[id];
 c.save();
 const block=[8,18,12,8,12,9,8,12,9,8,12,9][id];
 for(let y=0;y<144;y+=block)for(let x=0;x<144;x+=block){
  const k=(x*17+y*31+x*y+id*13)%101/101;
  const q=clamp((t-.34*k)*1.53);
  if(q>=1)continue;
  const dx=x-72+block/2,dy=y-144+block/2;
  let u=dx,v=dy,r=0;
  switch(effect){
   case 'splash':u+=dx*q;v=dy*(1-q*q)-Math.sin(q*Math.PI)*k*42;break;
   case 'rubble':u+=q*(k-.5)*36;v=dy*(1-q*q);r=k*q*3;break;
   case 'leaves':u+=q*Math.sin(k*30+q*4)*32;v=dy*(1-q*q);r=q*k*6;break;
   case 'foam':u+=q*Math.sin(y+q*9)*13;v=dy*(1-q);break;
   case 'forge':u+=dx*q*.6;v=dy*(1-q*q)-Math.sin(q*Math.PI)*12;r=(k-.5)*q*6;break;
   case 'spores':u+=q*(k-.5)*72;v-=q*k*69;break;
   case 'whirlpool':u=dx*(1-q)*Math.cos(8*q)+q*Math.sin(y)*16;v=dy*(1-q);break;
   case 'embers':u+=Math.sin(k*22)*q*16;v=dy*(1-q*q)-q*k*36;r=q*2;break;
   case 'stars':u+=dx*q;v+=(dy+70)*q;break;
   case 'souls':u+=q*Math.sin(q*5+k*18)*22;v-=q*80;break;
   case 'sun':u+=dx*q*.6;v-=q*Math.abs(dx);r=q*3;break;
   case 'void':u=(1-q)*(dx*Math.cos(q*4)-(dy+72)*Math.sin(q*4));v=-72+(1-q)*(dx*Math.sin(q*4)+(dy+72)*Math.cos(q*4));break;
  }
  c.save();c.globalAlpha=1-q*q;c.translate(u,Math.min(-block/2,v));c.rotate(r);
  c.drawImage(tile,x,y,block,block,-block/2,-block/2,block,block);c.restore();
 }
 c.fillStyle=ink;c.globalAlpha=Math.sin(t*Math.PI);
 for(let i=0;i<24;i++){
  const a=i*2.4+id,r=(id===11?1-t:t)*(38+i%6*7);
  c.fillRect(Math.round(Math.cos(a)*r),Math.round(-65+Math.sin(a)*r*.8),3,3);
 }
 c.restore();
}
export function drawBoss(c,e,time){
 const id=bossIndex(e);
 if(id<0||!ready(sheets[0]))return false;
 const mode=bossPose(e),s=e.boss||{},a=s.telegraph,phase=s.phase||1;
 const oct=bearing(e),angle=oct*Math.PI/4,{view,flip}=spriteView(oct);
 const wind=a?clamp(1-a.time/a.duration):0;
 const release=mode==='rush'?1:mode==='strike'?clamp(e.strikeLeft/.32):0;
 const key=a?.type||(release?e.strikeType:null);
 const pose=mode==='phase'||wind>.28?1:release>.28?2:0;
 const tile=tileFor(id,view,pose,phase),size=sizes[id],ink=colors[id];
 const beat=Math.sin(time*(2.5+id*.13)),step=(e.stride||0)*[.09,.08,.066,.09,.062,.105,.08,.084,.093,.1,.085,.064][id];
 const walk=mode==='move',air=[1,3,8,9,10,11].includes(id);
 const sway=walk?Math.sin(step):0;
 const hop=walk&&id===0?Math.abs(sway):0;
 const rise=[0,3,0,5,0,0,1,0,6,4,3,4][id];
 const grounded=walk&&[2,4,5,7].includes(id);
 const lift=hop*13+(air?rise*(1+beat):0);
 const pulse=mode==='phase'?Math.sin(clamp(s.transition/1.35)*Math.PI):0;
 const power=release**2,recoil=clamp((e.flash||0)*5);
 const entrance=clamp((e.arrival||0)/.72);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(e.x),Math.round(e.y+e.radius*.76));
 if(mode==='death'){
  c.scale((flip?-1:1)*size/144,size/144);
  dissolve(c,tile,id,clamp(1-e.life/e.maxLife));c.restore();return true;
 }
 if(entrance){
  c.save();c.fillStyle=ink;c.globalAlpha=entrance*.85;
  for(let i=0;i<22;i++){
   const k=i*2.4,r=size*(.35+.24*entrance);
   c.fillRect(Math.cos(k)*r,Math.sin(k)*r*.3-(1-entrance)*(i%6)*14,4,5);
  }
  c.restore();
 }
 if(phase>1||pulse)halo(c,id,size,phase,time,pulse);
 c.save();
 const drive=power*(mode==='rush'?8:10)-wind*5;
 const x=Math.cos(angle)*drive+(e.impact?.x||0)*recoil*4+sway*(id===6?4:1);
 const y=Math.sin(angle)*drive*.68-lift-pulse*6-(air?7:4)*entrance;
 c.translate(Math.round(x),Math.round(y));
 if(flip)c.scale(-1,1);
 c.rotate(sway*[0,0,.026,.032,.05,.058,.03,.046,.026,.04,.019,.018][id]+(view?-.055*power+.04*wind:0));
 const breath=beat*(id===0?.04:.008);
 const squash=id===0?(wind*.16-power*.08+(walk?.14-hop*.22:0)):wind*.035;
 const w=size*(1-breath*.5+squash*.55),h=size*(1+breath-squash);
 if(recoil||pulse||phase===3){c.shadowColor=recoil?'white':ink;c.shadowBlur=recoil?7:10}
 c.drawImage(grounded?walkingPose(tile,id,step):tile,Math.round(-w/2),-Math.round(h),Math.round(w),Math.round(h));
 c.restore();
 if(key)cast(c,key,angle,wind,power,size,ink,time);
 if(walk&&[0,2,4,7].includes(id)&&Math.abs(sway)<.38){
  c.fillStyle=id===0?ink:'#baa588';c.globalAlpha=.6;
  for(let j=0;j<5;j++)c.fillRect((j-2)*9+Math.sign(Math.cos(step))*16,-3-(j%2)*3,3,2);
 }
 c.restore();return true;
}

// Separate the grounded feet from the upper body, alternating the planted side.
const gaitFrames=new WeakMap();
function walkingPose(tile,id,step){
 const k=(Math.round(step*4/Math.PI)%8+8)%8;
 if(!gaitFrames.has(tile))gaitFrames.set(tile,new Map());
 const frames=gaitFrames.get(tile);
 if(frames.has(k))return frames.get(k);
 const pose=document.createElement('canvas');pose.width=pose.height=144;
 const c=pose.getContext('2d');c.imageSmoothingEnabled=false;
 const phase=k*Math.PI/4;
 const heavy=id===4||id===2;
 const knee=heavy?106:114;
 const pixels=tile.getContext('2d').getImageData(0,0,144,144);
 const src=new Uint32Array(pixels.data.buffer),out=c.createImageData(144,144),dst=new Uint32Array(out.data.buffer);
 for(let y=0;y<144;y++){
  const leg=clamp((y-knee)/(143-knee));
  for(let x=0;x<144;x++){
   const side=Math.max(-1,Math.min(1,(x-72)/12));
   const lift=leg*Math.max(0,Math.sin(phase)*side)*(heavy?7:5);
   const shift=leg*side*Math.cos(phase)*(heavy?4:3);
   const sx=Math.round(x-shift),sy=Math.round(y+lift-(1-leg)*Math.abs(Math.cos(phase))*2);
   if(sx>=0&&sx<144&&sy>=0&&sy<144)dst[y*144+x]=src[sy*144+sx];
  }
 }
 c.putImageData(out,0,0);frames.set(k,pose);return pose;
}
