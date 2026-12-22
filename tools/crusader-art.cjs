// Offline art pass. Run from repo root with @napi-rs/canvas available.
// Each pair is a hand-placed boss in the original 100-unit drawing.
// Entries follow idle, gait, attacks, spin, dash, recoil, down and recovery.

const fs=require('node:fs');
const pins=[
 [[69,62],[68,57],[71,57],[66,55],[71,59],[71,61],[77,62],[83,46],[72,58],[76,54],[66,87],[73,56],[65,54],[68,54],[68,56],[69,59]],
 [[64,62],[65,58],[72,60],[59,61],[68,59],[72,58],[69,60],[83,46],[68,62],[69,56],[54,87],[65,63],[73,62],[54,59],[57,66],[29,58]],
 [[51,60],[60,59],[70,60],[50,60],[34,62],[66,58],[66,56],[79,44],[61,60],[53,57],[48,88],[64,59],[65,60],[64,60],[49,58],[28,56]],
 [[30,60],[31,55],[27,52],[31,58],[27,58],[37,56],[39,69],[79,44],[42,60],[28,44],[29,86],[27,57],[31,48],[28,51],[30,56],[27,54]],
 [[28,58],[29,55],[28,54],[29,57],[27,56],[25,54],[23,53],[20,45],[37,52],[30,54],[34,86],[25,59],[29,50],[27,51],[28,57],[25,60]],
 [[30,56],[29,54],[34,52],[30,55],[29,54],[25,54],[34,54],[20,44],[34,51],[25,54],[28,82],[25,55],[30,52],[39,49],[32,50],[30,43]],
 [[71,61],[74,50],[39,54],[78,54],[76,58],[33,54],[51,70],[21,45],[38,51],[75,46],[78,86],[78,59],[48,55],[34,53],[46,58],[72,54]],
 [[72,61],[74,54],[77,54],[72,55],[76,59],[33,56],[76,71],[81,46],[80,61],[67,58],[72,86],[78,60],[75,51],[75,53],[34,53],[74,57]]
];
// Visible shoulder centres of the shield arm, with separate crouching poses.
const shoulders=[
 [[65,46],[65,46],[64,47],[64,46],[64,49],[63,48],[68,56],[66,46],[68,54],[65,46],[63,72],[69,49],[64,46],[64,47],[64,46],[64,49]],
 [[61,47],[61,48],[62,46],[58,49],[62,48],[66,50],[58,51],[64,48],[56,54],[60,49],[54,69],[62,53],[63,49],[55,52],[51,51],[40,49]],
 [[54,47],[56,45],[55,44],[51,48],[45,48],[61,48],[53,47],[57,47],[47,50],[52,49],[53,65],[55,47],[59,49],[55,50],[48,48],[43,49]],
 [[36,44],[37,44],[34,44],[35,43],[39,44],[40,46],[42,54],[66,44],[44,50],[41,47],[39,69],[38,47],[40,44],[39,46],[36,45],[36,45]],
 [[34,43],[36,44],[37,43],[35,44],[35,49],[37,46],[34,46],[35,45],[48,45],[37,48],[35,68],[35,48],[37,46],[37,45],[36,46],[36,45]],
 [[35,44],[37,44],[42,43],[37,45],[37,45],[35,46],[43,49],[36,45],[45,47],[36,48],[40,67],[37,46],[36,47],[46,47],[38,48],[41,44]],
 [[64,49],[64,49],[47,47],[64,50],[65,49],[47,50],[57,54],[35,45],[50,47],[62,47],[66,68],[64,50],[47,48],[46,49],[48,48],[62,48]],
 [[65,46],[63,46],[65,48],[63,46],[65,49],[44,50],[66,54],[65,45],[68,51],[61,50],[63,69],[66,49],[63,48],[65,49],[41,48],[64,49]]
];
// The second drawing sheet stores two views per column.
const extraPins=[
 [[69,60],[68,57],[68,59],[66,61],[68,70],[67,58],[69,51],[71,55]],
 [[67,61],[71,60],[71,59],[71,63],[65,72],[66,58],[75,51],[76,54]],
 [[53,60],[56,60],[59,61],[61,65],[59,74],[62,62],[39,66],[68,54]],
 [[50,59],[47,58],[45,56],[45,62],[45,72],[45,57],[30,58],[44,58]],
 [[29,60],[30,58],[30,56],[29,57],[30,62],[29,56],[28,54],[22,55]],
 [[33,58],[33,56],[34,54],[33,56],[34,62],[30,54],[35,52],[32,53]],
 [[74,62],[50,59],[54,62],[51,58],[76,71],[54,59],[75,58],[31,54]],
 [[75,65],[73,60],[57,65],[77,60],[75,65],[76,57],[76,55],[32,55]]
];
const extraShoulders=[
 [[65,48],[65,46],[65,46],[64,52],[64,57],[63,48],[62,43],[64,49]],
 [[62,50],[63,50],[64,48],[65,52],[61,60],[61,49],[64,45],[66,49]],
 [[54,46],[54,47],[55,47],[56,52],[55,61],[55,49],[42,52],[55,48]],
 [[41,46],[41,44],[39,45],[40,52],[38,61],[38,45],[36,45],[41,49]],
 [[35,44],[35,45],[35,45],[35,48],[35,51],[35,45],[34,43],[34,45]],
 [[39,45],[39,45],[41,43],[38,47],[43,49],[39,44],[43,42],[39,46]],
 [[64,48],[48,46],[51,48],[50,53],[65,58],[50,48],[63,46],[42,45]],
 [[66,50],[64,49],[52,51],[65,53],[66,55],[66,48],[66,46],[44,46]]
];
for(let r=0;r<8;r++){
 pins[r].push(...extraPins[r]);shoulders[r].push(...extraShoulders[r]);
}

// Preserve dark outlines and red cloth. Glints follow existing metal facets.
function polish(c,r,k){
 const image=c.getImageData(0,0,200,200),p=image.data;
 const low=[6,8,10,19,20].includes(k);
 const top=low?42:19,base=low?110:91;
 for(let y=top;y<base;y++)for(let x=28;x<172;x++){
  const j=(200*y+x)*4;
  if(p[j+3]<160)continue;
  const R=p[j],G=p[j+1],B=p[j+2];
  const brass=R>116&&G>68&&R>G*1.08&&G>B*1.38&&G>R*.49;
  if(brass){
   const shine=((x+2*y+7*r)%47<5?22:0);
   p[j]+=19+shine;p[j+1]+=10+shine;p[j+2]=B*.77+shine;
  }else if((r<3||r>5)&&y>top+24&&y<base-4&&R<62&&G<53&&B<72){
   p[j]=R*.62;p[j+1]=G*.64;p[j+2]=B*.76;
  }else if(R>145&&G>134&&Math.abs(R-B)<36){
   p[j]+=10;p[j+1]+=12;p[j+2]+=14;
  }
 }
 c.putImageData(image,0,0);
}


const ink='#201222',gold='#eba031',light='#fff2b3';
function stroke(c,color,w,...points){
 c.beginPath();for(const p of points)c.lineTo(...p);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function oval(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function plate(c,x,y,dir,scale=1){
 c.save();c.translate(x,y);c.scale(dir*scale,scale);c.rotate(.22);
 oval(c,0,0,10,9,ink);oval(c,0,-.4,8.9,7.8,'#77432b');
 oval(c,0,-1,8.6,7.2,gold);oval(c,0,-2,8,6.6,ink);
 oval(c,0,-2.5,7.6,5.9,'#51455c');oval(c,-1,-3.3,6.5,4.6,'#948394');
 oval(c,-2,-4,4.5,3,'#d7c6bb');stroke(c,'#fffced',1.7,[-5,-4],[-3,-6],[0,-6]);
 stroke(c,light,1.1,[-7,2],[-3,5],[1,5.5]);oval(c,6,2,1.1,1.1,'#ffcb48');c.restore();
}
function arm(c,r,k){
 const [x,y]=pins[r][k],[sx,sy]=shoulders[r][k];
 const dir=x<50?-1:1,back=r===4||r===5;
 const depth=[1,-2,-4,-4,3,3,4,3][r];
 const w=[14,13,10.6,8.5,7.8,9.7,9,11][r],h=k===10?8:14.5;
 const tilt=[.06,-.12,-.2,-.26,-.12,.25,.19,.16][r]+[0,.13,-.1,.07,-.15,.22,.11,.25,-.32,.16,.08,.04,-.11,.12,-.04,.17,.1,-.14,.06,.24,.14,-.05,-.2,.12][k]*dir;
 const elbow=[sx+(x-sx)*.54-dir*2,sy+(y-sy)*.63+3];
 const joint=[x-depth,y];
 for(const [color,width] of [[ink,11],['#594053',8],['#c8a28a',4]])stroke(c,color,width,[sx,sy],elbow,joint);
 plate(c,sx,sy,dir,k===10?.79:1);
 c.save();c.translate(x,y);c.rotate(tilt);
 oval(c,-depth,0,w+1,h+1,ink);oval(c,-depth,0,w,h,'#733920');
 oval(c,-depth*.55,0,w,h,'#c27a34');
 oval(c,0,0,w+1,h+1,ink);oval(c,0,0,w,h,'#8e451d');
 oval(c,0,-.8,w-.35,h-1,gold);oval(c,0,0,w-2,h-2,ink);
 const a=w-3,b=h-3;
 oval(c,0,0,a,b,back?'#85412b':'#41405e');
 c.save();c.clip();
 if(back){
  for(let i=-6;i<=6;i+=3)stroke(c,'#472532',.9,[i,-b],[i,b]);
  for(let sign of [-1,1]){
   const j=sign*b*.62;
   stroke(c,ink,3.8,[-a,j-1],[a,j+1]);stroke(c,'#db873c',1.8,[-a,j-1],[a,j+1]);
   oval(c,sign*3,j,1,1,light);
  }
  stroke(c,ink,4.7,[0,-b],[0,b]);stroke(c,'#e1a355',2,[0,-b],[0,b]);
 }else{
  oval(c,-a*.22,-b*.48,a,b*.79,'#898397');
  for(const [u,v] of [[a,0],[0,b]]){
   stroke(c,ink,5,[-u,-v],[u,v]);stroke(c,gold,2.7,[-u,-v],[u,v]);
   stroke(c,light,.8,[-u,-v-1],[0,-1]);
  }
  oval(c,depth*.34,0,w*.45,5.6,ink);oval(c,depth*.34,0,w*.36,4.6,'#a04b16');
  oval(c,depth*.34,-.9,w*.32,3.6,'#ffb825');oval(c,depth*.34-1,-2,1.8,1.4,light);
 }
 c.restore();
 c.beginPath();c.ellipse(0,0,w-.8,h-.8,0,3.35,5.28);c.strokeStyle=light;c.lineWidth=1.5;c.stroke();
 for(let i=0;i<4;i++){
  const t=(i+.5)*Math.PI/2;
  oval(c,(w-1)*Math.cos(t),(h-1)*Math.sin(t),.84,.9,i<2?'#773221':light);
 }
 // Chased rim, alternating silver bevels and small inset rivets.
 for(const [start,end,color,width] of [[3.46,4.29,'#fff6db',1.25],[4.4,4.93,'#fff3ae',.8],[5.3,5.95,'#ffe689',.95],[.28,1.52,'#803224',1.1],[1.68,2.4,'#a5451b',.8]]){
  c.beginPath();c.ellipse(0,0,w-.6,h-.6,0,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 for(let j=0;j<8;j++){
  const t=(j+.5)*Math.PI/4,x=(w-1.08)*Math.cos(t),y=(h-1.15)*Math.sin(t);
  oval(c,x,y,.81,.81,'#75361d');oval(c,x-.18,y-.35,.55,.5,j>3?'#fffbd8':'#ffc554');
 }
 if(!back&&k!==10){
  c.save();oval(c,0,0,a,b,'#00000000');c.clip();
  for(let sign of [-1,1]){
   const x=sign*a*.62;
   stroke(c,'#f8e6d288',1.15,[x-1,-b*.63],[x+1,-b*.41]);
   stroke(c,'#251637aa',1,[x-1,b*.48],[x+1,b*.65]);
  }
  c.restore();
 }

 c.restore();
 if(back){
  const cuff=[x+7,y-1];
  for(const [color,width] of [[ink,9],['#645166',6],['#c5a594',3]])stroke(c,color,width,elbow,cuff,[x,y]);
  stroke(c,ink,4,[x+5,y-4],[x+6,y+3]);stroke(c,gold,2,[x+5,y-4],[x+6,y+3]);
  oval(c,x,y,4.6,4.3,ink);oval(c,x,y,3.6,3.3,'#837484');
  for(let i=-2;i<=2;i+=2)stroke(c,'#ffdeb4',1,[x-2,y+i],[x+.6,y+i-.45]);
 }
}
module.exports={pins,shoulders};
if(require.main===module)(async()=>{
 const {createCanvas,loadImage}=require('@napi-rs/canvas');
 const a=createCanvas(2400,3200),ctx=a.getContext('2d');
 const im=await loadImage('assets/crusader992.webp');
 const between=await loadImage('assets/knight-between.webp');
 const cloth=[];
 for(let r=0;r<8;r++)for(let k=0;k<24;k++){
  const cell=createCanvas(200,200),c=cell.getContext('2d');
  const col=k<16?r:Math.floor(r/2),line=k<16?k:8*(r%2)+k-16;
  c.drawImage(k<16?im:between,col*200,line*200,200,200,0,0,200,200);
  polish(c,r,k);
  c.scale(2,2);c.lineJoin='round';c.lineCap='round';
  // Find the uninterrupted red lower hem, excluding plume and breast cross.
  const data=c.getImageData(0,0,200,200).data;
  const edge=[];
  for(let x=3;x<98;x++){
   if(r<2||r>6||k===10)break;
   let y=90;
   for(;y>=50;y--){
    const j=(y*200+x)*8;
    if(data[j+3]>180&&data[j]>104&&data[j]>data[j+1]*2.2&&data[j]>data[j+2]*1.65)break;
   }
   if(y>=50)edge.push([x,y]);
  }
  const spans=[];
  for(const pt of edge){
   let last=spans.at(-1)?.at(-1);
   if(!last||pt[0]-last[0]>2||Math.abs(pt[1]-last[1])>4)spans.push([]);
   spans.at(-1).push(pt);
  }
  const hem=spans.sort((a,b)=>b.length-a.length)[0];
  if(hem?.length>=8){
   stroke(c,'#7f2b1d',2.2,...hem);stroke(c,gold,1,...hem);
   for(let j=4;j<hem.length-2;j+=8){
    const [x,y]=hem[j];oval(c,x,y-2,1,1.5,light);
    stroke(c,'#ff8842',.7,[x,y-4],[x+(50-x)*.12,y-8]);
   }
   cloth.push(hem[Math.floor(hem.length*.5)]);
  }else cloth.push(null);
  if(!process.env.BARE){
   // Matching pauldron on the sword side. Leave raised gauntlets exposed.
   if(k<16&&[0,1,4,5,7].includes(r)&&![4,7,10,15].includes(k)){
    const outer=[
     [[32,46],[33,46],[34,47],[33,47],null,[37,47],[39,56],null,[36,53],[37,47],null,[34,49],[35,46],[34,47],[34,46]],
     [[34,49],[34,49],[34,49],[35,49],null,[42,49],[36,61],null,[36,56],[39,49],null,[32,51],[34,49],[43,54],[34,51]],
     null,null,
     [[66,44],[67,44],[67,46],[66,44],null,[64,43],[62,50],null,[62,46],[64,47],null,[67,47],[65,46],[60,47],[66,46]],
     [[65,43],[65,46],[66,44],[65,44],null,[60,42],[68,55],null,[65,52],[62,47],null,[66,47],[65,47],[69,47],[67,48]],
     null,
     [[34,46],[39,46],[41,47],[37,48],null,[56,49],[52,55],null,[48,51],[38,49],null,[40,49],[38,49],[42,47],[53,48]]
    ][r][k];
    plate(c,...outer,outer[0]<50?-1:1,.95);
   }
   arm(c,r,k);
  }
  ctx.drawImage(cell,(k<16?col:col+8)*200,line*200);
 }
 fs.writeFileSync(process.env.BARE?'/tmp/bare994.webp':'assets/crusader994.webp',a.toBuffer('image/webp',91));
 console.log(JSON.stringify(cloth));
})();
