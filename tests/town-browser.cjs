const checkBrowser=require('./check-browser.cjs');
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const key='realm-runners-campaign-v2';
(async()=>{
 // Each class loads all 18 chapter checkpoints. Release decoded sprite sheets between runs.
 for(const engine of [chromium,webkit])for(let i=0;i<6;i++){
  await checkBrowser(engine,async(p,errors,press)=>{
    // Only the intercepted test response exposes the instance. No production debug hook.
    await p.route('**/src/main.js*',async route=>{
     const response=await route.fetch();
     await route.fulfill({response,body:await response.text()+'\nwindow.testGame=game;window.testRenderer=renderer;window.testRoster=heroes.book;'});
    });
    await p.route('**/src/town.js*',async route=>{
     const response=await route.fetch();
     await route.fulfill({response,body:(await response.text()).replace('ui.showModal();','window.testWalker=player;ui.showModal();')});
    });
    await p.goto('http://127.0.0.1:8000/');
    await p.click('#heroSlots');await p.locator('#archetypes button').nth(i).click();
    await p.fill('#heroBook form input','Scout');
    await p.click('#heroBook button[type=submit]');
    const travel=async id=>{
     if(await p.locator('#town .backTown').isVisible())await p.click('#town .backTown');
     await press('#travel');
     assert.equal(await p.locator('#town [data-site=forge]').count(),1);
     assert.equal(await p.locator('#town [data-site^=arch]:not([data-site=archive])').count(),0);
     await press('#town [data-site="'+id+'"]');
     await p.waitForSelector('#town footer button[data-target="'+id+'"]:enabled');
     assert.equal(await p.locator('#town section').isVisible(),false);
     await press('#town footer button:first-child');
    };
    await press('[data-action=town]');
    const street=p.locator('#town > canvas');
    await p.waitForSelector('#town > canvas[data-scale="1.5"]');
    const roadPoint=await street.evaluate(el=>{
     const [x,y]=el.dataset.view.split(',').map(Number),b=el.getBoundingClientRect();
     return {x:(485-x)*1.5*b.width/el.width,y:(260-y)*1.5*b.height/el.height};
    });
    await street.click({position:roadPoint});
    await p.waitForSelector('#town > canvas[data-walking=true]');
    for(const [key,axis,sign] of [['a','x',-1],['d','x',1],['w','y',-1],['s','y',1]]){
     const before=await p.evaluate(axis=>window.testWalker[axis],axis);
     await p.keyboard.down(key);
     await p.waitForFunction(([axis,before,sign])=>(window.testWalker[axis]-before)*sign>3,[axis,before,sign]);
     await p.keyboard.up(key);
     assert.equal(await street.getAttribute('data-walking'),'false');
    }
    await travel('tailor');await p.click('#editBuild');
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
    const enter=()=>press('[data-action=town]');
    const click=label=>p.locator('#town section button').filter({hasText:label}).first().click();
    async function go(x,y){
     const map=p.locator('#town > canvas');await map.waitFor();
     await p.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
     await map.scrollIntoViewIfNeeded();
     const pos=await map.evaluate(async(el,{x,y})=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))));
      const b=el.getBoundingClientRect();
      const [cx,cy]=el.dataset.view.split(',').map(Number),scale=Number(el.dataset.scale);
      delete el.dataset.lastTap;
      el.addEventListener('pointerdown',e=>{
       const rect=el.getBoundingClientRect();
       el.dataset.lastTap=JSON.stringify([cx+(e.clientX-rect.left)*el.width/rect.width/scale,cy+(e.clientY-rect.top)*el.height/rect.height/scale]);
      },{once:true,capture:true});
      return {x:(x-cx)*b.width*scale/el.width,y:(y-cy)*b.height*scale/el.height};
     },{x,y});
     if(engine===webkit)await map.tap({position:pos});else await map.click({position:pos});
     await p.waitForSelector('#town > canvas[data-last-tap]',{timeout:4000});
     const [wx,wy]=JSON.parse(await map.getAttribute('data-last-tap'));
     assert.ok(Math.hypot(wx-x,wy-y)<10,'Expected '+x+','+y+' got '+wx+','+wy);
     await p.waitForSelector('#town section:not([hidden])');
     if(i===0&&x===360&&y===139)await p.screenshot({path:'test-output/tresen-'+engine.name()+'.png'});
    }
    assert.ok(await p.locator('#town canvas').evaluate(el=>{
     const r=el.getBoundingClientRect(),ui=el.parentElement;
     return r.width>=innerWidth-2&&ui.scrollHeight<=innerHeight+1&&ui.querySelector('footer').getBoundingClientRect().bottom<=innerHeight+1;
    }));
    await press('#quests');
    await p.waitForSelector('#town section h3:text("Hauptquest")');
    await click('Zum Waldtor');
    await p.waitForSelector('#town footer button[data-target="woodgate"]');
    assert.equal(await p.locator('#town section').isVisible(),false);
    await travel('fire');await p.click('#town .backTown');await press('#travel');await click('Mit Bewohnern');
    await click('Fenja');await click('Was hast du gesehen');await click('Zur Taverne');
    if(i===0)await p.screenshot({path:'test-output/taverne-'+engine.name()+'.png'});
    await go(360,139);await click('Gerüchte');await p.waitForSelector('#town .taproom');
    await travel('mill');await p.waitForSelector('#town header strong:text("Handwerkerviertel")');await click('Ausbau');
    assert.equal(await p.locator('#town article').count(),1);
    await p.waitForSelector('#town article:has-text("Ab Weiler")');
    await travel('homes');await click('Zurück');
    await p.waitForSelector('#town header strong:text("Wohnviertel")');
    await travel('captain');await click('Quest starten');
    await p.waitForSelector('#town header strong:text("Hafen")');
    const gate=async region=>{
     await travel('portal');
     await p.waitForSelector('#town header strong:text("Portalhalle")');
     await go(120+240*(region%3),region<3?130:318);
     assert.equal(await p.locator('#town .worlds button').count(),0);
    };
    await gate(5);
    assert.equal(await p.locator('.embark').count(),0);
    await gate(0);
    assert.equal(await p.locator('#town .atlas nav button').count(),0);
    if(i===0)await p.screenshot({path:'test-output/portal-'+engine.name()+'.png'});
    if(i===0){
     await click('Zurück');await travel('woodgate');
     await p.waitForSelector('#town .atlas h2:text("Waldtor")');
    }
    await click('Wald betreten');
    await p.waitForFunction(()=>window.testGame.dungeon?.forest&&window.testGame.dungeon.terrain);
    await require("./combat-motion-browser.cjs")(p,engine);
    if(i===0)await p.screenshot({path:'test-output/forest-'+engine.name()+'.png'});
    await p.waitForSelector('#inventoryBtn',{state:'visible'});
    await p.waitForSelector('#skillR',{state:'visible'});
    if(engine===webkit)await p.tap('#skillR');else await p.keyboard.press('r');
    await p.waitForFunction(()=>window.testGame.player.skillWait>0);
    const complete=async()=>p.evaluate(()=>{
     const g=window.testGame;
     if(!g.forestId||g.dungeon.rooms.length<10)throw Error('wrong dungeon');
     const rooms=g.dungeon.forest?g.journey.targets.map(id=>g.dungeon.rooms[id]):g.dungeon.rooms.filter(v=>v.type==='combat');
     if(!g.dungeon.forest&&(g.journey.kind==='warden'||g.journey.kind==='boss'))rooms.unshift(g.dungeon.rooms.find(v=>v.type===(g.journey.step===1?'elite':'boss')));
     if(!g.dungeon.forest)rooms.sort((a,b)=>Number(!!b.task)-Number(!!a.task));
     if(g.journey.kind==='boss'&&g.region.id===5)rooms.push(rooms.shift());
     for(const room of rooms){
      if(g.exitPortal)break;

      Object.assign(g.player,{x:room.cx,y:room.cy});g.entrance(room);
      if(room.type==='boss'&&!g.getActiveBoss())throw Error('missing boss');
      for(let j=0;j<1200&&!room.cleared;j++){
       for(const e of [...g.enemies])if(e.hp>0)g.hitEnemy(e,80,{x:1,y:0});
       g.update(1/60);
       if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
      }
     }
     if(!g.exitPortal)throw Error('no portal '+g.mode+' '+g.journey.title);
     const {x,y}=g.exitPortal;
     Object.assign(g.player,{x:x+105,y});for(let j=0;j<95;j++)g.update(1/60);
     Object.assign(g.player,{x,y});g.update(1/60);
    });
    await complete();
    await press('[data-action=followForest]');
    await p.waitForFunction(()=>window.testGame.mode==='playing'&&window.testGame.journey?.n===1);
    await complete();
    await enter();await travel('forge');await click('errichten');await click('Schärfen');
    await p.evaluate(k=>{
     const profile=JSON.parse(localStorage.getItem(k));
     profile.heroes[0].shards=10;profile.town.iron+=10;profile.town.gold+=120;
     localStorage.setItem(k,JSON.stringify(profile));
    },key);
    await p.reload();await enter();await travel('forge');await click('Werkbank');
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
    await travel('market');await click('5 Holz');await click('Zurück');
    await travel('chest');await click('Zurück');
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
    await travel('inn');await go(360,139);await click('Eintopf');await click('Zurück');
    // The Node campaign plays all 108 stages per hero. Here load each chapter's
    // last checkpoint to exercise choices, bosses and transitions through the UI.
    for(let n=0;n<18;n++){
     await p.evaluate(k=>{
      const profile=JSON.parse(localStorage.getItem(k));
      profile.town.atlas.leg=5;
      // Import through the same validated save path as the hero menu. Avoid
      // decoding every sprite again on each of the 18 fixture changes.
      window.testRoster.restore(JSON.stringify(profile));
     },key);
     await press('#town header button');
     if(n===9)await p.reload();
     await enter();await gate(Math.floor(n/3));
     if(n%3===2)await press('#town [data-choice="'+i%2+'"]');
     await p.waitForSelector('#town .embark:enabled');
     await press('#town .embark');
     await p.waitForSelector('#town',{state:'hidden'});
     await p.waitForFunction(id=>window.testGame.region?.id===id&&window.testGame.mode==='playing',Math.floor(n/3));
     await complete();
     if(n===17)await p.waitForSelector('#overlay h1:text("Varek ist besiegt")');
     await enter();
     const atlas=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).town.atlas,key);
     assert.equal(atlas.progress*3+atlas.step,n+1);
     assert.equal(atlas.leg,0);
    }
    await gate(0);await click('Verderbnis');await click('Palisade bauen');
    await click('Zurück');await press('#quests');await click('Chronik neu spielen');
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).town.atlas.built,key),[0]);
    await click('Dimensionsportal');
    const config=p.locator('#town section select');
    await config.nth(0).selectOption(String(i));
    await config.nth(1).selectOption(String(i%4));
    await config.nth(3).selectOption('1');await config.nth(4).selectOption('1');
    assert.ok(await p.locator('#town section button').filter({hasText:'Rangportal öffnen'}).isDisabled());
    await config.nth(3).selectOption('2');
    await config.nth(5).selectOption('1');
    if(i===0)await p.screenshot({path:'test-output/rank-'+engine.name()+'.png'});
    await click('Rangportal öffnen');
    await p.waitForFunction(()=>window.testGame.rift?.rank===1&&window.testGame.mode==='playing');
    await p.evaluate(()=>{
     const g=window.testGame;
     const rooms=g.dungeon.rooms.filter(v=>v.type===['boss','elite','combat','elite'][g.rift.goal]);
     for(const room of rooms){
      Object.assign(g.player,{x:room.cx,y:room.cy});g.entrance(room);
      for(let j=0;j<1800&&!room.cleared;j++){
       for(const e of [...g.enemies])if(e.hp>0)g.hitEnemy(e,100,{x:1,y:0});
       g.update(1/60);
       if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
      }
      if(g.exitPortal)break;
     }
     if(!g.exitPortal)throw Error('Missing rank exit');
     const {x,y}=g.exitPortal;
     Object.assign(g.player,{x:x+105,y});for(let j=0;j<95;j++)g.update(1/60);
     Object.assign(g.player,{x,y});g.update(1/60);
    });
    await enter();await p.reload();await enter();await press('#quests');await click('Dimensionsportal');
    const record=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).town.rifts,key);
    assert.equal(record.rank,2);assert.equal(record.wins,1);
    assert.equal(record.log[0].region,i);assert.equal(record.log[0].goal,i%4);
    assert.equal(record.log[0].iron,4+2*(5+[2,0,2,1][i%4]));
    await p.reload();
    const options=()=>p.click('[data-action=comfort]');
    const useOption=name=>p.locator('#comfort').getByRole('button',{name,exact:true}).first().click();
    await options();
    await p.selectOption('#comfort [name=Inventar]','KeyB');
    await p.selectOption('#comfort [name=Menüschrift]','120');
    await p.selectOption('#comfort [name=Bildlimit]',String([30,60,120][i%3]));
    await useOption('Speichern');
    await p.waitForSelector('#comfort output:text("gespeichert")');
    assert.equal(await p.locator('#comfort nav').count(),0);
    await useOption('Schließen');await enter();
    await press('#crossing');
    await p.waitForSelector('#town .cityPlan canvas');
    await p.locator('#town summary').filter({hasText:'Gildenviertel'}).click();
    await click('Gildenhalle');
    await p.waitForSelector('#town header strong:text("Gildenviertel")');
    if(i===0)await p.screenshot({path:'test-output/guild-'+engine.name()+'.png'});
    await p.waitForSelector('#town > canvas[data-walking=false]');await go(1080,179);await click('Builds verwalten');await useOption('Build speichern');
    assert.ok(await p.locator('#comfort').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await useOption('Schließen');await travel('archive');await click('Bestiarium öffnen');
    await p.fill('#comfort input','Goblin');await p.waitForSelector('#comfort h3:text("Goblin")');
    await useOption('Schließen');await travel('range');await click('Training starten');await useOption('Schaden messen');
    await p.waitForSelector('#comfort section output:text("DPS")');
    if(i===0)await p.screenshot({path:'test-output/training-'+engine.name()+'.png'});
    await useOption('Schließen');await travel('builds');await click('Builds verwalten');
    await useOption('Laden');await p.waitForSelector('#comfort output:text("Build geladen")');
    await useOption('Schließen');await travel('forge');
    await p.waitForSelector('#town section:not([hidden])');
    await p.reload();await p.click('[data-action=classic]');await p.click('[data-action=start]');
    await p.waitForSelector('#inventoryBtn',{state:'visible'});
    await p.keyboard.press('b');
    await p.waitForFunction(()=>window.testGame.mode==='inventory');
    await p.keyboard.press('b');
    await p.waitForFunction(()=>window.testGame.mode==='playing');
    await p.click('#pauseBtn');await options();await useOption('Laufbericht');
    await p.waitForSelector('#comfort section h3:text("DPS")');
    assert.deepEqual(errors,[]);console.log(engine.name(),i,'OK');await p.close();
  });
 }
})().catch(e=>{console.error(e);process.exitCode=1});
