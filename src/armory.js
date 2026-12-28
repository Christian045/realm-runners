import {lore} from './relics.js?v=0.122.0';
import {RARITIES,itemStats,itemValue,describeStats} from './loot.js?v=0.122.0';
import {slots,tiers,traits,recipes,extras,format} from './workshop.js?v=0.122.0';
import {stages} from './economy.js?v=0.122.0';

export function armory(book,finish){
 const dialog=document.createElement('dialog');
 dialog.id='armory';
 dialog.setAttribute('aria-label','Werkbank und Ausrüstung');
 document.body.append(dialog);
 dialog.onclose=()=>{dialog.remove();finish()};
 dialog.onkeydown=e=>e.stopPropagation();
 const add=(parent,tag,text='')=>{
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 };
 const button=(parent,label,fn,disabled=false)=>{
  const b=add(parent,'button',label);b.disabled=disabled;
  b.onclick=()=>{try{fn()}catch(e){status.textContent=e.message}};
  return b;
 };
 const select=(parent,label,options,value)=>{
  const el=add(parent,'select');el.setAttribute('aria-label',label);
  for(const [id,name] of Object.entries(options))el.add(new Option(name,id));
  el.value=value;return el;
 };
 const rarity=Object.fromEntries(tiers.map(k=>[k,RARITIES[k].name]));
 const header=add(dialog,'header');
 button(header,'Schließen',()=>dialog.close());
 add(header,'strong','Werkbank & Ausrüstung');
 add(dialog,'small','Wähle einen Gegenstand. ✓ heißt angelegt. Ein Schloss schützt vor dem Verkauf.');
 const balance=add(dialog,'p'),filters=add(dialog,'nav');
 const source=select(filters,'Aufbewahrung',{bag:'Rucksack',stash:'Lager',worn:'Angelegt'},'bag');
 const slot=select(filters,'Platz',{'':'Alle Plätze',...slots},'');
 const tier=select(filters,'Seltenheit',{'':'Alle Seltenheiten',...rarity},'');
 const query=add(filters,'input');query.placeholder='Name, Set oder Effekt';query.type='search';
 const status=add(dialog,'output');status.setAttribute('role','status');
 const grid=add(dialog,'div'),list=add(grid,'nav'),detail=add(grid,'article');
 const prefs=add(dialog,'details');
 add(prefs,'summary','Bossbeute und Bodenfilter');
 add(prefs,'p','Bossbeute bevorzugt den gewählten Platz. Der Bodenfilter blendet niedrigere Stufen aus. Du sammelst sie weiterhin ein.');
 const target=select(add(prefs,'label','Boss '),'Bossziel',{'':'Zufall',...slots},book.active.target||'');
 const threshold=select(add(prefs,'label',' Sichtbar ab '),'Sichtbar ab',rarity,book.active.threshold||'common');
 button(prefs,'Übernehmen',()=>{book.filters(target.value,threshold.value);status.textContent='Beutefilter gespeichert.'});
 let selected,recipe;
 function render(message=''){
  status.textContent=message;
  const h=book.active,{town:t,stash}=book.state,stored=source.value==='stash';
  balance.textContent='Gold '+t.gold+' · Eisen '+t.iron+' · Splitter '+h.shards+'   |   Rucksack '+h.bag.length+'/18 · Lager '+stash.length+'/60';
  const equipped=i=>h.equipped[i.slot]===i.id;
  const entries=(stored?stash:h.bag).filter(i=>(source.value!=='worn'||equipped(i))&&
   (!slot.value||i.slot===slot.value)&&(!tier.value||tier.value===i.rarity)&&
   [i.name,extras(i),describeStats(i)].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))
   .sort((a,b)=>tiers.indexOf(b.rarity)-tiers.indexOf(a.rarity)||b.level-a.level);
  list.replaceChildren();detail.replaceChildren();
  const i=entries.find(x=>x.id===selected)||entries[0];
  if(!i){add(detail,'p','Keine passenden Gegenstände.');return}
  selected=i.id;
  for(const x of entries){
   const b=button(list,(equipped(x)?'✓ ':'')+(x.locked?'🔒 ':'')+x.name+' · '+x.level,()=>{selected=x.id;recipe=null;render()});
   b.style.color=RARITIES[x.rarity].color;b.setAttribute('aria-pressed',String(x===i));
  }
  add(detail,'h3',i.name).style.color=RARITIES[i.rarity].color;
  add(detail,'small',slots[i.slot]+' · '+rarity[i.rarity]+' · Stufe '+i.level+' · Qualität '+(i.quality||0));
  add(detail,'p',describeStats(i));if(extras(i))add(detail,'p',extras(i));
  const kit=Object.fromEntries(Object.entries(h.equipped).map(([k,id])=>[k,h.bag.find(v=>v.id===id)]));
  if(lore(i,kit))add(detail,'p',lore(i,kit));
  const worn=equipped(i),old=h.bag.find(x=>x.id===h.equipped[i.slot]);
  if(!worn){
   if(old)add(detail,'p','Angelegt · '+old.name+' · '+describeStats(old)+' · '+lore(old,kit));
   const before=itemStats(old);
   const diff=Object.entries(itemStats(i)).filter(([k,v])=>v!==before[k]).map(([k,v])=>
    (v>before[k]?'+':'')+format(k,v-before[k])+' '+traits[k][0]);
   add(detail,'p','Gegenüber '+(old?.name||'freiem Platz')+' · '+(diff.join(' · ')||'gleiche Werte'));
  }
  const action=id=>{book.work(i.id,id,i.revision||0);render('Gespeichert · '+i.name)};
  if(!worn)button(detail,stored?'Entnehmen':'Einlagern',()=>{book.transfer(i.id,stored);render('Übertragen · '+i.name)});
  if(stored)return;
  button(detail,worn?'Ablegen':'Anlegen',()=>action(worn?'remove':'equip'));
  button(detail,i.locked?'Entsperren':'Sperren',()=>action('lock'));
  if(i.locked)return;
  const v=itemValue(i);
  if(!worn)for(const [id,label] of [['sell','Verkaufen · '+v.gold+' Gold'],['break','Zerlegen · '+v.shards+' Splitter']])
   button(detail,label,()=>{if(confirm(i.name+' – '+label+'?'))action(id)});
  if(!t.forge){add(detail,'p','Baue die Schmiede für Rezepte.');return}
  const options=recipes(i);if(!options.length)return;
  add(detail,'h4','Handwerk · '+stages[t.stage]);
  const choice=select(detail,'Rezept',Object.fromEntries(options.map(r=>[r.id,r.label])),options.find(r=>r.id===recipe)?.id||options[0].id);
  const preview=add(detail,'p');
  const craft=button(detail,'Herstellen',()=>action(choice.value));
  choice.onchange=()=>{
   recipe=choice.value;
   const r=options.find(x=>x.id===recipe);
   preview.textContent=r.label+' · '+'Gold '+t.gold+'/'+r.gold+' · Eisen '+t.iron+'/'+r.iron+' · Splitter '+h.shards+'/'+r.shards;
   const missing=t.stage<r.stage?'Ab '+stages[r.stage]:[[r.gold-t.gold,'Gold'],[r.iron-t.iron,'Eisen'],[r.shards-h.shards,'Splitter']].filter(([n])=>n>0).map(([n,k])=>n+' '+k+' fehlen').join(' · ');
   craft.disabled=!!missing;craft.textContent=missing||'Herstellen';
  };
  choice.onchange();
 }
 for(const field of [source,slot,tier,query])field.oninput=()=>render();
 render();dialog.showModal();
}
