import {guildArt,guildLife,places} from './quarter.js';

import {seeded} from './dungeon.js?v=0.101.0';

export function townArt(area=0){
 const layer=document.createElement('canvas');
 layer.width=360;layer.height=230;
 const c=layer.getContext('2d'),rand=seeded(717);
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
 function oval(x,y,w,h,color){
  for(let j=-h;j<=h;j++){
   const span=Math.round(w*Math.sqrt(1-j*j/h/h));
   box(x-span,y+j,2*span+1,1,color);
  }
 }
 function pine(x,y,h){
  oval(x,y,13,4,'#102322');box(x-2,y-14,4,15,'#352926');
  for(let i=0;i<4;i++){
   const top=y-5-h*.28-i*h*.19;
   for(let j=0;j<h*.34;j++){
    const w=Math.round(j*(.93-i*.09))+Math.floor(rand()*3);
    box(x-w,top+j,w*2+1,3,'#0e2426');
    box(x-w,top+j,w,1,i%2?'#235044':'#1c413d');
    box(x-w,top+j,Math.ceil(rand()*4),1,i%2?'#467459':'#315f50');
   }
  }
 }
 box(0,0,360,230,'#263f35');
 for(let i=0;i<4600;i++){
  const x=rand()*360,y=rand()*230;
  box(x,y,2+Math.floor(rand()*6),1+Math.floor(rand()*3),['#324c3a','#1d3733','#40573a','#243c32'][i%4]);
 }
 for(let y=59;y<231;y+=5)for(let x=(y%2)*5;x<360;x+=10){
  const d=Math.min(Math.abs(178-x),Math.abs(y-107)+Math.max(0,39-x,x-315),Math.abs(y-193)+Math.max(0,45-x,x-313),Math.abs(x-58)+Math.max(0,85-y,y-180),Math.abs(x-298)+Math.max(0,85-y,y-180),Math.hypot(x-180,y-151)-25);
  if(d<9+rand()*7){
   box(x,y,10,5,'#414038');box(x,y,9,4,['#615c4c','#736955','#544f44','#665e4d'][Math.floor(rand()*4)]);
   box(x,y,7,1,'#81765c');
  }
 }
 for(let y=20;y<=61;y+=14)for(let x=0;x<375;x+=11+rand()*9)pine(x,y,33+rand()*16);
 for(let y=65;y<250;y+=12){pine(3+rand()*8,y,39);pine(352+rand()*6,y,42)}
 for(let x=8;x<360;x+=12)pine(x,247+rand()*6,34);
 function lantern(x,y){
  box(x-1,y-17,3,18,'#382920');box(x-2,y-17,5,7,'#e38939');box(x-1,y-16,3,4,'#ffe79a');box(x-3,y-18,7,2,'#241e22');
  const g=c.createRadialGradient(x,y-14,1,x,y-14,24);g.addColorStop(0,'#ffb34160');g.addColorStop(1,'#ff8b2600');box(x-24,y-38,48,48,g);
 }
 for(const x of [30,90,270,330])for(const y of [83,176])lantern(x,y);
 function hut(x,y,red){
  box(x-23,y-25,46,25,'#281f20');
  for(let i=-21;i<22;i+=4)box(x+i,y-22,3,21,'#825438');
  box(x-5,y-16,11,16,'#302526');
  for(const a of [-17,10]){box(x+a,y-14,8,8,'#ffc25c');box(x+a+3,y-14,2,8,'#563521');box(x+a,y-11,8,1,'#563521')}
  box(x+12,y-45,7,19,'#554746');box(x+11,y-46,9,3,'#8f8070');
  for(let j=0;j<20;j++){
   const w=10+j;
   box(x-w,y-42+j,w*2,4,'#1c1c24');
   box(x-w+1,y-42+j,w*2-2,1,(red?['#bc6241','#93432d','#72332a','#52292a']:['#718090','#475469','#36425b','#243246'])[j%4]);
  }
  box(x-12,y-44,24,3,'#b68b5c');box(x-29,y-22,60,2,'#b57c44');
 }
 if(area){
  guildArt({box,oval,hut,lantern});
  const court=c.getImageData(0,0,360,230);
  return (ctx,t,time)=>{
   c.putImageData(court,0,0);guildLife(time,{box,oval});
   ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,720,460);
  };
 }
 hut(59,79,false);hut(299,79,true);
 for(let i=0;i<9;i++)box(273+i*6,65,6,7+i%2*2,i%2?'#e1c68a':'#963534');
 box(276,76,48,6,'#503325');box(276,76,48,2,'#ce975b');
 box(46,71,26,12,'#271d1a');box(47,72,24,4,'#d39038');box(47,77,24,5,'#925026');
 for(const x of [49,58,67])box(x,71,2,12,'#f3c470');
 for(let i=0;i<4;i++){box(40,161+i*4,32,3,'#a57246');box(69,158+i*4,13,3,'#766858')}
 box(51,143,3,20,'#a7794b');box(48,143,18,11,'#aa4631');box(54,145,5,5,'#f1bc64');
 for(let i=0;i<14;i++)oval(180+Math.cos(i*.45)*13,154+Math.sin(i*.45)*6,3,2,i%2?'#817466':'#504c47');
 for(let i=0;i<23;i++){
  const a=i/22*Math.PI;
  const x=180+Math.cos(a)*21,y=68-Math.sin(a)*31;
  box(x-4,y-4,9,10,'#202633');box(x-3,y-4,7,8,'#596371');box(x-3,y-4,6,2,'#93a09c');
  if(i%3===0)box(x-1,y-1,2,3,'#77f8ff');
 }
 const base=c.getImageData(0,0,360,230);
 return (ctx,t,time)=>{
  c.putImageData(base,0,0);
  const l=t.levels;
  if(l.homes||t.stage>1)hut(62,175,t.stage>=4);
  if(t.stage>=5){
   for(let x=14;x<347;x+=8){
    box(x,23,8,12,'#515861');box(x,20,5,4,'#899096');box(x,26,7,1,'#737982');
   }
  }
  for(let i=0;i<l.homes;i++)hut([114,245,80,277,43,317][i],39,i%2);
  if(l.store)for(let i=0;i<l.store;i++){
   const x=22+8*(i%3),y=85-8*Math.floor(i/3);
   box(x,y,8,8,'#40281c');box(x+1,y+1,6,6,'#ad7740');box(x+3,y+1,1,6,'#744326');
  }
  if(l.wood)for(let i=0;i<3+l.wood;i++)box(86,168-i*3,16,2,i%2?'#935733':'#d29558');
  if(l.stone)for(let i=0;i<5+l.stone;i++)oval(235+i%4*6,186-Math.floor(i/4)*4,4,3,i%2?'#737982':'#a2a19b');
  if(l.iron){
   oval(326,159,15,12,'#60626a');box(318,151,16,10,'#161c29');
   box(316,149,20,3,'#ba8548');box(317,152,2,10,'#82542e');box(333,152,2,10,'#82542e');
  }
  const built=t.rifts?.works||[];
  if(built.includes(0))hut(249,56,true);
  if(built.includes(1))hut(111,56,false);
  if(built.includes(2))for(const x of [154,206]){
   box(x-4,38,9,36,'#483334');box(x-2,38,4,36,'#d59a46');
   for(const y of [37,43,69])box(x-6,y,13,3,'#ffdb85');
  }
  if(built.includes(3))for(let j=0;j<13;j++){
   const a=Math.PI*j/12,x=180+Math.cos(a)*32,y=55-Math.sin(a)*31;
   box(x-2,y,5,1,'#c7ffff');box(x,y-2,1,5,'#fff7b2');
  }
  if(l.portal){lantern(151,70);lantern(209,70)}
  if(l.market)for(let i=0;i<l.market;i++)oval(279+i*6,74,3,2,i%2?'#c45337':'#e9b64f');
  if(t.stage>=6){lantern(113,131);lantern(247,131)}
  if(t.stage===7)for(const x of [19,339]){box(x-5,8,11,45,'#85858a');box(x-3,12,6,32,'#852740');box(x-6,5,13,4,'#ffcb66')}
  t.jobs.forEach((job,i)=>{
   const x=Math.floor(({wood:104,stone:226,iron:321}[job]??(100+i*13))+Math.sin(time*.7+i)*8);
   const y=(job?179:110)+(i%3)*6;
   oval(x,y,5,2,'#192b29');box(x-3,y-9,6,8,['#398690','#b76a3c','#9276aa'][i%3]);
   box(x-2,y-13,5,5,'#efbb83');box(x-3,y-15,6,3,'#563527');
   box(x-2,y-2,2,3,'#362837');box(x+1,y-2,2,3,'#362837');
  });
  if(t.forge){
   hut(294,174,true);for(let i=0;i<l.forge;i++)box(282+i*4,153,3,3,"#ffd267");box(280,157,12,16,'#342128');box(281,162,10,10,'#e47027');box(283,166,6,6,'#ffe386');
   box(301,171,13,4,'#adb1ac');box(305,175,5,4,'#485262');
  }else for(let j=0;j<4;j++){box(274+j*12,155,3,21,'#9b7952');box(273,159+j*4,42,2,'#64452f')}
  if(t.smith){box(267,161,9,14,'#452e2c');box(268,156,7,7,'#e5af7a');box(267,155,9,3,'#844931');box(269,165,5,8,'#bf723c')}
  for(let r=16;r>0;r--)oval(180,66,r,Math.round(r*1.6),`hsl(${185+r*3} 70% ${30+2*r+7*Math.sin(time*3+r)}%)`);
  for(let i=0;i<24;i++){
   const a=time*1.8+i*1.26;
   box(180+Math.cos(a)*i*.67,65+Math.sin(a)*i,2,2,'#b9ffff');
  }
  for(let i=0;i<11;i++){
   const h=Math.round(6+Math.sin(i*12+time*8)*3+11-Math.abs(5-i)*2);
   box(170+i*2,155-h,2,h,'#fa6725');box(170+i*2,155-h*.6,2,Math.ceil(h*.6),'#ffdf67');
  }
  ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,720,460);
 };
}
export function labels(c,t,near,area=0){
 c.textAlign='center';c.font='bold 14px system-ui';
 for(const s of places[area]){
  const name=s.id==='forge'&&!t.forge?'Schmiede bauen':s.name;
  const w=Math.ceil(c.measureText(name).width)+20;
  const y=s.y-(s.id==='fire'?64:100);
  c.fillStyle='#08151ce8';c.fillRect(s.x-w/2,y,w,23);
  c.fillStyle=near===s?'#ffe193':'#e4e6d9';c.fillText(name,s.x,y+17);
 }
}
