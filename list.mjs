// After a change to shop.json or new pictures in shop/, run: node list.mjs
// It stops with an error, and writes nothing, when two packs use the same picture or a picture belongs to no pack.
// Otherwise it writes shop/pictures.json, the packs into store.html, and the names of all packs into index.html, so both pages also work without JavaScript.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cards } from './cards.js';
const at = f => new URL(f, import.meta.url), shop = JSON.parse(readFileSync(at('shop.json'), 'utf8'));
const list = readdirSync(at('shop')).filter(f => f.endsWith('.webp') && !f.endsWith('-s.webp')).sort().map(f => `shop/${f}`);
// Every pack shows its own paint: a stand-in picture from another pack must never reach the page.
const seen = new Map(), wrong = [];
for (const f of readdirSync(at('shop')).filter(f => f.endsWith('.webp'))) {
  const pack = f.split('-')[0], hash = createHash('sha256').update(readFileSync(at(`shop/${f}`))).digest('hex'), other = seen.get(hash);
  if (!shop.packs[pack]) wrong.push(`${f}: no pack has the key "${pack}"`);
  if (other) wrong.push(`${f} is the same picture as ${other}`); else seen.set(hash, f);
}
if (wrong.length) { console.error('STOPPED, nothing written:\n' + wrong.join('\n')); process.exit(1); }
writeFileSync(at('shop/pictures.json'), JSON.stringify(list, null, 1) + '\n');
// The front page names every pack, with or without a picture.
const safe = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const names = Object.values(shop.packs).map(p => `\n      <li><b>${safe(p.name)}</b> <span>${safe(p.line)}</span></li>`).join('') + '\n    ';
writeFileSync(at('index.html'), readFileSync(at('index.html'), 'utf8').replace(/(<ul class="packs" data-packs>)[\s\S]*?(<\/ul>)/, (_, a, b) => a + names + b));
for (const f of ['store.html', 'index.html']) {
  const page = readFileSync(at(f), 'utf8');
  writeFileSync(at(f), page.replace(/(<ul class="cards" data-cards>)[\s\S]*?(<\/ul>)/, (_, a, b) => a + cards(shop, f => list.includes(f)) + b));
}
