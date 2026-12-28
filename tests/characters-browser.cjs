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
   for(let i=0;i<6;i++){
    await p.click('#heroSlots');
    await p.locator('#archetypes button').nth(i).click();
    await p.fill('#heroBook form input','Held '+i);
    await p.click('#heroBook button[type=submit]');
    await p.waitForSelector('#heroSlots:text("Held '+i+'")');
   }
   await p.reload();await p.click('#heroSlots');
   assert.equal(await p.locator('#slots .nameRow').count(),6);
   await p.locator('#slots .nameRow button').first().click();
   await p.waitForSelector('#heroSlots:text("Held 0")');
   await p.click('[data-action=start]');await p.waitForSelector('#inventoryBtn',{state:'visible'});
   assert.deepEqual(errors,[]);
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
