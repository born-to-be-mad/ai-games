// A made-up class for the local server: node class.mjs CODE [from] [to] [seconds per task]
import { randomUUID } from 'node:crypto';
import { rpc, build, answer } from './api.mjs';

const [code, from = 1, to = 30, pace = 0.2] = process.argv.slice(2);
const nap = s => new Promise(r => setTimeout(r, s * 1000));
async function pupil(seat) {
  const token = randomUUID(), skill = 0.45 + seat % 10 / 20;
  await nap(Math.random() * 2);
  const t = await rpc('join', { p_code: code, p_seat: seat, p_token: token }), me = { p_test: t.test, p_seat: seat, p_token: token };
  const qs = build(t), items = [];
  let done = 0;
  for (const [i, q] of qs.entries()) {
    await nap(pace * (0.5 + Math.random()));
    items.push({ g: answer(q, Math.random() < skill - i / 80), ms: Math.round(30000 + Math.random() * 150000), hints: 0, tries: 0 });
    if (q.pts) done++;
    if (i % 4 === 0) await rpc('progress', { ...me, p_done: done });
  }
  await rpc('submit', { ...me, p_result: { content: 2, status: seat % 13 ? 'done' : 'timeout', ms: items.reduce((s, x) => s + x.ms, 0), items } });
}
const r = await Promise.allSettled(Array.from({ length: to - from + 1 }, (_, i) => pupil(+from + i)));
console.log(`sent: ${r.filter(x => x.status === 'fulfilled').length}`, r.filter(x => x.status === 'rejected').map(x => x.reason.message));
