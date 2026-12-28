import {regions} from './campaign.js';

export const homes=[
 {id:'homes',name:'Wohnhof',x:124,y:166},
 {id:'fountain',name:'Wunschbrunnen',x:360,y:163},
 {id:'gardens',name:'Kräutergarten',x:592,y:166},
 {id:'workshop',name:'Bauhütte',x:120,y:350},
 {id:'board',name:'Auftragsbrett',x:580,y:350}
];
export const docks=[
 {id:'cargo',name:'Kontor',x:130,y:167},
 {id:'captain',name:'Hafenmeisterin',x:360,y:160},
 {id:'beacon',name:'Leuchtturm',x:585,y:165},
 {id:'boat',name:'Fähranleger',x:360,y:344}
];
export const arches=regions.map(({name,id})=>({id:'arch'+id,region:id,name,x:120+240*(id%3),y:id<3?158:348}));
export const exterior=[0,1,3,4];
export const origin=i=>({x:i===1||i===4?720:0,y:i===3||i===4?460:0});
export const districtAt=(x,y)=>(x>=720?1:0)+(y>=460?3:0);
export const worldPoint=(i,p)=>({...p,x:p.x+origin(i).x,y:p.y+origin(i).y,area:i});
export function road(x,y){
 if(x<40||x>1400||y<110||y>872)return false;
 const a=x%720,b=y%460;
 if(Math.abs(x-720)<64&&Math.abs(b-246)<24)return true;
 if(y>=402&&y<=600&&Math.abs(a-240)<25)return true;
 return a>=48&&a<=672&&b>=125&&b<=415;
}
export function camera(p,interior){
 if(interior)return {x:0,y:0};
 // Keep the square framed near its centre and track the player across district borders.
 return {x:Math.round(Math.min(720,Math.max(0,(p.x-400)*1.12))),y:Math.round(Math.min(460,Math.max(0,(p.y-250)*1.12)))};
}
function brush(c){
 return (x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
}
function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function cottage(c,x,y,roof,n){
 const b=brush(c);
 b(x-54,y-7,116,15,'#14252799');b(x-44,y-54,88,54,'#432e30');
 b(x-39,y-50,78,46,'#bb8458');b(x-10,y-32,21,32,'#332231');
 for(const dx of [-32,17]){
  b(x+dx,y-34,16,19,'#432d30');b(x+dx+2,y-32,12,15,'#ffcb71');
  b(x+dx+7,y-32,2,16,'#80512f');b(x+dx,y-25,16,2,'#674032');
 }
 b(x+24,y-94,13,35,'#655251');
 for(let i=0;i<12;i++){
  const w=17+4*i;
  b(x-w,y-92+i*4,w*2,6,'#281f2e');b(x-w+3,y-93+i*4,w*2-6,3,roof);
 }
 b(x-60,y-46,120,4,'#e1ae65');
 for(let i=0;i<n;i++)b(x-21+i*8,y-42,5,7,'#f8d67f');
 halo(c,x,y-22,53,'#ffbb462f');
}
export function landscape(i,c,t,time){
 const b=brush(c);
 if(i===5){
  b(0,0,720,460,'#111329');
  for(let y=0;y<460;y+=20)for(let x=-(y%40);x<720;x+=40)b(x,y,38,18,(x+y)%60?'#242a42':'#2c3450');
  for(const x of [8,210,490,674]){
   b(x,0,36,460,'#171c2d');b(x+5,0,7,460,'#454760');b(x+16,0,2,460,'#bb9462');
   for(const y of [10,180,405])b(x-4,y,44,12,'#515777');
  }
  b(0,198,720,48,'#553056');for(const y of [200,240])b(0,y,720,3,'#c89c55');
  b(236,245,248,175,'#241e3e');
  for(const s of arches){
   const {x,y,region:j}=s,open=j<=t.atlas.progress,color=open?regions[j].color:'#65647a';
   halo(c,x,y-36,91,color+'55');
   for(let k=0;k<3;k++)b(x-55+k*6,y+9-k*6,110-12*k,6,['#3d4159','#666780','#9592a1'][k]);
   for(let k=0;k<16;k++){
    const a=k*Math.PI/15;
    b(x+Math.cos(a)*43-7,y-25-Math.sin(a)*58,14,18,k%2?'#646680':'#9192a4');
   }
   for(let k=-38;k<=38;k+=2){
    const w=32*Math.sqrt(1-k*k/1444);
    b(x-w,y-43+k,2*w,2,open?color:'#272940');
    b(x-w*.84,y-43+k,w*1.68,2,'#191737aa');
   }
   if(open)for(let k=0;k<30;k++){
    const a=time*1.5+k*2.7;b(x+Math.cos(a)*k,y-43+Math.sin(a)*k*1.18,3,3,k%3?color:'#fff');
   }else{
    b(x-13,y-48,26,23,'#b09870');b(x-8,y-61,16,13,'#b09870');b(x-5,y-58,10,10,'#252137');b(x-2,y-40,4,9,'#292035');
   }
   if(open&&j===t.atlas.progress)b(x-5,y+18,10,6,'#ffde82');
  }
  return;
 }
 const port=i===4;
 b(0,0,720,460,port?'#214a59':'#314b39');
 for(let k=0;k<1250;k++){
  const x=k*137%719,y=k*193%457;
  b(x,y,port?14:7,2,port?(k%3?'#285d6a':'#397583'):(k%3?'#496544':'#243e31'));
 }
 if(port){
  for(let j=0;j<39;j++)b(41+j*16,85,15,212,j%2?'#80583f':'#92674a');
  for(let j=0;j<10;j++)b(272+j*18,282,17,134,j%2?'#946845':'#7c5236');
  for(const x of [58,491]){
   for(let k=0;k<10;k++)b(x+k*4,356+k*3,135-k*8,3,k%2?'#522e2d':'#7e4734');
   b(x+61,274,5,81,'#4e312d');
   for(let k=0;k<25;k++)b(x+68,278+k*3,3+k*2,3,k%5?'#efd599':'#bf6254');
  }
  for(let k=0;k<24;k++)b((k*113+time*17)%720,391+k%7*9,13,2,'#9bdbcf');
  cottage(c,130,167,'#3f727c',t.levels.market);
  cottage(c,360,160,'#ae513a',t.stage);
  b(561,60,48,105,'#eee0bd');for(let k=0;k<3;k++)b(561,66+k*36,48,12,'#a94740');
  b(556,45,58,18,'#ffdf75');b(551,38,68,8,'#29273a');
  halo(c,585,53,70+9*Math.sin(time),'#ffd466ac');
 }else{
  for(const [x,y] of [[120,166],[120,350],[580,350]])cottage(c,x,y,x===580?'#437878':'#a8563b',t.levels.homes);
  for(let j=0;j<t.levels.homes;j++)cottage(c,60+j*119,90,j%2?'#596881':'#a14b3e',0);
  for(let k=0;k<6;k++)for(let j=0;j<4;j++){
   b(525+k*23,86+j*20,20,18,'#64452f');b(530+k*23,86+j*20,9,12,'#70a151');b(532+k*23,84+j*20,5,5,(k+j)%2?'#f6b854':'#da86a7');
  }
  for(let j=0;j<4;j++)b(310+j*8,155-11*j,100-j*16,14,j%2?'#909491':'#424b55');
  b(331,116,58,9,'#63d6cf');for(let j=0;j<9;j++)b(336+j*6,103+8*Math.sin(time*3+j),3,18,'#8de6ed');
 }
 for(let x=0;x<720;x+=24)for(let y=221;y<269;y+=12)b(x,y,23,11,port?'#aa8055':'#767164');
}
export function links(c){
 const b=brush(c);
 for(const y of [246,706]){
  for(let x=643;x<797;x+=11)b(x,y-26,10,54,'#92613b');
  for(const dy of [-29,27])b(638,y+dy,164,5,'#4e2f26');
 }
 for(const x of [240,960]){
  for(let y=385;y<600;y+=11)b(x-28,y,56,10,'#9c704b');
  for(const dx of [-31,27])b(x+dx,382,5,221,'#54342b');
 }
}
export function weather(c,time,wet){
 const b=brush(c);
 if(wet){
  b(0,0,720,460,'#15325436');
  for(let j=0;j<120;j++)b((j*79+720-time*65%720)%720,(j*139+time*312)%460,2,9,'#9fc9df89');
 }else for(let j=0;j<16;j++)b((j*127+time*15)%720,210+Math.sin(time+j)*85,4,2,'#e6b353');
 for(let i=0;i<3;i++){
  const x=75+i*245+40*Math.sin(time*.67+i),y=375+Math.sin(time+i)*4;
  b(x,y,17,8,i?'#c88045':'#ded4ba');b(x+13,y-6,8,10,'#e6c591');
  b(x+12,y-9,3,4,'#312631');b(x+19,y-9,3,4,'#312631');b(x+18,y-3,2,2,'#101928');
  b(x-4,y-4+Math.sin(time*5)*3,5,8,'#cbb195');
  for(let j=0;j<2;j++)b(x+3+j*9,y+7,3,4+Math.sin(time*7+j*3)*2,'#332637');
 }
}
