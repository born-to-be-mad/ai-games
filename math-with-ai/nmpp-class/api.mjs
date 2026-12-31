// Calls to the local server and answers for a made-up pupil; shared by test.mjs and class.mjs.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const BASE = process.env.SUPABASE_URL || 'http://localhost:8130';
const post = async (url, body, token) => {
  const r = await fetch(BASE + url, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: process.env.SUPABASE_KEY || 'local', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const text = await r.text(), json = text ? JSON.parse(text) : null;
  if (!r.ok) throw Object.assign(new Error(json?.message || json?.msg), { status: r.status });
  return json;
};
export const rpc = (fn, body = {}, token) => post('/rest/v1/rpc/nmpp_' + fn, body, token);
export const login = async (email, password) => (await post('/auth/v1/token?grant_type=password', { email, password })).access_token;

const box = vm.createContext({});
for (const f of ['lang', 'math', 'explain', 'explain-lit', 'explain-lit-lt', 'lit']) vm.runInContext(readFileSync(path.resolve(import.meta.dirname, `../nmpp-4kl/${f}.js`), 'utf8'), box, { filename: f });
const { buildMath, buildLit } = box.NMPP;
export const build = t => t.subject === 'math' ? buildMath(t.seed) : buildLit(t.variant, t.seed);
export function answer(q, right) {
  if (q.type === 'text') return [];
  if (q.type === 'choice') return right ? q.ans : (q.ans + 1) % q.options.length;
  if (q.type === 'checks') return right ? [...q.ans] : q.ans.slice(1);
  if (q.type === 'input') return q.fields.map(f => right ? String(f.ans) : '7');
  if (q.type === 'digits') return q.rows.flatMap(r => r === 'line' ? [] : r.filter(c => c.a !== undefined)).map((c, i) => right || i ? c.a : c.a === '1' ? '2' : '1');
  const a = q.type === 'match' ? [...q.ans] : q.items.map((_, i) => i);
  if (!right) [a[0], a[1]] = [a[1], a[0]];
  return a;
}
