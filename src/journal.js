import {sideGoals,timeLabel,acts,legOf} from './odyssey.js?v=0.121.0';
import {regions} from './campaign.js';
import {chapter} from './chapters.js?v=0.121.0';
import {names,plans,rate} from './economy.js?v=0.121.0';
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
  line(a.progress===6&&a.replay==null?'Alle sechs Fragmente geborgen':'Akt '+(i+1)+' · '+regions[i].name+' · '+m.title,'h3');
  line(timeLabel(a));line(m.story);line(m.place+' · '+m.goal,'b');
  button('Vor das aktuelle Tor reisen',()=>show({id:'guide',name:'Portalhalle'}));
  if(a.progress===6){
   if(a.replay==null)button('Chronik neu spielen · Fortschritt behalten',()=>{command('replay');show(s)});
   button('Dimensionsportal & Ruhmeshalle',()=>show({id:'ranks',name:'Rangaufträge'}));
  }
  for(let j=0;j<=Math.min(a.progress,5);j++){
   const r=regions[j],v=a.errands[j];
   line(r.name+' · '+acts[j].side,'h3');
   line(v===3?acts[j].epilogue:sideGoals[j]+' Kehre durch das Rückportal zurück. Lohn · 6 Splitter und 2 × '+r.material+'.');
   button(['Auftrag annehmen','Angenommen','Belohnung abholen','✓ Abgeschlossen'][v],()=>{command('errand',j);show(s)}).disabled=v===1||v===3;
   if(a.choices[j]!=null)line('Dein Bündnis · '+(a.choices[j]?acts[j].yieldName:acts[j].shield));
  }
  line(h.name+' · '+h.shards+' Splitter');
 }
}
