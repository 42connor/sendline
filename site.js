{
const $$ = q => [...document.querySelectorAll(q)];
const vids = $$('video[data-clip]');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let off = calm.matches;
const seen = new Set();
// A clip loads only when it is near the screen and plays only while it is on it.
// Upright screens get their own upright take, not a crop of the wide one.
const tall = matchMedia('(max-aspect-ratio:1/1)');
const load = v => { if (!v.src) v.src = `video/${v.dataset.clip}${tall.matches ? '-tall' : ''}.mp4`; };
// The still stays up until the clip has really drawn a frame, so there is never a blank in between.
const reveal = v => { const show = () => v.classList.add('live'); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(show) : v.addEventListener('timeupdate', show, { once: true }); };
const sync = v => { if (!off && seen.has(v)) { load(v); v.play().catch(() => {}); } else v.pause(); };
vids.forEach(reveal);
tall.addEventListener('change', () => vids.forEach(v => { if (!v.src) return; v.classList.remove('live'); v.removeAttribute('src'); v.load(); reveal(v); sync(v); }));
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !off) { load(e.target); e.target.preload = 'auto'; } }), { rootMargin: '60%' });
const on = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); sync(e.target); }), { threshold: .05 });
vids.forEach(v => { near.observe(v); on.observe(v); });
const m = document.getElementById('motion');
const set = o => { off = o; m.textContent = off ? 'Play video' : 'Pause video'; vids.forEach(sync); };
m.onclick = () => set(!off); set(off);
calm.addEventListener('change', e => set(e.matches));

const z = document.getElementById('zoom');
$$('.wall button').forEach(b => b.onclick = () => { const i = b.firstElementChild, t = z.querySelector('img'); t.src = i.src; t.alt = i.alt; z.showModal(); });
z.onclick = e => { if (e.target.tagName !== 'IMG') z.close(); };

// Launch switches live in config.json. Both count as off until it says otherwise, and the buttons say so instead of leading nowhere.
let play = false, link = '', timer;
const say = t => { const s = document.getElementById('say'); s.textContent = t; clearTimeout(timer); timer = setTimeout(() => s.textContent = '', 6000); };
$$('[data-play]').forEach(a => a.addEventListener('click', e => { if (!play) { e.preventDefault(); say('Test play opens soon. The browser build is still being made.'); } }));
$$('.deal [data-buy]').forEach(a => a.addEventListener('click', e => { if (!link) { e.preventDefault(); say('Not on sale yet. The full game is still being finished.'); } }));
// The Sendline font has no dollar sign, so the sign is set in the text font (see .usd).
const price = p => $$('[data-price]').forEach(e => {
  e.textContent = p.replace('$', '');
  if (p[0] === '$') { const s = document.createElement('span'); s.className = 'usd'; s.textContent = '$'; e.prepend(s); }
});
price('$2.99');
fetch('config.json').then(r => r.json()).then(c => {
  price(c.price);
  play = c.play_ready === true;
  const free = String(c.free_download || '').indexOf('https://github.com/42connor/sendline-download/') === 0 ? c.free_download : '';
  link = /^https:\/\/buy\.stripe\.com\//.test(c.stripe_payment_link) ? c.stripe_payment_link : free;
  if (link) { $$('[data-buy]').forEach(a => a.href = link); document.querySelector('[data-buynote]').hidden = true; }
  if (free && link === free) { $$('[data-buy]').forEach(a => a.textContent = 'Download free'); const n = document.querySelector('[data-buynote]'); n.textContent = c.free_note || ''; n.hidden = !n.textContent; }
  // The wording follows the switches: data-open lines show while the game is sold, data-free while it is a free download, data-closed while it is neither.
  const state = !link ? 'closed' : link === free ? 'free' : 'open';
  ['open', 'free', 'closed'].forEach(k => $$('[data-' + k + ']').forEach(e => e.hidden = k !== state));
  // Other ways to pay: config.json "other_pay": [{ "label": "PayPal", "url": "https://..." }, { "label": "Bitcoin", "address": "..." }]. Empty or missing shows nothing.
  const box = document.querySelector('[data-otherpay]'), ways = (Array.isArray(c.other_pay) ? c.other_pay : []).filter(w => w && w.label && (/^https:\/\//.test(w.url || '') || w.address));
  if (box && ways.length) { box.querySelector('ul').replaceChildren(...ways.map(w => { const li = document.createElement('li'); li.append(w.label + ': '); if (w.url) { const l = document.createElement('a'); l.href = w.url; l.rel = 'noopener'; l.textContent = new URL(w.url).host; li.append(l); } else { const k = document.createElement('code'); k.textContent = w.address; li.append(k); } return li; })); box.hidden = false; }
  const s = document.querySelector('[data-status]');
  s.textContent = play && link ? '' : play ? 'Still in development. Not on sale yet.' : link === free && free ? 'Early version for Windows 10 and 11, free until 31 December 2026. Test play is not open yet.' : link ? 'Early version for Windows 10 and 11, on sale now. Test play is not open yet.' : s.textContent;
  s.hidden = !s.textContent;
}).catch(() => {});
}
