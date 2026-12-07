// Shared class leaderboard, stored in Vercel Blob.
import { storeReady, load, save } from '../lib/store.js';
const GAMES = ['quiz', 'clue', 'sort', 'mem'];

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!storeReady()) return res.status(503).json({ error: 'store not configured' });
  let all;
  try { all = (await load('scores', 5000)) || {}; } catch (e) { return res.status(500).json({ error: e.message }); }
  if (req.method === 'GET') {
    const g = String(req.query.game || '');
    if (!GAMES.includes(g)) return res.status(400).json({ error: 'bad game' });
    return res.status(200).json({ rows: all[g] || [] });
  }
  if (req.method === 'POST') {
    const { game, name, score, level } = req.body || {};
    if (!GAMES.includes(game)) return res.status(400).json({ error: 'bad game' });
    const s = Math.round(Number(score)), l = Math.round(Number(level));
    if (!Number.isFinite(s) || s < 0 || s > 5000 || ![1, 2, 3].includes(l)) return res.status(400).json({ error: 'bad score' });
    const n = String(name || 'Ойыншы').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24) || 'Ойыншы';
    const rows = (all[game] || []).concat({ n, s, l, d: Date.now() }).sort((a, b) => b.s - a.s).slice(0, 20);
    all[game] = rows;
    try { await save('scores', all); } catch (e) { return res.status(500).json({ error: e.message }); }
    return res.status(200).json({ rows });
  }
  return res.status(405).json({ error: 'GET or POST only' });
}
