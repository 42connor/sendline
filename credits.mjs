// Writes the music and sound lists into credits.html, and their counts into index.html.
//   node credits.mjs PATH/TO/docs/credits/sound.md CLOSED-PLACES CLOSED-USES
// The last two are comma lists: the places that are closed (as sound.md spells them before a colon), and words that
// mark a use belonging to a closed sport. They are given on the command line so that this site never names them.
// Music comes from music.json (copied from CREDITS.md and SOURCE.md on the game repo's branch pc-music).
// Recordings come from the game repo's own docs/credits/sound.md; nothing is typed in by hand.
// Only what the Alps, the Arctic and the effects use is listed: uses in closed places and closed sports are left out,
// and a recording with no other use is left out with them.
import { readFileSync, writeFileSync } from 'node:fs';
const at = f => new URL(f, import.meta.url), safe = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const [src, places, words] = process.argv.slice(2); if (!src || !places || !words) { console.error('Say where sound.md is, then the closed places, then the words of closed uses.'); process.exit(1); }
const md = readFileSync(src, 'utf8'), music = JSON.parse(readFileSync(at('music.json'), 'utf8'));
const list = t => t.split(',').map(s => s.trim()).filter(Boolean).join('|');
const CLOSED = new RegExp(`^(${list(places)})$`, 'i'), GONE = new RegExp(list(words), 'i');
// "Alps: drums; effects: wind, some closed use" -> the parts that are still in the game
const uses = t => t.split(';').map(p => p.trim()).map(p => { const [where, ...rest] = p.split(':'); if (CLOSED.test(where.trim())) return ''; const what = rest.join(':').split(',').map(s => s.trim()).filter(s => s && !GONE.test(s)); return what.length ? `${where.trim()}: ${what.join(', ')}` : ''; }).filter(Boolean).join('; ');
const rows = part => part.split('\n').filter(l => l.startsWith('|') && !/^\|\s*-/.test(l)).slice(1).map(l => l.slice(1, -1).split('|').map(c => c.trim()));
const [first, second = ''] = md.split('## Played instruments');
const rec = rows(first).map(([name, by, page, licence, date, became]) => ({ name, by, page: (page.match(/\((.*)\)/) || [])[1], licence, date, became: uses(became) })).filter(r => r.became);
const ins = rows(second).map(([name, files, became]) => ({ name, n: files.split(',').length, became: uses(became) })).filter(r => r.became);
if (!rec.length || !ins.length) { console.error('STOPPED: the tables in sound.md were not found.'); process.exit(1); }
const bad = [...rec.map(r => Object.values(r).join(' ')), ...ins.map(r => Object.values(r).join(' '))].filter(t => new RegExp(`${list(places)}|${list(words)}`, 'i').test(t));
if (bad.length) { console.error('STOPPED, a closed place or sport is named:\n' + bad.join('\n')); process.exit(1); }
const td = (l, v) => `<td data-l="${l}">${v}</td>`;
const blocks = {
  music: music.tracks.map(t => `<tr><td>${safe(t.title)}${t.mix ? ` <span class="soft">(${safe(t.mix)})</span>` : ''}</td>${td('By', safe(t.author))}${td('Published', safe(t.date))}${td('Length', safe(t.length))}${td('Licence', `<a href="${safe(t.licence_url)}">${safe(t.licence)}</a>`)}${td('Source', `<a href="${safe(t.page)}">scottbuckley.com.au</a>`)}</tr>`),
  lines: music.tracks.map(t => `<li>${safe(t.credit)}</li>`),
  recordings: rec.map(r => `<tr><td>${safe(r.name)}</td>${td('By', safe(r.by))}${td('Date', safe(r.date))}${td('Licence', safe(r.licence))}${td('Source', `<a href="${safe(r.page)}">${safe(new URL(r.page).hostname.replace('www.', ''))}</a>`)}${td('Used for', safe(r.became))}</tr>`),
  instruments: ins.map(r => `<tr><td>${safe(r.name)}</td>${td('Samples', r.n)}${td('Used for', safe(r.became))}</tr>`),
};
const counts = { tracks: music.tracks.length, recordings: rec.length, instruments: ins.length };
const fill = (page, name, html) => { const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`); if (!re.test(page)) throw new Error(`no place for ${name}`); return page.replace(re, (_, a, b) => `${a}\n${html}\n${b}`); };
let page = readFileSync(at('credits.html'), 'utf8');
for (const [k, v] of Object.entries(blocks)) page = fill(page, k, v.join('\n'));
const count = p => p.replace(/(<span data-count="(\w+)">)[^<]*/g, (_, a, k) => a + counts[k]);
writeFileSync(at('credits.html'), count(page));
writeFileSync(at('index.html'), count(readFileSync(at('index.html'), 'utf8')));
console.log(counts, 'late dates (2021 or after):', rec.filter(r => /^20(2[1-9]|[3-9]\d)/.test(r.date)).map(r => `${r.date} ${r.name}`));
