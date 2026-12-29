export const stagesPerChapter=6;
export const modes=[
 {name:'Geschichte',hp:.8,damage:.72,pay:0},
 {name:'Abenteuer',hp:1,damage:1,pay:4},
 {name:'Verderbnis',hp:1.32,damage:1.22,pay:10}
];
export const acts=[
 ['Harzpfad|Eulenhang|Fuchsbau|Spechtgrund|Rauchlichtung|Ambosswiese','Karrenfurt|Holzlager|Finsterhain|Alte Schneise|Rußpfad|Köhlerei','Dornwall|Ahnenhain|Faulholz|Wurzelsteg|Harzquelle|Herzbaum','Die Moorklaue','Soll Borin die Glut für die Wache oder für die Werkstatt retten?','Wache','Werkstatt','Fenjas verlorene Karten','Die eingezeichnete Furt spart den Fuhrleuten einen Tagesmarsch.'],
 ['Staubtor|Seilwinde|Erzrutsche|Salzgewölbe|Roter Stollen|Förderkorb','Pilzschacht|Stützwerk|Zinngrube|Silberlauf|Blinder Gang|Lampenkammer','Wasserrad|Schieferader|Dampfschacht|Hohlraum|Schleuse|Fluttor','Grubenfürst Urd','Wohin leitest du den letzten Dampf?','Zu den Schutzschilden','Zur Erzwaschanlage','Jorins verschütteter Zug','Im Kohlenwagen liegt ein Brief des Rates. Er ordnete die Flutung an.'],
 ['Brunnenmund|Erlenbruch|Mückensee|Schilffurt|Trübwasser|Wasserader','Grüner Dunst|Torfwall|Krötenteich|Pestgarten|Blütenpfad|Sporennest','Fäulnissteg|Schwarze Bucht|Sickergrund|Moorauge|Pilzdom|Herzkammer','Die Schilfwitwe','Die erste Essenz reicht für genau eine Lieferung. Wer erhält sie?','Die Heiler','Die Sammler','Rikas verschwundene Kräuter','Zwischen den Kräutern findest du Eiskristalle. Sie schmelzen auch im Feuer nicht.'],
 ['Gletscherrand|Sturmgrat|Blauklamm|Schneefeld|Lawinengang|Passwacht','Eisspalte|Schmelzsee|Spiegelfels|Kältegrab|Runensteg|Frostlager','Nordhang|Glasgrat|Stille Höhle|Schneekrone|Weiße Pforte|Siegelspitze','Skadi vom Grat','Die Runentafel kann nur einen Schwur tragen. Welchen wählst du?','Schutz der Reisenden','Wohlstand der Stadt','Falks letzte Patrouille','Der Kompass der Patrouille zeigt zur Kathedrale. Im Deckel steckt ein Stück Glas.'],
 ['Pilgerweg|Votivhof|Kreuzgang|Glockenturm|Langhaus|Chor','Sakristei|Tintenhalle|Büßersteg|Schriftgewölbe|Ratssaal|Archiv','Krypta|Beinhaus|Kapelle|Sternentreppe|Glasgang|Rosette','Kantor Veit','Wem vertraust du das Geständnis des Rates an?','Der Stadtwache','Der Gilde','Nelas verbotene Schriften','Die Tinte verrät eine siebte Unterschrift. Die Hüterin widersprach dem Rat.'],
 ['Scherbenufer|Falscher Markt|Leerer Kai|Zerfallene Gasse|Gegenlicht|Spiegelfurt','Kettenpfad|Echowand|Stummer Hof|Schattenhafen|Nachtstrom|Ankerwacht','Schwarzer Saum|Letzte Brücke|Leerenstrom|Sternengrab|Innenring|Bruchherz','Dein Echo','Wem überlässt du die Kontrolle über die offenen Tore?','Der Hüterin','Den Bewohnern','Sivs Schiff ohne Schatten','Im Logbuch steht dein Name. Diesmal kehrt das Schiff mit der ganzen Mannschaft zurück.']
].map(([a,b,c,warden,question,shield,yieldName,side,epilogue])=>({places:[a,b,c].map(x=>x.split('|')),warden,question,shield,yieldName,side,epilogue}));
export const foes=[
 ['mushroom','brute','burrower'],['bulwark','goblin','sentinel'],['burrower','slime','hexer'],
 ['wraith','scout','archer'],['sentinel','cultist','chanter'],['hexer','assassin','wraith']
];
export const enemyLabels=['Pilze · Brecher · Gräber','Schildwachen · Goblins · Wächter','Gräber · Schleime · Hexer','Geister · Späher · Bogenschützen','Wächter · Kultisten · Sänger','Hexer · Assassinen · Geister'];
const types=['patrol','rescue','seal','guard','hunt'];
export function legOf(a,i,step){
 const n=i*3+step;
 if(a.replay===n)return a.replayLeg||0;
 return a.progress===i&&a.step===step?a.leg:5;
}
export function expedition(i,step,leg,mode=1){
 const last=leg===5,first=!i&&!step&&!leg;
 const kind=last?['rescue','warden','boss'][step]:types[(leg+step*2+i)%5];
 const need=first?3:7+i+Math.floor((leg+step)/3);
 const marks={patrol:0,rescue:3,seal:4,guard:3,hunt:4,warden:0,boss:0}[kind];
 const task={patrol:'Freie Route · Kammern sichern',rescue:'Gefangene an den markierten Lagerfeuern retten',
  seal:'Nach dem Kampf im Kreis bleiben, bis das Siegel leuchtet',guard:'Markierte Stellungen gegen drei Wellen halten',
  hunt:'Markierte Hauptleute besiegen',warden:'Zwischenboss · '+acts[i].warden,boss:'Gebietsboss besiegen'}[kind];
 return {kind,leg,mode,marks,task,place:acts[i].places[step][leg],need,size:Math.min(24,need+9),
  gold:(first?15:last?18:7)+i+modes[mode].pay,region:i};
}
export function initChronicle(t){
 const a=t.atlas;
 a.playSeconds??=0;
 if(!Number.isFinite(a.playSeconds)||a.playSeconds<0)throw Error('Ungültige Spielzeit');
 a.leg??=0;a.replayLeg??=0;a.choices??=Array(6).fill(null);a.errands??=Array(6).fill(0);
 t.patrons??=[0,0,0];t.voyage??=null;
 const ok=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
 if(!ok(a.leg,5)||!ok(a.replayLeg,5)||!Array.isArray(a.choices)||a.choices.length!==6||!a.choices.every(x=>x===null||ok(x,1))||
 !Array.isArray(a.errands)||a.errands.length!==6||!a.errands.every(x=>ok(x,3))||
 !Array.isArray(t.patrons)||t.patrons.length!==3||!t.patrons.every(x=>ok(x,6)))throw Error('Ungültige Chronik');
}
export function checkpoint(t,e){
 const a=t.atlas,i=a.region,n=i*3+t.mission;
 if(a.errands[i]===1&&e.side)a.errands[i]=2;
 if(a.choices[i]===1)t.iron+=2;
 if(t.voyage.leg<5){
  if(a.replay===n)a.replayLeg++;
  if(i===a.progress)a.leg++;
  return false;
 }
 if(a.replay===n)a.replayLeg=0;
 if(i===a.progress)a.leg=0;
 return true;
}
export function prepareRoute(g){
 const m=g.journey,rooms=g.dungeon.rooms;
 const fights=rooms.filter(x=>x.type==='combat').sort((a,b)=>a.encounterTier-b.encounterTier||a.id-b.id);
 if(m.region===1&&m.sideActive)for(let j=0;j<3;j++)fights[1+j*3].cache=true;
 for(let j=0;j<m.marks;j++){
  const room=fights[Math.floor((j+.5)*fights.length/m.marks)];
  room.task=m.kind;room.roomLabel={guard:'BASTION',rescue:'GEFANGENE',seal:'SIEGEL',hunt:'HAUPTMANN'}[m.kind];
 }
 if(m.leg||m.step||m.region){
  const optional=fights.filter(r=>!r.task&&!r.cache&&r.links.length===1);
  const hoard=optional.pop();
  if(hoard){hoard.hoard=true;hoard.roomLabel='SCHATZWACHE'}
  const spring=fights.find(r=>!r.task&&!r.hoard&&!r.cache&&r.encounterTier>=1);
  if(spring){spring.spring=true;spring.roomLabel='HEILQUELLE'}
 }
 for(const room of rooms){
  room.discovered=true;
  if(room.type==='elite'&&m.kind==='warden')room.champion=acts[m.region].warden;
  if(room.type==='combat'&&room.encounterTier>1&&room.id%3===0)room.encounterStyle=['ambush','fortified','mixed','ranged','arcane','ambush'][m.region];
 }
}
export function tuneRoute(g,e,room){
 const m=g.journey;if(!m)return;
 const mode=modes[m.mode],champion=room.champion&&e.elite;
 e.hp=e.maxHp=Math.ceil(e.maxHp*(g.expedition?.healthScale??1)*mode.hp*(1+m.region*.045)*(champion?1.9:1));
 e.damage*=mode.damage*(1+m.region*.035)*(g.player.kind==='warrior'?.84:1);
 if(g.dungeon.forest&&room.main&&m.mode===0&&m.n<3){
  e.damage*=[.62,.76,.9][m.n];
 }
 if(champion){
  e.champion=room.champion;e.ringTimer=2;
  g.createEffect('text',e.x,e.y-74,e.champion,g.region.color,3);
 }
}
export function hazards(g,dt){
 for(const e of g.enemies)if(e.hp>0&&e.champion){
  e.ringTimer-=dt;
  if(e.ringTimer>0)continue;
  e.ringTimer=e.hp<e.maxHp/2?2.7:4;
  for(let j=0;j<=g.region.id+2;j++){
   const a=j*2.4+g.time,x=g.player.x+Math.cos(a)*j*22,y=g.player.y+Math.sin(a)*j*22;
   if(g.dungeon.canMove(x,y,6))g.hazards.push({x,y,radius:36,time:1.5,maxTime:1.5,damage:10+g.region.id,color:g.region.color,regional:true});
  }
 }
}
// A task keeps the doors sealed until all waves or the interaction have finished.
export function taskPending(g,r,dt){
 if(!g.dungeon.forest&&r.task==='guard'&&(r.round||0)<2){
  r.round=(r.round||0)+1;r.reinforcements=3+r.round;r.waveTimer=1;r.waveWarned=false;
  g.createEffect('text',r.cx,r.cy-95,'Welle '+(r.round+1)+' / 3','#ffdf85',2);return true;
 }
 if(r.task!=='seal'&&r.task!=='rescue')return false;
 const inside=Math.hypot(g.player.x-r.cx,g.player.y-r.cy)<58;
 r.channel=(r.channel||0)+(inside?dt:0);
 if(!r.called){g.createEffect('text',r.cx,r.cy-90,'In den Kreis treten',g.region.color,3);r.called=true}
 return r.channel<(r.task==='seal'?2.4:.5);
}
export function objectiveArt(c,g){
 const r=g.dungeon.roomAt(g.player.x,g.player.y);
 if(!r||r.cleared)return;
 if(r.cache){c.save();c.fillStyle='#ffdc80';c.font='bold 14px system-ui';c.fillText('Verschütteter Zug',r.cx-60,r.cy+85);c.restore()}
 if(!r.task)return;
 c.save();c.translate(r.cx,r.cy);c.lineWidth=4;c.strokeStyle=g.region.color;
 c.beginPath();c.arc(0,0,58,0,Math.PI*2);c.stroke();
 if(r.channel){c.strokeStyle='#fff';c.beginPath();c.arc(0,0,50,0,Math.PI*2*r.channel/(r.task==='seal'?2.4:.5));c.stroke()}
 c.font='bold 14px system-ui';c.fillStyle='#ffecb3';c.textAlign='center';c.fillText(r.called?'Im Kreis bleiben':r.roomLabel,0,-68);
 if(r.task==='rescue'){
  c.fillStyle='#d5975e';c.fillRect(-8,-18,16,19);c.fillStyle='#ffddae';c.fillRect(-6,-30,12,12);
  for(let j=-15;j<=15;j+=6){c.fillStyle='#767888';c.fillRect(j,-34,3,36)}
 }
 c.restore();
}

export const sideGoals=[
 'Besiege Graufang in der Wolfshöhle und finde Fenjas Versteck im Süden.',
 'Räume die drei mit einem weißen Kreuz markierten Stollen.',
 'Öffne die Schatzkammer und ruhe dich im Lager aus.',
 'Erreiche nach der Fallenhalle die Elitekammer und gewinne den Kampf.',
 'Löse das Rätsel in der Bibliothek und sichere die Schatzkammer.',
 'Überstehe die Prüfung im Ereignisraum und besiege die Elite.'
];
export function sideDone(g){
 const rooms=g.dungeon.rooms;
 const cleared=type=>rooms.some(r=>r.type===type&&r.cleared);
 return [
  (g.dungeon.forest?rooms[5].cleared:g.questDone)&&cleared('treasure'),
  rooms.filter(r=>r.cache&&r.cleared).length===3,
  cleared('treasure')&&g.journey.rested,
  g.journey.snowPatrol,
  g.libraryKey&&cleared('treasure'),
  g.questDone&&rooms.some(r=>r.eventKind==='trial'&&r.type==='combat'&&r.cleared)
 ][g.region.id]===true;
}
export function timeLabel(a){
 const minutes=Math.floor((a.playSeconds||0)/60);
 return Math.floor(minutes/60)+' h '+minutes%60+' min in Kampagnengebieten';
}
export const incidents=[
 ['Borin hält dir seine leere Hand hin. „Meinen Hammer haben sie auf den letzten Wagen geladen.“','Im Griff stecken zwei Kerben. Borin kennt das Zeichen der Bergleute. Unter dem Herzbaum muss ein Schacht liegen.'],
 ['Über den stillen Schienen hängt ein Vogelkäfig. Die Tür steht offen. Aus dem Schacht kommt der Ruf eines Kindes.','Urd trug die Grubenlampe bis zuletzt. Im Licht erkennst du eine Hand am Hebel des Fluttors.'],
 ['Die Alchemistin hat weiße Fäden ins Schilf gespannt. Nur der Faden am Nordufer ist schwarz geworden.','Rika stellt die Probe auf den Herd. An der Außenseite der Flasche bildet sich Eis.'],
 ['Eine Lawine legt eine Treppe frei. Auf jeder Stufe steht derselbe Name. Der Rat hat hier schon einmal gegraben.','Die letzte Zeile ist eine Warnung. „Wer alle Tore zugleich öffnet, trägt die Stadt ins Nichts.“'],
 ['Auf der Orgelempore steht ein leerer Stuhl. In die Lehne ist das Zeichen der Hüterin geritzt.','Veit gibt dir den Schlüssel. „Sie wollten eine Stadt ohne Grenzen. Jetzt steht sie auf beiden Seiten des Bruchs.“'],
 ['Du siehst den Markt durch das Wasser. Die Menschen am Ufer folgen deinen Bewegungen mit einer Sekunde Verspätung.','Dein Echo lässt den Anker fallen. Auf seiner Rückseite steht der Name eines Menschen, der zu Hause auf dich wartet.']
];
export function aftermath(m,r,choice){
 if(m.targets&&m.leg!==5)return ['Borin ist frei. Seine Schmiede kannst du jetzt im Handwerkerviertel bauen.','Die Holzfäller zeigen dir, wo die Räuber den Fluss überquerten.','Mit der Glut entfacht Borin das Wachfeuer. Im Süden heulen Wölfe.','Im Fell des Leitwolfs glitzert der Staub einer Rune.','Die Steine flüstern die Namen der verschwundenen Fuhrleute.',null,'Am Wagen klebt schwarzes Moos vom Mondbrunnen.','Die Sporen stammen aus einem Ofen nahe den Ruinen.','Die Hauptleute trugen gefälschte Karten. An der Mühle wartet ein Zeuge.','Ein Händler sah die Räuber mit einem schweren Hammer.','Die Händler verraten das Versteck der Moorklaue.',null,'Unter den Dornen liegt das Wappen von Varek.','Varek hat den Herzbaum mit drei Siegeln gefesselt.','Die Wurzeln lockern sich. Zwischen ihnen ruft jemand um Hilfe.','Der Zimmermann kennt einen Weg durch den Hain.','Der Weg zum Herzbaum ist frei.'][m.n];
 if(m.leg!==5)return m.place+' gesichert. Nächster Halt · '+acts[r.id].places[m.step][m.leg+1]+'.';
 if(m.step<2)return incidents[r.id][m.step];
 const ally=choice===1?acts[r.id].yieldName:acts[r.id].shield;
 return r.story+' Das Banner am Tor erinnert an deine Wahl · '+ally+'.';
}
