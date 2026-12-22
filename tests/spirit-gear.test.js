import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {labSample} from '../src/animation-lab.js';
import {advanceSpiritTurn,summonerPose,summonerShot,SummonerAtlas,SUMMONER_CLIPS} from '../src/summoner.js';
import {spiritPose} from '../src/spirit-gear.js';
const weapons=['starter','summonBell','summonTome'];
const face=r=>({x:-Math.sin(r*Math.PI/4),y:Math.cos(r*Math.PI/4)});
test('The spirit atlas contains twenty poses in all eight directions',async()=>{
 globalThis.Image=class{
  async decode(){
   const data=readFileSync(new URL(this.src));
   assert.equal(data.toString('ascii',12,16),'VP8X');
   this.width=data.readUIntLE(24,3)+1;
   this.height=data.readUIntLE(27,3)+1;
  }
 };
 try{
  const atlas=new SummonerAtlas();
  assert.ok(await atlas.loading);assert.ok(atlas.spirit);
 }finally{delete globalThis.Image}
 for(let r=0;r<8;r++){
  const keys=new Set();
  for(const clip of SUMMONER_CLIPS)for(let f=0;f<32;f++){
   const {player}=labSample('summoner',clip,face(r),(f+.1)/32);
   const pose=summonerPose(player);
   for(const id of weapons){
    player.equipment={weapon:{baseId:id}};
    const m=spiritPose(player,pose);
    assert.equal(m.id,id);assert.equal(m.row,r);
    assert.ok(Number.isFinite(m.x+m.y+m.angle));
    assert.ok(Math.abs(m.x-player.x)<40&&m.y<player.y);
    keys.add(m.key);
   }
  }
  assert.equal(keys.size,19);
 }
});
test('Servant, giant and bolt start at the exact drawn focus even while backpedalling',()=>{
 for(let r=0;r<8;r++)for(const clip of ['summon','special','attack'])for(const id of weapons){
  const {player}=labSample('summoner',clip,face(r),.5,clip!=='summon');
  player.equipment={weapon:{baseId:id}};
  const pose=summonerPose(player);
  assert.equal(pose.clip,clip);
  const drawn=spiritPose(player,pose,3.8);
  assert.equal(drawn.pulse,1);
  assert.deepEqual(summonerShot(player).mount,drawn.source);
 }
});
test('Movement advances the boots independently of the cast clock',()=>{
 for(let r=0;r<8;r++){
  const frames=new Set();
  for(let i=0;i<8;i++){
   const {player}=labSample('summoner','attack',face(r),.5,true);
   player.walkDistance=9*i+.1;
   const m=spiritPose(player,summonerPose(player));
   assert.ok(m.move&&m.casting);
   frames.add(m.gait);
  }
  assert.equal(frames.size,8);
 }
});

test('Wind-up and recovery use dedicated cells and keep every focus attached',()=>{
 for(let r=0;r<8;r++)for(const clip of ['summon','special','attack'])for(const id of weapons){
  for(const [t,key] of [[clip==='special'?.19:.31,16],[.81,17]]){
   const {player}=labSample('summoner',clip,face(r),t);
   player.equipment={weapon:{baseId:id}};
   const pose=summonerPose(player),m=spiritPose(player,pose);
   assert.equal(m.key,key);
   assert.deepEqual(m.source,summonerShot(player).mount);
   assert.ok(Math.hypot(m.x-m.source.x,m.y-m.source.y)<20);
  }
 }
});
test('Turning settles in the selected octant and never delays a cast',()=>{
 for(let r=0;r<8;r++)for(const id of weapons){
  const {player:p}=labSample('summoner','idle',face(r),0);
  p.equipment={weapon:{baseId:id}};
  p.spiritRow=(r+7)%8;
  advanceSpiritTurn(p,.016);
  const turn=spiritPose(p,summonerPose(p));
  assert.equal(turn.row,r);
  assert.equal(turn.key,19);
  assert.ok(Number.isFinite(turn.source.x+turn.source.y));
  assert.equal(spiritPose(p,{...summonerPose(p),clip:'attack',frame:4}).key,5);
  advanceSpiritTurn(p,.08);
  assert.equal(spiritPose(p,summonerPose(p)).key,0);
 }
});
