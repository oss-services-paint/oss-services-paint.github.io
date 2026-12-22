const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { gsap, ScrollTrigger, Lenis } = window;
const hero = $('.hero'), nav = $('#nav');

const onScroll = () => {
  nav.classList.toggle('is-solid', scrollY > hero.offsetHeight - innerHeight + 24);
  nav.classList.toggle('is-title', scrollY < innerHeight * .4);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ------------------------------------------------------ the five-layer wall */
const steps = $$('#lySteps li');
const coats = $$('#lyWall .lay').slice(1);
// Each coat is rolled on from the right and stops short of the last one, so all five show at the end.
// A roller leaves a nearly straight edge with small skips, so the noise is fine and uneven.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const edges = coats.map(() => { let drift = 0; return [...Array(181)].map(() => { drift = drift * .86 + (rnd() - .5) * .42; return drift + (rnd() - .5) * .34 + (rnd() > .93 ? -rnd() * 1.1 : 0); }); });
function setLayers(p) {
  const k = Math.min(4, Math.floor(p * 5));
  steps.forEach((s, i) => { s.classList.toggle('is-on', i === k); s.classList.toggle('is-past', i < k); });
  coats.forEach((c, i) => {
    const t = Math.min(1, Math.max(0, p * 5 - i - .55) / .95), e = t * t * (3 - 2 * t);
    const stop = 17 + i * 18.5, x = 104 - (104 - stop) * e;
    c.style.clipPath = `polygon(${edges[i].map((d, n) => `${(x + d).toFixed(2)}% ${(n / 1.8).toFixed(2)}%`).join(',')},100% 100%,100% 0)`;
  });
}

setLayers(0);
if (gsap && ScrollTrigger && !REDUCED) {
  document.documentElement.classList.add('has-motion');
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out' });
  if (Lenis) {
    const lenis = window.lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      const t = a && a.hash.length > 1 && $(a.hash);
      if (!t) return;
      e.preventDefault();
      lenis.start();
      lenis.scrollTo(a.hash === '#top' ? 0 : t, { duration: 1.3, offset: /calculator|quote/.test(a.hash) ? -76 : 0, onComplete: () => { t.tabIndex = -1; t.focus({ preventScroll: true }); } });
      history.replaceState(null, '', a.hash);
    });
  }

  gsap.timeline()
    .fromTo('.scene-out .pic', { scale: 1.12 }, { scale: 1, duration: 1.8, ease: 'expo.out', clearProps: 'transform' }, 0)
    .fromTo('.scene-out .scene-copy > *, .tray > *', { y: 18, opacity: .01 }, { y: 0, opacity: 1, duration: .8, stagger: .06, clearProps: 'transform' }, .5);

  // the room slides over the house, which sinks back a little
  gsap.fromTo('.scene-out .scene-box', { scale: 1 }, { scale: .94, ease: 'none', transformOrigin: '50% 100%', scrollTrigger: { trigger: '.scene-in', start: 'top bottom', end: 'top top', scrub: true } });
  gsap.fromTo('.scene-in [data-pic=inside]', { yPercent: 5 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.scene-in', start: 'top bottom', end: 'top top', scrub: true } });

  // the statement is painted in, word by word
  const say = $('[data-fill]');
  const wrap = n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(w => {
        if (!w.trim()) return f.append(w);
        const s = document.createElement('i'); s.textContent = w; f.append(s);
      });
      n.replaceWith(f);
    } else [...n.childNodes].forEach(wrap);
  };
  [...say.childNodes].forEach(wrap);
  gsap.fromTo($$('i', say), { opacity: .22 }, { opacity: 1, ease: 'none', stagger: 1, scrollTrigger: { trigger: say, start: 'top 82%', end: 'bottom 45%', scrub: .4 } });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 961px)', () => { ScrollTrigger.create({ trigger: '#layers', start: 'top top', end: 'bottom bottom', onUpdate: s => setLayers(s.progress) }); });
  mm.add('(min-width: 961px) and (min-height: 620px)', () => {
    const track = $('#svTrack'), dist = () => Math.max(0, track.scrollWidth - innerWidth);
    document.documentElement.classList.add('pin-services');
    const st = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '#services', start: 'top top', end: () => '+=' + dist(), scrub: .6, pin: '.sv-pin', invalidateOnRefresh: true },
    });
    // tabbing to a tile that is off to the side brings the track along
    const follow = e => {
      if (!e.target.matches('a:focus-visible')) return;
      $('#services').scrollLeft = 0;
      const x = e.target.closest('.sv-card').offsetLeft - 60, t = st.scrollTrigger;
      scrollTo(0, t.start + Math.min(dist(), Math.max(0, x)));
    };
    track.addEventListener('focusin', follow);
    return () => { track.removeEventListener('focusin', follow); st.kill(); document.documentElement.classList.remove('pin-services'); };
  });

  $$('.who-row').forEach(r => gsap.fromTo(r.querySelector('h3'), { xPercent: -6 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: r, start: 'top 95%', end: 'top 45%', scrub: .5 } }));
  gsap.fromTo('.quote-plate', { scale: .94 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top 95%', end: 'top 30%', scrub: .4 } });

  document.fonts?.ready.then(() => {
    ScrollTrigger.refresh();
    // the pinned sections above change the height, so land on the linked section again
    const t = location.hash.length > 1 && $(location.hash);
    if (t) window.lenis?.scrollTo(t, { immediate: true, force: true, offset: /calculator|quote/.test(location.hash) ? -76 : 0 });
  });
} else {
  setLayers(1);
}
