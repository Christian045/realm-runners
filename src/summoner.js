import {spiritPose,drawSpirit} from './spirit-gear.js?v=0.127.0';
import {drawGear} from './held-gear.js?v=0.93.0';
import {heroPose,heroFacing} from './hero-animation.js?v=0.127.0';
import {locomotionFrame} from './locomotion.js?v=0.75.0';
import {BOOK_POINTS, REST_POINTS} from './summoner-book.js?v=0.77.0';

export const SUMMON_DURATION = .66;
export const SUMMONER_CLIPS = ['idle', 'walk', 'attack', 'summon', 'special', 'dash', 'hurt', 'death'];
const cell = 96, anchorX = 48, anchorY = 88;
const enabled = typeof location === 'undefined' || !new URLSearchParams(location.search).has('legacyHeroArt');
export const summonerEnabled = () => enabled;

// The actor snaps to octants while spells keep the exact aim ray.
export function summonerPose(p, time = 0, action = p.heroAction) {
 const sampled = heroPose(action === p.heroAction ? p : {...p, heroAction: action}, time);
 let {clip, direction, progress} = sampled;
 if (clip === 'walk' && p.summonerAimActive) direction = p.direction;
 if (clip === 'idle' && p.summonElapsed < SUMMON_DURATION) {
  clip = 'summon';
  progress = Math.max(0, p.summonElapsed / SUMMON_DURATION);
  direction = p.summonDirection || direction;
 }
 direction ??= {x: 0, y: 1};
 const row = (Math.round((Math.atan2(direction.y, direction.x) - Math.PI / 2) / (Math.PI / 4)) + 8) % 8;
 const gait = locomotionFrame(p, direction);
 let frame = Math.min(7, Math.floor(progress * 8));
 if (clip === 'walk') frame = gait;
 if (clip === 'idle') frame = ((Math.floor(time * 8 / 2.4) % 8) + 8) % 8;
 return {clip, direction, row, frame, gait, progress, face: heroFacing(direction)};
}

let fallback=false;
export function summonerShot(p, action = p.heroAction) {
 const pose = summonerPose(p, 0, action);
 const [px, py] = BOOK_POINTS[pose.clip]?.[pose.row][pose.frame] || REST_POINTS[pose.row];
 const {x,y}=fallback?{x:Math.round(p.x)-anchorX+px,y:Math.round(p.y)-anchorY+py}:spiritPose(p,pose).source;
 const d = pose.direction;
 const target = action?.target || {x: p.x + d.x * 260, y: p.y + d.y * 260 - 27};
 const dx = target.x - x, dy = target.y - y, length = Math.hypot(dx, dy);
 const aim = length > 1e-6 ? {x: dx / length, y: dy / length} : d;
 return {x, y, color: fallback?'#a4dfbf':spiritPose(p,pose).color, mount: {x, y}, aim, face: pose.face, angle: Math.atan2(aim.y, aim.x), reach: 0};
}

async function loadSheet(clip) {
 const image = new Image();
 image.decoding = 'async';
 image.src = new URL('../assets/heroes/summoner/grimoire/' + clip + '.png?v=0.77.0', import.meta.url).href;
 await image.decode();
 if (image.width !== cell * 8 || image.height !== cell * 8) throw Error('Invalid grimoire sheet: ' + clip);
 return image;
}

export class SummonerAtlas {
 constructor(loader = loadSheet) {
  this.load = loader;
  this.sheets = {};
  this.ready = false;
  this.previewLoading = loader===loadSheet?this.loadSpirit():this.read(['idle']);
 }
 async loadSpirit(){
  try{
   const image=new Image();
   image.src=new URL('../assets/spirit997.webp',import.meta.url).href;
   await image.decode();
   if(image.width!==1600||image.height!==4000)throw Error('Incomplete spirit sheet');
   this.spirit=image;
   this.ready=true;
   return true;
  }catch(error){
   fallback=true;
   console.warn('Using classic summoner sheets',error);
   return this.read(['idle']);
  }
 }
 async read(clips) {
  try {
   await Promise.all(clips.map(async clip => { this.sheets[clip] = await this.load(clip); }));
   return true;
  } catch (error) {
   this.failed = true;
   console.warn('Beschwörer-Grafik konnte nicht geladen werden.', error);
   return false;
  }
 }
 get loading() {
  // The class cards only need the idle sheet. Decode the actions on selection.
  return this.pending ??= this.previewLoading.then(async ok=>this.ready=!!this.spirit||ok&&await this.read(SUMMONER_CLIPS.slice(1)));
 }
 draw(ctx, p, time = 0) {
  const pose = summonerPose(p, time);
  if(this.spirit)return drawSpirit(ctx,p,pose,time,this.spirit);
  const sheet = this.sheets[pose.clip] || this.sheets.idle;
  if (!sheet) return false;
  const x = Math.round(p.x) - anchorX, y = Math.round(p.y) - anchorY;
  const sx = pose.frame * cell, sy = pose.row * cell;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (p.invulnerable > 0 && p.hp > 0 && Math.floor(time * 24) % 4 === 0) ctx.globalAlpha *= .7;
  if (p.moving && this.sheets.walk && (pose.clip === 'attack' || pose.clip === 'special')) {
   // Both sheets meet inside the coat tails. Keep stepping/backpedalling while casting.
   const seam = 70;
   drawGear(ctx,p,pose.clip,sheet, sx, sy, cell, seam, x, y, cell, seam);
   ctx.drawImage(this.sheets.walk, pose.gait * cell, sy + seam, cell, cell - seam, x, y + seam, cell, cell - seam);
  } else {
   drawGear(ctx,p,pose.clip,sheet, sx, sy, cell, cell, x, y, cell, cell);
  }
  ctx.restore();
  return true;
 }
 preview(ctx, width, height, time = 0) {
  if (!this.spirit&&!this.sheets.idle) return false;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(Math.round(width / 2), Math.round(height * .92));
  const scale = Math.min(width / 72, height / 84);
  ctx.scale(scale, scale);
  this.draw(ctx, {x: 0, y: 0, hp: 1, direction: {x: -.6, y: 1}}, time);
  ctx.restore();
  return true;
 }
}

let model;
export function getSummonerAtlas() {
 if (!enabled || typeof Image === 'undefined') return null;
 return model ??= new SummonerAtlas();
}

// Let the cloth settle into the new view without delaying input or aim.
export function advanceSpiritTurn(p,dt){
 const {row,clip}=summonerPose(p);
 const changed=p.spiritRow!==undefined&&p.spiritRow!==row;
 p.spiritRow=row;
 p.spiritTurn=clip==='walk'||clip==='idle'
  ?changed?.064:Math.max(0,(p.spiritTurn||0)-dt)
  :0;
}
