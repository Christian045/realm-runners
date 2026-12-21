import {pivots} from './head-poses.js?v=0.92.0';
const order=['warrior','hunter','mage','glasscannon','summoner','alchemist'];
const widths=[40,39,39,48,48,42];
const atlas=typeof Image==='undefined'?null:new Image();
if(atlas)atlas.src=new URL('../assets/heads92.webp',import.meta.url).href;
export const designReady=()=>atlas?.naturalWidth===684;
const heads=new Map();
function head(kind,row){
 const col=order.indexOf(kind),view=Math.min(row,8-row),key=col*8+row;
 if(heads.has(key))return heads.get(key);
 const tile=document.createElement('canvas'),s=widths[col];
 tile.width=tile.height=s;
 const c=tile.getContext('2d');c.imageSmoothingQuality='high';
 if(row>0&&row<4){c.translate(s,0);c.scale(-1,1)}
 c.drawImage(atlas,col*114,view*114,114,114,0,0,s,s);
 heads.set(key,tile);return tile;
}
export function designHead(c,kind,row,x,y,angle=0,scale=1){
 if(!designReady())return;
 const img=head(kind,row);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(scale,scale);
 const plume=kind==='warrior';
 const off=plume?[1,1,3,3,2,-3,-3,-1][row]:0;
 c.drawImage(img,-Math.floor(img.width/2)-off,-Math.floor(img.height/2)-(plume?6:kind==='summoner'?5:2));
 c.restore();
}
function buckler(c,x,y,row,clip,frame){
 const extended=clip==='dash'&&frame>=2&&frame<=4;
 const [dx,dy,w]=[[20,32,10],[17,32,11],[6,33,12],[-12,33,10],[-19,31,5],[-15,32,6],[9,32,4],[19,31,5]][row];
 c.save();
 const reverse=row>=4;
 if(reverse)c.globalCompositeOperation='destination-over';
 c.translate(x+dx,y+dy-(extended?16:0));c.scale(w/11,1);
 const brass=c.createLinearGradient(-7,-9,6,9);
 ['#fff8c4','#d18a30','#fff19c','#ae5b1d','#65371b'].forEach((v,i)=>brass.addColorStop(i/4,v));
 const steel=c.createLinearGradient(-5,-7,4,7);
 ['#9ca8c6','#535977','#282843','#474461'].forEach((v,i)=>steel.addColorStop(i/3,v));
 const rim=[[12,'#23151e'],[11,brass],[8.5,'#352136'],[7.5,steel]];
 for(const [r,color] of reverse?rim.reverse():rim){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 }
 c.fillStyle='#512d25';c.fillRect(-2,-9,4,18);c.fillRect(-9,-2,18,4);
 c.fillStyle=brass;c.fillRect(-1,-10,2,20);c.fillRect(-10,-1,20,2);
 for(const [r,color] of [[4,'#291622'],[3.2,brass],[2,'#b56424']]){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 }
 c.fillStyle='#fff2b0';c.fillRect(-2,-2,2,2);
 for(const a of [-7,6])for(const b of [-7,6])c.fillRect(a,b,1.3,1.3);
 c.restore();
}
function fabric(c,kind){
 const pixels=c.getImageData(0,0,96,96),v=pixels.data;
 for(let i=0;i<v.length;i+=4){
  if(v[i+3]<25)continue;
  const r=v[i],g=v[i+1],b=v[i+2];
  if(kind==='summoner'&&g>=r&&g>=b*.88&&b>r*.95){
   v[i]=g*1.12;v[i+1]=g*.56;v[i+2]=g*1.47;
  }
  if(kind==='alchemist'&&b>=r&&g>r){
   v[i]=g*.83;v[i+1]=g;v[i+2]=g*.48;
  }
 }
 c.putImageData(pixels,0,0);
}
function scarf(c,x,y,width,color,light){
 c.beginPath();c.moveTo(x-width,y-2);c.lineTo(x+width,y-2);c.lineTo(x+width-2,y+3);
 c.lineTo(x-2,y+7);c.lineTo(x-width+1,y+3);c.closePath();
 c.lineWidth=2;c.strokeStyle='#24161b';c.stroke();c.fillStyle=color;c.fill();
 c.fillStyle='#2e3a18';c.fillRect(x-5,y+3,7,2);c.fillRect(x+2,y+2,4,1);
 c.fillStyle=light;c.fillRect(x-width+2,y+1,5,1);c.fillRect(x-1,y+2,4,1);
}
export function costume(c,kind,clip,row,frame){
 if(!designReady()||!pivots[kind])return;
 if(kind==='hunter'&&clip==='idle'){row=frame;frame=0}
 const point=pivots[kind][clip]?.[row]?.[frame];if(!point)return;
 const [x,y]=point;
 if(kind==='warrior'&&clip==='special')row=(row+frame)%8;
 const falling=clip==='death'||(kind==='mage'&&clip==='action'&&frame>=14);
 const down=falling&&(kind==='mage'?frame===15:frame>=4);
 let angle=0;
 if(kind==='summoner'||kind==='alchemist')fabric(c,kind);
 if(falling){
  const sign=kind==='summoner'?(row<=4?1:-1):row<4?-1:1;
  angle=sign*(kind==='mage'?frame===15?.75:.22:kind==='warrior'?frame>4?.45:.06:[0,0,.1,.26,.4,.51,1.04,1.04][frame]);
 }
 if(kind==='warrior'){
  if(!falling||frame<3)buckler(c,x,y,row,clip,frame);
  else{
   c.save();c.translate(row<4?85:39,frame<5?95:105);c.scale(1,frame<5?.8:.38);
   buckler(c,-20,-32,0,clip,frame);c.restore();
  }
 }
 if(kind==='alchemist'&&!down){
  c.clearRect(x-16,y-20,32,21);
 }
 if(!down){
  if(kind==='hunter')scarf(c,x,y+12,11,'#466226','#b9ce53');
  if(kind==='alchemist'){
   scarf(c,x,y+12,11,'#47562b','#8baf48');
   if(row!==4){
    const u=x+(row>4?-10:3);
    for(let i=0;i<2;i++){
     const a=u+i*5,b=y+19-i;
     c.save();c.translate(a,b);c.rotate(-.16);
     c.fillStyle='#211523';c.fillRect(-1,-1,5,10);c.fillRect(0,-4,3,5);
     c.fillStyle='#c37a29';c.fillRect(0,-3,3,2);c.fillRect(0,7,3,1);
     c.fillStyle='#ead6a4';c.fillRect(0,-1,3,2);
     c.fillStyle='#46721c';c.fillRect(0,1,3,6);
     c.fillStyle='#a5e318';c.fillRect(0,2,2,4);
     c.fillStyle='#f1ffb5';c.fillRect(0,1,1,3);c.restore();
    }
   }
  }
  if(kind==='mage'&&row<2){c.fillStyle='#ffc561';c.fillRect(x-3,y+12,6,6);c.fillStyle='#b23ce7';c.fillRect(x-2,y+13,4,4)}
 }
 designHead(c,kind,row,x,y,angle,down?.74:1);
}
