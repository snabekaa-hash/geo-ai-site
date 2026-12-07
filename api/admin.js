// Teacher settings: password-protected Gemini key management.
import crypto from 'node:crypto';
import { storeReady, load, save } from '../lib/store.js';
import { callGemini, pingBody } from '../lib/gemini.js';

const hash = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hint = k => (k ? '…' + k.slice(-4) : null);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { action, password, newPassword, key } = req.body || {};
  const envKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!storeReady()) return res.status(200).json({ ready: false, keySource: envKey ? 'env' : 'none' });

  let cfg;
  try { cfg = (await load('config', 0)) || {}; } catch (e) { return res.status(500).json({ error: 'Сақтау орнын оқу мүмкін болмады: ' + e.message }); }
  const status = () => ({
    ready: true, hasPassword: !!cfg.pw,
    keySource: cfg.key ? 'settings' : envKey ? 'env' : 'none',
    keyHint: hint(cfg.key || envKey), updatedAt: cfg.keyAt || null
  });
  if (action === 'status') return res.status(200).json(status());

  if (action === 'setup') {
    if (cfg.pw) return res.status(409).json({ error: 'Құпия сөз бұрыннан орнатылған' });
    if (String(password || '').length < 6) return res.status(400).json({ error: 'Құпия сөз кемінде 6 таңба болсын' });
    cfg.salt = crypto.randomBytes(16).toString('hex'); cfg.pw = hash(password, cfg.salt);
    await save('config', cfg);
    return res.status(200).json(status());
  }

  const ok = cfg.pw && crypto.timingSafeEqual(Buffer.from(hash(password || '', cfg.salt), 'hex'), Buffer.from(cfg.pw, 'hex'));
  if (!ok) { await sleep(1200); return res.status(401).json({ error: 'Құпия сөз қате' }); }

  if (action === 'login') return res.status(200).json(status());
  if (action === 'saveKey') {
    const k = String(key || '').trim();
    if (k.length < 20 || /\s/.test(k)) return res.status(400).json({ error: 'Кілт дұрыс емес сияқты: оны толық көшіріп қойыңыз' });
    const t = await callGemini(k, pingBody);
    if (!t.ok && [400, 401, 403].includes(t.status)) return res.status(400).json({ error: 'Google бұл кілтті қабылдамады: ' + t.error });
    cfg.key = k; cfg.keyAt = new Date().toISOString();
    await save('config', cfg);
    return res.status(200).json({ ...status(), warning: t.ok ? undefined : 'Gemini қазір бос емес, бірақ кілт сақталды.' });
  }
  if (action === 'resetScores') { await save('scores', {}); return res.status(200).json(status()); }
  if (action === 'clearKey') { delete cfg.key; delete cfg.keyAt; await save('config', cfg); return res.status(200).json(status()); }
  if (action === 'changePassword') {
    if (String(newPassword || '').length < 6) return res.status(400).json({ error: 'Құпия сөз кемінде 6 таңба болсын' });
    cfg.salt = crypto.randomBytes(16).toString('hex'); cfg.pw = hash(newPassword, cfg.salt);
    await save('config', cfg);
    return res.status(200).json(status());
  }
  return res.status(400).json({ error: 'Unknown action' });
}
