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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
    if (!env.GROQ_API_KEY) return json({ error: 'AI is not set up yet (missing key).' }, 503);
    if (!(await signedIn(req))) return json({ error: 'Sign in first.' }, 401);
    try {
      if (url.pathname === '/api/ai-chat') return await aiChat(req, env);
      if (url.pathname === '/api/groq-extract') return await groqExtract(req, env);
      return json({ error: 'Not found' }, 404);
    } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
  },
};
