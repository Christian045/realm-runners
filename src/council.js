import {stages,plans,project,names,capacity,materials,rate,workers,limit} from './economy.js?v=0.122.0';
export function council(card,t,command,refresh,tab,site){
 const element=(parent,tag,text)=>{
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 };
 const run=(action,data)=>{
  const y=card.scrollTop;
  try{command(action,data);refresh(tab);card.scrollTop=y}
  catch(e){card.querySelector('output').textContent=e.message}
 };
 const nav=element(card,'nav','');
 for(const label of ['Ausbau','Bewohner']){
  const b=element(nav,'button',label);b.onclick=()=>refresh(label);b.setAttribute('aria-pressed',String(tab===label));
 }
 element(card,'p',stages[t.stage]+' · '+t.jobs.length+' Bewohner · '+t.jobs.filter(x=>!x).length+' frei');
 if(tab==='Bewohner'){
  element(card,'p','Produktion bis '+limit(t)+' je Rohstoff · maximal 8 Stunden offline. Gefundene Vorräte bleiben erhalten.');
  for(const k of materials)element(card,'div',plans[k][0]+' · '+workers(t,k)+'/'+capacity(t,k)+' Plätze · '+rate(t,k)+' '+plans[k][2]+'/h');
  if(t.smith)element(card,'p','Borin · Schmied · '+(t.forge?'Werkstatt geöffnet':'wartet auf die Schmiede'));
  if(!t.jobs.length)element(card,'p','Baue Wohnhäuser, damit die ersten Familien einziehen.');
  t.jobs.forEach((job,index)=>{
   const row=element(card,'label',names[index]);
   const select=element(row,'select','');
   for(const k of ['',...materials]){
    const option=element(select,'option',k?plans[k][0]:'Frei');option.value=k;
    option.selected=(job||'')===k;
    option.disabled=!!k&&job!==k&&workers(t,k)>=capacity(t,k);
   }
   select.onchange=()=>run('assign',{index,job:select.value||null});
  });
  return;
 }
 const future=element(card,'details','');
 element(future,'summary','Spätere Gebäude');
 if(site)element(card,'p',t.levels[site]?workers(t,site)+' von '+capacity(t,site)+' Plätzen besetzt · '+rate(t,site)+' '+plans[site][2]+'/h':'Hier entsteht der Betrieb. Nach dem Bau kannst du Bewohner einteilen.');
 for(const key of site?[site]:['hall',...Object.keys(plans)]){
  const {n,cost,missing,ready}=project(t,key);
  const row=element(!site&&key!=='hall'&&missing.length?future:card,'article','');
  element(row,'b',key==='hall'?stages[t.stage]+' → '+(stages[n]||'Voll ausgebaut'):plans[key][0]+' · '+t.levels[key]+'/6');
  if(missing[0]==='Voll ausgebaut')continue;
  const effect=key==='hall'?(n===7?'Doppelte Produktion':'Neue Gebäude und Ausbaustufen'):
   materials.includes(key)?(n+1)+' Plätze · '+[12,8,4][materials.indexOf(key)]*(n+1)/2*(t.stage===7?2:1)+' '+plans[key][2]+'/h pro Person':
   key==='portal'?'+5 Holz, +3 Stein, +2 Eisen je Boss':plans[key][2];
  element(row,'div',effect);
  const price=element(row,'small','');
  cost.forEach((v,i)=>{
   if(!v)return;
   const stock=t[['wood','stone','iron','gold'][i]];
   const badge=element(price,'span',['Holz','Stein','Eisen','Gold'][i]+' '+stock+'/'+v+(stock<v?' (fehlen '+(v-stock)+')':' ✓'));
   badge.className=stock<v?'deficit':'enough';
  });
  if(missing.length){element(row,'small',missing.join(' · '));continue}
  const b=element(row,'button',key==='hall'?'Stadt erweitern':n===1?'Bauen':'Ausbauen');
  b.disabled=!ready;b.onclick=()=>run('construct',{key,level:n});
 }
 card.append(future);future.hidden=future.children.length===1;
}
