const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {activate}=require('./browser-live-capture.cjs');

const base=process.env.ALCHEMIST_BASE_URL||'http://127.0.0.1:8000/';
const png=name=>'test-output/alchemist-'+name+'.png';

async function openGame(browser,mobile) {
 const page=await browser.newPage({
  viewport:mobile?{width:390,height:844}:{width:1080,height:840},
  isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1
 });
 const errors=[],sources={};
 page.on('pageerror',err=>errors.push(err.message));
 page.on('response',r=>{
  const path=new URL(r.url()).pathname;
  if(r.status()>=400&&/\/(src|assets)\//.test(path))errors.push(path);
  if(path.includes('/src/'))sources[path.split('/').pop()]=r.url();
 });
 // Both modes have a real combat chamber east of spawn in this seed.
 await page.clock.setFixedTime(new Date('2026-12-01T10:00:00.020Z'));
 const url=new URL(base);
 if(!mobile)url.searchParams.set('debugAnimations','1');
 await page.goto(url.href);
 await page.locator('[data-action="class:alchemist"]').waitFor();
 await page.evaluate(async sources=>{
  const [{Renderer},art,lab]=await Promise.all([
   import(sources['render.js']),import(sources['alchemist.js']),import(sources['animation-lab.js'])
  ]);
  const q=window.alchemistQA={art,lab,shots:[],hits:[],clips:new Set(),atlas:art.getAlchemistAtlas()};
  // Observe the actual Game and Renderer. No artificial player, map, or enemies.
  const draw=Renderer.prototype.draw;
  await new Promise(resolve=>{
   Renderer.prototype.draw=function(game){
    Renderer.prototype.draw=draw;
    q.game=game;
    resolve();
    return draw.call(this,game);
   };
  });
  const rigDraw=q.atlas.draw;
  q.atlas.draw=function(ctx,player,time){
   if(player===q.game.player)q.clips.add(art.alchemistPose(player,time).clip);
   return rigDraw.apply(this,arguments);
  };
  const launch=q.game.throwFlask;
  q.game.throwFlask=function(){
   const result=launch.apply(this,arguments);
   const p=this.player,pose=art.alchemistPose(p),hand=art.alchemistShot(p),b=this.projectiles.at(-1);
   q.shots.push({kind:b.alchemy,large:b.large,row:pose.row,frame:pose.frame,
    held:pose.held,aligned:hand.x===b.x&&hand.y===b.y-9,
    forward:b.targetX>p.x,match:pose.recipe===b.alchemy});
   return result;
  };
  const impact=q.game.detonateFlask;
  q.game.detonateFlask=function(b){
   const result=impact.apply(this,arguments);
   q.hits.push({large:b.large,kind:b.alchemy,inCombat:this.enemies.length>0,
    onMark:b.x===b.targetX&&b.y===b.targetY,radius:this.puddles.at(-1)?.radius});
   return result;
  };
 },sources);
 await activate(page,'[data-action="class:alchemist"]',mobile);
 await page.waitForFunction(()=>window.alchemistQA.atlas.ready&&document.querySelectorAll('#model90[data-kind="alchemist"]').length===1&&
  [...document.querySelectorAll('#model90[data-kind="alchemist"]')].every(c=>
   c.width===128&&c.height===112&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>150)));
 assert.equal(await page.locator('.hallGrid section:last-child h2').textContent(),'Alchemist');
 return {page,errors};
}

async function training(page){
 await page.click('[data-action="animationLab"]');
 await page.waitForFunction(()=>document.querySelectorAll('[data-info]').length===6&&
  [...document.querySelectorAll('[data-info]')].every(t=>t.textContent.includes('Bild')));
 await page.click('[data-lab="pause"]');
 await page.selectOption('[data-lab="state"]','idle');
 await page.click('[data-direction="5"]');
 await page.waitForFunction(()=>document.querySelector('[data-info="alchemist"]').textContent.includes('idle · SW'));
 await page.locator('.lab-grid').screenshot({path:png('comparison')});
 await page.selectOption('[data-lab="state"]','aim');
 await page.waitForFunction(()=>document.querySelector('[data-info="alchemist"]').textContent.includes('aim · SW'));
 const result=await page.evaluate(()=>{
  const {art,atlas,lab}=window.alchemistQA;
  const canvas=document.createElement('canvas'),tile=document.createElement('canvas');
  canvas.width=1024;canvas.height=928;tile.width=256;tile.height=176;
  const grid=canvas.getContext('2d'),g=tile.getContext('2d',{willReadFrequently:true});
  grid.fillStyle='#111a22';grid.fillRect(0,0,1024,928);
  grid.fillStyle='#e7d2ab';grid.font='15px system-ui';grid.textAlign='center';
  let total=0;
  for(const [i,d] of lab.LAB_DIRECTIONS.entries()){
   grid.fillText(d.name,165+i*114,24);
   for(const [j,clip] of art.ALCHEMIST_CLIPS.entries()){
    if(!i)grid.fillText(['Stand','Lauf','Zielen','Wurf','Mixtur','Dash','Treffer','Tod'][j],52,94+j*111);
    for(let f=0;f<8;f++){
     const progress=(f+.005)/8;
     const sample=lab.labSample('alchemist',clip,d,progress);
     const pose=art.alchemistPose(sample.player,progress*2.4);
     if(pose.row!==(i+4)%8||pose.frame!==f||pose.clip!==clip)throw Error('Pose mismatch '+clip+'/'+d.name+'/'+f);
     g.clearRect(0,0,256,176);
     if(!atlas.draw(g,sample.player,progress*2.4))throw Error('Undrawn pose');
     const pixels=g.getImageData(0,0,256,176).data;
     let ink=0,bottom=0;
     for(let k=3;k<pixels.length;k+=4)if(pixels[k]>120){
      ink++;bottom=Math.floor(k/1024);
     }
     if(ink<800||bottom!==120)throw Error('Ground contact '+clip+'/'+d.name+'/'+f+' y='+bottom+' ink='+ink);
     if(pose.held){
      const section=g.getImageData(sample.shot.x-2,sample.shot.y-2,5,5).data;
      let lit=0;
      for(let k=0;k<section.length;k+=4)if(section[k]>210&&section[k+1]>60&&section[k+3]>175)lit++;
      if(lit<3)throw Error('Flask not at grip '+clip+'/'+d.name+'/'+f);
     }
     if(f===[0,2,1,3,2,3,2,7][j]){
      const x=111+114*i,y=35+111*j;
      grid.fillStyle='#1b2832';grid.fillRect(x,y,108,105);
      grid.fillStyle='#090f15';grid.beginPath();grid.ellipse(x+54,y+94,20,4,0,0,Math.PI*2);grid.fill();
      grid.drawImage(tile,74,28,108,105,x,y,108,105);
      grid.fillStyle='#e7d2ab';
     }
     total++;
    }
   }
  }
  return {total,png:canvas.toDataURL().split(',')[1]};
 });
 assert.equal(result.total,512);
 fs.writeFileSync(png('directions'),Buffer.from(result.png,'base64'));
 await page.click('[data-lab="close"]');
}

async function start(page,mobile){
 if(mobile){
  await activate(page,'[data-action="classic"]',true);
  await activate(page,'[data-action="tower"]',true);
 }
 await activate(page,'[data-action="start"]',mobile);
 await page.locator('#overlay').waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.alchemistQA.game.player?.kind==='alchemist'&&window.alchemistQA.clips.has('idle'));
 if(mobile)await page.locator('#roomText').filter({hasText:'TURM 1/10'}).waitFor();
 return page.evaluate(()=>window.alchemistQA.game.player.x);
}

async function checkReverseAim(page,x){
 await page.waitForFunction(start=>{
  const {game,art}=window.alchemistQA,p=game.player;
  return p.x<start-12&&p.heroMoveDirection?.x<-.8&&game.alchemyAiming&&
   art.alchemistPose(p).clip==='aim'&&art.alchemistPose(p).row===6;
 },x);
 assert.equal(await page.evaluate(()=>window.alchemistQA.shots.length),0);
}

async function checkFirstShot(page){
 await page.waitForFunction(()=>window.alchemistQA.hits.length===1);
 const first=await page.evaluate(()=>window.alchemistQA.shots);
 assert.deepEqual(first,[{kind:'burn',large:false,row:6,frame:4,held:false,aligned:true,forward:true,match:true}]);
}

async function combat(page){
 await page.waitForFunction(()=>window.alchemistQA.clips.has('dash'));
 await page.waitForFunction(()=>window.alchemistQA.game.enemies.some(e=>e.hp>0)&&window.alchemistQA.game.player.dashTimer<=0);
}

async function checkMixture(page,mobile){
 await page.waitForFunction(()=>window.alchemistQA.shots.some(s=>s.large));
 await page.screenshot({path:png(mobile?'tower':'dungeon')});
 await page.waitForFunction(()=>window.alchemistQA.hits.some(h=>h.large));
 const {shots,hits,clips}=await page.evaluate(()=>{
  const {shots,hits,clips}=window.alchemistQA;return {shots,hits,clips:[...clips]};
 });
 assert.ok(shots.every(s=>s.aligned&&s.frame===4&&s.match&&!s.held));
 assert.ok(hits.every(h=>h.onMark&&h.radius===(h.large?137:91)));
 assert.ok(hits.some(h=>h.large&&h.inCombat));
 assert.ok(['idle','aim','attack','special','dash'].every(clip=>clips.includes(clip)));
 assert.deepEqual(shots.map(s=>s.kind),mobile?['burn','poison']:['burn','poison','frost','burn']);
 assert.equal(shots.filter(s=>s.large).length,1);
}

async function desktop(browser){
 const {page,errors}=await openGame(browser,false);
 try{
  await page.locator('.hall90 .panel').screenshot({path:png('menu')});
  await training(page);
  const x=await start(page,false);
  await page.mouse.move(735,425);
  await page.keyboard.down('a');await page.mouse.down();
  await checkReverseAim(page,x);
  await page.keyboard.up('a');await page.mouse.up();
  await checkFirstShot(page);
  for(const n of [2,3]){
   await page.mouse.move(n===2?690:747,n===2?510:345);
   await page.mouse.down();
   await page.waitForFunction(()=>window.alchemistQA.game.alchemyAiming);
   if(n===2)await page.screenshot({path:png('aim')});
   await page.mouse.up();
   await page.waitForFunction(n=>window.alchemistQA.hits.length===n,n);
  }
  await page.keyboard.down('d');await page.keyboard.press('Space');await combat(page);
  await page.keyboard.up('d');
  const target=await page.evaluate(()=>{
   const {enemies,player,camera}=window.alchemistQA.game;
   const near=enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
   return [(near.x-camera.x)*camera.scale,(near.y-camera.y)*camera.scale];
  });
  await page.mouse.move(...target);
  await page.keyboard.press('q');
  await checkMixture(page,false);
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
}

async function phone(browser){
 const {page,errors}=await openGame(browser,true);
 try{
  const x=await start(page,true);
  const middle=async selector=>{
   const box=await page.locator(selector).boundingBox();
   return {x:box.x+box.width/2,y:box.y+box.height/2};
  };
  const left=await middle('#joystick'),right=await middle('#attackTouch');
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const move=(dx)=>({id:1,x:left.x+dx,y:left.y});
  const aim=(dx)=>({id:2,x:right.x+dx,y:right.y});
  await touch('touchStart',move(0),aim(0));
  await touch('touchMove',move(-37),aim(36));
  await checkReverseAim(page,x);
  await page.screenshot({path:png('sticks')});
  await touch('touchEnd');
  await checkFirstShot(page);
  await touch('touchStart',move(0));await touch('touchMove',move(38));
  await page.waitForFunction(()=>window.alchemistQA.game.player.direction.x>.8);
  await activate(page,'#dashTouch',true);
  await combat(page);
  await touch('touchEnd');
  await activate(page,'#abilityTouch',true);
  await checkMixture(page,true);
  assert.equal(await page.evaluate(()=>visualViewport.scale),1);
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
}
(async()=>{
 fs.mkdirSync('test-output',{recursive:true});
 const browser=await chromium.launch();
 try{
  await desktop(browser);
  await phone(browser);
  console.log('Alchemist: 512 grounded samples, eight directions, three recipes, reverse aim, dash and large mixture in dungeon and tower.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
