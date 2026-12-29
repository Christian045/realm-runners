import {townCanvas} from './town-canvas.js?v=0.128.0';
import {route,cityScale,nearbySite,moveTown,localTown,daylight,residents,origin,districtAt,worldPoint,places,gates,districts,outside,siteTitle,tradeKey} from './town-world.js?v=0.128.0';
export {cityScale,route,followRoute} from './town-world.js?v=0.128.0';
import {unproject} from './space.js?v=0.128.0';

import {nextQuest} from './quest-guide.js?v=0.125.0';
import {journal} from './journal.js?v=0.125.0';
import {camera} from './districts.js?v=0.128.0';
import {regions} from './campaign.js?v=0.124.0';
import {atelier} from './atelier.js';
import {riftMenu} from './rift-menu.js?v=0.122.0';
import {tavern} from './living.js?v=0.128.0';
import {portal} from './portal.js?v=0.125.0';
import {armory} from './armory.js?v=0.122.0';
import {council} from './council.js?v=0.126.0';
import {stages} from './economy.js?v=0.122.0';


// Artwork, pathfinding and building anchors share plan coordinates.
// Only the outdoor world is enlarged. Keep the hero in native world pixels.

export function townViewport(width,height,interior){
 const scale=interior?1:cityScale,aspect=width/Math.max(1,height);
 const zoom=width<700?1.06*.82:1.16*.74;
 const target=interior?460:Math.max(460,Math.min(800,height/(zoom*scale)));
 const w=Math.max(aspect<1&&!interior?520:720,Math.round(target*aspect));
 const h=Math.round(w/Math.max(.1,aspect));
 return {w,h,scale,pixelsX:Math.round(w*scale),pixelsY:Math.round(h*scale)};
}
export function settlement(heroes,game,renderer,input,makeView=townCanvas){
 const {book,hero,progress}=heroes;
 const ui=document.createElement('dialog');ui.id='town';ui.setAttribute('aria-label','Aschenwacht');
 ui.innerHTML='<header><strong>Aschenwacht</strong><time></time><span id="stock"></span><button aria-label="Hauptmenü" title="Hauptmenü">☰ Menü</button></header><p></p><canvas tabindex="-1" aria-label="Stadt zu Fuß erkunden" width="720" height="460"></canvas><footer><button></button> <button id="quests">Quests</button><button id="travel">Schnellreise</button><button id="crossing"></button></footer><section hidden></section>';
 document.body.append(ui);
 const canvas=ui.querySelector('canvas'),card=ui.querySelector('section'),act=ui.querySelector('footer button');
 const scene=makeView(renderer,canvas);let area=0,services;
 let view={x:0,y:0},viewport;
 function focusWorld(){canvas.focus({preventScroll:true})}
 function hideCard(){card.hidden=true;focusWorld()}
 const inside=()=>area===2||area===5;
 let folk=[],t,player,near,path=[],destination,keys=new Set();
 const update=()=>{
  t=book.state.town;progress.gold=t.gold;
  ui.querySelector('strong').textContent='Aschenwacht · '+districts[area]+' · '+stages[t.stage];
  ui.querySelector('#crossing').textContent=inside()?'Nach draußen':'Stadtplan';
  ui.querySelector('#stock').replaceChildren(...['Holz','Stein','Eisen','Gold'].map((name,i)=>{
   const el=document.createElement('span');el.textContent=name+' ';
   const sym=document.createElement('i');sym.setAttribute('aria-hidden','true');sym.className='material mat'+i;el.prepend(sym);
   const val=document.createElement('b');val.textContent=t[['wood','stone','iron','gold'][i]].toLocaleString('de-DE');el.append(val);return el;
  }));
  const q=nextQuest(t);
  ui.querySelector('p').textContent=area===2?'Tippe auf den Tresen für Proviant. Der Eintopf gibt dir mehr Leben.':
   area===5?(q.done?q.hint:'Dein Ziel · '+q.hint+' · Tippe auf das Tor.'):
   '✦ '+q.title+' · '+q.hint;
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
  act.disabled=true;act.dataset.target='';area=i;path=[];keys.clear();destination=near=null;hideCard();
  Object.assign(player,{...worldPoint(i,{x,y}),moving:false,walkCycle:0,walkDistance:0});
  resizeView();update();
 }
 function cross(){
  if(area===2)return moveTo(1,556,397);
  if(area===5)return moveTo(0,360,182);
  show({id:'map',name:'Stadtplan'});
 }
 ui.querySelector('#crossing').onclick=cross;
 ui.querySelector('#quests').onclick=()=>show({id:'board',name:'Meine Quests'});
 ui.querySelector('#travel').onclick=()=>show({id:'travel',name:'Schnellreise'});
 function startRegion(region,step,leg,mode,choice,continuation){
     const h=book.active,meal=t.meal,stock=[t.wood,t.stone,t.iron,t.atlas.stock[region]];
     command('depart',{region,step,mode,leg,choice});leave();game.tower=false;game.endless=false;game.runMode='normal';
     game.start(hero.kind,Date.now()>>>0,t.expedition,region,t.atlas.built,null,{continuation,party:[{id:h.id,kind:h.kind}],step,meal,stock,leg,mode,sideActive:t.atlas.errands[region]===1,recycle:h.recycle,patrons:t.patrons,shield:t.atlas.choices[region]===0});
 }
 function followForest(){
  update();
  const a=t.atlas;
  if(a.progress===0&&game.journey?.targets&&game.journey.leg+1===a.leg&&a.step===game.journey.step)
   startRegion(0,a.step,a.leg,0,undefined,game.dungeon);
 }
 function leave(){ui.close();input.resetTransient()}
 ui.querySelector('header button').onclick=leave;
 ui.onclose=()=>{keys.clear();input.resetTransient();game.notify()};
 ui.oncancel=e=>{if(!card.hidden){e.preventDefault();hideCard()}};
 function show(s,tab='Ausbau'){
  if(['hall','cutters','mill','mine'].includes(s?.id))command('tick');
  if(!s)return;
  keys.clear();path=[];destination=null;card.hidden=false;card.replaceChildren();card.className='';
  const h=book.active;
  const line=(str,tag='p')=>{const el=document.createElement(tag);el.textContent=str;card.append(el);return el};
  const button=(str,fn)=>{const b=line(str,'button');b.onclick=()=>{
   try{fn()}catch(e){card.querySelector('output').textContent=e.message}
  };return b};
  line(s.name,'h2');
  button('Zurück',hideCard).className='backTown';
  const buy=(text,action,id)=>button(text,()=>{command(action,id);show(s);card.querySelector('output').textContent='Gespeichert.'});
  if(s===gates[area]){cross();return}
  if(s.id==='woodgate'){show({id:'atlas',name:'Waldtor · Verfluchter Wald'},{region:0});return}
  if(s.id==='portal'){moveTo(5,360,244);return}
  if(s.id==='boat'){moveTo(0,360,223);return}

  if(Number.isInteger(s.region)){show({name:s.name,id:'atlas'},{region:s.region});return}
  if(s.id==='learn'){
   const v=outside.find(v=>v.id===s.site);
   moveTo(v.area,v.x-origin(v.area).x,v.y-origin(v.area).y+46);return;
  }
  if(s.id==='map'){
   card.className='cityPlan';
   line('Du bist der weiße Punkt. Wähle ein Ziel, um dorthin zu laufen.');
   const map=line('','canvas');map.width=1080;map.height=460;
   const c=map.getContext('2d');c.drawImage(scene.overview(),0,0);
   c.font='bold 17px system-ui';c.textAlign='center';
   function pin(x,y,color){
    c.fillStyle='#13202a';c.beginPath();c.arc(x/2,y/2,10,0,Math.PI*2);c.fill();
    c.fillStyle=color;c.beginPath();c.arc(x/2,y/2,7,0,Math.PI*2);c.fill();
   }
   for(const v of outside){
    pin(v.x,v.y,'#ffce72');
    const w=c.measureText(siteTitle(t,v)).width+14;
    c.fillStyle='#0d1925ea';c.fillRect(v.x/2-w/2,v.y/2-35,w,24);
    c.fillStyle='#fff0c8';c.fillText(siteTitle(t,v),v.x/2,v.y/2-17);
   }
   pin(player.x,player.y,'white');
   function walk(v){
    hideCard();destination=null;keys.clear();
    path=route(player,v.x,v.y+44,-1);
   }
   map.onclick=e=>{
    const rect=map.getBoundingClientRect(),x=(e.clientX-rect.left)*2160/rect.width,y=(e.clientY-rect.top)*920/rect.height;
    const dist=v=>Math.hypot(v.x-x,v.y-24-y);
    walk([...outside].sort((a,b)=>dist(a)-dist(b))[0]);
   };
   for(const i of [0,1,6,3,4]){
    const d=line('','details');d.append(line(districts[i],'summary'));
    for(const v of outside.filter(v=>v.area===i))d.append(button(siteTitle(t,v),()=>walk(v)));
   }
   return;
  }
  if(s.id==='guide'){
   const i=t.atlas.replay==null?Math.min(t.atlas.progress,5):Math.floor(t.atlas.replay/3);
   const v=places[5][i];moveTo(5,v.x,v.y+44);return;
  }
  if(['board','captain','homes','workshop','cargo','beacon','gardens','fountain'].includes(s.id)){
   journal(s,t,line,button,command,show,h);
  }else if(s.id==='person'){
   line(s.role+' · '+(daylight(Date.now()).dark>.6?'Nachtwache':'Auf dem Weg durchs Dorf'),'h3');
   line('„'+s.say+'“');
   const reply=line('');
   button(s.ask,()=>reply.textContent='„'+s.answer+'“');
   button('Quests ansehen',()=>show({id:'board',name:'Meine Quests'}));
   button('Zur Taverne',()=>{moveTo(1,556,384);show(places[1].find(v=>v.id==='inn'))});
  }else if(s.id==='travel'){
   line('Du landest vor dem Ziel. Drücke E oder tippe unten links.');
   for(const i of [0,1,6,3,4]){
    const group=places[i];
    line(districts[i],'h3');
    const links=line('','div');links.className='waypoints';
    for(const v of group){
     const b=button(siteTitle(t,v),()=>moveTo(i,v.x,v.y+46));
     b.dataset.site=v.id;links.append(b);
    }
   }
   button('Mit Bewohnern sprechen',()=>show({id:'people',name:'Begegnungen'}));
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
   if(t.atlas.progress===0)line('Am Sägewerk beginnt der Weg zum Herzbaum.');
   button('Zur Portalhalle',()=>{moveTo(0,360,182);show(places[0].find(v=>v.id==='portal'))});
  }else if(s.id==='bar'){
   tavern(line,button,t,()=>{command('meal');show(s)},()=>{leave();heroes.open(hero.kind)});
  }else if(s.id==='ranks'&&t.atlas.progress===6){
   button('Zurück zum Tagebuch',()=>show({id:'board',name:'Meine Quests'}));
   riftMenu({t,h,line,button,construct:i=>{command('monument',i);show(s,'Rang')},start:q=>{
    command('rift',q);leave();game.tower=false;game.endless=false;game.runMode='normal';
    game.start(hero.kind,Date.now()>>>0,t.expedition,q.region,t.atlas.built,{...q,works:t.rifts.works});
   }});
  }else if(['hall','cutters','mill','mine'].includes(s.id)){
   council(card,t,command,next=>show(s,next),tab,tradeKey[s.id]);
  }else if(s.id==='atlas'){
   portal({card,t,h,line,button,tab,select:v=>show(s,v),
    build:i=>{command('plan',i);show(s,{region:i})},start:startRegion});
  }else if(s.id==='market'){
   line('Baustoffe · Holz oder Stein für 10 Gold · Eisen für 14 Gold');
   buy((5+t.levels.market)+' Holz','wood');buy((5+t.levels.market)+' Stein','stone');buy((2+t.levels.market)+' Eisen','iron');
  }else if(s.id==='chest'){
   line('Automatisch zerlegen · Kampagne · Regionales und Gesperrtes bleiben erhalten');
   for(const [n,txt] of [[0,'Aus'],[2,'Bis Ungewöhnlich'],[3,'Bis Selten']]){
    const b=button(txt,()=>{command('recycle',n);show(s)});b.setAttribute('aria-pressed',n===(h.recycle??0));
   }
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
  }else if(s.id==='forge'&&!t.forge){
   line(t.smith?'„Mit einer Esse kann ich deine Waffen verstärken.“':'Der Schmied wird im Wald gefangen gehalten.');
   line('Schmiede · Holz '+t.wood+'/20 · Stein '+t.stone+'/12 · Eisen '+t.iron+'/4');
   if(t.smith)buy('Schmiede errichten','build').disabled=t.wood<20||t.stone<12||t.iron<4;

  }else if(s.id==='forge'){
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
  if(s.id==='forge')button('Werkbank & Ausrüstung',()=>armory(book,()=>{update();player.inventory=book.active.bag;player.equipment.weapon=player.inventory.find(i=>i.id===book.active.equipped.weapon);show(s)}));
  line('','output');card.scrollTop=0;
 }
 act.onclick=()=>show(near);
 canvas.onpointerdown=e=>{
  if(!card.hidden||!e.isPrimary||e.button!==0)return;
  e.preventDefault();focusWorld();
  if(keys.size)return;
  const {x,y}=unproject(e.clientX,e.clientY,canvas.getBoundingClientRect(),view,viewport.w,viewport.h);
  const gate=inside()?gates[area]:null;
  destination=gate&&Math.abs(x-gate.x)<64&&Math.abs(y-gate.y)<22?gate:(inside()?places[area]:outside).find(s=>Math.abs(x-s.x)<62&&y>=s.y-106&&y<=s.y+15);
  const person=folk.find(v=>Math.abs(x-v.wx)<16&&y>v.wy-66&&y<v.wy+2);
  if(person&&!destination){show(person);return}
  path=route(player,destination?.x??x,destination?destination.y+(destination===gate?0:34):y,inside()?area:-1);
  if(!path.length&&destination)show(destination);
 };
 // Disabled or hidden dialog buttons can return browser focus to the body.
 // Capture town controls even there, but never while editing or using another modal.
 window.addEventListener('keydown',e=>{
  if(!ui.open||!card.hidden||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.target?.closest?.('input,textarea,select,[contenteditable=true]')||
     document.querySelector('dialog[open]:not(#town)'))return;
  const code=input.code(e.code);
  const movement=/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(code);
  if(!movement&&code!=='KeyE')return;
  e.stopPropagation();e.preventDefault();
  if(movement){keys.add(code);path=[];destination=null}
  else if(!e.repeat&&near)show(near);
 },true);
 window.addEventListener('keyup',e=>keys.delete(input.code(e.code)),true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()});
 function resizeView(){
  viewport=townViewport(canvas.clientWidth,canvas.clientHeight,inside());
  const {w,h,pixelsX,pixelsY,scale}=viewport;
  if(canvas.width!==pixelsX||canvas.height!==pixelsY){
   canvas.width=pixelsX;canvas.height=pixelsY;
  }
  view=camera(player,inside(),w,h);
  if(canvas.dataset.scale!==String(scale))canvas.dataset.scale=scale;
 }
 window.addEventListener('blur',()=>keys.clear());
 let nextTick=0,nextBackdrop=0;
 function tick(dt,time){
  if(!ui.open)return;
  if(time>nextTick&&t.jobs.some(Boolean)){
   nextTick=time+30;
   try{command('tick')}catch(e){ui.querySelector('p').textContent=e.message}
  }
  // The dialog obscures most of the world. Keep the clock and production running.
  if(!card.hidden){
   if(time<nextBackdrop)return;
   nextBackdrop=time+.1;
  }
  const p=player;
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  const dx=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
  const dy=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
  moveTown(p,card.hidden?path:[],inside()?area:-1,card.hidden?dx:0,card.hidden?dy:0,dt);
  if(!inside()&&area!==districtAt(p.x,p.y)){area=districtAt(p.x,p.y);update()}
  near=nearbySite(p,area);
  const sun=daylight(Date.now());
  const clock=ui.querySelector('time'),stamp=(sun.dark>.6?'☾ ':'☀ ')+String(sun.hour).padStart(2,'0')+' Uhr';
  if(clock.textContent!==stamp)clock.textContent=stamp;
  if(!path.length&&destination&&Math.hypot(p.x-destination.x,p.y-destination.y)<76)show(destination);
  resizeView();
  const state=localTown(t,p,area,time,sun,view,viewport,near,destination,Math.floor(Date.now()/90000)%4===1);
  folk=state.folk;near=state.near;
  scene.draw(state);
  const target=near?.id||'',label=near?siteTitle(t,near)+' · E':'Zum Ziel gehen';
  if(act.dataset.target!==target)act.dataset.target=target;
  if(act.disabled!==!near)act.disabled=!near;
  if(act.textContent!==label)act.textContent=label;
  const offset=view.x+','+view.y,walking=String(!!path.length);
  if(canvas.dataset.view!==offset)canvas.dataset.view=offset;
  if(canvas.dataset.walking!==walking)canvas.dataset.walking=walking;
 }
 function enter(){
  if(!hero)return;
  if(game.player&&!game.saveStatistics())return;
  game.player=null;game.dungeon=null;game.mode='menu';game.forestId=null;game.notify();
  try{command('visit')}catch(e){alert(e.message);return}
  area=0;update();path=[];destination=null;card.hidden=true;
  player={build:book.active.build,hp:100,kind:hero.kind,x:360,y:228,radius:14,direction:{x:0,y:1},walkCycle:0,walkDistance:0,equipment:{weapon:book.active.bag.find(i=>i.id===book.active.equipped.weapon)},inventory:book.active.bag};
  ui.showModal();focusWorld();tick(0,0);
 }
 return {enter,tick,ui,followForest,connect(fn){services=fn}};
}
