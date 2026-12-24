// Draws the skin packs from shop.json, on the front page ([data-tiles]) and the store page ([data-packs]).
//
// To add a pack: one more entry in "packs". Its key must match the game and never change.
// To add gear to every pack: one more line in "gear". A pack can carry its own "gear" or "price" instead.
// image, image_tall: real in-game pictures, wide and upright. While empty, a plain colour stands in and says so.
// link: the pack's Stripe payment link. Empty means closed. Each pack opens by itself when its link is filled in.
{
const $$ = q => [...document.querySelectorAll(q)];
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
const attr = (e, o) => { for (const k in o) if (o[k] !== '') e.setAttribute(k, o[k]); return e; };
// The Sendline font has no dollar sign, so the price draws one from its own S (see .usd).
const money = p => { const e = attr(el('span'), { role: 'img', 'aria-label': p }); p.split('$').forEach((t, i) => { if (i) e.append(el('span', 'usd', 'S')); e.append(t); }); return e; };
const open = p => /^https:\/\/buy\.stripe\.com\/\S+$/.test(p.link || '');
const picture = (p, alt) => {
  if (!p.image) return null;
  const tall = p.image_tall && attr(el('source'), { media: '(max-aspect-ratio:1/1)', srcset: p.image_tall });
  const img = attr(el('img'), { loading: 'lazy', width: 1920, height: 1080 }); img.alt = alt; img.src = p.image;
  return el('picture', '', tall || null, img);
};
const film = (p, alt) => { const f = el('div', 'film', picture(p, alt)); f.style.background = p.colour; return f; };

const section = ([key, p], shop) => {
  const wait = !p.image;
  const shot = el('div', wait ? 'shot soon' : 'shot', film(p, p.alt || ''),
    wait ? el('p', 'plate', 'Picture to come') : null,
    el('div', 'band', attr(el('h2', '', p.name), { id: `${key}-name` }), el('div', 'tag', el('p', '', p.line))));
  const list = el('ul', 'gear', ...(p.gear || shop.gear).map(g => el('li', '', el('h3', '', g.name), el('p', '', g.what))));
  const buy = open(p)
    ? attr(el('a', 'btn blue big', 'Buy the pack'), { href: p.link, 'aria-label': `Buy the pack: ${p.name}, ${p.price || shop.price}` })
    : el('p', 'btn big shut', 'Opens soon');
  const pay = el('div', 'pay', el('p', 'cost', money(p.price || shop.price)), buy);
  return attr(el('section', 'pack', shot, el('div', 'kit', list, pay)), { id: key, 'aria-labelledby': `${key}-name` });
};
const tile = ([key, p]) => { const a = el('a', 'tile', film(p, ''), el('span', 'name', p.name)); a.href = `store.html#${key}`; return a; };

fetch('shop.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(shop => {
  const packs = Object.entries(shop.packs), any = packs.some(([, p]) => open(p));
  $$('[data-tiles]').forEach(e => e.replaceChildren(...packs.map(tile)));
  $$('[data-packs]').forEach(e => { e.style.setProperty('--long', Math.max(9, ...packs.map(([, p]) => p.name.length))); e.replaceChildren(...packs.map(p => section(p, shop))); });
  $$('[data-shut]').forEach(e => e.hidden = any);
  // The packs arrive after the page, so a link to one of them has to be followed again.
  const to = $$('[data-packs]').length && document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView();
}).catch(() => $$('[data-packs]').forEach(e => e.replaceChildren(el('p', 'lost', 'The packs did not load. Check your connection and reload the page.'))));
}
