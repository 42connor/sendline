{
const $$ = q => [...document.querySelectorAll(q)];
const vids = $$('video[data-clip]');
let off = matchMedia('(prefers-reduced-motion:reduce)').matches;
const seen = new Set();
// A clip loads only when it is near the screen and plays only while it is on it.
const load = v => { if (!v.src) v.src = `video/${v.dataset.clip}.mp4`; };
const sync = v => { if (!off && seen.has(v)) { load(v); v.play().catch(() => {}); } else v.pause(); };
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !off) load(e.target); }), { rootMargin: '60%' });
const on = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); sync(e.target); }), { threshold: .15 });
vids.forEach(v => { near.observe(v); on.observe(v); });
// The hero is on screen at load, so it starts without waiting for an observer.
if (scrollY < innerHeight / 2) { seen.add(vids[0]); sync(vids[0]); }
const m = document.getElementById('motion');
const label = () => { m.textContent = off ? 'Play video' : 'Pause all video'; m.setAttribute('aria-pressed', off); };
m.onclick = () => { off = !off; label(); vids.forEach(sync); }; label();

const z = document.getElementById('zoom');
$$('.wall button').forEach(b => b.onclick = () => { const i = b.firstElementChild, t = z.querySelector('img'); t.src = i.src; t.alt = i.alt; z.showModal(); });
z.onclick = e => { if (e.target.tagName !== 'IMG') z.close(); };

// Launch switches live in config.json. Until they are set, the buttons say so instead of leading nowhere.
fetch('config.json').then(r => r.json()).then(c => {
  $$('[data-price]').forEach(e => e.textContent = c.price);
  const link = /^https:\/\/buy\.stripe\.com\//.test(c.stripe_payment_link) && c.stripe_payment_link;
  $$('[data-buy]').forEach(a => { if (link) a.href = link; });
  const say = (q, t) => document.querySelector(q).textContent = t;
  if (!link) $$('.deal [data-buy]').forEach(a => a.onclick = e => { e.preventDefault(); say('[data-buynote]', 'Not on sale yet. The full game is still being finished.'); });
  if (!c.play_ready) $$('[data-play]').forEach(a => a.onclick = e => { e.preventDefault(); scrollTo(0, 0); say('[data-status]', 'Test play opens soon. The browser build is still being made.'); });
}).catch(() => {});
}
