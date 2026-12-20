export const SPECIALIZATIONS=Object.freeze({
 warrior:[
  {id:'standard',name:'Krieger',description:'Nahkampftreffer senken kurz den erlittenen Schaden um 40 %. Der dritte Hieb verlängert den Schutz.'},
  {id:'bulwark',name:'Bollwerk',description:'+30 LP, +8 % Schutz, etwas langsamer',unlock:'runs'},
  {id:'berserker',name:'Berserker',description:'+20 % Schaden, schnellere Hiebe, -20 LP',unlock:'boss'}
 ],
 hunter:[
  {id:'standard',name:'Waldläufer',description:'Robin-Hood-Bogen · präzise Pfeile und Fernkampf'},
  {id:'marksman',name:'Armbrustschütze',description:'Langsame starke Durchschlagsbolzen, Präzision',unlock:'boss'},
  {id:'ranger',name:'Schattenjäger',description:'Kurzbogen und Dolchkombo im Nahkampf, schneller Dash',unlock:'runs'}
 ],
 mage:[
  {id:'standard',name:'Arkanmagier',description:'Magische Kettenkugeln und Arkanschlag'},
  {id:'pyromancer',name:'Feuermagier',description:'Verbrennung, Feuerfächer und Flammenexplosion',unlock:'boss'},
  {id:'cryomancer',name:'Eismagier',description:'Frostsplitter, Verlangsamung und Eisexplosion',unlock:'runs'}
 ],
 glasscannon:[{id:'standard',name:'Glaskanonier',description:'+12 % Gewehrschaden ab 180 Pixeln Abstand. Je 7 geopferte Max-LP +8 % Schaden. Im Turm kehren bis zu 14 Max-LP pro Etage zurück.'}],
 summoner:[{id:'standard',name:'Beschwörer',description:'Buchtreffer markieren Gegner für 2 Sekunden. Diener und Riese verursachen an ihnen 28 % mehr Schaden.'}],
 alchemist:[{id:'standard',name:'Alchemist',description:'Treffer mit Feuer, Gift und Frost heilen zusammen 5 LP. Nur direkte Treffer zählen.'}]
});
export function specializationUnlocked(progress,id){
 if(id==='standard')return true;
 const definition=Object.values(SPECIALIZATIONS).flat().find(x=>x.id===id);
 if(!definition)return false;
 return definition.unlock==='boss'?(progress.bossKills||0)>=1:(progress.runs||0)>=2;
}
export function validSpecialization(kind,id){
 return !!SPECIALIZATIONS[kind]?.some(x=>x.id===id);
}
export function applySpecialization(player,id){
 player.specialization=validSpecialization(player.kind,id)?id:'standard';
 switch(player.specialization){
  case 'bulwark':player.maxHp+=30;player.hp+=30;player.guard=Math.min(.65,player.guard+.08);player.speed-=10;break;
  case 'berserker':player.maxHp=Math.max(25,player.maxHp-20);player.hp=Math.min(player.hp,player.maxHp);player.damage*=1.2;player.attackDelay*=.9;break;
  case 'marksman':player.crit=Math.min(.8,player.crit+.08);player.damage*=1.32;player.attackDelay*=1.35;player.speed-=10;break;
  case 'ranger':player.speed+=22;player.attackDelay*=.88;break;
  case 'pyromancer':player.damage*=1.1;break;
  case 'cryomancer':player.damage*=.93;player.attackDelay*=1.03;break;
 }
}
