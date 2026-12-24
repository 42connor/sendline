// After a change to shop.json or new pictures in shop/, run: node list.mjs
// It writes shop/pictures.json, and the packs into store.html and index.html, so both pages also work without JavaScript.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cards } from './cards.js';
const at = f => new URL(f, import.meta.url), shop = JSON.parse(readFileSync(at('shop.json'), 'utf8'));
const list = readdirSync(at('shop')).filter(f => f.endsWith('.webp') && !f.endsWith('-s.webp')).sort().map(f => `shop/${f}`);
writeFileSync(at('shop/pictures.json'), JSON.stringify(list, null, 1) + '\n');
for (const f of ['store.html', 'index.html']) {
  const page = readFileSync(at(f), 'utf8');
  writeFileSync(at(f), page.replace(/(<ul class="cards" data-cards>)[\s\S]*?(<\/ul>)/, (_, a, b) => a + cards(shop, f => list.includes(f)) + b));
}
