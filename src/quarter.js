import {homes,docks,arches,yards,road,exterior,worldPoint} from './districts.js?v=0.121.0';
import {tables} from './inn.js?v=0.121.0';
import {sites} from './settlement.js?v=0.121.0';
export const guild=[
 {id:'tailor',name:'Heldenatelier',x:126,y:164},
 {id:'builds',name:'Gildenhalle',x:360,y:147},
 {id:'archive',name:'Bestiarium',x:592,y:164},
 {id:'range',name:'Übungsplatz',x:158,y:350},
 {id:'inn',name:'Taverne',x:556,y:350}
];
export const districts=['Marktplatz','Gildenviertel','Goldene Laterne','Wohnviertel','Hafen','Portalhalle','Handwerkerviertel'];
export const places=[sites,guild,tables,homes,docks,arches,yards];
export const gates=[{id:'east',name:'Gildenviertel ›',x:654,y:249},{id:'west',name:'‹ Marktplatz',x:66,y:249},{id:'out',name:'‹ Zum Dorf',x:360,y:394}];
gates.push({x:240,y:160},{x:240,y:160},{id:'out',name:'‹ Zum Markt',x:242,y:402},{x:66,y:246});
export const outside=exterior.flatMap(i=>places[i].map(s=>worldPoint(i,s)));
export function free(x,y,area=0){
 if(area===-1)return road(x,y)&&!outside.some(s=>Math.abs(x-s.x)<(s.id==='fire'?29:54)&&y>s.y-54&&y<s.y+10);
 return x>=48&&y>=125&&x<=672&&y<=415&&!places[area].some(s=>Math.abs(x-s.x)<(s.id==='fire'?29:54)&&y>s.y-54&&y<s.y+10);
}
export function bridge(c,area,near){
 const gate=gates[area];
 c.save();c.translate(gate.x,gate.y);
 if(area===2||area===5){
  c.fillStyle='#201825';c.fillRect(-60,-14,120,28);c.fillStyle='#ffde9e';c.font='bold 14px system-ui';c.textAlign='center';c.fillText(gate.name,0,5);c.restore();return;
 }
 c.fillStyle='#153e53';c.fillRect(-28,-39,56,89);
 for(let i=0;i<11;i++){
  c.fillStyle=i%2?'#845534':'#a97545';c.fillRect(i*9-49,-25,8,56);
 }
 for(const y of [-27,29]){
  c.fillStyle='#432a24';c.fillRect(-53,y,106,5);
  for(const x of [-46,38]){
   c.fillRect(x,y-9,9,16);c.fillStyle='#ffda78';c.fillRect(x+1,y-10,7,5);c.fillStyle='#432a24';
  }
 }
 c.fillStyle='#101b2c';c.fillRect(-63,-62,126,25);c.textAlign='center';c.font='bold 14px system-ui';
 c.fillStyle=near===gate?'#fff':'#ffe19f';c.fillText(gate.name,0,-45);c.restore();
}
export function guildArt({box,oval,hut,lantern}){
 // Raised slate courtyard and a carpet leading to the guild.
 for(let j=0;j<4;j++)box(139+j*3,84-j*4,82-j*6,5,j%2?'#737679':'#555962');
 box(173,72,14,32,'#8e3841');for(const x of [173,186])box(x,72,1,32,'#ffcb71');
 for(const x of [153,207])hut(x,71,false);
 hut(180,74,true);
 for(const x of [146,210]){
  box(x,45,7,22,'#1c5f6e');box(x+2,49,3,7,'#ffd582');lantern(x,85);
 }
 hut(63,82,true);
 for(let j=0;j<7;j++)box(41+j*6,66,6,9+j%2*3,j%2?'#e7c787':'#714472');
 for(let i=0;i<3;i++){box(42+i*7,77,6,7,['#56b2b7','#c395db','#a15751'][i]);box(41+i*7,76,8,1,'#ffdf9a')}
 hut(296,82,false);
 for(const x of [270,307]){
  box(x,62,15,21,'#281e27');
  for(let n=0;n<3;n++)for(let j=0;j<5;j++)box(x+1+j*3,63+n*7,2,5,['#d59462','#8b3740','#498888','#bf9a4c'][(j+n)%4]);
 }
 hut(278,175,true);box(254,152,49,3,'#dfad6c');
 for(const x of [252,300])lantern(x,175);
 for(const x of [58,82,106]){
  box(x-1,151,3,26,'#583623');box(x-7,176,15,3,'#593824');
  for(let j=0;j<4;j++)oval(x,153,10-j*3,10-j*3,j%2?'#af3934':'#f6d698');
 }
 for(const x of [132,226])for(const y of [125,168]){
  oval(x,y,13,6,'#223b36');oval(x,y-4,10,7,'#467a54');
  for(let j=0;j<6;j++)box(x-8+j*3,y-9+j%3*3,2,2,j%2?'#ffc989':'#da8185');
 }
}
export function guildLife(time,{box,oval}){
 for(let i=0;i<10;i++){
  const a=time*.8+i*2.4;
  box(180+Math.sin(a)*23,60+Math.cos(a)*11,2,2,'#ffdc87');
 }
}
