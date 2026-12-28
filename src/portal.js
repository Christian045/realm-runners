import {regions,costs} from './campaign.js';
import {chapter} from './chapters.js';
import {slots} from './workshop.js';

export function portal({card,t,h,line,button,select,start,build,rank,replay,tab}){
 const a=t.atlas,guide=a.replay==null?null:Math.floor(a.replay/3);
 const i=tab.region??guide??Math.min(5,a.progress),r=regions[i];
 const cleared=i<a.progress,locked=i>a.progress;
 const step=tab.step??(i===guide?a.replay%3:cleared?2:locked?0:a.step),m=chapter(i,step);
 card.className='atlas';
 card.style.setProperty('--tint',r.color);
 if(guide!==null)line('Neue Reise · Kapitel '+(a.replay+1)+'/18 · '+regions[guide].name+' · '+chapter(guide,a.replay%3).title,'b');
 else line('Chronik des Bruchs  ·  '+(3*a.progress+a.step)+' / 18 Kapitel  ·  '+a.progress+' / 6 Fragmente');
 const grid=line('','div');grid.className='worlds';
 for(const world of regions){
  const j=world.id;
  const b=button(world.name,()=>select({region:j}));grid.append(b);
  b.style.setProperty('--world',world.color);b.setAttribute('aria-pressed',j===i);
  const mark=document.createElement('small');
  mark.textContent=j===guide?'◆ Reiseziel':j<a.progress?'✓ Befreit':j===a.progress?'Kapitel '+(a.step+1)+'/3':'Gesperrt';
  b.append(mark);
 }
 const tabs=line('','nav');
 for(let n=0;n<3;n++){
  const b=button((cleared||i===a.progress&&n<a.step?'✓ ':'')+(n+1)+' · '+chapter(i,n).title,()=>select({region:i,step:n}));
  b.setAttribute('aria-pressed',n===step);tabs.append(b);
 }
 line(m.story);
 line(m.goal+' · '+m.size+' Räume','b');
 line('Rückportal · '+m.gold+' Gold + bis zu 45 gesammelte Goldmünzen · '+(step===2?2:1)+' × '+r.material);
 line(step===2?'Bossbeute · '+(slots[h.target]||m.slot)+' ab Selten · 20,5 % Legendär · 1,5 % Mythisch':
  'Kapitelbeute · Automatisch ab Selten ins Gepäck'+(step===1?' · '+r.quest+' für den Abschluss':''));
 if(i===0&&step===0&&!t.smith)line('Rette Borin · 20 Holz, 12 Stein und 9 Eisen für die Schmiede.');
 if(locked)line('Öffnet nach dem Sieg über '+regions[i-1].boss+'.','b');
 else if(!cleared&&step!==a.step)line('Aktuell · '+chapter(i,a.step).title,'b');
 else{
  const b=button((i?r.name:'Wald')+' betreten',()=>start(i,step));b.className='embark';
  if(t.meal)line('Eintopf eingepackt · +15 LP');
 }
 if(a.progress===6){
  button('Dimensionsportal & Ruhmeshalle',rank);
  if(guide===null)button('Chronik neu spielen · Fortschritt behalten',replay);
 }
 line(r.boss+' · '+(cleared?r.story:'Rettung · '+r.npc));
 line((a.built.includes(i)?'✓ ':'')+r.plan+' · '+r.bonus+' auf Portalreisen','b');
 if(!a.built.includes(i)){
  const price=costs(i);
  line(price.map((n,j)=>regions[j].material+' '+a.stock[j]+'/'+n).join(' · '));
  if(cleared)button(r.plan+' bauen',()=>build(i)).disabled=price.some((n,j)=>a.stock[j]<n);
 }
}
