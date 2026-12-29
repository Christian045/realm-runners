import {Simulation} from './simulation.js?v=0.129.0';
import {commandsFor} from './commands.js?v=0.129.0';
import {paladinImpact} from './paladin.js?v=0.127.0';
import {SUMMON_DURATION,summonerEnabled,summonerShot,advanceSpiritTurn} from './summoner.js?v=0.127.0';
import {knightProductionImpact} from './knight-production.js?v=0.75.0';
import {heroShot,HERO_PROJECTILE_HEIGHT} from './hero-aim.js?v=0.127.0';
import {knightBladeTip} from './knight-reborn.js?v=0.49.0';
import {knightNorth051Impact} from './knight-north-051.js?v=0.53.1';
import {knightSide053Impact} from './knight-side-053.js?v=0.53.1';
import {impactStyle} from './visual-impact.js?v=0.28.0';
import {companionShot} from './companion-animation.js?v=0.77.0';
import {saveProgress} from './progression.js?v=0.128.0';

// Compatibility profile. Keep the exact legacy sockets, including the review flags.
// A different view must not replace this profile just because it has different bones.
export const classicSockets=Object.freeze({
 height:HERO_PROJECTILE_HEIGHT,shot:heroShot,companion:companionShot,
 summon:summonerShot,summonDuration:SUMMON_DURATION,summoning:summonerEnabled(),
 turn:advanceSpiritTurn,impact:impactStyle,
 strike(p,action){
    const aim=action.direction;
    const query=typeof window!=='undefined'?new URLSearchParams(window.location.search):null;
    const fullPreview=query?.has('previewKnight053');
    const northPreview=fullPreview||query?.has('previewKnightUp');
    return paladinImpact(p,action)||knightProductionImpact(p,aim,action.clip,query)||
     knightSide053Impact(p,aim,action.clip,fullPreview)||
     knightNorth051Impact(p,aim,action.clip,northPreview,fullPreview)||
     knightBladeTip(p,aim,action.clip);
 }
});

// Public API retained for the campaign, training hall and old saves.
export class Game extends Simulation {
 constructor(progress,input,onChange=()=>{},options={}){
  const camera={x:0,y:0,scale:1,w:960,h:540};
  const source={input,camera};
  super(progress,commandsFor(source),{
   sockets:options.sockets??classicSockets,save:options.save??saveProgress,onChange,
   emit(type,data){
    if(type==='focus'){camera.x=data.x-camera.w/2;camera.y=data.y-camera.h/2}
    options.emit?.(type,data);
   }
  });
  this.source=source;this.camera=camera;
 }
 get input(){return this.source.input}
 set input(value){this.source.input=value}
 update(dt,camera=this.camera){this.source.camera=camera;return super.update(dt)}
}
