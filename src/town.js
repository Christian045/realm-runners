import {innArt} from './inn.js';
import {regions} from './campaign.js';
import {places,gates,free,districts,bridge} from './quarter.js?v=0.110.0';
import {atelier} from './atelier.js';
import {riftMenu} from './rift-menu.js';
import {daylight,residents,life,tavern} from './living.js';
import {portal} from './portal.js';
import {armory} from './armory.js?v=0.110.0';
import {council} from './council.js?v=0.110.0';
import {stages} from './economy.js?v=0.110.0';

import {advanceLocomotion} from './locomotion.js';
import {townArt,labels} from './town-art.js?v=0.110.0';

export function route(p,x,y,area=0){
 const start={x:Math.round(p.x/8)*8,y:Math.round(p.y/8)*8};
 const queue=[start],seen=new Set();let best=start,d=Infinity;
 for(let i=0;i<queue.length;i++){
  const n=queue[i],dist=Math.hypot(n.x-x,n.y-y);
  if(dist<d){best=n;d=dist}
  if(d<6)break;
  for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]){
   const a=n.x+dx,b=n.y+dy,k=a+720*b;
   if(!seen.has(k)&&free(a,b,area)){seen.add(k);queue.push({x:a,y:b,parent:n})}
  }
 }
 const path=[];for(let n=best;n.parent;n=n.parent)path.unshift(n);
 return path;
}
export function settlement(heroes,game,renderer,input){
 const {book,hero,progress}=heroes;
 const ui=document.createElement('dialog');ui.id='town';ui.setAttribute('aria-label','Aschenwacht');
 ui.innerHTML='<header><strong>Aschenwacht</strong><time></time><span id="stock"></span><button>Hauptmenü</button></header><p></p><canvas width="720" height="460"></canvas><footer><button></button> <button id="travel">Schnellreise</button><button id="crossing"></button></footer><section hidden></section>';
 document.body.append(ui);
 const canvas=ui.querySelector('canvas'),ctx=canvas.getContext('2d'),card=ui.querySelector('section'),act=ui.querySelector('footer button');
 const painter=Object.create(renderer);painter.ctx=ctx;
 const maps=[];let area=0,services;
 let folk=[],t,player,near,path=[],destination,keys=new Set();
 const update=()=>{
  t=book.state.town;progress.gold=t.gold;
  ui.querySelector('strong').textContent='Aschenwacht · '+districts[area]+' · '+stages[t.stage];
  ui.querySelector('#crossing').textContent=area===2?'‹ Zur Gilde':area?'‹ Marktplatz':'Gildenviertel ›';
  ui.querySelector('#stock').replaceChildren(...['Holz','Stein','Eisen','Gold'].map((name,i)=>{
   const el=document.createElement('span');el.textContent=name+' ';
   const val=document.createElement('b');val.textContent=t[['wood','stone','iron','gold'][i]].toLocaleString('de-DE');el.append(val);return el;
  }));
  ui.querySelector('p').textContent=area===2?'Zur goldenen Laterne · Hol dir Proviant am Tresen oder triff deine Helden am Stammtisch.':area?'Taverne im Südosten · Sprich mit den Leuten über die Sprechblasen.':
   !t.smith?'Reise durch die Portalhalle und finde Borin. Tippe auf Bewohner, um mit ihnen zu sprechen.':
   !t.forge?'Borin ist zurück. Baue seine Schmiede im Südosten.':t.atlas.progress===6?'Portalhalle · Alle Regionen und Rangaufträge offen.':'Portalhalle · Kapitel '+(1+t.atlas.progress*3+t.atlas.step)+'/18 · Im Rathaus baust du die Stadt aus.';
 };
 function command(action,id){
  book.town(action,id);update();
 }
 function sync(){
  const h=book.active;
  renderer.heroStyle=player.build=h.build;player.inventory=h.bag;
  player.equipment.weapon=h.bag.find(i=>i.id===h.equipped.weapon);
  update();
 }
 function moveTo(i,x,y){
  area=i;path=[];keys.clear();destination=near=null;card.hidden=true;
  Object.assign(player,{x,y,moving:false,walkCycle:0,walkDistance:0});
  update();
 }
 function cross(){if(area===2)return moveTo(1,556,384);moveTo(1-area,area?570:150,243)}
 ui.querySelector('#crossing').onclick=cross;
 ui.querySelector('#travel').onclick=()=>show({id:'travel',name:'Schnellreise'});
 function leave(){ui.close();input.resetTransient()}
 ui.querySelector('header button').onclick=leave;
 ui.onclose=()=>{keys.clear();input.resetTransient();game.notify()};
 ui.oncancel=e=>{if(!card.hidden){e.preventDefault();card.hidden=true}};
 function show(s,tab='Ausbau'){
  if(s?.id==='hall')command('tick');
  if(!s)return;
  keys.clear();path=[];destination=null;card.hidden=false;card.replaceChildren();card.className='';
  const h=book.active;
  const line=(str,tag='p')=>{const el=document.createElement(tag);el.textContent=str;card.append(el);return el};
  const button=(str,fn)=>{const b=line(str,'button');b.onclick=()=>{
   try{fn()}catch(e){card.querySelector('output').textContent=e.message}
  };return b};
  line(s.name,'h2');
  button('Zurück',()=>card.hidden=true).className='backTown';
  const buy=(text,action,id)=>button(text,()=>{command(action,id);show(s);card.querySelector('output').textContent='Gespeichert.'});
  if(s===gates[area]){cross();return}
  if(s.id==='person'){
   line(s.role+' · '+(daylight(Date.now()).dark>.6?'Nachtwache':'Auf dem Weg durchs Dorf'),'h3');
   line('„'+s.say+'“');
   const reply=line('');
   button(s.ask,()=>reply.textContent='„'+s.answer+'“');
   button('Zur Taverne',()=>{moveTo(1,556,384);show(places[1].find(v=>v.id==='inn'))});
  }else if(s.id==='travel'){
   button('Mit Bewohnern sprechen',()=>show({id:'people',name:'Begegnungen'}));

   for(const [i,group] of places.entries()){
    line(districts[i],'h3');
    const links=line('','div');links.className='waypoints';
    for(const v of group){
     const b=button(v.name,()=>{moveTo(i,v.x,v.y+34);show(v)});
     b.dataset.site=v.id;links.append(b);
    }
   }
  }else if(s.id==='people'){
   for(const v of residents(t,area,0))button(v.name+' · '+v.role,()=>show(v));
  }else if(s.id==='tailor'){
   line('Liora · Wähle Farben und Wappen oder verteile deine Talentpunkte und Runen.');
   button('Held anpassen',()=>atelier(renderer,h,b=>{
    book.customize(b);sync();document.getElementById('atelier').close();show(s);
   })).id='editBuild';
  }else if(s.id==='builds'){
   line('Gildenmeister Oren · Speichere bis zu drei Kombinationen aus Ausrüstung, Talenten und Runen.');
   button('Builds verwalten',()=>services('Builds',sync));
  }else if(s.id==='archive'){
   line('Archivarin Nela · Suche nach Gegnern und sieh dir deine bisherigen Begegnungen an.');
   button('Bestiarium öffnen',()=>services('Bestiarium'));
  }else if(s.id==='range'){
   line('Ausbilder Jaro · Teste deinen aktuellen Build an der Trainingspuppe.');
   button('Training starten',()=>services('Training'));
  }else if(s.id==='inn'){
   moveTo(2,360,310);return;
  }else if(s.id==='company'){
   for(const v of book.state.heroes)line(v.name+' · Stufe '+(Math.min(100,1+Math.floor(v.xp/100)))+' · '+v.progress.bossKills+' Bosse');
   button('Charakterauswahl',()=>{leave();heroes.open(hero.kind)});
  }else if(s.id==='hearth'){
   line('Am Feuer trocknen die Mäntel der Reisenden. Wer sitzt heute hier?');
   for(const v of residents(t,2,0))button(v.name+' · '+v.role,()=>show(v));
  }else if(s.id==='notice'||s.id==='tales'){
   line('Die Chronik des Bruchs · '+t.atlas.progress+' von sechs Regionen befreit');
   for(const r of regions.slice(0,t.atlas.progress))line(r.name+' · „'+r.story+'“');
   if(t.atlas.progress===0)line('Ein Hammer hallt aus dem Wald. Borin hat die Schmiede seit Tagen nicht mehr betreten.');
   button('Zur Portalhalle',()=>{moveTo(0,360,182);show(places[0].find(v=>v.id==='portal'))});
  }else if(s.id==='bar'){
   tavern(line,button,t,()=>{command('meal');show(s)},()=>{leave();heroes.open(hero.kind)});
  }else if(s.id==='portal'&&t.atlas.progress===6&&tab==='Rang'){
   button('Zur Kampagne',()=>show(s));
   riftMenu({t,h,line,button,construct:i=>{command('monument',i);show(s,'Rang')},start:q=>{
    command('rift',q);leave();game.tower=false;game.endless=false;game.runMode='normal';
    game.start(hero.kind,Date.now()>>>0,t.expedition,q.region,t.atlas.built,{...q,works:t.rifts.works});
   }});
  }else if(s.id==='hall'){
   council(card,t,command,next=>show(s,next),tab);
  }else if(s.id==='portal'){
   portal({card,t,h,line,button,tab,select:v=>show(s,v),rank:()=>show(s,'Rang'),
    replay:()=>{command('replay');show(s)},
    build:i=>{command('plan',i);show(s,{region:i})},start:(region,step)=>{
     const meal=t.meal,stock=[t.wood,t.stone,t.iron,t.atlas.stock[region]];
     command('depart',{region,step});leave();game.tower=false;game.endless=false;game.runMode='normal';
     game.start(hero.kind,Date.now()>>>0,t.expedition,region,t.atlas.built,null,{step,meal,stock});
    }});
  }else if(s.id==='market'){
   line('Baustoffe · je 10 Gold');
   buy((5+t.levels.market)+' Holz','wood');buy((5+t.levels.market)+' Stein','stone');buy((2+t.levels.market)+' Eisen','iron');
  }else if(s.id==='chest'){
   line('Gemeinsames Lager · '+book.state.stash.length+'/60');
   for(const [items,take] of [[h.bag,false],[book.state.stash,true]])for(const item of items){
    if(!take&&Object.values(h.equipped).includes(item.id))continue;
    button((take?'Entnehmen · ':'Einlagern · ')+item.name,()=>{book.transfer(item.id,take);show(s)});
   }
   line('Angelegte Gegenstände bleiben beim Helden.');
  }else if(s.id==='fire'){
   line(hero.name+' · Die Gruppe ruht hier in Sicherheit. Jeder neue Ausflug beginnt mit voller Gesundheit.');
   line('Waffe · '+(h.bag.find(i=>i.id===h.equipped.weapon)?.name||'Keine'));
   button('Helden verwalten',()=>{leave();heroes.open(hero.kind)});
  }else if(!t.forge){
   line(t.smith?'„Mit einer Esse kann ich deine Waffen verstärken.“':'Der Schmied wird im Wald gefangen gehalten.');
   line('Schmiede · Holz '+t.wood+'/20 · Stein '+t.stone+'/12 · Eisen '+t.iron+'/4');
   if(t.smith)buy('Schmiede errichten','build').disabled=t.wood<20||t.stone<12||t.iron<4;

  }else{
   line('Schärfen · +2 Schaden für 3 Eisen und 15 Gold. Maximal '+(3+t.levels.forge)+' Mal pro Waffe.');
   const weapons=h.bag.filter(i=>i.slot==='weapon');
   if(!weapons.length)line('Lege eine Waffe vom Lager in deinen Rucksack.');
   for(const w of weapons){
    const equipped=w.id===h.equipped.weapon;
    line(w.name+' · '+w.stats.damage+' Schaden · Qualität '+(w.quality||0)+'/'+(3+t.levels.forge)+(equipped?' · angelegt':''));
    if(!equipped)buy('Anlegen','equip',w.id);
    if(!w.locked&&(w.quality||0)<3+t.levels.forge)buy('Schärfen · '+w.stats.damage+' → '+(w.stats.damage+2)+' Schaden','sharpen',w.id).disabled=t.gold<15||t.iron<3;
   }
  }
  if(['chest','market','forge'].includes(s.id))button('Werkbank & Ausrüstung',()=>armory(book,()=>{update();player.inventory=book.active.bag;player.equipment.weapon=player.inventory.find(i=>i.id===book.active.equipped.weapon);show(s)}));
  line('','output');card.scrollTop=0;
 }
 act.onclick=()=>show(near);
 canvas.onpointerdown=e=>{
  if(!card.hidden||!e.isPrimary)return;
  e.preventDefault();
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*460/r.height;
  const gate=gates[area];
  destination=Math.abs(x-gate.x)<64&&(area===2?Math.abs(y-gate.y)<23:Math.abs(y-gate.y+16)<52)?gate:places[area].find(s=>Math.abs(x-s.x)<62&&y>=s.y-106&&y<=s.y+15);
  const person=folk.find(v=>Math.abs(x-v.x)<16&&y>v.y-66&&y<v.y+2);
  if(person&&!destination){show(person);return}
  path=route(player,destination?.x??x,destination?destination.y+(destination===gate?0:34):y,area);
  if(!path.length&&destination)show(destination);
 };
 ui.onkeydown=e=>{
  e.stopPropagation();if(!card.hidden)return;
  if(e.code==='KeyE'&&!e.repeat)show(near);
  if(/^(Arrow|Key[WASD])/.test(e.code)){keys.add(e.code);path=[];destination=null;e.preventDefault()}
 };
 ui.onkeyup=e=>keys.delete(e.code);
 window.addEventListener('blur',()=>keys.clear());
 let nextTick=0;
 function tick(dt,time){
  if(!ui.open)return;
  if(time>nextTick&&t.jobs.some(Boolean)){
   nextTick=time+30;
   try{command('tick')}catch(e){ui.querySelector('p').textContent=e.message}
  }
  const p=player,fromX=p.x,fromY=p.y;
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  const dx=path.length?path[0].x-p.x:pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
  const dy=path.length?path[0].y-p.y:pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
  const length=Math.hypot(dx,dy),step=Math.min(208*dt,path.length?length:Infinity);
  if(path.length&&length<=step+.01&&card.hidden){
   // Anchor at the actual waypoint, including a zero-length step after a new tap.
   const node=path.shift();
   if(length)p.direction={x:dx/length,y:dy/length};
   p.x=node.x;p.y=node.y;
  }else if(length&&card.hidden){
   p.direction={x:dx/length,y:dy/length};
   const x=p.x+p.direction.x*step,y=p.y+p.direction.y*step;
   if(free(x,p.y,area))p.x=x;
   if(free(p.x,y,area))p.y=y;

  }
  advanceLocomotion(p,fromX,fromY,false,dt);
  const gate=gates[area];
  if(!path.length&&!destination&&Math.abs(p.y-gate.y)<32&&((area===0&&dx>0&&p.x>=666)||(area===1&&dx<0&&p.x<=54)))cross();
  near=Math.hypot(p.x-gate.x,p.y-gate.y)<52?gate:places[area].find(s=>Math.hypot(s.x-p.x,s.y-p.y)<76);
  const sun=daylight(Date.now());
  const clock=ui.querySelector('time'),stamp=(sun.dark>.6?'☾ ':'☀ ')+String(sun.hour).padStart(2,'0')+' Uhr';
  if(clock.textContent!==stamp)clock.textContent=stamp;
  folk=residents(t,area,time);
  if(!destination&&!near)near=folk.find(v=>Math.hypot(p.x-v.x,p.y-v.y)<36);
  if(!path.length&&destination&&destination===near)show(near);
  act.disabled=!near;act.textContent=near?near.name+' · E':'Zum Gebäude gehen';
  maps[area]??=area===2?innArt():townArt(area);
  maps[area](ctx,t,time);bridge(ctx,area,near);life(ctx,folk,area===2?0:sun.dark,time,near);painter.player(p,time);labels(ctx,t,near,area);
 }
 function enter(){
  if(!hero)return;
  if(game.player&&!game.saveStatistics())return;
  game.player=null;game.dungeon=null;game.mode='menu';game.forestId=null;game.notify();
  try{command('visit')}catch(e){alert(e.message);return}
  area=0;update();path=[];destination=null;card.hidden=true;
  player={build:book.active.build,hp:100,kind:hero.kind,x:360,y:228,radius:14,direction:{x:0,y:1},walkCycle:0,walkDistance:0,equipment:{weapon:book.active.bag.find(i=>i.id===book.active.equipped.weapon)},inventory:book.active.bag};
  ui.showModal();tick(0,0);
 }
 return {enter,tick,ui,connect(fn){services=fn}};
}
