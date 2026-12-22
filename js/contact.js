// Fills the WhatsApp message with what the visitor has chosen, and shows the floating button where it is not in the way.
// The number itself is in the links in the HTML, so they work without this file.
export function whatsApp(lines) {
  document.querySelectorAll('[data-wa]').forEach(a => a.addEventListener('click', () => {
    const u = new URL(a.href);
    u.search = '?text=' + encodeURIComponent(['Hi OSS, I would like a quote.', ...lines().filter(Boolean)].join('\n'));
    a.href = u;
  }));
  const float = document.querySelector('.wa-float'), seen = new Set();
  const io = new IntersectionObserver(es => {
    es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target));
    float.classList.toggle('is-off', seen.size > 0);
  });
  document.querySelectorAll('.hero, .quote, .foot').forEach(x => io.observe(x));
}
