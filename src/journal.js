import {nextQuest,lesson,instructions} from './quest-guide.js?v=0.125.0';
import {sideGoals,timeLabel,acts,legOf} from './odyssey.js?v=0.125.0';
import {regions} from './campaign.js?v=0.124.0';
import {chapter} from './chapters.js?v=0.125.0';
import {names,plans,rate} from './economy.js?v=0.122.0';
export const grants=[
 ['Lichtung des Lebens','Wunschbrunnen','+2 LP'],
 ['Leuchtfeuer','Leuchtturm','+3 Tempo'],
 ['Gildenarsenal','Bauhütte','+1 Schaden']
];
export function journal(s,t,line,button,command,show,h){
 const a=t.atlas,focus=a.replay??Math.min(17,a.progress*3+a.step),i=Math.floor(focus/3),step=focus%3;
 const m=chapter(i,step,legOf(a,i,step));
 if(s.id==='homes'){
  line(t.jobs.length+' Bewohner · 07–18 Uhr Arbeit · 18–22 Uhr Taverne · nachts Wohnhof');
  if(!t.jobs.length)line('Im Rathaus kannst du die ersten Wohnhäuser bauen.');
  t.jobs.forEach((v,j)=>line(names[j]+' · '+(v?plans[v][0]:'Sucht Arbeit')));
  button('Bewohner einteilen',()=>show({id:'hall',name:'Rathaus'},'Bewohner'));
 }else if(s.id==='gardens'){
  line('Der Kräutergarten versorgt den Schankraum mit frischen Zutaten. Ein Eintopf stärkt dich für die nächste Etappe.');
  button('Proviant · +15 LP für 8 Gold',()=>{command('meal');show(s)}).disabled=t.gold<8||t.meal;
  line(t.meal?'Proviant eingepackt':'Noch kein Proviant');
 }else if(s.id==='cargo'){
  line('Handelskontor · Produktion deiner Stadt');
  for(const key of ['wood','stone','iron'])line(plans[key][2]+' · '+t[key]+' auf Lager · +'+rate(t,key)+'/h');
  button('Baustoffe kaufen',()=>show({id:'market',name:'Kontor'}));
  button('Projekte finanzieren',()=>show({id:'beacon',name:'Stadtprojekte'}));
 }else if(['beacon','fountain','workshop'].includes(s.id)){
  line('Dauerhafte Verbesserungen für alle Helden auf Kampagnenreisen');
  grants.forEach(([name,place,bonus],j)=>{
   const n=t.patrons[j]+1;
   line(name+' · '+(n-1)+'/6 · '+bonus+' pro Stufe','h3');
   if(n>6)return;
   line('Holz '+t.wood+'/'+4*n+' · Stein '+t.stone+'/'+3*n+' · Eisen '+t.iron+'/'+n+' · Gold '+t.gold+'/'+40*n);
   button(place+' ausbauen',()=>{command('patron',j);show(s)}).disabled=t.wood<4*n||t.stone<3*n||t.iron<n||t.gold<40*n;
  });
  button('Stadtausbau',()=>show({id:'hall',name:'Rathaus'}));
 }else{
  const q=nextQuest(t),tip=lesson(t,h);
  line(q.done?'Geschafft!':'Hauptquest · '+q.title,'h3');
  line(q.story);
  if(!q.done){
   line(q.hint,'b');
   line(m.targets?m.story+' '+m.goal:instructions[m.kind]+' Sichere '+m.need+' Räume. Geh danach durch das lila Tor.');
   button(i?'Zum richtigen Tor':'Zum Waldtor',()=>show(i?{id:'guide',name:'Portalhalle'}:{id:'learn',site:'woodgate'})).className='nextQuest';
  }
  if(tip){
   line('Lernen · '+tip[0],'h3');line(tip[1]);
   if(tip[2]!=='guide')button('Zeig mir den Ort',()=>show({id:'learn',site:tip[2],name:tip[0]}));
  }
  line(timeLabel(a),'small');
  if(a.progress===6){
   if(a.replay==null)button('Chronik neu spielen · Fortschritt behalten',()=>{command('replay');show(s)});
   button('Dimensionsportal & Ruhmeshalle',()=>show({id:'ranks',name:'Rangprüfungen'}));
  }
  line('Nebenquests · freiwillig','h3');
  for(let j=0;j<=Math.min(a.progress,5);j++){
   const r=regions[j],v=a.errands[j];
   const group=line('','details');
   group.open=j===i||v===2;
   group.append(line(r.name+' · '+acts[j].side+(v===3?' ✓':v===2?' · Belohnung':''),'summary'));
   group.append(line(v===3?acts[j].epilogue:sideGoals[j]+(j?' Kehre durch das Rückportal zurück.':' Schließe die Reise am Feuer ab.')+' Lohn · 6 Splitter und 2 × '+r.material+'.'));
   const take=button(['Quest starten','Quest läuft','Belohnung abholen','✓ Geschafft'][v],()=>{command('errand',j);show(s)});
   take.disabled=v===1||v===3;group.append(take);
   if(a.choices[j]!=null)line('Dein Bündnis · '+(a.choices[j]?acts[j].yieldName:acts[j].shield));
  }
  line(h.name+' · '+h.shards+' Splitter');
 }
}
