// The buckets beside the calculator. Each one is a rendered photo in two parts: the bucket itself,
// and how light falls on the paint, which is multiplied by the chosen colour. Buckets stay on
// screen while the amount changes; only the ones that come or go move.
import { on, state } from './state.js?v=a51f90b7';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = document.querySelector('#tins'), cv = box.querySelector('canvas'), cx = cv.getContext('2d');
const FRAMES = 13, SIN = Math.sin(21 * Math.PI / 180);
const img = {}, cache = new Map(), tins = new Map();
let meta = null, seen = false, want = [], shown = null, W = 0, H = 0, dpr = 1, zoom = 0, zoomTo = 0;
let colour = rgb(state.colour.hex), from = colour, to = colour, fade = 1, raf = 0, last = 0;

function rgb(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

async function load() {
  const r = await fetch('img/tins/tins.json'), m = await r.json();
  await Promise.all(Object.keys(m).flatMap(L => ['k', 'd', 's', 'fk', 'fd'].map(async p => {
    const i = new Image(); i.src = `img/tins/${L}-${p}.webp`; await i.decode(); img[`${L}-${p}`] = i;
  })));
  meta = m; apply();
}

// Colours one picture: light on the paint times the colour, added over the bucket.
function tinted(L, part, frame = 0) {
  const key = `${L}-${part}-${frame}`;
  if (cache.has(key)) return cache.get(key);
  const k = img[`${L}-${part === 'body' ? 'k' : 'fk'}`], d = img[`${L}-${part === 'body' ? 'd' : 'fd'}`];
  const w = part === 'body' ? k.width : k.width / FRAMES, h = k.height, sx = frame * w;
  const a = canvas(w, h), b = canvas(w, h), p = a.getContext('2d'), q = b.getContext('2d');
  q.drawImage(d, sx, 0, w, h, 0, 0, w, h);
  q.globalCompositeOperation = 'multiply'; q.fillStyle = `rgb(${colour.map(Math.round)})`; q.fillRect(0, 0, w, h);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(d, sx, 0, w, h, 0, 0, w, h);
  p.drawImage(k, sx, 0, w, h, 0, 0, w, h);
  p.globalCompositeOperation = 'screen'; p.drawImage(b, 0, 0);
  cache.set(key, a); return a;
}

// Large buckets stand in one or two rows, small tins stand in front on the right. Units are centimetres.
function arrange(list) {
  const big = list.filter(t => t.L >= 10), small = list.filter(t => t.L < 10), two = big.length > 3;
  const back = two ? Math.ceil(big.length / 2) : big.length;
  let right = 0, top = 0;
  const wide = t => meta[t.L].d * 1.12;
  [big.slice(0, back), big.slice(back)].forEach((row, r) => {
    let x = r ? 17 : 0;
    row.forEach(t => { t.tx = x + wide(t) / 2; t.ty = two && !r ? -30 * SIN : 0; x += wide(t); right = Math.max(right, x); });
  });
  let x = big.length ? right - 3 : 0;
  small.forEach(t => { t.tx = x + wide(t) / 2; t.ty = big.length ? 9 * SIN : 0; x += wide(t); right = Math.max(right, x); });
  list.forEach(t => { t.tx -= right / 2; top = Math.max(top, meta[t.L].top - t.ty); });
  zoomTo = Math.min(11, (W - 12) / (right + 5), (H - 12) / (top + 7));
}

function apply() {
  if (!meta || !seen || !W) return;
  const keys = new Set(), list = []; let fresh = 0;
  want.forEach(([L, n]) => { for (let i = 0; i < n; i++) {
    const key = `${L}-${i}`; keys.add(key);
    let t = tins.get(key);
    if (!t) { t = { L, key, h: 0, v: 0, rot: 0, vr: 0, s: 0, vs: 0, a: 0, wait: 0, isNew: true }; tins.set(key, t); }
    t.out = false; list.push(t);
  } });
  tins.forEach(t => { if (!keys.has(t.key)) t.out = true; });
  arrange(list);
  if (!zoom || REDUCED) zoom = zoomTo;
  list.forEach(t => {
    if (!t.isNew) return;
    t.isNew = false; t.x = t.tx; t.y = t.ty;
    if (!REDUCED) { t.h = 30; t.wait = fresh++ * .07; }
  });
  shown = want; wake();
}

function step(dt) {
  let busy = false;
  const ease = 1 - Math.exp(-dt * 9);
  if (Math.abs(zoomTo - zoom) > .002) { zoom += (zoomTo - zoom) * ease; busy = true; } else zoom = zoomTo;
  if (fade < 1) {
    fade = Math.min(1, fade + dt / .45); colour = from.map((v, i) => v + (to[i] - v) * fade); cache.clear(); busy = true;
  }
  tins.forEach(t => {
    if (REDUCED) { if (t.out) tins.delete(t.key); else Object.assign(t, { x: t.tx, y: t.ty, a: 1 }); return; }
    if (t.wait > 0) { t.wait -= dt; busy = true; return; }
    if (t.out) { t.h += dt * 70; t.a -= dt / .2; if (t.a <= 0) tins.delete(t.key); busy = true; return; }
    t.a = Math.min(1, t.a + dt / .12);
    const dx = t.tx - t.x, dy = t.ty - t.y;
    t.x += dx * ease; t.y += dy * ease; t.vs -= dx * ease * .12;
    if (t.h > 0 || t.v > 0) {
      t.v -= 980 * dt; t.h += t.v * dt;
      if (t.h <= 0) {
        const hit = -t.v; t.h = 0; t.v = hit > 70 ? hit * .24 : 0;
        const side = t.tx > 0 ? -1 : 1; t.vs += side * hit * .022; t.vr += side * hit * .0011;
      }
    }
    // the bucket rocks and settles quickly, the paint inside keeps moving for longer
    t.vr += (-260 * t.rot - 15 * t.vr) * dt; t.rot += t.vr * dt;
    t.vs += (-95 * t.s - 3.4 * t.vs) * dt; t.s = Math.max(-1, Math.min(1, t.s + t.vs * dt));
    if (t.a < 1 || t.h > 0 || t.v > 0 || Math.abs(dx) + Math.abs(dy) > .02 || Math.abs(t.vs) + Math.abs(t.s) > .015 || Math.abs(t.vr) + Math.abs(t.rot) > .0006) busy = true;
    else t.s = t.rot = t.vs = t.vr = 0;
  });
  return busy;
}

function draw() {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  const ground = H - 7 - 7 * zoom;
  const all = [...tins.values()].filter(t => t.a > 0).sort((a, b) => a.y - b.y || a.x - b.x);
  const place = t => { const m = meta[t.L], k = zoom / m.px; return { m, k, x: W / 2 + t.x * zoom, y: ground + t.y * zoom }; };
  all.forEach(t => {
    const { m, k, x, y } = place(t), s = img[`${t.L}-s`];
    cx.globalAlpha = t.a * Math.max(0, 1 - t.h / 40);
    cx.drawImage(s, x - s.width * k / 2, y - m.foot * k, s.width * k, s.height * k);
    cx.globalAlpha = t.a; cx.save(); cx.translate(x, y - t.h * zoom); cx.rotate(t.rot);
    const body = tinted(t.L, 'body');
    cx.drawImage(body, -body.width * k / 2, -m.foot * k, body.width * k, body.height * k);
    if (t.s) {
      const f = (t.s + 1) / 2 * (FRAMES - 1), a = Math.floor(f), [bx, by, bw, bh] = m.box;
      [[a, 1], [Math.min(FRAMES - 1, a + 1), f - a]].forEach(([i, o]) => {
        if (!o) return;
        cx.globalAlpha = t.a * o; cx.drawImage(tinted(t.L, 'top', i), bx * k - body.width * k / 2, (by - m.foot) * k, bw * k, bh * k);
      });
    }
    cx.restore();
  });
  cx.globalAlpha = 1;
}
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  let busy = false; for (let i = 0; i < 3; i++) busy = step(dt / 3) || busy;
  draw(); raf = busy ? requestAnimationFrame(tick) : 0;
}
function wake() { if (!raf && meta) { last = performance.now(); raf = requestAnimationFrame(tick); } }

// While a slider is moving the mix changes many times a second, so buckets follow in calm steps.
let timer = 0, applied = 0;
export function showTins(mix) {
  want = mix; clearTimeout(timer);
  if (shown && String(shown) === String(mix)) return;
  const go = () => { applied = performance.now(); apply(); };
  performance.now() - applied > 260 ? go() : timer = setTimeout(go, 130);
}
export function nudge(push) { if (REDUCED) return; tins.forEach(t => { t.vs += push * (.8 + (t.L % 3) * .2); }); wake(); }

function under(e) {
  if (!meta) return null;
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, ground = H - 7 - 7 * zoom;
  return [...tins.values()].filter(t => !t.out).sort((a, b) => b.y - a.y).find(t => {
    const m = meta[t.L], x = W / 2 + t.x * zoom, y = ground + t.y * zoom;
    return Math.abs(px - x) < m.d / 2 * zoom && py < y + 5 * zoom && py > y - m.rim * zoom;
  });
}
if (!REDUCED) {
  cv.addEventListener('pointermove', e => {
    const t = under(e); cv.style.cursor = t ? 'pointer' : '';
    if (t && e.pointerType === 'mouse') { t.vs += Math.max(-.5, Math.min(.5, e.movementX * .035)); wake(); }
  });
  cv.addEventListener('click', e => { const t = under(e); if (t && !t.h) { t.v = 95; t.h = .01; wake(); } });
}
on('colour', c => { from = colour; to = rgb(c.hex); fade = REDUCED ? 1 : 0; if (REDUCED) { colour = to; cache.clear(); } wake(); });
new ResizeObserver(([e]) => {
  W = e.contentRect.width; H = e.contentRect.height; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  if (shown) { apply(); zoom = zoomTo; draw(); } else apply();
}).observe(box);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load().catch(() => { box.hidden = true; }); } }, { rootMargin: '900px' }).observe(box);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); seen = true; apply(); } }, { threshold: .35 }).observe(box);
