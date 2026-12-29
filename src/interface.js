import {nextQuest} from './quest-guide.js?v=0.125.0';
import {lore} from './relics.js?v=0.122.0';
import {regions} from './campaign.js?v=0.124.0';
import {level} from './characters.js?v=0.122.0';
import {extras} from './workshop.js?v=0.122.0';
import {CLASSES} from './data.js?v=0.93.0';
import {labSample} from './animation-lab.js?v=0.127.0';
import {ITEM_BASES,RARITIES,itemStats,describeStats,itemValue,manageGear} from './loot.js?v=0.122.0';

const kinds=Object.keys(CLASSES);
const position=i=>i%3*50+'% '+Math.floor(i/3)*100+'%';
const face=k=>'<i class="face" style="background-position:'+position(kinds.indexOf(k))+'"></i>';
const stage=k=>'<canvas id="model90" data-kind="'+k+'" width="128" height="112"></canvas>';
export function hall(panel,k,heroes,classic,servants,debug){
 const h=heroes.book?.active,t=h&&heroes.book.state.town;
 const name=id=>id==='warrior'?'Kreuzritter':CLASSES[id].name;
 const button=(action,text,cls='')=>`<button class="${cls}" data-action="${action}">${text}</button>`;
 const brand='<div class="brand90"><small>✦ &nbsp; ASCHENWACHT &nbsp; ✦</small>Dungeon Reborn</div>';
 if(classic){
  const take=s=>panel.querySelector(s)?.outerHTML||'';
  const sections=[...panel.querySelectorAll('details')];
  const titles=['Spezialisierung','Herausforderung','Verbesserungen','Klassentalente','Erfolge'];
  sections.forEach((section,i)=>{
   section.querySelector('summary').textContent=titles[i];
   section.querySelector('.section-label')?.remove();
  });
  panel.innerHTML=`<div class="classic108">
   ${button('home','‹ Zurück zum Hauptmenü','back108')}
   <h2>Weitere Spielmodi</h2><p>${name(k)} · ${h?'Aktiver Held':'Klassischer Spielstand'}</p>
   ${h?'':'<div class="quick108">'+kinds.map(id=>button('class:'+id,name(id),k===id?'chosen':'')).join('')+'</div>'}
   ${take('.castle-mode-list')}${take('[data-action=start]')}
   <div class="options90">${sections.map(el=>el.outerHTML).join('')}</div>
  </div>`;
  return;
 }
 const cards=kinds.map(id=>`<button class="pick" data-action="class:${id}" aria-pressed="${k===id}">${face(id)}${name(id)}</button>`).join('');
 const progress=t?.atlas.progress||0;
 const chapter=h?nextQuest(t).title:'';
 const status=h?`<div class="chapter108"><span>${progress===6?'Abenteuer':'Deine Quest'}</span><strong>${chapter}</strong>
  <div class="fragments108" aria-label="${progress} von 6 Fragmenten">${regions.map(r=>'<i class="'+(r.id<progress?'lit':r.id===progress?'current':'')+'"></i>').join('')}</div></div>`:
  '<div class="heading108">Wähle deine Klasse</div><div class="portraits">'+cards+'</div>';
 panel.innerHTML=`<div class="home108">
  ${brand}
  <div class="stage108">
   <div class="hero108">
    ${stage(k)}
    <div class="caption108"><strong></strong><span>${h?name(k)+' · Stufe '+level(h):CLASSES[k].subtitle}</span></div>
   </div>
   <div class="actions108">
    ${status}
    ${servants?'<div class="servants108"><span>Begleiter</span>'+servants+'</div>':''}
    ${h?button('town','Weiter zur Stadt','primary'):''}
    <div class="account108"></div>
    ${h?'':button('start','Ohne Speichern üben')}
    ${button('classic','Andere Spielarten  ›','more108')}
   </div>
  </div>
  <nav aria-label="Hauptmenü">${button('comfort','Optionen')}${button('menuTab:stats','Statistik')}${button('sound','Ton')}${debug?button('animationLab','Animationen'):''}</nav>
 </div>`;
 panel.querySelector('.caption108 strong').textContent=h?.name||name(k);
}
let still=matchMedia('(prefers-reduced-motion: reduce)').matches;
export function paintModel(renderer,now){
 const el=document.getElementById('model90');if(!el)return;
 const clip=el.dataset.clip||'idle',t=still&&clip==='idle'?0:now/1000;
 const {player}=labSample(el.dataset.kind,clip,{x:0,y:1},clip==='idle'?t%2/2:(t-(+el.dataset.start||0))%1);
 if(el.closest('.gear90'))player.equipment=el.equippedGear;
 player.build=renderer.heroStyle;player.radius=16;player.x=64;player.y=82;
 const old=renderer.ctx,ctx=el.getContext('2d');
 ctx.clearRect(0,0,128,112);ctx.imageSmoothingEnabled=false;
 try{renderer.ctx=ctx;renderer.player(player,t)}finally{renderer.ctx=old}
}
export function icon(item){
 if(!item)return '';
 const i=ITEM_BASES.findIndex(b=>b.id===item.baseId);
 return `<i class="loot90" style="background-position:${i%6*20}% ${Math.floor(i/6)*20}%"></i>`;
}
const slots={weapon:'Waffe',armor:'Rüstung',charm:'Relikt',amulet:'Amulett',ring1:'Ring I',ring2:'Ring II'};
let focusId,sort='rarity';
export function inventory(p,gold){
 const bag=[...p.inventory].sort((a,b)=>sort==='rarity'?itemValue(b).shards-itemValue(a).shards:sort==='level'?b.level-a.level:a.slot.localeCompare(b.slot));
 const current=bag.find(i=>i.id===focusId)||bag[0];
 const worn=i=>i&&p.equipment[i.slot]?.id===i.id;
 const tile=(i,label='')=>`<button ${i?'data-action="inspect:'+i.id+'" title="'+i.name+'"':'disabled'} style="--tier:${i?RARITIES[i.rarity].color:'#475270'}" class="tile90 ${i&&current===i?'marked':''}">${icon(i)}${i?`<small class="grade">${['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ'][itemValue(i).shards-1]}</small>`:''}${worn(i)?'<b>✓</b>':''}${label}</button>`;
 let detail='Noch keine Beute. Ausrüstung findest du in Truhen, bei Gegnern und beim Händler.';
 if(current){
  const i=current,old=p.equipment[i.slot],v=itemValue(i),r=RARITIES[i.rarity],before=itemStats(old);
  const diff=Object.entries(itemStats(i)).map(([k,n])=>{
   const d=n-before[k],pct=['crit','guard','leech'].includes(k);
   return !d?'':`<span style="color:${d>0?'#84faba':'#ffa699'}">${d>0?'+':''}${+(d*(pct?100:1)).toFixed(2)}${pct?'%':''} ${({damage:'Schaden',hp:'LP',speed:'Tempo',crit:'Krit',guard:'Schutz',leech:'Lebensraub'})[k]}</span>`;
  }).filter(Boolean).join(' · ');
  detail=`<h3 style="color:${r.color}">${i.name}</h3>${r.name} · ${slots[i.slot]} · Stufe ${i.level}<p>${describeStats(i)}</p><p>${extras(i)}</p><p>${lore(i,p.equipment)}</p>
  ${p.threshold?`<button data-action="lock:${i.id}">${i.locked?"Entsperren":"Sperren"}</button>`:""}
  ${worn(i)?'✓ Ausgerüstet':`<p>${old?'Im Vergleich zu '+old.name+' · '+describeStats(old)+' · '+lore(old,p.equipment):'Freier Platz'}<br>${diff||'Gleiche Grundwerte'}</p>
  <button data-action="equip:${i.id}">Ausrüsten</button>
  ${i.locked?"Gesperrt":`<button data-action="forge:${i.id}" ${(p.shards||0)<v.cost||i.forges>=3?'disabled':''}>${i.forges>=3?'Maximal verstärkt':'+4 LP · '+v.cost+' Splitter'}</button>
  <button data-action="sell:${i.id}">Verkaufen · ${v.gold} ◆</button>
  <button data-action="salvage:${i.id}">Zerlegen · ${v.shards} Splitter</button>`}`}`;
 }
 return `<div class="gear90"><section><div class="doll90">${stage(p.kind)}${Object.entries(slots).map(([k,l])=>tile(p.equipment[k],l)).join('')}</div>
 ${p.maxHp} LP · ${Math.round(p.damage)} Schaden · ${Math.round(p.speed)} Tempo</section>
 <section>${bag.length}/18 · ${gold} ◆ · ${p.shards||0} Splitter
 <button data-action="sortGear">Sortiert nach ${{rarity:'Seltenheit',level:'Stufe',slot:'Platz'}[sort]} ↻</button>
 <div class="bag90">${Array.from({length:18},(_,i)=>tile(bag[i])).join('')}</div></section><section>${detail}</section></div>`;
}
export function interfaceAction(game,action,value,el,refresh){
 if(action==='clip'){
  const model=document.getElementById('model90');
  model.dataset.clip=value;model.dataset.start=performance.now()/1000;
  for(const button of el.parentNode.children)button.classList.toggle('chosen',button===el);
 }else if(action==='motion'){still=!still;refresh()}
 else if(action==='sortGear'){sort={rarity:'level',level:'slot',slot:'rarity'}[sort];refresh()}
 else if(action==='inspect'){focusId=value;refresh()}
 else if(action==='lock'&&game.progress.persist){
  const i=game.player.inventory.find(v=>v.id===value);
  if(i){i.locked=!i.locked;game.saveStatistics();refresh()}
 }
 else if(['forge','sell','salvage'].includes(action)){
  if(action!=='forge'&&!el.dataset.confirm){
   const label=el.textContent;el.dataset.confirm='1';el.textContent='Bestätigen?';
   setTimeout(()=>{delete el.dataset.confirm;el.textContent=label},3000);
  }else manageGear(game,value,action);
 }else return false;
 return true;
}
export function hudExtras(p){
 const portrait=document.getElementById('portrait90'),attack=document.getElementById('attack90'),weapon=p.equipment.weapon;
 portrait.style.backgroundPosition=position(kinds.indexOf(p.kind));
 attack.innerHTML=icon(weapon)+(p.attackCooldown>0?p.attackCooldown.toFixed(1)+' s':({warrior:'Hieb',mage:'Zauber',hunter:'Pfeil',glasscannon:'Schuss',summoner:'Siegel',alchemist:'Wurf'})[p.kind]);
 attack.style.color=weapon?RARITIES[weapon.rarity].color:'#ffe2a1';
 attack.title=weapon?.name||CLASSES[p.kind].name;
}
