import {forestChapter,forestTarget} from './wildwood.js?v=0.125.0';
import {expedition,prepareRoute} from './odyssey.js?v=0.125.0';
import {regions} from './campaign.js?v=0.124.0';
import {slots} from './workshop.js?v=0.122.0';

const tales=[
 ['Spuren im Harz','Borin hat Spuren im Wald entdeckt. Befreie den Weg zu seiner Werkstatt.',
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
  'Der Preis des Lichts','Varek hat sich mit dem letzten Splitter verbunden. Besiege ihn, bevor er die Stadt verschlingt.']
];
export function chapter(i,step,leg=5,mode=1){
 const m=expedition(i,step,leg,mode);
 const target=['weapon','armor','charm','ring1','amulet','ring2'][i];
 if(!i)return forestChapter({...m,step,target,slot:slots[target]});
 return {...m,step,title:tales[i][2*step],story:tales[i][2*step+1],target,slot:slots[target],
  goal:m.need+' Kampfräume · '+m.task+(m.marks?' ('+m.marks+')':'')};
}
export function objective(g){
 const rooms=g.dungeon.rooms,m=g.journey;
 if(g.dungeon.forest){
  const next=forestTarget(g);
  const count=m.targets.filter(i=>rooms[i].cleared).length;
  return {done:!next,text:m.zone+' · '+count+'/'+m.targets.length};
 }
 const count=rooms.filter(x=>x.type==='combat'&&x.cleared).length;
 const marks=rooms.filter(x=>x.task&&x.cleared).length;
 const extra=m.kind==='warden'&&!g.questDone?'Elite':m.kind==='boss'&&!g.bossDefeated?'Boss':marks<m.marks?'◆ '+marks+'/'+m.marks:'';
 return {done:count>=m.need&&!extra,text:'⚔ '+Math.min(count,m.need)+'/'+m.need+(extra?' + '+extra:'')};
}
export function prepareChapter(g){
 for(const room of g.dungeon.rooms){
  if(room.type==='boss'&&g.journey.kind!=='boss'){
   Object.assign(room,{type:'combat',roomLabel:'VORPOSTEN',theme:g.region.biome,rescue:null});
  }
  if(room.type==='combat')room.discovered=true;
 }
 prepareRoute(g);
}
export function clearChapterRoom(g,room){
 if(g.dungeon.forest){
  g.dungeon.arena=null;
  if(!g.journey.n&&room.id===3)g.createEffect('text',room.cx,room.cy-156,'Borin · Komm mit, wir bauen die Schmiede!','#fff3b1',4);
 }
 if(room.hoard){
  g.dropGear(room.cx+44,room.cy,true,false,true);
  g.createEffect('text',room.cx,room.cy-145,'Schatzwache besiegt · Extra-Beute','#ffd680',2);
 }
 if(room.spring){
  const p=g.player; p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.3));
  g.createEffect('text',room.cx,room.cy-145,'Quelle befreit · Leben zurück','#74ffbf',2);
 }
 if(room.type==='elite')g.questDone=true;
 if(room.type==='boss'){
  g.bossDefeated=true;g.hazards=g.hazards.filter(h=>!h.regional);
 }
 const state=objective(g);
 g.saveStatistics();
 if(state.done&&!g.exitPortal){
  const mine=g.dungeon.forest&&room.type==='boss';
  if(mine)g.dungeon.mineOpen=true;
  const exit=mine?g.dungeon.rooms[21]:room;
  if(g.dungeon.forest)g.dungeon.camp={x:exit.cx,y:exit.cy,id:exit.id};
  g.exitPortal={x:exit.cx,y:exit.cy,arming:1.1,ready:false};
  if(g.journey.kind!=='boss')g.journey.prize=g.dropGear(room.cx,room.cy,true,false,true);
  g.createEffect('text',room.cx,room.cy-100,mine?'Der Schacht ist frei! Folge den Gleisen.':g.dungeon.forest?'Geschafft · Am Feuer weiterreisen':'Etappe geschafft · Rückportal betreten','#ffe194',3);
  g.playSound('portal');
 }else if(!state.done){
  g.createEffect('text',room.cx,room.cy-110,state.text+' · +3 Holz +2 Stein +1 Eisen','#ffda91',2);
  if(g.clearCount%2===0)g.offerUpgrades();
 }
 g.notify();
}
