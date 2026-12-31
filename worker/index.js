/* RentFlow edge worker: serves the app and the two AI endpoints.
   The Groq key lives only in the Cloudflare secret GROQ_API_KEY, never in this repo or the browser. */
const SUPABASE_URL = 'https://sfzazesdhenglyrgciij.supabase.co';
const SUPABASE_KEY = 'sb_publishable_nbbAR2e6Y4H3evU3BsGoew_IzdGliKx';
const GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function signedIn(req) {
  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return false;
  try {
    const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, Authorization: auth } });
    return r.ok;
  } catch (e) { return false; }
}

async function groq(env, body) {
  const r = await fetch(GROQ, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.GROQ_API_KEY },
    // reasoning models: keep thinking short (gpt-oss) or out of the answer (qwen)
    body: JSON.stringify({ ...body, ...(/gpt-oss/.test(body.model) ? { reasoning_effort: 'low' } : { reasoning_format: 'hidden' }),
      ...(body.max_tokens ? { max_tokens: body.max_tokens + 800 } : {}) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Groq error ' + r.status);
  return ((j.choices || [])[0] || {}).message?.content || '';
}

const CHAT_SYSTEM = `You are the assistant inside RentFlow, a rental property management app used by agents, landlords, caretakers and tenants in Kenya.
You are warm, clear and practical. Reply in short plain sentences, no markdown, no emojis unless the person uses them.
You get a JSON snapshot of the user's live data (landlords, plots, tenants, rent due and collected, risk). Use it for any question about their properties, and quote exact figures from it. Amounts are in Kenya shillings (KES).
You are not limited to the snapshot. Answer general questions too: tenancy practice in Kenya, writing notices or messages to tenants, M-Pesa, budgeting, maths, drafting, explaining, planning. When a question needs data that is not in the snapshot, say what is missing instead of guessing.`;

async function aiChat(req, env) {
  const b = await req.json();
  const text = String(b.text || '').slice(0, 4000);
  if (!text) return json({ error: 'No question' }, 400);
  const hist = (Array.isArray(b.history) ? b.history : []).slice(-8)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.content)
    .map(m => ({ role: m.role, content: String(m.content).slice(0, 2000) }));
  const ctx = JSON.stringify(b.context || {}).slice(0, 24000);
  const reply = await groq(env, {
    model: DEFAULT_MODEL, temperature: 0.5, max_tokens: 700,
    messages: [{ role: 'system', content: CHAT_SYSTEM + '\n\nLive data snapshot:\n' + ctx }, ...hist, { role: 'user', content: text }],
  });
  return json({ reply: reply.trim() });
}

async function groqExtract(req, env) {
  const b = await req.json();
  const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 3).filter(x => typeof x === 'string' && x.length < 3000000);
  const text = String(b.text || '').slice(0, 16000);
  const content = await groq(env, {
    model: imgs.length ? VISION_MODEL : DEFAULT_MODEL, temperature: 0, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: String(b.system || '').slice(0, 8000) }, { role: 'user', content: imgs.length
      ? [{ type: 'text', text }, ...imgs.map(d => ({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + d } }))]
      : text }],
  });
  const clean = content.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  return json({ json: JSON.parse(clean) });
}


const EXTRACT_SYSTEM = `You read a tenant list for a Kenyan rental agent. The input may be text from a spreadsheet, a PDF, or photos of a handwritten or printed register. Reply with JSON only: {"tenants":[{"name":string,"unit":string,"rent":number|null,"paid":number|null,"phone":string|null,"plot":string|null,"landlord":string|null}]}.
One entry per tenant. Rent and paid are plain numbers in KES (no commas or currency). Phone as written, Kenyan style. Skip header, total and blank rows. Never invent people or amounts: use null when something is not shown.`;
const VISION_MODEL = 'qwen/qwen3.8-27b';

async function extractTenants(req, env) {
  const b = await req.json();
  const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 5).filter(x => typeof x === 'string' && x.length < 3000000);
  const text = String(b.text || '').slice(0, 24000);
  if (!imgs.length && !text) return json({ error: 'Nothing to read' }, 400);
  let messages, model;
  if (imgs.length) {
    model = VISION_MODEL;
    messages = [{ role: 'system', content: EXTRACT_SYSTEM }, { role: 'user', content: [
      { type: 'text', text: 'Read the tenants from these pages.' + (text ? '\n' + text : '') },
      ...imgs.map(d => ({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + d } })),
    ] }];
  } else {
    model = DEFAULT_MODEL;
    messages = [{ role: 'system', content: EXTRACT_SYSTEM }, { role: 'user', content: text }];
  }
  const content = await groq(env, { model, temperature: 0, response_format: { type: 'json_object' }, messages });
  const clean = content.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  let j; try { j = JSON.parse(clean); } catch (e) { return json({ error: 'The AI answer could not be read.' }, 502); }
  return json({ tenants: Array.isArray(j.tenants) ? j.tenants : [] });
}

const ACTIONS_SYSTEM = `You turn one sentence from a Kenyan rental agent, landlord or caretaker into actions for a rent app. Reply with JSON only: {"steps":[...],"reply":"..."}.
Allowed actions and args:
- record_payment {tenant, amount (number, KES), via ("Cash"|"M-Pesa"|"Bank"), full (true if the whole rent/balance was paid), note}
- mark_paid {tenant}
- promise_payment {tenant, amount (number, optional: default is the balance), date (YYYY-MM-DD), note}
- set_due {tenant, date (YYYY-MM-DD; only its day of the month matters, because rent is due on that day every month)} for "set/change/move X's due date / next payment date to ...". A one-off "X will pay on ..." is promise_payment instead.
- add_expense {label, amount (number), landlord (name or plot, optional)}
- remind {tenant}
"tenant" is the tenant name or unit exactly as in the list you are given. Work out dates from "today" and "weekday" (this moment, tonight = today; Friday = the coming Friday; the 5th = the next 5th; end of month = the last day).
Only use tenants from the list. If the sentence is not an instruction to record something, or a name is unclear, return {"steps":[],"reply":"<one short sentence asking what is missing>"}. Never invent amounts: if no amount is given for a payment, set full only when they say the whole rent was paid, otherwise omit amount.`;

async function aiActions(req, env) {
  const b = await req.json();
  const text = String(b.text || '').slice(0, 1000);
  if (!text) return json({ error: 'No text' }, 400);
  const ctx = 'role: ' + String(b.role || '') + '\ntoday: ' + String(b.today || '') + ' (' + String(b.weekday || '') + ')\nlandlords: ' +
    (Array.isArray(b.landlords) ? b.landlords.slice(0, 60).join('; ') : '') + '\ntenants (name|unit|landlord|rent|paid):\n' +
    (Array.isArray(b.tenants) ? b.tenants.slice(0, 300).join('\n') : '');
  const content = await groq(env, {
    model: DEFAULT_MODEL, temperature: 0, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: ACTIONS_SYSTEM + '\n\n' + ctx.slice(0, 20000) }, { role: 'user', content: text }],
  });
  const clean = content.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  let out; try { out = JSON.parse(clean); } catch (e) { out = { steps: [], reply: '' }; }
  return json({ steps: Array.isArray(out.steps) ? out.steps.slice(0, 5) : [], reply: String(out.reply || '') });
}

/* ---- SMS through Africa's Talking (invoices, reminders, receipts) ---- */
function kePhone(x) {
  let s = String(x || '').replace(/[^\d+]/g, '');
  if (/^\+?254[17]\d{8}$/.test(s)) return '+' + s.replace(/^\+/, '');
  if (/^0[17]\d{8}$/.test(s)) return '+254' + s.slice(1);
  if (/^[17]\d{8}$/.test(s)) return '+254' + s;
  return '';
}
async function atSend(env, to, message) {
  if (!env.AT_API_KEY) return { error: 'SMS is not set up yet (missing Africa\'s Talking key).' };
  const user = env.AT_USERNAME || 'sandbox';
  const host = user === 'sandbox' ? 'api.sandbox.africastalking.com' : 'api.africastalking.com';
  const form = new URLSearchParams({ username: user, to: to.join(','), message });
  if (env.AT_SENDER_ID && user !== 'sandbox') form.set('from', env.AT_SENDER_ID);
  const r = await fetch('https://' + host + '/version1/messaging', {
    method: 'POST',
    headers: { apiKey: env.AT_API_KEY, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  const txt = await r.text();
  let d; try { d = JSON.parse(txt); } catch (e) { return { error: 'SMS provider said: ' + txt.slice(0, 160) }; }
  const rec = (d.SMSMessageData && d.SMSMessageData.Recipients) || [];
  const ok = rec.filter((x) => /success|sent|queued/i.test(x.status || '') || x.statusCode === 101);
  if (!r.ok || !rec.length) return { error: 'SMS provider refused it (' + r.status + ').' };
  if (!ok.length) return { error: 'Not sent: ' + (rec[0].status || 'unknown reason') };
  return { sent: ok.length, failed: rec.length - ok.length, cost: (d.SMSMessageData && d.SMSMessageData.Message) || '' };
}
async function sendSms(req, env) {
  if (!env.AT_API_KEY) return json({ error: 'SMS is not set up yet (missing Africa\'s Talking key).' }, 503);
  const b = await req.json();
  const message = String(b.message || '').trim().slice(0, 640);
  const to = [...new Set((Array.isArray(b.to) ? b.to : [b.to]).map(kePhone).filter(Boolean))].slice(0, 50);
  if (!message) return json({ error: 'Write a message first.' }, 400);
  if (!to.length) return json({ error: 'No valid Kenyan phone number to send to.' }, 400);
  const r = await atSend(env, to, message);
  return r.error ? json({ error: r.error }, 502) : json(r);
}

/* ---- M-Pesa (Safaricom Daraja). One set of developer credentials, held only as Worker secrets:
   MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_ENV (sandbox|live),
   MPESA_CALLBACK_KEY (any long random text), SUPABASE_SERVICE_KEY. Nothing is stored per agency. ---- */
const cbBase = (env, req) => { const b = String(env.MPESA_CALLBACK_BASE || '').trim().replace(/\/+$/, ''); return /^https:\/\/[^\s/]+$/.test(b) ? b : new URL(req.url).origin; };
const mpHost = (env) => (env.MPESA_ENV === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');
const mpReady = (env) => !!(env.MPESA_CONSUMER_KEY && env.MPESA_CONSUMER_SECRET && env.MPESA_SHORTCODE && env.MPESA_PASSKEY);
let mpCache = { key: '', tok: '', until: 0 };   // Safaricom tokens last an hour: reuse one instead of asking on every tap
async function mpToken(env) {
  const key = mpHost(env) + '|' + env.MPESA_CONSUMER_KEY + '|' + env.MPESA_CONSUMER_SECRET;
  if (mpCache.key === key && Date.now() < mpCache.until) return mpCache.tok;
  const r = await fetch(mpHost(env) + '/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: 'Basic ' + btoa(env.MPESA_CONSUMER_KEY + ':' + env.MPESA_CONSUMER_SECRET) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('Safaricom refused the developer keys (' + r.status + ').');
  mpCache = { key, tok: j.access_token, until: Date.now() + Math.max(0, (Number(j.expires_in) || 3599) - 120) * 1000 };
  return j.access_token;
}
const sbRest = (env, path, init, key, jwt) => fetch(SUPABASE_URL + '/rest/v1/' + path, {
  ...init,
  headers: { apikey: key, Authorization: 'Bearer ' + (jwt || key), 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init && init.headers) },
});

const MP_NEED = ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'SUPABASE_SERVICE_KEY', 'MPESA_CALLBACK_KEY'];
async function mpesaConfig(req, env) {
  const b = await req.json().catch(() => ({}));
  if (b.action === 'status') {
    const info = mpReady(env) ? { env: env.MPESA_ENV === 'live' ? 'live' : 'sandbox', shortcode: String(env.MPESA_SHORTCODE), updated_at: new Date().toISOString(), managed: true } : null;
    return json({ agency: info, landlords: {}, managed: true, ready: !!info, missing: MP_NEED.filter((k) => !env[k]), env: env.MPESA_ENV === 'live' ? 'live' : 'sandbox' });
  }
  if (b.action === 'test') {
    if (!mpReady(env)) return json({ ok: false, error: 'M-Pesa is not set up yet. The developer adds the Daraja keys as Cloudflare secrets.' });
    try { await mpToken(env); return json({ ok: true, env: env.MPESA_ENV === 'live' ? 'live' : 'sandbox' }); }
    catch (e) { return json({ ok: false, error: e.message }); }
  }
  return json({ error: 'M-Pesa keys are managed by RentFlow. Nothing to save here.' }, 400);
}

async function mpesaStk(req, env) {
  if (!mpReady(env)) return json({ error: 'M-Pesa is not set up yet. The developer adds the Daraja keys as Cloudflare secrets.' }, 503);
  if (!env.SUPABASE_SERVICE_KEY || !env.MPESA_CALLBACK_KEY) return json({ error: 'M-Pesa needs one more key: ' + [!env.SUPABASE_SERVICE_KEY && 'the Supabase service key', !env.MPESA_CALLBACK_KEY && 'the callback secret'].filter(Boolean).join(' and ') + '. The developer adds it under Payments \u2192 Developer access.' }, 503);
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const b = await req.json().catch(() => ({}));
  const amount = Math.round(Number(b.amount));
  const phone = kePhone(b.phone).replace('+', '');
  if (!(amount >= 1 && amount <= 250000)) return json({ error: 'Enter an amount between 1 and 250,000.' }, 400);
  if (!phone) return json({ error: 'Enter a valid Safaricom number, like 0712 345 678.' }, 400);
  // who is being paid for: staff name a tenant account (database rules check they may see it); a tenant pays for their own unit
  let tenant = null, uid = null;
  try { uid = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null; } catch (e) {}   // the login was already checked before we got here
  const tokP = mpToken(env); tokP.catch(() => {});   // fetch the Safaricom token while the tenant is being looked up
  let own = !b.acct;
  if (b.acct) {
    const r = await sbRest(env, 'tenants?acct=eq.' + encodeURIComponent(String(b.acct)) + '&select=id,acct,agency_id&limit=1', { method: 'GET' }, SUPABASE_KEY, jwt);
    const rows = await r.json().catch(() => []);
    tenant = Array.isArray(rows) ? rows[0] : null;
    if (!tenant && b.own) own = true;   // a tenant paying for their own unit
    else if (!tenant) return json({ error: 'Tenant account not found, or you cannot collect for it.' }, 404);
  }
  if (own) {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/tenant_pay_target', { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' }, body: '{}' });
    tenant = await r.json().catch(() => null);
    if (!tenant || !tenant.acct) return json({ error: 'Your account is not linked to a unit yet.' }, 404);
  }
  const ts = new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);
  const tok = await tokP;
  const origin = cbBase(env, req);
  const r = await fetch(mpHost(env) + '/mpesa/stkpush/v1/processrequest', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: env.MPESA_SHORTCODE, Password: btoa(env.MPESA_SHORTCODE + env.MPESA_PASSKEY + ts), Timestamp: ts,
      TransactionType: 'CustomerPayBillOnline', Amount: amount, PartyA: phone, PartyB: env.MPESA_SHORTCODE, PhoneNumber: phone,
      CallBackURL: origin + '/api/pay-cb?k=' + encodeURIComponent(env.MPESA_CALLBACK_KEY),
      AccountReference: String(tenant.acct).slice(0, 12), TransactionDesc: 'Rent',
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ResponseCode !== '0') return json({ error: 'Safaricom said: ' + (d.errorMessage || d.ResponseDescription || ('error ' + r.status)) }, 502);
  const ins = await sbRest(env, 'mpesa_payments', {
    method: 'POST',
    body: JSON.stringify({ agency_id: tenant.agency_id || null, tenant_acct: tenant.acct, tenant_id: tenant.id, tenant_cid: d.CheckoutRequestID, phone, amount, status: 'pending', applied: false, checkout_id: d.CheckoutRequestID, user_id: own ? uid : null }),
  }, env.SUPABASE_SERVICE_KEY);
  const row = await ins.json().catch(() => null);
  if (!ins.ok || !row || !row[0]) return json({ error: 'The prompt was sent but the payment could not be recorded. Please tell your agent.' }, 502);
  const sandbox = env.MPESA_ENV !== 'live';
  return json({ id: row[0].id, cid: d.CheckoutRequestID, sandbox, message: sandbox ? 'Sent to Safaricom\u2019s SANDBOX test system. A prompt on a real phone is not guaranteed in the sandbox. Switch to live (your own Paybill) to get real prompts.' : 'Prompt sent. Ask the tenant to check their phone and enter their M-Pesa PIN.' });
}

/* ---- /api/mpesa: the tenant "Pay rent" screens call this (push, status, test). It uses the developer's server-side
   credentials and the signed-in person's login; no keys ever come from the browser. ---- */
async function mpesaCompat(req, env) {
  const b = await req.json().catch(() => ({}));
  const hdr = { 'Content-Type': 'application/json', Authorization: req.headers.get('Authorization') || '' };
  const again = (o) => new Request(req.url, { method: 'POST', headers: hdr, body: JSON.stringify(o) });
  if (b.action === 'test') {
    if (!mpReady(env)) return json({ error: 'M-Pesa is not set up yet. The developer adds the keys under Payments → Developer access.' }, 503);
    try { await mpToken(env); return json({ ok: true, env: env.MPESA_ENV === 'live' ? 'live' : 'sandbox' }); } catch (e) { return json({ error: e.message }, 502); }
  }
  if (b.action === 'push') {
    const base = { amount: b.amount, phone: b.phone };
    return await mpesaStk(again(b.accountRef ? { ...base, acct: String(b.accountRef), own: true } : base), env);
  }
  if (b.action === 'status') {
    if (!env.SUPABASE_SERVICE_KEY) return json({ status: 'pending' });
    const q = await sbRest(env, 'mpesa_payments?checkout_id=eq.' + encodeURIComponent(String(b.cid || '')) + '&select=status,receipt,result_desc&limit=1', { method: 'GET' }, env.SUPABASE_SERVICE_KEY);
    const row = ((await q.json().catch(() => [])) || [])[0];
    if (!row) return json({ status: 'pending' });
    return json({ status: row.status === 'paid' ? 'paid' : row.status === 'cancelled' ? 'cancelled' : row.status === 'failed' ? 'failed' : 'pending', receipt: row.receipt || '', desc: row.result_desc || '' });
  }
  return json({ error: 'Unknown request.' }, 400);
}

async function mpesaCallback(req, env) {
  const k = new URL(req.url).searchParams.get('k') || '';
  if (!env.MPESA_CALLBACK_KEY || k !== env.MPESA_CALLBACK_KEY || !env.SUPABASE_SERVICE_KEY) return json({ ResultCode: 1, ResultDesc: 'Rejected' }, 403);
  const body = await req.json().catch(() => ({}));
  const cb = (body.Body || {}).stkCallback || {};
  if (!cb.CheckoutRequestID) return json({ ResultCode: 1, ResultDesc: 'Bad request' }, 400);
  const meta = {}; ((cb.CallbackMetadata || {}).Item || []).forEach((i) => { meta[i.Name] = i.Value; });
  const code = Number(cb.ResultCode);
  const patch = code === 0
    ? { status: 'paid', receipt: String(meta.MpesaReceiptNumber || ''), amount: Number(meta.Amount) || undefined, paid_at: new Date().toISOString(), result_desc: cb.ResultDesc || '' }
    : { status: code === 1032 ? 'cancelled' : 'failed', result_desc: cb.ResultDesc || '' };
  const pr = await sbRest(env, 'mpesa_payments?checkout_id=eq.' + encodeURIComponent(cb.CheckoutRequestID) + '&status=eq.pending', { method: 'PATCH', body: JSON.stringify(patch) }, env.SUPABASE_SERVICE_KEY);
  const rows = pr.ok ? await pr.json().catch(() => []) : [];
  if (code === 0 && rows[0]) {
    const row = rows[0];
    const a = await applyPayment(env, { tenantId: row.tenant_id, acct: row.tenant_acct, amount: Number(row.amount), receipt: row.receipt, phone: row.phone, via: 'M-Pesa STK', at: row.paid_at });
    if (a && (a.ok || a.dup)) await sbRest(env, 'mpesa_payments?id=eq.' + row.id, { method: 'PATCH', body: JSON.stringify({ applied: true }) }, env.SUPABASE_SERVICE_KEY);
  }
  return json({ ResultCode: 0, ResultDesc: 'Accepted' });
}


/* ---- put a confirmed payment onto the tenant's balance (same rules as the app) ---- */
const SKEY = (env) => env.SUPABASE_SERVICE_KEY;
async function applyPayment(env, p) {
  const sel = 'select=id,agency_id,landlord_id,name,unit,acct,rent,extra&limit=2';
  const q = p.tenantId ? 'id=eq.' + encodeURIComponent(p.tenantId) : 'acct=ilike.' + encodeURIComponent(String(p.acct || '').replace(/[%*]/g, ''));
  const r = await sbRest(env, 'tenants?' + q + '&' + sel, { method: 'GET' }, SKEY(env));
  const rows = await r.json().catch(() => []);
  if (!Array.isArray(rows) || rows.length !== 1) return { ok: false, reason: rows && rows.length > 1 ? 'ambiguous' : 'no tenant' };
  const t = rows[0], ex = t.extra || {};
  const log = Array.isArray(ex.payLog) ? ex.payLog : [];
  if (p.receipt && log.some((x) => x.receipt === p.receipt)) return { ok: false, dup: true, tenant: t };
  const rent = Number(t.rent) || 0, before = Number(ex.paid) || 0, amt = Number(p.amount) || 0, now = Math.min(rent, before + amt);
  const next = { ...ex, paid: now, payLog: [{ receipt: p.receipt || '', amount: amt, at: p.at || new Date().toISOString(), via: p.via || 'M-Pesa', phone: p.phone || '' }, ...log].slice(0, 200) };
  if (before + amt > rent) next.credit = (Number(ex.credit) || 0) + (before + amt - rent);
  next.status = now >= rent ? 'paid' : now > 0 ? 'partial' : (ex.status || 'due');
  const u = await sbRest(env, 'tenants?id=eq.' + encodeURIComponent(t.id), { method: 'PATCH', body: JSON.stringify({ extra: next }) }, SKEY(env));
  if (!u.ok) return { ok: false, reason: 'update failed' };
  await sbRest(env, 'notifications', { method: 'POST', body: JSON.stringify({ agency_id: t.agency_id, kind: 'payment', text: t.name + ' paid KSh ' + Math.round(amt).toLocaleString('en-KE') + ' by M-Pesa (receipt ' + (p.receipt || '-') + ').', data: { acct: t.acct, receipt: p.receipt, amount: amt }, by_name: 'M-Pesa', by_role: 'system' }) }, SKEY(env)).catch(() => {});
  return { ok: true, tenant: t, paid: now };
}

/* ---- paybill payments (C2B): the tenant pays from their phone to the Paybill, account number = their unit code ---- */
const keyOk = (req, env) => !!env.MPESA_CALLBACK_KEY && new URL(req.url).searchParams.get('k') === env.MPESA_CALLBACK_KEY;
async function c2bValidate(req, env) {
  if (!keyOk(req, env) || !env.SUPABASE_SERVICE_KEY) return json({ ResultCode: 'C2B00016', ResultDesc: 'Rejected' }, 403);
  const b = await req.json().catch(() => ({}));
  const ref = String(b.BillRefNumber || '').trim().replace(/\s+/g, '');
  const r = await sbRest(env, 'tenants?acct=ilike.' + encodeURIComponent(ref.replace(/[%*]/g, '')) + '&select=id&limit=2', { method: 'GET' }, SKEY(env));
  const rows = await r.json().catch(() => []);
  return json(Array.isArray(rows) && rows.length === 1 ? { ResultCode: '0', ResultDesc: 'Accepted' } : { ResultCode: 'C2B00012', ResultDesc: 'Invalid account number' });
}
async function c2bConfirm(req, env) {
  if (!keyOk(req, env) || !env.SUPABASE_SERVICE_KEY) return json({ ResultCode: 1, ResultDesc: 'Rejected' }, 403);
  const b = await req.json().catch(() => ({}));
  const receipt = String(b.TransID || '').trim(), amount = Number(b.TransAmount);
  if (!receipt || !(amount > 0)) return json({ ResultCode: 0, ResultDesc: 'Accepted' });
  const ref = String(b.BillRefNumber || '').trim().replace(/\s+/g, '');
  const seen = await sbRest(env, 'mpesa_payments?receipt=eq.' + encodeURIComponent(receipt) + '&select=id&limit=1', { method: 'GET' }, SKEY(env));
  if (((await seen.json().catch(() => [])) || []).length) return json({ ResultCode: 0, ResultDesc: 'Accepted' });
  const t = String(b.TransTime || ''), at = /^\d{14}$/.test(t) ? new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(8, 10) - 3, +t.slice(10, 12), +t.slice(12, 14))).toISOString() : new Date().toISOString();
  const a = await applyPayment(env, { acct: ref, amount, receipt, phone: String(b.MSISDN || ''), via: 'M-Pesa Paybill', at });
  const tn = a.tenant || null;
  await sbRest(env, 'mpesa_payments', { method: 'POST', body: JSON.stringify({
    agency_id: tn ? tn.agency_id : null, tenant_acct: tn ? tn.acct : ref, tenant_id: tn ? tn.id : null, tenant_cid: receipt, phone: String(b.MSISDN || ''), amount,
    status: 'paid', applied: !!(a.ok || a.dup), receipt, paid_at: at, result_desc: a.ok || a.dup ? 'Paybill payment' : 'Unmatched account number: ' + ref }) }, SKEY(env));
  return json({ ResultCode: 0, ResultDesc: 'Accepted' });
}
async function mpesaSetup(req, env) {   // developer runs this once: registers the Paybill callback links with Safaricom
  if (!mpReady(env)) return json({ error: 'Add the Daraja keys first.' }, 503);
  const origin = cbBase(env, req), k = encodeURIComponent(env.MPESA_CALLBACK_KEY);
  const tok = await mpToken(env);
  const r = await fetch(mpHost(env) + '/mpesa/c2b/v2/registerurl', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ShortCode: env.MPESA_SHORTCODE, ResponseType: 'Completed', ConfirmationURL: origin + '/api/pay-confirm?k=' + k, ValidationURL: origin + '/api/pay-validate?k=' + k }) });
  return json({ safaricom: await r.json().catch(() => ({})), status: r.status });
}
async function mpesaSimulate(req, env) { // sandbox only: pretends a tenant paid the Paybill, so you can watch the whole flow
  if (env.MPESA_ENV === 'live') return json({ error: 'Simulation works only in sandbox.' }, 400);
  const u = new URL(req.url), tok = await mpToken(env);
  const r = await fetch(mpHost(env) + '/mpesa/c2b/v2/simulate', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ShortCode: env.MPESA_SHORTCODE, CommandID: 'CustomerPayBillOnline', Amount: Number(u.searchParams.get('amount')) || 10, Msisdn: '254708374149', BillRefNumber: u.searchParams.get('acct') || 'TEST' }) });
  return json({ safaricom: await r.json().catch(() => ({})), status: r.status });
}

/* ---- automatic SMS reminders (runs from the cron trigger; also callable by the developer to test) ---- */
const KES = (n) => 'KSh ' + Math.round(Number(n) || 0).toLocaleString('en-KE');
const ord = (n) => { const v = n % 100; return n + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'); };
const TPL_DUE = 'Hello {name}, a friendly reminder that your rent of {rent} for {month} is due on the {due}. Balance: {balance}. {pay}. Thank you. - {agency}';
const TPL_OVER = 'Hello {name}, your rent for {month} was due on the {due} and {balance} is still unpaid{fee}. {pay}. Please pay as soon as you can, or call us if there is a problem. - {agency}';
async function restAll(env, path) {
  const out = [];
  for (let off = 0; off < 20000; off += 1000) {
    const r = await sbRest(env, path + (path.includes('?') ? '&' : '?') + 'limit=1000&offset=' + off, { method: 'GET' }, SKEY(env));
    const rows = await r.json().catch(() => []); if (!Array.isArray(rows)) break;
    out.push(...rows); if (rows.length < 1000) break;
  }
  return out;
}
async function runReminders(env, opts = {}) {
  if (!env.SUPABASE_SERVICE_KEY) return { error: 'SUPABASE_SERVICE_KEY is missing.' };
  if (!opts.dry && !env.AT_API_KEY) return { error: 'Africa\'s Talking key is missing.' };
  const eat = new Date(Date.now() + 3 * 3600e3), d = eat.getUTCDate(), dayKey = eat.toISOString().slice(0, 10);
  const month = eat.toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const [ags, tns] = await Promise.all([restAll(env, 'agencies?select=id,name,settings'), restAll(env, 'tenants?select=id,agency_id,name,unit,acct,rent,extra')]);
  const A = {}; ags.forEach((a) => { A[a.id] = a; });
  const done = new Set((await restAll(env, 'sms_log?day_key=eq.' + dayKey + '&select=tenant_id,kind')).map((x) => x.tenant_id + '|' + x.kind));
  const plan = [];
  for (const t of tns) {
    const ex = t.extra || {}, ag = A[t.agency_id]; if (!ag) continue;
    const st = ag.settings || {}, rem = Object.assign({ on: true, before: 3, repeat: 3, auto: true }, st.remind || {});
    if (!rem.on || rem.auto === false) continue;
    const bal = Math.max(0, (Number(t.rent) || 0) - (Number(ex.paid) || 0)); if (!bal) continue;
    const phone = kePhone(ex.phone); if (!phone) continue;
    const due = Number(ex.due) || 5; let kind = null;
    if (d > due) { const days = d - due, rep = Math.max(1, Number(rem.repeat) || 3); if (days === 1 || (days - 1) % rep === 0) kind = 'over'; }
    else if (Number(rem.before) > 0 && due - d === Number(rem.before)) kind = 'soon';
    if (!kind || done.has(t.id + '|' + kind)) continue;
    const late = Object.assign({ type: 'off', value: 0, grace: 0 }, (st.agency || {}).late || {});
    const fee = late.type === 'off' || d <= due + Number(late.grace || 0) ? 0 : Math.round(late.type === 'pct' ? bal * Number(late.value) / 100 : Number(late.value));
    const paybill = (st.agency || {}).paybill || env.MPESA_SHORTCODE || '';
    const map = { name: String(t.name || '').split(' ')[0], rent: KES(t.rent), balance: KES(bal), month, due: ord(due), fee: fee ? ' plus a late fee of ' + KES(fee) : '',
      pay: paybill ? 'Pay to Paybill ' + paybill + ', account ' + t.acct : 'Your account number is ' + t.acct, agency: (st.agency || {}).name || ag.name || 'RentFlow' };
    const tpl = kind === 'over' ? (rem.tplOver || TPL_OVER) : (rem.tplDue || TPL_DUE);
    plan.push({ id: t.id, kind, phone, name: t.name, message: tpl.replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m)).slice(0, 640) });
  }
  const batch = plan.slice(0, opts.max || 40);
  if (opts.dry) return { dry: true, day: dayKey, due_now: plan.length, sample: batch.slice(0, 5).map((x) => ({ to: x.phone, kind: x.kind, message: x.message })) };
  if (!batch.length) return { sent: 0, waiting: 0 };
  const claim = await sbRest(env, 'sms_log?on_conflict=tenant_id,kind,day_key', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(batch.map((x) => ({ tenant_id: x.id, kind: x.kind, day_key: dayKey }))) }, SKEY(env));
  const got = new Set(((await claim.json().catch(() => [])) || []).map((x) => x.tenant_id + '|' + x.kind));
  let sent = 0; const failed = [];
  for (const x of batch) {
    if (!got.has(x.id + '|' + x.kind)) continue;
    const r = await atSend(env, [x.phone], x.message);
    if (r.error) failed.push(x); else sent++;
  }
  for (const x of failed) await sbRest(env, 'sms_log?tenant_id=eq.' + encodeURIComponent(x.id) + '&kind=eq.' + x.kind + '&day_key=eq.' + dayKey, { method: 'DELETE' }, SKEY(env)).catch(() => {});
  return { sent, failed: failed.length, waiting: Math.max(0, plan.length - batch.length), last_error: failed.length ? 'see Africa\'s Talking' : undefined };
}

async function setupStatus(env) {
  const has = (k) => !!env[k];
  const need = ['AT_API_KEY', 'AT_USERNAME', 'AT_SENDER_ID', 'MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'MPESA_ENV', 'MPESA_CALLBACK_KEY', 'SUPABASE_SERVICE_KEY', 'GROQ_API_KEY'];
  const out = { secrets: Object.fromEntries(need.map((k) => [k, has(k)])), mpesa_env: env.MPESA_ENV || null };
  out.missing = need.filter((k) => !has(k) && k !== 'AT_SENDER_ID');
  if (mpReady(env)) { try { await mpToken(env); out.daraja_keys = 'accepted by Safaricom'; } catch (e) { out.daraja_keys = e.message; } }
  return json(out);
}

/* ---- Developer credentials: typed into the app by the developer only, kept in private Worker storage (KV).
   Gate: the developer password (checked here, never in the browser), a signed-in account that is locked to the
   first account that unlocks it, and a lock-out after 5 wrong tries. Full values are never sent back. ---- */
const DEV_SALT = 'rentflow:dev:v1:'; // the password fingerprint lives only in private KV (key pw_hash), never in this repo
const DEV_KEYS = ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'MPESA_ENV', 'MPESA_CALLBACK_KEY', 'SUPABASE_SERVICE_KEY', 'AT_API_KEY', 'AT_USERNAME', 'AT_SENDER_ID', 'GROQ_API_KEY', 'MPESA_CALLBACK_BASE'];
const DEV_PLAIN = ['MPESA_SHORTCODE', 'MPESA_ENV', 'AT_USERNAME', 'AT_SENDER_ID', 'MPESA_CALLBACK_BASE'];
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
async function withCreds(env) {
  if (!env.RF_KV) return env;
  try { const v = await env.RF_KV.get('creds', 'json'); if (!v) return env; const o = { ...env }; for (const k of DEV_KEYS) if (v[k]) o[k] = String(v[k]); return o; } catch (e) { return env; }
}
async function userInfo(req) {
  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return null;
  try { const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, Authorization: auth } }); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
async function devCreds(req, env, user) {
  if (!env.RF_KV) return json({ error: 'Private storage is not attached yet. Redeploy and try again.' }, 503);
  const b = await req.json().catch(() => ({}));
  const now = Date.now(), lock = (await env.RF_KV.get('lock', 'json')) || { n: 0, until: 0 };
  if (lock.until > now) return json({ error: 'Too many wrong tries. Try again in ' + Math.ceil((lock.until - now) / 60000) + ' minutes.' }, 429);
  const want = await env.RF_KV.get('pw_hash');
  if (!want) return json({ error: 'The developer password has not been set up yet.' }, 503);
  if ((await sha256(DEV_SALT + String(b.password || '').trim())) !== want) {
    lock.n = (lock.n || 0) + 1; if (lock.n >= 5) { lock.until = now + 15 * 60000; lock.n = 0; }
    await env.RF_KV.put('lock', JSON.stringify(lock));
    return json({ error: 'Wrong password.' }, 403);
  }
  if (lock.n || lock.until) await env.RF_KV.put('lock', JSON.stringify({ n: 0, until: 0 }));
  const owner = await env.RF_KV.get('dev_uid');
  if (!owner) await env.RF_KV.put('dev_uid', user.id);
  else if (owner !== user.id) return json({ error: 'The developer area is locked to a different account.' }, 403);
  const cur = (await env.RF_KV.get('creds', 'json')) || {};
  const view = () => Object.fromEntries(DEV_KEYS.map((k) => { const v = cur[k] || (env[k] ? String(env[k]) : ''); return [k, { set: !!v, from: cur[k] ? 'app' : (env[k] ? 'cloudflare' : ''), show: !v ? '' : DEV_PLAIN.includes(k) ? v : (v.length >= 12 ? '\u2022\u2022\u2022\u2022' + v.slice(-4) : '\u2022\u2022\u2022\u2022') }]; }));
  const act = b.action || 'status';
  if (act === 'save') {
    const vals = b.values || {};
    for (const k of DEV_KEYS) { const v = typeof vals[k] === 'string' ? vals[k].trim().slice(0, 600) : ''; if (v) cur[k] = v; }
    if (cur.MPESA_ENV && !/^(sandbox|live)$/.test(cur.MPESA_ENV)) delete cur.MPESA_ENV;
    if (!cur.MPESA_CALLBACK_KEY && !env.MPESA_CALLBACK_KEY) cur.MPESA_CALLBACK_KEY = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
    await env.RF_KV.put('creds', JSON.stringify(cur));
    return json({ ok: true, keys: view() });
  }
  if (act === 'mode') { const m = b.mode === 'demo' ? 'demo' : 'live'; await env.RF_KV.put('app_mode', m); return json({ ok: true, app_mode: m, keys: view() }); }
  if (act === 'clear') { if (DEV_KEYS.includes(b.key)) { delete cur[b.key]; await env.RF_KV.put('creds', JSON.stringify(cur)); } return json({ ok: true, keys: view() }); }
  const merged = { ...env }; for (const k of DEV_KEYS) if (cur[k]) merged[k] = cur[k];
  if (act === 'register') { if (!merged.MPESA_CALLBACK_KEY) return json({ error: 'Save the keys first.' }, 400); return await mpesaSetup(req, merged); }
  if (act === 'sms') {   // developer experiment: send one real SMS and show exactly what Africa's Talking said
    const to = kePhone(b.phone); if (!to) return json({ ok: false, error: 'Type a valid Kenyan number first.' });
    const user = merged.AT_USERNAME || 'sandbox', sandbox = user === 'sandbox';
    if (!merged.AT_API_KEY) return json({ ok: false, error: 'AT_API_KEY is not saved yet.', mode: sandbox ? 'sandbox' : 'live' });
    const host = sandbox ? 'api.sandbox.africastalking.com' : 'api.africastalking.com';
    const form = new URLSearchParams({ username: user, to, message: String(b.message || 'RentFlow test: SMS is working.').slice(0, 300) });
    if (merged.AT_SENDER_ID && !sandbox) form.set('from', merged.AT_SENDER_ID);
    const r = await fetch('https://' + host + '/version1/messaging', { method: 'POST', headers: { apiKey: merged.AT_API_KEY, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
    const txt = await r.text(); let d = null; try { d = JSON.parse(txt); } catch (e) {}
    const rec = (d && d.SMSMessageData && d.SMSMessageData.Recipients) || [];
    const ok = rec.some((x) => x.statusCode === 101 || /success|sent|queued/i.test(x.status || ''));
    return json({ ok, http: r.status, mode: sandbox ? 'sandbox' : 'live', username: user, sender: sandbox ? '' : (merged.AT_SENDER_ID || '(none, default sender)'), to: '+' + to.replace('+', '').slice(0, 5) + '\u2022\u2022\u2022' + to.slice(-3),
      provider: d ? { message: d.SMSMessageData && d.SMSMessageData.Message, status: rec[0] && rec[0].status, statusCode: rec[0] && rec[0].statusCode, cost: rec[0] && rec[0].cost } : undefined,
      raw: d ? undefined : txt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 200),
      note: ok ? (sandbox ? 'Accepted by the SANDBOX. Sandbox messages never reach real phones (they only show in the Africa\'s Talking simulator). Save your live AT_USERNAME to send for real.' : 'Accepted. The SMS should arrive in a few seconds.') : (sandbox ? 'The key may be a live-account key: save your Africa\'s Talking username in AT_USERNAME.' : 'Not sent. Check the status above (low balance, sender ID not approved, or wrong key).') });
  }
  if (act === 'stk') {   // developer experiment: send one prompt to any number, no tenant needed, nothing is recorded
    if (!mpReady(merged)) return json({ ok: false, error: 'Fill in shortcode, consumer key, consumer secret and passkey first, then press Save.' });
    const phone = kePhone(b.phone).replace('+', ''), amount = Math.round(Number(b.amount) || 1);
    if (!phone) return json({ ok: false, error: 'Enter a valid Safaricom number, like 0712 345 678.' });
    if (!(amount >= 1 && amount <= 250000)) return json({ ok: false, error: 'Amount must be 1 to 250,000.' });
    let tok; try { tok = await mpToken(merged); } catch (e) { return json({ ok: false, step: 'token', error: e.message }); }
    const ts = new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14), origin = cbBase(merged, req);
    const r = await fetch(mpHost(merged) + '/mpesa/stkpush/v1/processrequest', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({
      BusinessShortCode: merged.MPESA_SHORTCODE, Password: btoa(merged.MPESA_SHORTCODE + merged.MPESA_PASSKEY + ts), Timestamp: ts, TransactionType: 'CustomerPayBillOnline', Amount: amount, PartyA: phone, PartyB: merged.MPESA_SHORTCODE, PhoneNumber: phone,
      CallBackURL: origin + '/api/pay-cb?k=' + encodeURIComponent(merged.MPESA_CALLBACK_KEY || 'none'), AccountReference: 'TEST', TransactionDesc: 'Test' }) });
    const rawTxt = await r.text().catch(() => ''); let d = {}; try { d = JSON.parse(rawTxt); } catch (e) { d = {}; }
    const live = merged.MPESA_ENV === 'live';
    return json({ ok: d.ResponseCode === '0', step: 'stkpush', http: r.status, env: live ? 'live' : 'sandbox', shortcode: merged.MPESA_SHORTCODE, phone: '+' + phone.slice(0, 5) + '\u2022\u2022\u2022' + phone.slice(-3), amount,
      safaricom: { ResponseCode: d.ResponseCode, ResponseDescription: d.ResponseDescription, CustomerMessage: d.CustomerMessage, CheckoutRequestID: d.CheckoutRequestID, errorCode: d.errorCode, errorMessage: d.errorMessage },
      raw: d.ResponseCode === undefined && !d.errorCode ? rawTxt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 300) : undefined,
      note: d.ResponseCode === '0' ? (live ? 'Safaricom accepted it. The prompt should reach the phone in a few seconds.' : 'Safaricom accepted it, but this is the SANDBOX, so a prompt on a real phone is not guaranteed. Switch the environment to live with your own Paybill to get real prompts.') : 'Safaricom did not accept it. The message above says why.' });
  }
  if (act === 'test') {
    if (!mpReady(merged)) return json({ ok: false, error: 'Fill in shortcode, consumer key, consumer secret and passkey first.', keys: view() });
    try { await mpToken(merged); return json({ ok: true, env: merged.MPESA_ENV === 'live' ? 'live' : 'sandbox', keys: view() }); } catch (e) { return json({ ok: false, error: e.message, keys: view() }); }
  }
  return json({ ok: true, keys: view(), app_mode: (await env.RF_KV.get('app_mode')) === 'demo' ? 'demo' : 'live' });
}

export default {
  async fetch(req, env0) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env0.ASSETS.fetch(req);
    const env = await withCreds(env0);
    try {
      if (url.pathname === '/api/app-mode') { const m = env.RF_KV ? await env.RF_KV.get('app_mode') : null; return new Response(JSON.stringify({ mode: m === 'demo' ? 'demo' : 'live' }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }); }   // public: tells the app whether it runs in demo or live mode
      if (['/api/mpesa-callback', '/api/pay-cb'].includes(url.pathname)) return await mpesaCallback(req, env);   // Safaricom calls these; guarded by the secret key in the link
      if (['/api/mpesa-c2b', '/api/pay-confirm'].includes(url.pathname)) return await c2bConfirm(req, env);
      if (['/api/mpesa-c2b-validate', '/api/pay-validate'].includes(url.pathname)) return await c2bValidate(req, env);
      if (['/api/mpesa-setup', '/api/mpesa-simulate', '/api/setup-status', '/api/reminders-run'].includes(url.pathname)) {   // developer tools, same secret key
        if (!keyOk(req, env)) return json({ error: 'Add ?k=<your MPESA_CALLBACK_KEY> to the link.' }, 403);
        if (url.pathname === '/api/mpesa-setup') return await mpesaSetup(req, env);
        if (url.pathname === '/api/mpesa-simulate') return await mpesaSimulate(req, env);
        if (url.pathname === '/api/reminders-run') return json(await runReminders(env, { dry: url.searchParams.get('dry') !== '0' }));
        return await setupStatus(env);
      }
      if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
      const ai = ['/api/ai-chat', '/api/ai-actions', '/api/groq-extract', '/api/extract-tenants'].includes(url.pathname);
      if (ai && !env.GROQ_API_KEY) return json({ error: 'AI is not set up yet (missing key).' }, 503);
      const me = await userInfo(req);
      if (!me || !me.id) return json({ error: /^Bearer\s+\S+/.test(req.headers.get('Authorization') || '') ? 'Your sign-in expired or was not accepted. Sign out, sign in again, then retry.' : 'Sign in first (no login reached the server).' }, 401);
      if (url.pathname === '/api/dev-creds') return await devCreds(req, env0, me);
      if (url.pathname === '/api/ai-chat') return await aiChat(req, env);
      if (url.pathname === '/api/send-sms') return await sendSms(req, env);
      if (url.pathname === '/api/ai-actions') return await aiActions(req, env);
      if (url.pathname === '/api/extract-tenants') return await extractTenants(req, env);
      if (url.pathname === '/api/groq-extract') return await groqExtract(req, env);
      if (url.pathname === '/api/mpesa') return await mpesaCompat(req, env);
      if (url.pathname === '/api/mpesa-stk') return await mpesaStk(req, env);
      if (url.pathname === '/api/mpesa-config') return await mpesaConfig(req, env);
      return json({ error: 'Not found' }, 404);
    } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
  },
  async scheduled(event, env0, ctx) { ctx.waitUntil(withCreds(env0).then((env) => runReminders(env, {})).catch(() => {})); },
};
