// Opt in only. No account secret goes into a URL, analytics, localStorage or the exported save.
export function accountPanel(parent,book,restore){
 const node=(tag,text)=>{
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 };
 const info=node('p','Speichere deine Helden als Datei. Auf einem anderen Gerät kannst du die Datei wieder öffnen.');
 if(!document.querySelector('meta[name=ashenwatch-accounts]'))return;
 const endpoint='/api/saves';
 let token='',rev=null;
 const input=node('input','');input.type='password';input.autocomplete='off';input.placeholder='Geheimer Kontocode';input.setAttribute('aria-label',input.placeholder);
 const status=node('output','');status.setAttribute('aria-live','polite');
 const action=(label,fn)=>{
  const b=node('button',label);b.type='button';
  b.onclick=async()=>{
   if(parent.dataset.saving)return;
   parent.dataset.saving='1';
   try{await fn()}catch(e){status.textContent=e.message}
   finally{delete parent.dataset.saving}
  };
 };
 async function call(method,key,data){
  const headers={'Content-Type':'application/json'};
  if(key)headers.Authorization='Bearer '+key;
  if(method==='PUT'||method==='DELETE')headers['If-Match']=String(rev);
  const r=await fetch(endpoint,{method,headers,cache:'no-store',redirect:'error',body:JSON.stringify(data)});
  if(!r.ok)throw Error(r.status===409?'Auf einem anderen Gerät wurde gespeichert. Lade zuerst den neuen Stand.':r.status===401?'Prüfe deinen Kontocode.':'Konto nicht erreichbar. Deine lokale Datei bleibt erhalten.');
  return r.json();
 }
 info.textContent='Ein Konto für alle Geräte. Halte den Code geheim. Ohne ihn kannst du dein Konto nicht wieder öffnen.';
 input.oninput=()=>{token='';rev=null;status.textContent=''};
 action('Konto anlegen',async()=>{
  if(input.value||!confirm('Neues Konto anlegen? Bewahre den Code sicher auf.'))return;
  const a=await call('POST',null,{});token=input.value=a.key;rev=a.rev;
  input.type='text';input.select();status.textContent='Code sichern und dann „Im Konto speichern“ wählen.';
 });
 action('Konto öffnen',async()=>{
  const key=input.value.trim();input.type='password';
  const a=await call('GET',key);
  if(input.value.trim()!==key)return;
  token=key;rev=a.rev;
  status.textContent=a.save?'Stand '+a.rev+' · '+a.save.heroes.length+' Helden.':'Dein Konto ist noch leer.';
 });
 function check(){
  if(!token||token!==input.value.trim())throw Error('Öffne zuerst dein Konto.');
 }
 action('Im Konto speichern',async()=>{
  check();
  if(!confirm('Deine Helden und deine Stadt im Konto speichern? Ein vorhandener Kontostand wird ersetzt.'))return;
  const a=await call('PUT',token,book.state);rev=a.rev;input.type='password';status.textContent='Stand '+rev+' gespeichert.';
 });
 action('Aus Konto laden',async()=>{
  check();const a=await call('GET',token);
  if(!a.save)throw Error('Das Konto ist leer.');
  if(confirm('Stand '+a.rev+' laden? Dieser ersetzt deine Helden und deine Stadt auf diesem Gerät.'))restore(JSON.stringify(a.save));
 });
 action('Abmelden',()=>{input.value='';input.oninput();input.type='password'});
 action('Konto löschen',async()=>{
  check();
  if(!confirm('Das Konto dauerhaft löschen? Nur der Spielstand auf diesem Gerät bleibt.'))return;
  await call('DELETE',token);input.value='';input.oninput();status.textContent='Konto gelöscht.';
 });
}
