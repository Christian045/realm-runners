import test from 'node:test';
import assert from 'node:assert/strict';
import {roster,KEY,restoreGear,level} from '../src/characters.js';
import {CLASSES} from '../src/data.js';
import {Game} from '../src/game.js';
import {generateItem,equipItem} from '../src/loot.js';
import {defaultProgress} from '../src/progression.js';
function memory(){
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
for(const kind of Object.keys(CLASSES))test(kind+' persists gear across two heroes of same class',()=>{
 const db=memory(),r=roster(db);r.create('A',kind);
 const a=r.active,progress=a.progress;
 progress.persist=p=>r.save(progress,p);
 progress.restore=p=>restoreGear(p,r.active);
 const game=new Game(progress,{});game.start(kind,10);
 const item=generateItem(()=>0,1,kind);
 game.player.inventory.push(item);equipItem(game.player,item);
 const dmg=game.player.damage;
 game.runCoins=100;game.finish(true);
 assert.equal(level(r.active),2);
 r.create('B',kind);assert.equal(r.active.bag.length,0);assert.equal(level(r.active),1);
 assert.ok(r.state.town.gold>=100);r.select(a.id);
 game.start(kind,20);assert.equal(game.player.damage,dmg);
 assert.equal(roster(db).active.bag[0].id,item.id);
 assert.throws(()=>r.transfer(item.id,false));
});
test('migration, conflicts, backup, import and deletion',()=>{
 const db=memory(),r=roster(db),old=defaultProgress();old.gold=42;
 r.create('A','warrior',old);const stale=roster(db);
 assert.throws(()=>r.create('B','warrior',old));
 assert.throws(()=>r.create('<bad>','mage'));
 assert.throws(()=>r.create('bad','constructor'));
 r.rename(r.active.id,'Neu');assert.throws(()=>stale.select(null));
 assert.throws(()=>r.restore('{}'));assert.equal(r.active.name,'Neu');
 const backup=r.backup();r.remove(r.active.id);assert.equal(r.state.town.gold,42);
 r.restore(backup);assert.equal(r.active.name,'A');
 db.setItem=()=>{throw Error('quota')};assert.throws(()=>r.select(null));assert.equal(r.active.name,'A');
});
test('shared stash moves ownership once',()=>{
 const db=memory(),r=roster(db);r.create('A','mage');
 const item=generateItem(()=>0,1,'mage');
 r.save(r.active.progress,{kind:'mage',inventory:[item],equipment:{}});
 r.transfer(item.id,false);r.create('B','mage');r.transfer(item.id,true);
 assert.equal(r.active.bag.length,1);assert.equal(r.state.stash.length,0);assert.throws(()=>r.transfer(item.id,true));
});
test('invalid active hero and double ownership cannot overwrite an existing profile',()=>{
 const db=memory(),r=roster(db);r.create('A','hunter');
 const before=db.getItem(KEY),p=r.state;
 p.active='stash';assert.throws(()=>r.restore(JSON.stringify(p)));
 p.active=r.active.id;
 const item=generateItem(()=>0,1,'hunter');
 p.stash.push(item);p.heroes[0].bag.push(item);
 assert.throws(()=>r.restore(JSON.stringify(p)));assert.equal(db.getItem(KEY),before);
});
