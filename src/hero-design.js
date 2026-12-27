import {pivots} from './head-poses.js?v=0.93.0';
const order=['warrior','hunter','mage','glasscannon','summoner','alchemist'];
const widths=[44,43,43,51,51,45];
const atlas=typeof Image==='undefined'?null:new Image();
if(atlas)atlas.src=new URL('../assets/heads92.webp',import.meta.url).href;
export const designReady=()=>atlas?.naturalWidth===684&&coats?.naturalWidth===660;
const coats=typeof Image==='undefined'?null:new Image();
if(coats)coats.src=new URL('../assets/coats93.webp',import.meta.url).href;
const wardrobe=new Map();
function lightTile(ctx,tile){
 const w=tile.width,h=tile.height,pixels=ctx.getImageData(0,0,w,h),v=pixels.data;
 for(let y=1;y<h;y++)for(let x=1;x<w;x++){
  const i=4*(y*w+x);if(v[i+3]<120)continue;
  const edge=v[i-1]<100||v[i-w*4+3]<100;
  const light=1.22-.18*y/h-.09*x/w;
  for(let j=0;j<3;j++)v[i+j]=v[i+j]*light+(edge?[42,23,9][j]:0);
 }
 ctx.putImageData(pixels,0,0);
}
function garment(kind,row){
 const col=order.indexOf(kind),view=Math.min(row,8-row);
 const key=col*8+row;
 if(wardrobe.has(key))return wardrobe.get(key);
 const tile=document.createElement('canvas'),side=view===2;
 tile.width=[41,40,41,44,41,39][col]-(side?5:view%2?2:0);
 tile.height=[43,39,44,43,43,40][col];
 const g=tile.getContext('2d');g.imageSmoothingQuality='high';
 if(row>0&&row<4){g.translate(tile.width,0);g.scale(-1,1)}
 g.drawImage(coats,110*col,110*(side?1:view>2?2:0),110,110,0,0,tile.width,tile.height);
 // Bake highlights once at native sprite resolution, before facing and gait compositing.
 g.resetTransform();lightTile(g,tile);
 wardrobe.set(key,tile);return tile;
}
// Follow the shoulders at the collar and the hips at the belt. The hem
// lags behind the step independently, without moving the feet or hand anchors.
export function dress(c,kind,row,x,y,phase,lean=0,compression=1){
 const tile=garment(kind,row),w=tile.width,h=tile.height;
 const swing=Math.sin(phase),turn=Math.sin(row*Math.PI/4);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(x),Math.round(y+8));c.scale(1,compression);
 for(let y0=0;y0<h;y0++){
  const t=y0/h;
  const dx=lean*t+turn*Math.sin(Math.PI*t)*2+Math.max(0,t-.57)*5*swing;
  c.drawImage(tile,0,y0,w,1,Math.round(dx-w*.5),y0,w,1);
 }
 if(kind==='hunter'||kind==='glasscannon'){
  const red=kind==='glasscannon',d=Math.round(2*swing);
  c.fillStyle=red?'#702115':'#26301b';
  c.beginPath();c.moveTo(-12,5);c.lineTo(12,5);c.lineTo(9,12);c.lineTo(d,16);c.lineTo(-10,12);c.fill();
  c.fillStyle=red?'#c73c13':'#628123';c.fillRect(-10,6,20,5);c.fillRect(-6+d,11,11,2);
  c.fillStyle=red?'#ff8b38':'#bfda52';c.fillRect(-9,9,5,1);c.fillRect(-4,10,7,1);
 }
 if(kind==='alchemist'&&row!==4){
  c.translate(row>4?-9:4,14);c.rotate(-.16+.1*swing);
  for(const a of [0,5]){
   c.fillStyle='#271826';c.fillRect(a-1,-1,5,10);
   c.fillStyle='#ffcb70';c.fillRect(a,-2,3,2);c.fillRect(a,7,3,1);
   c.fillStyle='#6ace14';c.fillRect(a,1,3,6);
   c.fillStyle='#eeff8c';c.fillRect(a,1,1,4);
  }
 }
 c.restore();
}

const heads=new Map();
function head(kind,row){
 const col=order.indexOf(kind),view=Math.min(row,8-row),key=col*8+row;
 if(heads.has(key))return heads.get(key);
 const tile=document.createElement('canvas'),s=widths[col];
 tile.width=tile.height=s;
 const c=tile.getContext('2d');c.imageSmoothingQuality='high';
 if(row>0&&row<4){c.translate(s,0);c.scale(-1,1)}
 c.drawImage(atlas,col*114,view*114,114,114,0,0,s,s);
 c.resetTransform();lightTile(c,tile);
 heads.set(key,tile);return tile;
}
export function designHead(c,kind,row,x,y,angle=0,scale=1,phase=0){
 if(!designReady())return;
 const img=head(kind,row);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(scale,scale);
 const plume=kind==='warrior';
 const off=plume?[1,1,3,3,2,-3,-3,-1][row]:0;
 const left=-Math.floor(img.width/2)-off,top=-Math.floor(img.height/2)-(plume?6:kind==='summoner'?5:2);
 const free=plume?16:kind==='summoner'?13:0;
 c.shadowColor='#140e1ba0';c.shadowOffsetY=1;c.shadowBlur=1;
 c.drawImage(img,0,free,img.width,img.height-free,left,top+free,img.width,img.height-free);
 c.shadowColor='transparent';
 for(let j=0;j<free;j++){
  const shift=Math.round(2*Math.sin(phase-j*.06)*(1-j/free));
  c.drawImage(img,0,j,img.width,1,left+shift,top+j,img.width,1);
 }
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
 // Keep the rotated coat and hood above the painted sole on the final fall.
 if(kind==='alchemist'&&down){c.save();c.translate(0,-4)}
 const phase=(clip==='motion'?Math.max(0,frame-1):frame)*Math.PI/4;
 const root=kind==='warrior'?64:48,sole=kind==='warrior'?112:88;
 if(!down){
  const lean=Math.max(-9,Math.min(9,root-x));
  dress(c,kind,row,x,y,phase,lean,Math.max(.5,Math.min(1,(sole-y-15)/43)));
 }else{
  c.save();
  c.translate(root,sole-14);c.rotate(angle);
  dress(c,kind,row,0,-23,phase,0,.7);c.restore();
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
 designHead(c,kind,row,x,y,angle,down?.74:1,phase);
 if(kind==='alchemist'&&down)c.restore();
}
