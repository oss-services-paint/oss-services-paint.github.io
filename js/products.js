// The product list. The paint supply page shows all four paint groups with tabs, and every other
// page shows only its own products.
import { on } from './state.js?v=004a7ddf';
import { GROUPS, table } from './market.js?v=004a7ddf';
import { num } from './money.js?v=004a7ddf';
import { add, items, refresh, remove } from './cart.js?v=004a7ddf';

// Shopify can send a smaller copy, which saves phones most of the download.
function small(src) {
  const u = new URL(src);
  if (u.hostname === 'cdn.shopify.com') u.searchParams.set('width', 360);
  return u.href;
}

export function shelf(root, only) {
  root.innerHTML = '<div class="shelf-pic"><img alt="" loading="lazy"></div><div class="shelf-main"><fieldset class="shelf-tabs"><legend class="sr">Product type</legend><div class="options"></div></fieldset><ul class="shelf-list"></ul><p class="cmp-none" hidden>No products listed here right now. <a href="./#quote">Ask us for a quote</a> and tell us what you need.</p><p class="cmp-status" role="status"></p></div>';
  const $ = s => root.querySelector(s), sizes = {};
  let group = only || Object.keys(GROUPS)[0];
  const name = 'shelf';
  const kind = r => (r.group === 'tools' ? ['tools', 'Tools and sundries'] : ['paint', 'Paint supply']);
  const key = r => `${kind(r)[0]}/${r.id}`, item = r => ({ key: key(r), row: r.id, title: kind(r)[1], name: r.name, by: r.by, detail: r.size, price: r.rate, shop: true });
  const inCart = r => items().some(i => i.key === key(r));

  function tabs() {
    $('.shelf-tabs').hidden = !!only;
    const box = $('.options'); box.textContent = '';
    Object.entries(GROUPS).filter(([g]) => g !== 'tools').forEach(([g, { label }]) => {
      const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="${name}"><span></span>`;
      const i = l.querySelector('input'); i.value = g; i.checked = g === group; l.querySelector('span').textContent = label;
      i.addEventListener('change', () => { group = g; list(); }); box.append(l);
    });
  }
  function list() {
    const ul = $('.shelf-list'), by = new Map(), focus = root.contains(document.activeElement) && document.activeElement.dataset.f;
    table.filter(r => r.group === group).forEach(r => { const k = `${r.name}|${r.by}`; by.set(k, [...(by.get(k) || []), r]); });
    const pic = $('.shelf-pic img'), src = `img/${GROUPS[group].photo}-m.webp`;
    if (pic.getAttribute('src') !== src) pic.src = src;
    pic.style.objectPosition = GROUPS[group].pos;
    ul.textContent = ''; $('.cmp-none').hidden = by.size > 0;
    by.forEach((rows, k) => {
      const li = document.createElement('li'), many = rows.length > 1;
      li.innerHTML = '<div class="shelf-photo"><img alt="" width="120" height="120" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div><div class="shelf-name"><h3></h3><p></p><p class="shelf-by"></p></div><div class="shelf-size"></div><div class="shelf-price"><strong></strong><small></small></div><button class="btn btn-ink" type="button"></button>';
      const q = s => li.querySelector(s), now = () => rows.find(r => r.id === sizes[k]) || rows.find(inCart) || rows[group === 'wood' || group === 'tools' ? 0 : rows.length - 1];
      q('h3').textContent = rows[0].name; q('.shelf-name p').textContent = rows[0].details;
      if (many) {
        const s = document.createElement('select'); s.setAttribute('aria-label', `Size of ${rows[0].name}`); s.dataset.f = `s${k}`;
        rows.forEach(r => s.add(new Option(r.size, r.id))); s.value = now().id;
        s.addEventListener('change', () => { sizes[k] = s.value; draw(); }); q('.shelf-size').append(s);
      } else q('.shelf-size').textContent = rows[0].size;
      const b = q('button'); b.dataset.f = `b${k}`;
      b.addEventListener('click', () => {
        const r = now(); sizes[k] = r.id;
        if (inCart(r)) remove(key(r)); else add(item(r));
        $('.cmp-status').textContent = `${r.name}, ${r.size} ${inCart(r) ? 'is in your cart' : 'removed from your cart'}.`;
      });
      const shot = q('.shelf-photo img');
      // a link that stops working leaves the row without a photo, not with a broken one
      shot.addEventListener('error', () => { q('.shelf-photo').classList.add('is-empty'); });
      const draw = () => {
        const src = now().photo && small(now().photo);
        if (shot.getAttribute('src') !== src) {
          q('.shelf-photo').classList.toggle('is-empty', !src);
          if (src) shot.src = src; else shot.removeAttribute('src');
        }
        const r = now(), has = inCart(r), by = q('.shelf-by'); by.textContent = '';
        if (r.url) { const a = document.createElement('a'); a.href = r.url; a.target = '_blank'; a.rel = 'noopener nofollow'; a.textContent = r.by; a.setAttribute('aria-label', `${r.by}, opens in a new tab`); by.append('Sold by ', a); } else by.append(`Sold by ${r.by}`);
        by.append([r.gst && `. ${r.gst}`, r.checked && `. Read ${r.checked}`].filter(Boolean).join('') + '.');
        q('strong').textContent = r.rate[1] && r.rate[1] !== r.rate[0] ? `₹${num(r.rate[0])} to ₹${num(r.rate[1])}` : `₹${num(r.rate[0])}`;
        q('small').textContent = r.litres > 1 ? `₹${num(Math.round(r.rate[0] / r.litres))} per litre` : '';
        b.textContent = has ? 'Remove' : 'Add to cart'; b.setAttribute('aria-label', `${has ? 'Remove' : 'Add to cart'}: ${r.name}, ${r.size}`); li.classList.toggle('is-in', has);
      };
      li.draw = draw; draw(); ul.append(li);
    });
    if (focus) ul.querySelector(`[data-f="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }
  tabs(); list();
  on('cart', () => [...$('.shelf-list').children].forEach(li => li.draw()));
  // new prices from the sheet
  return () => {
    table.forEach(r => { const i = items().find(x => x.key === key(r)); if (i && String(i.price) !== String(r.rate)) refresh(item(r)); });
    list();
  };
}
