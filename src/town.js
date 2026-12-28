import {places,gates,free,districts,bridge} from './quarter.js';
import {atelier} from './atelier.js';
import {riftMenu} from './rift-menu.js';
import {regions,costs} from './campaign.js';
import {armory} from './armory.js';
import {council} from './council.js';
import {stages} from './economy.js';

import {advanceLocomotion} from './locomotion.js';
import {townArt,labels} from './town-art.js?v=0.109.0';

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
 ui.innerHTML='<header><strong>Aschenwacht</strong><span></span><button>Hauptmenü</button></header><p></p><canvas width="720" height="460"></canvas><footer><button></button> <button id="travel">Schnellreise</button><button id="crossing"></button></footer><section hidden></section>';
 document.body.append(ui);
 const canvas=ui.querySelector('canvas'),ctx=canvas.getContext('2d'),card=ui.querySelector('section'),act=ui.querySelector('footer button');
 const painter=Object.create(renderer);painter.ctx=ctx;
 const maps=[];let area=0,services;
 let t,player,near,path=[],destination,keys=new Set();
 const update=()=>{
  t=book.state.town;progress.gold=t.gold;
  ui.querySelector('strong').textContent='Aschenwacht · '+districts[area]+' · '+stages[t.stage];
  ui.querySelector('#crossing').textContent=area?'‹ Marktplatz':'Gildenviertel ›';
  ui.querySelector('span').textContent='Holz '+t.wood+' · Stein '+t.stone+' · Eisen '+t.iron+' · Gold '+t.gold;
  ui.querySelector('p').textContent=area?'Atelier für Aussehen und Talente · Gildenhalle für Builds · Übungsplatz für Schadenstests':t.atlas.progress===6?'Am Waldportal warten Rangaufträge und die Ruhmeshalle.':!t.smith?'Rette den Schmied im Verfluchten Wald. Nutze das Waldportal.':!t.forge?'Der Schmied ist zurück. Baue seine Werkstatt im Südosten.':'Am Rathaus im Südwesten baust du die Stadt aus und verteilst Arbeit.';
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
 function cross(){moveTo(1-area,area?570:150,243)}
 ui.querySelector('#crossing').onclick=cross;
 ui.querySelector('#travel').onclick=()=>show({id:'travel',name:'Schnellreise'});
 function leave(){ui.close();input.resetTransient()}
 ui.querySelector('header button').onclick=leave;
 ui.onclose=()=>{keys.clear();input.resetTransient();game.notify()};
 ui.oncancel=e=>{if(!card.hidden){e.preventDefault();card.hidden=true}};
 function show(s,tab='Ausbau'){
  if(s?.id==='hall')command('tick');
  if(!s)return;
  keys.clear();path=[];destination=null;card.hidden=false;card.replaceChildren();
  const h=book.active;
  const line=(str,tag='p')=>{const el=document.createElement(tag);el.textContent=str;card.append(el);return el};
  const button=(str,fn)=>{const b=line(str,'button');b.onclick=()=>{
   try{fn()}catch(e){card.querySelector('output').textContent=e.message}
  };return b};
  line(s.name,'h2');
  button('Zurück',()=>card.hidden=true).className='backTown';
  const buy=(text,action,id)=>button(text,()=>{command(action,id);show(s);card.querySelector('output').textContent='Gespeichert.'});
  if(s===gates[area]){cross();return}
  if(s.id==='travel'){
   for(const [i,group] of places.entries()){
    line(districts[i],'h3');
    const links=line('','div');links.className='waypoints';
    for(const v of group){
     const b=button(v.name,()=>{moveTo(i,v.x,v.y+34);show(v)});
     b.dataset.site=v.id;links.append(b);
    }
   }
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
   line('Zur goldenen Laterne · Hier treffen sich deine Helden.');
   button('Charakterauswahl',()=>{leave();heroes.open(hero.kind)});
  }else if(s.id==='portal'&&t.atlas.progress===6&&tab==='Rang'){
   button('Zur Kampagne',()=>show(s));
   riftMenu({t,h,line,button,construct:i=>{command('monument',i);show(s,'Rang')},start:q=>{
    command('rift',q);leave();game.tower=false;game.endless=false;game.runMode='normal';
    game.start(hero.kind,Date.now()>>>0,t.expedition,q.region,t.atlas.built,{...q,works:t.rifts.works});
   }});
  }else if(s.id==='hall'){
   council(card,t,command,next=>show(s,next),tab);
  }else if(s.id==='portal'){
   const a=t.atlas;
   if(a.progress===6)button('Dimensionsportal & Ruhmeshalle',()=>show(s,'Rang'));
   line(a.progress===6?'Bruch stabilisiert · Portalnetz vollständig':'Portalfragmente · '+a.progress+'/6','h3');
   line('Besiege den Gebietsboss und nutze das Rückportal. Gesicherte Funde bleiben bei Niederlage erhalten.');
   for(const r of [...regions].reverse()){
    const i=r.id;
    if(i>a.progress){line('🔒 '+r.name+' · nach '+regions[i-1].boss);continue}
    line(r.name+' · '+r.boss,'h3').style.color=r.color;
    line('Rettung · '+r.npc+' · 2 × '+r.material);
    line(a.quests.includes(i)?'✓ '+r.quest+' geborgen':'Optional · '+r.quest+' vor dem Boss in der Elitekammer bergen. Einmalig +5 Eisen und +1 '+r.material+'.');
    button(i?r.name+' betreten':'Wald betreten',()=>{
     command('depart',i);leave();game.tower=false;game.endless=false;game.runMode='normal';
     game.start(hero.kind,Date.now()>>>0,t.expedition,i,t.atlas.built);
    });
    if(i<a.progress){
     line(r.npc+' · „'+r.story+'“');
     if(a.built.includes(i))line('✓ '+r.plan+' · '+r.bonus);
     else{
      line(costs(i).map((n,j)=>regions[j].material+' '+a.stock[j]+'/'+n).join(' · '));
      buy(r.plan+' bauen · '+r.bonus,'plan',i);
     }
    }
   }
   line('Baupläne gelten für alle Helden auf Portalreisen.');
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
   line('Schmiede · 20 Holz, 12 Stein, 4 Eisen');
   if(t.smith)buy('Schmiede errichten','build');

  }else{
   line('Schärfen · +2 Schaden für 3 Eisen und 15 Gold. Maximal '+(3+t.levels.forge)+' Mal pro Waffe.');
   const weapons=h.bag.filter(i=>i.slot==='weapon');
   if(!weapons.length)line('Lege eine Waffe vom Lager in deinen Rucksack.');
   for(const w of weapons){
    const equipped=w.id===h.equipped.weapon;
    line(w.name+' · '+w.stats.damage+' Schaden · Qualität '+(w.quality||0)+'/'+(3+t.levels.forge)+(equipped?' · angelegt':''));
    if(!equipped)buy('Anlegen','equip',w.id);
    if(!w.locked&&(w.quality||0)<3+t.levels.forge)buy('Schärfen','sharpen',w.id);
   }
  }
  if(['chest','market','forge'].includes(s.id))button('Werkbank & Ausrüstung',()=>armory(book,()=>{update();player.inventory=book.active.bag;player.equipment.weapon=player.inventory.find(i=>i.id===book.active.equipped.weapon);show(s)}));
  line('','output');card.scrollTop=0;
 }
 act.onclick=()=>show(near);
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*460/r.height;
  const gate=gates[area];
  destination=Math.abs(x-gate.x)<64&&Math.abs(y-gate.y+16)<52?gate:places[area].find(s=>Math.abs(x-s.x)<62&&y>=s.y-106&&y<=s.y+15);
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
  if(length&&card.hidden){
   p.direction={x:dx/length,y:dy/length};
   const x=p.x+p.direction.x*step,y=p.y+p.direction.y*step;
   if(free(x,p.y,area))p.x=x;
   if(free(p.x,y,area))p.y=y;
   if(path.length&&length<=step+.01)path.shift();
  }
  advanceLocomotion(p,fromX,fromY,false,dt);
  const gate=gates[area];
  if(!path.length&&!destination&&Math.abs(p.y-gate.y)<32&&((area===0&&dx>0&&p.x>=666)||(area===1&&dx<0&&p.x<=54)))cross();
  near=Math.hypot(p.x-gate.x,p.y-gate.y)<52?gate:places[area].find(s=>Math.hypot(s.x-p.x,s.y-p.y)<76);
  if(!path.length&&destination&&destination===near)show(near);
  act.disabled=!near;act.textContent=near?near.name+' · E':'Zum Gebäude gehen';
  maps[area]??=townArt(area);
  maps[area](ctx,t,time);bridge(ctx,area,near);painter.player(p,time);labels(ctx,t,near,area);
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
