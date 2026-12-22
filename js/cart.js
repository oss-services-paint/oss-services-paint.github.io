// Cart drawer, shared by the home page and the service pages.
// First send creates a row in the lead sheet. Later changes update the cart cells of that row.
import { emit } from './state.js?v=38e977a3';
import { endpoint, newId, phoneOk, phoneText, send, source } from './lead.js?v=38e977a3';
import { money, num } from './money.js?v=38e977a3';

const KEY = 'oss-cart';
const blank = () => ({ items: [], sent: null, dirty: false });
let cart = blank();
try { cart = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* private mode: the cart lasts for this page */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* as above */ } };

export const items = () => cart.items;
export const has = key => cart.items.some(i => i.key === key);
const line = i => (i.price[1] == null ? [i.price[0] * i.qty] : i.price.map(p => p * i.qty));
export const total = () => cart.items.reduce((s, i) => s + line(i)[0], 0);
export const totalText = () => (cart.items.length ? `${cart.items.every(i => i.price[0] === i.price[1]) ? '' : 'From '}₹${num(Math.round(total() * 100) / 100)}` : '');
export const cartText = () => cart.items.map(i => `${i.title}: ${i.name ? i.name + ', ' : ''}${i.detail}${i.shop ? ` x ${i.qty}` : ''}, ${i.by}, ${money(line(i))}`).join('\n');

/* ---------------------------------------------------------------- drawer */
const box = document.createElement('dialog');
box.className = 'cart'; box.setAttribute('aria-labelledby', 'cartTitle'); box.setAttribute('data-lenis-prevent', '');
box.innerHTML = `
  <div class="cart-in">
    <div class="cart-head"><h2 class="display" id="cartTitle">Your cart</h2><button type="button" class="cart-x">Close</button></div>
    <p class="cart-empty">Nothing in here yet. Open a service and add the products you need.</p>
    <ul class="cart-list"></ul>
    <p class="cart-total"><span>Sample total</span><strong></strong></p>
    <p class="cart-note">No payment now. These are sample prices from other companies. OSS will contact you with its own price.</p>
    <form class="cart-form" novalidate>
      <h3>Who should we send this to?</h3>
      <div class="options">
        <label><input type="radio" name="segment" value="home" checked><span>My home</span></label>
        <label><input type="radio" name="segment" value="business"><span>My business</span></label>
      </div>
      <label class="field">Your name<input name="name" autocomplete="name" maxlength="80" aria-describedby="cErr-name"></label>
      <p class="err" id="cErr-name" role="alert"></p>
      <label class="field">Mobile number<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" aria-describedby="cErr-phone"></label>
      <p class="err" id="cErr-phone" role="alert"></p>
      <label class="field">City or area<input name="city" autocomplete="address-level2" maxlength="80" aria-describedby="cErr-city"></label>
      <p class="err" id="cErr-city" role="alert"></p>
      <label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <label class="check"><input type="checkbox" name="consent" aria-describedby="cErr-consent"><span>OSS may contact me about this cart, including anything I add later. <a href="privacy.html">How we use your details</a></span></label>
      <p class="err" id="cErr-consent" role="alert"></p>
      <p class="notice cart-closed" hidden>We are still setting up our inbox, so this cannot be sent yet. Your cart stays saved in this browser.</p>
      <p class="notice notice-bad cart-fail" role="alert" hidden></p>
      <button class="btn btn-ink" type="submit">Send my cart</button>
    </form>
    <div class="cart-sent" hidden>
      <p class="cart-ref" role="status"></p>
      <button class="btn btn-line cart-retry" type="button" hidden>Save the change again</button>
      <button class="cart-new" type="button">Start a new cart</button>
    </div>
  </div>`;
document.body.append(box);
const $ = s => box.querySelector(s), form = $('form'), f = form.elements, submit = $('[type=submit]');
const buttons = () => document.querySelectorAll('[data-cart]');
$('.cart-closed').hidden = !!endpoint; submit.disabled = !endpoint;

export function open() {
  render();
  if (!box.open) box.showModal();
  document.body.classList.add('is-carted');
  window.lenis?.stop();
}
box.addEventListener('close', () => { document.body.classList.remove('is-carted'); window.lenis?.start(); });
box.addEventListener('click', e => { if (e.target === box) box.close(); });
$('.cart-x').addEventListener('click', () => box.close());
document.addEventListener('click', e => { if (e.target.closest('[data-cart]')) open(); });

function render() {
  const list = $('.cart-list'); list.textContent = '';
  cart.items.forEach(i => {
    const li = document.createElement('li');
    li.innerHTML = '<div><b></b><span></span><em></em></div><div class="cart-do"></div>';
    li.querySelector('b').textContent = i.name || i.title;
    li.querySelector('span').textContent = `${i.detail}, ${i.by}`;
    li.querySelector('em').textContent = money(line(i));
    const act = li.querySelector('.cart-do');
    const btn = (t, label, fn, off) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', label); b.disabled = !!off; b.onclick = fn; act.append(b); return b; };
    if (i.shop) {
      btn('−', `One fewer ${i.name}`, () => setQty(i.key, i.qty - 1), i.qty <= 1);
      const n = document.createElement('output'); n.textContent = i.qty; act.append(n);
      btn('+', `One more ${i.name}`, () => setQty(i.key, i.qty + 1), i.qty >= 99);
    }
    btn('Remove', `Remove ${i.name || i.title}`, () => { remove(i.key); $('.cart-x').focus(); }).className = 'cart-remove';
    list.append(li);
  });
  const n = cart.items.length;
  $('.cart-empty').hidden = n > 0;
  $('.cart-total').hidden = $('.cart-note').hidden = !n;
  $('.cart-total strong').textContent = totalText();
  form.hidden = !n || !!cart.sent;
  $('.cart-sent').hidden = !cart.sent;
  buttons().forEach(b => { b.textContent = n ? `Cart (${n})` : 'Cart'; });
  document.body.classList.toggle('has-cart', n > 0);
}

function changed() {
  if (cart.sent) cart.dirty = true;
  store(); render(); emit('cart'); sync();
}
// A job needs one painter, so a second choice for the same service replaces the first.
export function add(item) {
  const at = cart.items.findIndex(i => i.key === item.key), old = cart.items[at];
  if (at < 0) cart.items.push({ qty: 1, ...item });
  else cart.items[at] = { qty: old.qty, ...item };
  changed();
  buttons().forEach(b => { b.classList.remove('is-bumped'); void b.offsetWidth; b.classList.add('is-bumped'); });
  if (!cart.sent) open();
}
// Same choice, new size or a new price in the sheet: change it quietly.
export function refresh(item) {
  const i = cart.items.find(x => x.key === item.key);
  if (i) { Object.assign(i, item); changed(); }
}
export function remove(key) { cart.items = cart.items.filter(i => i.key !== key); changed(); }
function setQty(key, q) { cart.items.find(i => i.key === key).qty = Math.min(99, Math.max(1, q)); changed(); }

/* ------------------------------------------------- keeping the row current */
let timer = 0, busy = false;
const say = (t, bad) => { $('.cart-ref').textContent = t; $('.cart-retry').hidden = !bad; };
const saved = () => say(`Sent to OSS under reference ${cart.sent}. If you change the cart, we update your request.`);
function sync(wait = 900) {
  if (!cart.sent || !cart.dirty || !endpoint) return;
  clearTimeout(timer); say('Saving your change.');
  timer = setTimeout(async () => {
    if (busy) return sync();
    busy = true;
    const now = cartText();
    try {
      await send({ update: true, id: cart.sent, cart: now || 'Cart emptied', cartTotal: totalText() });
      if (cartText() === now) { cart.dirty = false; store(); saved(); }
    } catch (e) {
      // the row was deleted from the sheet, so ask for the details again
      if (e.message === 'unknown') { cart.sent = null; cart.dirty = false; store(); render(); }
      else say('Your last change did not reach us.', true);
    } finally { busy = false; }
    if (cart.dirty && $('.cart-retry').hidden) sync();
  }, wait);
}
$('.cart-retry').addEventListener('click', () => sync(0));
$('.cart-new').addEventListener('click', () => { clearTimeout(timer); cart = blank(); store(); render(); emit('cart'); $('.cart-x').focus(); });

/* ------------------------------------------------------------- first send */
let id = newId();
const err = (k, m = '') => { $('#cErr-' + k).textContent = m; m ? f[k].setAttribute('aria-invalid', 'true') : f[k].removeAttribute('aria-invalid'); return !m; };
form.addEventListener('input', e => { const k = e.target.name; if ($('#cErr-' + k)?.textContent) err(k); });
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy || !endpoint) return;
  const v = k => f[k].value.trim();
  const bad = [
    ['name', v('name').length > 1 ? '' : 'Add your name.'],
    ['phone', phoneOk(v('phone')) ? '' : 'Add a 10-digit mobile number. Outside India, start with the country code.'],
    ['city', v('city').length > 1 ? '' : 'Add your city or area.'],
    ['consent', f.consent.checked ? '' : 'Tick this so we can contact you.'],
  ].filter(([k, m]) => !err(k, m));
  if (bad.length) return f[bad[0][0]].focus();
  busy = true; submit.disabled = true; submit.textContent = 'Sending'; $('.cart-fail').hidden = true;
  const now = cartText();
  try {
    await send({
      id, type: f.segment.value === 'business' ? 'B2B' : cart.items.every(i => i.shop) ? 'D2C' : 'B2C',
      name: v('name'), phone: phoneText(v('phone')), city: v('city'), needs: [...new Set(cart.items.map(i => i.title))].join(', '),
      cart: now, cartTotal: totalText(), consent: true, source: source(), website: v('website'),
    });
    cart.sent = id; cart.dirty = cartText() !== now; id = newId();
    store(); form.reset(); render(); saved(); emit('cart');
    $('.cart-x').focus();
  } catch {
    $('.cart-fail').textContent = navigator.onLine ? 'That did not go through. Your cart and details are still here, so please send it again.' : 'You are offline. Send again once you are connected.';
    $('.cart-fail').hidden = false;
  } finally {
    busy = false; submit.disabled = false; submit.textContent = 'Send my cart';
  }
  sync();
});

// The quote form carries the cart too. Later cart changes then belong to that row.
export function adopt(leadId) {
  if (!cart.items.length || cart.sent) return;
  cart.sent = leadId; store(); render(); saved();
}
// Another tab changed the cart.
addEventListener('storage', e => { if (e.key === KEY) { try { cart = { ...blank(), ...JSON.parse(e.newValue) }; } catch { return; } render(); emit('cart'); } });

render();
if (cart.sent) { saved(); sync(); }
