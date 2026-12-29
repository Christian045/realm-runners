import {forestHint} from './wildwood.js?v=0.125.0';
import {nextQuest,ending,instructions} from './quest-guide.js?v=0.125.0';
import {aftermath,sideDone,sideGoals} from './odyssey.js?v=0.128.0';
import {lore} from './relics.js?v=0.122.0';
import {objective} from './chapters.js?v=0.125.0';
import {comfort} from './comfort.js?v=0.122.0';
import {controller,simulate,label as keyLabel} from './controls.js';
import {goals,tasks,rewardText} from './endgame.js?v=0.122.0';
import {TECHNIQUE_BUFFER} from './combat-cues.js?v=0.129.0';
import {technique,resources} from './discipline.js?v=0.129.0';
import {settlement} from './town.js?v=0.128.0';
import {heroMenu} from './hero-menu.js?v=0.127.0';
import {hall,inventory,icon,interfaceAction,paintModel,hudExtras} from './interface.js?v=0.127.0';
import {openAnimationLab,animationLabOpen} from './animation-lab.js?v=0.127.0';
import {CLASSES} from './data.js?v=0.93.0';
import {loadProgress,upgradeCost} from './progression.js?v=0.128.0';
import {ENEMY_NAMES,totalKills,formatPlayTime} from './statistics.js?v=0.21.0';
import {Input} from './input.js?v=0.129.0';
import {Game} from './game.js?v=0.129.0';
import {presentation} from './scene.js?v=0.128.0';
import {Renderer,canvasView} from './render.js?v=0.129.0';
import {TALENTS,RARITIES,describeStats,talentCost} from './loot.js?v=0.122.0';
import {ITEM_SETS,RUN_POWERS,setPieces} from './buildcraft.js?v=0.21.0';
import {installTouchGuard} from './touch-guard.js';
import {CHALLENGES,ACHIEVEMENTS,challengeUnlocked} from './motivation.js?v=0.21.0';
import {AudioFeedback} from './audio.js?v=0.129.0';
import {TOWER_LENGTH,towerTransitionOptions} from './tower.js?v=0.17.0';
import {towerDifficultySummary} from './difficulty-director.js?v=0.18.0';
import {nextTowerRelic} from './tower-relics.js?v=0.21.0';
import {SPECIALIZATIONS,specializationUnlocked} from './specializations.js?v=0.84.0';

const $=id=>document.getElementById(id);
const canvas=$('gameCanvas');
if(new URLSearchParams(location.search).get('hunterShortbow')==='1')document.querySelector('.identity small').textContent+=' · KURZBOGEN-TEST (W/O/N)';
installTouchGuard(canvas);
const heroes=heroMenu(),progress=heroes.progress;
const renderer=new Renderer(canvas,progress.selectedClass),input=new Input(canvas);
const game=new Game(progress,input,()=>refreshPanel());
const stage=presentation(game,canvasView(renderer,game));
const town=settlement(heroes,game,renderer,input);
const audio=new AudioFeedback();game.sound=id=>audio.play(id,game.player?.kind);
const openOptions=comfort({game,input,audio,renderer,heroes,town});
town.connect(openOptions);
const pollPad=controller(input,game,()=>input.queueTechnique());
let selected=progress.selectedClass,menuTab='play',classic=false;
const showAnimationDebug=new URLSearchParams(location.search).has('debugAnimations');
const dungeonTips={
 mage:'Jeder dritte Magietreffer füllt den Schild auf 11 auf. Der violette Balken zeigt 25 % zusätzlichen Magieschaden am Boss an.',
 alchemist:'Schnellerer Wurf. Jede aktive Mischung verstärkt den Trankschaden am Boss um 14 %.',
 hunter:'Gegen normale und Elitegegner +10 % Schaden, bei geladenen Pfeilen stattdessen +22 %.',
 summoner:'Buchtreffer markieren Gegner für 2 Sekunden. Diener und Riese verursachen an ihnen 18 % mehr Schaden.'
};
const icons={warrior:'⚔',hunter:'➶',mage:'✦',glasscannon:'◇',summoner:'♜',alchemist:'⚗'};
const label=key=>({vitality:'Lebenskraft',strength:'Waffenschmiede'})[key];
const upgradeDescription=key=>key==='vitality'?'+12 LP pro Stufe':'+8% Schaden pro Stufe';
const achievementTitle=()=>progress.achievements?.noHitWin?'✦ UNBERÜHRBAR':
 progress.achievements?.thousandRuns?'✦ EWIGER WANDERER':
 progress.achievements?.boss100?'✦ BOSSJÄGER':
 progress.achievements?.damage10k?'✦ MEISTER DER KLINGEN':'';
const fmtTime=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/3600)?Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const btn=(action,text,cls='secondary',extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+text+'</button>';

const safeText=value=>String(value).replace(/[&<>"']/g,char=>({
 '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char]);
const numberText=value=>Math.floor(Number(value)||0).toLocaleString('de-DE');
function statisticsNavigation(){
 return '<nav class="castle-tabs" aria-label="Menübereiche">'+
  '<button type="button" data-action="menuTab:play" aria-pressed="'+(menuTab==='play')+'" class="'+(menuTab==='play'?'selected':'')+'">⚔ SPIELEN</button>'+
  '<button type="button" data-action="menuTab:stats" aria-pressed="'+(menuTab==='stats')+'" class="'+(menuTab==='stats'?'selected':'')+'">▤ STATISTIKEN</button>'+(showAnimationDebug?'<button type="button" data-action="animationLab">ANIMATIONEN</button>':'')+'</nav>';
}
function renderStatistics(){
 const stats=progress.statistics;
 const cards=[
  ['Gesamtspielzeit',formatPlayTime(stats.playTime)],
  ['Runs abgeschlossen',numberText(progress.runs)],
  ['Erfolgreiche Runs',numberText(stats.victories)],
  ['Tode',numberText(stats.deaths)],
  ['Boss-Siege',numberText(progress.bossKills)],
  ['Gegner besiegt',numberText(totalKills(stats))],
  ['Schaden verursacht',numberText(stats.damageDealt)],
  ['Schaden erlitten',numberText(stats.damageTaken)]
 ];
 const monsterList=Object.entries(ENEMY_NAMES).filter(([type])=>type!=='boss')
  .sort((a,b)=>(stats.kills[b[0]]||0)-(stats.kills[a[0]]||0)||a[1].localeCompare(b[1]))
  .map(([type,label])=>'<div class="stats-row"><span>'+safeText(label)+'</span><strong>'+
   numberText(stats.kills[type]||0)+'</strong></div>').join('');
 const bosses=Object.entries(stats.bosses).sort((a,b)=>b[1]-a[1])
  .map(([name,count])=>'<div class="stats-row"><span>'+safeText(name)+'</span><strong>'+
   numberText(count)+'</strong></div>').join('')||
   '<p class="stats-empty">Noch keine Boss-Siege seit Einführung der Statistik.</p>';
 const runList=stats.recentRuns.map(run=>{
  const className=CLASSES[run.classKind]?.name||'Krieger';
  const date=run.date?new Date(run.date).toLocaleDateString('de-DE'):'';
  return '<div class="stats-run"><div><strong class="'+(run.won?'won':'lost')+'">'+
   (run.won?'SIEG':'NIEDERLAGE')+'</strong><span>'+safeText(run.mode)+' · '+
   safeText(className)+' · '+date+'</span></div><small>Etage '+run.floor+
   ' · '+formatPlayTime(run.seconds)+' · '+numberText(run.kills)+' Kills · '+
   numberText(run.damageDealt)+' Schaden</small></div>';
 }).join('')||'<p class="stats-empty">Noch keine abgeschlossenen Runs seit dem Statistik-Update.</p>';
 return '<section class="stats-dashboard" aria-label="Spielstatistiken">'+
  '<div class="section-label">DEINE SPIELERCHRONIK</div>'+
  '<div class="stats-metrics">'+cards.map(([label,value])=>
   '<div class="stats-metric"><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>'+
  '<div class="stats-columns"><section><h2>GEGNER BESIEGT</h2><div class="stats-row boss-total"><span>Alle Bosse</span><strong>'+
    numberText(stats.kills.boss||0)+'</strong></div>'+monsterList+'</section>'+
  '<section><h2>BOSSE NACH NAME</h2>'+bosses+
    '<h2 class="stats-recent-heading">LETZTE RUNS</h2><div class="stats-runs">'+runList+'</div></section></div>'+
  '<p class="stats-footnote">Bereits vorhandene Runs und Boss-Siege wurden aus deinem bisherigen Spielstand übernommen. Spielzeit, Tode, einzelne Gegnerkills und Run-Ergebnisse werden ab Version 0.20.0 gezählt. Angefangene oder abgebrochene Runs werden nicht als Sieg oder Tod gewertet.</p>'+
  '</section>';
}

function refreshPanel(){
 const overlay=$('overlay'),panel=$('panelContent'),playing=game.mode==='playing';
 if(game.mode==='menu'){renderer.selectHero(selected);
 if(selected==='summoner')renderer.selectCompanion(game.servantChoice);lastMenuPreview=-1;}
 const panelShell=overlay.querySelector('.panel'),isMenu=game.mode==='menu';
 // Keep advanced tabs, the selected item and the scroll position when a
 // purchase, equipment change or mode choice causes a full panel re-render.
 const sameScreen=!playing&&overlay.dataset.renderMode===game.mode;
 const previousView=sameScreen?{
  scroll:panelShell.scrollTop,
  items:panel.querySelector('.inventory-list')?.scrollTop||0,
  expanded:[...panel.querySelectorAll('.castle-advanced')].map((node,i)=>node.open?i:-1).filter(i=>i>=0),
  focused:panel.contains(document.activeElement)?document.activeElement?.dataset?.action:null
 }:null;
 if(overlay.dataset.renderMode!==game.mode)input.resetTransient();
 overlay.dataset.renderMode=game.mode;
 overlay.classList.toggle('hidden',playing||(game.mode==='dead'&&game.player&&((game.player.kind==='warrior'?game.player.knightDeathElapsed:game.player.heroDeathElapsed)||0)<1.04));
 overlay.classList.toggle('castle-menu',isMenu&&menuTab==='stats');
 overlay.classList.toggle('hall90',isMenu&&menuTab==='play');
 overlay.classList.toggle('stats-tab',isMenu&&menuTab==='stats');
 // Menu typography is intentionally cinematic; gameplay decisions use compact dialogs.
 overlay.classList.toggle('dialog-view',!playing&&!isMenu);
 overlay.classList.toggle('dialog-inventory',game.mode==='inventory');
 overlay.classList.toggle('dialog-choice',['event','shrine','shop','upgrade','stageclear'].includes(game.mode));
 $('hud').classList.toggle('hidden',!game.player);
 $('pauseBtn').classList.toggle('hidden',!playing);
 $('inventoryBtn').classList.toggle('hidden',!playing);
 $('abilityHud').classList.toggle('hidden',!playing);
 $('statusHud').classList.toggle('hidden',!playing);
 $('bossHud').classList.toggle('hidden',!playing||!game.getActiveBoss());
 $('mobileControls').style.display=playing?'':'none';
 if(playing)return;
 const title=$('overlay').querySelector('h1'),chapter=$('overlay').querySelector('.chapter');
 if(game.mode==='menu'){
  title.innerHTML='DUNGEON<br><em>REBORN</em>';chapter.textContent=menuTab==='stats'?'DEINE CHRONIK':'DUNGEON REBORN';
  let servants='';
  if(menuTab==='stats'){panel.innerHTML=renderStatistics()}else{
  servants=(selected==='summoner'?'<div class="castle-servants">'+
    [['bat','FLEDERMAUS','Nahkampf · Lebensraub'],['imp','FEUERKOBOLD','Feuerbälle · 30 % mehr Gold'],['spirit','GEIST','Starke Geisterfeuerbälle']].map(([id,name,role])=>
    '<button data-action="servant:'+id+'" class="servant-card '+(game.servantChoice===id?'selected':'')+'"><canvas data-companion="'+id+'" width="72" height="64" aria-hidden="true"></canvas><strong>'+name+'</strong><small>'+role+'</small></button>').join('')+'</div>' :'');
  if(classic)panel.innerHTML=
   '<details class="castle-advanced"><summary>KLASSE ANPASSEN · SPEZIALISIERUNG</summary><div class="section-label">SPEZIALISIERUNG</div><div class="specialization-grid">'+
   SPECIALIZATIONS[selected].map(spec=>{
    const unlocked=specializationUnlocked(progress,spec.id);
    const tip=game.standardDungeon&&(selected!=='summoner'||game.servantChoice==='bat')&&dungeonTips[selected];
    const description=tip&&selected==='summoner'?tip:spec.description+(tip?' · '+tip:'');
    return '<button class="specialization-card '+(game.specialization===spec.id?'active':'')+'" data-action="specialization:'+spec.id+'" '+
     (!unlocked?'disabled':'')+'><strong>'+spec.name+(game.specialization===spec.id?' ✓':'')+'</strong>'+
     '<small>'+(unlocked?description:spec.unlock==='boss'?'Besiege einen Boss':'Spiele zwei Runs')+'</small></button>';
   }).join('')+'</div>'+
   '</details><details class="castle-advanced"><summary>HERAUSFORDERUNG EINSTELLEN</summary><div class="section-label">HERAUSFORDERUNG</div><div class="challenge-grid">'+
   Object.entries(CHALLENGES).map(([id,m])=>{
    const unlocked=challengeUnlocked(progress,id);
    return '<button data-action="challenge:'+id+'" class="challenge-card '+(game.runMode===id?'active':'')+'" '+(!unlocked?'disabled':'')+'>'+
     '<strong>'+m.name+(game.runMode===id?' ✓':'')+'</strong><small>'+(unlocked?m.description:m.unlock)+
     ' · '+Math.round(m.multiplier*100)+'% Gold</small></button>';
   }).join('')+'</div>'+
   '</details><div class="section-label castle-mode-title">WÄHLE DEIN ABENTEUER</div><div class="castle-mode-list"><button data-action="normal" class="mode-toggle '+(!game.tower&&!game.endless?'selected':'')+'">⚔ NORMALER DUNGEON<small>16 Räume · 4 Kampfkammern · Boss · Händler</small></button>'+
   '<button data-action="endless" class="mode-toggle '+(game.endless?'selected':'')+'" '+(progress.bossKills<1?'disabled':'')+'>'+
     (game.endless?'✓ ENDLOS-ABSTIEG AKTIV':'∞ ENDLOS-ABSTIEG')+
     '<small>'+(progress.bossKills<1?'Besiege zuerst einen Boss':'Etagen werden schwieriger · deine Ausrüstung bleibt erhalten')+'</small></button>'+
   '<button data-action="tower" class="mode-toggle tower-toggle '+(game.tower?'selected':'')+'">'+
    (game.tower?'✓ TURM DER ZEHN PRÜFUNGEN AKTIV':'♛ TURM DER ZEHN PRÜFUNGEN')+
    '<small>10 Etagen · auf jeder Etage andere Feinde und ein Boss · der ewige Herrscher als Endgegner</small>'+
    '<small>Bestleistung: '+(progress.towerBest||0)+'/10 · Siege: '+(progress.towerWins||0)+
    (progress.towerBestTime?' · Rekord: '+fmtTime(progress.towerBestTime):'')+'</small></button></div>'+
   btn('start',game.tower?'TURM BESTEIGEN':game.endless?'ENDLOS-ABSTIEG STARTEN':'DUNGEON BETRETEN','primary')+
   '<details class="castle-advanced"><summary>VERBESSERUNGEN · '+progress.gold+' ◆</summary><div class="section-label">PERMANENTE VERBESSERUNGEN · '+progress.gold+' ◆</div><div class="meta-row">'+
   ['vitality','strength'].map(k=>'<div class="meta-card"><strong>'+label(k)+' · '+progress.upgrades[k]+'/5</strong>'+upgradeDescription(k)+
    '<button data-action="buy:'+k+'" '+(progress.gold<upgradeCost(progress,k)||progress.upgrades[k]>=5?'disabled':'')+'>'+(progress.upgrades[k]>=5?'MAXIMUM':'KAUFEN · '+upgradeCost(progress,k)+' ◆')+'</button></div>').join('')+'</div>'+
   '</details><details class="castle-advanced"><summary>KLASSENTALENTE · '+CLASSES[selected].name.toUpperCase()+'</summary><div class="section-label">KLASSENTALENTE · '+CLASSES[selected].name.toUpperCase()+'</div><div class="talent-grid">'+
   TALENTS[selected].map(t=>{
    const level=progress.talents?.[selected]?.[t.id]||0,price=talentCost(level,t),max=t.branch?1:3;
    const required=t.branch&&(progress.talents?.[selected]?.[t.requires]||0)<t.requiredLevel;
    const source=TALENTS[selected].find(x=>x.id===t.requires);
    return '<div class="talent-card '+(t.branch?'talent-branch':'')+'"><strong>'+
     (t.branch?'◆ ':'')+t.name+' · '+level+'/'+max+'</strong><small>'+t.description+'</small>'+
     (t.branch?'<small>'+(required?'BENÖTIGT: '+source?.name+' STUFE '+t.requiredLevel:'KLASSENMEISTERSCHAFT ✓')+'</small>':'')+
     '<button data-action="talent:'+selected+':'+t.id+'" '+(level>=max||required||progress.gold<price?'disabled':'')+'>'+ 
     (level>=max?'MAXIMAL':'FREISCHALTEN · '+price+' ◆')+'</button></div>';
   }).join('')+'</div>'+
   '</details><details class="castle-advanced"><summary>ERFOLGE</summary><div class="section-label">ERFOLGE · '+ACHIEVEMENTS.filter(a=>progress.achievements?.[a.id]).length+'/'+ACHIEVEMENTS.length+'</div>'+
   '<div class="achievement-list">'+ACHIEVEMENTS.map(a=>'<div class="achievement '+(progress.achievements?.[a.id]?'unlocked':'')+'">'+
     '<span>'+(progress.achievements?.[a.id]?'★':'◇')+'</span><div><strong>'+a.name+'</strong><small>'+a.description+' · '+Math.min(a.target,a.metric.split('.').reduce((v,key)=>v?.[key],progress)||0)+'/'+a.target+' · +'+(progress.persist?Math.ceil(a.reward/4):a.reward)+' ◆</small></div></div>').join('')+'</div>'+
   '</details>';
  }
  if(menuTab==='stats')panel.innerHTML=statisticsNavigation()+panel.innerHTML;
  else{
   hall(panel,selected,heroes,classic,servants,showAnimationDebug);
   if(classic&&achievementTitle())panel.querySelector('.classic108 h2').after(document.createTextNode(achievementTitle()));
   if(!classic){
    heroes.mount(panel,selected,renderer);
    panel.querySelector('[data-action=sound]').textContent=audio.enabled?'Ton an':'Ton aus';
   }
  }
 }else if(game.mode==='stageclear'){
  const stage=game.currentTowerStage();
  title.textContent='ETAGE '+game.floorDepth+' GESCHAFFT!';
  chapter.textContent=stage.boss+' BESIEGT';
  panel.innerHTML='<p>Du hast '+stage.name+' überstanden. Auf Etage '+(game.floorDepth+1)+
   ' wartet ein neuer Gegnertrupp und ein weiterer Boss. Wähle eine Stärkung für deinen Aufstieg.</p>'+
   '<p class="stage-time">NÄCHSTE ETAGE: '+towerDifficultySummary(game.floorDepth+1)+'</p>'+
   '<div class="tower-progress">'+Array.from({length:TOWER_LENGTH},(_,i)=>
    '<span class="'+(i<game.floorDepth?'cleared':i===game.floorDepth?'next':'')+'">'+(i+1)+'</span>').join('')+'</div>'+
   '<p class="stage-time">ETAGEN-BESTZEIT: '+fmtTime(progress.towerStageRecords?.[game.floorDepth])+
    ' · GESAMTZEIT: '+fmtTime(game.time)+'</p>'+
   '<div class="upgrade-grid">'+towerTransitionOptions().map(x=>{
    const relic=x.id==='sigil'?nextTowerRelic(game):null;
    const disabled=x.id==='sigil'&&!relic;
    return '<button class="upgrade-card" data-action="towerReward:'+x.id+'" '+(disabled?'disabled':'')+'>'+
     '<strong>✦ '+x.name+'</strong><span>'+x.description+
     (relic?'<small class="relic-preview">NÄCHSTES RELIKT: '+relic.name+' · '+relic.description+'</small>':'')+
     '</span></button>';
   }).join('')+'</div>';
 }else if(game.mode==='shop'){
  title.textContent='DUNGEON-HÄNDLER';chapter.textContent='SELTENE WAREN · RUN-GOLD';
  panel.innerHTML='<p>Der Händler verkauft Ausrüstung für diesen Durchgang. Dein Gold: <strong>'+game.runCoins+' ◆</strong></p>'+
   '<div class="upgrade-grid">'+game.shopStock.map(offer=>
    '<button class="upgrade-card" data-action="shop:'+offer.id+'" '+
    (offer.sold||game.runCoins<offer.price||game.player.inventory.length>=18?'disabled':'')+'>'+
    icon(offer.item)+'<strong style="color:'+RARITIES[offer.item.rarity].color+'">'+
    (offer.sold?'VERKAUFT · ':'')+safeText(offer.item.name)+'</strong>'+
    '<span>'+RARITIES[offer.item.rarity].name+' · '+describeStats(offer.item)+'</span>'+
    '<small>KAUFEN · '+offer.price+' ◆</small></button>').join('')+'</div>'+
    btn('shop:leave','HÄNDLER VERLASSEN','primary');
 }else if(game.mode==='upgrade'){
  title.textContent='RELIKT';chapter.textContent='WÄHLE DEINE MACHT';
  panel.innerHTML='<p>Die Kammer ist gesäubert. Wähle eine Verbesserung für diesen Durchgang.</p><div class="upgrade-grid">'+
   game.upgradeChoices.map(u=>'<button class="upgrade-card '+(RUN_POWERS[game.player.kind].some(r=>r.id===u.id)?'build-choice':'')+'" data-action="upgrade:'+u.id+'"><strong>✦ '+u.name+'</strong><span>'+u.description+'</span></button>').join('')+'</div>'+
   '<p class="build-summary">DEIN BUILD: '+(game.player.upgradeIds.filter(id=>RUN_POWERS[game.player.kind].some(r=>r.id===id)).map(id=>RUN_POWERS[game.player.kind].find(r=>r.id===id).name).join(' · ')||'Noch keine Klassenfähigkeit')+'</p>';
 }else if(game.mode==='shrine'){
  title.textContent='ALTER SCHREIN';chapter.textContent='DREI WEGE · EINE ENTSCHEIDUNG';
  panel.innerHTML='<p>In dieser stillen Kammer kannst du eine Gabe wählen.</p>'+
   '<div class="upgrade-grid">'+
   btn('shrine:heal','HEILUNG · 42 % LP WIEDERHERSTELLEN','secondary')+
   btn('shrine:power','SEGEN · +12 % SCHADEN FÜR DIESEN RUN','secondary')+
   btn('shrine:risk','OPFER · 20 LP FÜR SELTENE AUSRÜSTUNG','secondary',game.player.hp<=25?'disabled':'')+
   '</div>';
 }else if(game.mode==='event'){
  const room=game.activeEvent,kind=room?.eventKind;
  if(kind==='library'){
   title.textContent='VERGESSENE BIBLIOTHEK';chapter.textContent='DAS RÄTSEL DER DREI RUNEN';
   const riddles=['Ich tanze und verzehre Holz, doch ohne Nahrung sterbe ich.',
    'Ich falle vom Himmel und fülle die Flüsse, doch habe keine Gestalt.',
    'Ich erscheine nachts am Himmel und lenke die Gezeiten.'];
   panel.innerHTML='<p>In einer staubigen Schriftrolle steht:</p><p class="rune-riddle">'+riddles[room.runeAnswer]+'</p>'+
    '<p>Welche Rune löst das Siegel? Bei einer falschen Antwort verlierst du 16 LP.</p>'+
    '<div class="upgrade-grid">'+
    btn('event:rune0','ᚠ · FEUER','secondary')+
    btn('event:rune1','ᛚ · WASSER','secondary')+
    btn('event:rune2','ᛟ · MOND','secondary')+
    '</div>';
  }else if(kind==='camp'){
   title.textContent='VERLASSENES LAGER';chapter.textContent='EINE RUHEPAUSE';
   panel.innerHTML='<p>Ein warmes Feuer, alte Vorräte und eine Karte auf einem Tisch.</p><div class="upgrade-grid">'+
    btn('event:rest','AUSRUHEN · 38 % LP HEILEN','secondary')+
    btn('event:scout','KARTE LESEN · UMGEBUNG AUFDECKEN','secondary')+
    btn('event:trade','HANDEL · '+(game.journey?12:35)+' GOLD FÜR SELTENE BEUTE','secondary',game.runCoins<(game.journey?12:35)?'disabled':'')+
    '</div>';
  }else if(kind==='vault'){
   title.textContent='VERSIEGELTES GEWÖLBE';chapter.textContent='DER GOLDENE SCHLÜSSEL';
   panel.innerHTML='<p>Hinter dem Tor liegt hochwertige Ausrüstung. Du kannst einen Runenschlüssel benutzen, das Schloss bezahlen oder die Tür gewaltsam öffnen.</p>'+
    '<div class="upgrade-grid">'+
    btn('event:key','RUNENSCHLÜSSEL EINSETZEN','secondary',!game.libraryKey?'disabled':'')+
    btn('event:gold','60 GOLD ZAHLEN','secondary',game.runCoins<60?'disabled':'')+
    btn('event:force','AUFBRECHEN · 25 LP OPFERN','secondary',game.player.hp<=35?'disabled':'')+
    btn('event:leave','GEWÖLBE VERLASSEN','secondary')+'</div>';
  }else{
   title.textContent=kind==='forge'?'VERGESSENE SCHMIEDE':'VERFLUCHTER ALTAR';
   chapter.textContent=kind==='forge'?'EINE GABE DES FEUERS':'WAGEN ODER WEITERZIEHEN';
   panel.innerHTML=kind==='forge'
    ?'<p>Ein alter Amboss glüht zwischen den Ruinen. Wähle eine Belohnung.</p>'+
     btn('event:reforge','SCHMIEDEFUND · SELTENE AUSRÜSTUNG + 12 GOLD','primary')+
     btn('event:repair','RUHEPAUSE · +32 LP','secondary')
    :'<p>Der Altar fordert einen Elitekampf. Besiegst du die Gegner, winken zusätzliche Belohnungen.</p>'+
     btn('event:challenge','PRÜFUNG ANNEHMEN · STÄRKERE GEGNER','primary')+
     btn('event:leave','WEITERZIEHEN · +15 GOLD','secondary');
  }
 }else if(game.mode==='inventory'){
  title.textContent='AUSRÜSTUNG';chapter.textContent='WAFFEN · RÜSTUNG · RELIKTE';
  const p=game.player;
  const setSummary='<div class="section-label">AUSRÜSTUNGSSETS · BONI AB ZWEI TEILEN</div><div class="equip-grid">'+
   Object.entries(ITEM_SETS).map(([id,set])=>'<div class="equip-slot"><strong style="color:'+set.color+'">'+
    set.name+' · '+setPieces(p,id)+'/2'+(setPieces(p,id)>=2?' ✓':'')+'</strong><small>'+set.description+'</small></div>').join('')+'</div>';
  const buildSummary='<div class="section-label">AKTIVER BUILD</div><p>'+
   (p.masteries?.map(id=>TALENTS[p.kind].find(t=>t.id===id)?.name||id).join(' · ')||'Noch keine Meisterschaft')+
   ' · '+(p.upgradeIds.filter(id=>RUN_POWERS[p.kind].some(t=>t.id===id)).map(id=>RUN_POWERS[p.kind].find(t=>t.id===id).name).join(' · ')||'Keine Run-Fähigkeit')+'</p>';
  panel.innerHTML='<div class="inventory-list">'+inventory(p,game.runCoins)+'<details><summary>Sets und aktive Fähigkeiten</summary>'+setSummary+buildSummary+'</details></div>'+
   btn('closeInventory','ZUM SPIEL ZURÜCK','primary');
  $('model90').equippedGear=p.equipment;
 }else if(game.mode==='paused'){
  title.textContent='PAUSE';chapter.textContent='ATME DURCH';
  panel.innerHTML='<p>Der Dungeon wartet auf dich.</p>'+btn('resume','WEITERSPIELEN','primary')+btn('comfort','Optionen · Laufbericht')+btn('sound',audio.enabled?'♪ TON AN':'♪ TON AUS')+btn('menu','ZUM HAUPTMENÜ');
 }else if(game.mode==='dead'||game.mode==='victory'){
  const won=game.mode==='victory';
  title.textContent=won?(game.tower?'TURM BEZWUNGEN!':'SIEG!'):'GEFALLEN';
  chapter.textContent=won?(game.tower?'DER EWIGE HERRSCHER IST BESIEGT':'DER BOSS IST BESIEGT'):
   game.tower?'DER AUFSTIEG ENDET AUF ETAGE '+game.floorDepth:'EIN NEUER RUN WARTET';
  panel.innerHTML='<p>'+(won?
   game.tower?'Du hast alle zehn Etagen überlebt und den ewigen Herrscher endgültig besiegt!':'Du hast das Herz des Dungeons bezwungen.':
   'Deine Reise endet hier. Gesammeltes Gold und dauerhafte Verbesserungen bleiben erhalten.')+'</p>'+
   (game.tower?'<div class="tower-victory">'+(won?'♛ DER TURM IST DEIN!':'DER TURM FORDERT SEINEN TRIBUT')+
    '<small>Spielzeit: '+fmtTime(game.time)+(won&&game.towerNewRecord?' · NEUER REKORD!':'')+'</small>'+
    '<small>Persönlicher Rekord: '+(progress.towerBestTime?fmtTime(progress.towerBestTime):'Noch kein vollständiger Sieg')+
    ' · Turm-Relikte: '+game.towerRelics.length+'/6</small></div>':'')+
   '<div class="summary"><div>KAMMERN<strong>'+game.clearCount+'</strong></div><div>GOLD<strong>+'+game.earnedGold+'</strong></div><div>ETAGE<strong>'+game.floorDepth+'</strong></div></div>'+
    (progress.statistics.recentRuns.length?(()=>{
     const run=progress.statistics.recentRuns[0];
     return '<div class="run-report"><strong>DEIN RUN IM ÜBERBLICK</strong>'+
      '<span>Spielzeit: '+fmtTime(run.seconds)+' · Gegner: '+run.kills+
      ' · Bosse: '+run.bosses+'</span>'+
      '<span>Schaden: '+run.damageDealt+' verursacht · '+run.damageTaken+' erlitten</span>'+
      (game.runMode==='nohit'?'<span>'+(won?'NO-HIT SIEG ✓':'NO-HIT VERSUCH BEENDET')+'</span>':'')+'</div>';
    })():'')+
   (game.achievementsEarned?.length?'<p class="earned-achievements">NEUE ERFOLGE: '+game.achievementsEarned.map(a=>a.name+' (+'+a.reward+' ◆)').join(' · ')+'</p>':'')+
   (game.forestId?'':btn('restart','NOCH EIN RUN','primary'))+btn('sound',audio.enabled?'♪ TON AN':'♪ TON AUS')+btn('menu','ZUM HAUPTMENÜ');
 }
 if(game.forestId&&['paused','dead','victory'].includes(game.mode)){
  const q=game.rift;
  const m=game.journey;
  const report=m?'<p>'+game.region.name+' · '+m.place+' · '+(m.leg+1)+'/6 · '+(game.mode==='victory'?'✓ Gesichert':objective(game).text)+'</p>'+
   '<p>'+(game.mode!=='victory'?(m.targets?m.story:instructions[m.kind]):m.region===5&&m.kind==='boss'?ending:aftermath(m,game.region,heroes.book.state.town.atlas.choices[game.region.id]))+
   (m.sideActive?'<br>Nebenquest · '+(sideDone(game)?game.mode==='victory'?'✓ Lohn im Dorf abholen':(m.targets?'✓ Am Feuer abschließen':'✓ Rückportal nutzen'):sideGoals[game.region.id]):'')+'</p>'+
   '<details class="haul"><summary>Funde ansehen · '+game.lootLog.length+'</summary>'+game.lootLog.map(v=>{
    const old=game.player.equipment[v.item.slot];
    return '<article><strong style="color:'+RARITIES[v.rarity].color+'">'+v.name+' · St. '+v.level+' · '+RARITIES[v.rarity].name+' ('+v.where+')</strong><p>'+v.stats+'</p><p>'+lore(v.item,game.player.equipment)+'</p>'+
     (old&&old.id!==v.item.id?'<small>Angelegt · '+old.name+' · '+describeStats(old)+'</small>':'')+'</article>';
   }).join('')+'</details>':q?'<p>'+goals[q.goal]+' · Rang '+q.rank+' · '+game.region.name+'</p><p>'+
   (game.mode==='victory'?rewardText(q,q.works):game.mode==='dead'?'Stadt und Rang bleiben erhalten.':q.done?'Rückportal betreten':tasks[q.goal])+'</p>':null;
  if(m?.stock&&game.mode==='victory'){
   const finished=m.region===5&&m.kind==='boss';
   if(m.targets)title.textContent=m.n===17?'Wurzeltitan besiegt':m.n===0?'Borin ist frei':'Wegpunkt erreicht';
   chapter.textContent=finished?'Aschenwacht ist gerettet!':m.title;
   if(finished)title.textContent='Varek ist besiegt!';

   const t=heroes.book.state.town;
   const next=nextQuest(t);
   if(!next.done){
    const hint=document.createElement('p');hint.className='nextStep';
    hint.textContent=!m.region&&!m.step&&!m.leg?'Borin ist zurück! Öffne Quests in der Stadt, um die Schmiede zu bauen.':'Weiter mit „'+next.title+'“ · '+next.hint;
    panel.append(hint);
   }
   const gains=[t.wood,t.stone,t.iron,t.atlas.stock[game.region.id]].map((v,i)=>'+'+(v-m.stock[i])+' '+['Holz','Stein','Eisen',game.region.material][i]);
   panel.querySelector('p').textContent=(m.leg===5?'Kapitel':'Etappe')+' abgeschlossen · '+gains.join(' · ');
  }
  panel.insertAdjacentHTML('afterbegin',(report??(game.bossDefeated?'<p>'+game.region.npc+' gerettet · '+game.region.story+'</p>':''))+btn('town','ZURÜCK NACH ASCHENWACHT','primary'));
  if(game.mode==='victory'&&m?.targets&&m.leg<5&&heroes.book.state.town.atlas.progress===0)
   panel.insertAdjacentHTML('afterbegin',btn('followForest','IM WALD WEITER','primary'));
  panel.querySelector('[data-action="restart"]')?.remove();
 }
 // Screen-specific title sizing prevents long German headings from overflowing.
 title.classList.toggle('long-title',!isMenu&&(title.textContent||'').trim().length>17);
 if(game.mode==='menu'){
  for(const preview of panel.querySelectorAll('canvas[data-hero]')){
   if(paintClassModel(preview,0))continue;
   const frame=renderer.sprites.frame(preview.dataset.hero,'idle',0,'down');
   if(!frame)continue;
   const paint=preview.getContext('2d');if(!paint)continue;
   paint.imageSmoothingEnabled=false;paint.clearRect(0,0,32,36);paint.drawImage(frame,0,0);
  }
 }
 if(previousView){
  const sections=[...panel.querySelectorAll('.castle-advanced')];
  for(const i of previousView.expanded)if(sections[i])sections[i].open=true;
  panelShell.scrollTop=previousView.scroll;
  const list=panel.querySelector('.inventory-list');
  if(list)list.scrollTop=previousView.items;
  const target=[...panel.querySelectorAll('button[data-action]')]
   .find(button=>button.dataset.action===previousView.focused&&!button.disabled);
  target?.focus({preventScroll:true});
 }
}
$('panelContent').addEventListener('click',e=>{
 const element=e.target.closest('button[data-action]');if(!element)return;
 const [action,value,extra]=element.dataset.action.split(':');
 if(interfaceAction(game,action,value,element,refreshPanel))return;
 if(action==='classic'||action==='home'){
  classic=action==='classic';
  if(!classic){game.tower=false;game.endless=false;game.runMode='normal'}
  $('overlay').querySelector('.panel').scrollTop=0;refreshPanel();return;
 }
 if(action==='comfort'){openOptions();return}
 if(action==='followForest'&&game.mode==='victory'){town.followForest();return}
 if(action==='town'){town.enter();return}
 if(action==='animationLab'){void openAnimationLab();return;}
 if(action==='menuTab'){
  if(game.mode==='menu'&&['play','stats'].includes(value)){
   menuTab=value;
   $('overlay').querySelector('.panel').scrollTop=0;
   refreshPanel();
  }
  return;
 }
 if(action==='class'&&heroes.hero){heroes.open(value);return}
 if(action==='class'){selected=value;game.chooseClass(value)}
 if(action==='challenge')game.setChallenge(value);
 if(action==='specialization')game.selectSpecialization(value);
 if(action==='servant')game.setServant(value);
 if(action==='normal'){game.setTower(false);game.setEndless(false)}
 if(action==='endless')game.setEndless(!game.endless);
 if(action==='tower')game.setTower(!game.tower);
 if(action==='towerReward')game.chooseTowerReward(value);
 if(action==='sound'){audio.toggle();refreshPanel()}
 if(action==='event')game.chooseEvent(value);
 if(action==='shop')game.chooseShop(value);
 if(action==='start'||action==='restart')game.start(selected);
 if(action==='buy')game.purchase(value);
 if(action==='talent')game.purchaseTalent(value,extra);
 if(action==='shrine')game.chooseShrine(value);
 if(action==='equip')game.equip(value);
 if(action==='closeInventory')game.toggleInventory();
 if(action==='upgrade')game.selectUpgrade(value);
 if(action==='resume'){game.mode='playing';game.notify()}
 if(action==='menu'){classic=false;game.tower=false;game.endless=false;game.runMode='normal';game.mode='menu';game.notify()}
});
$('pauseBtn').addEventListener('click',()=>{if(game.mode==='playing'){game.mode='paused';game.notify()}});
$('inventoryBtn').addEventListener('click',()=>game.toggleInventory());
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.code==='Escape'&&!e.repeat){
  if(game.mode==='menu'&&(classic||menuTab==='stats')){classic=false;menuTab='play';game.tower=false;game.endless=false;game.runMode='normal';refreshPanel()}
  else if(game.mode==='playing'){game.mode='paused';game.notify()}
  else if(game.mode==='paused'){game.mode='playing';game.notify()}
  else if(game.mode==='inventory')game.toggleInventory();
 }
 if(input.code(e.code)==='KeyI'&&!e.repeat&&['playing','inventory'].includes(game.mode))game.toggleInventory();
 // Enter on a focused menu control should activate that control, not start a run.
 if(e.code==='Enter'&&!e.repeat&&game.mode==='menu'&&menuTab==='play'&&
  !e.target?.closest?.('button,summary,input,select,textarea,a,[role="button"]')){
  if(classic)game.start(selected);
  else if(heroes.hero)town.enter();
  else if(heroes.book)heroes.open(selected);
  else game.start(selected);
 }
});
const skillButton=document.createElement('button');
skillButton.hidden=true;skillButton.id='skillR';document.body.append(skillButton);
skillButton.onclick=()=>input.queueTechnique();
window.addEventListener('keydown',e=>{if(input.code(e.code)==='KeyR'&&!e.repeat&&game.mode==='playing'&&!animationLabOpen())input.queueTechnique()});
function updateHud(){
 const p=game.player,a=game.mode==='playing'&&p&&technique(p);
 skillButton.hidden=!a;
 if(a){
  skillButton.disabled=p.skillWait>=TECHNIQUE_BUFFER||p.charge<a.cost;
  skillButton.textContent=keyLabel(input.bindings.KeyR)+' · '+a.name+(p.skillWait>0?' · '+p.skillWait.toFixed(1)+' s':'')+' · '+resources[p.kind]+' '+Math.floor(p.charge)+'/'+p.chargeMax;
 }
 const hud=game.getHud();if(!hud)return;
 $('hpText').textContent=hud.hp+' / '+hud.maxHp+(hud.shield?'  ◈ '+Math.ceil(hud.shield):'');
 hudExtras(game.player);
 $('hpFill').style.width=Math.max(0,hud.hp/hud.maxHp*100)+'%';
 const tip=$('questTip');
 tip.hidden=!(game.journey&&game.mode==='playing'&&!game.getActiveBoss());
 if(!tip.hidden){
  const r=game.dungeon.roomAt(p.x,p.y);
  const msg=game.dungeon.forest?forestHint(game):game.exitPortal?'Geh kurz vom lila Tor weg und dann hinein.':
   r?.called&&!r.cleared?'Stell dich in den leuchtenden Kreis.':
   r?.task&&!r.cleared?instructions[r.task]:
   !game.journey.region&&!game.journey.leg&&!game.journey.step&&game.enemies.some(e=>e.hp>0)?(p.kind==='alchemist'?'Ziele mit der Maus oder dem rechten Stick. Lass los, um zu werfen.':'Halte die linke Maustaste oder ziehe den rechten Stick zum Angreifen.'):
   !game.journey.region&&!game.journey.leg&&!game.journey.step&&game.clearCount===1?'Weiche mit Shift oder dem Pfeilknopf aus. Vermeide die roten Flächen.':
   !game.journey.region&&!game.journey.leg&&!game.journey.step&&!game.clearCount?'Folge der goldenen Linie. Bewege dich mit den Pfeiltasten oder dem linken Stick.':
   'Gold markiert Ziele · ★ Schatz · + Leben';
  if(tip.textContent!==msg)tip.textContent=msg;
 }
 $('roomText').textContent=game.journey?(game.exitPortal?(game.dungeon.forest?'Lagerfeuer':'Rückportal'):objective(game).text):(hud.tower?'TURM '+hud.floor+'/10':'E'+hud.floor)+' · '+hud.rooms+' / '+(hud.totalRooms-1);
 if(game.rift){
  const q=game.rift;
  $('roomText').textContent=q.done?'Rückportal':'R'+q.rank+' · '+['Boss','Elite','Kampf','Welle'][q.goal]+' '+q.count+'/'+q.need;
 }
 $('coinText').innerHTML=hud.coins+' <span class="coin">◆</span>';
 $('inventoryBtn').textContent='RUCKSACK ('+hud.inventory+')';
 const aimFlask=game.player.kind==='alchemist';
 const attackButton=$('attackTouch');
 const art=game.player.equipment.weapon?.baseId||(aimFlask?'flask':'default');
 if(attackButton.dataset.art!==art){
  attackButton.dataset.art=art;
  attackButton.querySelector('.attack-knob').innerHTML=icon(game.player.equipment.weapon)||(aimFlask?'◎':'⚔');
 }
  attackButton.setAttribute('aria-label',aimFlask?'Flasche zielen: gedrückt halten und ziehen, loslassen zum Werfen':'Angriffsrichtung: zum Zielen ziehen und gedrückt halten');
  attackButton.title=aimFlask?'Halten und ziehen zum Zielen – loslassen zum Werfen':'In die gewünschte Angriffsrichtung ziehen und halten';
 canvas.style.cursor=game.mode==='playing'?'crosshair':'default';
 const dash=$('dashLabel'),ability=$('abilityLabel');
 dash.textContent=hud.dash>0?'DASH · '+hud.dash.toFixed(1)+'s':'DASH ✓';
 dash.classList.toggle('ready',hud.dash<=0);
 const abilityName=CLASSES[game.player.kind].ability;
 ability.textContent=keyLabel(input.bindings.KeyQ)+' · '+(hud.ability>0?hud.ability.toFixed(1)+'s':abilityName);
 ability.title=abilityName;
 ability.classList.toggle('ready',hud.ability<=0);
  const dashTouch=$('dashTouch'),abilityTouch=$('abilityTouch');
  dashTouch.disabled=hud.dash>0;
  abilityTouch.disabled=hud.ability>0;
  dashTouch.dataset.cooldown=hud.dash>0?hud.dash.toFixed(1):'';
  abilityTouch.dataset.cooldown=hud.ability>0?hud.ability.toFixed(1):'';
  dashTouch.title=hud.dash>0?'Dash in '+hud.dash.toFixed(1)+' Sekunden bereit':'Dash – Ausweichen';
  abilityTouch.title=hud.ability>0?'Ult in '+hud.ability.toFixed(1)+' Sekunden bereit':'Ult – '+abilityName;
 const states=game.player?.statuses||{};
 const statusLabels={poison:'GIFT',burn:'FEUER',stun:'BETÄUBT',slow:'LANGSAM',rot:'FÄULNIS',mark:'TODESMARKE'};
 const statuses=Object.entries(statusLabels).filter(([key])=>states[key]>0)
  .map(([key,label])=>'<span class="'+key+'">'+label+' · '+states[key].toFixed(1)+'s</span>').join('')+
  (game.giant?'<span class="giant">RIESE · '+game.giant.life.toFixed(1)+'s</span>':'');
 if($('statusHud').innerHTML!==statuses)$('statusHud').innerHTML=statuses;
 $('statusHud').classList.toggle('hidden',!statuses||game.mode!=='playing');
 const boss=hud.boss;
 $('bossHud').classList.toggle('hidden',!boss||game.mode!=='playing');
 if(boss){
  $('bossName').textContent=boss.name;
  $('bossHud').classList.toggle('final90',game.tower&&hud.floor===10||game.journey?.region===5&&game.journey.kind==='boss');
  $('bossFill').style.width=(100*boss.hp/boss.maxHp)+'%';
  $('bossPhase').textContent=boss.phase===3?'PHASE III · LETZTER ZORN':boss.phase===2?'PHASE II · ENTFESSELT':'PHASE I';
  $('bossHud').classList.toggle('enraged',boss.phase===2);
  const names={volley:'GIFT-SALVE',slam:'SCHLAG AUS DEM HIMMEL',charge:'ANSTURM',nova:'SPORENSTURM',summon:'VERSTÄRKUNG',lances:'RUNENLANZEN',triple:'DREIFACH-SCHLAG',spiral:'ARKANER WIRBEL',soulbeam:'SEELENSTRAHLEN',spiralwall:'SPIRALWELLE',blades:'FINSTERNISKLINGEN',pincer:'ZANGENANGRIFF',echo:'NACHSCHLAG',cage:'RUNENKÄFIG',fracture:'BODENSPALTEN',sweep:'KRISTALLBARRIERE',fan:'GESCHOSSFÄCHER',mark:'MARKIERTER EINSCHLAG',ring:'RUNDUM-WELLE',dash:'STURMANGRIFF',cross:'KREUZFEUER',meteor:'METEORITEN',orbit:'SPIRALSALVE',eclipse:'FINSTERNIS-NOVA'};
  const hint=$('bossHint');
  hint.textContent=boss.transitioning?'PHASENWECHSEL':boss.attack?'ACHTUNG · '+(names[boss.attack]||'BOSSANGRIFF'):'';
  hint.classList.toggle('hidden',!boss.transitioning&&!boss.attack);
 }
}
let last=0,accumulator=0,hudTime=0,lastMenuPreview=-1,lastMenuArt=-1;
function paintClassModel(preview,time){
 const model=renderer.heroes.fullBody(preview.dataset.hero);
 if(!model||model.failed)return false;
 if(preview.width!==96){preview.width=96;preview.height=108;}
 model.preview(preview.getContext('2d'),preview.width,preview.height,time);
 return true;
}
function animateMenuPreviews(now){
 if(game.mode!=='menu'||document.hidden)return;
 const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const tick=reducedMotion?0:Math.floor(now/380);
 const art=Object.keys(renderer.heroes.previews).length+(renderer.knight?.ready?10:0)+Object.keys(renderer.companions.previews).length*100;
 if(tick===lastMenuPreview&&art===lastMenuArt)return;
 lastMenuPreview=tick;lastMenuArt=art;
 for(const preview of document.querySelectorAll('#panelContent canvas[data-companion]'))renderer.companions.preview(preview.getContext('2d'),preview.dataset.companion,preview.width,preview.height,reducedMotion?0:now/1000);
 for(const preview of document.querySelectorAll('#panelContent canvas[data-hero]')){
  if(paintClassModel(preview,reducedMotion?0:now/1000))continue;
  if(preview.dataset.hero==='warrior'&&renderer.knight?.ready){
   if(preview.width!==96){preview.width=96;preview.height=108;}
   renderer.knight.preview(preview.getContext('2d'),preview.width,preview.height,now/1000);continue;
  }
  if(renderer.heroes.preview(preview.getContext('2d'),preview.dataset.hero,preview.width,preview.height,now/1000))continue;
  const sprite=renderer.sprites.frame(preview.dataset.hero,'idle',tick%4,'down');
  const paint=preview.getContext('2d');
  if(!sprite||!paint)continue;
  paint.imageSmoothingEnabled=false;
  paint.clearRect(0,0,preview.width,preview.height);
  paint.drawImage(sprite,0,0,preview.width,preview.height);
 }
}
let paintedAt=-Infinity;
function frame(now){
 pollPad();
 const interval=1000/renderer.limit;
 if(now-paintedAt<interval-.6){requestAnimationFrame(frame);return}
 paintedAt=Number.isFinite(paintedAt)?Math.max(now-interval,Math.min(now,paintedAt+interval)):now;
 const delta=Math.min(.05,(now-last)/1000||0);last=now;
 if(town.ui.open){town.tick(delta,now/1000);requestAnimationFrame(frame);return}
 if(animationLabOpen()){requestAnimationFrame(frame);return;}
 if(game.mode==='playing'){
  accumulator=simulate(accumulator,delta,stage.step);
 }else accumulator=0;
 if(game.mode==='dead'&&game.player){
  const clock=game.player.kind==='warrior'?'knightDeathElapsed':'heroDeathElapsed';
  game.player[clock]=Math.min(1.04,(game.player[clock]||0)+delta);
  $('overlay').classList.toggle('hidden',game.player[clock]<1.04);
 }
 stage.paint();
 if((game.mode==='menu'&&!document.getElementById('heroBook')?.open)||game.mode==='inventory')paintModel(renderer,now);
 animateMenuPreviews(now);
 if(now-hudTime>90){updateHud();hudTime=now}
 requestAnimationFrame(frame);
}
window.addEventListener('pagehide',()=>game.saveStatistics());
document.addEventListener('visibilitychange',()=>{if(document.hidden)game.saveStatistics()});
refreshPanel();requestAnimationFrame(frame);
if(new URLSearchParams(location.search).get('debugAnimations')==='gear')void openAnimationLab();
