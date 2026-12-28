import {atelier,appearance} from './atelier.js';
import {blank} from './discipline.js';
import {roster,KEY,level,restoreGear} from './characters.js?v=0.107.0';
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
 let book,leaving=false;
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
  if(!book)return;
  const state=book.state;
  dialog.innerHTML=`<header><h2>Meine Helden</h2><button aria-label="Schließen">×</button></header>
   <p>Gemeinsames Gold · ${state.town.gold} ◆</p><div id="slots"></div>
   <form><h3>Neuer Held</h3><div id="archetypes"></div>
   <div class="nameRow"><input required maxlength="24" placeholder="Name" aria-label="Heldenname" autocomplete="off"><button type="submit">Erstellen</button></div></form>
   <output role="alert"></output><details><summary>Spielstände verwalten</summary></details>`;
  dialog.querySelector('header button').onclick=()=>dialog.close();
  const add=(parent,label,fn)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;
  };
  const names=k=>k==='warrior'?'Kreuzritter':CLASSES[k].name;
  const form=dialog.querySelector('form');
  const classes=dialog.querySelector('#archetypes');
  Object.keys(CLASSES).forEach((k,i)=>{
   const b=add(classes,names(k),()=>{
    kind=k;for(const btn of classes.children)btn.setAttribute('aria-pressed',String(btn===b));
   });
   b.insertAdjacentHTML('afterbegin','<i class="face" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></i>');
   b.setAttribute('aria-pressed',String(k===kind));
  });
  const outfit=blank(),options=document.createElement('div');options.className='outfit';form.querySelector('.nameRow').before(options);appearance(options,outfit);
  form.onsubmit=e=>{e.preventDefault();change(()=>book.create(form.querySelector('input').value,kind,null,outfit))};
  const slots=dialog.querySelector('#slots');
  for(const h of state.heroes){
   const row=document.createElement('div');row.className='nameRow';slots.append(row);
   const pick=add(row,h.name+' · '+names(h.kind)+' · Stufe '+level(h),()=>change(()=>book.select(h.id)));
   pick.disabled=h.id===state.active;
   add(row,'Umbenennen',()=>{const name=prompt('Neuer Name',h.name);if(name)change(()=>book.rename(h.id,name))});
   add(row,'Löschen',()=>{if(confirm(h.name+' samt persönlicher Ausrüstung löschen?'))change(()=>book.remove(h.id))});
  }
  if(hero){
   add(slots,'Zum klassischen Spielstand',()=>change(()=>book.select(null)));
   const stash=document.createElement('details');slots.append(stash);
   stash.innerHTML='<summary>Lager · '+state.stash.length+'/60</summary><p>Nur abgelegte Ausrüstung kann eingelagert werden.</p>';
   for(const item of book.active.bag)if(!Object.values(book.active.equipped).includes(item.id))add(stash,'Einlagern · '+item.name,()=>change(()=>book.transfer(item.id,false)));
   for(const item of state.stash)add(stash,'Entnehmen · '+item.name,()=>change(()=>book.transfer(item.id,true)));
  }
  const admin=dialog.querySelector(':scope > details');
  if(!state.imported&&localStorage.getItem('realm-runners-roguelite-v1'))add(admin,'Klassischen Fortschritt kopieren',()=>change(()=>{
   const old=loadProgress();book.create('Veteran',old.selectedClass,old);
  }));
  add(admin,'Exportieren',()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.download='Dungeon-Reborn.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  const file=document.createElement('input');file.type='file';file.accept='.json';file.hidden=true;admin.append(file);
  add(admin,'Importieren',()=>file.click());
  file.onchange=async()=>{
   const f=file.files[0];if(!f||!confirm('Alle Helden und das Lager aus der Datei wiederherstellen?'))return;
   if(f.size>2000000){dialog.querySelector('output').textContent='Datei zu groß';return}
   const data=await f.text();change(()=>book.restore(data));
  };
  if(book.backup())add(admin,'Sicherung laden',()=>{if(confirm('Vorherigen Speicherstand laden?'))change(()=>book.restore(book.backup()))});
  dialog.showModal();
 }
 return {book,progress,hero,open,mount(panel,kind,renderer){
  if(!book)return;
  const btn=document.createElement('button');btn.id='heroSlots';
  btn.textContent=hero?'Held wechseln':book.state.heroes.length?'Helden laden oder erstellen':'Helden erstellen';
  if(!hero)btn.className='primary';
  btn.onclick=()=>open(kind);panel.querySelector('.account108').append(btn);
  if(hero){
   const edit=document.createElement('button');edit.id='editBuild';edit.textContent='Held anpassen';
   edit.onclick=()=>atelier(renderer,book.active,b=>{book.customize(b);leaving=true;location.reload()});
   btn.before(edit);renderer.heroStyle=book.active.build;
  }
 }};
}
