// Capture matching weather and water views from candidate and baseline builds.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const [, , build = 'output/qa.html', out = 'output/light/D/weather', ...flags] = process.argv;
const requireDust = flags.includes('--require-dust');
const time = 27.3;

async function check() {
 const {spots, sample, climate} = await import('../src/roam/atlas.js');
 const browser = await chromium.launch({channel: 'msedge', headless: true});
 try {
  const page = await browser.newPage({offline: true, viewport: {width: 1600, height: 900}});
  const consoleErrors = [], requests = [], captures = [];
  page.on('pageerror', e => consoleErrors.push(e.message));
  page.on('console', m => {
   if (m.type() === 'error' || /INVALID_|feedback loop/i.test(m.text())) consoleErrors.push(m.text().slice(0, 1000));
  });
  page.on('request', r => {
   if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await page.goto(pathToFileURL(path.resolve(build)).href);
  await page.waitForFunction(() => window.qa && !qa.g.busy);
  await page.evaluate(() => qa.speed(0));
  const action = async command => {
   await page.evaluate(c => qa.action(c), command);
   await page.waitForFunction(() => !qa.g.busy, null, {timeout: 35000});
  };
  await action('motion:1');
  await action('quality:2');
  await action('roam');
  await page.waitForFunction(() => qa.g.tour?.scene && !qa.g.busy);
  await page.evaluate(() => qa.g.busy = true);

  const roam = [
   {key: 'polar-road', spot: 4, d: 330, modes: ['on','later','still','low'], lowCamera: true},
   {key: 'red-rock-dust', spot: 12, d: 214, modes: ['on','later','still'], lowCamera: true},
   {key: 'sakura-petals', spot: 8, d: 432, modes: ['on','later','still']},
   {key: 'mirror-lake', spot: 8, point: [-46,58], modes: ['on','later'], target: [122,68], lift: 2.2, tilt: -.229},
   {key: 'cape-shallows', spot: 0, point: [-2622,-2568], modes: ['on','later'], target: [-2360,-2450], lift: 1.9, tilt: -.239}
  ];
  const races = [
   {key: 'wild-polar-road', book: 2, track: 2, d: 210, modes: ['on','later','still','low']},
   {key: 'classic-cape', book: 1, track: 0, d: 1195, lens: 4, clock: 9.1, modes: ['on','later']}
  ];

  async function capture(key, mode, clock, shot) {
   const {jpg, ...row} = await page.evaluate(({mode, clock, shot}) => {
    const {g, view, action} = qa;
    const motion = mode !== 'still', quality = mode === 'low' ? 0 : 2;
    // Keep play paused between deterministic draws. Use the game's settings
    // actions so low quality also exercises the normal render resize path.
    g.busy = false;
    if (g.p.motion !== motion) action('motion:' + (+motion));
    if (g.p.quality !== quality) action('quality:' + quality);
    g.busy = true;
    let world, camera;
    if (shot.roam) {
     const {scene, t} = g.tour;
     t.cam = shot.lowCamera ? 2 : 0;
     t.mode = shot.look ? 'photo' : 'drive';
     if (shot.look) t.photo = shot.look;
     scene.draw(clock, .20);
     scene.draw(clock, 0);
     world = scene.scene;
     camera = scene.cam;
    } else {
     const race = g.race;
     race.count = 0;
     race.time = clock;
     Object.assign(race.p, {d: shot.d, x: -.47, v: 49});
     g.p.cam = shot.track === 2 ? 2 : 0;
     view.draw(clock, 1.25, race, 'race');
     if (shot.lens) view.film(clock, 0, race, shot.lens, true);
     else view.draw(clock, 0, race, 'race');
     world = view.life.group.parent;
     camera = view.cam;
    }
    let particles, lake;
    world.traverse(obj => {
     const uni = obj.material?.uniforms;
     if (uni?.lakeLight) lake = uni.lakeLight.value;
     if (!uni || !(uni.weights && uni.origin) && uni.mood?.value !== 3) return;
     let visible = true;
     for (let parent = obj; parent; parent = parent.parent) visible &&= parent.visible;
     const weights = uni.weights?.value;
     particles = {
      visible,
      time: uni.time?.value,
      weights: weights?.toArray?.() ?? weights,
      desert: uni.desert?.value,
      beams: uni.beams?.value,
      direction: uni.forward?.value?.toArray(),
      vertices: obj.geometry.attributes.position.count,
      drawCount: obj.geometry.drawRange.count === Infinity ? null : obj.geometry.drawRange.count
     };
    });
    const canvas = document.querySelector('#view'), probe = document.createElement('canvas');
    probe.width = 120;
    probe.height = 68;
    const ctx = probe.getContext('2d');
    ctx.drawImage(canvas, 0, 0, 120, 68);
    let sum = 0, hash = 0;
    const pixels = ctx.getImageData(0, 0, 120, 68).data;
    for (let i = 0; i < pixels.length; i += 4) {
     sum += pixels[i] + pixels[i+1] + pixels[i+2];
     hash = (Math.imul(hash, 31) + pixels[i] + (pixels[i+1] << 8) + (pixels[i+2] << 16)) >>> 0;
    }
    return {
     jpg: canvas.toDataURL('image/jpeg', .964).split(',')[1],
     motion, quality, clock, particles, lake, hash, meanRGB: sum / (120 * 68 * 3),
     width: canvas.width, height: canvas.height, camera: camera.position.toArray(),
     triangles: view.info.render.triangles
    };
   }, {mode, clock, shot});
   const image = Buffer.from(jpg, 'base64');
   assert(image.length > 18000 && row.meanRGB > 8 && row.meanRGB < 244, key + ' image is blank');
   fs.writeFileSync(path.join(out, key + '.jpg'), image);
   const result = {key, mode, ...row};
   captures.push(result);
   return result;
  }

  async function compare(config, shot) {
   const samples = Object.create(null);
   for (const mode of config.modes) {
    samples[mode] = await capture(config.key + '-' + mode, mode, (config.clock ?? time) + (mode === 'later' ? .79 : 0), shot);
   }
   if (samples.later) {
    assert.notEqual(samples.on.hash, samples.later.hash, config.key + ' frame must animate');
    assert(samples.on.camera.every((value, i) => Math.abs(value - samples.later.camera[i]) < .15),
     config.key + ' camera drifted during the comparison');
   }
   if (samples.still) assert.equal(samples.still.particles?.visible, false, config.key + ' motion switch');
   if (samples.low) assert.equal(samples.low.particles?.visible, false, config.key + ' low quality switch');
   if (config.target) assert.equal(samples.on.lake, 1, config.key + ' lake reflection pass');
   if (['polar-road','sakura-petals','wild-polar-road'].includes(config.key) ||
       requireDust && config.key === 'red-rock-dust') {
    assert.equal(samples.on.particles?.visible, true, config.key + ' visible particles');
    assert.equal(samples.later.particles?.visible, true, config.key + ' visible particles on second frame');
    assert(samples.later.particles.time > samples.on.particles.time, config.key + ' advancing particle time');
   }
   if (requireDust && config.key === 'red-rock-dust') assert(samples.on.particles.desert > .9, 'desert intensity');
   if (requireDust && ['polar-road','wild-polar-road'].includes(config.key)) {
    const {beams, direction} = samples.on.particles;
    assert(beams > .5 && Math.abs(Math.hypot(...direction) - 1) < .02, config.key + ' snow headlight uniforms');
   }
   console.log('PASS', config.key, config.modes.length, 'frames');
  }

  for (const config of roam) {
   const pose = config.point ? {x:config.point[0], z:config.point[1], yaw:Math.PI/2} :
     sample(spots[config.spot].edge, config.d);
   assert.equal(climate(pose.x, pose.z).id, Math.floor(config.spot / 2), config.key);
   await page.evaluate(async pose => {
    qa.g.tour.t.place(pose);
    await qa.g.tour.scene.landAt();
   }, pose);
   const look = config.target && {
    distance: 0, yaw: Math.atan2(config.target[0] - pose.x, pose.z - config.target[1]),
    height: config.lift, tilt: config.tilt, fov: 51, hide: true, pan: 0, focus: false
   };
   await compare(config, {roam: true, look, lowCamera: config.lowCamera});
  }

  await page.evaluate(() => qa.g.busy = false);
  await action('tour:leave');
  await page.waitForFunction(() => qa.g.screen === 'home' && !qa.g.busy);
  await action('choose');
  await action('mode:2');
  for (const config of races) {
   await action('motion:1');
   await action('quality:2');
   await action('book:' + config.book);
   await action('track:' + config.track);
   await action('begin');
   const route = await page.evaluate(() => {
    qa.g.busy = true;
    return {book: qa.g.race.route.book, index: qa.g.race.route.index};
   });
   assert.deepEqual(route, {book: config.book, index: config.track});
   await compare(config, {d: config.d, track: config.track, lens: config.lens});
   await page.evaluate(() => qa.g.busy = false);
   await action('pause');
   await action('quit');
  }
  fs.writeFileSync(path.join(out, 'checks.json'), JSON.stringify({build, captures, requests, consoleErrors}, null, 2));
  assert.deepEqual(requests, [], 'Network requests while offline');
  assert.deepEqual(consoleErrors, [], 'Browser and WebGL errors');
  console.log(captures.length, 'offline weather and water frames');
 } finally {
  await browser.close();
 }
}

fs.mkdirSync(out, {recursive: true});
check().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
