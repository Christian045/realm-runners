const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { activate } = require('./browser-live-capture.cjs');

const base = process.env.SUMMONER_BASE_URL || 'http://127.0.0.1:8000/';
const png = name => 'test-output/summoner-' + name + '.png';
const desktop = { width: 1024, height: 768 };
const phone = { width: 390, height: 844 };
const clips = ['idle', 'walk', 'attack', 'summon', 'special', 'dash', 'hurt', 'death'];

async function openGame(browser, mobile) {
 const page = await browser.newPage({
  viewport: mobile ? phone : desktop, isMobile: mobile, hasTouch: mobile,
  deviceScaleFactor: mobile ? 2 : 1
 });
 const errors = [], modules = new Map();
 page.on('pageerror', error => errors.push(error.message));
 page.on('response', r => {
  if (r.status() >= 400 && /\/(src|assets)\//.test(r.url())) errors.push(r.status() + ' ' + r.url());
 });
 page.on('request', request => {
  const match = new URL(request.url()).pathname.match(/\/src\/([^/]+\.js)$/);
  if (match && !modules.has(match[1])) modules.set(match[1], request.url());
 });
 // The real generator seeds runs from Date.now(). Both generated maps have
 // a walkable eastern doorway into a combat room on this date; RAF stays live.
 await page.clock.setFixedTime(new Date('2026-12-01T10:00:00.020Z'));
 const url = new URL(base);
 if (!mobile) url.searchParams.set('debugAnimations', '1');
 await page.goto(url.href);
 await page.locator('[data-action="class:summoner"]').waitFor();
 const sourceNames = ['render.js', 'summoner.js', 'hero-aim.js'];
 for (const file of sourceNames) assert.ok(modules.has(file), 'Game did not load ' + file);
 // Observe the objects the running app actually uses, including its import
 // query strings. No separate Game/Input, synthetic actors or spawned enemies.
 await page.evaluate(async sources => {
  const [{ Renderer }, { getSummonerAtlas, summonerPose }, { heroShot }] = await Promise.all([
   import(sources[0]), import(sources[1]), import(sources[2])
  ]);
  const probe = window.summonerReview = {
   shots: [], links: [], clips: new Set(), companions: new Set(), impacts: new Set(),
   heroShot, trainingActor: null
  };
  const draw = Renderer.prototype.draw;
  await new Promise(resolve => {
   Renderer.prototype.draw = function(game) {
    Renderer.prototype.draw = draw;
    probe.game = game;
    probe.renderer = this;
    resolve();
    return draw.call(this, game);
   };
  });
  const rig = probe.rig = getSummonerAtlas();
  const drawHero = rig.draw;
  rig.draw = function(ctx, actor, time) {
   const rendered = drawHero.apply(this, arguments);
   if (rendered && ctx.canvas.id === 'gameCanvas' && actor === probe.game.player) {
    probe.clips.add(summonerPose(actor, time).clip);
   } else if (rendered && ctx.canvas.dataset?.kind === 'summoner') {
    probe.trainingActor = actor;
    probe.trainingTime = time;
   }
   return rendered;
  };
  const creatures = probe.renderer.companions;
  const drawCompanion = creatures.draw;
  creatures.draw = function(ctx, actor) {
   const rendered = drawCompanion.apply(this, arguments);
   if (rendered && ctx.canvas.id === 'gameCanvas') probe.companions.add(actor.kind);
   return rendered;
  };
  const game = probe.game;
  const launch = game.spawnHeroProjectile;
  game.spawnHeroProjectile = function(shot, direction) {
   const result = launch.apply(this, arguments);
   const bullet = this.projectiles.at(-1);
   probe.shots.push({ aim: { ...direction }, direction: { ...this.player.heroAction.direction },
    clip: this.player.heroAction.clip, origin: { x: shot.x, y: shot.y },
    visible: { x: bullet.x, y: bullet.y - bullet.visualHeight } });
   return result;
  };
  const link = game.linkSummon;
  game.linkSummon = function(shot, ally) {
   const result = link.apply(this, arguments);
   const effect = this.effects.at(-1);
   const socket = heroShot(this.player);
   probe.links.push({
    kind: ally.kind, clip: summonerPose(this.player).clip,
    aligned: effect.type === 'grimoire-link' && effect.x === socket.x && effect.y === socket.y &&
     effect.toX === ally.x && effect.toY < ally.y
   });
   return result;
  };
  const release = game.resolveCompanionAttack;
  game.resolveCompanionAttack = function(creature) {
   const before = this.effects.length;
   const result = release.apply(this, arguments);
   if (this.effects.slice(before).some(e => e.kind === creature.kind &&
     ['companion-release', 'companion-impact'].includes(e.type))) probe.impacts.add(creature.kind);
   return result;
  };
 }, sourceNames.map(file => modules.get(file)));
 return { page, errors };
}

async function choose(page, kind, mobile) {
 await activate(page, '[data-action="class:summoner"]', mobile);
 await activate(page, '[data-action="servant:' + kind + '"]', mobile);
 await page.waitForFunction(kind => {
  const { rig, renderer } = window.summonerReview;
  return rig.ready && renderer.companions.entries[kind] && renderer.companions.entries.giant &&
   [...document.querySelectorAll('canvas[data-companion]')].every(c =>
    c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 100));
 }, kind);
 assert.equal(await page.locator('.caption108 strong').textContent(), 'Beschwörer');
}

async function training(page) {
 await page.locator('[data-action="animationLab"]').click();
 await page.waitForFunction(() => [...document.querySelectorAll('[data-info]')].length === 6 &&
  [...document.querySelectorAll('[data-info]')].every(label => label.textContent.includes('Bild')));
 await page.locator('[data-lab="pause"]').click();
 const gallery = await page.evaluate(async clips => {
  const lab = document.querySelector('.animation-lab');
  const select = lab.querySelector('[data-lab="state"]');
  const seek = lab.querySelector('[data-lab="seek"]');
  const source = lab.querySelector('canvas[data-kind="summoner"]');
  const labels = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  const names = ['Stand', 'Lauf', 'Angriff', 'Dienerruf', 'Riesenruf', 'Dash', 'Treffer', 'Tod'];
  const cellW = 116, cellH = 116, margin = 96, top = 36;
  function sheet(columns) {
   const canvas = document.createElement('canvas');
   canvas.width = margin + cellW * 8;
   canvas.height = top + cellH * clips.length;
   const g = canvas.getContext('2d');
   g.fillStyle = '#111921';
   g.fillRect(0, 0, canvas.width, canvas.height);
   g.fillStyle = '#dfd6bf';
   g.font = '14px system-ui';
   g.textBaseline = 'middle';
   columns.forEach((text, i) => g.fillText(text, margin + (i + .45) * cellW, top / 2));
   names.forEach((text, i) => g.fillText(text, 9, top + (i + .5) * cellH));
   return g;
  }
  const views = sheet(labels), cycles = sheet(['0 %', '13 %', '25 %', '38 %', '50 %', '63 %', '75 %', '88 %']);
  const paintCell = (g, row, col) => g.drawImage(source, 70, 18, cellW, cellH, margin + col * cellW, top + row * cellH, cellW, cellH);
  const probe = window.summonerReview;
  const offscreen = document.createElement('canvas');
  offscreen.width = source.width;
  offscreen.height = source.height;
  const art = offscreen.getContext('2d', { willReadFrequently: true });
  for (const [row, clip] of clips.entries()) {
   const directions = new Set();
   select.value = clip;
   if (select.value !== clip) throw Error('Missing training hall state: ' + clip);
   select.dispatchEvent(new Event('input', { bubbles: true }));
   for (let i = 0; i < 8; i++) {
    lab.querySelector('[data-direction="' + i + '"]').click();
    const poses = new Set();
    for (let frame = 0; frame < 8; frame++) {
     seek.value = String(125 * frame + 1);
     seek.dispatchEvent(new Event('input', { bubbles: true }));
     probe.trainingActor = null;
     await new Promise(r => requestAnimationFrame(r));
     const info = lab.querySelector('[data-info="summoner"]').textContent;
     const [state, face] = info.split(' · ');
     if (state !== clip || face?.replace('E', 'O') !== labels[i] || !probe.trainingActor)
      throw Error('Wrong training render for ' + clip + '/' + labels[i] + ': ' + info);
     const actor = probe.trainingActor;
     art.clearRect(0, 0, offscreen.width, offscreen.height);
     if (!probe.rig.draw(art, actor, probe.trainingTime)) throw Error('Undrawn pose ' + info);
     const pixels = art.getImageData(56, 10, 144, 132).data;
     let hash = 2166136261, ink = 0;
     for (let k = 0; k < pixels.length; k += 4) {
      if (pixels[k + 3] < 128) continue;
      ink++;
      hash = Math.imul(hash ^ k ^ (pixels[k] << 16 | pixels[k + 1] << 8 | pixels[k + 2]), 16777619);
     }
     if (ink < 210) throw Error('Almost empty production frame: ' + info);
     poses.add(hash);
     if (i === 3) paintCell(cycles, row, frame);
     if (frame !== (clip === 'walk' ? 1 : 4)) continue;
     paintCell(views, row, i);
     directions.add(hash);
     if (['attack', 'summon', 'special'].includes(clip)) {
      const shot = probe.heroShot(actor);
      const sample = art.getImageData(Math.round(shot.x) - 3, Math.round(shot.y) - 3, 7, 7).data;
      if (!sample.some((v, k) => k % 4 === 3 && v >= 150 && Math.max(sample[k - 3], sample[k - 2], sample[k - 1]) >= 130))
       throw Error('Release socket misses the painted book in ' + info);
     }
    }
    if (poses.size < 2) throw Error('Animation is frozen: ' + clip + '/' + labels[i]);
   }
   if (directions.size !== 8) throw Error(clip + ': only ' + directions.size + ' distinct directions');
  }
  return [views, cycles].map(g => g.canvas.toDataURL('image/png').split(',')[1]);
 }, clips);
 fs.writeFileSync(png('eight-directions'), Buffer.from(gallery[0], 'base64'));
 fs.writeFileSync(png('action-frames'), Buffer.from(gallery[1], 'base64'));
 await page.locator('[data-lab="state"]').selectOption('idle');
 await page.locator('[data-direction="3"]').click();
 await page.waitForFunction(() => document.querySelector('[data-info="summoner"]').textContent.startsWith('idle ·'));
 await page.locator('.lab-grid').screenshot({ path: png('comparison') });
 await page.locator('[data-lab="close"]').click();
}

async function start(page, kind, mobile) {
 await activate(page, '[data-action="start"]', mobile);
 await page.locator('#overlay').waitFor({ state: 'hidden' });
 await page.waitForFunction(kind => {
  const p = window.summonerReview;
  return p.game.player?.kind === 'summoner' && p.game.servant?.kind === kind &&
   p.clips.has('summon') && p.companions.has(kind);
 }, kind);
 return page.evaluate(() => window.summonerReview.game.player.x);
}

async function reverseShot(page, startX) {
 await page.waitForFunction(startX => {
  const p = window.summonerReview, hero = p.game.player;
  return hero.x < startX - 10 && hero.heroMoveDirection?.x < -.8 && hero.direction.x > .8 &&
   p.shots.some(s => s.clip === 'attack' && s.aim.x > .8 && s.direction.x > .8);
 }, startX);
 const launch = await page.evaluate(() => window.summonerReview.shots.find(s => s.aim.x > .8));
 assert.deepEqual(launch.origin, launch.visible, 'The first visible projectile pixel uses the book socket');
 assert.equal(await page.evaluate(() => window.summonerReview.game.giant), null);
}

async function awaitCombat(page) {
 // Waiting for enemies guarantees that a real chamber was entered and sealed.
 await page.waitForFunction(() => window.summonerReview.game.enemies.some(e => e.hp > 0), null, { timeout: 18000 });
}

async function awaitGiant(page, kind) {
 await page.waitForFunction(() => {
  const p = window.summonerReview;
  return p.clips.has('special') && p.companions.has('giant') && p.game.giant?.appearanceElapsed >= .45;
 });
 await page.locator('#statusHud .giant').waitFor();
 assert.equal(await page.evaluate(() => window.summonerReview.game.servant.kind), kind);
 assert.ok(await page.evaluate(() => window.summonerReview.links.some(e => e.kind === 'giant' && e.clip === 'special' && e.aligned)));
}

async function aimEast(page, y = 0) {
 const spot = await page.evaluate(y => {
  const { player, camera } = window.summonerReview.game;
  const canvas = document.getElementById('gameCanvas'), rect = canvas.getBoundingClientRect();
  return { x: rect.left + (player.x - camera.x + 185) * camera.scale * rect.width / canvas.width,
   y: rect.top + (player.y - camera.y + y) * camera.scale * rect.height / canvas.height };
 }, y);
 await page.mouse.move(spot.x, spot.y);
}

async function desktopRun(browser, kind) {
 const { page, errors } = await openGame(browser, false);
 try {
  await choose(page, kind, false);
  if (kind === 'imp') {
   await page.setViewportSize({ width: desktop.width, height: 1100 });
   await page.locator('.hall90 .panel').evaluate(el => { el.scrollTop = 0; });
   await page.locator('.hall90 .panel').screenshot({ path: png('menu') });
   await page.setViewportSize(desktop);
   await training(page);
  }
  const startX = await start(page, kind, false);
  if (kind === 'bat') {
   await page.waitForFunction(() => window.summonerReview.links.some(e => e.kind === 'bat' && e.clip === 'summon' && e.aligned));
  }
  if (kind === 'imp') {
   await aimEast(page);
   await page.keyboard.down('a');
   await page.mouse.down();
   await reverseShot(page, startX);
   await page.mouse.up();
   await page.keyboard.up('a');
  }
  // Check the standalone dash clip after the cast finishes. Concurrent casts retain their own clip.
  await page.waitForFunction(()=>!window.summonerReview.game.player.heroAction);
  await page.keyboard.down('d');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.summonerReview.clips.has('dash'));
  await awaitCombat(page);
  await page.keyboard.up('d');
  await aimEast(page, 110);
  if (kind === 'imp') {
   const entryY = await page.evaluate(() => window.summonerReview.game.player.y);
   await page.keyboard.down('s');
   await page.waitForFunction(entryY => window.summonerReview.game.player.y > entryY + 50, entryY);
   await page.keyboard.up('s');
   await aimEast(page, 100);
   await page.keyboard.press('q');
   await awaitGiant(page, kind);
   await page.mouse.down();
   await page.waitForFunction(() => window.summonerReview.game.giant?.appearanceElapsed > 1);
   await page.screenshot({ path: png('dungeon') });
   const clip = await page.evaluate(() => {
    const { camera, player } = window.summonerReview.game;
    const c = document.getElementById('gameCanvas'), r = c.getBoundingClientRect();
    const x = r.x + (player.x - camera.x) * camera.scale * r.width / c.width;
    const y = r.y + (player.y - camera.y) * camera.scale * r.height / c.height;
    return { x: Math.round(x - 160), y: Math.round(y - 170), width: 510, height: 330 };
   });
   await page.screenshot({ path: png('dungeon-detail'), clip });
   await page.mouse.up();
   await page.waitForFunction(() => window.summonerReview.impacts.has('giant'));
  }
  await page.waitForFunction(kind => window.summonerReview.impacts.has(kind), kind);
  if (kind === 'bat') await page.screenshot({ path: png('bat') });
  assert.deepEqual(errors, []);
 } finally { await page.close(); }
}

async function mobileRun(browser) {
 const { page, errors } = await openGame(browser, true);
 try {
  await choose(page, 'spirit', true);
  await activate(page, '[data-action="classic"]', true);
  await activate(page, '[data-action="tower"]', true);
  const startX = await start(page, 'spirit', true);
  await page.locator('#roomText').filter({ hasText: 'TURM 1/10' }).waitFor();
  const center = async selector => {
   const box = await page.locator(selector).boundingBox();
   assert.ok(box, 'Missing touch control ' + selector);
   return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const left = await center('#joystick'), right = await center('#attackTouch');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const point = (id, center, dx = 0, dy = 0) => ({ id, x: center.x + dx, y: center.y + dy });
  await touch('touchStart', point(1, left), point(2, right));
  await touch('touchMove', point(1, left, -36), point(2, right, 36));
  await reverseShot(page, startX);
  await page.screenshot({ path: png('mobile-sticks') });
  await touch('touchMove', point(1, left, -36), point(2, right, 0, -36));
  await page.waitForFunction(() => window.summonerReview.shots.some(s => s.aim.y < -.8));
  await touch('touchEnd');
  await touch('touchStart', point(1, left));
  await touch('touchMove', point(1, left, 36));
  await page.waitForFunction(() => window.summonerReview.game.player.direction.x > .8);
  await touch('touchEnd');
  await page.waitForFunction(()=>!window.summonerReview.game.player.heroAction);
  await activate(page, '#dashTouch', true);
  await page.waitForFunction(() => window.summonerReview.clips.has('dash'));
  await touch('touchStart', point(1, left));
  await touch('touchMove', point(1, left, 36));
  await awaitCombat(page);
  await touch('touchEnd');
  await activate(page, '#abilityTouch', true);
  await awaitGiant(page, 'spirit');
  await page.waitForFunction(() => window.summonerReview.impacts.has('spirit') &&
   window.summonerReview.game.giant?.appearanceElapsed > 1);
  await page.screenshot({ path: png('tower') });
  assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  assert.deepEqual(errors, []);
 } finally { await page.close(); }
}

(async () => {
 fs.mkdirSync('test-output', { recursive: true });
 const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || process.env.CHROMIUM_EXECUTABLE });
 try {
  await desktopRun(browser, 'imp');
  await desktopRun(browser, 'bat');
  await mobileRun(browser);
  console.log('Summoner: 512 painted training samples, 64 clip/direction combinations, 24 book releases, three servants and giant in combat, keyboard/mouse and mobile sticks, dash, and tower.');
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
