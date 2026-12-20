import {TOWER_STAGES} from './tower.js?v=0.17.0';
const colors=['#ff86b3','#70e7ff',...TOWER_STAGES.map(s=>s.color)];
export function arenaIndex(game){
 return game.tower?game.floorDepth+1:game.dungeon.seed%3===2?1:0;
}
export function design(seed){
 return ((seed^(seed>>>16))>>>0)%5;
}
function sheet(file){
 if(typeof Image==='undefined')return null;
 const img=new Image();img.src=new URL('../assets/world081/'+file+'.webp',import.meta.url).href;return img;
}
const monuments=sheet('arenas'),ruins=sheet('ruins');
function sprite(c,img,i,cols,x,y,size){
 if(!img?.naturalWidth)return;
 c.drawImage(img,i%cols*160,Math.floor(i/cols)*160,160,160,x-size/2,y-size,size,size);
}
export function arena(c,game,b,t){
 const index=arenaIndex(game),color=colors[index];
 const site=b.facade;
 c.save();c.translate(360,264);
 c.strokeStyle=color;c.globalAlpha=.16;c.lineWidth=3;
 const sides=[8,4,6,9,4,7,10,6,12,5,8,12][index];
 const step=2*Math.PI/sides;
 for(let j=0;j<sides;j++){
  c.rotate(step);c.beginPath();
  c.moveTo(98,0);c.lineTo(119,9);c.lineTo(132,0);c.lineTo(119,-9);c.closePath();
  c.stroke();c.beginPath();c.arc(0,0,148,0,step*.86);c.stroke();
 }
 c.restore();
 if(!site)return;
 const [x,y,size]=site;
 sprite(c,monuments,index,4,x,y,size);
 c.save();c.globalCompositeOperation='screen';
 const light=c.createRadialGradient(x,y-size*.5,0,x,y-size*.5,size*.63);
 light.addColorStop(0,color);light.addColorStop(1,color+'00');
 c.globalAlpha=.34+.09*Math.sin(t*3);c.fillStyle=light;c.fillRect(x-size/2,y-size,size,size);c.restore();
}
export function landmark(c,b,x,y,t){
 const i=b.id*5+b.style;
 sprite(c,ruins,i,5,x,y,76);
 c.save();
 if(b.id===0){
  const u=x+Math.sin(t*.56+x)*32,v=y-22+5*Math.sin(t*1.6);
  c.globalAlpha=.13+.09*Math.sin(t+x);c.fillStyle='#cef6ff';
  c.beginPath();c.arc(u,v,6,Math.PI,2*Math.PI);
  c.quadraticCurveTo(u+3,v+12,u+13,v+21);c.lineTo(u-5,v+12);c.fill();
  c.fillStyle='#142238';c.fillRect(u-3,v-1,2,3);c.fillRect(u+1,v-1,2,3);
 }else if(b.id===1){
  c.globalCompositeOperation='screen';c.globalAlpha=.21+.15*Math.sin(t*2+x);
  const g=c.createRadialGradient(x,y-29,0,x,y-29,45);
  g.addColorStop(0,['#ff6442','#acff58','#acff58','#e893ff','#66deff'][b.style]);g.addColorStop(1,'#48285700');
  c.fillStyle=g;c.fillRect(x-45,y-74,90,90);
 }else{
  c.globalAlpha=.26;c.translate(x,y);c.scale(1,-.28);
  sprite(c,ruins,i,5,0,0,76);
  c.scale(1,-1/.28);c.strokeStyle='#97f9ff';
  for(let j=0;j<3;j++){
   const k=(t*.56+j/3)%1;
   c.globalAlpha=.5*(1-k);c.beginPath();c.ellipse(0,4,6+26*k,2+7*k,0,0,2*Math.PI);c.stroke();
  }
 }
 c.restore();
}
