// Fills the blanks in legal.html from legal.json, and lists the ones still empty.
// The draft notes go away only when "approved" is true and no blank is left.
{
const NAMES = {
  seller: 'Your legal name or registered business name', abn: 'Your Australian Business Number', email: 'A contact email you check, made for the game',
  post: 'A postal address, needed for EU and UK sales', phone: 'A phone number, needed for EU and UK sales', state: 'Your state or territory',
  host: 'The company that hosts this website', date: 'The day you publish', reply_days: 'How many business days you take to reply about a refund',
};
const list = v => {
  document.getElementById('blanks').replaceChildren(...Object.entries(NAMES).filter(([k]) => !v[k]).map(([, t]) => Object.assign(document.createElement('li'), { textContent: t })));
  document.querySelectorAll('[data-blank]').forEach(m => { const t = v[m.dataset.blank]; if (t) m.replaceWith(String(t)); });
  const done = v.approved === true && Object.keys(NAMES).every(k => v[k]);
  document.querySelectorAll('[data-draft]').forEach(e => e.hidden = done);
};
fetch('legal.json').then(r => r.json()).then(list).catch(() => list({}));
}
