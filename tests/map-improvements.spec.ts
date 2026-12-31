import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROLES } from '../src/data/roles';
import { ARTICLES, forRole, NEAR, NODES, TOPICS, THREAD_NODES, traceConnections } from '../src/map/graph';

const file = pathToFileURL(resolve('dist-amneskarta/index.html')).href;
test('traces use only actual links and reach exactly the documented themes for each topic', () => {
  for (const n of NODES) {
    const trace = traceConnections(n.id);
    for (const key of trace.edges) {
      const [a, b] = key.split('/');
      expect(NEAR.get(a)?.has(b)).toBe(true);
      expect(trace.nodes.has(a) && trace.nodes.has(b)).toBe(true);
    }
    if (n.kind === 'topic')
      for (const theme of THREAD_NODES) expect(trace.nodes.has(theme.id)).toBe(theme.topics.includes(n.id));
  }
});

test('a topic name opens the same detail as the picture, with no choice made', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(file);
  await page.locator('.game-roles button').first().click();
  const topic = TOPICS.find((t) => t.id === 'fasting-thirst-prep')!;
  const point = await page.locator('canvas').evaluate((c, id) => {
    const map = (c as HTMLCanvasElement & { map: { where(id: string): { x: number; y: number }; cam: { k: number } } }).map;
    const { x, y } = map.where(id);
    return { x, y: y + 32 * map.cam.k + 15 };
  }, topic.id);
  await page.mouse.click(point.x, point.y);
  await expect(page.locator('.topic-head h2')).toHaveText(topic.label);
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
});

test.describe('article titles on mobile', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

  test('tapping the words opens and reopens the paper without voting', async ({ page }) => {
    await page.goto(file);
    await page.locator('.game-roles button').first().tap();
    const handle = page.locator('.sheet-handle');
    await handle.tap();
    await page.locator('.map-row[data-node="fasting-thirst-prep"]').first().tap();
    await expect(page.locator('.topic-head h2')).toHaveText('Fasta och törst');

    // Locate the printed words independently of the engine's pointer targets.
    const tapTitle = async () => {
      const { x, y } = await page.locator('canvas').evaluate((canvas) => {
        const c = canvas as HTMLCanvasElement & { map: { draw(): void } };
        const ctx = c.getContext('2d')!;
        const fill = ctx.fillText;
        const box = c.getBoundingClientRect();
        const points: { x: number; y: number }[] = [];
        ctx.fillText = function (text, x, y) {
          if (text.startsWith('Törst och')) {
            const side = ctx.textAlign === 'right' ? -1 : 1;
            points.push({ x: box.left + x + side * ctx.measureText(text).width * 0.7, y: box.top + y });
          }
          fill.call(ctx, text, x, y);
        };
        try { c.map.draw(); } finally { ctx.fillText = fill; }
        return points[0];
      });
      await page.touchscreen.tap(x, y);
      await expect(page.locator('.map-panel h2')).toHaveText('Törst och hunger');
      await expect(page.locator('.paper-title')).toBeVisible();
    };
    await tapTitle();
    await handle.tap();
    await expect(handle).toHaveAttribute('aria-expanded', 'false');
    await tapTitle();
    await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
  });
});

test('all themes and sources fit between the pictures on a tall phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(file);
  await page.locator('.game-roles button').first().click();
  const labels = await page.locator('canvas').evaluate((c) => {
    type Body = { node: { kind: string; id: string } };
    const m = (c as HTMLCanvasElement & { map: {
      bodies: Body[]; pill(b: Body): { bare: boolean; w: number; h: number };
      where(id: string): { x: number; y: number };
      names(): { top: number; bottom: number; left: number; right: number }[];
    } }).map;
    const boxes = m.names();
    return m.bodies.filter((b) => ['thread', 'source'].includes(b.node.kind)).map((b) => {
      const { x, y } = m.where(b.node.id);
      const { w, h, bare } = m.pill(b);
      const free = boxes.every((r) => x + w / 2 <= r.left || x - w / 2 >= r.right ||
        y + h / 2 <= r.top || y - h / 2 >= r.bottom);
      boxes.push({ left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 });
      return !bare && free && x >= w / 2 && x + w / 2 <= c.clientWidth;
    });
  });
  expect(labels).toEqual(Array(13).fill(true));
});

test('a short phone has named shortcuts, one-finger zoom and a keyboard directory', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(file);
  await page.locator('.game-roles button').first().click();
  await expect(page.locator('.map-strip button')).toHaveCount(13);
  await page.getByRole('button', { name: 'Zooma in' }).click();
  await page.getByRole('button', { name: 'Visa hela kartan' }).click();
  await page.locator('.map-strip').getByText('Journal Club', { exact: true }).click();
  await expect(page.locator('.map-panel h2')).toHaveText('Journal Club');
  await page.getByRole('button', { name: 'Alla ämnen' }).click();
  await page.locator('.map-directory summary').press('Enter');
  await page.locator('.map-tags').getByText('Barn', { exact: true }).press('Enter');
  await expect(page.locator('.map-panel h2')).toHaveText('Barn');
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
});

test('the summary distinguishes a topic from its chosen paper and updates on undo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(file);
  await page.locator('.game-roles button').first().click();
  await page.locator('.map-row', { hasText: 'Fasta och törst' }).click();
  await page.getByText('Välj ämnet', { exact: true }).click();
  const summary = page.locator('.selection-summary');
  await expect(summary).toContainText('En följdfråga kvar');
  await page.locator('.map-panel section').first().locator('.map-row').first().click();
  await page.getByText('Välj artikeln', { exact: true }).click();
  await expect(summary).toContainText('granska din röst');
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*1/);
  await page.getByText('Vald. Ta bort valet', { exact: true }).click();
  await expect(summary).toContainText('En följdfråga kvar');
  await summary.click();
  await expect(page.locator('.map-picks li')).toHaveCount(1);
  await page.locator('.map-picks button').click();
  await page.getByText('Valt. Ta bort valet', { exact: true }).click();
  await expect(summary).toHaveCount(0);
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
});

test('inactivity covers the round, allows resuming and then clears even a nested reader', async ({ page }) => {
  await page.clock.install();
  await page.goto(file);
  await page.locator('.game-roles button').first().click();
  await page.locator('.map-row', { hasText: 'Fasta och törst' }).click();
  await page.getByText('Välj ämnet', { exact: true }).click();
  await page.clock.fastForward(150_000);
  await page.keyboard.press('Tab');
  await page.clock.fastForward(60_000);
  const guard = page.locator('.game-idle');
  await expect(guard).not.toBeVisible();
  await page.clock.fastForward(121_000);
  await expect(guard).toBeVisible();
  await guard.getByText('Fortsätt där jag var').click();
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*1/);
  await page.locator('.map-done').click();
  await page.getByRole('button', { name: /^Artikel om/ }).first().click();
  await expect(page.locator('.game-reader')).toBeVisible();
  await page.clock.fastForward(181_000);
  await expect(guard).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.locator('.game-reader, .thanks, .vote-stage')).toHaveCount(0);
  await expect(page.locator('.game-roles button')).toHaveCount(3);
  await page.locator('.game-roles button').last().click();
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test('role markers distinguish a specific audience from the whole team', () => {
  for (const paper of ARTICLES) {
    const audience = paper.paper!.primaryRoles;
    for (const role of ROLES) {
      expect(forRole(paper, role.id)).toBe(audience.includes(role.id) && audience.length < ROLES.length);
    }
  }
});

test('each profession has its own reading list and keeps every voting choice', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(file);
  for (const role of ROLES) {
    await page.locator(`.game-roles [data-role="${role.id}"]`).click();
    await page.getByRole('button', { name: 'För min roll', exact: true }).click();
    await expect(page.locator('.map-panel h2')).toHaveText(role.label);
    const list = page.locator('.role-list .map-row');
    const ids = await list.evaluateAll((rows) => rows.map((r) => r.getAttribute('data-node')));
    expect(ids.sort()).toEqual(ARTICLES.filter((a) => forRole(a, role.id)).map((a) => a.id).sort());
    await list.first().click();
    await expect(page.locator('.role-info')).toContainText(role.label.toLowerCase());
    await page.getByRole('button', { name: 'För min roll', exact: true }).click();
    await expect(list).toHaveCount(ids.length);
    await page.getByRole('button', { name: 'Alla ämnen', exact: true }).click();
    await expect(page.locator('.map-row')).toHaveCount(TOPICS.length);
    await page.locator('[data-node="fasting-thirst-prep"]').click();
    await expect(page.locator('.map-panel section').first().locator('.map-row')).toHaveCount(3);
    await page.locator('[data-node="41257406"]').click();
    await expect(page.locator('.role-info')).toHaveText('För hela teamet');
    await expect(page.locator('.role-example-map strong')).toHaveText(role.label);
    await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
    await page.locator('.map-exit').click();
  }
});
