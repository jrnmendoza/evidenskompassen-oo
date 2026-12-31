// Spelar alla sex vägar mot en byggd version och mäter klick, vyer, läsning och scroll.
// All extern trafik stoppas. Inga röster kan nå produktionsdatabasen.
//   node scripts/playthrough.mjs <url> <utmapp> [bredd×höjd ...]
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const [url = 'http://127.0.0.1:4184/survey.html', out = 'playthrough', ...sizes] = process.argv.slice(2);
const viewports = (sizes.length ? sizes : ['390x844', '1440x900']).map((s) => s.split('x').map(Number));
fs.mkdirSync(out, { recursive: true });
const origin = new URL(url).origin;

// Modell för tidsuppskattning: 230 ord/min, 0,7 s per tryck och 2 s extra per beslut.
const WPM = 230;
const TAP = 0.7;
const DECISION = 2;

const browser = await chromium.launch();

async function play(role, mode, [width, height]) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width < 700,
    hasTouch: width < 700,
    locale: 'sv-SE',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const log = {
    role,
    mode,
    width,
    height,
    clicks: 0,
    screens: 0,
    decisions: 0,
    words: 0,
    scrollScreens: 0,
  };
  log.overflow = 0;
  log.errors = [];
  log.posts = 0;
  page.on('pageerror', (e) => log.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text()));
  await context.route('**/*', (route) => {
    const req = route.request();
    if (req.url().startsWith(origin + '/')) return route.continue();
    if (req.method() === 'POST') {
      log.posts++;
      return route.fulfill({ status: 201 });
    }
    return route.fulfill({
      json: {
        total: 0,
        start: '2026-12-01',
        end: '2027-05-31',
        counts: null,
        topics: {},
        angles: {},
      },
    });
  });
  const seen = new Set();
  const name = `${mode}-${role}-${width}`;
  // Räkna bara synlig text som inte redan har visats i en tidigare vy.
  async function screen(label, shot = role === 'op_ssk') {
    await page.waitForTimeout(shot ? (label.startsWith('scene') ? 1500 : 700) : 60);
    const { texts, extra } = await page.evaluate(() => {
      const texts = [];
      const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const el = walker.currentNode.parentElement;
        const text = walker.currentNode.data.trim();
        if (!text || el.closest('.sr, dialog:not([open]), [hidden], .scene-tools')) continue;
        if (el.closest('details:not([open])') && !el.closest('summary')) continue;
        const box = el.getBoundingClientRect();
        if (box.width > 1 && box.height > 1) texts.push(text);
      }
      const speech = document.querySelector('#spoken .sr')?.textContent;
      return {
        texts: speech ? [...texts.filter((t) => !speech.includes(t) || t.length > 24), speech] : texts,
        extra: Math.max(0, document.documentElement.scrollHeight - innerHeight),
      };
    });
    for (const t of texts) {
      if (seen.has(t)) continue;
      seen.add(t);
      log.words += t.split(/\s+/).length;
    }
    log.screens++;
    if (extra > 8) log.scrollScreens++;
    log.overflow += extra;
    if (shot)
      await page.screenshot({
        path: `${out}/${name}-${String(log.screens).padStart(2, '0')}-${label}.jpg`,
        quality: 72,
        type: 'jpeg',
      });
  }
  async function tap(locator, decision = false) {
    await locator.click();
    log.clicks++;
    if (decision) log.decisions++;
  }
  const started = Date.now();
  await page.goto(url);
  await page.locator('.role-card').first().waitFor();
  await screen('start');
  await tap(page.locator(`.role-card[data-role="${role}"]`), true);
  await screen('mode');
  await tap(page.locator('.modes button').nth(mode === 'dialogue' ? 0 : 1), true);

  if (mode === 'dialogue') {
    await page.locator('.novel').waitFor();
    for (let scene = 0; scene < 4; scene++) {
      await screen(`scene${scene + 1}`);
      for (let turn = 0; turn < 2; turn++) {
        while (await page.locator('.continue').count()) {
          await tap(page.locator('.continue'));
          await screen('line');
        }
        await tap(page.locator('.choice').first(), true);
        await screen(turn ? 'outcome' : 'reaction');
      }
      const label = page.locator('.next-turn .primary');
      await tap(label);
    }
    await screen('ballot');
    for (const n of [0, 5, 10]) await tap(page.locator('.vote-row').nth(n), true);
    await screen('ballot-chosen');
    await tap(page.locator('.vote-actions .primary'));
  } else {
    await page.locator('.duel-stage').waitFor();
    for (let group = 0; group < 5; group++) {
      await screen('group' + (group + 1));
      if (group % 2 === 0) {
        await tap(page.locator('.duel-option').nth(1), true);
        await screen('chosen' + (group + 1));
        log.screens--;
      } else log.decisions++;
      await tap(page.locator('.duel-tools .btn'));
    }
  }
  while (await page.locator('.scenario-choice').count()) {
    await screen('angle');
    const before = await page.locator('.scenario h1').innerText();
    await tap(page.locator('.scenario-choice').nth(1), true);
    await page.waitForFunction((t) => document.querySelector('.scenario h1')?.innerText !== t, before);
  }
  await screen('review');
  await tap(page.getByText('Spara mitt svar'));
  await page.locator('.thanks').waitFor();
  // Tacksidan ingår inte i måtten. Svaret är redan sparat.
  if (role === 'op_ssk') {
    await page.waitForTimeout(1300);
    await page.screenshot({
      path: `${out}/${name}-99-thanks.jpg`,
      quality: 72,
      type: 'jpeg',
    });
  }
  log.automationSeconds = Math.round((Date.now() - started) / 1000);
  log.minutes = +(log.words / WPM + (log.clicks * TAP + log.decisions * DECISION) / 60).toFixed(1);
  if (log.posts !== 1) log.errors.push('Antal inskick: ' + log.posts);
  await context.close();
  return log;
}

const jobs = [];
for (const size of viewports)
  for (const mode of ['dialogue', 'duel'])
    for (const role of ['op_ssk', 'an_ssk', 'usk']) jobs.push([role, mode, size]);
const results = [];
// Tre parallella spelare räcker och belastar inte datorn i onödan.
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let job; (job = jobs.shift());) results.push(await play(...job));
  }),
);
await browser.close();
results.sort((a, b) => a.width - b.width || a.mode.localeCompare(b.mode) || a.role.localeCompare(b.role));
fs.writeFileSync(out + '/metrics.json', JSON.stringify(results, null, 1));
console.table(
  results.map(({ errors, automationSeconds, height, ...r }) => ({
    ...r,
    errors: errors.length,
  })),
);
for (const r of results) if (r.errors.length) console.log(r.role, r.mode, r.width, r.errors);
