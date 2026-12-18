// Offline sprite baker. Use "node tools/pack-alchemist.cjs" with the game's
// Playwright Chromium installed. Optional arguments: 4×2 turn, fall and kneeling sheets.
// The registered 96px keys are checked in. No build step is needed by the game.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../assets/heroes/alchemist/apothecary');
const file = name => path.join(root, name + '.png');
const load = name => 'data:image/png;base64,' + fs.readFileSync(name).toString('base64');

async function bake({sources, register}) {
 const images = await Promise.all(sources.map(async src => {
  const img = new Image(); img.src = src; await img.decode(); return img;
 }));
 function canvas(w = 96, h = 96) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d', {willReadFrequently:true});
 }
 function nativePixels(g) {
  const im = g.getImageData(0,0,g.canvas.width,g.canvas.height), a = im.data;
  for(let i=0;i<a.length;i+=4){
   if(a[i+3]<120){ a.fill(0,i,i+4); continue; }
   for(let j=i;j<i+3;j++) a[j]=Math.round(a[j]*(a[i+3]<216?.78:1));
   a[i+3]=255;
  }
  // Cull isolated edge flecks from repacking the sleeve and satchel masks.
  const w=g.canvas.width;
  for(let i=3;i<a.length;i+=4) if(a[i]){
   let adjacent=0;
   for(const d of [-w-1,-w,-w+1,-1,1,w-1,w,w+1])if(a[i+d*4])adjacent++;
   if(adjacent<2) a.fill(0,i-3,i+1);
  }
  g.putImageData(im,0,0);
 }
 function prepare(img, falling) {
  if(!register)return img;
  const g=canvas(768,96), scan=canvas(img.width,img.height);
  scan.drawImage(img,0,0);
  const a=scan.getImageData(0,0,img.width,img.height).data;
  for(let i=0;i<8;i++){
   const w=img.width/4,h=img.height/2;
   let l=img.width,t=img.height,r=0,b=0;
   for(let y=Math.round(h*(i>>2));y<Math.round(h*((i>>2)+1));y++)
    for(let x=Math.round(w*(i%4));x<Math.round(w*(i%4+1));x++){
     if(a[(y*img.width+x)*4+3]<155)continue;
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
   const scale=falling?Math.min(.185,75/(r-l+1)):72/(b-t+1);
   const width=Math.round((r-l+1)*scale),height=Math.round((b-t+1)*scale);
   const center=falling?48:[48,49,49,49,48,47,47,47][i];
   g.imageSmoothingQuality='high';
   g.drawImage(img,l,t,r-l+1,b-t+1,Math.round(center-width/2)+96*i,88-height,width,height);
  }
  // Restore small brass highlights when reducing the high-resolution keys.
  const data=g.getImageData(0,0,768,96), raw=new Uint8ClampedArray(data.data);
  for(let n=0;n<raw.length;n+=4) if(raw[n+3]>130){
   for(let c=0;c<3;c++){
    const v=raw[n+c];
    let detail=0;
    for(const delta of [-4,4,-3072,3072])
     if(raw[n+delta+3]>130)detail+=v-raw[n+delta+c];
    data.data[n+c]=v*1.065+detail*.145;
   }
  }
  g.putImageData(data,0,0);
  nativePixels(g);
  return g.canvas;
 }
 const keys=prepare(images[0],false), fall=prepare(images[1],true), brace=prepare(images[2],true);
 const art = {}, sockets = {};
 if(register) Object.assign(art,{turn:keys,fall,brace});
 // POSES
 // All tracks use south, SW, W, NW, N, NE, E, SE. Coordinates belong to
 // the registered body. Arm anchor order is always anatomical right, left.
 const shoulders = [
  [[37,46],[59,46]], [[39,46],[57,46]], [[45,46],[50,46]], [[55,46],[41,47]],
  [[59,46],[37,46]], [[53,46],[42,46]], [[46,46],[51,46]], [[40,46],[57,46]]
 ];
 // The inside outline of each exposed sleeve, traced down to the glove.
 // For a profile, cut out the foreground sleeve and paint the leather below.
 const edges = [
  [[33,43,38,45,40,52,37,62,35,66],[64,43,59,45,57,51,60,62,62,66]],
  [[39,44,40,51,40,60,38,65],[59,43,55,45,55,53,58,66]],
  [[46,45,46,54,45,64,51,67,55,62,56,52,54,45]],
  [[40,44,45,45,45,55,40,64,38,68]],
  [[35,44,39,45,38,54,37,61,35,66],[62,43,59,46,59,55,61,64,62,66]],
  [null,[56,43,50,45,50,53,55,63,57,67]],
  [[43,44,41,52,43,58,45,66,52,67,53,61,50,55,50,46]],
  [[40,41,43,44,42,55,39,64,38,68],[57,45,56,50,59,59,60,65]]
 ];
 const side = i=>i===2||i===6;
 const directions=[[0,1],[-.707,.707],[-1,0],[-.707,-.707],[0,-1],[.707,-.707],[1,0],[.707,.707]];
 const hems=[
  [[34,71],[41,74],[45,69],[50,70],[54,75],[63,71]],
  [[35,71],[41,70],[45,70],[49,75],[63,72]],
  [[37,73],[41,71],[46,72],[56,73],[59,71]],
  [[36,72],[49,74],[50,71],[53,73],[62,72]],
  [[34,72],[40,75],[45,70],[47,75],[58,74],[63,72]],
  [[33,71],[40,73],[49,71],[58,74],[60,71]],
  [[36,72],[51,74],[54,70],[60,73]],
  [[33,72],[46,75],[49,70],[53,75],[62,72]]
 ];
 // A full opaque cuff, palm and two sleeve segments can be rotated around
 // their own joints. Shorten their projections when throwing toward the camera.
 function cut(img,points) {
  const g=canvas();
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.clip();g.drawImage(img,0,0);
  return g.canvas;
 }
 function patch(img,x,y,w,h,points){
  const g=canvas(w,h);
  g.drawImage(points?cut(img,points):img,x,y,w,h,0,0,w,h);
  return g.canvas;
 }
 const source = Array.from({length:8},(_,i)=>patch(keys,96*i,0,96,96));
 const sleeve=patch(source[2],45,44,11,12,[45,49,47,45,52,44,55,46,56,53,55,56,46,56]);
 const arm=patch(source[2],46,54,9,10,[46,55,54,55,55,64,46,64]);
 const hand=patch(source[0],29,56,10,10,[30,57,37,56,38,61,36,65,29,65]);
 const bodies=source.map((img,i)=>{
  const g=canvas();

  g.drawImage(cut(img,[0,0,96,0,96,67,...hems[i].slice().reverse().flat(),0,67]),0,0);
  const a=g.getImageData(0,0,96,96);
  // Remove the original arms under the articulated ones.
  for(const [j,edge] of edges[i].entries()){
   if(!edge)continue;
   const outside=j?96:0;
   const area=side(i)?edge:[outside,edge[1],...edge,outside,edge.at(-1)];
   const alpha=cutMask(area);
   for(let p=0;p<alpha.length;p+=4) if(alpha[p+3]>65){
    const x=(p/4)%96,y=Math.floor(p/384);
    if(!side(i)){a.data.fill(0,p,p+4);continue;}
    const belt=y>=56&&y<=59;
    const c=belt?(y===56?[101,64,37]:[61,36,23]):y<60?[51,34,26]:[65,43,31];
    const sh=1+Math.cos((x-47)/3)*.10;
    a.data.set([...c.map(v=>v*sh),255],p);
   }
  }
  g.putImageData(a,0,0);
  if(i===6){
   // The original east key had a three-quarter face. Use the actual profile
   // above the scarf without mirroring the pack, belt, or throwing hand.
   g.clearRect(0,0,96,40);
   g.save();g.translate(96,0);g.scale(-1,1);
   g.drawImage(source[2],0,0,96,40,0,0,96,40);g.restore();
  }
  return g.canvas;
 });
 function cutMask(points){
  const g=canvas();g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fill();return g.getImageData(0,0,96,96).data;
 }
 function segment(g,img,p,q,top,bottom,width=1) {
  const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
  g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(-dx,dy));
  g.drawImage(img,-img.width*width/2,-top,img.width*width,Math.max(4,len)+top+bottom);
  g.restore();
 }
 function drawArm(g,shoulder,elbow,grip,far,open){
  g.save();
  if(far)g.filter='brightness(.79)';
  segment(g,sleeve,shoulder,elbow,2.4,1.3,far?.89:1);
  segment(g,arm,elbow,grip,.8,1,far?.86:.94);
  if(open){
   const angle=Math.atan2(grip[1]-elbow[1],grip[0]-elbow[0]);
   g.save();g.translate(...grip);g.rotate(angle);
   g.drawImage(hand,-4,-4,9,8);
   g.fillStyle='#261810';g.fillRect(1,-2,6,4);g.fillStyle='#744b31';g.fillRect(2,-2,4,2);
   g.restore();
  } else g.drawImage(hand,grip[0]-4,grip[1]-4,9,9);
  g.restore();
 }
 // Each key specifies the elbow and centre of the mitt. The left arm
 // provides a counterweight, including when the right arm is occluded.
 const carry = [
  [[33,54,32,55],[62,54,63,62]],
  [[36,53,32,54],[60,54,61,62]],
  [[40,53,33,54],[51,55,49,63]],
  [[57,53,61,54],[38,55,36,63]],
  [[63,54,64,55],[33,54,32,62]],
  [[59,54,65,55],[43,54,47,61]],
  [[47,55,56,54],[55,52,57,59]],
  [[36,54,42,55],[60,54,63,61]]
 ];
 // Flask is guided by the glove, then leaves from this exact track at 4/8.
 const ready=[
  [31,52,30,44],[31,51,27,45],[36,50,29,45],[61,47,63,40],
  [65,51,67,44],[61,49,66,44],[52,53,60,45],[38,54,47,47]
 ];
 const wind=[
  [29,48,25,40],[33,48,32,39],[46,45,51,37],[59,48,65,41],
  [66,48,70,39],[58,50,62,41],[40,48,35,39],[31,48,28,40]
 ];
 const sling=[
  [33,52,39,56],[32,50,26,52],[36,44,27,43],[58,39,62,32],
  [63,40,62,33],[61,41,66,36],[55,45,64,43],[47,51,55,53]
 ];
 const counter=[
  [64,51,67,58],[61,52,67,57],[57,52,62,56],[41,54,46,60],
  [31,50,28,56],[38,53,33,57],[51,53,46,60],[58,53,54,58]
 ];
 const reach = [[-3,-1],[-4,-1],[-4,0],[-3,-2],[3,-2],[4,-1],[4,-1],[4,0]];
 const mix=(a,b,t)=>a.map((x,j)=>x+(b[j]-x)*t);
 const shift=(point,dx,dy)=>point.map((v,k)=>v+(k%2?dy:dx));
 const round=a=>a.map(Math.round);
 const boots = [
  [[40,88],[57,88]], [[42,87],[57,88]], [[48,88],[48,88]], [[41,88],[56,86]],
  [[40,88],[56,88]], [[40,86],[54,88]], [[48,88],[48,88]], [[39,88],[56,87]]
 ];
 // Preserve the toes and highlights from the actual directional keys.
 const shoes=source.map((img,i)=>boots[i].map(([cx,cy],j)=>{
  const mid=[48,49,0,50,48,46,0,49][i],w=side(i)?19:16;
  const start=side(i)?cx-9:j?mid:mid-w;
  const pic=patch(img,start,cy-13,w,13);
  return {pic,offset:start-cx};
 }));
 function drawLegs(g,i,clip,f,drop,torsoX,torsoY){
  const [dx,dy]=directions[i], walking=clip==='walk',dash=clip==='dash';
  const step = [0,.63,1,.62,0,-.63,-1,-.62][f];
  const lift = [5,3,0,0,0,0,0,3];
  const thrust = [0,.45,.95,1,1,.82,.39,0][f];
  const leg=(j)=>{
   const rightFoot = j===(i<2||i===6||i===7?0:1);
   const distance=walking?(rightFoot?1:-1)*step:dash?(rightFoot?1:-1)*thrust*1.25:0;
   const swing=walking?lift[(f+(rightFoot?0:4))%8]:0;
   const [cx,cy]=boots[i][j],{pic,offset}=shoes[i][j];
   const depth=distance*dy, extra=side(i)?(j?1:-1)*2:0;
   const x=Math.round(cx+extra+distance*dx*8+(j?1:-1)*drop*1.6);
   // One planted boot always retains contact. The other bends at the knee.
   const y=dash?88-(distance<0?Math.round(thrust*4):0)
    :Math.round((walking?88:cy)-swing+(swing||Math.abs(step)>.8?Math.min(0,depth*3):0));
   const hip=[cx+torsoX*.6,66+torsoY+drop*2];
   const knee=[x+(walking?dx*swing*.65:0),y-13];
   g.save();
   if(side(i)&&j===0)g.filter='brightness(.67)';
   g.strokeStyle='#1f1716';g.lineWidth=10;g.lineCap='round';g.lineJoin='round';
   g.beginPath();g.moveTo(...hip);g.lineTo(...knee);g.lineTo(x,y-8);g.stroke();
   g.strokeStyle='#382a27';g.lineWidth=6;g.stroke();
   g.translate(x,y-7);
   if(walking&&swing)g.rotate(dx*swing*.058);
   g.drawImage(pic,offset,-6);g.restore();
  };
  if(i===1||i===5||side(i)){leg(0);leg(1);}else{leg(1);leg(0);}
 }
 function paint(i,clip,f,g) {
  const [dx,dy]=directions[i], throwing=clip==='attack'||clip==='special';
  const big=clip==='special',walk=clip==='walk',dash=clip==='dash',aim=clip==='aim';
  const bob=[0,0,-1,-1,-1,0,0,0][f];
  const stride=[0,.7,1,.65,0,-.7,-1,-.65][f];
  const action=[0,-.4,-1,-.22,.92,1,.48,0][f];
  const crouch=[0,1,2,2,2,2,1,0][f];
  const recoil=[.25,.84,1,.8,.55,.3,.1,0][f];
  const dashScale=[.25,.65,1,1,1,.83,.47,.12][f];
  let right=carry[i][0],left=carry[i][1],tilt=0,down=bob,drop=0;
  if(clip==='idle'){
   right=shift(right,0,[0,0,0,-1,-1,-1,0,0][f]);
   left=shift(left,0,[0,1,1,1,0,0,0,0][f]);
  }
  if(walk){
   down=[1,0,-1,0,1,0,-1,0][f];
   right=shift(right,-dx*stride*2.7,-dy*stride*2);
   left=shift(left,dx*stride*5,dy*stride*2-Math.abs(stride));
   tilt=1;
  }
  if(aim){
   right=shift(ready[i],Math.round(stride),[0,-1,-1,-1,0,0,1,1][f]);
   left=mix(left,counter[i],.28);
   tilt=-.6;
  }
  if(throwing){
   // Anticipation, overhand swing, open fingers at the event and recovery.
   const lifted=shift(wind[i],0,big?-5:0);
   const release=shift(sling[i],0,big?-6:0);
   const last=shift(release,dx*1.2,3);
   right=[ready[i],mix(ready[i],lifted,.61),lifted,
    mix(lifted,release,.62),release,last,mix(last,right,.55),right][f];
   if(f===3)right=shift(right,0,-5);
   // Profile keys keep the round flask clear of the face. The far arm
   // scoops forward under the shoulder, the near arm winds up past the hip.
   if(i===2){
    if(f===1)right=big?[37,49,29,42]:[39,54,31,51];
    if(f===2)right=big?[38,44,29,35]:[40,54,34,59];
    if(f===3)right=big?[37,41,28,34]:[37,52,29,51];
   }
   if(i===6){
    if(f===1)right=[42,54,46,51];
    if(f===2)right=big?[38,46,29,39]:[40,51,32,55];
    if(f===3)right=big?[52,46,60,37]:[51,54,59,48];
   }
   if(i===7&&f===3)right=big?[38,46,36,39]:[38,53,43,51];
   if(i===3&&f===2)right=big?[61,43,67,35]:[62,48,68,43];
   left=mix(left,counter[i],[.25,.05,-.2,.36,.95,1,.55,0][f]);
   tilt=action*(big?4:3);down=[0,1,1,0,-1,1,1,0][f];
  }
  if(dash){
   tilt=dashScale*7;down=crouch;
   right=shift(right,-dx*dashScale*6,-dy*dashScale*2-2*dashScale);
   left=mix(left,counter[i],dashScale);
  }
  if(clip==='hurt'){
   tilt=-recoil*5;down=Math.round(recoil*2);
   right=mix(right,ready[i],recoil*.53);
   left=shift(left,dx*recoil*3,-recoil*3);
  }
  if(clip==='death'){
   if(f>=4){
    // Separate painted contact keys show the knee, bracing palm and back.
    // The boots stay on the floor as the actor comes to rest.
    const facing=i<4?-1:1;
    if(f<6){
     const height=f===4?96:86;
     g.drawImage(brace,i*96,0,96,88,facing*(f-4)*3,88-height,96,height);
    }else g.drawImage(fall,i*96,0,96,88,0,0,96,88);
    return null;
   }
   tilt=[-2,-1,2,6][f];down=[1,3,8,14][f];
   drop=f;
   right=shift(right,-f*1.6,f*1.8);
   left=shift(left,f*1.6,f*1.8);
  }
  const x=clip==='death'?(i<4?-1:1)*[0,1,3,7][f]:Math.round(tilt*dx),y=Math.round(down+tilt*dy*.32);
  const hipX=Math.round(x*.34),hipY=Math.round(y*.65);
  drawLegs(g,i,clip,f,drop,hipX,hipY);
  const a=round(shift(right,x,y)),b=round(shift(left,x,y));
  const limb=(j,track,far)=>drawArm(g,shift(shoulders[i][j],x,y),
   track.slice(0,2),track.slice(2),far,j===0&&throwing&&(f===4||f===5));
  const rightBehind=i>=1&&i<=4,leftBehind=i>=4&&i<=7;
  if(rightBehind)limb(0,a,true);
  if(leftBehind)limb(1,b,true);
  // Upper layers share the same shoulder pivot. Only the apron hem swings.
  // Sample each destination scanline once, even when the shoulders rise.
  for(let destY=14+y;destY<76+hipY;destY++){
   const h=Math.min(1,Math.max(0,(destY-47-y)/(25+hipY-y)));
   const k=destY-Math.round(y+(hipY-y)*h);
   const sway=walk?stride*dx*1.6*h*h:0;
   const destX=Math.round(x+(hipX-x)*h-sway);
   g.drawImage(bodies[i],0,k,96,1,destX,destY,96,1);
  }
  if(!leftBehind)limb(1,b,false);
  if(!rightBehind)limb(0,a,false);
  if(clip==='idle'&&f===5){
   const shineX=[41,46,41,34,null,59,55,50][i];
   if(shineX){
    const shineY=[23,23,26,28,0,27,26,24][i];
    g.fillStyle='#fffdcd';g.fillRect(shineX,shineY,1,2);
   }
  }
  if(clip==='death')return null;
  let [rx,ry]=reach[i];
  if(throwing&&f>=3&&f<=5){rx=Math.round(dx*4.5);ry=Math.round(dy*2)-2;}
  if(i===3){rx=4;ry=-2;}
  if(i===6&&throwing&&f===2){rx=-4;ry=-1;}
  if(i===7&&throwing&&f===3){rx=big?-4:3;ry=-1;}
  return [a[2]+rx,a[3]+ry];
 }
 const clips=['idle','walk','aim','attack','special','dash','hurt','death'];
 for(const clip of clips){
  const sheet=canvas(768,768), points=[];
  for(let i=0;i<8;i++){
   const strip=[];
   for(let f=0;f<8;f++){
    const g=canvas();
    strip.push(paint(i,clip,f,g));
    nativePixels(g);
    sheet.drawImage(g.canvas,f*96,i*96);
   }
   points.push(strip);
  }
  art[clip]=sheet.canvas;
  if(clip!=='death')sockets[clip]=points;
 }

 return {sheets:Object.entries(art).map(([k,c])=>[k,c.toDataURL().split(',')[1]]),sockets};
}
(async()=>{
 const originals=process.argv.slice(2);
 if(originals.length!==0&&originals.length!==3)throw Error('Provide all three art sheets or neither');
 const sources=(originals.length?originals:[file('turn'),file('fall'),file('brace')]).map(load);
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage();
  const {sheets,sockets}=await page.evaluate(bake,{sources,register:!!originals.length});
  fs.mkdirSync(root,{recursive:true});
  for(const [name,b64] of sheets) fs.writeFileSync(file(name),Buffer.from(b64,'base64'));
  if(Object.keys(sockets).length)fs.writeFileSync(path.resolve(__dirname,'../src/alchemist-grip.js'),
   '// Flask centres in 96px cells. Generated by tools/pack-alchemist.cjs.\nexport const FLASK_CENTRES = '+JSON.stringify(sockets)+';\n');
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
