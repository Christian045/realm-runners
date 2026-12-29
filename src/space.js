// Planar game units. Y points south. Z points up. Layer identifies the support,
// even where a bridge and a path have identical (x,y). Sprite offsets are not Z.
export const position=({x,y,z=0,layer=0})=>({x,y,z,layer});
export function unproject(x,y,rect,view,w=view.w,h=view.h){
 return {x:view.x+(x-rect.left)*w/rect.width,y:view.y+(y-rect.top)*h/rect.height};
}
export function project(p,rect,view){
 return {x:rect.left+(p.x-view.x)*rect.width/view.w,y:rect.top+(p.y-view.y)*rect.height/view.h};
}
export function groundPick(pointer,canvas,view,rect=canvas.getBoundingClientRect()){
 return view.pick?.(pointer.x,pointer.y,rect)||
  unproject(pointer.x,pointer.y,rect,view,canvas.width/view.scale,canvas.height/view.scale);
}
// Optional authoring primitive. A positive step count quantises a ramp to stairs.
export function elevation({from,to,steps=0},point){
 const dx=to.x-from.x,dy=to.y-from.y;
 const length2=dx*dx+dy*dy;
 if(!length2)return from.z;
 let t=Math.max(0,Math.min(1,((point.x-from.x)*dx+(point.y-from.y)*dy)/length2));
 if(steps>0)t=Math.floor(t*steps)/steps;
 return from.z+(to.z-from.z)*t;
}
// A bridge never implicitly joins the road below. Optional directed links
// are shared by navigation and collision. Existing maps follow the flat fast path.
export function traverse(map,from,x,y,radius,seal){
 if(!map.canMove(x,y,radius,seal,from))return false;
 if(map.surface){
  const next=map.surface(from,x,y);
  if(!next||!Number.isFinite(next.z))return false;
  const layer=next.layer??0;
  if(layer!==(from.layer??0)&&!next.link)return false;
  from.layer=layer;from.z=next.z;
 }
 from.x=x;from.y=y;return true;
}
export function worldRoute(map,from,to,options={}){
 const nodes=[position(from)],parents=[-1],key=p=>JSON.stringify([p.layer,p.x,p.y]);
 const goal=key(position(to)),seen=new Set([key(nodes[0])]);
 for(let i=0;i<nodes.length&&i<(options.limit??6500);i++){
  const p=nodes[i];
  if(key(p)===goal){
   const path=[];for(let j=i;j>0;j=parents[j])path.push(nodes[j]);
   return path.reverse();
  }
  for(const {x,y} of map.neighbors(p)){
   const next={...p};
   if(!traverse(map,next,x,y,options.radius??0,options.seal??false))continue;
   const id=key(next);if(seen.has(id))continue;
   seen.add(id);nodes.push(next);parents.push(i);
  }
 }
 return [];
}
