// The photographs a visitor can paint: five houses and five rooms. Each paintable part is one image:
// the wall's own light and shadow in grey, its outline in the alpha channel.
// The chosen colour is multiplied with that grey, so shadows stay where the photo has them.
import { HOUSES, PARTS, SETS, emit, on, onShow, paintPart, showPhoto, state } from './state.js?v=a7133ee7';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches ? '-m' : '';
const V = new URL(import.meta.url).search;   // the version stamp.py gives this file, passed on to the photos
const url = p => `img/${p.id}${small}.webp${V}`;
const reach = new Map();   // part id -> small alpha map, to tell which wall was tapped

async function load(p) {
  const img = new Image(); img.src = url(p);
  await img.decode();
  const w = 300, h = Math.round(w * img.naturalHeight / img.naturalWidth);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  let sx = 0, sy = 0, n = 0;
  const at = new Uint8Array(w * h);
  for (let i = 0; i < at.length; i++) if (d[i * 4 + 3] > 110) { at[i] = 1; sx += i % w; sy += (i / w) | 0; n++; }
  reach.set(p.id, { w, h, at, mid: [sx / n / w, sy / n / h] });
}
function partAt(scene, x, y) {
  let best = null, near = 64;
  onShow(scene).filter(p => reach.has(p.id)).forEach(p => {
    const m = reach.get(p.id), cx = Math.round(x * m.w), cy = Math.round(y * m.h);
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const q = i * i + j * j;
      if (q < near && m.at[(cy + j) * m.w + cx + i]) { near = q; best = p.id; }
    }
  });
  return best;
}

// The middle of the part of a wall that is in view, clear of the menu, the title and the controls.
function middle(id, pic) {
  const m = reach.get(id), r = pic.getBoundingClientRect(), b = pic.parentElement.getBoundingClientRect();
  const mark = state.on.outside === HOUSES[0] && pic.parentElement.querySelector('.hero-mark')?.getBoundingClientRect(), tall = innerHeight >= innerWidth;
  const bars = [...pic.parentElement.querySelectorAll('.turn, .photo-name')].map(b => b.getBoundingClientRect());
  const open = (x, y) => {
    const px = r.left + x / m.w * r.width, py = r.top + y / m.h * r.height;
    if (px < b.left + 24 || px > b.right - 24 || py < b.top + 80 || py > b.bottom - (tall ? 262 : 30)) return false;
    if (bars.some(q => px > q.left - 24 && px < q.right + 24 && py > q.top - 24 && py < q.bottom + 24)) return false;
    return !(mark && px < mark.right + 20 && py < mark.bottom + 20);
  };
  let sx = 0, sy = 0; const ok = [];
  for (let y = 0; y < m.h; y += 2) for (let x = 0; x < m.w; x += 2) if (m.at[y * m.w + x] && open(x, y)) { ok.push([x, y]); sx += x; sy += y; }
  if (!ok.length) return null;
  sx /= ok.length; sy /= ok.length;
  // the average can fall in a window, so take the closest spot that has wall all round it
  const solid = ([x, y]) => [[-5, 0], [5, 0], [0, -5], [0, 5]].every(([i, j]) => m.at[(y + j) * m.w + x + i]);
  const from = ok.filter(solid), best = (from.length ? from : ok).reduce((p, q) => ((q[0] - sx) ** 2 + (q[1] - sy) ** 2 < (p[0] - sx) ** 2 + (p[1] - sy) ** 2 ? q : p));
  return [best[0] / m.w, best[1] / m.h];
}

// How far the paint has to travel, in pixels: from where it starts to the farthest bit of that wall in view.
// A narrow wall then fills at the same pace as a wide one.
function travel(id, pic, [ox, oy]) {
  const m = reach.get(id), w = pic.offsetWidth, h = pic.offsetHeight;
  if (!m) return .85 * Math.hypot(w, h) / Math.SQRT2;
  const r = pic.getBoundingClientRect(), b = pic.parentElement.getBoundingClientRect();
  let far = 0;
  for (let y = 0; y < m.h; y += 3) for (let x = 0; x < m.w; x += 3) {
    if (!m.at[y * m.w + x]) continue;
    const px = r.left + x / m.w * r.width, py = r.top + y / m.h * r.height;
    if (px < b.left || px > b.right || py < b.top || py > b.bottom) continue;
    far = Math.max(far, Math.hypot((x / m.w - ox) * w, (y / m.h - oy) * h));
  }
  return Math.max(120, far) + 50;   // the wet edge is 46px wide and has to leave the wall too
}

export function startScenes() {
  // Once the logo is drawn its pen masks do nothing, and Safari would redraw them with every frame of paint.
  const mark = document.querySelector('.hero-mark');
  if (mark?.getAnimations) Promise.all(mark.getAnimations({ subtree: true }).map(a => a.finished)).then(() => mark.querySelectorAll('g').forEach(g => g.removeAttribute('mask')), () => {});

  const pics = new Map([...document.querySelectorAll('[data-pic]')].map(el => [el.dataset.pic, el]));
  const picOf = p => pics.get(p.photo);
  const ready = new Map();   // part id -> its outline, loaded when its photo is first wanted
  const outline = p => { if (!ready.has(p.id)) ready.set(p.id, load(p).catch(() => ready.delete(p.id))); return ready.get(p.id); };
  const outlines = scene => Promise.all(onShow(scene).map(outline));

  document.querySelectorAll('.scene-box').forEach(box => {
    const scene = box.parentElement.id, pic = () => picOf(onShow(scene)[0]);
    const find = e => { const r = pic().getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    box.addEventListener('click', e => { if (e.target.closest('button') || swiped) return; const o = find(e), id = partAt(scene, ...o); if (id) paintPart(id, state.colour, o); });
    if (matchMedia('(hover: hover)').matches) box.addEventListener('pointermove', e => { box.style.cursor = partAt(scene, ...find(e)) ? 'pointer' : ''; });
  });

  const spots = new Map();
  const spot = () => PARTS.forEach(p => {
    const pic = picOf(p), here = onShow(p.scene).includes(p), at = here && reach.has(p.id) && middle(p.id, pic);
    let s = spots.get(p.id);
    if (!at) { s?.remove(); spots.delete(p.id); return; }
    if (!s) { s = document.createElement('span'); s.className = 'spot'; spots.set(p.id, s); pic.parentElement.append(s); }
    const r = pic.getBoundingClientRect(), b = pic.parentElement.getBoundingClientRect();
    s.style.left = `${r.left - b.left + at[0] * r.width}px`; s.style.top = `${r.top - b.top + at[1] * r.height}px`;
    s.classList.toggle('is-off', !!pic.querySelector(`[data-coat="${p.id}"]`));
  });
  // wait for the opening movement, so the dots land where the walls end up
  Promise.all([outlines('outside'), outlines('inside')]).then(() => setTimeout(spot, REDUCED ? 0 : 1900));
  let later; addEventListener('resize', () => { clearTimeout(later); later = setTimeout(spot, 250); });

  /* the arrows beside a photo: the same for the houses and the rooms */
  let swiped = false;
  function arrows(scene) {
    const list = SETS[scene], stage = pics.get(list[0].id).parentElement, name = stage.querySelector('.photo-name'), turns = [...stage.querySelectorAll('.turn')];
    const at = () => list.indexOf(state.on[scene]), next = d => list[(at() + d + list.length) % list.length], what = scene === 'inside' ? 'room' : 'house';
    let turning = false;
    async function photo(h) {
      if (pics.has(h.id)) return pics.get(h.id);
      const pic = document.createElement('div'), img = new Image();
      pic.className = 'pic'; pic.dataset.pic = h.id; img.alt = h.alt; [img.width, img.height] = h.size; img.src = `img/${h.id}${small}.webp${V}`;
      ['--x0', '--x1', '--y0', '--y1'].forEach((v, i) => pic.style.setProperty(v, h.view[i]));
      await img.decode();
      if (pics.has(h.id)) return pics.get(h.id);
      pic.append(img); pic.hidden = true; pics.get(list[0].id).after(pic); pics.set(h.id, pic);
      return pic;
    }
    const label = () => {
      name.innerHTML = `<strong>${state.on[scene].name}</strong><span>, </span>${at() + 1} of ${list.length}`; stage.classList.toggle('is-moved', at() > 0);
      turns.forEach(b => b.setAttribute('aria-label', `${b.dataset.turn < 0 ? 'Previous' : 'Next'} ${what}: ${next(+b.dataset.turn).name}`));
    };
    const ahead = () => [1, -1].forEach(n => photo(next(n)).catch(() => {}));
    async function turn(d) {
      if (turning) return;
      turning = true;
      const h = next(d), old = pics.get(state.on[scene].id), slow = setTimeout(() => { name.textContent = `Loading ${h.name.toLowerCase()}`; }, 250);
      try {
        const pic = await photo(h);
        clearTimeout(slow);
        spots.forEach((s, id) => { if (PARTS.find(p => p.id === id).scene === scene) { s.remove(); spots.delete(id); } });
        showPhoto(h); label();
        pic.hidden = false; pic.style.zIndex = 1;
        if (!REDUCED) {
          const from = d > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
          pic.firstElementChild.animate([{ transform: `translateX(${d * 5}%)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
          await pic.animate([{ clipPath: from }, { clipPath: 'inset(0)' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.catch(() => {});
        }
        old.hidden = true; pic.style.zIndex = '';
        await outlines(scene); spot();
        // the colour in hand carries over, so every photo arrives with a painted wall
        const lead = h.parts[0];
        if (!pic.querySelector('.coat')) {
          if (Object.keys(state.painted).length) paintPart(lead.id); else emit('paint', { id: lead.id, colour: state.colour, demo: true });
        }
        ahead();
      } catch { clearTimeout(slow); name.textContent = 'That photo did not load. Try again.'; } finally { turning = false; }
    }
    turns.forEach(b => b.addEventListener('click', () => turn(+b.dataset.turn)));
    label();
    // a sideways swipe does the same as the arrows
    let x0 = 0, y0 = 0;
    stage.addEventListener('touchstart', e => { swiped = false; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      swiped = true; setTimeout(() => { swiped = false; }, 400); turn(dx < 0 ? 1 : -1);
    }, { passive: true });
    return ahead;
  }
  const aheadOf = { outside: arrows('outside'), inside: arrows('inside') };
  // fetch the neighbours of a photo once it has been seen, unless the visitor is saving data
  if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(aheadOf.outside, 3500));

  on('paint', async ({ id, colour, origin, demo }) => {
    spots.get(id)?.classList.add('is-off');
    if (!demo && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
    const p = PARTS.find(q => q.id === id), pic = picOf(p);
    await outline(p);
    const coat = document.createElement('span');
    coat.className = 'coat'; coat.dataset.coat = id;
    coat.style.setProperty('--m', `url("${new URL(url(p), document.baseURI)}")`);
    coat.style.backgroundColor = colour.hex;
    const old = pic.querySelectorAll(`[data-coat="${id}"]`);
    pic.append(coat);
    const [x, y] = origin || (reach.has(id) && middle(id, pic)) || reach.get(id)?.mid || [.5, .5], at = `at ${x * 100}% ${y * 100}%`;
    const done = () => old.forEach(o => o.remove());
    if (REDUCED) return done();
    const far = travel(id, pic, [x, y]), duration = Math.min(1500, 700 + far * 1.6);
    coat.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${far}px ${at})` }], { duration, easing: 'cubic-bezier(.35,.1,.3,1)' }).finished.then(done, done);
    const wet = document.createElement('span'); wet.className = 'wet';
    wet.style.cssText = `--m:${coat.style.getPropertyValue('--m')};--x:${x * 100}%;--y:${y * 100}%`; pic.append(wet);
    wet.animate([{ '--r': '0px' }, { '--r': `${far}px` }], { duration, easing: 'cubic-bezier(.35,.1,.3,1)' }).finished.then(() => wet.remove(), () => wet.remove());
  });
  // while a colour is being mixed the wet wall changes with it, without a new coat each time
  on('tint', ({ id, hex }) => { const c = [...picOf(PARTS.find(p => p.id === id)).querySelectorAll(`[data-coat="${id}"]`)].pop(); if (c) c.style.backgroundColor = hex; });
  on('reset', ids => ids.forEach(id => spots.get(id)?.classList.remove('is-off')));
  on('reset', ids => document.querySelectorAll('.coat').forEach(c => {
    if (!ids.includes(c.dataset.coat)) return;
    if (REDUCED) return c.remove();
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished.then(() => c.remove(), () => c.remove());
  }));

  // One wall paints itself the first time each photo is seen, so the page explains itself.
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const scene = e.target.parentElement.id, p = onShow(scene)[0];
    if (scene === 'inside' && !navigator.connection?.saveData) setTimeout(aheadOf.inside, 1200);
    setTimeout(() => { if (!state.painted[p.id] && !document.querySelector(`[data-coat="${p.id}"]`)) emit('paint', { id: p.id, colour: state.colour, demo: true }); }, REDUCED ? 0 : 900);
  }), { threshold: .35 });
  document.querySelectorAll('.scene-box').forEach(b => seen.observe(b));
}
