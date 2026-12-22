// Works without the motion libraries: painting, colours, menu, calculator, quote form.
import { COLOURS, PARTS, on, onShow, paintPart, resetPhoto, savedColour, setColour, state } from './state.js?v=506c4269';
import { guide, watchPrices } from './market.js?v=506c4269';
import { whatsApp } from './contact.js?v=506c4269';
import { money } from './money.js?v=506c4269';
import { nudge, showTins } from './tins.js?v=506c4269';
import { endpoint, newId, phoneOk, phoneText, send, source } from './lead.js?v=506c4269';
import { startScenes } from './scenes.js?v=506c4269';
import { startMixer } from './mixer.js?v=506c4269';
import { adopt, cartText, items, open as openCart, totalText } from './cart.js?v=506c4269';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------------------------------------------------------- colours */
const chips = $('#chips');
let scene = 'outside';
const last = {};   // photo -> the wall touched last on it
const wall = () => last[state.on[scene].id] || onShow(scene)[0].id;
// A new colour goes straight onto the wall you touched last, so every swatch does something.
function pick(c) { setColour(c); paintPart(wall()); }
COLOURS.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.style.setProperty('--c', c.hex);
  b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.name);
  b.addEventListener('click', () => pick(c));
  b.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (i + d + COLOURS.length) % COLOURS.length;
    pick(COLOURS[n]); chips.children[n].focus();
  });
  chips.append(b);
});
on('colour', c => {
  $('#colourName').textContent = c.name;
  $('meta[name="theme-color"]').content = c.back;
  [...chips.children].forEach((b, i) => {
    const sel = COLOURS[i] === c;
    b.setAttribute('aria-checked', sel); b.tabIndex = sel || (c.id === 'mix' && !i) ? 0 : -1;
  });
  $('#mixBtn').classList.toggle('is-on', c.id === 'mix');
});

const parts = $('#parts'), part = id => PARTS.find(p => p.id === id);
function drawParts() {
  parts.textContent = '';
  onShow(scene).forEach(p => {
    const b = document.createElement('button'), c = state.painted[p.id];
    b.type = 'button'; b.textContent = p.name; b.dataset.part = p.id;
    b.setAttribute('aria-label', `Paint ${p.name.toLowerCase()}`);
    if (c) { b.style.setProperty('--c', c.hex); b.classList.add('is-painted'); }
    b.addEventListener('click', () => paintPart(p.id));
    parts.append(b);
  });
  const undo = document.createElement('button');
  undo.type = 'button'; undo.textContent = 'Undo all'; undo.id = 'undo'; undo.hidden = !onShow(scene).some(p => state.painted[p.id]);
  undo.addEventListener('click', () => { resetPhoto(scene); $('button', parts).focus({ preventScroll: true }); });
  parts.append(undo);
}
drawParts();
const hint = () => { $('#trayHint').textContent = state.painted[wall()] ? `on the ${part(wall()).name.toLowerCase()}` : 'Tap a dot to paint'; };
// The quote carries the house and the room on show. Paint tried on the others stays on them.
const chosen = () => Object.entries(state.painted).filter(([id]) => [...onShow('outside'), ...onShow('inside')].some(p => p.id === id));
const place = p => `${state.on[p.scene].name}, ${p.name.toLowerCase()}`;
on('paint', ({ id, colour, demo }) => {
  if (demo) return;
  const p = part(id); last[p.photo] = id; hint();
  const b = $(`[data-part="${id}"]`);
  if (b) { b.style.setProperty('--c', colour.hex); b.classList.add('is-painted'); $('#undo').hidden = false; }
  drawJob();
});
on('mixed', () => { drawParts(); drawJob(); });
const redraw = () => { drawParts(); hint(); drawJob(); };
on('reset', redraw); on('photo', redraw);
function setScene(s) {
  if (s === scene) return;
  scene = s; hint(); drawParts();
  $$('[data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === s));
}
const hero = $('#top');
addEventListener('scroll', () => setScene(scrollY > hero.offsetHeight * .24 ? 'inside' : 'outside'), { passive: true });
$$('[data-go]').forEach(b => b.addEventListener('click', () => {
  const y = b.dataset.go === 'inside' ? hero.offsetHeight / 2 : 0;
  window.lenis ? window.lenis.scrollTo(y, { duration: 1.1 }) : scrollTo(0, y);
}));
startScenes();
startMixer({ wall });

/* ------------------------------------------------------------------- menu */
const menu = $('#menu'), menuBtn = $('#menuBtn');
function toggleMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
  document.body.classList.toggle('is-locked', open);
  $('#main').inert = open;
  window.lenis?.[open ? 'stop' : 'start']();
  if (open) $('a', menu).focus();
}
menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
menu.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuBtn.focus(); } });
matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches && !menu.hidden) toggleMenu(false); });

/* ------------------------------------------------------------- calculator */
const FT = .3048, COVER = 10, DOOR = 1.9, WINDOW = 1.5, PACKS = [20, 10, 4, 1];
const RANGE = { ft: { L: [6, 50, 14], W: [6, 50, 12], H: [7, 16, 10], step: 1 }, m: { L: [2, 15, 4.3], W: [2, 15, 3.7], H: [2.1, 5, 3], step: .1 } };
const counts = { coats: 2, doors: 1, windows: 1 };
let unit = 'ft';

const steppers = $('#steppers');
[['coats', 'Coats', 1, 4], ['doors', 'Doors', 0, 12], ['windows', 'Windows', 0, 20]].forEach(([id, label, min, max]) => {
  const d = document.createElement('div');
  d.className = 'stepper'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', label);
  d.innerHTML = `<span>${label}</span><button type="button" aria-label="Fewer ${label.toLowerCase()}">&minus;</button><output aria-live="polite"></output><button type="button" aria-label="More ${label.toLowerCase()}">+</button>`;
  const [minus, plus] = $$('button', d), out = $('output', d);
  const show = () => { out.textContent = counts[id]; minus.disabled = counts[id] <= min; plus.disabled = counts[id] >= max; };
  minus.onclick = () => { counts[id]--; show(); calculate(); };
  plus.onclick = () => { counts[id]++; show(); calculate(); };
  show(); steppers.append(d);
});

function setUnit(u, convert) {
  ['L', 'W', 'H'].forEach(k => {
    const r = $('#r' + k), [min, max, def] = RANGE[u][k];
    let v = convert ? (u === 'm' ? r.value * FT : r.value / FT) : def;
    Object.assign(r, { min, max, step: RANGE[u].step });
    r.value = v;
  });
  unit = u; calculate();
}
function packs(litres) {
  let left = Math.ceil(litres - 1e-9); const out = [];
  PACKS.forEach((p, i) => {
    let n = Math.floor(left / p); left -= n * p;
    // three or more 1 litre tins cost more shelf than one 4 litre tin
    if (p === 4 && left >= 3) { n++; left = 0; }
    // close to a full pack, one larger pack is the simpler buy
    if ((p === 10 && left > 8) || (p === 20 && left > 18)) { n++; left = 0; }
    if (n) out.push([p, n]);
  });
  return out;
}
let grade = 'Premium';
const near = n => Math.max(100, Math.round(n / 100) * 100);
const LOCK = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="3.5" y="8.5" width="13" height="9" rx="2" fill="currentColor"/><path d="M6.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
// The price is never drawn here. It goes to the team with the request, in calculate.cost.
function drawCost(sqft) {
  const rows = $('#costRows'), by = 1 + (counts.coats - 2) * .25;
  $('#cost').hidden = $('#costNote').hidden = !guide.length; calculate.cost = calculate.grade = '';
  if (!guide.length) return;
  if (!guide.some(g => g.grade === grade)) grade = guide[0].grade;
  if (rows.dataset.for !== JSON.stringify(guide)) {
    rows.dataset.for = JSON.stringify(guide); rows.textContent = '';
    guide.forEach(g => {
      const row = document.createElement('div'); row.className = 'cost-row';
      row.innerHTML = `<input type="radio" name="grade"><span class="cost-name"><b></b><small></small></span><button class="cost-lock" type="button">${LOCK}<span>Get price</span></button>`;
      $('b', row).textContent = g.grade; $('small', row).textContent = g.paint;
      const i = $('input', row); i.value = g.grade; i.checked = g.grade === grade;
      i.setAttribute('aria-label', `${g.grade}, ${g.paint}`);
      i.addEventListener('change', () => { grade = g.grade; calculate(); });
      const lock = $('button', row); lock.setAttribute('aria-label', `Get price for ${g.grade}, opens the quote request`);
      lock.addEventListener('click', () => { grade = g.grade; i.checked = true; calculate(); toQuote(); });
      rows.append(row);
    });
  }
  const [a, b, c, d] = guide.find(g => g.grade === grade).cost.map(n => near(n * sqft * by));
  calculate.grade = `${grade} paint with labour`;
  calculate.cost = `${grade}, approx ${money([a + c, b + d])} with labour and material`;
}
function calculate() {
  const v = k => { const n = +$('#r' + k).value; $('#o' + k).textContent = `${unit === 'm' ? n.toFixed(1) : n} ${unit}`; return unit === 'ft' ? n * FT : n; };
  const L = v('L'), W = v('W'), H = v('H');
  let area = Math.max(0, 2 * (L + W) * H - counts.doors * DOOR - counts.windows * WINDOW);
  if ($('#ceiling').checked) area += L * W;
  const litres = Math.max(1, Math.ceil((area * counts.coats) / COVER * 2) / 2);
  const mix = packs(litres);
  $('#litres').textContent = litres;
  $('#mix').textContent = 'Buy ' + mix.map(([p, n]) => `${n} × ${p} L`).join(' + ') + ` for ${Math.round(unit === 'ft' ? area / FT / FT : area)} sq ${unit} in ${counts.coats} ${counts.coats === 1 ? 'coat' : 'coats'}`;
  if (calculate.was) nudge(Math.max(-1.6, Math.min(1.6, (litres - calculate.was) * 1.1)));
  calculate.was = litres; showTins(mix);
  drawCost(area / FT / FT);
  calculate.last = { litres, mix: mix.map(([p, n]) => `${n}x${p}L`).join(' + '), text: `${litres} L, ${counts.coats} ${counts.coats === 1 ? 'coat' : 'coats'}, room ${$('#oL').textContent} x ${$('#oW').textContent} x ${$('#oH').textContent}${$('#ceiling').checked ? ', with ceiling' : ''}${calculate.grade ? `. ${calculate.grade}` : ''}`, cost: calculate.cost };
  $('#useEstimate').textContent = 'Add this to my quote';
}
$$('input[type=range]').forEach(r => r.addEventListener('input', calculate));
$$('[name=unit]').forEach(r => r.addEventListener('change', () => setUnit(r.value, true)));
$('#ceiling').addEventListener('change', calculate);
const toQuote = () => { state.estimate = calculate.last; drawJob(); goTo('#quote'); };
$('#useEstimate').addEventListener('click', toQuote);
setUnit('ft');
watchPrices(calculate);

const goTo = sel => (window.lenis ? window.lenis.scrollTo(sel, { duration: 1.3, offset: -76 }) : $(sel).scrollIntoView());

/* ------------------------------------------------------- what we carry over */
function drawJob() {
  const ul = $('#jobList'); ul.textContent = '';
  const row = (label, hex, act, word = 'Remove') => {
    const li = document.createElement('li');
    if (hex) { const s = document.createElement('i'); s.style.background = hex; li.append(s); }
    const t = document.createElement('span'); t.textContent = label; li.append(t);
    if (act) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = word;
      b.setAttribute('aria-label', `${word} ${label}`); b.onclick = act; li.append(b);
    }
    ul.append(li);
  };
  const painted = chosen();
  painted.forEach(([id, c]) => row(`${c.name}. ${place(part(id))}`, c.hex));
  if (state.estimate) row(state.estimate.text, null, () => { state.estimate = null; drawJob(); });
  const n = items().length;
  if (n) row(`Cart, ${n} ${n === 1 ? 'item' : 'items'}, ${totalText()}`, null, openCart, 'Open');
  if (!painted.length && !state.estimate && !n) row('Paint the house, use the calculator or fill your cart and it shows up here.');
}
on('cart', drawJob);
whatsApp(() => [
  state.estimate && `Estimate: ${state.estimate.text}`,
  chosen().length && `Colours: ${chosen().map(([id, c]) => `${c.name} (${place(part(id))})`).join(', ')}`,
  items().length && `Cart:\n${cartText()}`,
]);

/* ------------------------------------------------------------------- form */
const NEEDS = {
  home: ['Interior painting', 'Exterior painting', 'Waterproofing', 'Wood or metal finish', 'Help choosing colours'],
  business: ['Contract painting', 'Bulk paint supply', 'Waterproofing', 'Repeat maintenance', 'Site survey'],
  direct: ['Interior paint', 'Exterior paint', 'Primer or putty', 'Wood or metal finish', 'Brushes and tools'],
};
const SIZES = {
  home: ['Not sure yet', 'One room', 'A few rooms', 'Whole home', 'Outside only'],
  business: ['Not sure yet', 'One unit or shop', 'One floor', 'Whole building', 'Several sites'],
  direct: ['Not sure yet', 'Under 5 litres', '5 to 20 litres', 'More than 20 litres'],
};
const TYPE = { home: 'B2C', business: 'B2B', direct: 'D2C' };
const form = $('#lead'), fields = form.elements, steps = $$('.step'), next = $('#next'), back = $('#back');
const opened = Date.now();
let at = 1, sending = false, leadId = newId();

$('#notOpen').hidden = !!endpoint;

function chooseSegment(seg) {
  fields.segment.value = seg;
  const box = $('#needs'); box.textContent = '';
  NEEDS[seg].forEach(n => {
    const l = document.createElement('label');
    l.innerHTML = '<input type="checkbox" name="needs"><span></span>';
    $('input', l).value = n; $('span', l).textContent = n; box.append(l);
  });
  $('#size').replaceChildren(...SIZES[seg].map(s => new Option(s)));
  $('#companyField').hidden = seg !== 'business';
  err('segment');
}
$$('[name=segment]').forEach(r => r.addEventListener('change', () => chooseSegment(r.value)));
$$('[data-segment]').forEach(b => b.addEventListener('click', () => {
  if (!form.hidden) { chooseSegment(b.dataset.segment); show(2, false); }
  goTo('#quote');
}));

function show(n, focus = true) {
  at = n;
  steps.forEach(s => { s.hidden = +s.dataset.step !== n; });
  $('#progress').textContent = `Step ${n} of 3`;
  $('#bar').style.transform = `scaleX(${n / 3})`;
  back.hidden = n === 1;
  next.textContent = n === 3 ? 'Send my request' : 'Next';
  next.disabled = n === 3 && !endpoint;
  $('#sendError').hidden = true;
  if (focus) $('input:checked, input, select', steps[n - 1])?.focus({ preventScroll: true });
}
function err(name, msg = '') {
  $('#err-' + name).textContent = msg;
  const f = fields[name];
  if (f && f.setAttribute) msg ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid');
  return !msg;
}
const CHECK = {
  1: () => [['segment', fields.segment.value ? '' : 'Pick one to carry on.']],
  2: () => [['needs', $$('[name=needs]:checked').length ? '' : 'Pick at least one.']],
  3: () => {
    const mail = fields.email.value.trim();
    return [
      ['name', fields.name.value.trim().length > 1 ? '' : 'Add your name.'],
      ['phone', phoneOk(fields.phone.value) ? '' : 'Add a 10-digit mobile number. Outside India, start with the country code.'],
      ['city', fields.city.value.trim().length > 1 ? '' : 'Add your city or area.'],
      ['email', !mail || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) ? '' : 'That email address looks incomplete.'],
      ['consent', fields.consent.checked ? '' : 'Tick this so we can contact you.'],
    ];
  },
};

function valid(n) {
  const bad = CHECK[n]().filter(([k, m]) => !err(k, m));
  if (bad.length) { const f = fields[bad[0][0]]; (f?.focus ? f : f?.[0])?.focus(); }
  return !bad.length;
}
form.addEventListener('input', e => { const n = e.target.name; if (n && $('#err-' + n)?.textContent) err(n); });
back.addEventListener('click', () => show(at - 1));

function payload() {
  const val = n => fields[n].value.trim();
  return {
    id: leadId, type: TYPE[fields.segment.value],
    name: val('name'), phone: phoneText(val('phone')), email: val('email'), company: fields.segment.value === 'business' ? val('company') : '', city: val('city'),
    needs: $$('[name=needs]:checked').map(i => i.value).join(', '), size: val('size'), when: val('when'), message: val('message'),
    colours: chosen().map(([id, c]) => `${place(part(id))}: ${c.name} ${c.hex}`).join('; '),
    estimate: state.estimate ? `${state.estimate.text} (${state.estimate.mix})${state.estimate.cost ? `. ${state.estimate.cost}` : ''}` : '',
    consent: fields.consent.checked,
    cart: cartText(), cartTotal: totalText(), source: source(),
    website: val('website'), seconds: Math.round((Date.now() - opened) / 1000),
  };
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (sending || !valid(at)) return;
  if (at < 3) return show(at + 1);
  if (!endpoint) return;
  const fail = m => { $('#sendError').textContent = m; $('#sendError').hidden = false; };
  if (!navigator.onLine) return fail('You are offline. Your answers are still here, so send again once you are connected.');
  sending = true; next.disabled = back.disabled = true; next.textContent = 'Sending'; form.setAttribute('aria-busy', 'true');
  $('#sendError').hidden = true;
  try {
    await send(payload());
    $('#doneText').textContent = `Your request is in, under reference ${leadId}. We will call or email you about the quote.`;
    form.hidden = true; $('#done').hidden = false; $('#done').focus({ preventScroll: true });
    adopt(leadId); leadId = newId();
  } catch {
    // the same id is sent on a retry, so the sheet never gets the lead twice
    fail('That did not go through. Your answers are still here, so please send it again.');
  } finally {
    sending = false; next.disabled = back.disabled = false; next.textContent = 'Send my request'; form.removeAttribute('aria-busy');
  }
});
$('#again').addEventListener('click', () => { form.reset(); $('#done').hidden = true; form.hidden = false; show(1); });

setColour(savedColour());
drawJob(); show(1, false);
