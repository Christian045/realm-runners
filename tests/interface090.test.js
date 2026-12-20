import test from 'node:test';
import assert from 'node:assert/strict';
import {generateItem,manageGear,RARITIES} from '../src/loot.js';
import {CLASSES} from '../src/data.js';
test('six tiers and class relics',()=>{
 assert.equal(Object.keys(RARITIES).length,6);
 for(const kind of Object.keys(CLASSES)){
  const item=generateItem(()=>.1,2,kind,false,true);
  assert.equal(item.slot,'weapon');assert.ok(item.classes.includes(kind)&&item.affix);
  assert.equal(generateItem(()=>.45,0,kind).rarity,'uncommon');
 }
});
test('shards, upgrade cap, protected gear and no double sale',()=>{
 const a=generateItem(()=>.2),b=generateItem(()=>.3);
 const player={equipment:{weapon:a},inventory:[a,b]};
 const g={mode:'inventory',player,runCoins:0,notify(){}};
 for(const op of ['sell','salvage','forge'])assert.equal(manageGear(g,a.id,op),false);
 assert.ok(manageGear(g,b.id,'salvage'));assert.equal(player.shards,3);
 player.equipment.weapon=null;
 assert.ok(manageGear(g,a.id,'forge'));assert.equal(player.shards,0);
 assert.equal(manageGear(g,a.id,'forge'),false);
 player.shards=100;
 for(let i=0;i<2;i++)assert.ok(manageGear(g,a.id,'forge'));
 assert.equal(manageGear(g,a.id,'forge'),false);
 assert.ok(manageGear(g,a.id,'sell'));assert.equal(manageGear(g,a.id,'sell'),false);
});
