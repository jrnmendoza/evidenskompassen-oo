import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PAST_ARTICLES } from '../src/data/articles';
import { CANDIDATE_ARTICLES } from '../src/data/candidates';
import { DEFAULT_TOPICS } from '../src/data/topics';
import { SCENARIOS } from '../src/data/scenarios';
import { ARTICLES, near, NODE, NODES, PERIODS, relatedTopics, THREADS, TOPICS } from '../src/map/graph';

const FILE = resolve('dist-amneskarta/index.html');
const outside: string[] = [];

async function open(page: Page) {
  outside.length = 0;
  page.on('request', (r) => !/^(file|data):/.test(r.url()) && outside.push(r.url()));
  await page.goto('file://' + FILE);
  await page.locator('.game-roles button').first().click();
  await expect(page.locator('dialog.map')).toBeVisible();
}
const title = (page: Page) => page.locator('.map-panel').getByRole('heading', { level: 2 });
test('every article that can be chosen in the map answers the question of its own topic', () => {
  const main = ARTICLES.filter((a) => a.main);
  const chosen = main.map((a) => a.topics[0] + ' ' + (a.paper as { pmid: string }).pmid);
  const options = SCENARIOS.flatMap((q) => q.options.map((o) => q.topicId + ' ' + o.id));
  expect(chosen.sort()).toEqual(options.sort());
});

type Name = { label: string; left: number; right: number; top: number; bottom: number };
type Spot = { x: number; y: number; alpha: number; moving: number };
/** Where a node is on the page. */
const where = (page: Page, id: string) =>
  page.locator('canvas').evaluate((c, id) => {
    const box = c.getBoundingClientRect();
    const at = (c as unknown as { map: { where(id: string): Spot } }).map.where(id);
    return { ...at, x: at.x + box.x, y: at.y + box.y };
  }, id);

test('the map holds every topic and article once, and only links from the data', () => {
  expect(TOPICS.map((t) => t.id).sort()).toEqual(DEFAULT_TOPICS.map((t) => t.id).sort());
  expect(new Set(NODES.map((n) => n.id)).size).toBe(NODES.length);
  const inTopics = CANDIDATE_ARTICLES.filter((a) => DEFAULT_TOPICS.some((t) => t.id === a.topicId));
  // One earlier Journal Club article is also in the bank. It is one dot, marked as discussed.
  expect(ARTICLES).toHaveLength(inTopics.length + PAST_ARTICLES.length - 1);
  expect(ARTICLES.filter((a) => a.discussed)).toHaveLength(PAST_ARTICLES.length);
  for (const a of inTopics) expect(NODE.get(a.pmid)!.topics).toEqual([a.topicId]);
  for (const a of ARTICLES) {
    expect(PERIODS.filter((p) => a.year! >= p.from && a.year! <= p.to)).toHaveLength(1);
    // Every dot has a short Swedish name, never a study type or an English title.
    expect(a.label.length).toBeLessThan(60);
    if ('studyType' in a.paper!) expect(a.label).not.toBe(a.paper.studyType);
    else expect(a.label).not.toBe(a.paper!.title);
  }
});

test('all topics get the same size, three selectable articles and at least one connection', () => {
  for (const t of TOPICS) {
    const articles = near(t.id, 'article');
    expect(articles.filter((a) => a.main)).toHaveLength(3);
    expect(near(t.id, 'source').length).toBeGreaterThan(0);
    expect(relatedTopics(t.id).length).toBeGreaterThan(0);
  }
});

test('each shared thread is supported by the text of its articles', () => {
  const words: Record<string, RegExp> = {
    hip: /hip fracture|femoral neck|höftfraktur/i,
    children: /child|pa?ediatric|barn/i,
    handover: /hand-?\s?offs?|handover|rapport|information transfer|Operating Room to the Postanesthesia/i,
    joint: /arthroplasty|protes/i,
    team: /team|samarbete|yrkesgrupper/i,
    infection: /infection|infektion/i,
    staff: /belastning|ergonomi|arbetsställning|arbetsmiljö|stråldos|sömn|trött|ansträngning/i,
    pain: /pain|smärta/i,
    training: /training|education|utbildning|introduktion|träning|lär sig/i,
    patient: /erfarenhet|experience|upplev|perspektiv|törst|komfort|nöjda/i,
  };
  for (const thread of THREADS) {
    expect(new Set(thread.articles).size).toBe(thread.articles.length);
    expect(NODE.get(thread.id)!.topics.length).toBeGreaterThan(1);
    for (const id of thread.articles) {
      const paper = NODE.get(id)!.paper!;
      const text = [paper.title, 'pmid' in paper ? paper.swedishSummary + (paper.focus ?? '') : paper.swedishTakeaway];
      expect(text.join(' '), `${thread.label}: ${id}`).toMatch(words[thread.id]);
    }
  }
});

test('the prototype can be played to the end offline, and sends and saves nothing', async ({ page }) => {
  const html = readFileSync(FILE, 'utf8');
  // The browser itself refuses every connection from the file.
  expect(html).toContain("default-src 'none'");
  expect(html).not.toContain('connect-src');
  await open(page);
  await page.getByRole('button', { name: /^Fasta och törst/ }).click();
  await expect(title(page)).toHaveText('Fasta och törst');
  await page.getByRole('button', { name: 'Välj ämnet' }).click();
  await page.locator('.map-done').click();
  await expect(page.getByText('Prototyp · inga svar skickas eller sparas')).toBeVisible();
  // An article opens on top of the question, and closing it returns there.
  await page.getByRole('button', { name: /^Artikel om/ }).first().click();
  const reader = page.locator('.game-reader');
  await expect(reader.getByRole('link', { name: /Öppna i PubMed/ })).toBeVisible();
  await reader.getByRole('button', { name: /^Fasta och törst/ }).click();
  await reader.getByRole('button', { name: 'Tillbaka' }).click();
  await page.keyboard.press('Escape');
  await expect(reader).toHaveCount(0);
  await page.locator('.scenario-choice').first().click();
  await page.getByText('Spara mitt svar').click();
  await expect(page.getByRole('heading', { name: 'Tack för din röst!' })).toBeVisible();
  await expect(page.getByText(/Insikter/)).toHaveCount(0);
  // Ready for the next person, with nothing left of the last one.
  await page.getByRole('button', { name: 'Till starten' }).click();
  await page.locator('.game-roles button').last().click();
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect(outside).toEqual([]);
});

test('a topic leads to its source, an article, the reference and a related topic', async ({ page }) => {
  await open(page);
  const topic = DEFAULT_TOPICS.find((t) => t.id === 'geriatric-delirium')!;
  await page.getByRole('button', { name: /^Delirium vid höftfraktur/ }).click();
  await expect(title(page)).toBeFocused();
  await expect(page.getByText(topic.whyNow)).toBeVisible();
  await expect(page.getByText('Tema från tidigare Journal Club, 29 apr och 16 sep')).toBeVisible();
  await page.getByRole('button', { name: /^Demens och kommunikation, 2016/ }).click();
  await expect(page.getByText('Diskuterad på Journal Club 16 sep. Årtalet saknas i underlaget.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Öppna i PubMed/ })).toHaveAttribute(
    'href',
    'https://pubmed.ncbi.nlm.nih.gov/25867040/',
  );
  await page.keyboard.press('Escape');
  await expect(title(page)).toHaveText('Delirium vid höftfraktur');
  await page.getByRole('button', { name: /^Tryckskador på hälar/ }).click();
  await expect(title(page)).toHaveText('Tryckskador på hälar');
  await page.getByRole('button', { name: 'Alla ämnen' }).click();
  await expect(page.getByText('Du har utforskat 2 av 15.')).toBeVisible();
});

test('search finds articles by Swedish words, author and PMID', async ({ page }) => {
  await open(page);
  const field = page.getByRole('searchbox');
  for (const [query, hit] of [
    ['4at svenska', 'Svenska 4AT och delirium, 2021'],
    ['krupic', 'Demens och kommunikation, 2016'],
    ['41257406', 'Vätskefasta hos vuxna, 2026'],
  ]) {
    await field.fill(query);
    await expect(page.locator('.map-row strong', { hasText: hit })).toBeVisible();
  }
  await field.fill('qqqq');
  await expect(page.locator('.map-panel [role=status]')).toHaveText('Inga träffar. Prova ett annat ord.');
});

test('tapping, dragging and zooming the web works', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(2500);
  let at = await where(page, 'hip');
  await page.mouse.click(at.x, at.y);
  await expect(title(page)).toHaveText('Höftfraktur');
  await page.waitForTimeout(2500);
  // The chosen thread is centred and its articles sit on both sides.
  const [root, left, right] = [await where(page, 'hip'), await where(page, '36224550'), await where(page, '21841719')];
  expect((left.x - root.x) * (right.x - root.x)).toBeLessThan(0);
  // Drag: the node follows the finger, and springs back when it is let go.
  await page.mouse.move(root.x, root.y);
  await page.mouse.down();
  await page.mouse.move(root.x + 90, root.y + 120, { steps: 8 });
  at = await where(page, 'hip');
  expect(Math.hypot(at.x - root.x - 90, at.y - root.y - 120)).toBeLessThan(12);
  await page.mouse.up();
  await expect(title(page)).toHaveText('Höftfraktur');
  await expect
    .poll(async () => {
      const now = await where(page, 'hip');
      return Math.hypot(now.x - root.x, now.y - root.y);
    })
    .toBeLessThan(30);
  // A tap on empty space shows everything again.
  await page.mouse.click(12, 450);
  await expect(page.getByRole('heading', { name: 'Ämneskartan' })).toBeVisible();
  await expect.poll(async () => (await where(page, 'children')).alpha).toBeGreaterThan(0.95);
  const [a, b] = [await where(page, 'fasting-thirst-prep'), await where(page, 'green-or-materials')];
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Zooma in' }).click();
  await expect
    .poll(async () => {
      const [c, d] = [await where(page, 'fasting-thirst-prep'), await where(page, 'green-or-materials')];
      return Math.hypot(c.x - d.x, c.y - d.y) / Math.hypot(a.x - b.x, a.y - b.y);
    })
    .toBeGreaterThan(1.7);
});

type Moving = { x: number; y: number; vx: number; vy: number; node: { id: string; kind: string } };
type Inside = { flying: Map<Moving, number>; bodies: Moving[]; light(route: Moving[], progress: number): void };
/** Drags a topic and lets go, either in motion or after holding still. */
async function flick(page: Page, id: string, hold = 0) {
  const at = await where(page, id);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(at.x + i * 22, at.y + i * 12);
    await page.waitForTimeout(12);
  }
  await page.waitForTimeout(hold);
  await page.mouse.up();
  return page.locator('canvas').evaluate((c) => (c as unknown as { map: Inside }).map.flying.size);
}

test('a flicked topic flies, bounces, stays on the screen and comes home', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(2500);
  const home = await where(page, 'recovery-oncall');
  expect(await flick(page, 'recovery-oncall')).toBe(1);
  const box = (await page.locator('canvas').boundingBox())!;
  let furthest = 0;
  let others = 0;
  for (let i = 0; i < 25; i++) {
    const at = await where(page, 'recovery-oncall');
    furthest = Math.max(furthest, Math.hypot(at.x - home.x, at.y - home.y));
    expect(at.x).toBeGreaterThan(box.x);
    expect(at.x).toBeLessThan(box.x + box.width);
    expect(at.y).toBeGreaterThan(box.y);
    expect(at.y).toBeLessThan(box.y + box.height);
    others = Math.max(
      others,
      await page.locator('canvas').evaluate((c) => (c as unknown as { map: Inside }).map.flying.size),
    );
    await page.waitForTimeout(60);
  }
  // Further than the finger went, and it knocked something else along the way.
  expect(furthest).toBeGreaterThan(170);
  expect(others).toBeGreaterThan(1);
  await expect
    .poll(
      async () => {
        const now = await where(page, 'recovery-oncall');
        return Math.hypot(now.x - home.x, now.y - home.y);
      },
      { timeout: 10_000 },
    )
    .toBeLessThan(8);
  // Throwing is play. It neither opens nor chooses anything.
  await expect(page.getByRole('heading', { name: 'Ämneskartan' })).toBeVisible();
  await expect(page.locator('.map-done')).toHaveText(/Rösta\s*0/);
  // A topic that is held still before it is let go is put down, not thrown.
  expect(await flick(page, 'recovery-oncall', 200)).toBe(0);
});

/** Where the lights travel during two seconds: how many, and from which nodes. */
const lights = (page: Page) =>
  page.locator('canvas').evaluate(async (c) => {
    const { map } = c as unknown as { map: Inside };
    const real = map.light;
    const seen: { from: string; to: string; kinds: string[] }[] = [];
    map.light = function (route, progress) {
      if (progress < 1)
        seen.push({ from: route[0].node.id, to: route[route.length - 1].node.id, kinds: route.map((b) => b.node.kind) });
      real.call(this, route, progress);
    };
    await new Promise((done) => setTimeout(done, 2000));
    map.light = real;
    return seen;
  });

test('lights follow real connections, and out from the chosen one', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(1500);
  const everywhere = await lights(page);
  expect(everywhere.length).toBeGreaterThan(20);
  for (const l of everywhere) {
    expect(l.kinds).toEqual(['topic', 'article', 'thread', 'article', 'topic']);
    expect(l.from).not.toBe(l.to);
  }
  // Even with the pointer resting where another topic used to be.
  await flick(page, 'recovery-oncall');
  await page.locator('.map-row', { hasText: 'Fasta och törst' }).last().click();
  await page.waitForTimeout(1500);
  const chosen = await lights(page);
  expect(chosen.length).toBeGreaterThan(20);
  expect([...new Set(chosen.map((l) => l.from))]).toEqual(['fasting-thirst-prep']);
});

test('no topic gets more light than another', async ({ page }) => {
  await open(page);
  const ends = await page.locator('canvas').evaluate((c, ids) => {
    const { map } = c as unknown as { map: { route(id: string, turn: number): Moving[] | undefined } };
    const count: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const id of ids) for (let turn = 0; turn < 60; turn++) count[map.route(id, turn)!.at(-1)!.node.id]++;
    return Object.values(count);
  }, TOPICS.map((t) => t.id));
  expect(ends).toHaveLength(15);
  expect(Math.max(...ends) - Math.min(...ends)).toBeLessThanOrEqual(3);
});

test('with reduced motion nothing is thrown and no lights move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  expect(await flick(page, 'recovery-oncall')).toBe(0);
  expect(await lights(page)).toEqual([]);
});

for (const [width, height] of [
  [320, 640],
  [360, 740],
  [390, 844],
  [768, 1024],
  [1080, 1920],
  [1366, 700],
  [1920, 1080],
])
  test(`no topic name is cut off or covered on a ${width} × ${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const look = () =>
      page.locator('canvas').evaluate((c) => (c as unknown as { map: { names(): Name[] } }).map.names());
    await page.evaluate(() => document.fonts.ready);
    const names = await look();
    expect(names).toHaveLength(TOPICS.length);
    // Been to a topic and back. The web must look the same again.
    await page.locator('canvas').evaluate((c) => {
      const { map } = c as unknown as { map: { onSelect(id: string | null): void } };
      map.onSelect('geriatric-delirium');
    });
    await expect(page.locator('.map-panel h2').first()).toBeVisible();
    await page.locator('canvas').evaluate((c) => {
      (c as unknown as { map: { onSelect(id: string | null): void } }).map.onSelect(null);
    });
    const handle = page.getByRole('button', { name: 'Visa mer av kartan' });
    if (await handle.isVisible()) await handle.click();
    await expect
      .poll(async () => {
        const now = await look();
        return Math.max(...names.map((n, i) => Math.hypot(now[i]?.left - n.left, now[i]?.top - n.top)));
      })
      .toBeLessThan(8);
    // Clear of the explanation below the web, too.
    const bottom = (await page.locator('.map-layers').boundingBox())!.y + 16;
    const top = width < 560 ? 50 : 0;
    const inside = names.filter(
      (n) => n.left > -1 && n.right < width + 1 && n.top > top && n.bottom < bottom,
    );
    expect(inside.map((n) => n.label)).toEqual(names.map((n) => n.label));
    for (const [i, a] of names.entries())
      for (const b of names.slice(i + 1))
        expect(
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 5 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5,
          a.label + ' / ' + b.label,
        ).toBe(false);
  });

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('two fingers zoom without choosing anything, and one tap opens the topic', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const apart = async () => {
      const [a, b] = [await where(page, 'fasting-thirst-prep'), await where(page, 'green-or-materials')];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const before = await apart();
    const hand = await page.context().newCDPSession(page);
    const touch = (type: string, ...xs: number[]) =>
      hand.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: xs.map((x, id) => ({ id, x, y: 420 })),
      });
    await touch('touchStart', 170, 220);
    for (let i = 1; i <= 8; i++) await touch('touchMove', 170 - i * 8, 220 + i * 8);
    await touch('touchEnd');
    expect((await apart()) / before).toBeGreaterThan(1.8);
    await expect(page.getByRole('button', { name: 'Visa alla ämnen' })).toBeVisible();
    await page.getByRole('button', { name: 'Visa hela kartan' }).tap();
    await expect.poll(async () => (await apart()) / before).toBeLessThan(1.1);
    const at = await where(page, 'psych-safety');
    await page.touchscreen.tap(at.x, at.y);
    await expect(title(page)).toHaveText('Att våga säga till');
    await expect(title(page)).toBeInViewport();
  });
});

for (const [width, height] of [
  [1366, 700],
  [320, 640],
  [1080, 1920],
])
  test(`the opening screen fits and is accessible at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('file://' + FILE);
    await expect(page.locator('.game-roles button')).toHaveText([
      'Operationssjuksköterska',
      'Anestesisjuksköterska',
      'Undersköterska',
    ]);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    // The pictures never touch the text or the buttons.
    const covered = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect();
      const text = [...document.querySelectorAll('.game-welcome > *')].map(box);
      const hits = (a: DOMRect, b: DOMRect) =>
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const art = [...document.querySelectorAll('.game-web .topic-art')].map(box);
      return art.filter((a) => a.width && text.some((b) => hits(a, b))).length;
    });
    expect(covered).toBe(0);
  });

test('labels keep clear of each other around every topic', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  for (const t of TOPICS) {
    await page.getByRole('button', { name: new RegExp('^' + t.label) }).first().click();
    await expect(title(page)).toHaveText(t.label);
    const clashes = await page
      .locator('canvas')
      .evaluate((c) => (c as unknown as { map: { clashes(): string[] } }).map.clashes());
    expect(clashes, t.label).toEqual([]);
    await page.getByRole('button', { name: 'Alla ämnen' }).click();
  }
});

test('the time view puts articles in their year and says what is missing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.getByRole('button', { name: 'Tid', exact: true }).click();
  await expect(page.getByText('Temat finns i anteckningar 2025–2026')).toBeVisible();
  const [old, mid, late] = [await where(page, '17065896'), await where(page, '29221844'), await where(page, '41041431')];
  expect(old.x).toBeLessThan(mid.x);
  expect(mid.x).toBeLessThan(late.x);
  expect(Math.abs(old.y - late.y)).toBeLessThan(12);
  await page.mouse.click(late.x, late.y);
  await expect(title(page)).toHaveText('Fantomsmärta efter benamputation');
});

for (const [name, size] of [
  ['computer', { width: 1366, height: 700 }],
  ['phone', { width: 375, height: 667 }],
  ['touchscreen', { width: 3840, height: 2160 }],
  ['standing screen', { width: 1080, height: 1920 }],
] as const)
  test(`the ${name} layout is accessible, fits, and shows all topics`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    for (const t of TOPICS) {
      const at = await where(page, t.id);
      expect(at.x).toBeGreaterThan(10);
      expect(at.x).toBeLessThan(size.width - 10);
      expect(at.y).toBeGreaterThan(10);
      expect(at.y).toBeLessThan(size.height - 40);
    }
    const check = async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(await page.locator('.map-panel').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThan(1);
      for (const b of await page.locator('.map-stage button, .sheet-handle').all())
        if (await b.isVisible()) {
          await expect(b).toBeInViewport({ ratio: 1 });
          expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(43.9);
        }
    };
    await check();
    const handle = page.locator('.sheet-handle');
    if (await handle.isVisible()) await handle.click();
    await page.getByRole('button', { name: /^Att våga säga till/ }).click();
    await check();
    await page.getByRole('button', { name: /^Hierarki vid debriefing/ }).click();
    await check();
    await page.getByRole('button', { name: 'Tid', exact: true }).click();
    await check();
  });
