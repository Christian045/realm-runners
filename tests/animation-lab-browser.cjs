const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 fs.mkdirSync('test-output',{recursive:true});
 const engines=process.env.LAB_CHROMIUM_ONLY?[['chromium',chromium]]:[['chromium',chromium],['webkit',webkit]];
 for(const [name,engine] of engines)for(const mobile of [false,true]){
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
   const click=async selector=>{const el=page.locator(selector);if(!mobile){await el.click();return;}await el.evaluate(node=>node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));const box=await el.boundingBox();assert.ok(box);await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);};
   const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8000/?debugAnimations=1');
   await page.evaluate(async()=>{
    // Use the animation lab's module URL so the draw spy sees the same singleton.
    const moduleUrl=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname.endsWith('/src/mage-production.js')).name;
    const {getMageProduction}=await import(moduleUrl);
    const mage=getMageProduction();await mage.loading;const draw=mage.draw.bind(mage);
    window.mageLabDraws=0;mage.draw=(...args)=>{window.mageLabDraws++;return draw(...args);};
   });
   const before=await page.evaluate(()=>JSON.stringify(localStorage));
   await click('[data-action="animationLab"]');
   const dialog=page.locator('.animation-lab');await dialog.waitFor({state:'visible'});
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-info]')].every(p=>p.textContent.includes('Bild')));
   assert.deepEqual(await dialog.locator('canvas[data-kind]').evaluateAll(nodes=>nodes.map(n=>n.dataset.kind).sort()),['alchemist','glasscannon','hunter','mage','summoner','warrior']);
   await click('[data-lab="pause"]');
   const ground=await dialog.locator('canvas[data-kind="mage"]').evaluate(canvas=>Array.from(canvas.getContext('2d').getImageData(141,122,1,1).data));
   assert.deepEqual(ground,[8,13,20,255],'Mage preview shadow meets the production sole pivot');
   // Exercise the real dialog input handlers and Canvas loop in one browser
   // evaluation. Hundreds of cross-process locator round trips overloaded mobile WebKit
   // and could close the renderer even though every frame was rendered correctly.
   const tested=await page.evaluate(async()=>{
    const dialog=document.querySelector('.animation-lab');
    const clip=dialog.querySelector('[data-lab="state"]');
    const seek=dialog.querySelector('[data-lab="seek"]');
    let frames=0;
    for(const state of ['idle','walk','attack','attack2','attack3','special','summon','aim','cast','recovery','hurt','dash','death']){
     clip.value=state;clip.dispatchEvent(new Event('input',{bubbles:true}));
     for(let direction=0;direction<8;direction++){
      dialog.querySelector(`[data-direction="${direction}"]`).click();
      seek.value='500';seek.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const texts=[...dialog.querySelectorAll('[data-info]')].map(el=>el.textContent);
      if(texts.length!==6||texts.some(t=>!t.includes('Bild')||t.includes('Darstellungsfehler')))
       throw new Error(state+' '+direction+': invalid preview '+texts.join(' | '));
      if(state==='aim'&&!dialog.querySelector('[data-info="alchemist"]').textContent.startsWith('aim ·'))throw Error('Missing flask aim');
      if(state==='summon'&&!dialog.querySelector('[data-info="summoner"]').textContent.startsWith('summon ·'))throw Error('Missing servant call');
      frames+=texts.length;
     }
    }
    // The mage must expose a complete eight-phase cycle and label the frame
    // actually rendered, including phases previously skipped by the preview.
    clip.value='walk';clip.dispatchEvent(new Event('input',{bubbles:true}));
    for(let direction=0;direction<8;direction++){
     dialog.querySelector(`[data-direction="${direction}"]`).click();
     for(let frame=0;frame<8;frame++){
      seek.value=String(frame*125+1);seek.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const text=dialog.querySelector('[data-info="mage"]').textContent;
      if(!text.endsWith('Bild '+(frame+1)))throw new Error('Mage walk frame mismatch: '+text+' expected '+(frame+1));
     }
    }
    return frames;
   });
   assert.equal(tested,624);
   // Freeze the lab clock so that each pixel change comes from the equipment.
   const views=await dialog.evaluate(async lab=>{
    const selects=[...lab.querySelectorAll('select[data-gear]')];
    const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))};
    const repaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    change(lab.querySelector('[data-lab="state"]'),'idle');
    let count=0;
    for(let d=0;d<8;d++){
     lab.querySelector('[data-direction="'+d+'"]').click();
     const seen=selects.map(()=>new Set());
     for(let i=0;i<Math.max(...selects.map(el=>el.length));i++){
      for(const el of selects)if(el.options[i])change(el,el.options[i].value);
      await repaint();
      for(const [j,el] of selects.entries()){
       if(!el.options[i])continue;
       const card=el.closest('.lab-card'),canvas=card.querySelector('canvas');
       if(!card.querySelector('[data-info]').textContent.includes('Bild'))throw Error('Missing equipment view');
       const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       let hash=2166136261;
       for(const channel of pixels)hash=Math.imul(hash^channel,16777619);
       if(seen[j].has(hash))throw Error('Duplicate weapon artwork '+el.dataset.gear+' '+el.value+' direction '+d);
       seen[j].add(hash);count++;
      }
     }
    }
    for(const el of selects)change(el,'');
    await repaint();
    return count;
   });
   assert.equal(views,192);
   assert.ok(await page.evaluate(()=>window.mageLabDraws>0),'Training hall uses the production mage');
   await page.selectOption('[data-lab="state"]','attack');await click('[data-direction="4"]');await page.locator('[data-lab="anchors"]').check();
   await page.locator('[data-lab="seek"]').evaluate(node=>{node.value='500';node.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.waitForFunction(()=>document.querySelector('[data-info="mage"]').textContent.includes('attack · S · Bild 7'));
   await page.screenshot({path:`test-output/${name}-animation-lab-${mobile?'mobile':'desktop'}.png`});
   const bounds=await dialog.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=(mobile?390:1280)+1);
   await click('[data-lab="close"]');assert.equal(await dialog.count(),0);
   assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
   await click('[data-action="animationLab"]');
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-info]')].every(p=>p.textContent.includes('Bild')));
   await click('[data-lab="close"]');
   await click('[data-action="start"]');await page.locator('#overlay').waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);console.log(`${name} ${mobile?'mobile':'desktop'}: ${tested} class/state/direction previews, 192 equipment views; saves unchanged; game starts`);
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
