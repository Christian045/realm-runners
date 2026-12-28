import {ITEM_SETS,setPieces} from './buildcraft.js';
import {generateItem} from './loot.js?v=0.122.0';
import {enrich} from './workshop.js?v=0.122.0';
import {regions} from './campaign.js?v=0.122.0';

export const relics=[
 ['Dornenschwur','Jeder fünfte Treffer gibt 8 Schild.','hp',6,'LP','bastion'],
 ['Sternenspalter','Gegen Elite und Bosse +18 % Schaden.','damage',2,'Kraft','ember'],
 ['Moorlicht','Jeder sechste Treffer heilt 5 LP, außer bei Fäulnis.','leech',.005,'Lebensraub','tempest'],
 ['Winterglas','Bei jedem vierten Treffer verlangsamt sich das Ziel für 2 s.','speed',5,'Tempo','tempest'],
 ['Abendgeläut','Jeder fünfte Treffer verkürzt die Spezialabklingzeit um 1 s.','guard',.012,'Schutz','bastion'],
 ['Rissstern','Gegen Ziele unter 35 % LP +25 % Schaden.','crit',.018,'Krit','ember']
].map(([name,power,key,n,stat,set])=>({name,power,key,n,stat,set,bonus:'+'+(n<1?+(n*100).toFixed(2)+' %':n)+' '+stat}));
const classTitles={warrior:'Klinge',mage:'Stab',hunter:'Bogen',alchemist:'Kolben',summoner:'Grimoire',glasscannon:'Karabiner'};
export const weaponName=(i,kind)=>relics[i].name+' · '+classTitles[kind];
const third={ember:'Dreifach · +12 % gegen brennende Ziele',tempest:'Dreifach · Jeder vierte Treffer verkürzt den Dash um 0,25 s',bastion:'Dreifach · Beim Dash 4 LP heilen'};
export function regional(item,i){
 const r=relics[i];item.origin=i;
 item.stats[r.key]=+((item.stats[r.key]||0)+r.n).toFixed(4);
 item.name+=' · '+regions[i].material;
 return item;
}
export function trophy(random,kind,i){
 const w=enrich(generateItem(random,6+i,kind,true,true,'weapon','legendary'),random);
 regional(w,i);w.name=weaponName(i,kind);w.relic=i;w.setId=relics[i].set;w.locked=true;
 return w;
}
export function lore(item,equipment={}){
 const lines=[];
 if(item.origin!=null)lines.push(regions[item.origin].name+' · '+relics[item.origin].bonus+' eingerechnet');
 if(item.relic!=null)lines.push(relics[item.relic].power);
 if(item.setId){
  const n=setPieces({equipment},item.setId),set=ITEM_SETS[item.setId];
  lines.push(set.name+' · '+n+' getragen · '+set.description+' · '+third[item.setId]);
 }
 return lines.join(' / ');
}
export function hitPower(p,e){
 const i=p.equipment?.weapon?.relic;
 const n=p.relicHits=(p.relicHits||0)+1;
 if(i===0&&n%5===0)p.shield=Math.max(8,p.shield||0);
 if(i===2&&n%6===0&&!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+5);
 if(i===3&&n%4===0)e.slow=Math.max(e.slow||0,2);
 if(i===4&&n%5===0)p.abilityCooldown=Math.max(0,p.abilityCooldown-1);
 if(n%4===0&&setPieces(p,'tempest')>=3)p.dashCooldown=Math.max(0,p.dashCooldown-.25);
 const set=e.burn>0&&setPieces(p,'ember')>=3?1.12:1;
 return set*(i===1&&(e.elite||e.type==='boss')?1.18:i===5&&e.hp<.35*e.maxHp?1.25:1);
}
export function dashPower(p){
 if(setPieces(p,'bastion')>=3&&!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+4);
}
