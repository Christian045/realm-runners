// Floor inlays sit below combat warnings. Keep architecture clear of door axes.
export function regionDetail(c,g){
 const m=g.journey;
 if(!m?.region)return;
 const cam=g.camera,act=m.region,chapter=m.step;
 c.save();
 const color=[null,['#df9f4d','#cb6950','#d3c298'],['#8db552','#a4da72','#559e99'],['#cde9ff','#80add6','#89e0fa'],['#e1ba7d','#ab5373','#9381bd'],['#b060da','#e05f86','#e5a152']][act][chapter];
 for(const r of g.dungeon.rooms){
  if(!r.discovered&&!r.visited||Math.abs(r.cx-cam.x-cam.w/2)>cam.w/2+310||Math.abs(r.cy-cam.y-cam.h/2)>cam.h/2+250)continue;
  c.save();c.translate(r.cx,r.cy);
  c.globalAlpha=.48;c.fillStyle=color;c.strokeStyle=color;c.lineWidth=2;
  if(act===1){
   if(chapter===1)c.rotate(Math.PI/2);
   const length=chapter===0?142:91;
   for(let i=-length;i<length;i+=19)c.fillRect(i,-21,6,42);
   for(const y of [-14,14])c.fillRect(-length,y,length*2,3);
  }else if(act===2){
   for(let j=0;j<6+chapter*3;j++){
    const a=2.4*j+r.id,x=86*Math.cos(a),y=64*Math.sin(a);
    c.beginPath();c.ellipse(x,y,13+j,5+j*.5,0,0,Math.PI*2);c.stroke();
    c.fillRect(x-2,y-2,4,4);
   }
  }else if(act===3){
   for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);c.beginPath();c.moveTo(20,0);c.lineTo(84+chapter*8,0);
    for(const dy of [-16,16]){c.moveTo(43,0);c.lineTo(62,dy)}
    c.stroke();
   }
  }else if(act===4){
   c.fillStyle=['#773643','#53233a','#352b5e'][chapter];c.fillRect(-42,-105,84,210);
   c.strokeRect(-38,-105,76,210);c.rotate(Math.PI/4);c.strokeRect(-24,-24,48,48);
  }else{
   for(let i=0;i<12;i++){
    c.rotate(Math.PI/6);c.beginPath();c.moveTo(20,0);c.lineTo(58,8);c.lineTo(83+chapter*10,-6);c.stroke();
   }
  }
  c.restore();
 }
 c.globalAlpha=.6;c.fillStyle=color;
 for(let j=0;j<22+chapter*8;j++){
  const x=cam.x+(j*239+cam.w+Math.sin(j+g.time)*8)%cam.w;
  const y=cam.y+((j*91+g.time*(act===3?39:-20))%cam.h+cam.h)%cam.h;
  c.fillRect(x,y,2,act===3?5:2);
 }
 c.restore();
}
