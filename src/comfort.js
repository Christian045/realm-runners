import {actions,defaults,available,validate,label} from './controls.js';
import {missing} from './loadouts.js';
import {runes,trees} from './discipline.js';
import {slots} from './workshop.js';
import {ENEMY_NAMES} from './statistics.js';
import {RARITIES} from './loot.js?v=0.104.0';


const key='dungeon-reborn-options-1';
export function comfort({game,input,audio,renderer,heroes,town}){
 const reduced=renderer.reducedMotion;
 function apply(v){
  input.bindings=v.keys;renderer.reducedMotion=v.quiet||reduced;renderer.quiet=v.quiet;
  renderer.limit=v.cap;audio.volume=v.volume/100;
  document.documentElement.style.setProperty('--reading',v.scale/100);
 }
 let prefs=defaults();
 try{prefs=validate(JSON.parse(localStorage.getItem(key)))}catch{}
 apply(prefs);
 return function open(service=null,refresh){
  input.resetTransient();
  const d=document.createElement('dialog');d.id='comfort';d.setAttribute('aria-label',service||'Spieloptionen');
  document.body.append(d);
  d.onkeydown=e=>e.stopPropagation();
  d.onclose=()=>{input.resetTransient();d.remove()};
  function add(p,tag,str=''){const e=document.createElement(tag);e.textContent=str;p.append(e);return e}
  const head=add(d,'header'),message=add(d,'output'),nav=add(d,'nav'),page=add(d,'section');
  message.setAttribute('role','status');
  function button(p,name,fn){
   const b=add(p,'button',name);
   b.onclick=async()=>{try{await fn(b)}catch(e){message.textContent=e.message}};
   return b;
  }
  add(head,'strong',service||'Einstellungen');button(head,'Schließen',()=>d.close());
  function tab(name,draw){
   return button(nav,name,b=>{
    for(const n of nav.children)n.setAttribute('aria-pressed',String(n===b));
    page.replaceChildren();message.textContent='';draw();d.scrollTop=0;
   });
  }
  function select(name,values,text,current){
   const l=add(page,'label',name),s=add(l,'select');s.name=name;
   values.forEach(v=>s.add(new Option(text(v),v)));s.value=current;return s;
  }
  function options(v){
   page.replaceChildren();
   const scale=select('Menüschrift',[100,110,120],n=>n+' %',v.scale);
   const volume=select('Lautstärke',[0,25,50,75,100],n=>n+' %',v.volume);
   const cap=select('Bildlimit',[30,60,120],n=>n+' FPS',v.cap);
   const quiet=select('Effekte',[0,1],n=>n?'Weniger Partikel, kein Beben':'Normal',+v.quiet);
   add(page,'h3','So steuerst du deinen Helden');
   const keys=Object.entries(actions).map(([k,name])=>[k,select(name,available,label,v.keys[k])]);
   add(page,'p','Pfeile, Shift, E und J bleiben zusätzlich verfügbar. Escape pausiert.');
   button(page,'Speichern',()=>{
    const next=validate({scale:+scale.value,volume:+volume.value,quiet:!!+quiet.value,cap:+cap.value,keys:Object.fromEntries(keys.map(([k,s])=>[k,s.value]))});
    localStorage.setItem(key,JSON.stringify(next));prefs=next;apply(next);message.textContent='Einstellungen gespeichert.';d.scrollTop=0;
   });
   button(page,'Standardwerte',()=>options(defaults()));
   add(page,'p','Controller · Linker Stick bewegt, rechter zielt. RT greift an, B weicht aus, RB startet Spezial, X die Technik, Y öffnet das Inventar. Start pausiert. Im Menü mit Steuerkreuz und A wählen, mit B zurück.');
  }
  if(!service)tab('Einstellungen',()=>options(prefs));
  const h=heroes.book?.active;
  if(service==='Builds'&&h){
   tab('Builds',()=>{
    const draw=()=>{
     page.replaceChildren();
     const current=heroes.book.active;
     current.sets.forEach((s,i)=>{
      const card=add(page,'article');
      add(card,'strong','Platz '+(i+1)+(s?' · '+trees[current.kind][s.build.path][0]:' · Frei'));
      if(s){
       for(const [j,n] of s.build.depth.entries())if(n)add(card,'p',trees[current.kind][j][1]+' '+n+'/4 · '+runes[s.build.runes[j]]);
       const absent=missing(current,s);
       add(card,'p',Object.entries(s.gear).map(([k,v])=>slots[k]+' · '+v.name).join(' / ')||'Ohne Ausrüstung');
       if(absent.length)add(card,'output','Im Rucksack fehlt · '+absent.join(', '));
       button(card,'Laden',()=>{heroes.book.loadout(i,'load');refresh();draw();message.textContent='Build geladen.'}).disabled=!!absent.length;
      }
      button(card,s?'Überschreiben':'Build speichern',()=>{
       if(s&&!confirm('Gespeicherten Build ersetzen?'))return;
       heroes.book.loadout(i,'save');draw();message.textContent='Build gespeichert.';
      });
     });
    };draw();
   });
  }
  if(service==='Training'&&h){
   tab('Training',()=>{
    add(page,'h3','Trainingspuppe · 15 Sekunden');
    add(page,'p','Automatische Angriffe, Spezial und erlernte Technik auf ein festes Ziel in Nahdistanz. Ausrüstung und Talente des aktiven Helden gelten. Keine Beute oder Erfahrung.');
    const result=add(page,'output');
    button(page,'Schaden messen',async b=>{
     b.disabled=true;
     try{
      const {measure}=await import('./practice.js');
      const v=measure(heroes.book.active);
      result.textContent=v.dps+' DPS · '+v.total+' Schaden · je 5 Sekunden '+v.intervals.join(' / ');
     }finally{b.disabled=false}
    });
   });
  }
  if(service==='Bestiarium')tab('Bestiarium',()=>{
   const stats=game.progress.statistics,query=add(page,'input'),list=add(page,'div');
   query.type='search';query.placeholder='Gegner suchen';
   const render=()=>{
    list.replaceChildren();
    for(const [id,name] of Object.entries(ENEMY_NAMES)){
     if(!name.toLowerCase().includes(query.value.toLowerCase()))continue;
     const n=stats.kills[id];add(list,'h3',name+' · '+(n||0));
     if(n)add(list,'p',id==='boss'?'Nach dem Angriff kontern · ab Selten':(['archer','scout','hexer','cultist'].includes(id)?'Quer zur Schussrichtung laufen':'Nach dem Ausholen ausweichen')+' · Gold und Beutechance');
    }
    for(const [name,n] of Object.entries(stats.bosses))if(name.toLowerCase().includes(query.value.toLowerCase()))add(list,'p',name+' × '+n);
   };query.oninput=render;render();
  });
  if(game.mode==='paused'){
   tab('Laufbericht',()=>{
    const damage=game.runStatistics?.damageDealt||0;
    add(page,'h3',Math.round(damage)+' Schaden · '+Math.round(damage/Math.max(1,game.time))+' DPS');
    add(page,'p','Durchschnitt über die bisherige Spielzeit einschließlich Laufwegen.');
    add(page,'h3','Letzte 30 Funde');
    for(const v of game.lootLog||[])add(page,'p',RARITIES[v.rarity].name+' · '+v.name+' · '+v.where);
   });
  }
  nav.firstElementChild.click();if(nav.children.length===1)nav.remove();d.showModal();
 };
}
