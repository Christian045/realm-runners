export const stages=['','Lager','Weiler','Dorf','Kleinstadt','Festungsstadt','Hauptstadt','Metropole'];
export const materials=['wood','stone','iron'];
export const names=['Mira','Jorin','Alva','Falk','Enna','Rurik','Linn','Bran','Ada','Nils','Yara','Tilo'];
export const plans={
 homes:['Wohnhäuser',1,'Zwei weitere Bewohner'],
 store:['Lagerhaus',1,'+100 je Rohstoff für Produktion'],
 wood:['Holzfäller',2,'Holz'],
 stone:['Steinbruch',3,'Stein'],
 iron:['Mine',3,'Eisen'],
 market:['Marktplatz',2,'Eine Einheit mehr je Kauf'],
 portal:['Portalhalle',2,'Mehr Baumaterial beim Boss'],
 forge:['Schmiede',2,'Eine weitere Qualitätsstufe']
};
const need=(ok,msg='Ungültige Stadtverwaltung')=>{if(!ok)throw Error(msg)};
const valid=n=>Number.isSafeInteger(n)&&n>=0;
export const limit=t=>100+100*t.levels.store;
export const workers=(t,k)=>t.jobs.filter(x=>x===k).length;
export const rate=(t,k)=>workers(t,k)*unit(t,k);
const unit=(t,k)=>({wood:12,stone:8,iron:4})[k]*(t.levels[k]+1)/2*(t.stage===7?2:1);
export const capacity=(t,k)=>t.levels[k]?t.levels[k]+1:0;
export function economy(t){
 need(valid(t.stage)&&t.stage>=1&&t.stage<=7);
 t.levels??=Object.fromEntries(Object.keys(plans).map(k=>[k,0]));
 t.jobs??=[];t.wins??=t.smith?1:0;t.clock??=0;t.carry??=[0,0,0];
 need(valid(t.wins)&&valid(t.clock)&&Array.isArray(t.jobs)&&Array.isArray(t.carry)&&t.carry.length===3);
 for(const [k,[,min]] of Object.entries(plans)){
  const l=t.levels[k];need(valid(l)&&l<=Math.min(6,t.stage)&&(!l||t.stage>=min));
 }
 need(t.jobs.length===2*t.levels.homes&&t.jobs.every(k=>k===null||materials.includes(k)));
 materials.forEach((k,i)=>need(workers(t,k)<=capacity(t,k)&&valid(t.carry[i])&&t.carry[i]<3600000));
 need(t.stage===1||t.forge&&t.levels.homes>0);
}
export function produce(t,now){
 economy(t);need(valid(now));
 const dt=t.clock?Math.min(28800000,Math.max(0,now-t.clock)):0;
 t.clock=Math.max(now,t.clock);
 materials.forEach((k,i)=>{
  const total=t.carry[i]+dt*rate(t,k);
  t[k]+=Math.min(Math.max(0,limit(t)-t[k]),Math.floor(total/3600000));
  t.carry[i]=t[k]>=limit(t)?0:total%3600000;
 });
}
export function project(t,k){
 const hall=k==='hall';
 need(hall||Object.hasOwn(plans,k));
 const l=hall?t.stage:t.levels[k],n=l+1;
 const cost=hall?[12*l*l,8*l*l,3*l*l,35*l]:[4*n*n+2,3*n*n+1,n*(n-1),12*(n-1)];
 const missing=[];
 if(l>=(hall?7:6))missing.push('Voll ausgebaut');
 else if(hall){
  if(!t.forge)missing.push('Schmiede errichten');
  const wins=[0,1,3,6,9,13,18][l];
  if(t.wins<wins)missing.push('Siege '+t.wins+'/'+wins);
  for(const [key,level] of Object.entries({homes:l,store:l-1,wood:l-1,stone:l-2,iron:l-2,market:l-2,portal:l-2,forge:l-2}))
   if(t.levels[key]<level)missing.push(plans[key][0]+' '+level);
 }else{
  const min=Math.max(plans[k][1],n);
  if(min>t.stage)missing.push('Ab '+stages[min]);
  if(k==='forge'&&!t.forge)missing.push('Schmiede errichten');
 }
 const enough=[...materials,'gold'].every((key,i)=>t[key]>=cost[i]);
 return {n,cost,missing,ready:enough&&!missing.length};
}
export function construct(t,{key,level},pay){
 const p=project(t,key);
 need(p.n===level&&p.ready,'Voraussetzungen oder Vorräte fehlen.');
 pay(...p.cost);
 if(key==='hall')t.stage++;
 else{
  t.levels[key]++;
  if(key==='homes')t.jobs.push(null,null);
 }
}
export function assign(t,{index,job}){
 need(valid(index)&&index<t.jobs.length);
 need(job===null||materials.includes(job)&&workers(t,job)<capacity(t,job),'Kein freier Arbeitsplatz.');
 t.jobs[index]=job;
}
