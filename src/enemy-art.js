// Five source views. Mirror the three oblique/profile views for the eastern arc.
export const roster = 'slime mushroom goblin archer wraith sentinel cultist brute assassin scout hexer bulwark burrower chanter'.split(' ');
const heights=[31,48,48,55,54,59,54,64,47,45,56,60,40,59];
const views=[2,0,1,0,2,3,4,3];
const atlas=typeof Image==='undefined'?null:new Image();
if(atlas)atlas.src=new URL('../assets/enemies-079.png',import.meta.url).href;
const cache=new Map();
export function direction(e){
 const a=e.special?.dir||e.lockedAim||e.strikeAim||e.lastFacing||{x:e.moveX||0,y:e.moveY||0};
 return a.x||a.y?(Math.round(Math.atan2(a.y,a.x)*4/Math.PI)+8)%8:3;
}
export function pose(e,time){
 if(e.life!=null&&e.kind)return ['death',Math.min(7,Math.floor(8*(1-e.life/e.maxLife)))];
 if(e.flash>0)return ['hurt',Math.max(0,3-Math.ceil(e.flash*14))];
 const special=e.special;
 if(special){
  const duration={burrow:.75,teleport:.68,charge:.78,surge:.37,chant:.7,'assassin-windup':.61,'assassin-dash':.32,'scout-volley':.68,'hexer-chant':.47,'bulwark-bash':.64}[special.kind]||.6;
  const n=Math.max(0,Math.min(7,Math.floor(8*(1-special.time/duration))));
  if(['surge','assassin-dash'].includes(special.kind))return ['strike',Math.floor(n/3)];
  if(special.kind==='burrow')return ['dig',n];
  if(special.kind==='teleport')return ['fade',n];
  return ['prepare',n];
 }
 if(e.windup>0)return ['prepare',Math.min(7,Math.floor(8*(1-e.windup/(e.windupMax||.58))))];
 if(e.attackTimer>0)return ['strike',Math.max(0,7-Math.ceil(e.attackTimer*29))];
 if(e.castTimer>0)return ['prepare',Math.min(7,Math.floor(e.castTimer*14))];
 return e.moving?['walk',Math.floor((e.stride||0)/4)%8]:['idle',Math.floor((time+e.x*.013)*5)%8];
}
const clamp=v=>Math.min(1,Math.max(0,v));
function surface(n){
 const c=document.createElement('canvas');c.width=c.height=n;return c;
}
// Skin the source pixels around hips, shoulders and feet, caching each pose on demand.
function frame(row,col,state,k){
 const key=[row,col,state,k].join('/');
 if(cache.has(key))return cache.get(key);
 const base=row*7+col;
 if(!cache.has(base)){
  const c=surface(96),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(atlas,col*96,row*96,96,96,0,0,96,96);
  const data=g.getImageData(0,0,96,96).data;
  let top=0;while(top<95&&!data.subarray(top*384,(top+1)*384).some((v,i)=>i%4===3&&v))top++;
  cache.set(base,{data,span:95-top});
 }
 const {data,span}=cache.get(base), c=surface(128),g=c.getContext('2d'),im=g.createImageData(128,128);
 const t=k/7,wave=Math.sin(k*Math.PI/4),walk=state==='walk',dead=state==='death'?t:0;
 const hurt=state==='hurt'?1-k/4:0, prep=state==='prepare'?(k+1)/8:0,hit=state==='strike'?(1-t)**2:0;
 const float=row===4,gel=row===0,dig=row===12,heavy=[5,7,11].includes(row);
 const ranged=[3,6,9,10,13].includes(row),side=col===2?1:col===0||col===3?.72:0;
 const lift=float?4+wave*3:walk?Math.abs(wave)*(gel?10:heavy?1.5:3):0;
 const breath=state==='idle'?wave*(gel?3:1.4):0;
 const sy=1+(breath-lift*.1)/span-prep*(gel?.32:.09)+hit*(gel?.23:.035)-hurt*.09-dead*.78;
 const pixels=new Uint32Array(data.buffer),dest=new Uint32Array(im.data.buffer);
 for(let y=0;y<124;y++){
  const h=(110-y-lift)/sy,u=h/span,upper=clamp(u*2),leg=clamp((.36-u)*4);
  const lean=(prep*6-hit*(ranged?3:11)+hurt*7+dead*14)*upper*side;
  for(let x=2;x<126;x++){
   let dx=(x-64-lean)/(1+(1-sy)*(gel?.65:.16)),dy=h;
   if(walk&&!float&&!gel){
    const step=wave*Math.max(-1,Math.min(1,dx/5))*leg;
    dx+=step*side*(dig?3:5);dy-=Math.max(0,step)*(heavy?4:6);
   }
   if(float)dx+=Math.sin(u*6+k*.785)*leg*4;
   if(!gel&&col<5){
    const arm=clamp((Math.abs(dx)-8)/14)*clamp((.92-u)*6)*clamp(u*6);
    dy-=arm*(prep*(ranged?7:10)-hit*(ranged?-4:5)+(walk?wave*Math.sign(dx)*2:0));
    dx+=arm*(hit*7-prep*3)*side;
   }
   const sx=Math.round(dx+48),sy0=Math.round(95-dy);
   if(sx<0||sx>=96||sy0<0||sy0>=96)continue;
   const p=pixels[sy0*96+sx];if(!p)continue;
   dest[y*128+x]=p;
  }
 }
 g.putImageData(im,0,0);
 if(hurt){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(255,230,210,'+hurt*.62+')';g.fillRect(0,0,128,128)}
 const result={c,span};
 if(cache.size>520)cache.delete(cache.keys().next().value);
 cache.set(key,result);return result;
}
export function drawEnemy(c,e,time){
 const row=roster.indexOf(e.type==='death'?e.kind:e.type);
 if(row<0||!atlas?.naturalWidth)return false;
 const d=direction(e),[state,k]=pose(e,time);
 let col=views[d];
 // Authored side attacks. Retain the directional pose for vertical attacks.
 if(col===0||col===2){
  if(state==='prepare'&&k>=3)col=5;
  if(state==='strike'&&k<4)col=6;
 }
 const {c:img,span}=frame(row,col,state,k);
 const scale=heights[row]*(col===5?[.68,.88,1.21,1,1.06,1.15,1.14,1.15,1.2,1.15,1.2,1,1.32,1][row]:col===6?[.7,.83,.76,.8,.66,.85,.85,.85,.7,.62,.75,.83,.86,.86][row]:1)/span*(e.elite?1.1:1);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(e.x),Math.round(e.y+e.radius*.72));
 c.scale([0,1,7].includes(d)?-scale:scale,scale);
 if(state==='dig'){
  c.beginPath();c.rect(-64,-128,128,128);c.clip();c.translate(0,span*k*.12);
 }
 if(state==='fade')c.globalAlpha*=1-k*.12;
 if(state==='death')c.globalAlpha*=1-(k/7)**2;
 c.drawImage(img,-64,-110);c.restore();return true;
}
export function enemyTop(e){
 const h=heights[roster.indexOf(e.type)];
 return h?e.y+e.radius*.72-h*(e.elite?1.1:1):e.y-e.radius;
}
