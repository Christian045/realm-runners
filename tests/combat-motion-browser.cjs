// Exercise the live class atlas in both engines without touching the save or input.
module.exports=async function checkMotion(page,engine){
 await page.waitForFunction(()=>window.testGame.player.kind==='warrior'?
  window.testRenderer.knight?.ready:window.testRenderer.heroes?.ready);
 const result=await page.evaluate(()=>{
  const player=window.testGame.player,r=window.testRenderer,kind=player.kind;
  const canvas=document.createElement('canvas'),album=document.createElement('canvas');
  canvas.width=canvas.height=144;album.width=112*4;album.height=112;
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),out=album.getContext('2d');
  out.fillStyle='#243338';out.fillRect(0,0,album.width,album.height);
  const vectors=Array.from({length:8},(_,n)=>({x:-Math.sin(n*Math.PI/4),y:Math.cos(n*Math.PI/4)}));
  const atlas=kind==='warrior'?r.knight:r.heroes;
  const slot=kind==='warrior'?'knightAction':'heroAction';
  let frames=0;
  for(const [i,d] of vectors.entries())for(const [j,aim] of vectors.entries()){
   const p={...player,x:72,y:112,direction:aim,hp:100,hurtTimer:0,invulnerable:0,
    combatMotion:true,touchAiming:true,heroMoveDirection:d,knightMoveDirection:d,dashVector:d};
   for(const [k,clip] of ['walk','attack','attack','special','special','walk','idle'].entries()){
    const dash=k===2||k===4;
    p.dashTimer=dash?.09:0;p.moving=!dash&&clip!=='idle';
    p.walkDistance=9*(k+1);p.hunterWalkDistance=p.knightWalkDistance=p.mageWalkDistance=12*(k+1);
    p[slot]=k>=1&&k<=4?{clip:clip==='attack'&&kind==='warrior'?'attack1':clip,
     direction:aim,elapsed:.2,duration:.4,recipe:'burn'}:null;
    ctx.clearRect(0,0,144,144);atlas.draw(ctx,p,1+k/60);
    const data=ctx.getImageData(0,0,144,144).data;
    let top=0,feet=0;
    for(let n=3;n<data.length;n+=4)if(data[n]>90){
     if(n<144*4*89)top++;else feet++;
    }
    if(top<90||feet<18)throw Error([kind,i,j,k,top,feet].join('/'));
    if(k>=1&&k<=4&&i===[2,4,1,7][k-1]&&j===[6,0,3,5][k-1])
     out.drawImage(canvas,16,12,112,112,(k-1)*112,0,112,112);
    frames++;
   }
  }
  return {kind,frames,preview:album.toDataURL('image/webp',.84)};
 });
 if(result.frames!==448)throw Error('Missing motion samples');
 console.log(engine.name(),result.kind,'64 directions, 448 animation samples OK');
 if(engine.name()==='chromium'&&process.env.GITHUB_REF_NAME==='combat-127')
  console.log('POSE127',result.kind,result.preview);
};
