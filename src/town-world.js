import {regions} from './campaign.js?v=0.124.0';
import {sites} from './settlement.js?v=0.122.0';
import {names,plans} from './economy.js?v=0.122.0';
import {advanceLocomotion} from './stride-clock.js?v=0.128.0';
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
export const tables=[
 {id:'hearth',name:'Kamin',x:120,y:152},
 {id:'bar',name:'Rikas Tresen',x:360,y:163},
 {id:'notice',name:'Reisechronik',x:598,y:152},
 {id:'company',name:'Stammtisch',x:155,y:334},
 {id:'tales',name:'Geschichten',x:565,y:334}
];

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
 {id:'mine',name:'Eisenmine',x:360,y:345},
 {id:'woodgate',name:'Waldtor',x:594,y:344}
];
export const exterior=[0,1,3,4,6];
export const origin=i=>({x:i===6?1440:i===1||i===4?720:0,y:i===6?157:i===1?54:i===3||i===4?460:0});
export function districtAt(x,y){
 if(x>1430+28*Math.sin(y/75))return 6;
 const east=x>722+32*Math.sin(y/68);
 return y>(east?500:456)+26*Math.cos(x/93)?(east?4:3):(east?1:0);
}
export const worldPoint=(i,p)=>({...p,x:p.x+origin(i).x,y:p.y+origin(i).y,area:i});
export const road=land;
export const guild=[
 {id:'tailor',name:'Heldenatelier',x:126,y:164},
 {id:'builds',name:'Gildenhalle',x:360,y:147},
 {id:'archive',name:'Bestiarium',x:592,y:164},
 {id:'range',name:'Übungsplatz',x:158,y:350},
 {id:'inn',name:'Taverne',x:556,y:350}
];
export const districts=['Marktplatz','Gildenviertel','Goldene Laterne','Wohnviertel','Hafen','Portalhalle','Handwerkerviertel'];
export const places=[sites,guild,tables,homes,docks,arches,yards];
export const gates={
 2:{id:'out',name:'‹ Zum Dorf',x:360,y:394},
 5:{id:'out',name:'‹ Zum Markt',x:242,y:402}
};
export const tradeKey={mill:'wood',cutters:'stone',mine:'iron'};
export function siteTitle(t,s){
 if(s.id==='forge'&&!t.forge)return 'Schmiede bauen';
 const k=tradeKey[s.id];
 if(k)return s.name+(t.levels[k]?' · St. '+t.levels[k]:' · Bauplatz');
 return s.name;
}
export const outside=exterior.flatMap(i=>places[i].map(s=>worldPoint(i,s)));
export function free(x,y,area=0){
 if(area===-1)return road(x,y)&&!outside.some(s=>Math.abs(x-s.x)<(s.id==='fire'?29:54)&&y>s.y-54&&y<s.y+10);
 return x>=48&&y>=125&&x<=672&&y<=415&&!places[area].some(s=>Math.abs(x-s.x)<(s.id==='fire'?29:54)&&y>s.y-54&&y<s.y+10);
}
const people=[
 ['Fenja','Läuferin','Ich bin den Pfad dreimal gelaufen. Die Abdrücke gehen in den Wald, aber keine kommen zurück.','Was hast du gesehen?','Blaue Funken auf den Steinen. Sobald alle Ziele erfüllt sind, taucht dort dein Rückweg auf.'],
 ['Kelm','Krämer','Ich wiege mein Eisen selbst. Seit gestern zieht die Waage nach Norden.','Was lohnt sich?','Im Rathaus vergrößerst du den Markt. Dann bekommst du für dieselben zehn Gold mehr Ware.'],
 ['Borin','Schmied','Ich schulde dir einen Hammer. Meinen eigenen gebe ich allerdings nicht her.','Wie wird meine Klinge stärker?','Drei Eisen und fünfzehn Gold fürs Schärfen. Bau meine Werkstatt aus, dann geht noch mehr.'],
 ['Nela','Archivarin','Ein leeres Buch für jedes Monster. Du glaubst gar nicht, wie schnell die Regale voll sind.','Was trägst du ein?','Jede Begegnung. Im Bestiarium findest du die Spuren deiner Gegner.'],
 ['Jaro','Ausbilder','Die Puppe stand heute früh auf der anderen Seite des Hofes. Niemand will es gewesen sein.','Kann ich trainieren?','Am Übungsplatz misst du den Schaden deines Builds. Probier danach eine andere Rune.'],
 ['Liora','Schneiderin','Ich habe Sternenstaub aus einem Umhang gebürstet. Jetzt funkelt die ganze Werkstatt.','Auch ein Wappen für mich?','Komm ins Atelier. Ich zeige dir Stoffe, Wappen und deine Talente.']
];
export function daylight(ms){
 const hour=(ms/30000+8)%24;
 return {hour:Math.floor(hour),dark:Math.min(1,Math.max(0,(Math.abs(hour-12)-4)/3))};
}
const memories=[
 'Ich habe das erste Dach hier gedeckt. Im Gebälk steckt noch mein Glückspfennig.',
 'Früher bin ich mit der Fähre gefahren. Seit der Flut lerne ich schwimmen.',
 'Heute waren wieder Pfotenabdrücke am Brunnen. Ich stelle Milch raus.',
 'Mein Vater bewachte den Pass. Seine Karte endet ausgerechnet im Eis.',
 'Ich färbe Wolle mit den Beeren am Kai. Die blauen wachsen nur bei Regen.',
 'Borin hat mir die Narbe am Daumen eingebracht. Er sagt, jetzt sei ich Lehrling.',
 'Als die Glocken verstummten, habe ich ihre Melodie aufgeschrieben.',
 'Ich bringe Rika jeden Morgen ihre Pilze. Die mit den Punkten lasse ich stehen.',
 'Die Minenlampen waren mein Entwurf. Eine brennt noch unten am Schacht.',
 'Im alten Turm habe ich eine Flaschenpost gefunden. Sie war an mich adressiert.',
 'Meine Schwester schickt Briefe aus dem Sumpf. Auf einmal duften sie nach Schnee.',
 'Ich schnitze kleine Schiffe für die Kinder. Eines ist gestern zurückgesegelt.'
];
export function residents(t,area,time,hour=daylight(Date.now()).hour){
 const list=[];
 function walk(index,person,lane,offset,base=82,width=552){
  const cycle=(time*(20+index%4*3)+offset)%(2*width);
  const x=base+Math.min(cycle,2*width-cycle);
  const y=lane+Math.sin((x-base)/width*Math.PI)*9;
  const [name,role,say,ask,answer]=person;
  list.push({id:'person',name,role,say,ask,answer,x,y,index,flip:cycle>width});
 }
 if(area===0){
  walk(0,people[0],219,80);
  if(hour>=6&&hour<19)walk(1,people[1],193,45,473,150);
 }else if(area===6){
  if(t.smith)walk(2,people[2],200,20,66,119);
 }else if(area===1){
  if(hour>=6&&hour<19)walk(3,people[3],199,50,428,206);
  walk(4,people[4],387,44,90,201);walk(5,people[5],201,150,79,240);
 }else if(area===2&&(hour>=19||hour<6)){
  walk(3,people[3],221,70);walk(1,people[1],240,315);
 }else if(area===4){
  walk(19,['Siv','Kapitänin','Die Laterne zeigt nach Osten. Das Meer liegt im Süden.','Was ist dort?','Ein zweiter Himmel unter dem Wasser. Frag am Leuchtturm nach den Bauplänen.'],212,300);
 }
 t.jobs.forEach((job,i)=>{
  const working=hour>=7&&hour<18;
  const location=hour>=18&&hour<22?2:working&&job?6:3;
  if(area!==location)return;
  const duty=working&&job?'Schicht · '+plans[job][0]:area===2?'Feierabend bei Rika':hour<7||hour>=22?'Heimweg':'Im Wohnhof';
  const base=area===2?93:working&&job?({wood:502,stone:278,iron:65})[job]:72+i%3*181;
  walk(i+6,[names[i],duty,memories[i],'Was steht morgen an?',job?'Um sieben beginnt meine Schicht. Wir liefern '+plans[job][2]+'. Abends triffst du mich am Tresen.':'Ich suche noch Arbeit. Im Rathaus kannst du mir einen Platz zuweisen.'],i%2?231:196,i*71,base,area===2?517:155);
 });
 return list;
}
export const cityScale=1.5;
export function route(p,x,y,area=0){
 const start={x:Math.round(p.x/8)*8,y:Math.round(p.y/8)*8};
 const queue=[start],seen=new Set();let best=start,d=Infinity;
 for(let i=0;i<queue.length;i++){
  const n=queue[i],dist=Math.hypot(n.x-x,n.y-y);
  if(dist<d){best=n;d=dist}
  if(d<6)break;
  for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]){
   const a=n.x+dx,b=n.y+dy,k=a+3000*b;
   if(!seen.has(k)&&free(a,b,area)){seen.add(k);queue.push({x:a,y:b,parent:n})}
  }
 }
 const path=[];for(let n=best;n.parent;n=n.parent)path.unshift(n);
 return path;
}
// Follow each bend before consuming the remaining distance in this frame.
export function followRoute(p,path,budget){
 while(path.length&&budget>0){
  const n=path[0],x=n.x-p.x,y=n.y-p.y,d=Math.hypot(x,y);
  if(d)p.direction={x:x/d,y:y/d};
  if(d>budget){p.x+=x*budget/d;p.y+=y*budget/d;break}
  p.x=n.x;p.y=n.y;budget-=d;path.shift();
 }
}
export function moveTown(p,path,area,dx,dy,dt){
 const fromX=p.x,fromY=p.y,scale=area===-1?cityScale:1;
 const length=Math.hypot(dx,dy),step=208*dt/scale;
 if(path.length)followRoute(p,path,step);
 else if(length){
  p.direction={x:dx/length,y:dy/length};
  const x=p.x+p.direction.x*step,y=p.y+p.direction.y*step;
  if(free(x,p.y,area))p.x=x;
  if(free(p.x,y,area))p.y=y;
 }
 advanceLocomotion(p,p.x-(p.x-fromX)*scale,p.y-(p.y-fromY)*scale,false,dt);
}
export function nearbySite(p,area){
 const inside=area===2||area===5,gate=inside?gates[area]:null;
 if(gate&&Math.hypot(p.x-gate.x,p.y-gate.y)<42)return gate;
 return (inside?places[area]:outside).find(s=>Math.hypot(s.x-p.x,s.y-p.y)<76);
}
export function localTown(t,p,area,time,sun,view,viewport,near,destination,wet){
 const inside=area===2||area===5;
 const {w,h}=viewport;
 const visible=(inside?[area]:exterior).filter(i=>{
  const o=origin(i);return o.x<view.x+w&&o.x+720>view.x&&o.y<view.y+h&&o.y+460>view.y;
 });
 const folk=[],groups=[];
 for(const i of visible){
  const {x,y}=origin(i),group=residents(t,i,time,sun.hour);
  for(const v of group)folk.push(Object.assign(v,{wx:v.x+x,wy:v.y+y}));
  const npc=group.find(v=>Math.hypot(v.wx-p.x,v.wy-p.y)<35);
  if(!near&&!destination&&npc)near=npc;
  groups.push({i,x,y,group,npc,site:places[i].find(v=>v.id===near?.id)});
 }
 return {area,inside,t,p,view,viewport,time,sun,wet,groups,folk,near,sites:inside?places[area]:outside,exit:gates[area]};
}
