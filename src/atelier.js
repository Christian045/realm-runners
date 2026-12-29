import {colors,seals,inks,trees,perks,budget,rank,weapons,runes,resources,blank} from './discipline.js';
import {labSample,LAB_DIRECTIONS} from './animation-lab.js?v=0.127.0';

export function dress(renderer,p,time){
 const {color,seal}=p.build;
 const dst=renderer.ctx;
 const sheet=renderer.costume??=document.createElement('canvas');
 if(sheet.width!==192)sheet.width=sheet.height=192;
 const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,192,192);
 c.save();c.translate(96-p.x,128-p.y);
 try{renderer.ctx=c;renderer.player({...p,build:null},time)}finally{renderer.ctx=dst;c.restore()}
 if(color){
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=inks[color];c.globalAlpha=.27;
  c.fillRect(0,0,192,192);c.restore();
 }
 dst.save();dst.imageSmoothingEnabled=false;dst.drawImage(sheet,p.x-96,p.y-128);
 if(seal&&p.hp>0){
  const marks=['','00100/01010/10001/01010/00100','10001/10101/11111/01110','00100/01110/11111/01110/01010'];
  dst.fillStyle=inks[color];
  marks[seal].split('/').forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')dst.fillRect(Math.round(p.x)-5+i*2,Math.round(p.y)-87+j*2,2,2)}));
 }
 dst.restore();
}
export function appearance(parent,b){
 for(const [key,title,options] of [['color','Farbton',colors],['seal','Wappen',seals]]){
  const label=document.createElement('label');label.textContent=title;
  const sel=document.createElement('select');sel.name=key;
  options.forEach((v,i)=>sel.add(new Option(v,String(i),false,i===b[key])));
  sel.onchange=()=>b[key]=Number(sel.value);label.append(sel);parent.append(label);
 }
}
export function atelier(renderer,h,save){
 const ui=document.createElement('dialog');ui.id='atelier';document.body.append(ui);
 const b=structuredClone(h.build),paths=trees[h.kind];
 ui.innerHTML='<header><h2></h2><button>Schließen</button></header><div class="tailor"><canvas width="150" height="132"></canvas><div></div></div><p></p><div class="branches"></div><details><summary>Waffenmeisterschaften</summary></details><output role="alert"></output><footer></footer>';
 ui.querySelector('h2').textContent=h.name+' · Talente';
 ui.onkeydown=e=>e.stopPropagation();ui.onclose=()=>ui.remove();
 ui.querySelector('header button').onclick=()=>ui.close();
 const look=ui.querySelector('.tailor div'),canvas=ui.querySelector('canvas'),out=ui.querySelector('output');
 const add=(parent,tag,label)=>{const el=document.createElement(tag);el.textContent=label;parent.append(el);return el};
 const button=(parent,label,fn)=>{const el=add(parent,'button',label);el.onclick=fn;return el};
 appearance(look,b);
 let angle=4,clip='idle';
 button(look,'Drehen',()=>angle=(angle+1)%8);
 for(const [key,title] of [['idle','Stand'],['walk','Lauf'],['attack','Angriff']])button(look,title,()=>clip=key);
 const painter=Object.create(renderer);painter.ctx=canvas.getContext('2d');painter.ctx.imageSmoothingEnabled=false;
 function frame(now){
  if(!ui.open)return;
  const {player}=labSample(h.kind,clip,LAB_DIRECTIONS[angle],now/1100%1,false,h.bag.find(i=>i.id===h.equipped.weapon)?.baseId);
  Object.assign(player,{x:75,y:111,radius:14,build:b});
  painter.ctx.clearRect(0,0,150,132);painter.player(player,now/1000);requestAnimationFrame(frame);
 }
 const list=ui.querySelector('details');
 add(list,'p','Besiegte Gegner mit angelegter Waffe · 10: +5 % Direktschaden · 40: +2 Ressource je Treffer · 100: jeder fünfte Treffer mit 155 % Schaden.');
 for(const w of weapons(h.kind)){
  const xp=h.practice[w.id]||0;
  add(list,'div',w.name+' · Rang '+rank(xp)+' · '+xp+'/100');
  const bar=add(list,'progress','');bar.max=100;bar.value=xp;
 }
 function draw(){
  const free=budget(h)-b.depth.reduce((a,v)=>a+v,0);
  ui.querySelector('p').textContent=free+' von '+budget(h)+' Punkten frei · '+resources[h.kind]+' · R / Touch · 40 Kosten · 5 s · Ein Endtalent möglich';
  const grid=ui.querySelector('.branches');grid.replaceChildren();
  paths.forEach(([name,skill,a,c,description,final],i)=>{
   const col=add(grid,'section',''),depth=b.depth[i];
   add(col,'h3',name);
   const active=depth&&b.path===i;
   const pick=button(col,active?'◆ Aktiv':'Aktivieren',()=>{b.path=i;draw()});
   pick.disabled=!depth;pick.className=active?'lit':'';
   [skill+' · '+description,perks[a],perks[c],final].forEach((text,j)=>{
    const node=button(col,(j<depth?'✓ ':'+ ')+text,()=>{
     b.depth[i]++;if(!b.depth[b.path])b.path=i;draw();
    });
    node.disabled=j!==depth||!free||j===3&&b.depth.includes(4);
    if(j<depth)node.className='lit';
   });
   const slot=add(col,'select','');slot.setAttribute('aria-label','Rune für '+skill);
   runes.forEach((v,j)=>slot.add(new Option(v,String(j),false,b.runes[i]===j)));
   slot.disabled=!depth;slot.onchange=()=>{b.runes[i]=Number(slot.value);draw()};
   add(col,'small',runes[b.runes[i]]);
  });
 }
 const foot=ui.querySelector('footer');
 button(foot,'Punkte zurücksetzen',()=>{b.depth=[0,0,0];b.path=0;draw()});
 button(foot,'Übernehmen',()=>{try{save(b)}catch(e){out.textContent=e.message}});
 draw();ui.showModal();requestAnimationFrame(frame);
}
