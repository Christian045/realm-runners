import {regions} from './campaign.js?v=0.124.0';
import {chapter} from './chapters.js?v=0.125.0';

export const arc=[
 'Varek hat das Stadttor zerbrochen. Folge Borins Hammerschlägen. Er weiß, wo der erste Splitter liegt.',
 'Borin hat Vareks Zeichen auf einer Schiene gefunden. Bring die Pumpen in Gang, bevor die Mine vollläuft.',
 'Das Wasser aus der Mine vergiftet den Brunnen. Finde die Alchemistin und rette das Dorf.',
 'Im klaren Wasser erscheint eine Karte. Sie führt über den Pass zu Vareks Versteck.',
 'Die Glocken rufen Vareks Wachen. Befreie die Gelehrte. Nur sie kennt das letzte Tor.',
 'Varek zieht Aschenwacht in den Abgrund. Hol den letzten Splitter und bring alle nach Hause.'
];
export const ending='Varek ist besiegt. Borin setzt die sechs Splitter zusammen. Zum ersten Mal läuten die Glocken zum Fest. Die Tore gehören wieder euch.';
export const instructions={
 patrol:'Besiege alle Gegner im markierten Raum.',
 rescue:'Besiege die Wachen. Stell dich dann zu den Gefangenen.',
 seal:'Besiege die Gegner und bleib im leuchtenden Kreis.',
 guard:'Halte drei Angriffswellen pro Stellung aus.',
 hunt:'Besiege die Hauptleute in den goldenen Räumen.',
 warden:'Besiege den Wächter mit dem goldenen Zeichen.',
 boss:'Sichere die Räume. Besiege dann den Boss.'
};
export function nextQuest(t){
 const a=t.atlas,done=a.progress===6&&a.replay==null;
 if(done)return {done,title:'Aschenwacht ist gerettet',hint:'Öffne Quests für neue Abenteuer.',story:ending};
 const n=a.replay??a.progress*3+a.step,i=Math.floor(n/3),leg=a.replay==null?a.leg:a.replayLeg;
 const m=chapter(i,n%3,leg,0);
 return {done:false,i,m,title:m.title,story:arc[i],hint:(i?'Zum Tor „'+regions[i].name+'“':'Waldtor beim Sägewerk')+' · '+m.place+' ('+(leg+1)+'/6)'};
}
export function lesson(t,h){
 if(t.atlas.progress===6)return null;
 if(!t.smith)return ['Finde Borin','Verteidige das Stadttor. Folge der goldenen Spur zum Holzfällerlager und befreie Borin.','guide'];
 if(!t.forge)return ['Hilf Borin','Borin hat dir Material mitgebracht. Baue seine Schmiede im Handwerkerviertel.','forge'];
 if(!h.bag.some(v=>v.slot==='weapon'&&v.quality>0)&&t.atlas.progress===0&&t.atlas.step===0)return ['Mach deine Waffe stärker','Wähle bei Borin „Schärfen“. Du brauchst 3 Eisen und 15 Gold.','forge'];
 if(!t.levels.homes)return ['Ein Zuhause für die Familien','Baue im Rathaus das erste Wohnhaus. Dann ziehen zwei Leute ein.','hall'];
 if(t.stage<2)return ['Vergrößere dein Dorf','Sammle im Dungeon Material. Im Rathaus zeigt dir „Stadt erweitern“, was noch fehlt.','hall'];
 if(!t.jobs.some(Boolean))return ['Holt Holz für den Winter','Baue im Rathaus den Holzfäller. Gib dann unter „Bewohner“ jemandem diese Arbeit.','hall'];
 return null;
}
// Route to the nearest useful room through actual doors, including backtracking.
export function trail(g){
 const m=g.journey,d=g.dungeon;
 if(!m||!d||d.forest&&!d.tutorial)return [];
 const from=d.roomAt(g.player.x,g.player.y);
 if(!from)return [];
 const target=m.targets?.find(id=>!d.rooms[id].cleared);
 const need=d.rooms.filter(r=>r.type==='combat'&&r.cleared).length<m.need;
 const wanted=r=>g.exitPortal?r.cx===g.exitPortal.x&&r.cy===g.exitPortal.y:
  m.targets?r.id===target:!r.cleared&&(r.task||need&&r.type==='combat'||!need&&(m.kind==='boss'&&r.type==='boss'||m.kind==='warden'&&r.type==='elite'));
 const paths=[[from]],seen=new Set([from.id]);
 for(const path of paths){
  const r=path.at(-1);
  if(wanted(r))return path;
  for(const id of r.links)if(!seen.has(id)){seen.add(id);paths.push([...path,d.rooms[id]])}
 }
 return [];
}
