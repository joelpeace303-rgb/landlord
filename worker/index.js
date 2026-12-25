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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
    if (!env.GROQ_API_KEY && url.pathname !== '/api/send-sms') return json({ error: 'AI is not set up yet (missing key).' }, 503);
    if (!(await signedIn(req))) return json({ error: 'Sign in first.' }, 401);
    try {
      if (url.pathname === '/api/ai-chat') return await aiChat(req, env);
      if (url.pathname === '/api/send-sms') return await sendSms(req, env);
      if (url.pathname === '/api/ai-actions') return await aiActions(req, env);
      if (url.pathname === '/api/groq-extract') return await groqExtract(req, env);
      return json({ error: 'Not found' }, 404);
    } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
  },
};
