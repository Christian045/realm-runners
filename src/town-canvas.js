import {terrain} from './streets.js?v=0.128.0';
import {border,landscape,weather} from './districts.js?v=0.128.0';
import {innArt} from './inn.js?v=0.128.0';
import {drawExit} from './quarter.js?v=0.128.0';
import {life} from './living.js?v=0.128.0';
import {townArt,labels} from './town-art.js?v=0.128.0';
export function townCanvas(renderer,canvas){
 const ctx=canvas.getContext('2d'),maps=[],painter=Object.create(renderer);
 painter.ctx=ctx;
 let ground,frame;
 return {
  overview(){return ground??=terrain()},
  draw({area,inside,t,p,view,viewport,time,sun,wet,groups}){
  const {w,h,scale}=viewport;
  ctx.imageSmoothingEnabled=false;
  if(inside){
   if(!frame||frame.width!==w||frame.height!==h||frame.area!==area){
    frame=document.createElement('canvas');frame.width=w;frame.height=h;frame.area=area;
    border(frame.getContext('2d'),view,area,time);
   }
   ctx.drawImage(frame,0,0);
  }else border(ctx,view,area,time);
  ctx.save();ctx.scale(scale,scale);ctx.translate(-view.x,-view.y);
  if(!inside){
   ground??=terrain();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(ground,0,0,2160,920);
  }
  for(const {i,x,y} of groups){
   ctx.save();ctx.translate(x,y);
   if(i<3){maps[i]??=i===2?innArt():townArt(i);maps[i](ctx,t,time)}
   else landscape(i,ctx,t,time);
   ctx.restore();
  }

  if(inside)drawExit(ctx,area);
  else{
   ctx.fillStyle='rgba(9,16,63,'+sun.dark*.53+')';ctx.fillRect(view.x,view.y,w,h);
   ctx.fillStyle='rgba(255,131,46,'+(.12*Math.sin(sun.dark*Math.PI))+')';ctx.fillRect(view.x,view.y,w,h);
   if(wet){ctx.fillStyle='#15325436';ctx.fillRect(view.x,view.y,w,h)}
  }
  for(const {i,x,y,group,npc,site} of groups){
   ctx.save();ctx.translate(x,y);
   ctx.beginPath();ctx.rect(0,0,720,460);ctx.clip();
   if(i!==5)life(ctx,group,inside?0:sun.dark,time,npc,inside);
   if(!inside)weather(ctx,time,wet,i);
   labels(ctx,t,site,i);
   ctx.restore();
  }
  ctx.translate(p.x,p.y);ctx.scale(1/scale,1/scale);ctx.translate(-p.x,-p.y);
  painter.player(p,time);ctx.restore();
  }
 };
}
