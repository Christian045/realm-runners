// WebKit on headless Linux can stall during the scroll before dispatching input.
// Only retry this timeout, in a fresh browser, with all assertions intact.
module.exports=async function checkBrowser(engine,check){
 for(let attempt=1; ;attempt++){
  const mobile=engine.name()==='webkit';
  const browser=await engine.launch(mobile?{env:{...process.env,WEBKIT_DISABLE_DMABUF_RENDERER:'1'}}:{});
  const errors=[];
  try{
   const p=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true}:{});
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   p.setDefaultTimeout(20000);
   const press=async target=>{
    const loc=typeof target==='string'?p.locator(target):target;
    if(!mobile)return loc.click();
    await loc.waitFor({state:'visible'});
    await loc.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
    const box=await loc.boundingBox();
    if(!box)throw Error('Missing touch target '+loc);
    await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
   };
   await check(p,errors,press);
   return;
  }catch(e){
   if(!mobile||attempt>=3||errors.length||e.name!=='TimeoutError'||!/scrolling into view|waiting for element to be visible, enabled and stable/.test(e.message))throw e;
   console.warn('WebKit input timeout. Restarting complete scenario after attempt',attempt,e.message);
  }finally{await browser.close()}
 }
};
