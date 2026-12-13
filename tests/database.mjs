import { DEFAULT_TOPICS } from '../src/data/topics.ts';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const db = new PGlite();
const exec = (s) => db.exec(s);
const q = async (s, p = []) => (await db.query(s, p)).rows;
const file = (n) => fs.readFileSync(n, 'utf8');
try {
  await exec(
    'create role anon;create role authenticated;grant usage on schema public to anon,authenticated;',
  );
  await exec(file('docs/supabase-schema.sql'));
  const topics = DEFAULT_TOPICS.map((t) => t.id);
  await exec(
    'grant select on public.jc_responses to anon,authenticated; create policy "Allow reading anonymous survey aggregates" on public.jc_responses for select to anon,authenticated using(true)',
  );
  const votes = (n) => Object.fromEntries(topics.map((v, i) => [v, i < n ? 'whole_team' : 'skip']));
  const answers = {
    'scen-positioning': 'pos-roles',
    'scen-fasting-prep': 'prep-fasting-thirst',
    'scen-pediatric-team': 'ped-workflow-team',
  };
  const add = async (votes, angles = answers, role = 'op_ssk') =>
    q('insert into public.jc_responses(id,role,votes,scenarios) values($1,$2,$3::jsonb,$4::jsonb)', [
      randomUUID(),
      role,
      JSON.stringify(votes),
      JSON.stringify(angles),
    ]);
  await add(votes(2));
  await add(JSON.stringify(votes(3)));
  const before = await q('select * from public.jc_responses order by id');
  await exec(file('docs/01-summary.sql'));
  await exec(file('docs/02-private.sql'));
  await exec(file('docs/01-summary.sql'));
  await exec(file('docs/02-private.sql'));
  assert.deepEqual(before, await q('select * from public.jc_responses order by id'));
  const report = async () => (await q('select public.jc_summary() as result'))[0].result;
  await exec('set role anon');
  await assert.rejects(q('select * from public.jc_responses'), { code: '42501' });
  await assert.rejects(q('select * from jc_internal.ballot_versions'), { code: '42501' });
  assert.deepEqual((await report()).topics, {});
  assert.equal((await report()).total, 2);
  await exec(`set request.headers = '{"x-client-info":"evidenskompassen/2"}'`);
  for (const bad of [votes(0), votes(4), { ...votes(3), x: 'skip' }, { ...votes(1), [topics[0]]: 'unknown' }])
    await assert.rejects(add(bad), { code: '23514' });
  await assert.rejects(add(votes(2), {}), { code: '23514' });
  await assert.rejects(add(votes(2), { ...answers, unexpected: 'x' }), { code: '23514' });
  const roles = ['op_ssk', 'an_ssk', 'usk'];
  for (let j = 0; j < 3; j++)
    for (const role of roles)
      await add(
        votes(1),
        {
          'scen-positioning': ['pos-roles', 'pos-nerve-skin', 'pos-ergo-materials'][j],
          'scen-fasting-prep': 'prep-ward-handover',
          'scen-pediatric-team': 'ped-workflow-team',
        },
        role,
      );
  let x = await report();
  assert.equal(x.total, 11);
  assert.deepEqual(x.topics, {});
  assert.deepEqual(x.angles['scen-positioning'], {
    'pos-roles': 3,
    'pos-nerve-skin': 3,
    'pos-ergo-materials': 3,
  });
  assert.equal(x.angles['scen-fasting-prep'], undefined);
  for (let j = 0; j < 3; j++)
    for (const role of roles) await add({ ...votes(0), [topics[1]]: 'my_role' }, answers, role);
  x = await report();
  assert.equal(x.topics[topics[0]].votes, 11);
  assert.equal(x.topics[topics[1]].votes, 11);
  assert.equal(x.topics[topics[1]].roles.op_ssk.mine, null);
  assert.equal(x.topics[topics[2]], undefined);
  assert.equal(x.topics[topics[0]].roles.op_ssk.mine, null);
  assert.deepEqual(x.counts, { op_ssk: 8, an_ssk: 6, usk: 6 });
  await exec('reset role;set role authenticated');
  await assert.rejects(q('select * from public.jc_responses'), { code: '42501' });
  assert.deepEqual(x, await report());
  console.log('PASS', x.start, x.end, x.total);
} catch (e) {
  console.error(e.message, e.position, e.where, e.actual, e.expected);
  process.exitCode = 1;
}
await db.close();
