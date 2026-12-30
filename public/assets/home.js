// The first page: fits the pixels to the screen and shows the planets of the game. Without it the page still reads and leads on.
const root = document.documentElement, home = document.querySelector('.home'), room = document.querySelector('.room');
const sky = document.querySelector('canvas'), brush = sky.getContext('2d', { alpha: false });
const calm = matchMedia('(prefers-reduced-motion: reduce)'), upright = matchMedia('(max-width: 759px), (orientation: portrait)');
const PLANETS = 6, STAYS = 14000; // milliseconds until the next planet comes
let game, scale, middle, held, fresh, ready, last = 0, rest = 0, tones;

function lay() {
  const W = home.clientWidth, seen = Math.min(innerHeight, home.clientHeight), dpr = devicePixelRatio, up = upright.matches;
  const fits = up ? Math.min(W, 820) / (W < 600 ? 260 : 328) : Math.min(seen * 0.73 / 315, W / 640);
  const k = Math.max(Math.floor(fits * dpr), Math.ceil((up ? 1 : 1.5) * dpr)) / dpr, m = (up ? 12 : 30) * k;
  const p = Math.floor(Math.min((W - 2 * m) / 110, up ? Infinity : seen * 0.27 / 18) * dpr) / dpr;
  root.style.setProperty('--k', `${k}px`);
  root.style.setProperty('--p', `${p}px`);
  root.classList.toggle('low', !up && k > fits);

  const page = home.getBoundingClientRect(), box = room.getBoundingClientRect();
  const r = up ? Math.min(W * 0.47, box.height * 0.5 - 2 * k) : Math.min(seen * 0.4, W * 0.27);
  const x = up ? W / 2 : W - m - r - 6 * k, y = up ? box.top - page.top + box.height * 0.55 : 30 * k + 18 * p + r;
  scale = k;
  middle = [x, y, r].map((v) => Math.round(v / k));
  if (!game) return;
  Object.assign(sky, { width: Math.ceil(W / k), height: Math.ceil(home.clientHeight / k) }); // this wipes it black
  Object.assign(sky.style, { width: `${sky.width * k}px`, height: `${sky.height * k}px` });
  game.lay(sky.width, sky.height, ...middle);
  game.words(0, 0, 0, 0);
  for (const words of document.querySelectorAll('.words p, .badges, footer nav')) {
    const { left, top, right, bottom } = words.getBoundingClientRect(), at = (v, from, more) => Math.round((v - from) / k) + more;
    game.words(at(left, page.left, -5), at(top, page.top, -5), at(right, page.left, 5), at(bottom, page.top, 5));
  }
  paint(0);
}

function go(now) {
  requestAnimationFrame(go);
  const seconds = Math.min(0.1, (now - last) / 1000);
  if (!fresh && (calm.matches ? !held : !game.moves() && seconds < 0.04)) return;
  [last, fresh] = [now, false];
  const next = (game.at() + 1) % PLANETS;
  if (!held && !calm.matches) {
    // The first picture of a planet takes longest: it is made while nobody waits for it.
    if (now - rest > 3000 && ready !== next) game.prepare(ready = next);
    if (now - rest > STAYS) { game.go(next); rest = now; }
  }
  paint(seconds);
}

function paint(seconds) {
  const { width, height } = sky, from = game.frame(seconds);
  brush.putImageData(new ImageData(new Uint8ClampedArray(game.memory.buffer, from, width * height * 4), width, height), 0, 0);
  sky.hidden = false;
  colour();
}

// The page takes the tones of the planet that is there.
function colour() {
  const [night, shade, snow] = [0, 1, 3].map((tone) => game.tone(tone));
  if (tones === night) return;
  tones = night;
  const light = (c) => [16, 8, 0].reduce((sum, by, i) => sum + ((c >> by & 255) / 255) ** 2.2 * [0.21, 0.72, 0.07][i], 0.05);
  const quiet = [2, 10, 11].map((tone) => game.tone(tone)).find((c) => light(c) / light(night) > 4.6) ?? snow;
  for (const [name, c] of Object.entries({ night, shade, quiet, snow })) root.style.setProperty(`--${name}`, `#${c.toString(16).padStart(6, '0')}`);
}

// A finger turns the planet, a tap calls the next one.
const spot = (event) => [event.pageX, event.pageY].map((v) => v / scale);
const on = (event) => { const [x, y] = spot(event); return Math.hypot(x - middle[0], y - middle[1]) < middle[2] * 1.08; };
sky.addEventListener('pointerdown', (event) => {
  if (!game || !on(event)) return;
  sky.setPointerCapture(event.pointerId);
  held = { from: spot(event), far: 0 };
  game.hold(true);
  sky.style.cursor = 'grabbing';
});
sky.addEventListener('pointermove', (event) => {
  if (!held) { sky.style.cursor = game && on(event) ? 'grab' : ''; return; }
  const to = spot(event), way = to.map((v, i) => Math.round(v - held.from[i]));
  held.far += Math.abs(way[0]) + Math.abs(way[1]);
  held.from = held.from.map((v, i) => v + way[i]);
  game.pull(...way);
});
for (const end of ['pointerup', 'pointercancel']) sky.addEventListener(end, () => {
  if (!held) return;
  if (end === 'pointerup' && held.far < 4) game.go((game.at() + 1) % PLANETS);
  [held, rest, fresh] = [null, performance.now(), true];
  game.hold(false);
  sky.style.cursor = 'grab';
});

lay();
new ResizeObserver(lay).observe(home);
document.fonts.ready.then(lay);

const { instance } = await WebAssembly.instantiateStreaming(fetch('/assets/planet.wasm'));
game = instance.exports;
game.start(2);
const still = () => { game.still(calm.matches); fresh = true; };
calm.addEventListener('change', still);
still();
lay();
last = rest = performance.now();
requestAnimationFrame(go);
