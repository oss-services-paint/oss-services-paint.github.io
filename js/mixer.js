// The colour mixer. The wheel is seen from above, like stirring tint in a bucket: round the rim is
// the hue, towards the middle the colour gets milkier, and the slider makes it darker or lighter.
import { emit, fromHsv, mixed, nameOf, on, paintPart, setColour, state, toHsv } from './state.js?v=bd5cad07';

const $ = s => document.querySelector(s);
const clamp = v => Math.min(1, Math.max(0, v));

export function startMixer({ wall }) {
  const tray = $('#tray'), box = $('#mixer'), btn = $('#mixBtn'), wheel = $('#wheel'), drop = $('#drop'), light = $('#mixLight'), code = $('#mixCode');
  let hsv = toHsv(state.colour.hex), mine = null, frame = 0, dragging = false;

  function draw() {
    const hex = fromHsv(hsv), [h, s, v] = hsv, a = (h - 90) * Math.PI / 180, name = nameOf(hex);
    drop.style.left = `${50 + Math.cos(a) * s * 50}%`; drop.style.top = `${50 + Math.sin(a) * s * 50}%`;
    box.style.setProperty('--mix', hex); box.style.setProperty('--dark', 1 - v); box.style.setProperty('--full', fromHsv([h, s, 1]));
    light.value = Math.round(v * 100); light.setAttribute('aria-valuetext', name);
    drop.setAttribute('aria-valuenow', Math.round(h) % 360); drop.setAttribute('aria-valuetext', name);
    $('#mixName').textContent = name;
    if (document.activeElement !== code) { code.value = hex; code.removeAttribute('aria-invalid'); }
    return hex;
  }
  const where = () => { const b = $(`[data-part="${wall()}"]`); $('#mixWall').textContent = b ? `on the ${b.textContent.toLowerCase()}` : ''; };
  // Moving: the wall and the buttons follow at once. Letting go: the colour is kept for the page and the quote.
  function live() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const hex = draw();
      if (!state.painted[wall()]) { setColour(mixed(hex)); paintPart(wall()); } else emit('tint', { id: wall(), hex });
      btn.style.setProperty('--mine', hex);
    });
  }
  function keep() {
    cancelAnimationFrame(frame); frame = 0;
    const hex = draw();
    mine = mixed(hex); btn.style.setProperty('--mine', hex); btn.classList.add('has-mine');
    setColour(mine);
    if (state.painted[wall()]) { state.painted[wall()] = mine; emit('tint', { id: wall(), hex }); emit('mixed', wall()); } else paintPart(wall());
  }

  function aim(e) {
    const r = wheel.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
    hsv = [(Math.atan2(y, x) * 180 / Math.PI + 450) % 360, clamp(Math.hypot(x, y)), hsv[2]];
  }
  wheel.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); dragging = true; wheel.setPointerCapture(e.pointerId); wheel.classList.add('is-held'); drop.focus({ preventScroll: true }); aim(e); live(); });
  wheel.addEventListener('pointermove', e => { if (dragging) { aim(e); live(); } });
  const up = () => { if (!dragging) return; dragging = false; wheel.classList.remove('is-held'); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(10); keep(); };
  wheel.addEventListener('pointerup', up); wheel.addEventListener('pointercancel', up);
  drop.addEventListener('keydown', e => {
    const d = { ArrowRight: [6, 0], ArrowLeft: [-6, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key];
    if (!d) return;
    e.preventDefault(); hsv = [(hsv[0] + d[0] + 360) % 360, clamp(hsv[1] + d[1]), hsv[2]]; keep();
  });
  light.addEventListener('input', () => { hsv[2] = light.value / 100; live(); });
  light.addEventListener('change', keep);
  code.addEventListener('input', () => {
    const m = /^#?([0-9a-f]{6})$/i.exec(code.value.trim());
    m ? code.removeAttribute('aria-invalid') : code.setAttribute('aria-invalid', 'true');
    if (m) { hsv = toHsv(`#${m[1]}`); keep(); }
  });
  code.addEventListener('blur', draw);
  code.addEventListener('keydown', e => { if (e.key === 'Enter') close(); });

  function open() {
    hsv = toHsv((mine || state.colour).hex);
    box.hidden = false; tray.classList.add('is-mixing'); btn.setAttribute('aria-expanded', 'true');
    where(); draw();
    if (mine && state.colour !== mine) keep();
    drop.focus({ preventScroll: true });
  }
  function close() {
    if (box.hidden) return;
    box.hidden = true; tray.classList.remove('is-mixing'); btn.setAttribute('aria-expanded', 'false'); btn.focus({ preventScroll: true });
  }
  btn.addEventListener('click', open);
  $('#mixDone').addEventListener('click', close);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  on('paint', where); on('house', where);
  if (state.colour.id === 'mix') { mine = state.colour; }
  on('colour', c => { if (c.id === 'mix') { mine = c; btn.classList.add('has-mine'); btn.style.setProperty('--mine', c.hex); } });
}
