// AI adapter for the Vercel version: talks to this site's own server functions.
{
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw { code: r.status === 429 ? 'rate_limited' : 'err', detail: j.error || ('HTTP ' + r.status) };
    return j;
  };
  window.AI = {
    mode: 'server',
    async chat(messages) { const j = await post('/api/ai', { messages }); return { text: j.text || '' }; },
    async json(prompt) {
      const j = await post('/api/ai', { messages: [{ role: 'user', content: prompt }], json: true });
      const t = String(j.text || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '');
      try { return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { throw { code: 'bad' }; }
    },
    admin: body => post('/api/admin', body),
    scores: {
      async get(game) { const r = await fetch('/api/scores?game=' + encodeURIComponent(game)); if (!r.ok) throw new Error('no store'); return (await r.json()).rows; },
      post: body => post('/api/scores', body)
    }
  };
}
