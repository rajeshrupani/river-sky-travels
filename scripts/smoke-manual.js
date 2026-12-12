'use strict';

const base = 'http://localhost:8787';

async function form(path, fields, headers = {}) {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    body: new URLSearchParams(fields).toString(),
    redirect: 'manual',
  });
}

(async () => {
  const ref = 'RS8B4R6T';
  const manual = await form('/pay/manual', {
    ref, method: 'upi', reference: 'TESTUTR123456', amount: '51200', note: 'manual test',
  });
  if (manual.status !== 303) throw new Error(`manual status ${manual.status}`);

  const login = await form('/admin/login', { password: 'change-me-now' });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const list = await fetch(`${base}/admin/payments`, { headers: { Cookie: cookie } });
  const html = await list.text();
  const section = html.split(ref).slice(1).join(ref);
  const match = section.match(/\/admin\/payment\/(pay_[^/]+)\/verify/);
  if (!match) throw new Error('verification button not found');
  const verify = await form(`/admin/payment/${match[1]}/verify`, {}, { Cookie: cookie });
  if (verify.status !== 303) throw new Error(`verify status ${verify.status}`);
  const detail = await fetch(`${base}/admin/bookings/${ref}`, { headers: { Cookie: cookie } });
  const detailHtml = await detail.text();
  if (!detailHtml.includes('Confirmed')) throw new Error('booking not confirmed');
  const ticket = await fetch(`${base}/ticket?ref=${ref}`);
  if (!ticket.ok) throw new Error('ticket failed');
  console.log('PASS manual payment verification', ref);
})().catch((error) => {
  console.error('FAIL', error.message);
  process.exitCode = 1;
});
