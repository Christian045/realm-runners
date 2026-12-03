const assert=require('node:assert/strict');
const fs=require('node:fs');

async function activate(page,selector,mobile){
 const control=page.locator(selector);
 if(!mobile){await control.click();return;}
 await control.evaluate(node=>node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));
 const box=await control.boundingBox();
 assert.ok(box,'Missing touch control: '+selector);
 await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
}

async function captureLiveFrame(page,path,mobile){
 if(!mobile){await page.screenshot({path});return;}
 // Read a single game frame without asking WebKit to screenshot the animated page.
 const png=await page.locator('#gameCanvas').evaluate(source=>{
  const frame=document.createElement('canvas');
  frame.width=source.clientWidth;frame.height=source.clientHeight;
  frame.getContext('2d').drawImage(source,0,0,frame.width,frame.height);
  return frame.toDataURL('image/png').split(',')[1];
 });
 assert.ok(png,'Live game canvas must produce a snapshot');
 fs.writeFileSync(path,Buffer.from(png,'base64'));
}

module.exports={activate,captureLiveFrame};
