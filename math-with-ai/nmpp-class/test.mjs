// Access rules and edge cases of schema.sql. Needs the local database and dev-server.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID as uuid } from 'node:crypto';
import { rpc, login } from './api.mjs';

const A = await login('mokytoja@example.test', 'pamoka-4a'), B = await login('mokytojas@example.test', 'pamoka-4b');
const make = (o = {}, who = A) => rpc('create', { p_label: '4a', p_subject: 'math', p_mode: 'exam', p_variant: 1, p_size: 30, ...o }, who);
const watch = (id, have = [], who = A) => rpc('watch', { p_test: id, p_have: have }, who);
const result = { content: 2, status: 'done', ms: 1000, items: [{ g: 1 }] };
const fails = (p, msg) => assert.rejects(p, e => e.message.includes(msg) || assert.fail(`expected ${msg}, got ${e.message}`));
const joined = async (seat = 1, o) => { const id = await make(o), { code } = await watch(id), token = uuid(); await rpc('join', { p_code: code, p_seat: seat, p_token: token }); return { id, code, token, me: { p_test: id, p_seat: seat, p_token: token } }; };

test('without a sign-in teacher functions and inner functions are closed', async () => {
  const { id } = await joined();
  for (const [f, b] of [['tests', {}], ['watch', { p_test: id, p_have: [] }], ['close', { p_test: id }], ['free', { p_test: id, p_seat: 1 }], ['delete', { p_test: id }], ['create', { p_label: 'x', p_subject: 'math', p_mode: 'exam', p_variant: 1, p_size: 3 }], ['purge', {}], ['open', { p_code: 'AAAAAA' }], ['own', { p_test: id }]])
    await fails(rpc(f, b), 'permission denied');
  for (const f of ['purge', 'open', 'own']) await fails(rpc(f, f === 'purge' ? {} : f === 'open' ? { p_code: 'A' } : { p_test: id }, A), 'permission denied');
});
test('another teacher sees and changes nothing', async () => {
  const { id } = await joined();
  assert(!(await rpc('tests', {}, B)).some(x => x.id === id));
  for (const [f, b] of [['watch', { p_have: [] }], ['close', {}], ['free', { p_seat: 1 }], ['delete', {}]]) await fails(rpc(f, { p_test: id, ...b }, B), 'no_test');
  assert.equal((await watch(id)).seats.length, 1);
});
test('one number, thirty browsers at once: exactly one gets it', async () => {
  const id = await make(), { code } = await watch(id);
  const r = await Promise.allSettled(Array.from({ length: 30 }, () => rpc('join', { p_code: code.toLowerCase(), p_seat: 5, p_token: uuid() })));
  assert.equal(r.filter(x => x.status === 'fulfilled').length, 1);
  assert(r.filter(x => x.status === 'rejected').every(x => x.reason.message === 'seat_taken'));
});
test('wrong code and wrong number', async () => {
  const id = await make({ p_size: 3 }), { code } = await watch(id);
  await fails(rpc('peek', { p_code: 'zzz' }), 'no_test');
  for (const s of [0, 4, null]) await fails(rpc('join', { p_code: code, p_seat: s, p_token: uuid() }), 'bad_seat');
  const p = await rpc('peek', { p_code: code });
  assert.deepEqual(Object.keys(p).sort(), ['mode', 'size', 'subject', 'taken', 'variant']);
});
test('a result needs the right secret, the first one stays, repeats are harmless', async () => {
  const { id, me } = await joined();
  await fails(rpc('submit', { ...me, p_token: uuid(), p_result: result }), 'no_seat');
  await rpc('submit', { ...me, p_result: result });
  await rpc('submit', { ...me, p_result: { ...result, ms: 5 } });
  await rpc('progress', { ...me, p_done: 9 });
  const [s] = (await watch(id)).seats;
  assert.equal(s.result.ms, 1000);
  assert.equal(s.done, 0);
  assert.equal(s.token, undefined);
  assert.equal((await watch(id, [1])).seats[0].result, null);
});
test('broken and oversized results are refused', async () => {
  const { me } = await joined();
  for (const r of [null, 5, [], {}, { items: 'x' }, { items: ['x'.repeat(50000)] }]) await fails(rpc('submit', { ...me, p_result: r }), 'bad_result');
});
test('a closed test takes no new pupils but takes late results', async () => {
  const { id, code, me } = await joined();
  await rpc('close', { p_test: id }, A);
  await fails(rpc('join', { p_code: code, p_seat: 2, p_token: uuid() }), 'no_test');
  await rpc('submit', { ...me, p_result: result });
  assert((await watch(id)).seats[0].sent_at);
});
test('a freed number can be taken again, the old browser cannot write into it', async () => {
  const { id, code, me } = await joined();
  await rpc('free', { p_test: id, p_seat: 1 }, A);
  await rpc('join', { p_code: code, p_seat: 1, p_token: uuid() });
  await fails(rpc('submit', { ...me, p_result: result }), 'no_seat');
});
test('variant 0 has one set of numbers for the class; bad settings are refused', async () => {
  const x = await watch(await make({ p_variant: 0 }));
  assert(x.seed >= 1000);
  assert.match(x.code, /^[BCDFGHJKLMNPRSTV]{6}$/);
  for (const o of [{ p_size: 0 }, { p_size: 41 }, { p_label: ' ' }, { p_subject: 'x' }, { p_mode: 'fix' }]) await assert.rejects(make(o));
});
test('text with quotes stays text', async () => {
  const label = `4a'); drop table x;--<b>`;
  assert.equal((await watch(await make({ p_label: label }))).label, label);
});
test('delete removes the test', async () => {
  const { id, me } = await joined();
  await rpc('delete', { p_test: id }, A);
  await fails(watch(id), 'no_test');
  await fails(rpc('submit', { ...me, p_result: result }), 'no_seat');
});
