const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {activate,captureLiveFrame}=require('./browser-live-capture.cjs');
(async()=>{
 fs.mkdirSync('test-output',{recursive:true});
 for(const [engine,browserType,mobile] of [['chromium',chromium,false],['webkit',webkit,true]]){
  const browser=await browserType.launch({headless:true,args:engine==='chromium'?['--no-sandbox']:[]});
  try{
   const errors=[];
   for(const kind of (process.env.HERO_TEST_KINDS?.split(',')||['hunter','mage','glasscannon','summoner','alchemist'])){
    // A fresh page keeps previous classes' scene textures out of mobile WebKit.
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
    try{
     page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8000/');
     await activate(page,'[data-action="class:'+kind+'"]',mobile);
     await activate(page,'[data-action="start"]',mobile);
     await page.locator('#overlay').waitFor({state:'hidden'});
     const result=await page.evaluate(async kind=>{
      const [{HeroSpriteAtlas},{Game},{Renderer},{defaultProgress},{heroPose,beginHeroAction}]=await Promise.all([
       import('./src/hero-sprites.js?v=0.31.0'),import('./src/game.js?v=0.31.0'),import('./src/render.js?v=0.31.0'),import('./src/progression.js'),import('./src/hero-animation.js?v=0.31.0')]);
      const atlas=window.__heroTestAtlas??=new HeroSpriteAtlas();atlas.select(kind);await atlas.loading;await atlas.previewLoading;
      if(!atlas.ready)throw new Error('Failed atlas '+kind);
      const c=document.createElement('canvas');c.width=192;c.height=192;const ctx=c.getContext('2d');
      let minUnique=6,minPixels=1e9,edges=0;
      // Preserve source-rectangle checks for fallback textures even when the
      // current renderer loads only its production artwork.
      const sheets=atlas.fullBody(kind)?.sheets;
      let {manifest,images}=atlas;
      if(!manifest&&(!sheets||!Object.keys(sheets).length)){
       const base=new URL('./assets/heroes/'+kind+'/',location.href);
       manifest=await (await fetch(new URL('atlas.json',base))).json();
       images={};
       for(const face of ['down','right','up','left',...(manifest.aimRig?['aim']:[])]){
        images[face]=await atlas.loadImage(new URL(face+'.png',base));
       }
      }
      if(sheets&&Object.keys(sheets).length){
       // Inspect the mounted production sheets, including all eight grimoire and flask views.
       for(const [clip,sheet] of Object.entries(sheets)) {
        if(sheet.width!==768||sheet.height!==768)throw Error('Invalid sheet '+kind+' '+clip);
        for(let row=0;row<8;row++){const hashes=new Set();
         for(let frame=0;frame<8;frame++){
          ctx.clearRect(0,0,96,96);ctx.drawImage(sheet,frame*96,row*96,96,96,0,0,96,96);
          const pixels=ctx.getImageData(0,0,96,96).data;let count=0,hash=2166136261;
          for(let offset=3;offset<pixels.length;offset+=4)if(pixels[offset]>30){count++;hash=Math.imul(hash^(offset+pixels[offset-3]),16777619);}
          minPixels=Math.min(minPixels,count);hashes.add(hash);
         }
         if(clip!=='idle')minUnique=Math.min(minUnique,hashes.size);
        }
       }
      }else for(const face of ['down','right','up','left'])for(let row=0;row<7;row++){
       const hashes=new Set();
       for(let col=0;col<6;col++){
        const f=manifest.frames[face][row*6+col];
        if(f.x<0||f.y<0||f.x+f.w>images[face].width||f.y+f.h>images[face].height)throw new Error('Invalid source UV '+kind);
        ctx.clearRect(0,0,192,192);ctx.drawImage(images[face],f.x,f.y,f.w,f.h,16,16,f.w,f.h);
        const d=ctx.getImageData(0,0,192,192).data;let pixels=0,hash=2166136261;
        for(let i=0;i<d.length;i+=4)if(d[i+3]>30){pixels++;hash=Math.imul(hash^i,16777619);hash=Math.imul(hash^d[i],16777619);
         const x=i/4%192,y=Math.floor(i/768);if(x===0||x===191||y===0||y===191)edges++;}
        minPixels=Math.min(minPixels,pixels);hashes.add(hash);
       }
       minUnique=Math.min(minUnique,hashes.size);
      }
      const input={movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false};
      const g=new Game(defaultProgress(),input);g.start(kind,5);const p=g.player;p.direction={x:1,y:0};
      g.attack();const before=g.projectiles.length;g.updateHeroAction(p.heroAction.duration/2);const after=g.projectiles.length,frame=heroPose(p).frame;
      // Validate the actual layered renderer, not only the original full-body atlas.
      const {heroShot}=await import('./src/hero-aim.js?v=0.31.0');
      let rigFrames=0;
      if(manifest?.aimRig){
       for(const f of [...Object.values(manifest.aimRig.frames).flat(),...manifest.aimRig.weapons]){
        if(f.x<0||f.y<0||f.x+f.w>images.aim.width||f.y+f.h>images.aim.height)throw new Error('Invalid rig UV '+kind);
        rigFrames++;
       }
      }
      // Exercise the current production renderer for every class.
      {
       for(let n=0;n<8;n++){
        const angle=n*Math.PI/4,actor={kind,x:96,y:110,hp:100,direction:{x:Math.cos(angle),y:Math.sin(angle)}};
        beginHeroAction(actor,'attack',.6);
        // The Jäger arrow is deliberately absent on the release frame.
        actor.heroAction.elapsed=kind==='hunter'?.299:.3;
        ctx.clearRect(0,0,192,192);atlas.draw(ctx,actor,0);
        const shot=heroShot(actor);let nearMuzzle=0;
        const pixels=ctx.getImageData(Math.round(shot.x)-5,Math.round(shot.y)-5,11,11).data;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]>30)nearMuzzle++;
        if(!nearMuzzle)throw new Error(kind+' projectile is detached from rendered weapon in direction '+n);
       }
      }
      const r=window.__heroTestRenderer??=new Renderer(document.createElement('canvas'),kind);
      r.selectHero(kind);await r.heroes.loading;const scene=r.canvas;
      g.enemies=[];g.projectiles=[];g.effects=[];p.heroAction=null;p.direction={x:0,y:1};
      r.updateCamera(g);g.camera.x=p.x-g.camera.w/2;g.camera.y=p.y-g.camera.h/2;r.draw(g);
      const screenshot=scene.toDataURL('image/png'),states=[];
      for(const clip of ['idle','walk','attack','special','dash','hurt','death']){
       p.hp=100;p.moving=false;p.hurtTimer=0;p.heroAction=null;
       if(clip==='death'){p.hp=0;p.heroDeathElapsed=.95;}
       else if(clip==='hurt')p.hurtTimer=.15;
       else if(clip==='walk'){p.moving=true;p.walkCycle=3;}
       else if(clip!=='idle'){beginHeroAction(p,clip,.6);p.heroAction.elapsed=.3;}
       r.draw(g);states.push(scene.toDataURL('image/png'));
      }
      const activeKind=r.heroes.kind;r.heroes.release();atlas.release();
      return {ready:true,rigFrames,minUnique,minPixels,edges,before,after,frame,preview:!!atlas.previews[kind],activeKind,screenshot,states};
     },kind);
     assert.ok(result.minUnique>=4,kind+' needs real distinct poses in every clip');assert.ok(result.minPixels>500,kind+' empty/tiny frame');assert.equal(result.edges,0);
     if(['hunter','glasscannon'].includes(kind))assert.equal(result.rigFrames,30);
     assert.equal(result.before,0);assert.equal(result.after,1);assert.equal(result.frame,3);assert.equal(result.activeKind,kind);assert.ok(result.preview);
     fs.writeFileSync('test-output/'+kind+'-'+engine+'.png',Buffer.from(result.screenshot.split(',')[1],'base64'));
     result.states.forEach((data,i)=>fs.writeFileSync('test-output/'+kind+'-'+engine+'-'+i+'.png',Buffer.from(data.split(',')[1],'base64')));
     await page.evaluate(()=>new Promise(requestAnimationFrame));
     if(mobile){
      // Fixed game buttons need real touchscreen coordinates, not WebKit's
      // scroll-into-view machinery (which can stall on an animated viewport).
      assert.equal(await page.locator('.mobile-actions button').count(),3);
      for(const id of ['attackTouch']){
       const button=page.locator('#'+id);assert.ok(await button.isVisible());
       const box=await button.boundingBox(),viewport=page.viewportSize();
       assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height);
       await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      }
      assert.equal(await page.evaluate(()=>visualViewport.scale),1);
     }
     else{await page.keyboard.press('KeyF');await page.keyboard.press('KeyQ');await page.keyboard.press('Space');}
     await captureLiveFrame(page,'test-output/'+kind+'-live-'+engine+'.png',mobile);
     await activate(page,'#pauseBtn',mobile);
     await activate(page,'[data-action="menu"]',mobile);
     await page.locator('[data-action="start"]').waitFor({state:'visible'});
     const summary={...result};delete summary.screenshot;delete summary.states;console.log(engine,kind,JSON.stringify(summary));
    }finally{await page.close();}
   }
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
