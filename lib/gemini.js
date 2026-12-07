// Calls Google Gemini, falling back across models when one is busy or unavailable.
import { load, storeReady } from './store.js';

const MODELS = [process.env.GEMINI_MODEL || 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-2.5-flash'];
const PER_MODEL_TIMEOUT_MS = 40000;

// Key set in the site's Settings wins; otherwise the Vercel env var.
export async function getKey() {
  if (storeReady()) {
    try { const cfg = await load('config'); if (cfg && cfg.key) return cfg.key; } catch (e) { /* fall back */ }
  }
  return (process.env.GEMINI_API_KEY || '').trim();
}

export async function callGemini(key, body) {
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

export const pingBody = { contents: [{ role: 'user', parts: [{ text: 'Say OK' }] }], generationConfig: { maxOutputTokens: 256, thinkingConfig: { thinkingLevel: 'low' } } };
