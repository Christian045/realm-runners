import {names,plans} from './economy.js';
import {regions} from './campaign.js';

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
export function residents(t,area,time){
 const list=[];
 function walk(index,person,lane,offset){
  const cycle=(time*(20+index%4*3)+offset)%1120;
  const x=88+Math.min(544,cycle,1120-cycle),y=lane;
  const [name,role,say,ask,answer]=person;
  list.push({id:'person',name,role,say,ask,answer,x,y,index,flip:cycle>560});
 }
 if(area===2){walk(3,people[3],221,70);walk(1,people[1],240,315);return list}
 if(area){
  for(let i=3;i<6;i++)walk(i,people[i],i===4?401:215,(i-3)*232);
 }else{
  walk(0,people[0],219,80);walk(1,people[1],400,410);
  if(t.smith)walk(2,people[2],200,350);
 }
 t.jobs.forEach((job,i)=>{
  if(i%2!==area)return;
  const role=job?plans[job][0]:'Bewohner';
  walk(i+6,[names[i],role,['Das erste Dach hier habe ich mit eigenen Händen gedeckt.','Ich sammle die Funken am Feuer. Sie bleiben in der Flasche bis zum Morgen.','Heute früh war die Brücke voller kleiner Pfotenabdrücke.'][i%3],
   'Wie läuft es, '+names[i]+'?',job?'Ich arbeite hier im Betrieb für '+plans[job][2]+'. Sieh im Rathaus nach unserem Ertrag.':'Ich suche noch Arbeit. Im Rathaus kannst du mir einen Platz zuweisen.'],i%4<2?232:385,136+i*79);
 });
 return list;
}
export function sprite(c,p,time){
 const x=Math.round(p.x),y=Math.round(p.y);
 c.save();c.translate(x,y);c.scale(p.flip?-2:2,2);
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const coat=['#37999b','#c37c39','#af4434','#875aa0','#5078a9','#c45781'][p.index%6];
 const hair=['#713826','#462534','#a35c34','#544163','#583429','#c68e4a'][p.index%6];
 const step=Math.round(Math.sin(time*8+p.index)*1.25);
 box(-7,-2,14,3,'#10192380');
 for(const s of [-1,1])box(s*2-1,-5,3,5+step*s,'#281e27');
 box(-5,-13,10,10,'#241f30');box(-4,-13,8,9,coat);
 box(-4,-7,8,2,'#57332b');box(0,-7,2,2,'#ffe394');
 box(-5,-11,2,6-step,'#f3bb84');box(4,-11,2,6+step,'#df9f70');
 box(-5,-20,10,8,hair);box(-3,-18,8,6,'#edb681');box(2,-16,1,2,'#241721');
 box(-4,-21,8,2,hair);box(-5,-19,4,5,hair);box(-3,-21,5,1,'#ffdea477');
 box(-4,-12,9,2,'#ffd77c');
 if(p.index%3===1){box(-6,-19,13,2,coat);box(-4,-23,8,5,coat);box(-4,-20,8,1,'#ffde82')}
 if(p.index%3===2)box(-3,-14,8,4,hair);
 c.restore();
}
export function life(c,folk,night,time,near){
 c.save();
 for(const p of folk)sprite(c,p,time);
 c.fillStyle='rgba(9,16,63,'+night*.53+')';c.fillRect(0,0,720,460);
 c.fillStyle='rgba(255,131,46,'+(.12*Math.sin(night*Math.PI))+')';c.fillRect(0,0,720,460);
 c.globalCompositeOperation='lighter';
 for(const x of [60,180,540,660])for(const y of [138,324]){
  const light=c.createRadialGradient(x,y,1,x,y,66+3*Math.sin(time*4+x));
  light.addColorStop(0,'rgba(255,164,45,'+(.22+.53*night)+')');light.addColorStop(1,'#ff9e3300');
  c.fillStyle=light;c.fillRect(x-70,y-70,140,140);
 }
 for(let i=0;i<32;i++){
  c.fillStyle='rgba(255,232,125,'+(.15+night*.65)*(.5+.5*Math.sin(i+time*2))+')';
  c.fillRect((i*129+time*9)%720,90+(i*79)%320+Math.sin(time+i)*13,3,3);
 }
 c.globalCompositeOperation='source-over';c.textAlign='center';c.font='bold 13px system-ui';
 for(const p of folk){
  const active=near===p,w=active?76:16;
  c.fillStyle='#132230e8';c.fillRect(p.x-w/2,p.y-64,w,17);
  c.fillStyle='#ffdc8c';c.fillText(active?p.name:'…',p.x,p.y-51);
 }
 c.restore();
}
export function tavern(line,button,t,meal,switchHero){
 const scene=line('','canvas');scene.width=320;scene.height=110;scene.className='taproom';
 const c=scene.getContext('2d');
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 rect(0,0,320,110,'#281924');
 for(let i=0;i<14;i++)rect(0,i*8,320,7,i<7?'#533030':i%2?'#76472f':'#69402f');
 for(const x of [4,101,210,305])rect(x,0,9,110,'#331f25');
 for(let y of [21,40]){
  rect(118,y,82,4,'#291923');
  for(let i=0;i<10;i++){const x=120+8*i;rect(x,y-9,5,9,['#5c9383','#9e4452','#d3994c'][i%3]);rect(x+1,y-12,3,4,'#e4b979')}
 }
 rect(22,9,62,55,'#423542');rect(29,25,48,39,'#231721');
 for(let i=0;i<14;i++){const h=8+Math.round(18*Math.abs(Math.sin(i*13)));rect(32+3*i,61-h,3,h,'#fa742c');rect(32+3*i,62-h/2,3,h/2,'#ffea78')}
 sprite(c,{x:160,y:71,index:1},0);
 rect(91,53,137,23,'#392328');rect(91,52,137,5,'#bc7a46');
 for(let i=0;i<11;i++)rect(95+i*12,58,9,16,'#75412b');
 for(const x of [54,264]){
  sprite(c,{x,y:91,index:x===54?0:3,flip:x>100},0);
  rect(x-33,80,66,8,'#ce8347');rect(x-29,88,58,19,'#43242a');rect(x+12,71,7,9,'#ffc156');rect(x+12,70,7,3,'#fff0c1');
 }
 line('Zur goldenen Laterne · Wirtin Rika','h3');
 line(t.meal?'„Dein Topf steht bereit. Halt ihn gerade!“':'„Erst etwas Warmes. Vom Heldentum allein ist noch keiner satt geworden.“');
 button('Eintopf · 8 Gold · +15 LP für ein Kapitel',meal).disabled=t.meal||t.gold<8;
 button('Gerüchte am Tresen',()=>{note.textContent=t.atlas.progress?regions[t.atlas.progress-1].story:'Borin fehlt seit drei Nächten. Fenja hat seinen Hammer im Wald gehört.'});
 button('Charakterauswahl',switchHero);
 const note=line('','p');
}
