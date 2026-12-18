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
const crops=new Map();
function crop(id,n){
 const key=id*3+n;
 if(crops.has(key))return crops.get(key);
 const tile=document.createElement('canvas');tile.width=tile.height=144;
 const c=tile.getContext('2d');
 c.drawImage(sheets[n],id%4*144,Math.floor(id/4)*144,144,144,0,0,144,144);
 crops.set(key,tile);return tile;
}
export function drawBoss(c,e,time){
 const id=bossIndex(e);
 if(id<0||!ready(sheets[0]))return false;
 const s=e.boss||{},mode=bossPose(e),a=s.telegraph;
 const phase=s.phase||1,ink=colors[id],size=sizes[id];
 const beat=Math.sin(time*(2.5+id*.13)),step=(e.stride||0)*.112;
 const wind=a?Math.max(0,Math.min(1,1-a.time/a.duration)):0;
 const release=mode==='rush'?1:mode==='strike'?Math.min(1,e.strikeLeft/.32):0;
 const dir=a?.dir||s.charge?.dir||e.strikeDir||{x:0,y:0};
 const n=mode==='phase'||wind>.28?1:release>.28?2:0;
 const tile=crop(id,ready(sheets[n])?n:0);
 const air=[1,3,8,9,10,11].includes(id);
 const bob=air?beat*3:mode==='move'?Math.abs(Math.sin(step))*(id===0?8:2):0;
 const foot=e.radius*.76;
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(e.x),Math.round(e.y+foot));
 if(mode==='death'){
  const t=1-e.life/e.maxLife;
  c.scale(size/144,size/144);
  for(let j=0;j<12;j++)for(let i=0;i<12;i++){
   const k=(i*17+j*31)%23/23,q=Math.min(1,Math.max(0,t*1.6-k*.6));
   c.globalAlpha=1-q*q;
   const y=(j-12)*12;
   c.drawImage(tile,i*12,j*12,12,12,(i-6)*12+q*(i-6)*6,air?y-q*(24+k*70):y*(1-q*q)-Math.sin(q*Math.PI)*k*44,12,12);
  }
  c.restore();return true;
 }
 if(phase>1||a||s.transition>0){
  c.save();c.fillStyle=ink;c.globalAlpha=.78;
  const count=phase===3?14:7;
  for(let i=0;i<count;i++){
   const angle=i*Math.PI*2/count+time*(.8+wind);
   const r=size*(.41+.09*wind);
   const x=Math.cos(angle)*r,y=-size*.46+Math.sin(angle)*r;
   c.fillRect(Math.round(x),Math.round(y),3+phase,3+phase);
  }
  c.restore();
 }
 const power=release*release;
 const recoil=Math.min(1,(e.flash||0)*5);
 c.translate(Math.round(dir.x*(power*9-wind*3)+(e.impact?.x||0)*recoil*3),Math.round(-bob+dir.y*power*6));
 if(mode==='move'&&!air&&id)c.rotate(Math.sin(step)*.034);
 const breath=beat*(id===0?.045:.012);
 const squash=id===0?wind*.16-power*.08:wind*.025;
 const w=size*(1-breath*.5+squash*.55),h=size*(1+breath-squash);
 if(recoil||s.transition>0||phase===3){
  c.shadowColor=recoil?'white':ink;c.shadowBlur=recoil?7:12;
 }
 c.drawImage(tile,Math.round(-w/2),-Math.round(h),Math.round(w),Math.round(h));
 c.restore();return true;
}
