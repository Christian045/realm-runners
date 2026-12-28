import {extras} from './workshop.js';
import {CLASSES} from './data.js?v=0.93.0';
import {labSample} from './animation-lab.js?v=0.99.8';
import {ITEM_BASES,RARITIES,itemStats,describeStats,itemValue,manageGear} from './loot.js?v=0.104.0';

const kinds=Object.keys(CLASSES);
const position=i=>i%3*50+'% '+Math.floor(i/3)*100+'%';
const face=k=>'<i class="face" style="background-position:'+position(kinds.indexOf(k))+'"></i>';
const stage=k=>'<canvas id="model90" data-kind="'+k+'" width="128" height="112"></canvas>';
export function hall(panel,k,title){
 const c=CLASSES[k],i=kinds.indexOf(k);
 const cards=kinds.map(id=>'<button class="pick '+(k===id?'chosen':'')+'" data-action="class:'+id+'" aria-pressed="'+(k===id)+'">'+face(id)+CLASSES[id].name+'</button>').join('');
 const take=selector=>panel.querySelector(selector)?.outerHTML||'';
 const stats=[['Leben',c.hp,100],['Schaden',c.damage,35],['Tempo',c.speed,245],['Reichweite',c.range,550]];
 panel.innerHTML=`
 <div class="brand90">Realm Runners<small>✦ &nbsp; DUNGEON REBORN &nbsp; ✦</small></div>
 <div class="hallGrid">
 <section><h2>Klasse wählen</h2><div class="portraits">${cards}</div></section>
 <div class="podium">${stage(k)}<b>${title||''}</b></div>
 <section><h2>${c.name}</h2>${c.subtitle}
 <div class="meters">${stats.map(([name,n,max])=>`<div>${name}<i style="--v:${n/max*100}%"></i>${n}</div>`).join('')}</div>
 Einstieg · ${['Leicht','Leicht','Mittel','Schwer','Mittel','Schwer'][i]}
 <h3>${c.ability}</h3>
 <div class="clips">${['Stand','Angriff','Spezial'].map((l,j)=>`<button class="${!j?'chosen':''}" data-action="clip:${['idle','attack','special'][j]}">${l}</button>`).join('')}</div></section>
 </div>
 ${take('.castle-servants')}${take('.castle-mode-list')}${take('[data-action=start]')}
 <div class="options90">${[...panel.querySelectorAll('details')].map(e=>e.outerHTML).join('')}</div>
 ${take('nav')}${take('.sound-toggle')}<button data-action="motion">Vorschau · ${still?'Still':'Animiert'}</button>${take('.footnote')}`;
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
  detail=`<h3 style="color:${r.color}">${i.name}</h3>${r.name} · ${slots[i.slot]} · Stufe ${i.level}<p>${describeStats(i)}</p><p>${extras(i)}</p>
  ${p.threshold?`<button data-action="lock:${i.id}">${i.locked?"Entsperren":"Sperren"}</button>`:""}
  ${worn(i)?'✓ Ausgerüstet':`<p>${old?'Im Vergleich zu '+old.name:'Freier Platz'}<br>${diff||'Gleiche Grundwerte'}</p>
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
