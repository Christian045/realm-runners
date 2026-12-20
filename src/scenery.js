import {TILE as T} from './data.js';
import {ROOM_W as W,ROOM_H as H} from './dungeon.js';
const items=new WeakMap();
export function furnishings(d,r){
 if(items.has(r))return items.get(r);
 const out=[];
 if(r.type==='combat'||r.type==='start'||r.type==='elite'){
  for(const side of [-1,1]){
   const options=[];
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if((x-(W-1)/2)*side<3||Math.abs(y-(H-1)/2)<2)continue;
    const tx=r.gx*W+x,ty=r.gy*H+y;
    if(d.tileAt(tx,ty)===0&&d.tileAt(tx+side,ty)===1)
     options.push({x:(tx+.5)*T,y:(ty+.5)*T,index:8+((r.sceneSeed>>>(side+3))&1)});
   }
   if(options.length)out.push(options[(r.sceneSeed>>>(side+4))%options.length]);
  }
 }
 items.set(r,out);return out;
}
export function breakNearby(game,source,range,hit=()=>true){
 const d=game.dungeon,r=d.roomAt?.(source.x,source.y);
 if(!r||!d.tileAt)return;
 for(const o of furnishings(d,r)){
  if(o.broken||Math.hypot(o.x-source.x,o.y-source.y)>range+13||!hit(o))continue;
  o.broken=true;o.when=game.time;
  game.createEffect('burst',o.x,o.y,o.index===8?'#d29656':'#dcb797',.2,14);
 }
}
