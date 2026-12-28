import {regions} from './campaign.js';

export const homes=[
 {id:'homes',name:'Wohnhof',x:124,y:166},
 {id:'fountain',name:'Wunschbrunnen',x:360,y:163},
 {id:'gardens',name:'Kräutergarten',x:592,y:166},
 {id:'workshop',name:'Bauhütte',x:120,y:350}
];
export const docks=[
 {id:'cargo',name:'Kontor',x:130,y:167},
 {id:'captain',name:'Hafenmeisterin',x:360,y:160},
 {id:'beacon',name:'Leuchtturm',x:585,y:165},
 {id:'boat',name:'Fähranleger',x:360,y:344}
];
export const arches=regions.map(({name,id})=>({id:'arch'+id,region:id,name,x:120+240*(id%3),y:id<3?158:348}));
export const yards=[
 {id:'forge',name:'Schmiede',x:120,y:164},
 {id:'cutters',name:'Steinhof',x:360,y:163},
 {id:'mill',name:'Sägewerk',x:590,y:166},
 {id:'mine',name:'Eisenmine',x:360,y:345}
];
export const exterior=[0,1,3,4,6];
export const origin=i=>({x:i===6?1440:i===1||i===4?720:0,y:i===3||i===4?460:0});
export const districtAt=(x,y)=>x>=1440?6:(x>=720?1:0)+(y>=460?3:0);
export const worldPoint=(i,p)=>({...p,x:p.x+origin(i).x,y:p.y+origin(i).y,area:i});
export function road(x,y){
 if(x<40||x>2112||(x>1400&&y>415)||y<110||y>872)return false;
 const a=x%720,b=y%460;
 if(Math.abs(x-1440)<64&&Math.abs(y-246)<24)return true;
 if(Math.abs(x-720)<64&&Math.abs(b-246)<24)return true;
 if(y>=402&&y<=600&&Math.abs(a-240)<25)return true;
 if(x<720&&y>=460&&a>269&&a<670&&b>284&&b<350)return false;
 if(x>=720&&y>=460&&b>284&&Math.abs(a-360)>74)return false;
 return a>=48&&a<=672&&b>=125&&b<=415;
}
export function camera(p,interior,w=720,h=460){
 const axis=(v,size,span)=>span>=size?Math.round((size-span)/2):Math.round(Math.max(0,Math.min(size-span,v-span/2)));
 return {x:axis(p.x,interior?720:2160,w),y:axis(p.y,interior?460:920,h)};
}
// Continue the shoreline beyond the harbour and the masonry around the halls.
export function border(c,view,i,time){
 const b=brush(c),w=c.canvas.width,h=c.canvas.height;
 const inside=i===2||i===5;
 b(0,0,w,h,inside?(i===2?'#36242b':'#16172b'):'#183f52');
 if(inside){
  for(let y=0;y<h;y+=24)for(let x=-(y%48);x<w;x+=48)b(x,y,46,22,i===2?'#503032':'#202641');
  for(const x of [-view.x-12,720-view.x+8])for(let y=0;y<h;y+=16)b(x,y,5,14,'#b5925c');
  for(const y of [-view.y-12,460-view.y+8])for(let x=0;x<w;x+=16)b(x,y,14,5,'#b5925c');
  for(let j=0;j<20;j++)halo(c,j%2?w*.85:w*.15,j*h/20,72,i===2?'#ff8b261c':'#594bea24');
 }else{
  for(let j=0;j<230;j++)b(((j*173+time*11-view.x)%w+w)%w,((j*81-view.y)%h+h)%h,9+j%21,2,j%2?'#2a5666':'#236176');
 }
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
   if(t.atlas.choices[j]!=null){
    const tint=t.atlas.choices[j]?'#f6b24e':'#64c3c4';
    for(const dx of [-69,57]){
     b(x+dx,y-67,12,51,tint);b(x+dx+4,y-61,4,19,'#fff3bb');b(x+dx-2,y-69,16,3,'#e1bb75');
    }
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
 if(i===6){
  for(let y=110;y<390;y+=12)for(const x of [120,360,590]){
   if(x!==360&&y>250)continue;
   for(let j=-2;j<2;j++)b(x+14*j,y,13,11,j%2?'#826451':'#705347');
  }
  for(const [x,k,color] of [[120,'forge','#85423e'],[360,'stone','#75828f'],[590,'wood','#b27742']]){
   if(k==='forge'&&!t.forge){
    for(let j=0;j<4;j++){b(72+j*31,119,6,47,'#ad7f54');b(66,126+j*9,108,5,'#65432e')}
    continue;
   }
   cottage(c,x,164,color,t.levels[k]);
   b(x-54,168,108,5,'#473333');
   for(let j=0;j<t.levels[k];j++)b(x-52+j*18,168,15,4,'#eeb663');
  }
  if(t.forge)for(let j=0;j<20;j++){
   const h=(time*21+j*5)%72;
   b(142+Math.sin(j+h*.06)*9,67-h,11,8,'#ccc0ab48');
   b(113+Math.sin(j+h*.13)*9,150-h*.5,4,7,j%2?'#ffa130':'#ffe77b');
  }
  if(t.forge)halo(c,120,146,69+Math.sin(time*5)*5,'#ff8534bd');
  for(let k=0;k<4;k++)for(let j=0;j<4-k;j++){
   b(407+j*17+k*8,161-k*11,16,10,'#929197');b(407+j*17+k*8,161-k*11,16,2,'#d4c9bd');
   b(556+j*17+k*8,331-k*13,15,12,'#603e30');b(558+j*17+k*8,333-k*13,10,8,'#d39352');
  }
  c.save();c.translate(639,144);c.rotate(time*.7);
  for(let j=0;j<8;j++){c.rotate(Math.PI/4);b(-3,0,6,36,'#593430');b(-14,28,28,6,'#dfa25e')}
  b(-6,-6,12,12,'#e8c690');c.restore();
  for(let j=0;j<7;j++)b(284+j*8,342-j*12,154-j*16,13,j%2?'#505567':'#696574');
  b(327,296,66,50,'#171520');
  for(const x of [321,387]){b(x,291,10,56,'#905436');b(x,308,10,13,'#ffce74');halo(c,x,315,38,'#ff963499')}
  b(314,288,91,9,'#b67e53');
  for(const x of [344,374])b(x,345,4,44,'#a5a6aa');
  for(let j=0;j<5;j++)b(339,347+j*9,44,4,'#865938');
 }else if(port){
  for(let j=0;j<24;j++){
   const x=j*31;const h=(j*19)%52;
   b(x,48-h,33,40+h,'#193741');b(x+8,40-h,6,9+h,'#203c45');
   b(x,66,33,3,'#628b8b');
  }
  for(let j=0;j<39;j++)b(41+j*16,85,15,212,j%2?'#80583f':'#92674a');
  for(let j=0;j<10;j++)b(272+j*18,282,17,134,j%2?'#946845':'#7c5236');
  for(let j=0;j<18;j++){
   const x=48+36*j;if(x>263&&x<460)continue;
   b(x,277,11,26,'#452e2c');b(x,277,11,5,'#be9666');b(x,284,36,3,'#ddbf83');
  }
  for(const x of [58,491]){
   for(let k=0;k<10;k++)b(x+k*4,356+k*3,135-k*8,3,k%2?'#522e2d':'#7e4734');
   b(x+61,274,5,81,'#4e312d');
   for(let k=0;k<25;k++)b(x+68,278+k*3,3+k*2,3,k%5?'#efd599':'#bf6254');
  }
  for(let k=0;k<24;k++)b((k*113+time*17)%720,391+k%7*9,13,2,'#9bdbcf');
  for(let k=0;k<t.levels.market+1;k++){
   const x=54+(k%4)*19,y=184-Math.floor(k/4)*19;
   b(x,y,18,18,'#5a3524');b(x+2,y+2,14,14,'#be8449');
   for(let j=0;j<7;j++)b(x+2*j+1,y+2*j+1,3,3,'#714930');
  }
  cottage(c,130,167,'#3f727c',t.levels.market);
  cottage(c,360,160,'#ae513a',t.stage);
  b(561,60,48,105,'#eee0bd');for(let k=0;k<3;k++)b(561,66+k*36,48,12,'#a94740');
  b(556,45,58,18,'#ffdf75');b(551,38,68,8,'#29273a');
  halo(c,585,53,70+9*Math.sin(time),'#ffd466ac');
 }else{
  for(let x=14;x<720;x+=14)for(let y=107;y<460;y+=9){
   if(Math.min(Math.abs(x-240),Math.abs(y-393)+Math.max(0,x-240),Math.abs(x-581)+Math.max(0,y-240),Math.abs(x-118),Math.abs(x-360)+Math.max(0,y-248))<23){
    b(x,y,13,8,'#685e49');b(x+1,y,11,2,'#8e7c5e');
   }
  }
  for(let j=0;j<65;j++){
   const x=(j*151)%720,y=285+j*23%84;
   if([120,240,580].some(n=>Math.abs(x-n)<58))continue;
   b(x,y,6,8,'#619050');b(x+1,y-2,4,5,j%2?'#e1b354':'#ee937c');
  }
  // Six surveyed plots south of the lane, clear of the bridge and garden.
  cottage(c,124,166,'#954b37',t.levels.homes);
  cottage(c,120,350,'#8e6246',t.stage);
  for(let j=0;j<6;j++){
   const x=302+j*66;
   b(x-31,284,63,72,'#223b33');b(x-29,287,59,65,'#536548');
   b(x-7,266,14,27,'#88765a');
   if(j<t.levels.homes){
    c.save();c.translate(x,291);c.scale(.49,.49);c.translate(0,94);
    cottage(c,0,0,['#97513b','#65769b','#528273'][j%3],0);c.restore();
    b(x-6,336,12,16,'#a3825d');
   }else{
    for(let k=0;k<4;k++)b(x-25+k*15,330,4,14,'#ad8858');
    b(x-25,335,51,3,'#765132');
   }
  }
  b(85,314,68,31,'#4c3030');
  for(let j=0;j<4;j++)b(89,316+7*j,61-j*4,5,'#bd8242');
  for(let k=0;k<6;k++)for(let j=0;j<4;j++){
   b(525+k*23,86+j*20,20,18,'#64452f');b(530+k*23,86+j*20,9,12,'#70a151');b(532+k*23,84+j*20,5,5,(k+j)%2?'#f6b854':'#da86a7');
  }
  for(let j=0;j<4;j++)b(310+j*8,155-11*j,100-j*16,14,j%2?'#909491':'#424b55');
  b(331,116,58,9,'#63d6cf');for(let j=0;j<9;j++)b(336+j*6,103+8*Math.sin(time*3+j),3,18,'#8de6ed');
 }
 if(!port)for(const x of (i===3?[33,695]:[33,450,670]))for(const y of [301,424]){
  for(let j=0;j<4;j++){
   b(x-j*6,y-58+j*12,18+j*12,17,'#193833');b(x-j*6,y-58+j*12,14+j*6,7,'#45744e');
  }
 }
 for(let x=0;x<720;x+=24)for(let y=221;y<269;y+=12)b(x,y,23,11,port?'#aa8055':'#767164');
}
export function links(c){
 const b=brush(c);
 for(const [x0,y] of [[720,246],[720,706],[1440,246]]){
  for(let x=x0-77;x<x0+77;x+=11)b(x,y-26,10,54,'#92613b');
  for(const dy of [-29,27])b(x0-82,y+dy,164,5,'#4e2f26');
 }
 for(const x of [240,960]){
  for(let y=385;y<600;y+=11)b(x-28,y,56,10,'#9c704b');
  for(const dx of [-31,27])b(x+dx,382,5,221,'#54342b');
 }
}
export function weather(c,time,wet,area){
 const b=brush(c);
 if(wet){
  b(0,0,720,460,'#15325436');
  for(let j=0;j<120;j++)b((j*79+720-time*65%720)%720,(j*139+time*312)%460,2,9,'#9fc9df89');
 }else for(let j=0;j<16;j++)b((j*127+time*15)%720,210+Math.sin(time+j)*85,4,2,'#e6b353');
 if(area===4)return;
 for(let i=0;i<(area===0?2:1);i++){
  const x=68+area*79+i*344+49*Math.sin(time*.67+i+area),y=387+Math.sin(time+i)*4;
  b(x,y,17,8,i?'#c88045':'#ded4ba');b(x+13,y-6,8,10,'#e6c591');
  b(x+12,y-9,3,4,'#312631');b(x+19,y-9,3,4,'#312631');b(x+18,y-3,2,2,'#101928');
  b(x-4,y-4+Math.sin(time*5)*3,5,8,'#cbb195');
  for(let j=0;j<2;j++)b(x+3+j*9,y+7,3,4+Math.sin(time*7+j*3)*2,'#332637');
 }
}
