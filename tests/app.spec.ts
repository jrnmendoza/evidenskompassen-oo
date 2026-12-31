import { rankReadings } from '../src/lib/readings';
import { readFile } from 'node:fs/promises';
import { test as base, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DEFAULT_SYNC_CONFIG as config } from '../src/config';
import { getCandidate, LEADS, CANDIDATE_ARTICLES } from '../src/data/candidates';
import { WORKDAY_SCENES } from '../src/data/dialogueCampaign';
import { startDay } from '../src/lib/workday';
import { ROLES } from '../src/data/roles';
import { SCENARIOS } from '../src/data/scenarios';
import { DEFAULT_TOPICS, originLabel } from '../src/data/topics';
import { SAMPLE_REPORT } from '../src/data/sampleResponses';

const endpoint = config.supabaseUrl + '/rest/v1/jc_responses';
const summary = config.supabaseUrl + '/rest/v1/rpc/jc_summary';
const key = 'oo_jc_submissions_v1';
const adminEndpoint = config.supabaseUrl + '/rest/v1/rpc/jc_admin_summary';

// Fail closed. Only the local preview is allowed onto the network.
const test = base.extend<{
  backend: { rows: Record<string, unknown>[]; posts: number; report?: typeof SAMPLE_REPORT };
}>({
  backend: [
    async ({ page, context, baseURL }, use) => {
      const backend = {
        report: undefined as typeof SAMPLE_REPORT | undefined,
        rows: [] as Record<string, unknown>[],
        posts: 0,
      };
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && !(m.location().url === adminEndpoint && m.text().includes('403')))
          errors.push(m.text());
      });
      await context.route('**/*', async (route) => {
        const req = route.request();
        const url = req.url();
        if (url.startsWith(baseURL + '/')) return route.continue();
        if (url === summary && req.method() === 'GET')
          return route.fulfill({
            json: backend.report ?? {
              total: backend.rows.length,
              start: '2026-12-01',
              end: '2027-05-31',
              counts: null,
              topics: {},
              angles: {},
              hasLegacy: false,
            },
          });
        if (url === endpoint && req.method() === 'POST') {
          backend.posts++;
          const headers = req.headers();
          expect(headers).toMatchObject({
            'content-type': 'application/json',
            apikey: config.supabaseAnonKey,
            authorization: 'Bearer ' + config.supabaseAnonKey,
            prefer: 'return=minimal',
            'x-client-info': 'evidenskompassen/3',
          });
          const body = req.postDataJSON();
          expect(Object.keys(body).sort()).toEqual([
            'created_at',
            ...(body.dialogue ? ['dialogue'] : []),
            'id',
            'role',
            'scenarios',
            'votes',
          ]);
          expect(body.id).toMatch(/^[a-f0-9-]{36}$/);
          expect(new Date(body.created_at).toISOString()).toBe(body.created_at);
          expect(Object.keys(body.votes).sort()).toEqual(DEFAULT_TOPICS.map((t) => t.id).sort());
          const votes = Object.entries(body.votes).filter(([, v]) => v !== 'skip');
          expect(votes.length).toBeGreaterThan(0);
          expect(votes.length).toBeLessThanOrEqual(3);
          expect(Object.keys(body.scenarios).sort()).toEqual(votes.map(([id]) => 'angle-' + id).sort());
          expect(Object.values(body.votes).every((v) => ['skip', 'selected'].includes(String(v)))).toBe(true);
          backend.rows.unshift(body);
          return route.fulfill({ status: 201 });
        }
        errors.push(req.method() + ' ' + url);
        await route.abort();
      });
      await use(backend);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

async function checkPage(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Wait for layout transitions to finish. Dialogue blinks and head movements loop.
    const finite = document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity);
    await Promise.allSettled(finite.map((a) => a.finished));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect
    .soft(
      violations.map((v) => ({
        rule: v.id,
        elements: v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
      })),
    )
    .toEqual([]);
}

function openingButton(page: Page, scene: number, role: (typeof ROLES)[number]['id'], index: number) {
  const opening = WORKDAY_SCENES[scene].getTurn1Choices(startDay(role))[index];
  return page.locator('.choice').getByText(opening.label, { exact: true });
}

async function toFullList(page: Page) {
  await page.locator('.modes button').last().click();
  for (let i = 0; i < 5; i++) await page.locator('.duel-tools .btn').click();
  await expect(page.locator('.vote-row')).toHaveCount(15);
}

async function ballot(page: Page) {
  const count = page.locator('.vote-actions');
  await expect(count).toContainText('0 / 3 valda');
  await expect(count.locator('.primary')).toBeDisabled();
  const options = page.locator('button.vote-row[aria-pressed]');
  await expect(page.locator('.ballot')).not.toContainText(/Min roll|Hela teamet/);
  await expect(options).toHaveCount(15);
  await expect(options.locator('strong')).toHaveText(DEFAULT_TOPICS.map((t) => t.title));
  for (let i = 0; i < 3; i++) await options.nth(i).click();
  await expect(count).toContainText('3 / 3 valda');
  await expect(options.nth(3)).toBeDisabled();
  const another = options.first();
  await expect(another).toHaveAttribute('aria-pressed', 'true');
  await another.click();
  await expect(count).toContainText('2 / 3 valda');
  await another.click();
  await page.getByText('Visa mina val').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await checkPage(page);
  await page
    .getByRole('button', { name: /^Ta bort/ })
    .first()
    .click();
  await expect(count).toContainText('2 / 3 valda');
  await another.click();
  await checkPage(page);
  await count.locator('.primary').click();
}

test('dialogue, branch references, undo, article return, direct questions and masked summary', async ({
  page,
  backend,
}) => {
  await page.goto('/survey.html');
  await checkPage(page);
  await expect(page.locator('nav button')).toHaveText(['Spela', 'Insikter', 'Artiklar']);
  await page.locator('.role-card').first().click();
  await checkPage(page);
  await page.locator('.modes button').first().click();
  await expect(page.locator('#situation .scene-copy')).toContainText('minst 30 minuter');
  await expect(page.locator('#situation .scene-copy')).toContainText('21:00');
  await expect(page.getByRole('meter')).toHaveCount(4);
  await checkPage(page);
  for (const [i, first, second] of [
    [0, 0, 0],
    [1, 0, 0],
    [2, 1, 0],
    [3, 2, 1],
  ]) {
    const proceed = page.locator('.continue');
    await expect(page.locator('#scene-title')).toBeFocused();
    if (i === 1) await expect(page.locator('#situation .context')).toContainText('1+1+1 & ute-team');
    if (i === 3) await expect(page.locator('.scene')).not.toContainText('Journal Club');
    await proceed.click();
    if (!i) {
      await expect(page.locator('#speaker')).toHaveText('Astrid, 83 år');
      await expect(page.locator('.portrait.speaking')).toHaveAttribute('data-person', 'astrid');
      await expect(page.locator('.portrait.speaking')).toHaveAttribute('data-expression', 'concerned');
      await checkPage(page);
      await page.locator('.log-button').click();
      const log = page.getByRole('dialog');
      await expect(log.locator('.line')).toHaveCount(1);
      await expect(log).toContainText('minst 30 minuter');
      await checkPage(page);
      await page.keyboard.press('Escape');
      await expect(page.locator('.log-button')).toBeFocused();
    }
    await proceed.click();
    await expect(page.locator('#speaker')).toHaveText('Kollega i salsteamet');
    await expect(page.locator('.choice')).toHaveCount(i === 0 || i === 2 ? 4 : 3);
    await openingButton(page, i, 'op_ssk', first).click();
    await expect(page.locator('#last-action strong')).toHaveText('Ditt val · Operationssjuksköterska');
    if (i === 0) {
      await page.getByText('Ångra val').click();
      await expect(page.getByRole('meter').first()).toHaveAttribute('aria-valuenow', '60');
      await openingButton(page, i, 'op_ssk', first).click();
      await expect(page.getByRole('meter').first()).toHaveAttribute('aria-valuenow', '70');
      await proceed.click();
      await page.locator('.next-turn').getByText('Tillbaka').click();
      await expect(page.locator('#speaker')).toHaveText('Astrid, 83 år');
      await expect(page.locator('.portrait.speaking')).toHaveAttribute('data-expression', 'warm');
      await expect(page.getByRole('meter').first()).toHaveAttribute('aria-valuenow', '70');
    }
    await proceed.click();
    await expect(page.locator('.choice')).toHaveCount(2);
    await page.locator('.choice').nth(second).click();
    if (i === 1) {
      await expect(page.locator('.portrait[data-person="leo"]')).toHaveAttribute(
        'data-expression',
        'speaking',
      );
      await expect(page.locator('.portrait.listening[data-expression="warm"]')).toHaveCount(2);
      const face = page.locator('.portrait.speaking .portrait-art');
      if (await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        await expect(face).toHaveCSS('animation-name', 'none');
      } else {
        await expect(face).toHaveCSS('background-position', '100% 100%');
      }
    }
    if (i === 0) {
      await expect(page.locator('.evidence .row a')).toHaveAttribute('href', /39164036/);
      await expect(page.locator('.evidence .companion a').first()).toHaveAttribute('href', /33314605/);
      await expect(page.locator('.evidence .companion a').last()).toHaveAttribute('href', /32501251/);
      await checkPage(page);
      await page.locator('.research-fold summary').click();
      await page.getByRole('button', { name: /Visa i artikelbanken/ }).click();
      await expect(page.locator('.paper').first()).toContainText('PMID 39164036');
      await expect(page.locator('article')).toHaveCount(8);
      await page.getByText('Spela', { exact: true }).click();
      await page.locator('.log-button').click();
      await expect(page.getByRole('dialog').locator('.own')).toHaveCount(2);
      await page.keyboard.press('Escape');
    }
    await expect(page.locator('.evidence h3')).toContainText('Relaterad forskning');
    await expect(page.locator('.evidence .row a')).toHaveAttribute('href', /pubmed.ncbi.nlm.nih.gov/);
    await page.locator('.next-turn .primary').click();
  }
  await page.locator('.round-history summary').first().click();
  await page.locator('.chronicle summary').click();
  const references = page.locator('.chronicle .evidence .row a');
  await expect(references).toHaveCount(4);
  await expect(references.nth(1)).toHaveAttribute('href', /34299991/);

  await expect(page.locator('.vote-row')).toHaveCount(15);
  await ballot(page);
  expect(backend.posts).toBe(0);
  for (let i = 0; i < 3; i++)
    await page
      .locator('.scenario-choice')
      .filter({ hasText: SCENARIOS[i].options[2 - i].label })
      .click();
  await page.getByText('Spara mitt svar').click();
  await expect(page.locator('.thanks')).toContainText('Tack för din röst');
  expect(backend.posts).toBe(1);
  const local = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  expect(local).toBeNull();
  expect(backend.rows[0]).toMatchObject({
    role: 'op_ssk',
    scenarios: {
      'angle-fasting-thirst-prep': '40688262',
      'angle-positioning-safety': '21841719',
      'angle-amputation-gabapentin': '41089633',
    },
  });
  const ids = backend.rows[0].dialogue as string[];
  expect(ids).toEqual([...new Set(ids)].sort());
  expect(ids).toEqual(['28437261', '38187220', '38581363', '41089633']);
  expect(ids.length).toBeLessThanOrEqual(8);
  await page.locator('.chronicle summary').click();
  await expect(references).toHaveCount(4);
  await expect(references.last()).toHaveAttribute('href', /41089633/);
  await page.locator('.chronicle .evidence .row button').last().click();
  await expect(page.locator('.paper').first()).toContainText('PMID 41089633');
  await page.getByText('Spela', { exact: true }).click();
  await expect(page.locator('.thanks')).toBeVisible();
  expect(backend.posts).toBe(1);
  await checkPage(page);
  await page.getByText('Se Insikter').click();
  await expect(page.locator('.source')).toContainText('1 mottaget svar');
  await expect(page.locator('.tally strong')).toHaveCount(0);
  await expect(page.locator('.recommendation')).toHaveCount(0);
  await expect(page.locator('.signals span')).toHaveCount(0);
});

test('each scene in the material, supervision and follow-up route opens its own paper without voting', async ({
  page,
  backend,
}) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').nth(1).click();
  await page.locator('.modes button').first().click();
  const route = [
    [0, 1, '39164036'],
    [2, 0, '40767307'],
    [1, 0, '38187220'],
    [2, 1, '41089633'],
  ] as const;
  const proceed = page.locator('.continue');
  const choices = page.locator('.choice');
  const evidence = page.locator('.evidence');
  const sources: string[][] = [];
  for (const [i, [first, second, pmid]] of route.entries()) {
    for (let n = 0; n < 2; n++) await proceed.click();
    if (i === 2) {
      // The other previously uncited branch is a private conversation after speaking up.
      await openingButton(page, i, 'an_ssk', 2).click();
      await proceed.click();
      await choices.first().click();
      await expect(evidence.locator('.row a')).toHaveAttribute('href', /39189845/);
      await page.getByText('Ångra val').click();
      await page.getByText('Ångra val').click();
    }
    await openingButton(page, i, 'an_ssk', first).click();
    await proceed.click();
    await choices.nth(second).click();
    await expect(evidence.locator('.row a')).toHaveAttribute(
      'href',
      'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/',
    );
    sources.push(
      await evidence.locator('a').evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')!)),
    );
    await page.locator('.next-turn .primary').click();
  }
  await page.locator('.round-history > summary').click();
  await page.locator('.chronicle > summary').click();
  await expect(evidence).toHaveCount(4);
  await expect(page.locator('.chronicle')).not.toContainText('inget enkelt forskningsfacit');
  await checkPage(page);
  for (const [i, [, , pmid]] of route.entries()) {
    const row = evidence.nth(i);
    expect(await row.locator('a').evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')!))).toEqual(
      sources[i],
    );
    await row.getByRole('button', { name: /Visa i artikelbanken/ }).click();
    const paper = page.locator('.paper').first();
    await expect(paper).toContainText('Från ditt vägval');
    await expect(paper).toContainText('PMID ' + pmid);
    await expect(paper.locator('.discussion')).toBeVisible();
    await expect(page.locator('.paper a[href="' + sources[i][0] + '"]')).toHaveCount(1);
    if (i === 1) {
      await checkPage(page);
      await page.getByText('Återställ filter').click();
      await expect(page.locator('.paper')).toHaveCount(CANDIDATE_ARTICLES.length);
      await expect(page.locator('.paper[data-featured]')).toHaveCount(0);
    }
    await page.getByText('Spela', { exact: true }).click();
    await expect(row).toBeVisible();
    const related = row.locator('.companion button');
    await expect(related).toHaveCount(sources[i].length - 1);
    for (const [j, href] of sources[i].slice(1).entries()) {
      await related.nth(j).click();
      await expect(
        page
          .locator('.paper')
          .first()
          .getByRole('link', { name: /PubMed/ }),
      ).toHaveAttribute('href', href);
      await page.getByText('Spela', { exact: true }).click();
      await expect(row).toBeVisible();
    }
    await expect(page.locator('.vote-actions')).toContainText('0 / 3 valda');
  }
  expect(backend.posts).toBe(0);
});

test('five groups cover all 15 topics once and skipping casts no votes', async ({ page, backend }) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').nth(1).press('Enter');
  await page.locator('.modes button').nth(1).press('Enter');
  await expect(page.locator('.duel-option')).toHaveCount(3);
  await checkPage(page);
  const titles: string[] = [];
  for (let i = 1; i <= 5; i++) {
    await expect(page.locator('.duel-table h1')).toContainText('Grupp ' + i + ' av 5');
    titles.push(...(await page.locator('.duel-option strong').allTextContents()));
    await page.locator('.duel-tools .btn').press('Enter');
  }
  expect(titles.sort()).toEqual(DEFAULT_TOPICS.map((t) => t.title).sort());
  await ballot(page);
  await page.getByText('Tillbaka', { exact: true }).click();
  await expect(page.locator('.vote-actions')).toContainText('3 / 3 valda');
  await page.locator('.vote-actions .primary').click();
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.scenario-choice')).toHaveCount(3);
    if (!i) await checkPage(page);
    await page.locator('.scenario-choice').filter({ hasText: SCENARIOS[i].options[i].label }).press('Enter');
  }
  expect(backend.posts).toBe(0);
  await page.getByText('Spara mitt svar').press('Enter');
  await expect(page.locator('.thanks')).toBeVisible();
  expect(backend.posts).toBe(1);
  expect(backend.rows[0]).toMatchObject({
    role: 'an_ssk',
    scenarios: {
      'angle-fasting-thirst-prep': '41257406',
      'angle-positioning-safety': '21841719',
      'angle-amputation-gabapentin': '41041431',
    },
  });
  await page.getByText('Till starten').click();
  await expect(page.locator('.role-card')).toHaveCount(3);
});

test('all nine clinical article buttons open the right paper without picking an answer or voting', async ({
  page,
  backend,
}) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await toFullList(page);
  const rows = page.locator('.vote-row');
  for (let n = 0; n < 3; n++) await rows.nth(n).click();
  await page.locator('.vote-actions .primary').click();
  const options = page.locator('.scenario-option');
  const review = page.locator('.scenario-readings li');
  const backToGame = () => page.getByText('Spela', { exact: true }).click();
  for (const [index, question] of SCENARIOS.slice(0, 3).entries()) {
    await expect(options).toHaveCount(3);
    await expect(options.locator('.role-example')).toHaveCount(0);
    const examples = page.getByRole('button', { name: 'Visa exempel för alla alternativ' });
    await examples.click();
    await expect(options.locator('.role-example')).toHaveCount(3);
    await page.getByRole('button', { name: 'Dölj exempel' }).click();
    await expect(options.locator('.role-example')).toHaveCount(0);
    await examples.click();
    for (const option of question.options) {
      const card = options.filter({ hasText: option.label });
      const study = getCandidate(option.candidateId);
      await expect(card).toContainText(option.label);
      await expect(card.locator('.role-example')).toContainText(option.examples.op_ssk);
      await card.getByRole('button', { name: /^Artikel om/ }).click();
      const paper = page.locator('.paper[data-featured]');
      await expect(paper.locator('h2')).toHaveText(study.title);
      await expect(paper.locator('a').first()).toHaveAttribute('href', study.pubmedUrl);
      await expect(paper.locator('.discussion')).toContainText(study.discussionPrompt);
      await backToGame();
      await expect(card).toContainText(option.label);
      await expect(page.locator('.scenario-choice[aria-pressed=true]')).toHaveCount(0);
    }
    await options.filter({ hasText: question.options[index].label }).locator('.scenario-choice').click();
  }
  await expect(review).toHaveCount(3);
  await checkPage(page);
  await page.getByText('Tillbaka', { exact: true }).click();
  await expect(
    options.filter({ hasText: SCENARIOS[2].options[2].label }).locator('.scenario-choice'),
  ).toHaveAttribute('aria-pressed', 'true');
  await options.filter({ hasText: SCENARIOS[2].options[0].label }).locator('.scenario-choice').click();
  const chosen = [SCENARIOS[0].options[0], SCENARIOS[1].options[1], SCENARIOS[2].options[0]];
  for (const [i, answer] of chosen.entries()) {
    await expect(review.nth(i)).toContainText(answer.label);
    await expect(review.nth(i).locator('.row a')).toHaveAttribute(
      'href',
      getCandidate(answer.candidateId).pubmedUrl,
    );
  }
  await page.locator('.scenario details summary').click();
  await review.nth(1).locator('.row button').click();
  await expect(page.locator('.paper').first()).toContainText('PMID 21841719');
  await backToGame();
  await expect(page.locator('.scenario .vote-topic')).toHaveCount(3);
  expect(backend.posts).toBe(0);
  await page.getByText('Spara mitt svar').click();
  await expect(page.locator('.thanks')).toBeVisible();
  expect(backend.rows[0].scenarios).toEqual(
    Object.fromEntries(SCENARIOS.slice(0, 3).map((q, i) => [q.id, chosen[i].id])),
  );
  await expect(review).toHaveCount(3);
  for (const [i, answer] of chosen.entries()) {
    await expect(review.nth(i)).toContainText(answer.evidenceNote);
    await expect(review.nth(i).locator('.row a')).toHaveAttribute(
      'href',
      getCandidate(answer.candidateId).pubmedUrl,
    );
  }
  await review.last().locator('.row button').click();
  await expect(page.locator('.paper').first()).toContainText('PMID 41089633');
  await backToGame();
  await expect(page.locator('.thanks')).toBeVisible();
  expect(backend.posts).toBe(1);
});

test('separate example data, cross-role filters, library search and archive', async ({ page, backend }) => {
  await page.goto('/survey.html');
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.empty')).toBeVisible();
  await checkPage(page);
  await page.getByText('Visa exempeldata').click();
  await expect(page.locator('.tally strong')).toHaveText(['12', '12', '12']);
  await expect(page.locator('.top-topics .reading > a')).toHaveCount(2);
  await expect(page.getByLabel(/CSV/)).toHaveCount(0);
  await page.locator('.compare select').selectOption('bridges');
  await expect(page.locator('.compare > details')).toHaveCount(2);
  await page.locator('.compare select').selectOption('focus');
  await page.locator('.compare > details > summary').first().click();
  await page.locator('.angles summary').first().click();
  await expect(page.locator('.angles details').first().locator('a')).toHaveCount(3);
  await expect(page.locator('.angles a').first()).toHaveAttribute('href', /33314605/);
  await checkPage(page);
  await page.getByText(/Visa riktiga svar/).click();
  await expect(page.locator('.empty')).toBeVisible();
  await page.getByText('Artiklar', { exact: true }).click();
  await expect(page.locator('.paper')).toHaveCount(CANDIDATE_ARTICLES.length);
  await page.getByRole('searchbox').fill('39164036');
  await expect(page.locator('.paper')).toHaveCount(1);
  await checkPage(page);
  await page.getByText('Återställ filter').click();
  await page.getByLabel('Svenska studier').check();
  await expect(page.locator('.paper')).toHaveCount(21);
  await page.getByText(/Diskuterade \(/).click();
  await expect(page.locator('.paper')).toHaveCount(8);
  await checkPage(page);
  expect(backend.posts).toBe(0);
});

test('CSV contains visible aggregates only and ignores old local records', async ({ page, backend }) => {
  backend.report = { ...SAMPLE_REPORT, start: '2026-12-01', end: '2027-05-31', hasLegacy: true };
  await page.addInitScript(
    (k) =>
      localStorage.setItem(k, JSON.stringify([{ id: 'existing', role: 'usk', votes: {}, scenarios: {} }])),
    key,
  );
  await page.goto('/survey.html');
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.source')).toContainText('36 mottagna svar');
  await expect(page.getByLabel(/som JSON/)).toHaveCount(0);
  await expect(page.locator('.top-topics .reading > a').first()).toHaveAttribute('href', /21841719/);
  await page.locator('.top-topics .reading summary').first().click();
  await expect(page.locator('.top-topics .reading').first()).toContainText('Kliniska vinklar 51 av 85');
  await expect(page.getByText('Äldre röster ingår', { exact: false })).toBeVisible();
  await expect(page.locator('.meeting li')).toHaveCount(6);
  const csvDownload = page.waitForEvent('download');
  await page.getByLabel(/som CSV/).click();
  const csv = await readFile(await (await csvDownload).path(), 'utf8');
  expect(csv.split('\n')).toHaveLength(7);
  expect(csv).toContain('Antal röster');
  expect(csv).not.toContain('existing');
  await page.locator('.top-topics .reading button').first().click();
  await expect(page.locator('.paper').first()).toContainText('Läsförslag från Insikter');
  await expect(page.locator('.paper').first()).toContainText('21841719');
});

test('keyboard focus and storage fallback when the network is unavailable', async ({ page, browserName }) => {
  // macOS WebKit uses Option+Tab to include links and controls in keyboard navigation.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.addInitScript(() => {
    const nativeFetch = window.fetch;
    window.fetch = (input, init) =>
      String(input).includes('/rest/v1/')
        ? Promise.reject(new TypeError('Offline'))
        : nativeFetch(input, init);
  });
  await page.goto('/survey.html');
  await page.keyboard.press(tab);
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) await page.keyboard.press(tab);
  await expect(page.locator('.role-card').last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.mode-picker h1')).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.locator('.explore')).toBeFocused();
  await page.keyboard.press(tab);
  await page.keyboard.press('Enter');
  await expect(page.locator('.scene h1')).toBeFocused();
  await page.locator('.round-bar button').first().press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  for (let i = 0; i < 4; i++) {
    await page.locator('#scene-title').press('Enter');
    await expect(page.locator('#speaker')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#speaker')).toHaveText('Kollega i salsteamet');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    await expect(page.locator('#prompt')).toBeFocused();
    await page.keyboard.press(tab);
    await expect(page.locator('.choice').first()).toBeFocused();
    const label = await page.locator('.choice strong').first().textContent();
    const opening = WORKDAY_SCENES[i].getTurn1Choices(startDay('usk')).find((o) => o.label === label)!;
    await page.keyboard.press('Enter');
    if (opening.characterReactions.length > 1) {
      await expect(page.locator('#speaker')).toBeFocused();
      await expect(page.locator('#speaker')).toHaveAccessibleDescription(/^Ditt val · Undersköterska.*”/);
    }
    for (const _reaction of opening.characterReactions.slice(1)) await page.keyboard.press('Enter');
    await page.keyboard.press(tab);
    await expect(page.locator('.choice').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#outcome-title')).toBeFocused();
    await page.locator('.next-turn .primary').press('Enter');
  }
  await page.locator('button.vote-row').first().press('Space');
  await page.locator('.vote-actions .primary').press('Enter');
  await page.locator('.scenario-choice').first().press('Enter');
  await page.getByText('Spara mitt svar').press('Enter');
  await expect(page.locator('.thanks h1')).toHaveText('Sparat på den här enheten');
  await page.reload();
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.source')).toContainText('Kunde inte uppdatera');
  await expect(page.locator('.tally strong')).toHaveCount(0);
  await expect(page.locator('.caution')).toContainText('1 svar på den här enheten');
});

test('compact scene, changing a decision, and the shorter final conversation', async ({ page, backend }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/survey.html');
  await page.locator('.role-card').last().click();
  await page.locator('.modes button').first().click();
  const next = page.locator('.continue');
  const choose = page.locator('.choice');
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('#scene-title')).toBeVisible();
    const cast = await page
      .locator('.portrait')
      .evaluateAll((nodes) => nodes.map((el) => el.getBoundingClientRect()));
    expect(cast.length).toBe(i === 1 ? 3 : 2);
    expect(cast.every((person) => person.width > 70)).toBe(true);
    if (i === 1) expect(cast[2].x + cast[2].width / 2).toBeLessThan(183);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (let n = 0; n < 2; n++) await next.click();
    await openingButton(page, i, 'usk', 1).click();
    if (i < 3) await next.click();
    await expect(choose).toHaveCount(2);
    await choose.first().click();
    await expect(page.locator('.next-turn .primary')).toBeInViewport({ ratio: 0.99 });
    if (!i) {
      await expect(page.locator('.evidence .row a')).toHaveAttribute('href', /25867040/);
      await page.getByText('Ångra val').click();
      await choose.last().click();
      await expect(page.locator('.evidence .row a')).toHaveAttribute('href', /21633269/);
      await expect(page.locator('.evidence')).toContainText('Effekten av parallellt arbete');
    }
    await page.locator('.next-turn .primary').click();
  }
  await expect(page.locator('.vote-actions')).toContainText('0 / 3 valda');
  expect(backend.posts).toBe(0);
});

test('card votes can be changed across groups without a second ballot', async ({ page, backend }) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').last().click();
  await expect(page.locator('.modes button')).toHaveCount(2);
  await page.getByRole('button', { name: /Snabbduellen/ }).click();
  const cards = page.locator('button.duel-option[aria-pressed]');
  await expect(cards).toHaveCount(3);
  const next = page.locator('.duel-tools .btn');
  for (let i = 0; i < 3; i++) await cards.nth(i).click();
  await next.click();
  await expect(cards.first()).toBeDisabled();
  await page.locator('.duel-tools .text-button').click();
  await expect(page.locator('.duel-option[aria-pressed=true]')).toHaveCount(3);
  await next.click();
  await page.locator('.picked-topics button').first().click();
  await cards.first().click();
  await expect(page.locator('.picked-topics')).toContainText(
    await cards.first().locator('strong').innerText(),
  );
  await checkPage(page);
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.locator('.vote-row')).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.locator('.scenario-choice').first().click();
  await expect(page.locator('.vote-review li')).toHaveCount(3);
  await page.getByText('Ändra ämnesval').click();
  await expect(page.locator('.vote-row')).toHaveCount(15);
  await expect(page.locator('.vote-row[aria-pressed=true]')).toHaveCount(3);
  await page.getByText('Tillbaka till korten').click();
  await page.locator('.picked-topics button').first().click();
  await next.click();
  await expect(page.locator('.vote-review li')).toHaveCount(2);
  await expect(page.locator('.scenario-readings li')).toHaveCount(2);
  expect(backend.posts).toBe(0);
  await page.getByText('Spara mitt svar').click();
  await expect(page.locator('.thanks')).toBeVisible();
  expect(Object.keys(backend.rows[0].scenarios as object)).toHaveLength(2);
  expect(backend.posts).toBe(1);
});

test('a failed attempt can be retried with the original id, without resending older ballots', async ({
  page,
  backend,
}) => {
  await page.addInitScript(() => {
    const orig = window.fetch;
    let offline = true;
    window.fetch = (url, options) => {
      if (offline && options?.method === 'POST') {
        offline = false;
        return Promise.reject(new TypeError('Offline'));
      }
      return orig(url, options);
    };
  });
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await toFullList(page);
  await ballot(page);
  for (let i = 0; i < 3; i++) await page.locator('.scenario-choice').last().click();
  await page.getByText('Spara mitt svar').click();
  await expect(page.locator('.thanks h1')).toContainText('Sparat på den här enheten');
  const id = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!)[0].id, key);
  await page.getByText(/Försök igen med samma/).click();
  await expect(page.locator('.thanks h1')).toContainText('Tack');
  expect(backend.posts).toBe(1);
  expect(backend.rows[0].id).toBe(id);
  await page.getByText('Se Insikter').click();
  await expect(page.locator('.source')).toContainText('1 mottaget svar');
  await expect(page.locator('.caution')).toHaveCount(0);
});

const testKey = 'oo_' + 'x'.repeat(43);
const cell = (total: number, votes = 0, mine = 0) => ({ total, votes, mine });
function exampleAdminReport(previous = false) {
  return {
    total: previous ? 0 : 2,
    direct: previous ? 0 : 1,
    start: previous ? '2026-06-01' : '2026-12-01',
    end: previous ? '2026-11-30' : '2027-05-31',
    counts: previous ? { op_ssk: 0, an_ssk: 0, usk: 0 } : { op_ssk: 1, an_ssk: 0, usk: 1 },
    topics: Object.fromEntries(
      DEFAULT_TOPICS.map((t, i) => {
        const op_ssk = previous ? cell(0) : cell(1, +(i === 2 || i === 0), +(i === 0));
        const usk = previous ? cell(0) : cell(1, +(i === 2 || i === 1), +(i === 2));
        return [
          t.id,
          {
            total: previous ? 0 : 2,
            votes: op_ssk.votes + usk.votes,
            roles: { op_ssk, an_ssk: cell(0), usk },
          },
        ];
      }),
    ),
    angles: previous
      ? {}
      : {
          'scen-positioning': { 'pos-roles': 1 },
          'scen-fasting-prep': { 'prep-fasting-thirst': 1 },
          'scen-pediatric-team': { 'ped-airway-safety': 1 },
        },
  };
}

test('admin requires a key, shows small groups and zero counts, and keeps public data separate', async ({
  page,
  context,
  backend,
}) => {
  let calls = 0;
  await context.route(adminEndpoint, async (route) => {
    calls++;
    const req = route.request();
    expect(req.method()).toBe('POST');
    expect(req.url()).toBe(adminEndpoint);
    const payload = req.postDataJSON();
    expect(Object.keys(payload).sort()).toEqual(['access_key', 'previous_term']);
    if (payload.access_key !== testKey)
      return route.fulfill({ status: 403, json: { message: 'Access denied' } });
    return route.fulfill({ json: exampleAdminReport(payload.previous_term) });
  });
  backend.rows = [{}, {}];
  await page.goto('/survey.html');
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.empty')).toBeVisible();
  await page.getByRole('link', { name: 'Admin', exact: true }).click();
  await expect(page).toHaveURL(/#admin$/);
  const field = page.getByLabel('Administratörsnyckel');
  await expect(field).toHaveAttribute('type', 'password');
  await checkPage(page);
  expect(calls).toBe(0);
  await field.fill('oo_' + 'z'.repeat(43));
  await field.press('Enter');
  await expect(page.getByRole('alert')).toContainText('godkändes inte');
  await expect(page.locator('.admin-table')).toHaveCount(0);
  await field.fill(testKey);
  await field.press('Enter');
  await expect(page.locator('.admin-count strong')).toHaveText(['1', '0', '1']);
  await expect(page.locator('.admin-overall')).toContainText('4 ämnesröster');
  const rows = page.locator('.admin-table tbody tr');
  await expect(rows).toHaveCount(15);
  await expect(rows.first()).toContainText(DEFAULT_TOPICS[2].title);
  await expect(rows.first().locator('td b')).toHaveText(['1', '0', '1']);
  await expect(rows.last().locator('td strong')).toHaveText('0');
  await expect(page.getByRole('button', { name: /Min roll|Hela teamet/ })).toHaveCount(0);
  await page.locator('.admin-angles summary').first().click();
  await expect(page.locator('.admin-angles a')).toHaveCount(9);
  await expect(page.locator('.admin-angles a').first()).toHaveAttribute('href', /38888365/);
  await expect(page.locator('.admin-angles details').first().locator('strong')).toHaveText([
    '1 av 1',
    '0 av 1',
    '0 av 1',
  ]);
  await checkPage(page);
  await page.getByLabel('Insamlingsperiod').selectOption('previous');
  await expect(page.locator('.admin-overall')).toContainText('0 svar');
  await page.getByLabel('Insamlingsperiod').selectOption('current');
  await expect(page.locator('.admin-overall')).toContainText('2 svar');
  await page.getByText('Uppdatera', { exact: true }).click();
  await expect(page.getByText('Uppdatera', { exact: true })).toBeEnabled();
  expect(calls).toBe(5);
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, location.href])),
  ).not.toContain(testKey);
  await page.getByText('Lås vyn').click();
  await expect(field).toHaveValue('');
  await expect(rows).toHaveCount(0);
  await field.fill(testKey);
  await field.press('Enter');
  await expect(rows).toHaveCount(15);
  await page.getByText('Till Insikter').click();
  await expect(rows).toHaveCount(0);
  await expect(page.locator('.empty')).toBeVisible();
  await expect(page.locator('.tally strong')).toHaveCount(0);
  await page.getByRole('link', { name: 'Admin', exact: true }).click();
  await expect(field).toHaveValue('');
  expect(backend.posts).toBe(0);
});

test('one story in twenty ballots has a quarter point and a protected breakdown', async ({
  page,
  context,
  backend,
}) => {
  const report = exampleAdminReport();
  report.total = report.direct = 20;
  report.counts = { op_ssk: 7, an_ssk: 7, usk: 6 };
  for (const [id, t] of Object.entries(report.topics)) {
    const all = id === 'amputation-gabapentin';
    t.total = 20;
    t.votes = all ? 20 : 0;
    t.roles = { op_ssk: cell(7, all ? 7 : 0), an_ssk: cell(7, all ? 7 : 0), usk: cell(6, all ? 6 : 0) };
  }
  await context.route(adminEndpoint, (route) =>
    route.fulfill({
      json: {
        ...report,
        angles: { 'angle-amputation-gabapentin': { '41089633': 6, '17065896': 3, '41041431': 11 } },
        dialogue: { '41089633': { chosen: 1, total: 1 } },
      },
    }),
  );
  await page.goto('/#admin');
  const input = page.getByLabel('Administratörsnyckel');
  await input.fill(testKey);
  await input.press('Enter');
  await page.getByText('Läsförslag per ämne · alla röster').click();
  const section = page.locator('.admin-reading');
  await expect(section.locator('.score-reason')).toContainText('Majoritet · 11 av 20');
  await section.locator('summary').click();
  await expect(section.locator('.score-list li')).toHaveCount(3);
  await expect(section.locator('.score-list li a').first()).toHaveAttribute('href', /41041431/);
  await expect(section.locator('.score-list li').nth(1).locator('dd')).toHaveText([
    '25,43 p',
    '0,25 p',
    '11,25 p',
  ]);
  await expect(section).toContainText('84,75');
  await checkPage(page);
  await page.getByText('Lås vyn').click();
  await expect(section).toHaveCount(0);
  expect(backend.posts).toBe(0);
});

test('a suppressed distribution marks public reading suggestions as preliminary', async ({
  page,
  backend,
}) => {
  backend.report = { ...SAMPLE_REPORT, start: '2026-12-01', end: '2027-05-31', angles: {}, dialogue: {} };
  await page.goto('/survey.html');
  await page.getByText('Insikter', { exact: true }).click();
  const readings = page.locator('.top-topics .reading');
  await expect(readings.first().locator('.reading-warning')).toBeVisible();
  await expect(readings.first()).toContainText('redaktionens grundförslag');
  await expect(readings.first().locator('a').first()).toHaveAttribute('href', /33314605/);
  await expect(readings.first()).not.toContainText('Majoritet');
  await checkPage(page);
});

test('direct admin link locks on inactivity, page exit and refresh', async ({ page, context }) => {
  await context.route(adminEndpoint, (route) => route.fulfill({ json: exampleAdminReport() }));
  await page.clock.install();
  await page.goto('/#admin');
  for (const trigger of ['timer', 'pagehide', 'reload']) {
    const field = page.getByLabel('Administratörsnyckel');
    await field.fill(testKey);
    await field.press('Enter');
    await expect(page.locator('.admin-table')).toHaveCount(1);
    if (trigger === 'timer') await page.clock.fastForward(601000);
    if (trigger === 'pagehide') await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    if (trigger === 'reload') await page.reload();
    await expect(field).toHaveValue('');
    await expect(page.locator('.admin-table')).toHaveCount(0);
  }
});

for (const role of ROLES) {
  test('exclusive paths and shared ballot for ' + role.id, async ({ page, backend }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/survey.html');
    await page.locator('.role-card[data-role="' + role.id + '"]').click();
    await page.locator('.modes button').first().click();
    const step = page.locator('.continue');
    const choices = page.locator('.choice');
    const leads: string[] = [];
    for (const [i, scene] of WORKDAY_SCENES.entries()) {
      const options = scene.getTurn1Choices(startDay(role.id));
      for (let j = 0; j < 2; j++) await step.click();
      const special = i === 0 || i === 2;
      await expect(choices).toHaveCount(options.length);
      const order = await choices.locator('strong').allTextContents();
      expect([...order].sort()).toEqual(options.map((o) => o.label).sort());
      await expect(page.locator('#prompt')).toHaveText(scene.prompt);
      await expect(page.locator('.portrait.speaking')).toHaveAttribute(
        'data-person',
        scene.getOpeningLines(startDay(role.id)).at(-1)!.speaker,
      );
      await expect(page.locator('.choices')).not.toContainText('Endast för');
      await expect(page.locator('.profession-label')).toHaveCount(0);
      if (special) {
        const colors = await choices.evaluateAll((buttons) =>
          buttons.map((el) => getComputedStyle(el).backgroundColor),
        );
        expect(new Set(colors).size).toBe(1);
      }
      const opening = special ? options.find((o) => o.exclusiveRole === role.id)! : options[0];
      const button = choices.getByText(opening.label, { exact: true });
      await button.click();
      if (special) {
        await page.getByText('Ångra val', { exact: true }).click();
        await expect(choices.locator('strong')).toHaveText(order);
        await button.click();
      }
      for (const reaction of opening.characterReactions) {
        await expect(page.locator('#speaker')).toBeVisible();
        const speaker = page.locator('.portrait.speaking');
        await expect(speaker).toHaveAttribute('data-person', reaction.speaker);
        await expect(speaker).toHaveAttribute('data-expression', reaction.expression);
        if (reaction !== opening.characterReactions.at(-1)) await step.click();
      }
      await expect(page.locator('#prompt')).toHaveText(opening.followUpPrompt);
      const endings = opening.followUpChoices();
      for (const j of special ? [0, 1] : [0]) {
        const end = endings[j];
        await expect(choices.locator('strong')).toHaveText(endings.map((e) => e.label));
        await choices.nth(j).click();
        await expect(page.locator('.portrait.speaking')).toHaveAttribute(
          'data-expression',
          end.closingReply.expression,
        );
        const paper = getCandidate(end.candidateId);
        await expect(page.locator('.evidence .row a')).toHaveAttribute('href', paper.pubmedUrl);
        if (special) {
          await page.locator('.research-fold summary').click();
          await page.locator('.evidence .row button').click();
          await expect(page.locator('.paper[data-featured] h2')).toHaveText(paper.title);
          await page.getByText('Spela', { exact: true }).click();
        }
        if (special && j === 0) await page.getByText('Ångra val', { exact: true }).click();
        else leads.push(paper.pubmedUrl);
      }
      await page.locator('.next-turn .primary').click();
    }
    await expect(page.locator('.vote-row strong')).toHaveText(DEFAULT_TOPICS.map((t) => t.title));
    await expect(page.locator('.vote-actions')).toContainText('0 / 3 valda');
    await page.locator('.round-history > summary').click();
    await page.locator('.chronicle > summary').click();
    expect(
      await page
        .locator('.chronicle .evidence .row a')
        .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href'))),
    ).toEqual(leads);
    expect(backend.posts).toBe(0);
  });
}

test('blink layers follow the portrait and head motion follows the speaker only during dialogue', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await page.locator('.modes button').first().click();
  const next = page.locator('.continue');
  const heads = page.locator('.portrait-head');
  const blinks = page.locator('.portrait-blink');
  await next.click();
  await expect(heads.first()).toHaveCSS('animation-name', 'talking-head');
  await expect(heads.last()).toHaveCSS('animation-name', 'listening-head');
  const delays = await blinks.evaluateAll(async (nodes) =>
    Promise.all(
      nodes.map(async (node) => {
        const style = getComputedStyle(node);
        const image = new Image();
        image.src = style.backgroundImage.slice(5, -2);
        await image.decode();
        return style.animationDelay;
      }),
    ),
  );
  expect(new Set(delays).size).toBe(2);
  // Inspect the closed and reopened frames without depending on the machine's frame rate.
  const eye = blinks.first();
  await eye.evaluate((el) => {
    const blink = el.getAnimations()[0];
    blink.pause();
    blink.currentTime = blink.effect!.getTiming().delay! + 80;
  });
  await expect(eye).toHaveCSS('opacity', '1');
  await eye.evaluate((el) => {
    const blink = el.getAnimations()[0];
    blink.currentTime = blink.effect!.getTiming().delay! + 300;
  });
  await expect(eye).toHaveCSS('opacity', '0');
  await next.click();
  await expect(heads.first()).toHaveCSS('animation-name', 'listening-head');
  await expect(heads.last()).toHaveCSS('animation-name', 'talking-head');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(heads.first()).toHaveCSS('display', 'none');
  await expect(blinks.last()).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.choices')).toBeVisible();
  await expect(heads.last()).toHaveCSS('animation-name', 'talking-head');
  await expect(blinks.last()).not.toHaveCSS('animation-name', 'none');
});

test('article preferences stay within topic and fall back to all 15 editorial leads', () => {
  for (const topic of DEFAULT_TOPICS) {
    expect(rankReadings(topic.id, { total: 0, angles: {} })[0].study.pmid).toBe(LEADS[topic.id]);
    expect(rankReadings(topic.id, SAMPLE_REPORT).every((r) => r.study.topicId === topic.id)).toBe(true);
  }
  expect(SCENARIOS.map((q) => q.topicId)).toEqual(DEFAULT_TOPICS.map((t) => t.id));
  for (const q of SCENARIOS) {
    expect(q.options).toHaveLength(3);
    expect(new Set(q.options.map((o) => o.id)).size).toBe(3);
    expect(rankReadings(q.topicId, { total: 0, angles: {} })).toHaveLength(3);
    for (const option of q.options) {
      const article = getCandidate(option.candidateId);
      expect(article.topicId).toBe(q.topicId);
      expect(article.pmid).toBe(option.id);
      const angles = { [q.id]: Object.fromEntries(q.options.map((o) => [o.id, o === option ? 24 : 3])) };
      const best = rankReadings(q.topicId, { total: 30, angles })[0];
      expect(best.study.pmid).toBe(option.id);
      expect(best.angles).toBe(68);
      expect(best.weights).toEqual({ dialogue: 0, angles: 85, editorial: 15 });
      const dialogue = { [option.id]: { chosen: 27, total: 30 } };
      const mixed = rankReadings(q.topicId, { total: 30, angles, dialogue })[0];
      expect(mixed.study.pmid).toBe(option.id);
      expect(mixed.dialogue).toBe(4.5);
      expect(mixed.angles).toBe(64);
    }
  }
  expect(
    rankReadings('positioning-safety', {
      total: 30,
      angles: {},
      dialogue: { '39164036': { chosen: 27, total: 30 } },
    })[0].study.pmid,
  ).toBe('33314605');
});

test('changing two votes replaces obsolete angles before submission', async ({ page, backend }) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').last().click();
  await toFullList(page);
  const pick = (n: number) => page.locator('.vote-row').nth(n).click();
  const next = () => page.locator('.vote-actions .primary').click();
  await pick(4);
  await pick(12);
  await next();
  await page.locator('.scenario-choice').first().click();
  for (let n = 0; n < 2; n++) await page.getByText('Tillbaka', { exact: true }).click();
  await pick(4);
  await pick(14);
  await next();
  for (const n of [12, 14]) {
    await expect(page.locator('.scenario h1')).toContainText(DEFAULT_TOPICS[n].title);
    await page.locator('.scenario-choice').last().click();
  }
  await expect(page.locator('.scenario-readings li')).toHaveCount(2);
  await page.getByText('Ändra ämnesval').click();
  await pick(12);
  await pick(1);
  await expect(page.locator('.vote-actions .primary')).toContainText('Till 1 fråga');
  await next();
  await expect(page.locator('.scenario h1')).toContainText(DEFAULT_TOPICS[1].title);
  await page.locator('.scenario-choice').first().click();
  await expect(page.locator('.vote-review li')).toHaveCount(2);
  await page.getByText('Spara mitt svar').click();
  await expect(page.locator('.thanks')).toBeVisible();
  expect(Object.keys(backend.rows[0].scenarios as object)).toEqual([SCENARIOS[1].id, SCENARIOS[14].id]);
});

test('one card leads to one editable clinical answer', async ({ page, backend }) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').last().click();
  await page.getByRole('button', { name: /Snabbduellen/ }).click();
  const card = page.locator('.duel-option').first();
  const topic = await card.locator('strong').innerText();
  const question = SCENARIOS.find((q) => q.title === topic)!;
  await card.click();
  for (let i = 0; i < 5; i++) await page.locator('.duel-tools .btn').click();
  await expect(page.locator('.scenario h1')).toContainText(topic);
  await page.locator('.scenario-choice').first().click();
  await expect(page.locator('.vote-review')).toContainText(topic);
  await expect(page.locator('.vote-review')).not.toContainText(/Min roll|Hela teamet/);
  await page.locator('.vote-review button').click();
  const newLabel = await page.locator('.scenario-choice strong').last().innerText();
  await page.locator('.scenario-choice').last().click();
  await expect(page.locator('.vote-review')).toContainText(newLabel);
  expect(backend.posts).toBe(0);
  await page.getByText('Spara mitt svar').click();
  await expect(page.locator('.thanks')).toBeVisible();
  expect(backend.rows[0].scenarios).toEqual({
    [question.id]: question.options.find((o) => o.label === newLabel)!.id,
  });
  expect(backend.rows[0].dialogue ?? null).toBeNull();
  expect(backend.posts).toBe(1);
});

test('all 15 ballots show exactly their three linked readings', async ({ page, backend }) => {
  test.setTimeout(150000);
  await page.goto('/survey.html');
  await page.locator('.role-card').nth(1).click();
  await toFullList(page);
  for (const [i, q] of SCENARIOS.entries()) {
    const pick = () => page.locator('.vote-row').nth(i).click();
    await pick();
    await page.locator('.vote-actions .primary').click();
    await expect(page.locator('.scenario h1')).toContainText(q.title);
    for (const o of q.options) {
      const option = page.locator('.scenario-option').filter({ hasText: o.label });
      await option.locator('.scenario-paper').click();
      await expect(page.locator('.paper[data-featured] a').first()).toHaveAttribute(
        'href',
        getCandidate(o.candidateId).pubmedUrl,
      );
      await page.getByText('Spela', { exact: true }).click();
    }
    await page.getByText('Tillbaka', { exact: true }).click();
    await pick();
  }
  expect(backend.posts).toBe(0);
});

test('the story shows filled meters, equal options and the right cast, and fetches one scene ahead', async ({
  page,
}) => {
  const seen = new Set<string>();
  page.on('request', (r) => seen.add(new URL(r.url()).pathname));
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await page.locator('.modes button').first().click();
  const next = page.locator('.continue');
  const choices = page.locator('.choice');
  const toggle = page.locator('.choices .details');
  for (const [i, scene] of WORKDAY_SCENES.entries()) {
    // The bars are styled without a visit to Insikter first.
    for (const bar of await page.getByRole('meter').all()) {
      const fill = (await bar.locator('span').boundingBox())!;
      expect(fill.height).toBeGreaterThan(2);
      const share = fill.width / (await bar.boundingBox())!.width;
      expect(Math.abs(share * 100 - Number(await bar.getAttribute('aria-valuenow')))).toBeLessThan(30);
    }
    // The male nurse, in a surgical apron, takes part in the lunch relief scene only.
    const sheets = await page
      .locator('.portrait-art')
      .evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).backgroundImage));
    expect(sheets.some((s) => s.includes('team-apron'))).toBe(scene.id === 'scene-midday');
    const upcoming = WORKDAY_SCENES[i + 1];
    if (upcoming) await expect.poll(() => seen.has(upcoming.image.slice(1))).toBe(true);
    const later = WORKDAY_SCENES[i + 2];
    if (later) expect(seen.has(later.image.slice(1))).toBe(false);

    for (let n = 0; n < 2; n++) await next.click();
    // One control describes every option. No option is ever described alone.
    const actions = choices.locator('strong + span');
    if (!i) {
      await expect(actions).toHaveCount(0);
      await toggle.click();
    }
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(actions).toHaveCount(await choices.count());
    await openingButton(page, i, 'op_ssk', 1).click();
    while (await next.count()) await next.click();
    await expect(actions).toHaveCount(2);
    await choices.first().click();
    await page.locator('.next-turn .primary').click();
  }
  await expect(page.locator('.vote-row')).toHaveCount(15);
});

test('the changing clock never blocks input and stands still with reduced motion', async ({ page }) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await page.locator('.modes button').first().click();
  await expect(page.locator('#scene-title')).toBeVisible();
  for (const [i, motion] of (['no-preference', 'reduce'] as const).entries()) {
    while (await page.locator('.continue').count()) await page.locator('.continue').click();
    await openingButton(page, i, 'op_ssk', 0).click();
    while (await page.locator('.continue').count()) await page.locator('.continue').click();
    await page.locator('.choice').first().click();
    await page.emulateMedia({ reducedMotion: motion });
    await page.locator('.next-turn .primary').click();
    if (motion === 'reduce')
      expect(await page.locator('.time-card strong').textContent()).toBe(WORKDAY_SCENES[i + 1].time);
    // The text can be passed while the clock is still running.
    await page.locator('.continue').click({ timeout: 1000 });
    await expect(page.locator('#speaker')).toBeVisible();
  }
});

test('the tray keeps the controls still, and every phone width fits', async ({ page, backend }) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await page.getByRole('button', { name: /Snabbduellen/ }).click();
  const cards = page.locator('.duel-option');
  const slots = page.locator('.picked-topics > *');
  const held = page.locator('.picked-topics button');
  const next = page.locator('.duel-tools .btn');
  for (const [width, height] of [
    [320, 640],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(cards).toHaveCount(3);
    // Dealing a new group must not widen the page, not even for a frame.
    const widest = page.evaluate(async () => {
      let max = 0;
      for (let i = 0; i < 20; i++) {
        await new Promise(requestAnimationFrame);
        max = Math.max(max, document.documentElement.scrollWidth - document.documentElement.clientWidth);
      }
      return max;
    });
    await next.click();
    expect(await widest).toBe(0);
    await page.locator('.duel-tools .text-button').click();
    const before = (await next.boundingBox())!;
    expect(before.y + before.height).toBeLessThanOrEqual(height);
    for (let i = 0; i < 3; i++) {
      await cards.nth(i).click();
      await expect(held).toHaveCount(i + 1);
      await expect(slots).toHaveCount(3);
    }
    expect((await next.boundingBox())!.y).toBeCloseTo(before.y, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Every card is as large as the others, and its whole title is visible.
    const sizes = await cards.evaluateAll((nodes) =>
      nodes.map((el) => [el.clientWidth, el.clientHeight, el.scrollHeight - el.clientHeight]),
    );
    expect(new Set(sizes.map(([w, h]) => w + 'x' + h)).size).toBe(1);
    expect(sizes.every(([, , hidden]) => hidden <= 1)).toBe(true);
    for (let i = 0; i < 3; i++) await held.first().click();
    await expect(held).toHaveCount(0);
  }
  expect(backend.posts).toBe(0);
});

test('each role sees the same background and source on all 15 cards before voting', async ({
  page,
  backend,
}) => {
  const expected = Object.fromEntries(
    DEFAULT_TOPICS.map((t) => [t.title, [t.whyNow, originLabel(t)]]),
  );
  for (let role = 0; role < 3; role++) {
    await page.goto('/survey.html');
    await page.locator('.role-card').nth(role).click();
    await page.getByRole('button', { name: /Snabbduellen/ }).click();
    const seen: [string, string[]][] = [];
    const looks = new Set<string>();
    for (let group = 1; group <= 5; group++) {
      await expect(page.locator('.duel-table h1')).toContainText('Grupp ' + group + ' av 5');
      const cards = await page.locator('.duel-option').evaluateAll((nodes) =>
        nodes.map((card) => {
          const part = (s: string) => card.querySelector<HTMLElement>(s)!;
          const style = getComputedStyle(part('.topic-from'));
          return {
            title: part('strong').textContent!,
            text: [part('.topic-why').textContent!, part('.topic-from').textContent!],
            // Read aloud in the same order as it is shown.
            read: card.textContent!.trim(),
            look: [style.color, style.fontSize, style.fontWeight, style.backgroundColor].join(),
            // Shown at once, whole, and without a second control inside the button.
            whole: [...card.querySelectorAll<HTMLElement>('.topic-why, .topic-from, strong')].every(
              (el) =>
                el.checkVisibility() &&
                el.offsetHeight > 10 &&
                el.scrollHeight <= el.clientHeight + 2 &&
                el.getBoundingClientRect().bottom <= card.getBoundingClientRect().bottom,
            ),
            nested: card.querySelectorAll('button, a, summary, [title]').length,
          };
        }),
      );
      expect(cards).toHaveLength(3);
      for (const card of cards) {
        seen.push([card.title, card.text]);
        looks.add(card.look);
        expect(card).toMatchObject({ read: [card.title, ...card.text].join(' '), whole: true, nested: 0 });
      }
      await page.locator('.duel-tools .btn').click();
    }
    expect(seen).toHaveLength(15);
    expect(Object.fromEntries(seen)).toEqual(expected);
    // No source is given a colour, size or weight of its own.
    expect(looks.size).toBe(1);
  }
  expect(backend.posts).toBe(0);
});

test('quick taps are not caught by a card on its way to the tray', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await page.getByRole('button', { name: /Snabbduellen/ }).click();
  const cards = page.locator('.duel-option');
  await expect(cards).toHaveCount(3);
  const covered = await page.evaluate(async () => {
    const buttons = [...document.querySelectorAll<HTMLElement>('.duel-option')];
    await Promise.all(buttons.flatMap((el) => el.getAnimations().map((a) => a.finished)));
    let hits = 0;
    for (const card of buttons) {
      card.click();
      for (let i = 0; i < 12; i++) {
        await new Promise(requestAnimationFrame);
        for (const target of buttons) {
          const box = target.getBoundingClientRect();
          const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          if (!target.contains(top)) hits++;
        }
      }
    }
    return hits;
  });
  expect(covered).toBe(0);
  await expect(page.locator('.picked-topics button')).toHaveCount(3);
  // Once the cards have landed they can be removed.
  await page.locator('.picked-topics button').first().click();
  await expect(page.locator('.picked-topics button')).toHaveCount(2);
});

test('the ballot shows the background to all topics or none, and the stage colours follow the tab', async ({
  page,
  backend,
}) => {
  await page.goto('/survey.html');
  await page.locator('.role-card').first().click();
  await toFullList(page);
  const background = page.locator('.vote-row .topic-why');
  await expect(background).toHaveCount(0);
  await page.getByRole('button', { name: 'Visa bakgrund till alla ämnen' }).click();
  await expect(background).toHaveText(DEFAULT_TOPICS.map((t) => t.whyNow));
  await expect(page.locator('.vote-row .topic-from')).toHaveText(
    DEFAULT_TOPICS.map(originLabel),
  );
  await checkPage(page);
  await page.getByRole('button', { name: 'Dölj bakgrund' }).click();
  await expect(background).toHaveCount(0);
  // Safari used to leave the light theme on the dark stage after a visit to another tab.
  const header = page.locator('.top');
  const [night, day] = ['rgb(12, 38, 46)', 'rgb(255, 255, 255)'];
  for (let i = 0; i < 2; i++) {
    await expect(header).toHaveCSS('background-color', night);
    await page.getByText('Artiklar', { exact: true }).click();
    await expect(header).toHaveCSS('background-color', day);
    await page.getByText('Spela', { exact: true }).click();
  }
  await expect(header).toHaveCSS('background-color', night);
  expect(backend.posts).toBe(0);
});

async function openMap(page: Page, role: number) {
  await page.goto('/survey.html');
  await page.locator('.role-card').nth(role).click();
  await expect(page.locator('.modes button')).toHaveCount(2);
  await page.locator('.explore').click();
  const map = page.getByRole('dialog', { name: 'Ämneskartan' });
  await expect(map).toBeVisible();
  const handle = map.locator('.sheet-handle');
  if (await handle.isVisible()) await handle.click();
  await expect(map.getByRole('heading', { name: 'Ämneskartan' })).toBeVisible();
  return map;
}

for (const [index, role] of ROLES.entries())
  test(`${role.id} can choose topics and an article in the map and save them as an ordinary vote`, async ({
    page,
    backend,
  }) => {
    const map = await openMap(page, index);
    const done = map.locator('.map-done');
    await expect(done).toHaveText(/Rösta\s*0/);
    await expect(map.locator('.map-row')).toHaveCount(DEFAULT_TOPICS.length);
    if (!index) await checkPage(page);

    // A vote for a topic.
    await map.getByRole('button', { name: /^Fasta och törst/ }).click();
    await expect(map.getByRole('heading', { name: 'Fasta och törst', level: 2 })).toBeFocused();
    // The editorial favourite must not be pointed out right before a vote.
    await expect(map).not.toContainText('Grundförslag');
    await map.getByRole('button', { name: 'Välj ämnet' }).click();
    await expect(done).toHaveText(/Rösta\s*1/);
    if (!index) await checkPage(page);

    // An article in another topic brings its topic along.
    await map.getByRole('button', { name: 'Alla ämnen' }).click();
    await map.locator('.map-row', { hasText: 'Delirium vid höftfraktur' }).last().click();
    const paper = map.locator('.map-panel section').first().locator('.map-row').first();
    await paper.click();
    await expect(map).toContainText('Rösten går även till ämnet Delirium vid höftfraktur.');
    await map.getByRole('button', { name: 'Välj artikeln' }).click();
    await expect(done).toHaveText(/Rösta\s*2/);
    const href = await map.locator('.open-paper').getAttribute('href');
    if (!index) await checkPage(page);

    // Only the topic without an article still has a question.
    await done.click();
    await expect(page.locator('.scenario-choice')).toHaveCount(3);
    await page.locator('.scenario-choice').first().click();
    await expect(page.locator('.scenario-readings li')).toHaveCount(2);
    expect(backend.posts).toBe(0);
    await page.getByText('Spara mitt svar').click();
    await expect(page.locator('.thanks h1')).toHaveText('Tack för din röst!');
    // The fixture has checked the fields, the headers and all 15 votes.
    expect(backend.posts).toBe(1);
    const row = backend.rows[0] as { role: string; votes: object; scenarios: Record<string, string> };
    expect(row.role).toBe(role.id);
    expect(Object.entries(row.votes).filter(([, v]) => v === 'selected').map(([id]) => id).sort()).toEqual([
      'fasting-thirst-prep',
      'geriatric-delirium',
    ]);
    expect(href).toContain(row.scenarios['angle-geriatric-delirium']);
    expect(row).not.toHaveProperty('dialogue');
  });

test('the map allows three topics, and choices can be changed before they are sent', async ({
  page,
  backend,
}) => {
  const map = await openMap(page, 0);
  const done = map.locator('.map-done');
  const all = map.getByRole('button', { name: 'Alla ämnen' });
  for (const name of ['Fasta och törst', 'Förvärmning', 'Rapport till postop']) {
    await map.locator('.map-row', { hasText: name }).last().click();
    await map.getByRole('button', { name: 'Välj ämnet' }).click();
    await all.click();
  }
  await expect(done).toHaveText(/Rösta\s*3/);
  await expect(map.locator('.map-picks .map-row')).toHaveCount(3);
  await checkPage(page);

  // A fourth is refused with an explanation, for topics and for articles.
  await map.locator('.map-row', { hasText: 'Material och avfall' }).last().click();
  await expect(map.getByRole('button', { name: 'Välj ämnet' })).toBeDisabled();
  await expect(map).toContainText('Du har valt 3 ämnen. Ta bort ett för att byta.');
  await map.locator('.map-panel section').first().locator('.map-row').first().click();
  await expect(map.getByRole('button', { name: 'Välj artikeln' })).toBeDisabled();
  await all.click();

  // Leaving with choices asks first, and staying keeps them.
  await page.keyboard.press('Escape');
  const ask = page.getByRole('dialog', { name: 'Lämna kartan?' });
  await expect(ask).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(ask).toBeHidden();
  await expect(done).toHaveText(/Rösta\s*3/);

  // Remove one, go to the questions and back again.
  await map.locator('.map-picks .map-row', { hasText: 'Förvärmning' }).click();
  await map.getByRole('button', { name: 'Valt. Ta bort valet' }).click();
  await expect(done).toHaveText(/Rösta\s*2/);
  await done.click();
  await expect(page.locator('.scenario-choice')).toHaveCount(3);

  await page.reload();
  expect(backend.posts).toBe(0);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
});

test('leaving the map without a choice returns to the three ways to vote', async ({ page, backend }) => {
  const map = await openMap(page, 1);
  await map.getByRole('button', { name: 'Byt läge' }).click();
  await expect(map).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Hur vill du välja ämnen?' })).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('16px');
  // Without a choice, "Rösta" shows the full list and a way back to the map.
  await page.locator('.explore').click();
  await page.locator('.map-done').click();
  await expect(page.locator('.vote-row')).toHaveCount(15);
  await expect(page.locator('.vote-row[aria-pressed="true"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tillbaka till kartan' }).click();
  await expect(page.getByRole('dialog', { name: 'Ämneskartan' })).toBeVisible();
  expect(backend.posts).toBe(0);
});

for (const path of ['/', '/amneskartan.html'])
  test(`the map at ${path} sends the same kind of vote`, async ({ page, backend }) => {
    await page.goto(path);
    await expect(page.locator('.review-note, .modes, .top')).toHaveCount(0);
    await expect(page.locator('.game-roles button')).toHaveCount(3);
    await page.locator('.game-roles button').nth(1).click();
    const handle = page.locator('.sheet-handle');
    if (await handle.isVisible()) await handle.click();
    await page.locator('.map-row', { hasText: 'Förvärmning' }).last().click();
    await page.getByRole('button', { name: 'Välj ämnet' }).click();
    await page.locator('.map-done').click();
    await checkPage(page);
    await page.locator('.scenario-choice').first().click();
    expect(backend.posts).toBe(0);
    await page.getByText('Spara mitt svar').click();
    await expect(page.locator('.thanks h1')).toHaveText('Tack för din röst!');
    await checkPage(page);
    expect(backend.posts).toBe(1);
    expect(backend.rows[0]).toMatchObject({ role: 'an_ssk' });
    expect(backend.rows[0]).not.toHaveProperty('dialogue');
  });
