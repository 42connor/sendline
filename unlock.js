// The page Stripe sends a skin buyer back to: unlock.html?session_id=cs_...
// It reads delivery_url, delivery_url_test and support_contact from config.json, asks the Worker at /skin-claim, and shows the code.
{
const $ = id => document.getElementById(id);
const order = new URLSearchParams(location.search).get('session_id') || '';
const HEAD = {
  pending: 'Nearly there', not_paid: 'Not paid', refunded: 'Refunded', disputed: 'On hold', wrong_product: 'Wrong order',
  not_found: 'No order here', bad_session: 'No order here', rate_limited: 'Slow down', offline: 'No signal', shop_closed: 'Shop closed',
};
const CLOSED = { code: 'shop_closed', message: 'The skin shop is not open yet. If you have paid, your order is safe.' };
const wait = s => new Promise(r => setTimeout(r, s * 1000));
let cfg, code = '', busy = false;

const show = (state, head, say, button) => {
  document.body.dataset.state = state; $('head').textContent = head; $('say').textContent = say;
  $('go').hidden = !button; $('go').textContent = button; $('box').hidden = state !== 'ok';
};
const config = async () => {
  if (cfg) return cfg;
  const r = await fetch('config.json');
  if (!r.ok) throw new Error('no config');
  return cfg = await r.json();
};
const ask = async () => {
  const c = await config(), base = order.startsWith('cs_test_') ? c.delivery_url_test : c.delivery_url;
  if (!base) return CLOSED;
  const r = await fetch(`${base.replace(/\/$/, '')}/skin-claim?session_id=${encodeURIComponent(order)}`, { signal: AbortSignal.timeout(15000) });
  return r.json();
};
// Tries a few times by itself, for a payment that is a moment behind the redirect, then leaves it to the button.
async function claim() {
  if (busy) return;
  busy = true; code = '';
  let a;
  for (const pause of [0, 2, 4, 8]) {
    if (pause) await wait(pause);
    show('wait', 'One second', a?.message || 'Checking your order with Stripe.', '');
    try { a = await ask(); } catch { a = { code: 'offline', retry: true, message: 'Could not reach the shop. Check your connection. Your order is safe.' }; }
    if (a.ok || !a.retry || a.code === 'rate_limited') break;
  }
  busy = false;
  if (!a.ok) return show('no', HEAD[a.code] || 'Not yet', a.message || 'Something went wrong. Your order is safe.', a.retry || a.code === 'shop_closed' ? 'Try again' : '');
  code = a.unlock;
  show('ok', "It's yours", `${a.name} is paid for. Copy the code and paste it into the shop in the game.`, 'Copy code');
  $('code').value = code;
  $('code').style.height = 'auto'; $('code').style.height = `${$('code').scrollHeight}px`;
}
async function copy() {
  $('code').focus(); $('code').select();
  let done = false;
  try { await navigator.clipboard.writeText(code); done = true; } catch { try { done = document.execCommand('copy'); } catch { } }
  $('go').textContent = done ? 'Copied' : 'Press Ctrl or Cmd C';
  if (done) setTimeout(() => { if (code) $('go').textContent = 'Copy code'; }, 2500);
}
$('go').onclick = () => code ? copy() : claim();
addEventListener('resize', () => { if (code) { $('code').style.height = 'auto'; $('code').style.height = `${$('code').scrollHeight}px`; } });

if (order) { $('ref').textContent = order; $('refline').hidden = false; claim(); }
else show('no', 'No order here', 'This page opens from the link you get after paying. If you have paid, open that link again.', '');

config().then(c => {
  const to = c.support_contact || '';
  if (!to) return;
  const a = Object.assign(document.createElement('a'), { textContent: to, href: to.includes('@') && !/^https?:/.test(to) ? `mailto:${to}` : to });
  if (/^(mailto|https?):/.test(a.href)) $('contact').replaceChildren('Write to ', a, '.');
}).catch(() => {});
}
