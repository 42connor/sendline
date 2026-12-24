// Draws the skin packs from shop.json: the grid on the front page and the store page, and the stage on the store page.
//
// To add a pack: one more entry in "packs" (its key must match the game and never change) and its pictures,
// for each view shop/KEY-VIEW.webp, KEY-VIEW-s.webp (close crop for the tile) and KEY-VIEW-g.webp (only the light of the
// paint, same frame; leave it out for paint that does not shine). "lead" is the view it opens with.
// Whatever has no picture yet is left out. Then run: node list.mjs
// link: the pack's Stripe payment link. Empty means closed. Each pack opens by itself when its link is filled in.
import { cards, open, picture } from './cards.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const loads = src => new Promise(done => { const i = new Image(); i.onload = () => done(true); i.onerror = () => done(false); i.src = src; });

const stage = async (shop, packs, has) => {
  const tabs = $('[data-tabs]'), thumbs = $('[data-thumbs]'), pic = $('#pic');
  const asked = () => location.hash.slice(1);
  let key = packs.includes(asked()) ? asked() : packs[0], view = shop.packs[key].lead, turn = 0;
  // How wide each name is, in ems, so that it fills its column whatever its length.
  await document.fonts.load('100px Send'); const pen = document.createElement('canvas').getContext('2d'); pen.font = '100px Send';
  const wide = t => (pen.measureText(t).width + 8) / 100;

  const thumb = v => make('button', { type: 'button', onclick: () => { view = v.id; draw(); } }, make('img', { alt: '', width: 560, height: 240, src: picture(key, v.id, true) }), make('span', {}, v.name));

  const draw = async () => {
    const p = shop.packs[key], on = shop.views.find(v => v.id === view), mine = ++turn;
    // The old picture stays until the new one is ready, so nothing blinks.
    const src = picture(key, view), views = shop.views.filter(v => has(picture(key, v.id))), ok = await loads(src); if (mine !== turn) return;
    if (ok) { pic.src = src; const g = src.replace('.webp', '-g.webp'); for (const e of [$('#bloom'), $('#gleam')]) if (!(e.hidden = !has(g))) e.src = g; } pic.alt = `${p.name}: ${on.name.toLowerCase()}`;
    const s = $('#stage').style; s.setProperty('--back', p.back); s.setProperty('--ink', p.ink);
    s.setProperty('--word', Math.max(...p.name.split(' ').map(wide))); s.setProperty('--name', wide(p.name));
    $('#pack').textContent = p.name; $('#line').textContent = p.line; $('#price').textContent = p.price || shop.price;
    $('#buy').replaceChildren(open(p) ? make('a', { className: 'btn', href: p.link, ariaLabel: `Buy the pack: ${p.name}` }, 'Buy the pack') : make('p', { className: 'btn shut' }, 'Opens soon'));
    [...tabs.children].forEach((t, i) => { const me = packs[i] === key; t.ariaSelected = String(me); t.tabIndex = me ? 0 : -1; if (me) $('#show').setAttribute('aria-labelledby', t.id); });
    if (thumbs.dataset.of !== key) { thumbs.dataset.of = key; thumbs.style.setProperty('--n', views.length); thumbs.replaceChildren(...views.map(thumb)); }
    [...thumbs.children].forEach((t, i) => { t.ariaPressed = String(views[i].id === view); });
  };
  const pick = k => { key = k; view = shop.packs[k].lead; history.replaceState(null, '', `#${k}`); return draw(); };

  tabs.replaceChildren(...packs.map(k => { const b = make('button', { type: 'button', id: `tab-${k}`, onclick: () => pick(k) }, shop.packs[k].name); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'show'); return b; }));
  tabs.onkeydown = e => {
    const n = packs.length, i = packs.indexOf(key), to = { ArrowRight: i + 1, ArrowLeft: i + n - 1, Home: 0, End: n - 1 }[e.key]; if (to == null) return;
    e.preventDefault(); pick(packs[to % n]); tabs.children[to % n].focus();
  };
  $('[data-cards]').onclick = e => {
    const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); pick(a.hash.slice(1)); scrollTo(0, 0); tabs.children[packs.indexOf(key)].focus({ preventScroll: true });
  };
  addEventListener('hashchange', () => { if (packs.includes(asked())) pick(asked()); });
  // The gleam and the breathing light: off for people who ask for less motion, and it can be paused.
  const still = document.documentElement.classList, m = $('#motion'); m.hidden = matchMedia('(prefers-reduced-motion:reduce)').matches;
  m.onclick = () => { m.textContent = still.toggle('still') ? 'Play glow' : 'Pause glow'; };
  await draw();
};

const read = f => fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); });
// pictures.json says which pictures exist. A pack or a piece of gear without one is left out.
Promise.all([read('shop.json'), read('shop/pictures.json')]).then(([shop, list]) => {
  const has = f => list.includes(f);
  $$('[data-cards]').forEach(e => { e.innerHTML = cards(shop, has); });
  $$('[data-shut]').forEach(e => { e.hidden = Object.values(shop.packs).some(open); });
  return $('#stage') && stage(shop, Object.keys(shop.packs).filter(k => has(picture(k, shop.packs[k].lead))), has);
}).catch(() => document.documentElement.classList.remove('js')); // the list written into the page stays
