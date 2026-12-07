// Vercel serverless function: proxies requests to Google Gemini.
// The API key lives only in the Vercel environment variable GEMINI_API_KEY.
const MODELS = [process.env.GEMINI_MODEL || 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY is not set' });

  const { messages, json } = req.body || {};
  if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: 'messages required' });
  const contents = messages.slice(-12).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '').slice(0, 6000) }]
  }));
  const body = {
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 4096, ...(json ? { responseMimeType: 'application/json' } : {}) }
  };

  for (const model of [...new Set(MODELS)]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body)
    });
    if (r.status === 404) continue; // model name not available, try the next one
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: data?.error?.message || 'Gemini error' });
    const text = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    return res.status(200).json({ text, model });
  }
  return res.status(502).json({ error: 'No Gemini model available' });
}
