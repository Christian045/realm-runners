import {accountPanel} from './accounts.js';
import {labSample,LAB_DIRECTIONS} from './animation-lab.js?v=0.127.0';
import {appearance} from './atelier.js';
import {blank,trees} from './discipline.js';
import {roster,KEY,level,restoreGear} from './characters.js?v=0.122.0';
import {CLASSES} from './data.js';
import {loadProgress} from './progression.js';

export function heroMenu(){
 const dialog=document.createElement('dialog');
 dialog.id='heroBook';
 dialog.setAttribute('aria-label','Meine Helden');
 document.body.append(dialog);
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 const warning=document.createElement('div');
 warning.setAttribute('role','alert');warning.id='heroWarning';document.body.append(warning);
 let book,view,leaving=false;
 try{book=roster(localStorage)}catch{
  warning.textContent='Helden nicht lesbar. Alter Spielstand bleibt erhalten.';
  warning.onclick=()=>{
   if(confirm('Letzte Sicherung wiederherstellen? Defekte Daten werden separat gesichert.')){
    try{
     const backup=localStorage.getItem(KEY+'.backup');
     roster({getItem:()=>backup||'invalid'});
     localStorage.setItem(KEY+'.damaged',localStorage.getItem(KEY));
     localStorage.setItem(KEY,backup);location.reload();
    }catch{warning.textContent='Keine lesbare Sicherung verfügbar.'}
   }
  };
 }
 const hero=book?.active;
 const progress=hero?.progress||loadProgress();
 if(hero){
  progress.gold=book.state.town.gold;
  progress.persist=(player,reward)=>{
   if(leaving)return false;
   try{book.save(progress,player,reward);warning.textContent='';return true}
   catch(e){warning.textContent='Speichern fehlgeschlagen · '+e.message;return false}
  };
  progress.deposit=item=>{try{book.deposit(item);return true}catch(e){warning.textContent=e.message;return false}};
  progress.restore=player=>restoreGear(player,book.active);
 }
 function change(fn){
  try{fn();leaving=true;location.reload()}
  catch(e){dialog.querySelector('output').textContent=e.message}
 }
 function open(kind){
  if(!book||!view)return;
  const state=book.state;
  const names=k=>k==='warrior'?'Kreuzritter':CLASSES[k].name;
  dialog.innerHTML=`<header><h2>Charakterauswahl</h2><button aria-label="Schließen">×</button></header>
   <div class="select109">
    <div class="look109"><canvas width="160" height="132"></canvas><h3></h3><div class="bio109"></div><button id="rotate109">Drehen</button></div>
    <div class="choices109">
     <div id="roster109"><div id="slots"></div><button id="choose109">Held auswählen</button>
     <button id="new109">Neuen Helden erstellen</button></div>
     <form hidden><h3>Klasse wählen</h3><div id="archetypes"></div>
      <div class="nameRow"><input required maxlength="24" placeholder="Name" aria-label="Heldenname" autocomplete="off"><button type="submit">Erstellen</button></div>
     </form>
    </div>
   </div><output role="alert"></output><details><summary>Spielstände und Geräte</summary></details>`;
  const find=s=>dialog.querySelector(s);
  find('header button').onclick=()=>dialog.close();
  const add=(parent,label,fn)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;
  };
  const form=find('form'),classes=find('#archetypes'),slots=find('#slots'),list=find('#roster109');
  const admin=find(':scope > details'),canvas=find('canvas'),painter=Object.create(view);
  painter.ctx=canvas.getContext('2d');painter.ctx.imageSmoothingEnabled=false;
  const outfit=blank(),options=document.createElement('div');
  options.className='outfit';form.querySelector('.nameRow').before(options);appearance(options,outfit);
  let current=book.active||state.heroes[0],angle=4,model,weapon;
  const original=view.selectedHero;const companion=view.companions.kind;
  function refresh(){
   const h=form.hidden?current:null;
   model=h?.kind||kind;
   painter.selectHero(model);
   weapon=h?.bag.find(i=>i.id===h.equipped.weapon);
   find('.look109 h3').textContent=h?.name||names(kind);
   const desc=find('.bio109');desc.replaceChildren();
   const info=str=>{const el=document.createElement('div');el.textContent=str;desc.append(el)};
   if(h){
    info(names(model)+' · Stufe '+level(h));
    info(h.build.depth[h.build.path]?trees[model][h.build.path][0]+' · '+trees[model][h.build.path][1]:'Noch kein Talentpfad');
    info(weapon?.name||'Keine Waffe angelegt');
    info(h.progress.runs+' Läufe · '+h.progress.bossKills+' Bosse');
    find('#choose109').textContent=h.id===state.active?'Zurück mit '+h.name:'Mit '+h.name+' spielen';
   }else{
    info(CLASSES[kind].subtitle);info('Spezial · '+CLASSES[kind].ability);
    info(trees[kind].map(v=>v[0]).join(' · '));
   }
   for(const b of slots.children)b.setAttribute('aria-pressed',String(b.dataset.id===h?.id));
   for(const b of classes.children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
  }
  function frame(now){
   if(!dialog.open||!canvas.isConnected)return;
   const time=painter.reducedMotion?0:now/1000;
   const {player}=labSample(model,'idle',LAB_DIRECTIONS[angle],time%2/2,false,weapon?.baseId);
   Object.assign(player,{x:80,y:108,radius:14,build:form.hidden?current.build:outfit});
   painter.ctx.clearRect(0,0,160,132);painter.player(player,time);requestAnimationFrame(frame);
  }
  find('#rotate109').onclick=()=>angle=(angle+1)%8;
  const portrait=k=>{
   const i=Object.keys(CLASSES).indexOf(k),icon=document.createElement('i');icon.className='face';
   icon.style.backgroundPosition=i%3*50+'% '+Math.floor(i/3)*100+'%';return icon;
  };
  for(const k of Object.keys(CLASSES)){
   const b=add(classes,names(k),()=>{kind=k;refresh()});b.dataset.kind=k;b.prepend(portrait(k));
  }
  for(const h of state.heroes){
   const b=add(slots,'',()=>{current=h;refresh()});b.dataset.id=h.id;
   const label=document.createElement('span'),sub=document.createElement('small');
   label.textContent=h.name;sub.textContent=names(h.kind)+' · Stufe '+level(h)+(h.id===state.active?' · Aktiv':'');
   label.append(sub);b.append(portrait(h.kind),label);
  }
  find('#choose109').onclick=()=>current.id===state.active?dialog.close():change(()=>book.select(current.id));
  const create=()=>{list.hidden=true;form.hidden=false;refresh()};
  find('#new109').onclick=create;
  if(current)add(form,'Zur Charakterauswahl',()=>{form.hidden=true;list.hidden=false;refresh()});
  form.onsubmit=e=>{e.preventDefault();change(()=>book.create(form.querySelector('input').value,kind,null,outfit))};
  if(current){
   const selected=document.createElement('div');admin.append(selected);
   const note=document.createElement('p');selected.append(note);
   admin.ontoggle=()=>{if(admin.open)note.textContent='Gemeinsames Gold · '+state.town.gold+' ◆'};
   add(selected,'Held umbenennen',()=>{
    const name=prompt('Neuer Name für '+current.name,current.name);
    if(name)change(()=>book.rename(current.id,name));
   });
   add(selected,'Held löschen',()=>{
    if(confirm(current.name+' samt persönlicher Ausrüstung löschen?'))change(()=>book.remove(current.id));
   });
  }
  if(hero)add(admin,'Zum klassischen Spielstand',()=>change(()=>book.select(null)));
  if(current)refresh();else create();
  dialog.onclose=()=>{view.selectHero(original);if(original==='summoner'&&companion)view.selectCompanion(companion)};
  if(!state.imported&&localStorage.getItem('realm-runners-roguelite-v1'))add(admin,'Klassischen Fortschritt kopieren',()=>change(()=>{
   const old=loadProgress();book.create('Veteran',old.selectedClass,old);
  }));
  accountPanel(admin,book,data=>change(()=>book.restore(data)));
  add(admin,'Spielstand als Datei speichern',()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.download='Dungeon-Reborn.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  const file=document.createElement('input');file.type='file';file.accept='.json';file.hidden=true;admin.append(file);
  add(admin,'Datei laden',()=>file.click());
  file.onchange=async()=>{
   const f=file.files[0];if(!f||!confirm('Alle Helden und das Lager aus der Datei wiederherstellen?'))return;
   if(f.size>2000000){dialog.querySelector('output').textContent='Datei zu groß';return}
   const data=await f.text();change(()=>book.restore(data));
  };
  if(book.backup())add(admin,'Sicherung laden',()=>{if(confirm('Vorherigen Speicherstand laden?'))change(()=>book.restore(book.backup()))});
  dialog.addEventListener('close',()=>admin.replaceChildren(),{once:true});
  dialog.showModal();requestAnimationFrame(frame);
 }
 return {book,progress,hero,open,mount(panel,kind,renderer){
  if(!book)return;
  view=renderer;
  const btn=document.createElement('button');btn.id='heroSlots';
  btn.textContent=hero?'Helden und Spielstände':book.state.heroes.length?'Helden laden oder erstellen':'Helden erstellen';
  if(!hero)btn.className='primary';
  btn.onclick=()=>open(kind);panel.querySelector('.account108').append(btn);
  if(hero)renderer.heroStyle=book.active.build;
 }};
}
