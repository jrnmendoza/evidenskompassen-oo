import { readFile } from 'node:fs/promises';
import { test as base, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DEFAULT_SYNC_CONFIG as config } from '../src/config';
import { DEFAULT_TOPICS } from '../src/data/topics';
import { SAMPLE_SUBMISSIONS } from '../src/data/sampleResponses';

const endpoint = config.supabaseUrl + '/rest/v1/jc_responses';
const select = '?select=id,role,votes,scenarios,created_at&order=created_at.desc&limit=500';
const key = 'oo_jc_submissions_v1';

// Fail closed. Only the local preview is allowed onto the network.
const test = base.extend<{ backend: { rows: Record<string, unknown>[]; posts: number } }>({
  backend: [
    async ({ page, context, baseURL }, use) => {
      const backend = { rows: [] as Record<string, unknown>[], posts: 0 };
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await context.route('**/*', async (route) => {
        const req = route.request();
        const url = req.url();
        if (url.startsWith(baseURL + '/')) return route.continue();
        if (url === endpoint + select && req.method() === 'GET') return route.fulfill({ json: backend.rows });
        if (url === endpoint && req.method() === 'POST') {
          backend.posts++;
          const headers = req.headers();
          expect(headers).toMatchObject({
            'content-type': 'application/json',
            apikey: config.supabaseAnonKey,
            authorization: 'Bearer ' + config.supabaseAnonKey,
            prefer: 'return=minimal',
          });
          const body = req.postDataJSON();
          expect(Object.keys(body).sort()).toEqual(['created_at', 'id', 'role', 'scenarios', 'votes']);
          expect(body.id).toMatch(/^[a-f0-9-]{36}$/);
          expect(new Date(body.created_at).toISOString()).toBe(body.created_at);
          expect(Object.keys(body.votes).sort()).toEqual(DEFAULT_TOPICS.map((t) => t.id).sort());
          expect(Object.values(body.votes).filter((v) => v !== 'skip')).toHaveLength(3);
          expect(
            Object.values(body.votes).every((v) => ['skip', 'whole_team', 'my_role'].includes(String(v))),
          ).toBe(true);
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
    await Promise.allSettled(document.getAnimations().map((a) => a.finished));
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

async function ballot(page: Page) {
  const count = page.locator('.vote-actions');
  await expect(count).toContainText('0 / 3 valda');
  await expect(count.locator('.primary')).toBeDisabled();
  const options = page.locator('.vote-row');
  for (let i = 0; i < 3; i++) await options.nth(i).locator('button').first().click();
  await expect(count).toContainText('3 / 3 valda');
  await expect(options.nth(3).locator('button').first()).toBeDisabled();
  const another = options.first().locator('button').last();
  await another.click();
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

test('dialogue, branch references, undo, article return, anonymous vote and deduplication', async ({
  page,
  backend,
}) => {
  await page.goto('/');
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
    await proceed.click();
    await expect(page.locator('.choice')).toHaveCount(3);
    await page.locator('.choice').nth(first).click();
    await expect(page.locator('#last-action strong')).toHaveText('Ditt val · Operationssjuksköterska');
    if (i === 0) {
      await page.getByText('Ångra val').click();
      await expect(page.getByRole('meter').first()).toHaveAttribute('aria-valuenow', '60');
      await page.locator('.choice').nth(first).click();
      await expect(page.getByRole('meter').first()).toHaveAttribute('aria-valuenow', '70');
      await proceed.click();
      await page.locator('.next-turn').getByText('Tillbaka').click();
      await expect(page.locator('#speaker')).toHaveText('Astrid, 83 år');
      await expect(page.getByRole('meter').first()).toHaveAttribute('aria-valuenow', '70');
    }
    await proceed.click();
    await proceed.click();
    await expect(page.locator('.choice')).toHaveCount(2);
    await page.locator('.choice').nth(second).click();
    await proceed.click();
    if (i === 0) {
      await expect(page.locator('.evidence a')).toHaveAttribute('href', /39164036/);
      await checkPage(page);
      await page.getByText('Fler artiklar', { exact: true }).click();
      await expect(page.locator('article')).toHaveCount(3);
      await page.getByText('Spela', { exact: true }).click();
      await page.locator('.log-button').click();
      await expect(page.getByRole('dialog').locator('.own')).toHaveCount(2);
      await page.keyboard.press('Escape');
    }
    if (i > 1) {
      await expect(page.locator('.evidence')).toContainText(
        'Klinisk reflektion · inget enkelt forskningsfacit',
      );
      await expect(page.locator('.evidence a')).toHaveCount(0);
    }
    await page.locator('.next-turn .primary').click();
  }
  await page.locator('.chronicle summary').click();
  await expect(page.locator('.chronicle a')).toHaveCount(2);
  await expect(page.locator('.chronicle a').nth(1)).toHaveAttribute('href', /34299991/);
  await page.getByText(/Visa övriga ämnen/).click();
  await expect(page.locator('.vote-row')).toHaveCount(15);
  await ballot(page);
  await expect(page.locator('.thanks')).toContainText('Tack för din röst');
  expect(backend.posts).toBe(1);
  const local = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  expect(local).toHaveLength(1);
  expect(local[0]).toMatchObject({
    role: 'op_ssk',
    id: backend.rows[0].id,
    source: 'local',
    createdAt: backend.rows[0].created_at,
  });
  await checkPage(page);
  await page.getByText('Se Insikter').click();
  await expect(page.locator('.source')).toContainText('1 anonymt svar');
  await expect(page.locator('.tally strong')).toHaveText(['1', '0', '0']);
  await expect(page.locator('.recommendation')).toHaveCount(3);
  await expect(page.locator('.signals span')).toHaveCount(0);
});

test('eight duels cover 15 topics, scenario back preserves votes and keyboard shortcuts work', async ({
  page,
  backend,
}) => {
  await page.goto('/');
  await page.locator('.role-card').nth(1).press('Enter');
  await page.locator('.modes button').last().press('Enter');
  await expect(page.locator('.duel-option')).toHaveCount(2);
  await checkPage(page);
  const titles = new Set<string>();
  for (let i = 1; i <= 8; i++) {
    await expect(page.locator('.duel h1')).toContainText('Duell ' + i + ' av 8');
    for (const title of await page.locator('.duel-option strong').allTextContents()) titles.add(title);
    if (i === 3) {
      await page.getByText('Artiklar', { exact: true }).click();
      await page.keyboard.press('ArrowRight');
      await page.getByText('Spela', { exact: true }).click();
      await expect(page.locator('.duel h1')).toContainText('Duell 3 av 8');
      await page.locator('.duel-option').first().focus();
    }
    await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight');
  }
  expect(titles.size).toBe(15);
  await ballot(page);
  await page.getByText('Tillbaka', { exact: true }).click();
  await expect(page.locator('.vote-actions')).toContainText('3 / 3 valda');
  await page.locator('.vote-actions .primary').click();
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.scenario-choice')).toHaveCount(3);
    if (!i) await checkPage(page);
    await page.locator('.scenario-choice').nth(i).press('Enter');
  }
  expect(backend.posts).toBe(0);
  await page.getByText('Spara mitt svar').press('Enter');
  await expect(page.locator('.thanks')).toBeVisible();
  expect(backend.posts).toBe(1);
  expect(backend.rows[0]).toMatchObject({
    role: 'an_ssk',
    scenarios: {
      'scen-positioning': 'pos-roles',
      'scen-fasting-prep': 'prep-ward-handover',
      'scen-pediatric-team': 'ped-workflow-team',
    },
  });
  await page.getByText('Ny runda').click();
  await expect(page.locator('.role-card')).toHaveCount(3);
});

test('separate example data, cross-role filters, library search and archive', async ({ page, backend }) => {
  await page.goto('/');
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.empty')).toBeVisible();
  await checkPage(page);
  await page.getByText('Visa exempeldata').click();
  await expect(page.locator('.tally strong')).toHaveText(['3', '3', '3']);
  await expect(page.locator('.top-topics a')).toHaveCount(3);
  await expect(page.getByLabel(/CSV/)).toHaveCount(0);
  await page.locator('.compare select').selectOption('bridges');
  await expect(page.locator('.compare > details')).toHaveCount(2);
  await page.locator('.compare select').selectOption('focus');
  await page.locator('.compare > details > summary').first().click();
  await page.locator('.angles summary').first().click();
  await checkPage(page);
  await page.getByText(/Visa riktiga svar/).click();
  await expect(page.locator('.empty')).toBeVisible();
  await page.getByText('Artiklar', { exact: true }).click();
  await expect(page.locator('.paper')).toHaveCount(36);
  await page.getByRole('searchbox').fill('39164036');
  await expect(page.locator('.paper')).toHaveCount(1);
  await checkPage(page);
  await page.getByText('Återställ filter').click();
  await page.getByLabel('Svenska studier').check();
  await expect(page.locator('.paper')).toHaveCount(5);
  await page.getByText(/Diskuterade \(/).click();
  await expect(page.locator('.paper')).toHaveCount(8);
  await checkPage(page);
  expect(backend.posts).toBe(0);
});

test('existing rows, including JSON strings and duplicate IDs, work with exports', async ({
  page,
  backend,
}) => {
  const { source: _source, ...row } = SAMPLE_SUBMISSIONS[0];
  const entry = { ...row, id: 'existing' };
  backend.rows.push({
    ...entry,
    votes: JSON.stringify(entry.votes),
    scenarios: JSON.stringify(entry.scenarios),
    created_at: entry.createdAt,
  });
  await page.addInitScript(
    ([k, value]) => localStorage.setItem(k, value),
    [key, JSON.stringify([{ ...entry, source: 'local' }])],
  );
  await page.goto('/');
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.tally strong')).toHaveText(['1', '0', '0']);
  await page.getByText('Visa exempeldata').click();
  await expect(page.locator('.tally strong')).toHaveText(['3', '3', '3']);
  await page.getByText(/Visa riktiga svar/).click();
  const download = page.waitForEvent('download');
  await page.getByLabel(/som JSON/).click();
  const file = await download;
  expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toEqual([entry]);
  const csvDownload = page.waitForEvent('download');
  await page.getByLabel(/som CSV/).click();
  const csv = await readFile(await (await csvDownload).path(), 'utf8');
  expect(csv.split('\n')).toHaveLength(16);
  expect(csv).toContain('Antal röster');
  expect(csv).not.toContain('existing');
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
  await page.goto('/');
  await page.keyboard.press(tab);
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) await page.keyboard.press(tab);
  await expect(page.locator('.role-card').last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.mode-picker h1')).toBeFocused();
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
    await page.keyboard.press('Enter');
    await expect(page.locator('#prompt')).toBeFocused();
    await page.keyboard.press(tab);
    await expect(page.locator('.choice').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#speaker')).toBeFocused();
    await expect(page.locator('#speaker')).toHaveAccessibleDescription(/^Ditt val · Undersköterska.*”/);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press(tab);
    await expect(page.locator('.choice').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.locator('#outcome-title')).toBeFocused();
    await page.locator('.next-turn .primary').press('Enter');
  }
  await page.locator('.vote-options button').first().press('Space');
  await page.locator('.vote-actions .primary').press('Enter');
  await expect(page.locator('.thanks h1')).toHaveText('Sparat på den här enheten');
  await page.reload();
  await page.getByText('Insikter', { exact: true }).click();
  await expect(page.locator('.source')).toContainText('Kunde inte uppdatera');
  await expect(page.locator('.tally strong')).toHaveText(['0', '0', '1']);
});

test('compact scene, changing a decision, and the shorter final conversation', async ({ page, backend }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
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
    for (let n = 0; n < 3; n++) await next.click();
    await choose.nth(1).click();
    await next.click();
    if (i < 3) await next.click();
    await expect(choose).toHaveCount(2);
    await choose.first().click();
    await next.click();
    if (!i) {
      await expect(page.locator('.evidence a')).toHaveAttribute('href', /25867040/);
      await page.getByText('Ångra val').click();
      await choose.last().click();
      await next.click();
      await expect(page.locator('.evidence a')).toHaveAttribute('href', /36620282/);
    }
    await page.locator('.next-turn .primary').click();
  }
  await expect(page.locator('.vote-actions')).toContainText('0 / 3 valda');
  expect(backend.posts).toBe(0);
});

test('illustrated cards stay readable, an earlier change follows through to duel eight and the ballot', async ({
  page,
  backend,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.locator('.role-card').first().click();
  await page.locator('.modes button').last().click();
  const options = page.locator('.duel-option');
  const cards = page.locator('.duel-option .topic-art');
  const slots = page.locator('.duel-track button');
  const dialog = page.getByRole('dialog');
  const ids = new Set<string>();
  const first = await cards.first().getAttribute('data-topic');
  const alternate = await cards.last().getAttribute('data-topic');
  await page.getByRole('button', { name: 'Om ämnena' }).click();
  await expect(dialog.locator('h3')).toHaveCount(2);
  await checkPage(page);
  await page.keyboard.press('Escape');
  for (let i = 0; i < 8; i++) {
    await expect(slots).toHaveCount(i);
    await expect(page.locator('.duel h1')).toContainText('Duell ' + (i + 1) + ' av 8');
    for (const id of await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-topic')!)))
      ids.add(id);
    const overlap = await page.locator('.match').evaluate((el) => {
      const badge = el.querySelector('.or')!.getBoundingClientRect();
      return [...el.querySelectorAll('strong,.pick,.explain')].some((node) => {
        const r = node.getBoundingClientRect();
        return r.left < badge.right && r.right > badge.left && r.top < badge.bottom && r.bottom > badge.top;
      });
    });
    expect(overlap).toBe(false);
    if (i === 7) {
      await expect(cards.last()).toHaveAttribute('data-topic', first!);
      await slots.first().click();
      await checkPage(page);
      await page.keyboard.press('ArrowRight');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Byt till B' }).click();
      await expect(cards.last()).toHaveAttribute('data-topic', alternate!);
      await expect(slots.first()).toBeFocused();
    }
    await options.first().click();
  }
  expect(ids.size).toBe(15);
  await expect(page.locator('.vote-actions')).toContainText('0 / 3 valda');
  await expect(page.locator('.vote-topic .topic-art').first()).toHaveAttribute('data-topic', alternate!);
  await expect(page.locator('.vote-row')).toHaveCount(8);
  expect(backend.posts).toBe(0);
});
