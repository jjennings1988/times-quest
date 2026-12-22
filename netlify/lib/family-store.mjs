/* The shelf for sealed family copies. It cannot open them: it sees a door token (made from the family code, one way)
   and encrypted bytes. It keeps no names, codes, addresses or logs of its own.
   store: {read(key) → {body, version}|null, write(key, bytes, {version}|{fresh:true}) → boolean, remove(key)} */
export const LIMIT = 3_000_000;
const headers = { 'X-Family-Sync': '1', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const say = (status, body = null, extra = {}) => new Response(body, { status, headers: { ...headers, ...extra } });

async function shelf(request) {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization') || '')?.[1];
  if (!token) return null;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  return 'family/' + [...hash].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function handleFamilySync(request, { store, on }) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return say(403);
  const { method } = request;
  if (!['GET', 'PUT', 'DELETE'].includes(method)) return say(405);
  // Deleting always works, even with sharing switched off, so a family can always take its copy back.
  if (!on && method !== 'DELETE') return say(503);
  if (method === 'GET' && !request.headers.has('authorization')) return say(204);
  const key = await shelf(request);
  if (!key) return say(401);
  if (method === 'DELETE') { await store.remove(key); return say(204); }
  if (method === 'GET') {
    const found = await store.read(key);
    return found ? say(200, found.body, { 'Content-Type': 'application/octet-stream', 'X-Family-Version': found.version }) : say(404);
  }
  const version = request.headers.get('x-family-version') || '';
  if (!version || version.length > 200) return say(428);
  if (Number(request.headers.get('content-length')) > LIMIT) return say(413);
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.length > LIMIT) return say(413);
  if (body.length < 33 || String.fromCharCode(...body.slice(0, 4)) !== 'TQS1') return say(400);
  // Written only if nobody else has written since this device read it.
  if (!await store.write(key, body, version === 'new' ? { fresh: true } : { version })) return say(412);
  // Storage can report success for a write that failed, or that another device replaced a moment later. Look before
  // promising. "Not sure" is safe: the device keeps its record of this upload and settles it next time.
  const kept = (await store.read(key))?.body, now = kept && new Uint8Array(kept);
  return say(now?.length === body.length && now.every((v, i) => v === body[i]) ? 204 : 500);
}

/* The same shelf in memory, for tests and the local preview. */
export function memoryStore() {
  const shelf = new Map(); let n = 0;
  return {
    shelf,
    async read(key) { return shelf.get(key) || null; },
    async write(key, body, { version, fresh }) {
      const found = shelf.get(key);
      if (fresh ? found : found?.version !== version) return false;
      shelf.set(key, { body, version: `"${++n}"` }); return true;
    },
    async remove(key) { shelf.delete(key); }
  };
}
