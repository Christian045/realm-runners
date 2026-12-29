// Device polling stays on this side of the port. Targets and movement use world units.
// Read lazily: buffered inputs must be consumed exactly once, after cooldown checks.
export function commandsFor(source){
 return {
  movement:()=>source.input.movement(),
  aiming:p=>source.input.aiming(p,source.camera),
  get pointing(){return Boolean(source.input.mouse?.active)},
  get aimActive(){
   const i=source.input;
   return Boolean(i.padAim||i.mouse?.down||i.mobileAttack&&i.attackAim||i.attackTapQueued&&i.attackTapAim);
  },
  consumeTechnique:(ready,dt)=>source.input.consumeTechnique?.(ready,dt),
  consumeDash:(ready,dt)=>source.input.consumeDash(ready,dt),
  consumeAbility:(ready,dt)=>source.input.consumeAbility(ready,dt),
  attacking:(kind,ready,dt)=>source.input.attacking(kind,ready,dt),
  target:(p,range)=>source.input.target?.(p,source.camera,range),
  lobTarget:(p,range,enemies)=>source.input.lobTarget?.(p,source.camera,range,enemies),
  consumeLobRelease:()=>source.input.consumeLobRelease?.(),
  clearLobAim:()=>source.input.clearLobAim?.()
 };
}
