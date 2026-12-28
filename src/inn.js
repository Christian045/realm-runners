import {sprite} from './living.js?v=0.122.0';

export const tables=[
 {id:'hearth',name:'Kamin',x:120,y:152},
 {id:'bar',name:'Rikas Tresen',x:360,y:163},
 {id:'notice',name:'Reisechronik',x:598,y:152},
 {id:'company',name:'Stammtisch',x:155,y:334},
 {id:'tales',name:'Geschichten',x:565,y:334}
];

export function innArt(){
 const layer=document.createElement('canvas');layer.width=360;layer.height=230;
 const c=layer.getContext('2d');
 function rect(x,y,w,h,tint){c.fillStyle=tint;c.fillRect(x,y,w,h)}
 function glow(x,y,r,alpha){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'rgba(255,173,66,'+alpha+')');light.addColorStop(1,'#ff912500');
  rect(x-r,y-r,2*r,2*r,light);
 }
 function mug(x,y){rect(x,y,5,6,'#ac5d2c');rect(x+1,y,2,6,'#ffb756');rect(x-1,y,7,2,'#fff0ce')}
 rect(0,0,360,230,'#211821');
 for(let y=0;y<218;y+=8)for(let x=-(y%3)*16;x<360;x+=48){
  rect(x,y,47,7,y<69?'#553232':['#73402d','#864f33','#7d4532'][(x+y+300)%3]);
  rect(x+2,y,41,1,'#d491453d');rect(x+3,y+3,1,1,'#2a1923');
 }
 for(const x of [3,96,244,342]){
  rect(x,0,15,85,'#2b1d22');rect(x+3,0,9,83,'#653727');rect(x+4,0,2,79,'#865038');
  rect(x-2,64,19,21,'#36242a');rect(x,66,15,16,'#664235');
 }
 for(const y of [10,23,36,49]){
  rect(123,y,114,4,'#291923');
  for(let i=0;i<16;i++){
   const x=126+7*i;
   rect(x,y-7,4,7,['#498174','#a5504c','#ca8a3c'][(i+y)%3]);rect(x+1,y-10,2,4,'#ffc986');
  }
 }
 for(const y of [80,87,94]){
  rect(140+y-80,y,80-(y-80)*2,130-(y-80)*2,['#422333','#d9a25c','#8d3540'][(y-80)/7]);
 }
 for(let y=107;y<195;y+=20)for(let j=-4;j<=4;j++)rect(179+j*2,y+Math.abs(j)*2,3,3,'#da9c5e');
 rect(27,17,65,58,'#36242a');
 for(let j=0;j<7;j++)for(let i=0;i<5;i++)rect(28+i*13,18+j*8,12,7,(i+j)%2?'#766064':'#5f5057');
 rect(38,42,43,33,'#211821');rect(22,36,74,6,'#ad7644');rect(23,73,71,5,'#78605e');
 rect(268,30,62,47,'#382429');rect(271,33,56,40,'#986242');
 for(let j=0;j<3;j++){
  const y=38+j%2*9,x=275+j*17;
  rect(x,y,13,20,'#ffcf84');rect(x+6,y,2,3,'#a53536');
  for(let n=0;n<3;n++)rect(x+2,y+6+n*4,8-n,1,'#935134');
 }
 sprite(c,{x:180,y:73,index:1},0);
 rect(119,66,122,16,'#322127');rect(116,59,128,9,'#b87343');rect(116,59,128,2,'#edb96f');
 for(let j=0;j<10;j++)rect(121+j*12,68,10,12,'#7f4029');
 for(const x of [125,147,211,228])mug(x,54);
 for(const x of [77,282]){
  for(const s of [-1,1]){
   rect(x+s*19-7,133,14,15,'#352129');
   sprite(c,{x:x+s*19,y:148,index:x===77?s+2:s+4,flip:s>0},0);
   rect(x+s*19-7,172,14,12,'#362027');rect(x+s*19-6,171,12,9,'#b47746');
  }
  rect(x-34,144,68,26,'#321f24');
  for(let j=0;j<4;j++)rect(x-33,143+j*6,66,5,j%2?'#a56538':'#bf7b41');
  for(const dx of [-20,14])mug(x+dx,147);
  rect(x,138,3,13,'#fff5be');rect(x,135,3,4,'#ffac34');glow(x,136,35,.44);
 }
 for(const x of [8,341]){
  rect(x,0,11,220,'#2a1c24');
  for(const y of [35,110,183]){rect(x+2,y,7,10,'#ffc267');glow(x+5,y,35,.6)}
 }
 const base=c.getImageData(0,0,360,230);
 return (ctx,t,time)=>{
  c.putImageData(base,0,0);
  for(let i=0;i<13;i++){
   const h=Math.round(8+Math.sin(time*5+i)*5+14-Math.abs(i-6)*2);
   rect(40+i*3,73-h,3,h,'#fa6422');rect(40+i*3,73-Math.round(h*.58),3,Math.round(h*.58),'#ffdf67');
  }
  glow(59,63,67,.47+Math.sin(time*6)*.05);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,720,460);
 };
}
