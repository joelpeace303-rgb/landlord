/* RentFlow edge worker: serves the app and the two AI endpoints.
   The Groq key lives only in the Cloudflare secret GROQ_API_KEY, never in this repo or the browser. */
const SUPABASE_URL = 'https://sfzazesdhenglyrgciij.supabase.co';
const SUPABASE_KEY = 'sb_publishable_nbbAR2e6Y4H3evU3BsGoew_IzdGliKx';
const GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'llama-3.3-70b-versatile';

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
    body: JSON.stringify(body),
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
  const content = await groq(env, {
    model: b.model || DEFAULT_MODEL, temperature: 0, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: String(b.system || '').slice(0, 8000) }, { role: 'user', content: String(b.text || '').slice(0, 16000) }],
  });
  const clean = content.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  return json({ json: JSON.parse(clean) });
}


const ACTIONS_SYSTEM = `You turn one sentence from a Kenyan rental agent, landlord or caretaker into actions for a rent app. Reply with JSON only: {"steps":[...],"reply":"..."}.
Allowed actions and args:
- record_payment {tenant, amount (number, KES), via ("Cash"|"M-Pesa"|"Bank"), full (true if the whole rent/balance was paid), note}
- mark_paid {tenant}
- promise_payment {tenant, amount (number, optional: default is the balance), date (YYYY-MM-DD), note}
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
async function sendSms(req, env) {
  if (!env.AT_API_KEY) return json({ error: 'SMS is not set up yet (missing Africa\'s Talking key).' }, 503);
  const b = await req.json();
  const message = String(b.message || '').trim().slice(0, 640);
  const list = (Array.isArray(b.to) ? b.to : [b.to]).map(kePhone).filter(Boolean);
  const to = [...new Set(list)].slice(0, 50);
  if (!message) return json({ error: 'Write a message first.' }, 400);
  if (!to.length) return json({ error: 'No valid Kenyan phone number to send to.' }, 400);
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
  let d; try { d = JSON.parse(txt); } catch (e) { return json({ error: 'SMS provider said: ' + txt.slice(0, 160) }, 502); }
  const rec = (d.SMSMessageData && d.SMSMessageData.Recipients) || [];
  const ok = rec.filter((x) => /success|sent|queued/i.test(x.status || '') || x.statusCode === 101);
  if (!r.ok || !rec.length) return json({ error: 'SMS provider refused it (' + r.status + ').' }, 502);
  if (!ok.length) return json({ error: 'Not sent: ' + (rec[0].status || 'unknown reason') }, 502);
  return json({ sent: ok.length, failed: rec.length - ok.length, cost: (d.SMSMessageData && d.SMSMessageData.Message) || '' });
}

/* ---- M-Pesa (Safaricom Daraja). One set of developer credentials, held only as Worker secrets:
   MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_ENV (sandbox|live),
   MPESA_CALLBACK_KEY (any long random text), SUPABASE_SERVICE_KEY. Nothing is stored per agency. ---- */
const mpHost = (env) => (env.MPESA_ENV === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');
const mpReady = (env) => !!(env.MPESA_CONSUMER_KEY && env.MPESA_CONSUMER_SECRET && env.MPESA_SHORTCODE && env.MPESA_PASSKEY);
async function mpToken(env) {
  const r = await fetch(mpHost(env) + '/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: 'Basic ' + btoa(env.MPESA_CONSUMER_KEY + ':' + env.MPESA_CONSUMER_SECRET) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('Safaricom refused the developer keys (' + r.status + ').');
  return j.access_token;
}
const sbRest = (env, path, init, key, jwt) => fetch(SUPABASE_URL + '/rest/v1/' + path, {
  ...init,
  headers: { apikey: key, Authorization: 'Bearer ' + (jwt || key), 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init && init.headers) },
});

async function mpesaConfig(req, env) {
  const b = await req.json().catch(() => ({}));
  if (b.action === 'status') {
    const info = mpReady(env) ? { env: env.MPESA_ENV === 'live' ? 'live' : 'sandbox', shortcode: String(env.MPESA_SHORTCODE), updated_at: new Date().toISOString(), managed: true } : null;
    return json({ agency: info, landlords: {}, managed: true, ready: !!info });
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
  if (!env.SUPABASE_SERVICE_KEY || !env.MPESA_CALLBACK_KEY) return json({ error: 'M-Pesa is not finished: SUPABASE_SERVICE_KEY or MPESA_CALLBACK_KEY is missing.' }, 503);
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const b = await req.json().catch(() => ({}));
  const amount = Math.round(Number(b.amount));
  const phone = kePhone(b.phone).replace('+', '');
  if (!(amount >= 1 && amount <= 250000)) return json({ error: 'Enter an amount between 1 and 250,000.' }, 400);
  if (!phone) return json({ error: 'Enter a valid Safaricom number, like 0712 345 678.' }, 400);
  // who is being paid for: staff name a tenant account (database rules check they may see it); a tenant pays for their own unit
  let tenant = null, uid = null;
  const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + jwt } }).then((r) => r.json()).catch(() => ({}));
  uid = u && u.id;
  if (b.acct) {
    const r = await sbRest(env, 'tenants?acct=eq.' + encodeURIComponent(String(b.acct)) + '&select=id,acct,agency_id&limit=1', { method: 'GET' }, SUPABASE_KEY, jwt);
    const rows = await r.json().catch(() => []);
    tenant = Array.isArray(rows) ? rows[0] : null;
    if (!tenant) return json({ error: 'Tenant account not found, or you cannot collect for it.' }, 404);
  } else {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/tenant_pay_target', { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' }, body: '{}' });
    tenant = await r.json().catch(() => null);
    if (!tenant || !tenant.acct) return json({ error: 'Your account is not linked to a unit yet.' }, 404);
  }
  const ts = new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);
  const tok = await mpToken(env);
  const origin = new URL(req.url).origin;
  const r = await fetch(mpHost(env) + '/mpesa/stkpush/v1/processrequest', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: env.MPESA_SHORTCODE, Password: btoa(env.MPESA_SHORTCODE + env.MPESA_PASSKEY + ts), Timestamp: ts,
      TransactionType: 'CustomerPayBillOnline', Amount: amount, PartyA: phone, PartyB: env.MPESA_SHORTCODE, PhoneNumber: phone,
      CallBackURL: origin + '/api/mpesa-callback?k=' + encodeURIComponent(env.MPESA_CALLBACK_KEY),
      AccountReference: String(tenant.acct).slice(0, 12), TransactionDesc: 'Rent',
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ResponseCode !== '0') return json({ error: 'Safaricom said: ' + (d.errorMessage || d.ResponseDescription || ('error ' + r.status)) }, 502);
  const ins = await sbRest(env, 'mpesa_payments', {
    method: 'POST',
    body: JSON.stringify({ agency_id: tenant.agency_id || null, tenant_acct: tenant.acct, tenant_id: tenant.id, tenant_cid: d.CheckoutRequestID, phone, amount, status: 'pending', applied: false, checkout_id: d.CheckoutRequestID, user_id: b.acct ? null : uid }),
  }, env.SUPABASE_SERVICE_KEY);
  const row = await ins.json().catch(() => null);
  if (!ins.ok || !row || !row[0]) return json({ error: 'The prompt was sent but the payment could not be recorded. Please tell your agent.' }, 502);
  return json({ id: row[0].id, cid: d.CheckoutRequestID });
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
  await sbRest(env, 'mpesa_payments?checkout_id=eq.' + encodeURIComponent(cb.CheckoutRequestID) + '&status=eq.pending', { method: 'PATCH', body: JSON.stringify(patch) }, env.SUPABASE_SERVICE_KEY);
  return json({ ResultCode: 0, ResultDesc: 'Accepted' });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      if (url.pathname === '/api/mpesa-callback') return await mpesaCallback(req, env);   // Safaricom calls this; guarded by the secret key in the link
      if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
      const ai = ['/api/ai-chat', '/api/ai-actions', '/api/groq-extract'].includes(url.pathname);
      if (ai && !env.GROQ_API_KEY) return json({ error: 'AI is not set up yet (missing key).' }, 503);
      if (!(await signedIn(req))) return json({ error: 'Sign in first.' }, 401);
      if (url.pathname === '/api/ai-chat') return await aiChat(req, env);
      if (url.pathname === '/api/send-sms') return await sendSms(req, env);
      if (url.pathname === '/api/ai-actions') return await aiActions(req, env);
      if (url.pathname === '/api/groq-extract') return await groqExtract(req, env);
      if (url.pathname === '/api/mpesa-stk') return await mpesaStk(req, env);
      if (url.pathname === '/api/mpesa-config') return await mpesaConfig(req, env);
      return json({ error: 'Not found' }, 404);
    } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
  },
};
