// Brings the page to life: the pet in the room, the pet beside the pointer, and the choice of breeds. Without this file, or with less motion, the page shows still pictures.
import { paint } from './light.js';
import { Walker } from './walker.js';

const $ = s => document.querySelector(s), here = new URL('.', import.meta.url), words = JSON.parse($('#words').textContent), seconds = () => performance.now() / 1000;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)'), night = matchMedia('(prefers-color-scheme: dark)');
const memory = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* a private window keeps nothing, and that is fine */ } } };
const { moves, pets } = await (await fetch(new URL('pets.json', here))).json();
const pointer = { x: 0, y: 0, isKnown: false, isOnLink: false, movedAt: -9 }; let chosen = pets.find(p => p.id === 'orange-tabby');

/// A helper that draws one pet.
class Artist {
  constructor() { this.worker = new Worker(new URL('pet-worker.js', here)); this.open = new Map(); this.next = 0; this.worker.onmessage = ({ data }) => { const o = this.open.get(data.id); this.open.delete(data.id); if (data.error) o.bad(new Error(data.error)); else o.good(data.answer); }; }
  ask(name, ...args) { return new Promise((good, bad) => { this.open.set(++this.next, { good, bad }); this.worker.postMessage({ id: this.next, name, args }); }); }
  async start(pet) { await this.ask('open', new URL('pet.wasm', here).href); await this.turnInto(pet); return this; }
  async turnInto(pet) { this.sizes = await this.ask('pet', pet.line); }
}

// ---- the pet in the room -----------------------------------------------------------------------------------------------------
const room = $('.room'), canvas = $('.room canvas.pet'), floor = $('.room canvas.floor'), still = $('.room img.pet'), limit = (v, most) => Math.max(-most, Math.min(most, v));
const sitter = { artist: null, act: null, gaze: [0, 0], isSeen: true, isBusy: false, last: -9 };
async function drawRoom(now) {
  const { artist, act } = sitter, box = room.getBoundingClientRect(), s = box.width / 1120, half = act ? artist.sizes.room : artist.sizes.sitting, side = Math.ceil(half * 587), n = Math.min(560, Math.round(side * s * Math.min(devicePixelRatio, 2)));
  if (act && now > act.until) { sitter.act = null; await artist.ask('begin'); sitter.changed = now; return; }
  // Its eyes follow the pointer.
  const look = !calm.matches && pointer.isKnown && !act ? [Math.atan((pointer.x - box.left - 356 * s) / 320) / 1.57, Math.atan((box.top + 400 * s - pointer.y) / 320) / 1.57] : [0, 0];
  sitter.gaze = sitter.gaze.map((v, i) => v + (look[i] - v) * 0.45);
  const pixels = await artist.ask('picture', { n, half, move: moves[act?.move ?? 'sit'], t: act ? now - act.since : 10, blend: Math.min(1, (now - (act?.since ?? sitter.changed ?? -9)) / 0.18), life: calm.matches ? 1 : now % 6283, heading: act ? 0.2 : 0.4, yaw: sitter.gaze[0] * 0.45, pitch: sitter.gaze[1] * 0.22, pupils: sitter.gaze[0] * 0.014 });
  canvas.style.setProperty('--side', side); paint(canvas, floor, pixels, n, side, night.matches); canvas.hidden = floor.hidden = false; still.hidden = true;
}
async function greet() { if (!sitter.artist || calm.matches || sitter.act) return; await sitter.artist.ask('begin'); const now = seconds(); sitter.act = { move: 'hello', since: now, until: now + 2 }; }

// ---- the pet beside the pointer ------------------------------------------------------------------------------------------------
const walk = { artist: null, pet: null, canvas: null, isBusy: false, last: 0, drawn: -9, isWanted: memory.get('furrsor-walks') !== 'no' }, mayWalk = () => mouse.matches && !calm.matches && walk.isWanted;
async function drawWalker(now) {
  const o = walk.pet.picture(now, walk.artist.sizes, moves), width = Walker.width(o.half), n = Math.min(320, Math.round(width * Math.min(devicePixelRatio, 2)));
  if (walk.pet.isNew) { walk.pet.isNew = false; await walk.artist.ask('begin'); }
  const pixels = await walk.artist.ask('picture', { ...o, n }), c = walk.canvas; if (c.width !== n) c.width = c.height = n;
  c.getContext('2d').putImageData(new ImageData(pixels, n, n), 0, 0); walk.width = width; c.style.width = c.style.height = `${width}px`; c.style.opacity = 1;
}
async function letWalk() {
  if (walk.artist || walk.isComing || !mayWalk() || !pointer.isKnown) return; walk.isComing = true;
  const artist = await new Artist().start(chosen), box = canvas.getBoundingClientRect(), isNear = box.bottom > 0;
  walk.canvas = document.createElement('canvas'); walk.canvas.id = 'walker'; walk.canvas.setAttribute('aria-hidden', 'true'); walk.canvas.style.opacity = 0; document.body.append(walk.canvas);
  walk.pet = new Walker(isNear ? [box.left + box.width / 2, box.bottom - 40] : [-80, pointer.y]); walk.pet.restedFrom = seconds(); walk.last = seconds(); walk.artist = artist; walk.isComing = false;
}

function tick() {
  requestAnimationFrame(tick); const now = seconds();
  if (sitter.artist && sitter.isSeen && !sitter.isBusy && !(calm.matches && sitter.isDone) && now - sitter.last > 1 / (sitter.act ? 18 : now - pointer.movedAt < 1 ? 10 : 5)) { sitter.last = now; sitter.isBusy = true; drawRoom(now).then(() => { sitter.isDone = true; }).catch(() => { sitter.artist = null; }).finally(() => { sitter.isBusy = false; }); }
  if (!walk.artist) return; const shows = mayWalk(); walk.canvas.hidden = !shows; if (!shows) { walk.last = now; return; }
  walk.pet.step(now, now - walk.last, pointer); walk.last = now; if (walk.width) walk.canvas.style.transform = `translate(${walk.pet.x - walk.width / 2}px, ${walk.pet.y - walk.width / 2}px)`;
  if (!walk.isBusy && now - walk.drawn > 1 / (walk.pet.isResting ? 8 : 30) - 0.004) { walk.drawn = now; walk.isBusy = true; drawWalker(now).catch(() => { walk.canvas.remove(); walk.artist = null; walk.isWanted = false; }).finally(() => { walk.isBusy = false; }); }
}

addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; Object.assign(pointer, { x: e.clientX, y: e.clientY, isKnown: true, isOnLink: !!e.target.closest?.('a, button, summary'), movedAt: seconds() }); letWalk(); }, { passive: true });
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') walk.pet?.tap(seconds()); }, { passive: true });
addEventListener('scroll', () => { const way = scrollY - (walk.scrolled ?? scrollY); walk.scrolled = scrollY; walk.pet?.scroll(way, seconds()); }, { passive: true });
canvas.addEventListener('click', greet);
new IntersectionObserver(([e]) => { sitter.isSeen = e.isIntersecting; }).observe(room);
for (const m of [night, calm]) m.addEventListener('change', () => { sitter.isDone = false; });
addEventListener('resize', () => { sitter.isDone = false; });

// ---- the choice ------------------------------------------------------------------------------------------------------------------
const name = $('#pet-name'), kind = $('#pet-kind'), rest = $('#pet-rest');
function say() { const own = chosen.id === 'orange-tabby'; name.textContent = own ? 'Oyen' : chosen.name; kind.textContent = own ? `${chosen.name}, ${words.cat}` : words[chosen.base === 'cat' ? 'Cat' : 'Dog']; rest.textContent = walk.isWanted ? words.rest : words.walk; rest.hidden = !mouse.matches || calm.matches; }
async function choose(pet) {
  chosen = pet; say(); for (const b of document.querySelectorAll('.breeds button')) b.setAttribute('aria-pressed', b.dataset.id === pet.id);
  await Promise.all([sitter.artist, walk.artist].filter(Boolean).map(a => a.turnInto(pet))); sitter.isDone = false; greet();
}
for (const base of ['cat', 'dog']) $(`#${base}s`).append(...pets.filter(p => p.base === base).map(p => {
  const li = document.createElement('li'), b = document.createElement('button'), img = new Image(base === 'cat' ? 198 : 205, base === 'cat' ? 244 : 239), label = document.createElement('span');
  img.loading = 'lazy'; img.alt = ''; img.src = new URL(`../img/breeds/${p.id}.webp`, here); label.textContent = p.name; b.type = 'button'; b.dataset.id = p.id; b.setAttribute('aria-pressed', p === chosen); b.append(img, label); b.onclick = () => choose(p); li.append(b); return li;
}));
rest.onclick = () => { walk.isWanted = !walk.isWanted; memory.set('furrsor-walks', walk.isWanted ? 'yes' : 'no'); say(); letWalk(); };
for (const m of [mouse, calm]) m.addEventListener('change', say); say();

// The drawing code is large, so it comes after everything else.
if (document.readyState !== 'complete') await new Promise(done => addEventListener('load', done, { once: true }));
try { sitter.artist = await new Artist().start(chosen); } catch { /* the still picture stays */ }
requestAnimationFrame(tick);
