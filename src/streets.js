// Coordinates are shared by the shore, the walkable area and the overview.
export const plots=[302,368,434,500,566,632].map((x,i)=>({x,y:[788,778,766,769,779,791][i]}));
export function shore(x){
 if(x<720)return 901-20*Math.sin(x/86)-.00034*Math.max(0,x-500)**2;
 if(x<788)return 863-(x-720)*1.8;
 if(x<1384)return 741+5*Math.sin(x/50);
 if(x<1500)return 742-(x-1384)*1.2;
 return 604+29*Math.sin((x-1500)/120)+11*Math.sin(x/52);
}
export const ridge=x=>82+Math.max(0,x-440)*.092+18*Math.sin(x/105);
export function land(x,y){
 if(x<34+12*Math.sin(y/70)||x>2120+17*Math.sin(y/57)||y<ridge(x))return false;
 if(y>shore(x)-10&&!(Math.abs(x-1080)<74&&y<868))return false;
 if(y>715&&y<814&&plots.some(p=>Math.abs(p.x-x)<31&&y>p.y-36&&y<p.y+33))return false;
 return true;
}
const streets=[
 [52,[[96,202],[209,248],[332,235],[475,219],[587,234],[700,286],[845,268],[995,295],[1085,280],[1239,254],[1390,302],[1515,380],[1662,396],[1824,387],[2023,409],[2096,384]]],
 [35,[[118,169],[120,216],[167,289],[190,346],[135,392],[207,424],[253,499],[217,600],[135,675],[97,733],[117,847]]],
 [35,[[353,146],[360,203],[315,283],[303,340],[356,379],[451,363],[499,303],[465,219]]],
 [32,[[598,162],[590,228],[521,296],[540,370],[603,401],[680,445],[732,530],[791,630],[854,683]]],
 [39,[[245,497],[367,458],[490,467],[679,445],[798,480],[912,455],[976,393],[975,314],[945,284]]],
 [38,[[109,667],[253,705],[375,683],[533,699],[723,688],[867,671],[1001,687],[1080,655],[1187,661],[1332,694],[1457,594],[1514,496],[1515,380]]],
 [23,[[161,696],[228,735],[251,808],[328,849],[459,821],[622,842],[702,807],[719,687]]],
 [30,[[912,455],[969,540],[963,623],[1001,687]]],
 [30,[[1097,281],[1159,363],[1239,449],[1345,475],[1514,496],[1682,529],[1800,544]]],
 [26,[[126,623],[122,672]]],
 [26,[[357,622],[373,687]]],
 [26,[[592,617],[583,699]]],
 [28,[[838,212],[846,273]]],
 [28,[[1080,197],[1086,284]]],
 [28,[[1311,213],[1299,277]]],
 [28,[[875,406],[910,456]]],
 [28,[[1277,404],[1243,448]]],
 [26,[[850,625],[863,670]]],
 [30,[[1080,612],[1080,701]]],
 [27,[[1305,622],[1295,685]]],
 [34,[[1560,318],[1559,389]]],
 [34,[[1800,321],[1816,392]]],
 [30,[[2031,324],[2016,407]]],
 [30,[[1800,544],[1930,563],[2028,548],[2034,492]]],
 [30,[[1800,502],[1800,544]]]
];
function lane(c,points,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
 for(let j=1;j<points.length-1;j++){
  const [x,y]=points[j],[a,b]=points[j+1];
  c.quadraticCurveTo(x,y,(a+x)/2,(b+y)/2);
 }
 c.lineTo(...points.at(-1));c.stroke();
}
export function terrain(){
 const layer=document.createElement('canvas');layer.width=1080;layer.height=460;
 const c=layer.getContext('2d');c.scale(.5,.5);c.lineCap='round';c.lineJoin='round';
 let seed=910;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.floor(x/2)*2,Math.floor(y/2)*2,w,h)}
 for(let x=0;x<2160;x+=4){
  const y=shore(x);
  box(x,0,4,y+24,'#1f5561');box(x,0,4,y+12,'#398083');box(x,0,4,y+6,'#91ba9f');
  box(x,0,4,y,'#8e7750');box(x,0,4,y-8,'#2b4939');
 }
 for(let j=0;j<17500;j++){
  const x=rand()*2160,y=rand()*920;
  if(y<shore(x)-13)box(x,y,4+2*(j%6),2+j%3*2,['#36543f','#213d36','#39563e','#476143'][j%4]);
 }
 for(const [x,y,rx,ry] of [[360,256,166,96],[1082,287,100,59],[361,654,78,62],[1582,364,79,56]]){
  for(let k=0;k<3;k++){
   c.beginPath();c.ellipse(x,y,rx-k*8,ry-k*8,0,0,Math.PI*2);c.fillStyle=['#4a4b38','#968461','#776f56'][k];c.fill();
  }
 }
 for(const [extra,color] of [[14,'#3f4934'],[8,'#9b875f'],[0,'#716953']])
  for(const [width,points] of streets)lane(c,points,width+extra,color);
 const mask=c.getImageData(0,0,1080,460).data;
 for(let y=0;y<920;y+=10)for(let x=y%20?0:8;x<2160;x+=16){
  const p=(y/2*1080+x/2)*4;
  if(mask[p]!==113&&mask[p]!==119)continue;
  box(x-6,y-4,14,8,['#655f51','#897b61','#796e58','#80765e'][Math.floor(rand()*4)]);
  box(x-6,y-4,12,2,'#9a896d');
 }
 function pine(x,y){
  box(x-4,y-26,8,26,'#34272a');
  for(let j=0;j<4;j++)for(let k=0;k<6;k++){
   const w=5+3*k-j;
   box(x-w,y-33-j*13+k*4,2*w,6,'#132f2e');box(x-w,y-35-j*13+k*4,w+4,4,j%2?'#285444':'#31604b');
  }
 }
 for(let row=0;row<8;row++)for(let x=0;x<2160;x+=21+rand()*12){
  const y=ridge(x)-row*25-rand()*12;if(y>0)pine(x,y);
 }
 for(let y=70;y<872;y+=24)pine(8+rand()*15,y);
 for(let y=190;y<565;y+=24)pine(2132+rand()*19,y);
 for(const [x,y] of [[46,498],[377,530],[504,542],[709,132],[762,356],[1110,505],[1421,215],[1625,197],[1948,536],[2013,551]]){
  for(let k=0;k<21;k++){
   const a=k*2.39,r=34*rand();
   box(x+r*Math.cos(a),y+r*Math.sin(a),12,8,'#507542');
   box(x+r*Math.cos(a)+2,y+r*Math.sin(a)-2,4,4,k%2?'#ffe9aa':'#df9170');
  }
 }
 return layer;
}
