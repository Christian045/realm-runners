import {windupZone,FAN_STEP,reaction} from './combat-cues.js?v=0.129.0';
const pi=Math.PI,tau=pi*2;
const palette={warrior:'#ffd378',hunter:'#b8ee92',mage:'#bda2ff',summoner:'#6ceac4',glasscannon:'#fa99df',alchemist:'#c3e968'};
const pigments={burn:'#ff9057',poison:'#aff572',frost:'#81e7ff'};
const hues={
 warrior0:'#8ecfff',warrior1:'#ffe089',warrior2:'#ffa252',
 hunter0:'#fff0af',hunter1:'#adee89',hunter2:'#8adff7',
 mage0:'#ff8653',mage1:'#93ebff',mage2:'#c9a9ff',
 summoner0:'#82e8cd',summoner1:'#bf92ff',summoner2:'#96ffc6',
 glasscannon0:'#f7a7ff',glasscannon1:'#ffddf9',glasscannon2:'#ff7495',
 alchemist0:'#a6e264',alchemist1:'#ffc456',alchemist2:'#70ffbf'
};
function arc(c,r,start=0,end=tau){
 c.beginPath();c.arc(0,0,r,start,end);c.stroke();
}
function line(c,...points){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.stroke();
}
function shard(c,x,y,len,width,angle){
 const u=Math.cos(angle),v=Math.sin(angle);
 c.beginPath();c.moveTo(x-u*len*.35,y-v*len*.35);c.lineTo(x-v*width,y+u*width);
 c.lineTo(x+u*len,y+v*len);c.lineTo(x+v*width,y-u*width);c.closePath();c.fill();
}
function spokes(c,n,r,len,spin,width=3){
 for(let i=0;i<n;i++){
  const a=spin+tau*i/n;
  shard(c,Math.cos(a)*r,Math.sin(a)*r,len,width,a);
 }
}

// Telegraph without filling the floor. Enemy danger marks draw on top.
export function skillGround(c,g,quiet){
 const p=g.player,z=windupZone(g);
 if(z){
  c.save();c.translate(z.x,z.y);c.lineWidth=2;
  c.strokeStyle=c.fillStyle=pigments[z.recipe]||palette[p.kind];
  c.globalAlpha=.44+.42*z.progress;
  if(z.fan){
   c.rotate(z.angle);
   for(let i=0;i<z.fan;i++){
    const a=FAN_STEP*(i-(z.fan-1)/2);
    shard(c,72*Math.cos(a),72*Math.sin(a),20+42*z.progress,2,a);
   }
  }else{
   const r=z.radius;
   for(let i=0;i<4;i++)arc(c,r,i*pi/2-.38,i*pi/2+.38);
   spokes(c,4,r-7,8,0);
   if(!quiet){c.globalAlpha=.31;arc(c,r*(1.12-.12*z.progress))}
   if(p.kind==='glasscannon'||p.kind==='alchemist')spokes(c,4,16,-11,pi/4);
   if(p.kind==='summoner')arc(c,14);
  }
  c.restore();
 }
 for(const a of p?.impulses||[]){
  if(a.id!=='hunter2'||a.delay<=0)continue;
  c.save();c.translate(a.x,a.y);c.strokeStyle=c.fillStyle=hues.hunter2;c.lineWidth=2;
  c.globalAlpha=.55;arc(c,a.reach,-pi/2,-pi/2+tau*(1-a.delay/.8));spokes(c,8,26,-13,pi/8);
  c.restore();
 }
}

// Paint actual resolved targets, including the servant origin and delayed echoes.
export function drawTechnique(c,e,alpha,quiet){
 const t=quiet?.52:1-alpha,u=1-(1-t)**3,r=e.radius,wave=r*(.16+.84*u);
 const ink=e.rune===2?'#9aeaff':hues[e.id];
 c.save();c.translate(e.x,e.y);c.lineCap='round';c.lineJoin='round';
 c.strokeStyle=c.fillStyle=ink;c.lineWidth=e.master?3:2;c.globalAlpha=alpha*.85;
 const targets=e.targets;
 switch(e.id){
  case 'warrior0':
   arc(c,wave);spokes(c,8,wave,-17,0,5);
   line(c,-24,-39,0,-46,24,-39,19,-13,0,0,-19,-13,-24,-39);break;
  case 'warrior1':
   arc(c,wave);arc(c,wave*.78);spokes(c,12,wave*.86,14,pi/12);
   for(const v of targets)shard(c,v.x-e.x,v.y-e.y,80*alpha,6,-pi/2);break;
  case 'warrior2':
   c.rotate(e.angle);c.lineWidth=6;arc(c,wave,-pi/2,pi/2);
   c.strokeStyle='#ffefc7';c.lineWidth=2;arc(c,wave-7,-1.5,1.5);break;
  case 'hunter0':case 'hunter1':case 'glasscannon1':case 'mage2':{
   let x=0,y=-28;
   if(!targets.length){c.rotate(e.angle);line(c,0,0,54,0)}
   if(e.id==='hunter1'){
    c.save();c.rotate(e.angle);c.globalAlpha=alpha*.38;
    arc(c,wave,-pi/2,pi/2);c.globalAlpha=alpha*.85;
    for(let i=-3;i<=3;i++)shard(c,Math.cos(i*.44)*wave,Math.sin(i*.44)*wave,13,3,i*.44);
    c.restore();
   }
   for(const v of targets){
    const dx=v.x-e.x,dy=v.y-e.y-14;
    if(e.id==='mage2'){
     c.beginPath();c.moveTo(x,y);
     for(let j=1;j<8;j++)c.lineTo(x+(dx-x)*j/8+(j%2?7:-7),y+(dy-y)*j/8+(j%2?-6:6));
     c.lineTo(dx,dy);c.stroke();x=dx;y=dy;
    }else{
     c.lineWidth=e.id==='glasscannon1'?5:2;line(c,x,y,dx,dy);
     shard(c,dx,dy,23,5,Math.atan2(dy-y,dx-x));
     if(e.id==='glasscannon1'){c.strokeStyle='#fff';c.lineWidth=1;line(c,x,y,dx,dy)}
    }
   }break;
  }
  case 'hunter2':
   spokes(c,12,r*(1-.65*u),-26,0,6);arc(c,r*(1-.65*u));break;
  case 'mage0':
   arc(c,wave);for(let i=0;i<13;i++){
    const a=tau*i/13;shard(c,wave*Math.cos(a),wave*Math.sin(a),22+20*(i%2),6,-pi/2+.31);
   }break;
  case 'mage1':
   spokes(c,6,wave*.54,wave*.43,0,6);spokes(c,6,wave*.66,18,pi/6);arc(c,wave);break;
  case 'summoner0':
   for(let i=0;i<5;i++){
    const a=i*tau/5+t;arc(c,wave,a-.8,a);
    shard(c,wave*Math.cos(a),wave*Math.sin(a),17,5,a+pi/2);
   }break;
  case 'summoner1':
   for(const v of targets){
    c.save();c.translate(v.x-e.x,v.y-e.y-25);
    line(c,0,-18,11,0,0,16,-11,0,0,-18);arc(c,6);c.restore();
   }
   arc(c,34);break;
  case 'summoner2':
   arc(c,wave);arc(c,wave*.92);line(c,0,-20,e.ownerX-e.x,e.ownerY-e.y-24);
   spokes(c,6,36,13,pi/6);break;
  case 'glasscannon0':
   spokes(c,12,wave*.8,32,t,5);arc(c,wave*.55);break;
  case 'glasscannon2':
   for(let i=0;i<3;i++){c.lineWidth=2+i;arc(c,wave*(.66+i*.17))}break;
  case 'alchemist0':
   c.globalAlpha=alpha*.48;
   for(let i=0;i<9;i++){
    c.save();c.rotate(i*tau/9);c.translate(wave*.65,0);arc(c,wave*.32);c.restore();
   }break;
  case 'alchemist1':
   arc(c,wave);spokes(c,9,wave*.62,27,e.angle,6);spokes(c,9,wave*.9,9,e.angle+.3);break;
  case 'alchemist2':
   arc(c,wave);
   for(let i=0;i<6;i++){
    const a=tau*i/6,x=wave*.68*Math.cos(a),y=wave*.68*Math.sin(a)-t*25;
    line(c,x-6,y,x+6,y);line(c,x,y-6,x,y+6);
   }break;
 }
 if(!quiet&&e.rune){c.strokeStyle='#f9f6e5';c.lineWidth=1;arc(c,22+t*15,0,e.rune*pi/2)}
 c.restore();
}

export function enemyMotion(c,e){
 if(!(e.hurtTimer>0||e.windup>0||e.attackTimer>0||e.strikeLeft>0||e.boss?.telegraph))return;
 const m=reaction(e),foot=e.y+e.radius*.72;
 // Lean about the ground point. Never move the warning, shadow or hitbox.
 c.translate(e.x,foot);c.transform(1,0,-m.x/60,1-m.y/92,0,0);c.translate(-e.x,-foot);
}
export function enemyFollow(c,e){
 if(!(e.attackTimer>0||e.strikeLeft>0))return;
 const m=reaction(e);
 c.save();c.translate(e.x,e.y-8);c.rotate(m.angle);
 c.strokeStyle=c.fillStyle=m.shot?'#edbaff':'#ffb383';c.globalAlpha=.68*m.swing;
 c.lineWidth=3;
 if(m.shot)spokes(c,6,10,12,0);
 else arc(c,e.radius+16+m.swing*10,-1.06,1.06);
 c.restore();
}
export function contactArt(c,e,alpha,quiet){
 const t=quiet?.4:1-alpha,h=e.finisher||e.critical;
 const r=(h?29:19)*(1+t),heavy=['axe','greatsword','longbow','crossbow'].includes(e.weapon);
 c.save();c.translate(e.x,e.y-10);c.rotate(e.angle||0);c.globalAlpha=alpha;
 c.fillStyle=c.strokeStyle=palette[e.kind]||'#fff3d4';c.lineWidth=2;
 switch(e.kind){
  case 'warrior':shard(c,0,0,r*1.6,heavy?6:4,-.92);if(h)shard(c,0,0,r,4,.9);break;
  case 'hunter':shard(c,r*.3,0,r*1.35,heavy?5:3,0);line(c,-9,-8,2,0,-9,8);break;
  case 'mage':spokes(c,6,r*.47,r*.45,pi/6);break;
  case 'glasscannon':for(let i=-2;i<=2;i++)shard(c,r,i*r*.35,14,3,i*.32);break;
  case 'summoner':arc(c,r*.72);shard(c,0,0,18,5,pi/2);break;
  case 'alchemist':for(let i=0;i<5;i++){c.rotate(tau/5);c.beginPath();c.arc(r*.72,0,2+i%3,0,tau);c.fill()}break;
 }
 if(h&&!quiet){c.fillStyle='#fffae5';spokes(c,4,6,19,pi/4,2)}
 c.restore();
}
