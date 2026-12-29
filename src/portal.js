import {instructions} from './quest-guide.js?v=0.125.0';
import {sideGoals,timeLabel,acts,modes,enemyLabels,legOf} from './odyssey.js?v=0.125.0';
import {weaponName,relics} from './relics.js?v=0.122.0';
import {regions,costs} from './campaign.js?v=0.124.0';
import {chapter} from './chapters.js?v=0.125.0';
import {slots} from './workshop.js?v=0.122.0';

export function portal({card,t,h,line,button,select,start,build,tab}){
 const a=t.atlas,guide=a.replay==null?null:Math.floor(a.replay/3);
 const i=tab.region,r=regions[i];
 const cleared=i<a.progress,locked=i>a.progress;
 const step=tab.step??(i===guide?a.replay%3:cleared?2:locked?0:a.step),mode=cleared?(tab.mode??0):0,leg=legOf(a,i,step),m=chapter(i,step,leg,mode);
 card.className='atlas';
 card.style.setProperty('--tint',r.color);
 if(locked){
  line('Versiegelt · Schließe zuerst Akt '+i+' ab.','b');
  line('Wächter · '+r.boss+' · Beute · '+weaponName(i,h.kind));
  return;
 }
 line((i===guide?'Neue Reise':cleared?'Befreit':'Geschichte')+' · Akt '+(i+1)+' · Kapitel '+(step+1)+' / 3','b');
 line(timeLabel(a),'small');
 if(cleared){
  const tabs=line('','nav');
  for(let n=0;n<3;n++){
   const b=button((n+1)+' · '+chapter(i,n).title,()=>select({region:i,step:n,mode}));
   b.setAttribute('aria-pressed',n===step);tabs.append(b);
  }
 }else line(m.title,'h3');
 const act=acts[i];
 const banner=line('','div');banner.className='vista v'+i;
 const title=document.createElement('strong');title.textContent='Akt '+(i+1)+' · '+(m.zone||m.place)+' · Etappe '+(leg+1)+'/6';banner.append(title);
 line(m.story);
 line(m.targets?m.goal:instructions[m.kind]+' Sichere '+m.need+' Räume.','b');
 if(m.targets)line(m.n?'Wähle deine Route. Die Rauten zeigen offene Ziele. Am Feuer kannst du weiterreisen.':'Die goldene Spur hilft dir beim Einstieg. Nach Borins Rettung kannst du am Feuer weiterreisen.');
 else line('Wähle die Reihenfolge der markierten Ziele selbst. Das lila Tor bringt dich zurück.');
 const info=line('','details');
 info.append(line('Gegner, Beute und Schwierigkeit','summary'));
 const detail=(...args)=>{const el=line(...args);info.append(el);return el};
 detail('★ Schatzwache für extra Beute · + Heilquelle für Leben');
 if(!m.targets)detail(m.goal+' · '+m.size+' Räume');
 detail('Gegner · '+(i?enemyLabels[i]:'Wölfe · Pilze · Brecher')+' · '+act.warden+' · '+r.boss);
 if(!cleared)line('Geschichte · Besiege '+r.boss+', um die höheren Schwierigkeiten dieser Welt freizuschalten.','b');
 const choices=cleared?line('','nav'):null;
 if(cleared)for(const [j,v] of modes.entries()){
  const b=button(v.name,()=>select({region:i,step,mode:j,choice:tab.choice}));
  b.setAttribute('aria-pressed',mode===j);choices.append(b);
 }
 detail('Schwierigkeit · '+Math.round(modes[mode].hp*100)+' % LP · '+Math.round(modes[mode].damage*100)+' % Schaden'+(mode===2?' · +1 Beutestufe bis Stufe 11':''));
 detail((m.targets?'Abschluss · ':'Rückportal · ')+m.gold+' Gold + bis zu 22 Münzen'+(leg===5?' · '+(step===2?2:1)+' × '+r.material:'')+' · 3 Holz, 2 Stein und 1 Eisen je gesichertem Ort');
 if(m.kind!=='boss')detail('Etappenbeute ab Selten · '+r.material+' · '+relics[i].bonus);
 detail('Boss · '+(slots[h.target]||m.slot)+' ab Selten · 20,5 % Legendär · 1,5 % Mythisch');
 detail('Zusätzlich beim Boss · '+weaponName(i,h.kind)+' · '+relics[i].power,'b').className='myth';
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
  const b=button((i?r.name:'Wald')+' betreten',()=>start(i,step,leg,mode,choice));b.className='embark';b.disabled=step===2&&choice==null;
  if(t.meal)line('Eintopf eingepackt · +15 LP');
 detail(r.boss+' · '+(cleared?r.story:'Rettung · '+r.npc));
 if(!cleared)return;
 line((a.built.includes(i)?'✓ ':'')+r.plan+' · '+r.bonus+' auf Portalreisen','b');
 if(!a.built.includes(i)){
  const price=costs(i);
  line(price.map((n,j)=>regions[j].material+' '+a.stock[j]+'/'+n).join(' · '));
  if(cleared)button(r.plan+' bauen',()=>build(i)).disabled=price.some((n,j)=>a.stock[j]<n);
 }
}
