// The chosen colour drives the whole page: the painted walls, buttons, buckets and the quote.
export const COLOURS = [
  { id: 'chilli',   name: 'Chilli',       hex: '#CB3F26', back: '#0F4A4F', back2: '#1C6E70' },
  { id: 'marigold', name: 'Marigold',     hex: '#F2AB1D', back: '#23407A', back2: '#3C62A6' },
  { id: 'peacock',  name: 'Peacock',      hex: '#0E7F86', back: '#7A2E1E', back2: '#A84A30' },
  { id: 'leaf',     name: 'Curry leaf',   hex: '#659A4D', back: '#5B2444', back2: '#834062' },
  { id: 'monsoon',  name: 'Monsoon',      hex: '#4778B5', back: '#7C3A14', back2: '#A85A26' },
  { id: 'rose',     name: 'Rose clay',    hex: '#CF8172', back: '#1D4B3C', back2: '#34705B' },
  { id: 'lime',     name: 'Lime wash',    hex: '#EFE6C8', back: '#6E2A2A', back2: '#994343' },
  { id: 'slate',    name: 'Wet slate',    hex: '#3B4449', back: '#8F4310', back2: '#B4611F' },
];

// The houses and rooms behind the arrows. A part's id is also its file name in img/. The lead part paints itself first.
// view is where the subject stands in its photo (left, right, top, bottom, as fractions), so the page can frame all of it.
const photo = (scene, size) => (id, name, view, alt, parts) => ({ id, scene, size, name, view, alt, parts: parts.map(([file, label], i) => ({ id: `${id}-${file}`, scene, photo: id, name: label, lead: !i })) });
const house = photo('outside', [2860, 3400]), room = photo('inside', [2400, 3400]);
export const HOUSES = [
  house('outside', 'Arched villa', [.2, .731, .568, 1], 'A white villa with arched windows, a balcony and a tiled roof', [['tower', 'Main walls'], ['wing', 'Side wing'], ['trim', 'Arches and trim']]),
  house('terrace', 'Terrace house', [.175, .835, .557, 1], 'A white two-storey house with a curved balcony, outside stairs and green shutters', [['wall', 'Main walls'], ['trim', 'Roof edge'], ['door', 'Shutters']]),
  house('duplex', 'Modern duplex', [.202, .915, .6, .99], 'A modern two-storey house with wide balconies and dark stone pillars', [['wall', 'Main walls'], ['band', 'Balconies'], ['trim', 'Side panel']]),
  house('pondy', 'Balcony villa', [0, .775, .565, 1], 'A yellow villa with white railings, a wooden balcony and clay tile awnings', [['wall', 'Main walls'], ['wing', 'Veranda side'], ['trim', 'Railings and trim']]),
  house('tiled', 'Tiled-roof house', [.128, .88, .659, .97], 'A single-storey white house with a clay tile roof and yellow window frames', [['wall', 'Main walls'], ['trim', 'Frames and borders'], ['door', 'Shutters and gate']]),
];

export const ROOMS = [
  room('inside', 'Haveli room', [0, 1, 0, 1], 'A haveli room with scalloped arches, wooden shutters, a carved chair and a striped stone floor', [['accent', 'Accent wall'], ['room', 'Walls and ceiling']]),
  room('living', 'Living room', [.08, .95, .61, 1], 'A living room with a grey sofa, bright cushions, a framed print and a floor lamp', [['wall', 'Main wall'], ['side', 'Side wall'], ['trim', 'Skirting']]),
  room('bedroom', 'Bedroom', [.13, .93, .55, 1], 'A bedroom with a cane bed, two bedside tables and woven baskets on the wall', [['wall', 'Main wall'], ['side', 'Side wall'], ['trim', 'Skirting']]),
  room('dining', 'Dining room', [.36, .97, .68, 1], 'A dining room with a round wooden table, four chairs and a garden door', [['wall', 'Main wall'], ['side', 'Garden wall']]),
  room('guest', 'Guest room', [.01, .63, .56, 1], 'A guest room with a wooden desk, a cane chair and a woven wall hanging', [['wall', 'Main wall'], ['trim', 'Skirting']]),
];
export const SETS = { outside: HOUSES, inside: ROOMS };
export const PARTS = [...HOUSES, ...ROOMS].flatMap(h => h.parts);

export const bus = new EventTarget();
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const on = (type, fn) => bus.addEventListener(type, e => fn(e.detail));

export const state = {
  colour: COLOURS[0],
  on: { outside: HOUSES[0], inside: ROOMS[0] },   // the photo the arrows have stopped at
  painted: {},        // part id -> colour, only what the visitor painted
  estimate: null,
};

export const onShow = scene => state.on[scene].parts;

const lum = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
};

const INK = '#12201F', WHITE = '#FFFFFF';
const hexOf = rgb => '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
// hue 0 to 360, the rest 0 to 1
export const fromHsv = ([h, sat, v]) => hexOf([5, 3, 1].map(n => { const k = (n + h / 60) % 6; return v - v * sat * Math.max(0, Math.min(k, 4 - k, 1)); }));
export function toHsv(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, v ? d / v : 0, v];
}
const HUES = [[14, 'red'], [40, 'orange'], [68, 'yellow'], [95, 'lime green'], [158, 'green'], [192, 'teal'], [250, 'blue'], [290, 'violet'], [342, 'pink'], [361, 'red']];
// A plain name, so a mixed colour can be read out on the phone.
export function nameOf(hex) {
  const [h, sat, v] = toHsv(hex);
  if (sat < .08) return v > .93 ? 'White' : v > .72 ? 'Light grey' : v > .4 ? 'Grey' : 'Charcoal';
  const hue = HUES.find(([top]) => h < top)[1];
  if (h >= 14 && h < 68 && v > .8 && sat < .35) return sat < .18 ? 'Off white' : 'Cream';
  if (h < 45 && v < .72) return v < .4 ? 'Dark brown' : sat < .4 ? 'Taupe' : 'Brown';
  return v < .5 ? `Deep ${hue}` : sat < .38 ? `Pale ${hue}` : sat < .56 ? `Soft ${hue}` : v > .85 ? `Bright ${hue}` : `Rich ${hue}`;
}
// A mixed colour gets its own dark background from the other side of the wheel, dark enough for white text.
export function mixed(hex) {
  const [h, sat] = toHsv(hex), dark = (v, min) => { let c; do { c = fromHsv([(h + 180) % 360, sat < .08 ? .25 : .62, v]); v -= .02; } while (contrast(c, WHITE) < min); return c; };
  return { id: 'mix', name: nameOf(hex), hex, back: dark(.46, 8), back2: dark(.64, 4.8) };
}

// The colour follows the visitor to the service pages for this visit only.
export function savedColour() {
  try { const v = sessionStorage.getItem('oss-colour') || ''; return /^#[0-9A-F]{6}$/.test(v) ? mixed(v) : COLOURS.find(c => c.id === v) || COLOURS[0]; } catch { return COLOURS[0]; }
}
export function setColour(colour) {
  state.colour = colour;
  try { sessionStorage.setItem('oss-colour', colour.id === 'mix' ? colour.hex : colour.id); } catch { /* storage blocked */ }
  const s = document.documentElement.style;
  s.setProperty('--paint', colour.hex);
  s.setProperty('--on-paint', [WHITE, INK, '#000000'].find(t => contrast(colour.hex, t) >= 4.5));
  s.setProperty('--back', colour.back);
  s.setProperty('--back-2', colour.back2);
  emit('colour', colour);
}

export function paintPart(id, colour = state.colour, origin = null) {
  state.painted[id] = colour;
  emit('paint', { id, colour, origin });
}
// Takes the paint off the photo on show and leaves the other photos as they are.
export function resetPhoto(scene) {
  const ids = onShow(scene).map(p => p.id);
  ids.forEach(id => delete state.painted[id]);
  emit('reset', ids);
}
export function showPhoto(photo) {
  state.on[photo.scene] = photo;
  emit('photo', photo);
}
