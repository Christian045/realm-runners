export const actions={KeyW:'Hoch',KeyS:'Runter',KeyA:'Links',KeyD:'Rechts',KeyF:'Angriff',Space:'Ausweichen',KeyQ:'Spezial',KeyR:'Technik',KeyI:'Inventar'};
export const defaults=()=>({keys:Object.fromEntries(Object.keys(actions).map(k=>[k,k])),scale:100,volume:100,quiet:false,cap:60});
export const available=['Space',...Array.from('ABCDFGHIKLMNOPQRSTUVWXYZ',v=>'Key'+v)];
export const label=k=>k==='Space'?'Leertaste':k.replace('Key','');
export function validate(v){
 const keys=Object.keys(actions).map(k=>v.keys[k]);
 if(new Set(keys).size!==keys.length||keys.some(k=>!available.includes(k)))throw Error('Jede Taste nur einmal vergeben.');
 if(![100,110,120].includes(v.scale)||![30,60,120].includes(v.cap)||![0,25,50,75,100].includes(v.volume)||typeof v.quiet!=='boolean')throw Error('Ungültige Einstellungen.');
 return v;
}
export function translate(keys,code){
 return Object.keys(actions).find(k=>keys[k]===code)||(Object.hasOwn(actions,code)?'':code);
}
export function stick(x=0,y=0){
 const n=Math.hypot(x,y),strength=Math.max(0,Math.min(1,(n-.2)/.8));
 return n&&strength?{x:x*strength/n,y:y*strength/n}:{x:0,y:0};
}
export function controller(input,game,skill){
 let last=[],held=false,blocked=true;
 function clear(){
  input.padMove=null;input.padAim=null;input.padFire=false;held=false;blocked=true;
 }
 window.addEventListener('blur',clear);
 return ()=>{
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')}catch{}
  if(!pad||document.hidden||!document.hasFocus()){if(last.length){clear();last=[]}return}
  const keys=pad.buttons.map(b=>b.pressed),press=i=>keys[i]&&!last[i];
  const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);
  if(!dialog&&game.mode==='playing'){
   if(press(9)||press(3)){
    if(press(9)){game.mode='paused';game.notify()}else game.toggleInventory();
    clear();
   }else{
    if(!keys.some(Boolean))blocked=false;
    const aim=stick(pad.axes[2],pad.axes[3]);
    input.padMove=stick(pad.axes[0],pad.axes[1]);
    input.padAim=aim.x||aim.y?aim:null;
    if(input.padAim)input.mouse.active=false;
    input.padFire=!blocked&&!!(keys[7]||keys[0]);
    if(held&&!input.padFire)input.lobReleaseQueued=true;
    held=input.padFire;
    if(!blocked){
     if(press(1))input.dashQueued=true;
     if(press(5))input.abilityQueued=true;
     if(press(2))skill();
    }
   }
  }else{
   clear();
   if(press(1)||press(9)){
    if(dialog){if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close()}
    else if(game.mode==='inventory')game.toggleInventory();
    else if(game.mode==='paused'){game.mode='playing';game.notify()}
   }else if([0,12,13,14,15].some(press)){
    const list=[...(dialog||document.getElementById('panelContent')).querySelectorAll('button,summary,select,input')].filter(el=>!el.disabled&&el.getClientRects().length);
    const i=list.indexOf(document.activeElement),el=list[i];
    if(el?.tagName==='SELECT'&&(press(14)||press(15))){
     el.selectedIndex=(el.selectedIndex+(press(14)?-1:1)+el.length)%el.length;
     for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true}));
    }else if(press(0)&&el)el.click();
    else list[i<0?0:(i+(press(12)||press(14)?-1:1)+list.length)%list.length]?.focus();
   }
  }
  last=keys;
 };
}

// Limit catch-up after background tabs and keep combat at a fixed 60 Hz.
export function simulate(remainder,delta,step){
 let seconds=remainder+Math.min(.05,Math.max(0,delta));
 while(seconds+1e-10>=1/60){
  seconds-=1/60;
  if(step(1/60)===false)return 0;
 }
 return Math.max(0,seconds);
}
