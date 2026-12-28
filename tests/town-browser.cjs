const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const key='realm-runners-campaign-v2';
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   for(let i=0;i<6;i++){
    const p=await browser.newPage(engine===webkit?{viewport:{width:390,height:844},hasTouch:true}:{});
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    p.setDefaultTimeout(15000);
    // Only the intercepted test response exposes the instance. No production debug hook.
    await p.route('**/src/main.js*',async route=>{
     const response=await route.fetch();
     await route.fulfill({response,body:await response.text()+'\nwindow.testGame=game;'});
    });
    await p.goto('http://127.0.0.1:8000/');
    await p.click('#heroSlots');await p.locator('#archetypes button').nth(i).click();
    await p.fill('#heroBook form input','Scout');
    await p.click('#heroBook button[type=submit]');
    await p.click('#editBuild');
    await p.selectOption('#atelier [name=color]',String(i%5+1));
    await p.selectOption('#atelier [name=seal]',String(i%3+1));
    const branch=p.locator('#atelier section').nth(i%3);
    await branch.locator('button').nth(1).click();
    await branch.locator('select').selectOption('1');
    for(const clip of ['Stand','Lauf','Angriff']){
     await p.getByRole('button',{name:clip,exact:true}).and(p.locator('#atelier button')).click();
     for(let turn=0;turn<8;turn++){
      await p.locator('#atelier button').filter({hasText:'Drehen'}).evaluate(el=>el.click());
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
     }
    }
    await p.locator('#atelier footer button').last().click();
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).heroes[0].build.seal>0,key);
    const enter=()=>p.click('[data-action=town]');
    const click=label=>p.locator('#town section button').filter({hasText:label}).first().click();
    async function go(x,y){
     const map=p.locator('#town canvas');await map.waitFor();
     const b=await map.boundingBox();
     const pos={x:x*b.width/720,y:y*b.height/460};
     if(engine===webkit)await map.tap({position:pos});else await map.click({position:pos});
     await p.waitForSelector('#town section:not([hidden])');
    }
    await enter();await go(360,102);await click('Wald betreten');
    await p.waitForSelector('#inventoryBtn',{state:'visible'});
    await p.waitForSelector('#skillR',{state:'visible'});
    if(engine===webkit)await p.tap('#skillR');else await p.keyboard.press('r');
    await p.waitForFunction(()=>window.testGame.player.skillWait>0);
    await p.evaluate(()=>{
     const g=window.testGame,b=g.dungeon.rooms[g.dungeon.bossId];
     if(!g.forestId||g.dungeon.rooms.length!==8)throw Error('wrong dungeon');
     Object.assign(g.player,{x:b.cx,y:b.cy});g.entrance(b);
     for(let j=0;j<600&&!g.exitPortal;j++){
      for(const e of [...g.enemies])if(e.hp>0)g.hitEnemy(e,80,{x:1,y:0});
      g.update(1/60);
     }
     if(!g.exitPortal)throw Error('no portal');
     g.player.x=b.cx+105;for(let j=0;j<90;j++)g.update(1/60);
     g.player.x=b.cx;g.update(1/60);
    });
    await enter();await go(587,325);await click('errichten');await click('Schärfen');
    await p.evaluate(k=>{
     const profile=JSON.parse(localStorage.getItem(k));
     profile.heroes[0].shards=10;profile.town.iron+=10;profile.town.gold+=80;
     localStorage.setItem(k,JSON.stringify(profile));
    },key);
    await p.reload();await enter();await go(587,325);await click('Werkbank');
    const bench=p.locator('#armory');
    const use=name=>bench.getByRole('button',{name,exact:true}).click();
    await bench.getByLabel('Aufbewahrung').selectOption('worn');
    await bench.getByLabel('Platz',{exact:true}).selectOption('weapon');
    await use('Sperren');assert.equal(await bench.getByLabel('Rezept').count(),0);
    await use('Entsperren');await bench.getByLabel('Rezept').selectOption('rare');
    await use('Herstellen');await bench.getByLabel('Rezept').selectOption('add-damage');
    await use('Herstellen');await bench.locator('summary').click();
    await bench.getByLabel('Bossziel').selectOption('armor');
    await use('Übernehmen');await use('Schließen');
    await p.reload();await enter();
    const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.equal(saved.heroes[0].target,'armor');
    assert.equal(saved.heroes[0].bag[0].mods[0].key,'damage');
    assert.equal(saved.heroes[0].bag[0].stats.damage,7);
    assert.ok(saved.town.forge);assert.equal(saved.heroes[0].bag[0].quality,1);
    await go(597,133);await click('5 Holz');await click('Zurück');
    await go(119,134);await click('Zurück');
    // Supply construction materials in this isolated browser context.
    await p.evaluate(k=>{
     const profile=JSON.parse(localStorage.getItem(k));
     Object.assign(profile.town,{wood:80,stone:80,iron:80});
     localStorage.setItem(k,JSON.stringify(profile));
    },key);
    await p.reload();await enter();await go(125,330);
    const build=label=>p.locator('#town article').filter({hasText:label}).locator('button').click();
    await build('Wohnhäuser');await click('Stadt erweitern');await build('Holzfäller');
    await click('Bewohner');
    await p.locator('#town select').first().selectOption('wood');
    await p.waitForSelector('#town section :text("12 Holz/h")');
    await p.reload();await enter();await go(125,330);await click('Bewohner');
    assert.equal(await p.locator('#town select').first().inputValue(),'wood');
    await p.reload();await enter();
    for(const [j,label] of ['Verlassene Minen','Verseuchte Sümpfe','Frostgebirge','Gefallene Kathedrale','Abgrund'].entries()){
     await go(360,102);await click(label+' betreten');
     await p.waitForFunction(id=>window.testGame.region?.id===id&&window.testGame.mode==='playing',j+1);
     await p.evaluate(()=>{
      const g=window.testGame,b=g.dungeon.rooms[g.dungeon.bossId];
      Object.assign(g.player,{x:b.cx-90,y:b.cy});g.entrance(b);
     });
     await p.waitForSelector('#bossHud:not(.hidden)');
     await p.evaluate(()=>{
      const g=window.testGame,b=g.dungeon.rooms[g.dungeon.bossId];
      for(let j=0;j<1200&&!g.exitPortal;j++){
       for(const e of [...g.enemies])if(e.hp>0)g.hitEnemy(e,80,{x:1,y:0});
       g.update(1/60);
      }
      if(!g.exitPortal)throw Error('Missing return portal');
      Object.assign(g.player,{x:b.cx+105,y:b.cy});
      for(let j=0;j<90;j++)g.update(1/60);
      g.player.x=b.cx;g.update(1/60);
     });
     await enter();
     assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).town.atlas.progress,key),j+2);
    }
    await go(360,102);await click('Palisade bauen');
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).town.atlas.built,key),[0]);
    assert.deepEqual(errors,[]);console.log(engine.name(),i,'OK');await p.close();
   }
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
