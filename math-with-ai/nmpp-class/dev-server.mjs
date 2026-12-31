// Local copy of the site plus a small imitation of the Supabase calls it makes.
// Every call runs in a real Postgres under the real role, so the access rules are really tested.
// With SUPABASE_URL and SUPABASE_KEY set, only the site is served and it talks to that project instead.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const PORT = Number(process.env.PORT || 8130), DB = process.env.DB || 'nmpp-class-db';
const SITE = path.resolve(import.meta.dirname, '../nmpp-4kl');
// Test accounts for this local server only.
const USERS = {
  'mokytoja@example.test': { pass: 'pamoka-4a', id: '00000000-0000-4000-8000-000000000001' },
  'mokytojas@example.test': { pass: 'pamoka-4b', id: '00000000-0000-4000-8000-000000000002' },
};
const access = new Map(), refresh = new Map();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const lit = v => v === null ? 'null' : `'${(Array.isArray(v) ? `{${v.join()}}` : typeof v === 'object' ? JSON.stringify(v) : String(v)).replaceAll("'", "''")}'`;
export function sql(text) {
  return new Promise((ok, fail) => {
    const p = spawn('docker', ['exec', '-i', DB, 'psql', '-U', 'postgres', '-AtqX', '-v', 'ON_ERROR_STOP=1']);
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('error', fail);
    p.on('close', c => c ? fail(new Error(err.match(/ERROR:\s+(.*)/)?.[1] || err)) : ok(out.trim()));
    p.stdin.end(text);
  });
}
const send = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
const signIn = id => { const a = randomUUID(), r = randomUUID(); access.set(a, id); refresh.set(r, id); return { access_token: a, refresh_token: r, expires_in: 3600 }; };

async function api(req, res, url) {
  let raw = '';
  for await (const d of req) raw += d;
  const body = raw ? JSON.parse(raw) : {};
  if (url.pathname === '/auth/v1/token') {
    if (url.searchParams.get('grant_type') === 'refresh_token') {
      const id = refresh.get(body.refresh_token);
      refresh.delete(body.refresh_token);
      return id ? send(res, 200, signIn(id)) : send(res, 400, { msg: 'Invalid Refresh Token' });
    }
    const u = USERS[body.email];
    return u && u.pass === body.password ? send(res, 200, signIn(u.id)) : send(res, 400, { msg: 'Invalid login credentials' });
  }
  const fn = url.pathname.match(/^\/rest\/v1\/rpc\/(nmpp_[a-z]+)$/)?.[1], bearer = req.headers.authorization?.slice(7);
  if (!fn || Object.keys(body).some(k => !/^p_[a-z]+$/.test(k))) return send(res, 404, { message: 'not found' });
  if (bearer && !access.has(bearer)) return send(res, 401, { message: 'JWT expired' });
  const args = Object.entries(body).map(([k, v]) => `${k} => ${lit(v)}`).join(', ');
  try {
    const out = await sql(`begin; set local role ${bearer ? 'authenticated' : 'anon'}; set local "request.jwt.claims" = '${bearer ? JSON.stringify({ sub: access.get(bearer) }) : '{}'}';
      select to_jsonb(x) from (select public.${fn}(${args}) as v) y, lateral (select y.v) z(x); commit;`);
    if (out) send(res, 200, JSON.parse(out)); else send(res, 204);
  } catch (e) { send(res, /permission denied/.test(e.message) ? 403 : 400, { message: e.message }); }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (/^\/(rest|auth)\//.test(url.pathname)) return await api(req, res, url);
    if (url.pathname === '/config.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(process.env.SUPABASE_URL ? `window.NMPP_CLASS = ${JSON.stringify({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_KEY })};` : `window.NMPP_CLASS = { url: location.origin, key: 'local' };`); }
    const file = path.join(SITE, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(SITE + path.sep)) throw new Error('outside');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': `${TYPES[path.extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(data);
  } catch (e) { send(res, e.code === 'ENOENT' ? 404 : 500, { message: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
