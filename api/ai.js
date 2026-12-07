// Vercel serverless function: proxies requests to Google Gemini.
// The key lives only on the server: in the site's Settings (encrypted in Vercel Blob)
// or in the Vercel environment variable GEMINI_API_KEY.
import { getKey, callGemini, pingBody } from '../lib/gemini.js';

export default async function handler(req, res) {
  const key = await getKey();
  if (req.method === 'GET') {
    // Health check: open /api/ai in a browser to see whether the key works.
    if (!key) return res.status(200).json({ ok: false, error: 'No Gemini key set' });
    const t = await callGemini(key, pingBody);
    return res.status(200).json({ ok: t.ok, model: t.model, error: t.error || undefined });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST only' });
  if (!key) return res.status(500).json({ error: 'Gemini кілті қойылмаған' });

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
