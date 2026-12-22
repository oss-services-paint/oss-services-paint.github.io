// Sending a lead to the sheet. Used by the quote form and the cart.
export const endpoint = (window.OSS_CONFIG?.leadEndpoint || '').trim();

export function newId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'OSS-' + [...crypto.getRandomValues(new Uint8Array(7))].map(n => abc[n % abc.length]).join('');
}

// Ten digits is an Indian mobile. Anything longer needs its own country code.
const digits = v => v.replace(/\D/g, '').replace(/^0+/, '');
const indian = v => digits(v).replace(/^91(?=\d{10}$)/, '');
export function phoneOk(v) {
  if (!/^[\d\s()+.-]+$/.test(v.trim())) return false;
  return /^[6-9]\d{9}$/.test(indian(v)) || (/^(\+|00)/.test(v.trim()) && digits(v).length >= 8 && digits(v).length <= 15 && !/^91/.test(digits(v)));
}
export const phoneText = v => (/^[6-9]\d{9}$/.test(indian(v)) ? `+91 ${indian(v)}` : `+${digits(v)}`);

export function source() {
  const q = new URLSearchParams(location.search).get('utm_source');
  if (q) return q;
  const from = document.referrer && new URL(document.referrer).hostname;
  return from && from !== location.hostname ? from : 'direct';
}

export async function send(data) {
  const signal = AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined;
  // text/plain keeps this a simple request; Apps Script cannot answer a CORS preflight
  const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), signal });
  const j = await r.json();
  if (!r.ok || !j.ok) throw new Error(j.error || 'rejected');
  return j;
}
