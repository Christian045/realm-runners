import {ITEM_BASES} from './loot.js?v=0.90.0';
import {getAlchemistAtlas,alchemistPose,alchemistShot} from './alchemist.js?v=0.127.0';
import {getSummonerAtlas,summonerPose,SUMMON_DURATION} from './summoner.js?v=0.127.0';
import {getGlassRifleman} from './glass-rifleman.js?v=0.127.0';
import {getKnightFinal,knightFinalFrame} from './knight-final.js?v=0.127.0';
import {getHunterProduction,hunterPose,HUNTER_STRIDE} from './hunter-production.js?v=0.127.0';
import {heroRigReady,articulatedPose,RIG_ROWS,getHeroRig} from './articulated-hero.js?v=0.68.0';
import {HeroSpriteAtlas} from './hero-sprites.js?v=0.127.0';
import {KnightSpriteAtlas} from './knight-sprites.js?v=0.127.0';
import {heroPose,HERO_CLIPS} from './hero-animation.js?v=0.127.0';
import {knightPose,KNIGHT_CLIPS} from './knight-animation.js?v=0.127.0';
import {heroShot} from './hero-aim.js?v=0.127.0';
import {KNIGHT_VISUAL_STRIDE} from './knight-walk.js?v=0.46.0';
import {CLASSES} from './data.js?v=0.93.0';
import {getMageProduction,magePose} from './mage-production.js?v=0.127.0';
import {KNIGHT_PRODUCTION_SCALE} from './knight-production.js?v=0.75.0';

export const LAB_KINDS=Object.freeze(['warrior','mage','summoner','hunter','glasscannon','alchemist']);
export const LAB_DIRECTIONS=Object.freeze(['N','NO','O','SO','S','SW','W','NW'].map((name,i)=>Object.freeze({name,x:Math.cos(-Math.PI/2+i*Math.PI/4),y:Math.sin(-Math.PI/2+i*Math.PI/4)})));
export const LAB_STATES=Object.freeze({idle:'Stand',walk:'Laufen',attack:'Angriff 1',attack2:'Angriff 2',attack3:'Angriff 3',special:'Spezial',summon:'Diener beschwören',aim:'Flasche zielen',cast:'Vorbereitung',recovery:'Rückbewegung',hurt:'Treffer',dash:'Ausweichen',death:'Tod'});

// Pure preview actors: no Game, progress, inventory, storage or statistics access.
// Cast/recovery inspect sections of the actual attack, not invented extra clips.
export function labSample(kind,state,direction,seconds,moving=false,weaponId=null){
 if(!LAB_KINDS.includes(kind)||!Object.hasOwn(LAB_STATES,state))throw new RangeError('Unknown preview');
 const progress=Math.max(0,Math.min(1,seconds));
 const p={kind,x:128,y:121,hp:100,invulnerable:0,direction:{x:direction.x,y:direction.y},
  knightPreviewProgress:progress,moving:state==='walk'||moving,walkDistance:progress*(kind==='hunter'?HUNTER_STRIDE:72),hunterWalkDistance:progress*HUNTER_STRIDE,knightWalkDistance:progress*KNIGHT_VISUAL_STRIDE,mageWalkDistance:progress*KNIGHT_VISUAL_STRIDE,
  robedWalkDistance:progress*240,walkCycle:progress*.54*14,heroMoveDirection:{...direction},knightMoveDirection:{...direction},hurtTimer:0};
 if(weaponId)p.equipment={weapon:{baseId:weaponId}};
 const knight=kind==='warrior',clips=knight?KNIGHT_CLIPS:HERO_CLIPS;
 let clip=state;
 if(state==='aim'){
  clip='idle';
  if(kind==='alchemist')p.flaskTarget={x:p.x+direction.x*200,y:p.y+direction.y*200};
 }
 if(state==='summon'){
  clip='idle';p.moving=false;
  if(kind==='summoner')p.summonElapsed=Math.min(SUMMON_DURATION-1e-8,progress*SUMMON_DURATION);
 }
 if(/^attack|cast|recovery/.test(state))clip=knight?state==='attack2'?'attack2':state==='attack3'?'attack3':'attack1':'attack';
 let elapsed=progress;
 if(state==='cast')elapsed=progress*(knight?.375:.5);
 if(state==='recovery')elapsed=.65+progress*.35;
 if(state==='death'){p.hp=0;p.knightDeathElapsed=progress*1.04;p.heroDeathElapsed=progress*1.04;}
 else if(!['idle','walk','summon','aim'].includes(state))p[knight?'knightAction':'heroAction']={clip,duration:1,elapsed,direction:{...direction},fired:elapsed>=(clips[clip].hitFrame??clips[clip].releaseFrame??Infinity)/clips[clip].frames};
 const pose=knight?knightPose(p,progress*1.6):kind==='alchemist'?alchemistPose(p,progress*2.4):kind==='summoner'?summonerPose(p,progress*2.4):heroPose(p,progress*1.5);
 const event=(clips[clip]?.hitFrame??clips[clip]?.releaseFrame);
 const release=state==='summon'&&kind==='summoner'?.5:event===undefined?null:event/clips[clip].frames;
 return {player:p,pose,release,progress:elapsed,shot:knight?null:kind==='alchemist'?alchemistShot(p,p.heroAction,progress*2.4):heroShot(p)};
}
let active=null;
export const animationLabOpen=()=>active!==null;
export async function openAnimationLab(){
 if(active){active.focus();return;}
 const returnFocus=document.activeElement;
 const dialog=document.createElement('dialog');dialog.className='animation-lab';active=dialog;
 dialog.setAttribute('aria-labelledby','animation-lab-title');
 dialog.innerHTML=`<header><div><p class="lab-eyebrow">REALM RUNNERS · ANIMATIONEN</p><h2 id="animation-lab-title">Die Trainingshalle</h2></div><button type="button" data-lab="close" aria-label="Testszene schließen">Schließen ✕</button></header>
 <p class="lab-description">${new URLSearchParams(location.search).get('hunterShortbow')==='1'?'Kurzbogen-Versuch: neue Ansichten W/O/N, einhändiges Tragen. Nordschuss noch nicht visuell freigegeben. ':''}Alle sechs Klassen mit dem Renderer des Spiels. Diese Szene verändert weder Spielstände noch Statistiken. Beim Beschwörer zeigt „Diener beschwören“ den Ruf beim Runstart und „Spezial“ den Riesenruf. Beim Alchemisten zeigt „Flasche zielen“ die Wurfhaltung.</p>
 <div class="lab-controls"><label>Animation<select data-lab="state">${Object.entries(LAB_STATES).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label><label>Tempo<select data-lab="speed"><option value="0.25">¼ ×</option><option value="0.5">½ ×</option><option value="1" selected>1 ×</option></select></label>
 <label><input type="checkbox" data-lab="moving"> Gleichzeitig laufen</label><label><input type="checkbox" data-lab="anchors"> Anker anzeigen</label></div>
 <div class="lab-directions" role="group" aria-label="Blick- und Zielrichtung">${LAB_DIRECTIONS.map((d,i)=>`<button type="button" data-direction="${i}" aria-pressed="${i===4}">${d.name}</button>`).join('')}</div>
 <div class="lab-timeline"><button type="button" data-lab="pause">Pause</button><button type="button" data-lab="step" aria-label="Ein vierundzwanzigstel Zyklus weiter">Schritt +</button><label>Fortschritt<input type="range" data-lab="seek" min="0" max="1000" value="0"></label><output data-lab="clock">0 %</output></div>
 <div class="lab-grid">${LAB_KINDS.map(kind=>`<section class="lab-card"><h3>${CLASSES[kind].name}</h3><select style="max-width:100%;padding:5px;color:#ffe4ac;background:#162135;border:1px solid #a68a53;border-radius:4px" aria-label="Waffe · ${CLASSES[kind].name}" data-gear="${kind}"><option value="">Startwaffe</option>${ITEM_BASES.filter(i=>i.slot==='weapon'&&i.classes.includes(kind)).map(i=>`<option value="${i.id}">${i.name}</option>`).join('')}</select><canvas width="256" height="176" data-kind="${kind}" aria-label="${CLASSES[kind].name}: Animationsvorschau"></canvas><p data-info="${kind}">Grafik wird geladen …</p></section>`).join('')}</div>
 <p class="lab-description">Ein Prüfzyklus dauert bei 1× für alle Klassen 1,2 Sekunden. „Vorbereitung“ und „Rückbewegung“ zeigen Abschnitte des Angriffs. Angriff 2/3 sind beim Ritter eigene Kombos; die anderen Klassen zeigen ihren normalen Angriff. Türkis: Ursprung · Gold: Auslösezeitpunkt. Treffer und Projektile werden hier nicht gegen Gegner berechnet.</p>`;
 document.body.append(dialog);dialog.showModal();
 const atlases=new Map(),errors=new Set();let closed=false,raf=0,last=null,clock=0,paused=false,dirty=true,lastPaint=0;
 const state={clip:'idle',direction:4,speed:1,moving:false,anchors:false};
 const seek=dialog.querySelector('[data-lab="seek"]'),pause=dialog.querySelector('[data-lab="pause"]');
 const close=()=>{if(closed)return;closed=true;cancelAnimationFrame(raf);for(const atlas of atlases.values())atlas.release?.();dialog.remove();active=null;returnFocus?.focus?.({preventScroll:true});};
 const setPaused=value=>{dirty=true;paused=value;pause.textContent=paused?'Abspielen':'Pause';};
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;dirty=true;
  if(button.dataset.direction!==undefined){state.direction=Number(button.dataset.direction);for(const b of dialog.querySelectorAll('[data-direction]'))b.setAttribute('aria-pressed',String(b===button));}
  if(button.dataset.lab==='close')close();
  if(button.dataset.lab==='pause')setPaused(!paused);
  if(button.dataset.lab==='step'){setPaused(true);clock=Math.min(1,clock+1/24);}
 });
 dialog.addEventListener('input',e=>{
  const control=e.target;dirty=true;
  if(control.dataset.lab==='state'){state.clip=control.value;clock=0;}
  if(control.dataset.lab==='speed')state.speed=Number(control.value);
  if(control.dataset.lab==='moving')state.moving=control.checked;
  if(control.dataset.lab==='anchors')state.anchors=control.checked;
  if(control.dataset.lab==='seek'){setPaused(true);clock=Number(control.value)/1000;}
 });
 const cards=LAB_KINDS.map(kind=>({kind,gear:dialog.querySelector(`[data-gear="${kind}"]`),canvas:dialog.querySelector(`[data-kind="${kind}"]`),info:dialog.querySelector(`[data-info="${kind}"]`)}));
 function draw(now){
  if(closed)return;
  const dt=last===null?0:Math.min(.05,(now-last)/1000);last=now;
  if(!paused&&!document.hidden){clock=(clock+dt*state.speed/1.2)%1;if(now-lastPaint>=1000/24)dirty=true;}
  if(!dirty||document.hidden){raf=requestAnimationFrame(draw);return;}
  dirty=false;lastPaint=now;
  seek.value=String(Math.round(clock*1000));dialog.querySelector('[data-lab="clock"]').textContent=Math.round(clock*100)+' %';
  for(const {kind,canvas,info,gear} of cards){
   const c=canvas.getContext('2d'),atlas=atlases.get(kind);
   c.clearRect(0,0,canvas.width,canvas.height);c.fillStyle='#121a22';c.fillRect(0,0,256,176);
   c.strokeStyle='#27333e';c.lineWidth=1;for(let x=0;x<256;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x,176);c.stroke();}for(let y=9;y<176;y+=16){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}
   // Production knight/mage pivots are at their soles, as in the dungeon.
   const groundedHunter=kind==='hunter'&&atlas?.ready&&atlas===getHunterProduction();
   const groundedMage=kind==='mage'&&atlas?.ready&&atlas===getMageProduction();
   const groundedKnight=kind==='warrior'&&atlas?.production;
   const groundedSummoner=kind==='summoner'&&atlas?.ready&&atlas===getSummonerAtlas();
   const groundedAlchemist=kind==='alchemist'&&atlas?.ready&&atlas===getAlchemistAtlas();
   const grounded=groundedSummoner||groundedAlchemist||kind==='glasscannon'||groundedHunter||groundedMage||groundedKnight;
   const shadowWidth=groundedHunter?21:(groundedMage||groundedSummoner||groundedAlchemist)?19:groundedKnight?23*KNIGHT_PRODUCTION_SCALE:27;
   const shadowHeight=groundedHunter?5:(groundedMage||groundedSummoner||groundedAlchemist)?4:groundedKnight?5*KNIGHT_PRODUCTION_SCALE:8;
   c.fillStyle='#080d14';c.beginPath();c.ellipse(128,grounded?122:130,shadowWidth,shadowHeight,0,0,Math.PI*2);c.fill();
   if(!atlas?.ready){info.textContent=errors.has(kind)?'Grafik konnte nicht geladen werden.':'Grafik wird geladen …';continue;}
   const sample=labSample(kind,state.clip,LAB_DIRECTIONS[state.direction],clock,state.moving,gear.value);
   try{atlas.draw(c,sample.player,clock*(kind==='summoner'||kind==='alchemist'?2.4:kind==='warrior'?1.6:1.5));}catch(error){info.textContent='Darstellungsfehler: '+error.message;continue;}
   const productionMage=kind==='mage'&&atlas===getMageProduction();
   const mage=productionMage?magePose(sample.player,clock*1.5):null;
   const displayed=kind==='warrior'?knightFinalFrame(sample.player,clock*1.6,Boolean(atlas.production||atlas.completePreview)).index:groundedHunter?hunterPose(sample.player,clock*1.5).frame:mage?.walkFrame??mage?.frame??sample.pose.frame;
   const releasing=sample.release!==null&&Math.abs(sample.progress-sample.release)<.065;
   if(state.anchors){
    c.strokeStyle='#6ee3d4';c.lineWidth=1;
    for(const point of [{x:sample.player.x,y:sample.player.y},...(sample.shot?[sample.shot]:[])]){c.beginPath();c.moveTo(point.x-5,point.y);c.lineTo(point.x+5,point.y);c.moveTo(point.x,point.y-5);c.lineTo(point.x,point.y+5);c.stroke();}
    if(sample.shot){const s=sample.shot;c.setLineDash([3,4]);c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x+s.aim.x*65,s.y+s.aim.y*65);c.stroke();c.setLineDash([]);}
   }
   if(releasing){c.strokeStyle='#ebc582';c.strokeRect(1,1,254,174);}
   const facing=kind==='glasscannon'||groundedSummoner||groundedAlchemist?LAB_DIRECTIONS[state.direction].name:groundedHunter?RIG_ROWS[hunterPose(sample.player,clock*1.5).row]:mage?['S','SW','W','NW','N','NO','O','SO'][mage.row]:heroRigReady(kind)?RIG_ROWS[articulatedPose(sample.player).row]:sample.pose.face;
   info.textContent=`${sample.pose.clip} · ${facing} · Bild ${displayed+1}${releasing?' · AUSLÖSEN':''}`;
  }
  raf=requestAnimationFrame(draw);
 }
 raf=requestAnimationFrame(draw);
 await Promise.all(LAB_KINDS.map(async kind=>{
  // The preview uses the very same production rig as gameplay. Do not load
  // six additional, superseded full-body fallback atlases on mobile: WebKit
  // can exhaust its graphics process with that duplicate decoding workload.
  let rig=kind==='alchemist'?getAlchemistAtlas():kind==='summoner'?getSummonerAtlas():kind==='glasscannon'?getGlassRifleman():kind==='hunter'?getHunterProduction():kind==='mage'?getMageProduction():kind==='warrior'&&!new URLSearchParams(location.search).has('legacyHeroArt')&&!new URLSearchParams(location.search).has('oldKnightPixel')?getKnightFinal():getHeroRig(kind);
  try{await rig?.loading;}catch{/* Keep the legacy decoder as a safe fallback. */}
  if(kind==='mage'&&!rig?.ready){rig=getHeroRig(kind);try{await rig?.loading;}catch{/* Try the legacy atlas below. */}}
  if(rig?.ready){
   atlases.set(kind,rig);dirty=true;return;
  }
  const atlas=kind==='warrior'?new KnightSpriteAtlas():new HeroSpriteAtlas();
  atlases.set(kind,atlas);
  if(kind!=='warrior')atlas.select(kind);
  try{await atlas.loading;if(!atlas.ready)errors.add(kind);}catch{errors.add(kind);}
  dirty=true;if(closed)atlas.release?.();
 }));
}
