import { WORKDAY_SCENES } from '../src/data/dialogueCampaign.ts';
import { SCENARIOS as adaptive, LEGACY_SCENARIOS as SCENARIOS } from '../src/data/scenarios.ts';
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
  await exec(file('docs/03-admin.sql'));
  const adminKey = 'oo_' + 'a'.repeat(43);
  const adminReport = async (key = adminKey, previous = false) =>
    (await q('select public.jc_admin_summary($1,$2) as result', [key, previous]))[0].result;
  await exec("set request.method='POST'; set role anon");
  await assert.rejects(adminReport(), { code: 'PT403' });
  await exec('reset role');
  await q("insert into jc_internal.admin_access(key_digest) values(sha256(convert_to($1,'UTF8')))", [
    adminKey,
  ]);
  await exec(file('docs/03-admin.sql'));
  await exec('set role anon');
  await assert.rejects(q('select * from jc_internal.admin_access'), { code: '42501' });
  for (const key of [null, '', 'oo_' + 'b'.repeat(43)])
    await assert.rejects(adminReport(key), { code: 'PT403' });
  await exec("set request.method='GET'");
  await assert.rejects(adminReport(), { code: 'PT403' });
  await exec("set request.method='POST'");
  const small = await adminReport();
  assert.equal(small.total, 2);
  assert.deepEqual(small.counts, { op_ssk: 2, an_ssk: 0, usk: 0 });
  assert.equal(small.direct, 0);
  assert.deepEqual(small.angles, {});
  assert.equal(Object.keys(small.topics).length, 15);
  assert.equal(small.topics[topics[0]].votes, 2);
  assert.equal(small.topics[topics[2]].votes, 1);
  assert.equal(small.topics[topics[3]].votes, 0);
  assert.deepEqual(small.topics[topics[0]].roles.usk, { total: 0, votes: 0, mine: 0 });
  for (const row of before) assert(!JSON.stringify(small).includes(row.id));
  const previous = await adminReport(adminKey, true);
  assert.equal(previous.total, 0);
  assert.equal(new Date(previous.end).valueOf() + 86400000, new Date(small.start).valueOf());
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
  const unsuppressed = await adminReport();
  assert.equal(unsuppressed.direct, 9);
  assert.equal(unsuppressed.angles['scen-fasting-prep']['prep-ward-handover'], 9);
  assert.deepEqual(unsuppressed.topics[topics[1]].roles.op_ssk, { total: 5, votes: 2, mine: 0 });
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
  assert.deepEqual((await adminReport()).topics[topics[1]].roles.usk, { total: 6, votes: 3, mine: 3 });
  await exec('reset role;set role authenticated');
  await assert.rejects(adminReport(), { code: '42501' });
  await assert.rejects(q('select * from public.jc_responses'), { code: '42501' });
  assert.deepEqual(x, await report());
  // Exercise every in-app clinical ID in each role on the disposable database only.
  await exec('reset role');
  const existing = await q('select * from public.jc_responses order by id');
  await exec('set role anon');
  for (const role of roles) {
    for (let option = 0; option < 3; option++) {
      const current = Object.fromEntries(SCENARIOS.map((s) => [s.id, s.options[option].id]));
      await add(votes(3), current, role);
    }
  }
  const updated = await report();
  assert.equal(updated.total, x.total + 9);
  const admin = await adminReport();
  assert.equal(admin.total, updated.total);
  for (const scenario of SCENARIOS) {
    for (const { id } of scenario.options) {
      assert(admin.angles[scenario.id][id] >= 3);
    }
  }
  await exec('reset role');
  const all = await q('select * from public.jc_responses order by id');
  const earlierIds = new Set(existing.map((row) => row.id));
  assert.deepEqual(
    all.filter((row) => earlierIds.has(row.id)),
    existing,
  );
  const migrate = () => exec(file('docs/04-article-interest.sql'));
  await migrate();
  await migrate();
  assert.deepEqual(
    await q('select id,role,votes,scenarios,created_at from public.jc_responses order by id'),
    all,
  );
  for (const role of roles) {
    const expected = new Set(
      WORKDAY_SCENES.flatMap((s) =>
        s
          .getTurn1Choices({ role, flags: {} })
          .flatMap((a) =>
            a.followUpChoices().flatMap((b) => [b.firstArticleId.slice(5), b.candidateId.slice(5)]),
          ),
      ),
    );
    const [row] = await q('select jc_internal.dialogue_options($1) as ids', [role]);
    assert.deepEqual(row.ids.sort(), [...expected].sort());
  }
  await exec('set role anon');
  assert.deepEqual(await report(), { ...updated, dialogue: {} });
  assert.deepEqual(await adminReport(), { ...admin, dialogue: {} });
  await assert.rejects(adminReport('bad'), { code: 'PT403' });
  await assert.rejects(q('select jc_internal.dialogue_totals(current_date,true)'), { code: '42501' });
  await assert.rejects(q('select dialogue from public.jc_responses'), { code: '42501' });
  const send = (ids, role = 'op_ssk') =>
    q('insert into public.jc_responses(id,role,votes,scenarios,dialogue) values($1,$2,$3,$4,$5)', [
      randomUUID(),
      role,
      JSON.stringify(votes(1)),
      JSON.stringify(answers),
      ids,
    ]);
  for (const ids of [[], ['99999999'], ['38600519', '38600519'], ['37303377'], [null]])
    await assert.rejects(send(ids), { code: '23514' });
  for (let i = 0; i < 3; i++) {
    await send(['38600519', '39164036']);
    await send(['39164036'], 'usk');
  }
  assert.deepEqual((await report()).dialogue, {});
  assert.deepEqual((await adminReport()).dialogue['38600519'], { chosen: 3, total: 3 });
  for (let i = 0; i < 3; i++) await send(['40767307']);
  assert.deepEqual((await report()).dialogue['38600519'], { chosen: 3, total: 6 });
  assert.deepEqual((await report()).dialogue['39164036'], { chosen: 6, total: 9 });
  assert.deepEqual((await adminReport(adminKey, true)).dialogue, {});
  assert.equal((await report()).total, updated.total + 9);
  await exec('reset role');
  const snapshot = await q('select * from public.jc_responses order by id');
  await exec(file('docs/05-adaptive-readings.sql'));
  await exec(file('docs/05-adaptive-readings.sql'));
  assert.deepEqual(await q('select * from public.jc_responses order by id'), snapshot);
  const map = Object.fromEntries(adaptive.map((s) => [s.topicId, s.options.map((o) => o.id)]));
  assert.deepEqual((await q('select jc_internal.reading_choices() as ids'))[0].ids, map);
  await exec('set role anon');
  await send(['38600519']);
  await exec(`set request.headers = '{"x-client-info":"evidenskompassen/3"}'`);
  await assert.rejects(add(votes(1), answers), { code: '23514' });
  const one = { [adaptive[0].id]: adaptive[0].options[0].id };
  await assert.rejects(add(votes(2), one), { code: '23514' });
  await assert.rejects(add(votes(1), { ...one, [adaptive[1].id]: adaptive[1].options[0].id }), {
    code: '23514',
  });
  await assert.rejects(add(votes(1), { [adaptive[0].id]: adaptive[1].options[0].id }), { code: '23514' });
  await add(votes(2), { ...one, [adaptive[1].id]: adaptive[1].options[0].id });
  await add(votes(3), Object.fromEntries(adaptive.slice(0, 3).map((s) => [s.id, s.options[0].id])));
  const oldReport = await report();
  const oldAdmin = await adminReport();
  await exec('reset role');
  const preMigrationRows = await q('select * from public.jc_responses order by id');
  const neutralMigration = file('supabase/migrations/20261217104314_neutral_topic_votes.sql');
  await exec(neutralMigration);
  await exec(neutralMigration);
  assert.deepEqual(await q('select * from public.jc_responses order by id'), preMigrationRows);
  await exec('set role anon');
  assert.deepEqual(await report(), oldReport);
  assert.deepEqual(await adminReport(), oldAdmin);
  // An older tab can still finish, but a new ballot cannot mix formats.
  await add(votes(1), one);
  const neutral = { ...votes(0), [topics[0]]: 'selected' };
  await assert.rejects(add(neutral, {}), { code: '23514' });
  await assert.rejects(
    add({ ...neutral, [topics[1]]: 'my_role' }, { ...one, [adaptive[1].id]: adaptive[1].options[0].id }),
    { code: '23514' },
  );
  const baseline = await adminReport();
  const submit = (s, o, role, ids) =>
    q('insert into public.jc_responses(id,role,votes,scenarios,dialogue) values($1,$2,$3,$4,$5)', [
      randomUUID(),
      role,
      JSON.stringify({ ...votes(0), [s.topicId]: 'selected' }),
      JSON.stringify({ [s.id]: o.id }),
      ids,
    ]);
  for (const ids of [['99999999'], ['33314605', '33314605'], ['39164036']])
    await assert.rejects(submit(adaptive[0], adaptive[0].options[0], 'op_ssk', ids), { code: '23514' });
  for (const s of adaptive)
    for (const o of s.options) for (const role of roles) await submit(s, o, role, [o.id]);
  const finalReport = await report();
  const finalAdmin = await adminReport();
  for (const id of topics) {
    const expected = baseline.topics[id].votes + 9;
    assert.equal(finalAdmin.topics[id].votes, expected);
    assert.equal(finalReport.topics[id].votes, expected);
    for (const role of roles) {
      const byRole = baseline.topics[id].roles[role].votes + 3;
      assert.equal(finalAdmin.topics[id].roles[role].votes, byRole);
      assert.equal(finalReport.topics[id].roles[role].votes, byRole);
      assert.equal(finalReport.topics[id].roles[role].mine, null);
    }
  }
  for (const s of adaptive)
    for (const o of s.options) {
      assert(finalReport.angles[s.id][o.id] >= 3);
      assert(finalReport.dialogue[o.id].chosen >= 3);
    }
  await assert.rejects(q('select * from public.jc_responses'), { code: '42501' });
  await assert.rejects(adminReport('bad'), { code: 'PT403' });
  assert.equal((await adminReport()).total, finalReport.total);
  console.log('PASS all 45 adaptive answers in three roles', finalReport.total);
  console.log('PASS', updated.start, updated.end, updated.total, 'including all prior ballots');
} catch (e) {
  console.error(e.message, e.position, e.where, e.actual, e.expected);
  process.exitCode = 1;
}
await db.close();
