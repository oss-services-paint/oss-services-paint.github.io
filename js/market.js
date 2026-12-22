// Turns price rows into the product lists, and keeps them in step with the sheet.
import { GUIDE, PHOTOS, PRICES } from './prices.js?v=bd5cad07';
import { endpoint } from './lead.js?v=bd5cad07';

// What each service page shows. `group` is the list of products on it; Paint supply has none, so it shows all four with tabs.
export const SERVICES = {
  interior: { title: 'Interior painting', heading: 'Interior paint products', group: 'interior', photo: 'sv-interior', pos: '50% 45%', line: 'One room or the whole home, with furniture moved and covered.' },
  exterior: { title: 'Exterior painting', heading: 'Exterior paint products', group: 'exterior', photo: 'sv-exterior', pos: '50% 45%', line: 'Weatherproof coats for walls that take sun and monsoon every year.' },
  waterproofing: { title: 'Waterproofing', heading: 'Waterproofing products', group: 'waterproofing', photo: 'sv-waterproofing', pos: '50% 32%', line: 'Terraces, bathrooms and outside walls, sealed before the monsoon finds them.' },
  'wood-metal': { title: 'Wood and metal finishes', heading: 'Wood finish products', group: 'wood', photo: 'sv-wood-metal', pos: '50% 52%', line: 'Doors, windows, grilles and gates, sanded back and coated.' },
  paint: { title: 'Paint supply', heading: 'Paint and finishes', photo: 'sv-paint', pos: '50% 62%', line: 'A single tin for a touch-up or a bulk order for a site.' },
  tools: { title: 'Tools and sundries', heading: 'Tools and sundries', group: 'tools', photo: 'sv-tools', pos: '50% 78%', line: 'Brushes, rollers, trays and tape to go with it.' },
};

// The product groups, with the service name each one has in the sheet.
export const GROUPS = {
  interior: { label: 'Interior paint', sheet: 'Interior paint products', photo: 'sv-interior', pos: '50% 40%' },
  exterior: { label: 'Exterior paint', sheet: 'Exterior paint products', photo: 'sv-exterior', pos: '30% 50%' },
  wood: { label: 'Wood finish', sheet: 'Wood finish products', photo: 'sv-wood-metal', pos: '50% 45%' },
  waterproofing: { label: 'Waterproofing', sheet: 'Waterproofing products', photo: 'sv-waterproofing', pos: '50% 20%' },
  tools: { label: 'Tools', sheet: 'Tools and sundries', photo: 'sv-tools', pos: '50% 70%' },
};

const text = (v, max) => String(v ?? '').trim().slice(0, max);
const slugOf = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const price = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[₹,\s]/g, '')); return Number.isFinite(n) && n > 0 && n < 1e8 ? n : null; };
const photoLink = v => (/^https:/i.test(link(v)) ? link(v) : '');
const link = v => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };

// A row somebody is halfway through typing is left out instead of breaking the page,
// and so is any row that is not a product.
function read(rows) {
  const out = [];
  rows.forEach(r => {
    const [service, by, name, details, size] = [0, 1, 2, 3, 4].map(i => text(r[i], i === 3 ? 240 : 90));
    const group = Object.keys(GROUPS).find(k => GROUPS[k].sheet.toLowerCase() === service.toLowerCase());
    const lo = price(r[5]), top = price(r[6]), id = slugOf(`${by} ${name} ${size}`);
    if (!group || !name || !by || !lo || out.some(x => x.id === id)) return;
    out.push({ id, group, by, name, details, size, gst: text(r[7], 40), url: link(r[8]), checked: text(r[9], 20),
      photo: photoLink(r[10]) || PHOTOS[`${name}, ${size}`] || PHOTOS[name] || '',
      litres: +(/^([\d.]+)\s*l(itres?)?$/i.exec(size)?.[1] || 0), rate: [lo, top > lo ? top : lo] });
  });
  return out;
}

function readGuide(rows) {
  return rows.map(r => ({ grade: text(r[0], 30), paint: text(r[1], 90), cost: [[2, 3], [4, 5]].flatMap(p => p.map(i => price(r[i])).sort((a, b) => a - b)) }))
    .filter(g => g.grade && g.cost.every(Boolean));
}

const KEY = 'oss-prices';
let live = null;
try { live = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ }
const kept = endpoint && live ? live : {};
export let table = read(Array.isArray(kept.prices) ? kept.prices : PRICES);
export let guide = readGuide(Array.isArray(kept.guide) ? kept.guide : GUIDE);

// Asks the sheet for its prices on load and each time the visitor comes back to the page.
export function watchPrices(change) {
  if (!endpoint) return;
  let busy = false, was = JSON.stringify(live);
  const pull = async () => {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const r = await fetch(`${endpoint}?prices=1&t=${Date.now()}`, { signal: AbortSignal.timeout?.(20000) });
      const j = await r.json(), now = JSON.stringify({ prices: j.prices, guide: j.guide });
      if (!j.ok || !Array.isArray(j.prices) || now === was) return;
      was = now; table = read(j.prices);
      if (Array.isArray(j.guide)) guide = readGuide(j.guide);
      try { localStorage.setItem(KEY, now); } catch { /* storage blocked */ }
      change();
    } catch { /* keep the prices already on screen */ } finally { busy = false; }
  };
  pull();
  document.addEventListener('visibilitychange', pull);
  setInterval(pull, 60000);
}
