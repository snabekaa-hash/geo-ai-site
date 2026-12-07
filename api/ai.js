// Vercel serverless function: proxies requests to Google Gemini.
// The API key lives only in the Vercel environment variable GEMINI_API_KEY.
const MODELS = [process.env.GEMINI_MODEL || 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-2.5-flash'];
const PER_MODEL_TIMEOUT_MS = 40000;

export default async function handler(req, res) {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (req.method === 'GET') {
    // Health check: open /api/ai in a browser to see whether the key works.
    if (!key) return res.status(200).json({ ok: false, error: 'GEMINI_API_KEY is not set in Vercel' });
    const t = await callGemini(key, { contents: [{ role: 'user', parts: [{ text: 'Say OK' }] }], generationConfig: { maxOutputTokens: 256, thinkingConfig: { thinkingLevel: 'low' } } });
    return res.status(200).json({ ok: t.ok, model: t.model, error: t.error || undefined });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST only' });
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY is not set in Vercel' });

  const { messages, json } = req.body || {};
  if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: 'messages required' });
  const contents = messages.slice(-12).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '').slice(0, 6000) }]
  }));
  const body = {
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 8192, thinkingConfig: { thinkingLevel: 'low' }, ...(json ? { responseMimeType: 'application/json' } : {}) }
  };

  const t = await callGemini(key, body);
  if (!t.ok) return res.status(t.status === 429 ? 429 : 502).json({ error: t.error });
  return res.status(200).json({ text: t.text, model: t.model });
}

async function callGemini(key, body) {
  let last = { ok: false, status: 502, error: 'No Gemini model available' };
  for (const model of [...new Set(MODELS)]) {
    let r, data;
    const send = async b => {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), PER_MODEL_TIMEOUT_MS);
      try {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST', signal: ac.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(b)
        });
        return [resp, await resp.json().catch(() => ({}))];
      } finally { clearTimeout(timer); }
    };
    try {
      [r, data] = await send(body);
      // a model that rejects the thinking setting: retry once without it
      if (r.status === 400 && /thinking/i.test(data?.error?.message || '')) {
        const { thinkingConfig, ...gc } = body.generationConfig || {};
        [r, data] = await send({ ...body, generationConfig: gc });
      }
    } catch (e) { last = { ok: false, status: 504, model, error: e.name === 'AbortError' ? 'Timeout' : 'Network error: ' + e.message }; continue; }
    if (!r.ok) {
      last = { ok: false, status: r.status, model, error: data?.error?.message || ('Gemini HTTP ' + r.status) };
      // busy, rate-limited or unknown model: try the next model; bad key etc.: stop
      if (r.status === 404 || r.status === 429 || r.status >= 500 || (r.status === 400 && /model/i.test(last.error))) continue;
      return last;
    }
    const text = (data?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    if (!text) { last = { ok: false, status: 502, model, error: 'Empty answer (finishReason: ' + (data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || 'unknown') + ')' }; continue; }
    return { ok: true, text, model };
  }
  return last;
}
