
import {regions} from './campaign.js?v=0.122.0';

export {daylight,residents} from './town-world.js?v=0.128.0';
export function sprite(c,p,time){
 const x=Math.round(p.x),y=Math.round(p.y);
 c.save();c.translate(x,y);c.scale(p.flip?-2:2,2);
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const coat=['#37999b','#c37c39','#af4434','#875aa0','#5078a9','#c45781'][p.index%6];
 const hair=['#713826','#462534','#a35c34','#544163','#583429','#c68e4a'][p.index%6];
 const step=Math.round(Math.sin(time*8+p.index)*1.25);
 box(-7,-2,14,3,'#10192380');
 for(const s of [-1,1])box(s*2-1,-5,3,5+step*s,'#281e27');
 box(-5,-13,10,10,'#241f30');box(-4,-13,8,9,coat);
 box(-4,-7,8,2,'#57332b');box(0,-7,2,2,'#ffe394');
 box(-5,-11,2,6-step,'#f3bb84');box(4,-11,2,6+step,'#df9f70');
 box(-5,-20,10,8,hair);box(-3,-18,8,6,'#edb681');box(2,-16,1,2,'#241721');
 box(-4,-21,8,2,hair);box(-5,-19,4,5,hair);box(-3,-21,5,1,'#ffdea477');
 box(-4,-12,9,2,'#ffd77c');
 if(p.index%3===1){box(-6,-19,13,2,coat);box(-4,-23,8,5,coat);box(-4,-20,8,1,'#ffde82')}
 if(p.index%3===2)box(-3,-14,8,4,hair);
 c.restore();
}
export function life(c,folk,night,time,near,shade=true){
 c.save();
 for(const p of folk)sprite(c,p,time);
 if(shade){
 c.fillStyle='rgba(9,16,63,'+night*.53+')';c.fillRect(0,0,720,460);
 c.fillStyle='rgba(255,131,46,'+(.12*Math.sin(night*Math.PI))+')';c.fillRect(0,0,720,460);
 }
 c.globalCompositeOperation='lighter';
 for(const x of [60,180,540,660])for(const y of [138,324]){
  const light=c.createRadialGradient(x,y,1,x,y,66+3*Math.sin(time*4+x));
  light.addColorStop(0,'rgba(255,164,45,'+(.22+.53*night)+')');light.addColorStop(1,'#ff9e3300');
  c.fillStyle=light;c.fillRect(x-70,y-70,140,140);
 }
 for(let i=0;i<32;i++){
  c.fillStyle='rgba(255,232,125,'+(.15+night*.65)*(.5+.5*Math.sin(i+time*2))+')';
  c.fillRect((i*129+time*9)%720,90+(i*79)%320+Math.sin(time+i)*13,3,3);
 }
 c.globalCompositeOperation='source-over';c.textAlign='center';c.font='bold 13px system-ui';
 for(const p of folk){
  const active=near===p,w=active?76:16;
  c.fillStyle='#132230e8';c.fillRect(p.x-w/2,p.y-64,w,17);
  c.fillStyle='#ffdc8c';c.fillText(active?p.name:'…',p.x,p.y-51);
 }
 c.restore();
}
export function tavern(line,button,t,meal,switchHero){
 const scene=line('','canvas');scene.width=320;scene.height=110;scene.className='taproom';
 const c=scene.getContext('2d');
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 rect(0,0,320,110,'#281924');
 for(let i=0;i<14;i++)rect(0,i*8,320,7,i<7?'#533030':i%2?'#76472f':'#69402f');
 for(const x of [4,101,210,305])rect(x,0,9,110,'#331f25');
 for(let y of [21,40]){
  rect(118,y,82,4,'#291923');
  for(let i=0;i<10;i++){const x=120+8*i;rect(x,y-9,5,9,['#5c9383','#9e4452','#d3994c'][i%3]);rect(x+1,y-12,3,4,'#e4b979')}
 }
 rect(22,9,62,55,'#423542');rect(29,25,48,39,'#231721');
 for(let i=0;i<14;i++){const h=8+Math.round(18*Math.abs(Math.sin(i*13)));rect(32+3*i,61-h,3,h,'#fa742c');rect(32+3*i,62-h/2,3,h/2,'#ffea78')}
 sprite(c,{x:160,y:71,index:1},0);
 rect(91,53,137,23,'#392328');rect(91,52,137,5,'#bc7a46');
 for(let i=0;i<11;i++)rect(95+i*12,58,9,16,'#75412b');
 for(const x of [54,264]){
  sprite(c,{x,y:91,index:x===54?0:3,flip:x>100},0);
  rect(x-33,80,66,8,'#ce8347');rect(x-29,88,58,19,'#43242a');rect(x+12,71,7,9,'#ffc156');rect(x+12,70,7,3,'#fff0c1');
 }
 line('Zur goldenen Laterne · Wirtin Rika','h3');
 line(t.meal?'„Dein Topf steht bereit. Halt ihn gerade!“':'„Erst etwas Warmes. Vom Heldentum allein ist noch keiner satt geworden.“');
 button('Eintopf · 8 Gold · +15 LP für ein Kapitel',meal).disabled=t.meal||t.gold<8;
 button('Gerüchte am Tresen',()=>{note.textContent=t.atlas.progress?regions[t.atlas.progress-1].story:'Borin fehlt seit drei Nächten. Fenja hat seinen Hammer im Wald gehört.'});
 button('Charakterauswahl',switchHero);
 const note=line('','p');
}
