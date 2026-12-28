import {regions} from './campaign.js?v=0.122.0';
import {goals,tasks,modifiers,works,payout,rewardText} from './endgame.js?v=0.122.0';
import {CLASSES} from './data.js';
import {ENEMY_NAMES} from './statistics.js';

export function riftMenu({t,h,line,button,start,construct}){
 const a=t.rifts;
 line('Dimensionsportal · '+a.fame+' Ruhm','h3');
 const select=(name,labels,initial=0)=>{
  const label=line(name+' ','label'),s=document.createElement('select');
  labels.forEach((v,i)=>s.add(new Option(v,i)));
  s.selectedIndex=initial;label.append(s);
  return s;
 };
 const region=select('Region',regions.map(r=>r.name));
 const goal=select('Ziel',goals);
 const rank=select('Rang',Array.from({length:a.rank},(_,i)=>String(i+1)),a.rank-1);
 const first=select('Widerstand',['Standard',modifiers[0][0],modifiers[1][0]]);
 const second=select('Offensive',['Standard',modifiers[2][0],modifiers[3][0]]);
 const reward=select('Prämie',['Regionaler Rohstoff','Eisen']);
 const task=line(''),risk=line(''),prize=line('');
 prize.style.color='#ffd78c';
 const read=()=>({region:+region.value,goal:+goal.value,rank:+rank.value+1,
  mods:[+first.value-1,+second.value?+second.value+1:-1].filter(i=>i>=0),reward:+reward.value});
 const launch=button('Rangportal öffnen',()=>start(read()));
 function preview(){
  const q=read(),r=regions[q.region];
  task.textContent=tasks[q.goal]+' · '+(q.goal===0?r.boss:r.name);
  risk.textContent='Rangbonus der Gegner · +'+7*(q.rank-1)+' % LP und +'+2.5*(q.rank-1)+' % Schaden. Gewählte Modifikatoren kommen hinzu.';
  try{
   prize.textContent='Am Ziel '+payout(q).bonus+' zusätzliche Funde ab Selten · bei Rückkehr '+rewardText(q,a.works);
   launch.disabled=false;
  }catch(e){prize.textContent=e.message;launch.disabled=true}
 }
 for(const s of [region,goal,rank,first,second,reward])s.onchange=preview;
 preview();
 line('Kein Zeitlimit. Siege im höchsten Rang öffnen den nächsten bis Rang 12. Niederlagen beschädigen keine Gebäude.');
 line('Stadtviertel und Monumente','h3');
 works.forEach(([name,cost,desc],i)=>{
  if(a.works.includes(i))line('✓ '+name+' · '+desc);
  else button(name+' · '+cost+' Ruhm · '+desc,()=>construct(i)).disabled=a.fame<cost;
 });
 line('Ruhmeshalle · '+a.wins+' Siege','h3');
 line(goals.map((v,i)=>v+' '+a.goals[i]).join(' · '));
 const section=name=>{
  const d=line('','details'),title=document.createElement('summary');title.textContent=name;d.append(title);
  return str=>{const p=document.createElement('p');p.textContent=str;d.append(p)};
 };
 const records=section('Regionen, Rettungen und Baupläne');
 for(const r of regions)records(r.name+' · '+r.boss+' · Bestwert '+a.best[r.id]+' · '+r.npc+' · '+r.plan+(t.atlas.built.includes(r.id)?' ✓':' offen')+(t.atlas.quests.includes(r.id)?' · '+r.quest+' ✓':''));
 const stats=h.progress.statistics,beasts=section('Bestiarium · '+h.name);
 for(const [id,n] of Object.entries(stats.kills))if(n)beasts(ENEMY_NAMES[id]+' × '+n+' · '+(id==='boss'?'Nach dem Angriff kontern · ab Selten': ['archer','hexer','scout'].includes(id)?'Seitlich ausweichen · Gold, Beutechance':'Abstand halten · Gold, Beutechance'));
 const log=section('Chronik · letzte 30 Abschlüsse');
 if(!a.log.length)log('Noch keine Einträge.');
 for(const v of a.log)log((v.win?'Sieg':'Niederlage')+' · '+CLASSES[v.kind].name+' · '+regions[v.region].name+' · '+goals[v.goal]+' R'+v.rank+' · '+v.seconds+' s · '+v.drops+' Funde, davon '+v.legendary+' ab Legendär · '+v.fame+' Ruhm · '+v.iron+' Eisen · '+v.stock+' '+regions[v.region].material);
}
