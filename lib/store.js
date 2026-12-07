// Small encrypted JSON store on Vercel Blob. Data is AES-256-GCM encrypted with a key
// derived from the server-only Blob token, so even a leaked blob URL reveals nothing.
import { put, get } from '@vercel/blob';
import crypto from 'node:crypto';

const secret = () => process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID || '';
export const storeReady = () => !!secret();
const pathFor = base => `geoai/${base}-${crypto.createHash('sha256').update('path:' + secret()).digest('hex').slice(0, 24)}.json`;
const encKey = () => crypto.createHash('sha256').update('enc:' + secret()).digest();

function encrypt(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', encKey(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') });
}
function decrypt(text) {
  const o = JSON.parse(text);
  const d = crypto.createDecipheriv('aes-256-gcm', encKey(), Buffer.from(o.iv, 'base64'));
  d.setAuthTag(Buffer.from(o.tag, 'base64'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(o.data, 'base64')), d.final()]).toString('utf8'));
}

let mode = null; // 'private' or 'public', whichever the store accepts
const cache = new Map();

export async function load(base, maxAgeMs = 15000) {
  const hit = cache.get(base);
  if (hit && Date.now() - hit.t < maxAgeMs) return hit.v;
  const p = pathFor(base);
  let lastErr = null;
  for (const access of mode ? [mode] : ['private', 'public']) {
    try {
      const r = await get(p, { access, useCache: false });
      if (!r || r.statusCode !== 200) { cache.set(base, { t: Date.now(), v: null }); return null; }
      mode = access;
      const v = decrypt(await new Response(r.stream).text());
      cache.set(base, { t: Date.now(), v });
      return v;
    } catch (e) {
      if (e && /not.?found/i.test(e.name + ' ' + e.message)) { cache.set(base, { t: Date.now(), v: null }); return null; }
      lastErr = e;
    }
  }
  throw lastErr || new Error('Blob read failed');
}

export async function save(base, value) {
  const body = encrypt(value);
  let lastErr = null;
  for (const access of mode ? [mode] : ['private', 'public']) {
    try {
      await put(pathFor(base), body, { access, addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
      mode = access;
      cache.set(base, { t: Date.now(), v: value });
      return;
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Blob write failed');
}
