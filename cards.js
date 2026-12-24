// The grid of packs, as HTML. store.js draws it in the browser, and list.mjs writes the same thing into the pages
// for people without JavaScript.
const safe = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
export const picture = (key, view, small) => `shop/${key}-${view}${small ? '-s' : ''}.webp`;
export const open = p => /^https:\/\/buy\.stripe\.com\/\S+$/.test(p.link || '');
// Every card leads with a different piece of gear, the pack's "lead". A pack whose picture is missing is left out.
export const cards = (shop, has = () => true) => Object.entries(shop.packs).filter(([key, p]) => has(picture(key, p.lead))).map(([key, p]) => `
    <li style="--back:${safe(p.back)};--ink:${safe(p.ink)}"><a href="store.html#${safe(key)}">
      <img src="${picture(safe(key), safe(p.lead))}" width="1200" height="1200" loading="lazy" alt="${safe(p.name)}: ${safe(shop.views.find(v => v.id === p.lead).name.toLowerCase())}">
      <h3>${safe(p.name)}</h3>
      <p class="what">${safe(p.line)}</p>
      <p class="price">${safe(p.price || shop.price)} <span>${open(p) ? 'On sale' : 'Opens soon'}</span></p>
    </a></li>`).join('') + '\n  ';
