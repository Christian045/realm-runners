const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   const p=await browser.newPage(engine===webkit?{viewport:{width:390,height:844},hasTouch:true}:{});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(12000);
   await p.goto('http://127.0.0.1:8000/');
   await p.waitForSelector('.home108');
   assert.equal(await p.locator('.pick').count(),6);
   assert.equal(await p.locator('.castle-mode-list').count(),0);
   await p.screenshot({path:'test-output/welcome-'+engine.name()+'.png'});
   for(let i=0;i<6;i++){
    await p.click('#heroSlots');
    if(i)await p.click('#new109');
    await p.locator('#archetypes button').nth(i).click();
    await p.fill('#heroBook form input','Held '+i);
    await p.click('#heroBook button[type=submit]');
    await p.waitForSelector('.caption108 strong:text("Held '+i+'")');
   }
   await p.reload();await p.click('#heroSlots');
   assert.equal(await p.locator('#slots button').count(),6);
   await p.locator('#slots button').first().click();
   await p.waitForSelector('.look109 h3:text("Held 0")');
   await p.click('#rotate109');
   assert.ok(await p.locator('#heroBook').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await p.screenshot({path:'test-output/roster-'+engine.name()+'.png'});
   await p.click('#choose109');
   await p.waitForSelector('.caption108 strong:text("Held 0")');
   assert.equal(await p.locator('.pick,.castle-mode-list,.castle-advanced').count(),0);
   assert.equal(await p.locator('.home108 .primary[data-action=town]').count(),1);
   assert.ok(await p.locator('.home108').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await p.screenshot({path:'test-output/home-'+engine.name()+'.png'});
   await p.click('[data-action=classic]');
   assert.equal(await p.locator('.castle-mode-list button').count(),3);
   await p.click('[data-action=home]');
   await p.click('[data-action=classic]');
   await p.click('[data-action=start]');await p.waitForSelector('#inventoryBtn',{state:'visible'});
   assert.deepEqual(errors,[]);
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
