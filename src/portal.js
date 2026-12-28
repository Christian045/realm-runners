import {sideGoals,timeLabel,acts,modes,enemyLabels,legOf} from './odyssey.js';
import {weaponName,relics} from './relics.js';
import {regions,costs} from './campaign.js';
import {chapter} from './chapters.js?v=0.120.0';
import {slots} from './workshop.js?v=0.120.0';

export function portal({card,t,h,line,button,select,start,build,rank,replay,tab}){
 const a=t.atlas,guide=a.replay==null?null:Math.floor(a.replay/3);
 const i=tab.region??guide??Math.min(5,a.progress),r=regions[i];
 const cleared=i<a.progress,locked=i>a.progress;
 const step=tab.step??(i===guide?a.replay%3:cleared?2:locked?0:a.step),mode=tab.mode??1,leg=legOf(a,i,step),m=chapter(i,step,leg,mode);
 card.className='atlas';
 card.style.setProperty('--tint',r.color);
 if(guide!==null)line('Neue Reise · Kapitel '+(a.replay+1)+'/18 · '+regions[guide].name+' · '+chapter(guide,a.replay%3).title,'b');
 else line('Chronik des Bruchs  ·  '+(3*a.progress+a.step)+' / 18 Kapitel  ·  '+a.progress+' / 6 Fragmente');
 line(timeLabel(a),'small');
 const grid=line('','div');grid.className='worlds';
 for(const world of regions){
  const j=world.id;
  const b=button(world.name,()=>select({region:j,mode}));grid.append(b);
  b.style.setProperty('--world',world.color);b.setAttribute('aria-pressed',j===i);
  const mark=document.createElement('small');
  mark.textContent=j===guide?'◆ Reiseziel':j<a.progress?'✓ Befreit':j===a.progress?'Kapitel '+(a.step+1)+'/3':'Gesperrt';
  b.append(mark);
 }
 const tabs=line('','nav');
 for(let n=0;n<3;n++){
  const b=button((cleared||i===a.progress&&n<a.step?'✓ ':'')+(n+1)+' · '+chapter(i,n).title,()=>select({region:i,step:n,mode}));
  b.setAttribute('aria-pressed',n===step);tabs.append(b);
 }
 const act=acts[i];
 const banner=line('','div');banner.className='vista v'+i;
 const title=document.createElement('strong');title.textContent='Akt '+(i+1)+' · '+m.place+' · Etappe '+(leg+1)+'/6';banner.append(title);
 line(m.story);line(m.goal+' · '+m.size+' Räume','b');
 line('Gegner · '+enemyLabels[i]+' · '+act.warden+' · '+r.boss);
 const choices=line('','nav');
 for(const [j,v] of modes.entries()){
  const b=button(v.name,()=>select({region:i,step,mode:j,choice:tab.choice}));
  b.setAttribute('aria-pressed',mode===j);choices.append(b);
 }
 line('Schwierigkeit · '+Math.round(modes[mode].hp*100)+' % LP · '+Math.round(modes[mode].damage*100)+' % Schaden'+(mode===2?' · +1 Beutestufe bis Stufe 11':''));
 line('Rückportal · '+m.gold+' Gold + bis zu 22 Münzen'+(leg===5?' · '+(step===2?2:1)+' × '+r.material:'')+' · 3 Holz, 2 Stein und 1 Eisen je Raum');
 if(m.kind!=='boss')line('Etappenbeute ab Selten · '+r.material+' · '+relics[i].bonus);
 line('Boss · '+(slots[h.target]||m.slot)+' ab Selten · 20,5 % Legendär · 1,5 % Mythisch');
 line('Zusätzlich beim Boss · '+weaponName(i,h.kind)+' · '+relics[i].power,'b').className='myth';
 if(a.errands[i]===2)line('Belohnung im Reisetagebuch abholen.');
 if(a.errands[i]===1)line('Nebenquest · '+act.side+' · '+sideGoals[i]);
 if(i===0&&step===0&&!t.smith)line('Borin bringt 20 Holz, 12 Stein und 9 Eisen für die Schmiede mit.');
 const choice=a.choices[i]??tab.choice;
 if(!locked&&step===2&&(cleared||a.step===2)&&a.choices[i]===null){
  line(act.question+' Deine Wahl gilt ab Reisebeginn dauerhaft in dieser Region.','h3');
  for(const [j,txt] of [act.shield+' · +6 LP',act.yieldName+' · +2 Eisen je Sieg'].entries()){
   const b=button(txt,()=>select({region:i,step,mode,choice:j}));b.dataset.choice=j;b.setAttribute('aria-pressed',choice===j);
  }
 }
 if(a.choices[i]!=null)line('Bündnis · '+(a.choices[i]?act.yieldName+' · +2 Eisen':act.shield+' · +6 LP'));
 if(locked)line('Öffnet nach dem Sieg über '+regions[i-1].boss+'.','b');
 else if(!cleared&&step!==a.step)line('Aktuell · '+chapter(i,a.step).title,'b');
 else{
  const b=button((i?r.name:'Wald')+' betreten',()=>start(i,step,leg,mode,choice));b.className='embark';b.disabled=step===2&&choice==null;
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
