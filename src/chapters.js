import {regions} from './campaign.js';
import {slots} from './workshop.js';

const tales=[
 ['Spuren im Harz','Borins Hammer hallt unter den Bäumen. Schlag einen Weg frei und bring den Schmied heim.',
  'Der letzte Wagen','Borin erkennt die Wagenspur. Bei der alten Köhlerei bewachen die Plünderer sein Werkzeug.',
  'Unter dem Stamm','Der Zimmermann sitzt zwischen lebenden Wurzeln fest. Brecht den Bann des Titanen.'],
 ['Der stille Schacht','Ein leerer Förderkorb kommt ans Licht. Aus dem Schacht klopft jemand um Hilfe.',
  'Ein Funke im Staub','Ohne Licht ist der Pumpenraum verloren. Die Schachtwache trägt die letzte Lampe.',
  'Rost und Blut','Der Meister hält das Fluttor allein. Zerschlagt den Koloss, bevor das Seil reißt.'],
 ['Schwarzes Wasser','Ein dunkler Film treibt auf dem Dorfbrunnen. Folgt dem Gift durch das Schilf.',
  'Das letzte Fläschchen','Die Alchemistin hat eine Probe versteckt. Holt sie aus dem Nest der Sporenwache.',
  'Fauler Puls','Unter jedem Steg schlägt dasselbe Herz. Trennt es von der Quelle.'],
 ['Die blaue Spur','Das Gegengift lässt fremde Schrift auf dem Eis leuchten. Sichert den Pass.',
  'Die fehlende Zeile','Am Pass fehlt die letzte Rune. Die Eiswache hat sie in ihr Lager verschleppt.',
  'Das gebrochene Siegel','Der Runenmeister kann das Eis schließen, wenn ihr den Wächter bindet.'],
 ['Glocken ohne Klang','Das Wappen weist zur verlassenen Kathedrale. Befreit den Weg zum Chor.',
  'Der verbotene Rat','In der Chronik fehlt eine Seite. Der letzte Schreiber verteidigt sein Geheimnis.',
  'Die sechste Stimme','Die Gelehrte hört einen Ruf hinter der Rosette. Brecht das Siegel des Rates.'],
 ['Hinter dem Spiegel','Die Straßen Aschenwachts schweben in Splittern vor euch. Findet einen festen Pfad.',
  'Heimkehr','Die Hüterin braucht einen Anker für die Rückkehr. Nehmt ihn der Bruchwache ab.',
  'Der Preis des Lichts','Die Hüterin hält das letzte Portal offen. Zerstört den Kern, bevor die Stadt zerfällt.']
];
export function chapter(i,step){
 const r=regions[i],need=[3,3,4][step]+(i>=3?1:0);
 const target=['weapon','armor','charm','ring1','amulet','ring2'][i];
 return {step,need,title:tales[i][2*step],story:tales[i][2*step+1],target,slot:slots[target],
  goal:need+' Kampfräume'+['',' + Elite für '+r.quest,' + '+r.boss][step],
  size:10+step+(i>=3?1:0),gold:[15,19,30][step]+i*2};
}
export function objective(g){
 const rooms=g.dungeon.rooms,m=g.journey;
 const count=rooms.filter(x=>x.type==='combat'&&x.cleared).length;
 const extra=m.step===1?!g.questDone?'Elite':'':m.step===2&&!g.bossDefeated?'Boss':'';
 return {done:count>=m.need&&!extra,text:'Kampf '+Math.min(count,m.need)+'/'+m.need+(extra?' + '+extra:'')};
}
export function prepareChapter(g){
 for(const room of g.dungeon.rooms){
  if(room.type==='boss'&&g.journey.step!==2){
   Object.assign(room,{type:'combat',roomLabel:'VORPOSTEN',theme:g.region.biome,rescue:null});
  }
  if(room.type==='combat')room.discovered=true;
 }
}
export function clearChapterRoom(g,room){
 if(room.type==='elite')g.questDone=true;
 if(room.type==='boss'){
  g.bossDefeated=true;g.hazards=g.hazards.filter(h=>!h.regional);
 }
 const state=objective(g);
 g.saveStatistics();
 if(state.done&&!g.exitPortal){
  g.exitPortal={x:room.cx,y:room.cy,arming:1.1,ready:false};
  if(g.journey.step!==2)g.journey.prize=g.dropGear(room.cx,room.cy,true);
  g.createEffect('text',room.cx,room.cy-100,'Kapitel geschafft · Rückportal betreten','#ffe194',3);
  g.playSound('portal');
 }else if(!state.done){
  g.createEffect('text',room.cx,room.cy-110,state.text+' · +3 Holz +2 Stein +1 Eisen','#ffda91',2);
  if(g.clearCount%2===0)g.offerUpgrades();
 }
 g.notify();
}
