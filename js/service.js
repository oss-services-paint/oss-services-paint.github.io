// One page for all six services: service.html?s=interior
import { savedColour, setColour } from './state.js?v=506c4269';
import { SERVICES, watchPrices } from './market.js?v=506c4269';
import { shelf } from './products.js?v=506c4269';
import { whatsApp } from './contact.js?v=506c4269';
import { cartText } from './cart.js?v=506c4269';

const $ = s => document.querySelector(s);
const slug = new URLSearchParams(location.search).get('s'), svc = Object.hasOwn(SERVICES, slug) ? SERVICES[slug] : null;
setColour(savedColour());

Object.entries(SERVICES).filter(([k]) => k !== slug).forEach(([k, s]) => {
  const li = document.createElement('li'), a = document.createElement('a');
  a.href = `service.html?s=${k}`; a.textContent = s.title; li.append(a); $('#more').append(li);
});

if (svc) {
  document.title = `${svc.heading} | OSS`;
  $('#title').textContent = svc.title; $('#line').textContent = svc.line; $('#productsTitle').textContent = svc.heading;
  const img = $('#photo');
  img.srcset = `img/${svc.photo}-m.webp 900w, img/${svc.photo}.webp 1800w`; img.src = `img/${svc.photo}.webp`; img.style.objectPosition = svc.pos;
  watchPrices(shelf($('#shelf'), svc.group));
} else {
  $('#title').textContent = 'That page is not here';
  $('#line').textContent = 'Pick one of our services below.';
  $('#products').hidden = $('#photo').hidden = $('#ask').hidden = true;
}

whatsApp(() => [`Service: ${document.querySelector('#title').textContent}`, cartText() && `Cart:\n${cartText()}`]);
