// Takes the store-style screenshots used in the web app manifest (Android's rich install dialog).
// Needs the built app running: `npm run build && npx vite preview --port 4173`, then
// node scripts/make-screenshots.mjs [http://localhost:4173]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.argv[2] || 'http://localhost:4173';
const day = 864e5;
const now = Date.now();

// a sample game in progress and a few finished ones
const rows = [
  [26, 0],
  [0, 16],
  [10, 6],
  [44, 0],
  [8, 8],
  [16, 0],
];
const history = [
  { id: '3', started: now - day, ended: now - day + 3.6e6, us: 158, them: 98, winner: 'us', rows: [[26, 0], [16, 0], [0, 26], [44, 0], [10, 6], [26, 0], [36, 66]] },
  { id: '2', started: now - 2 * day, ended: now - 2 * day + 4e6, us: 121, them: 164, winner: 'them', rows: [[0, 26], [16, 0], [26, 0], [0, 44], [10, 6], [0, 26], [69, 62]] },
  { id: '1', started: now - 4 * day, ended: now - 4 * day + 3e6, us: 160, them: 140, winner: 'us', rows: [[26, 0], [0, 16], [44, 0], [10, 6], [0, 26], [80, 92]] },
];
const seed = {
  'baloot-score-v1': JSON.stringify(rows),
  'baloot-score-history-v1': JSON.stringify(history),
  'baloot-score-sound': 'off',
  'baloot-score-install-dismissed': String(now),
};

const browser = await chromium.launch({ channel: 'msedge' });
mkdirSync('public/screenshots', { recursive: true });

async function shot(name, { width, height, scale, path = '/home', entry = 'simple', prepare }) {
  // no service worker, so the "works offline" notice doesn't appear in the pictures
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    locale: 'ar',
    serviceWorkers: 'block',
  });
  await ctx.addInitScript((s) => {
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { ...seed, 'baloot-score-entry-mode': entry });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.waitForSelector('.ion-page.hydrated .sheet');
  await page.evaluate(() => document.fonts.ready);
  if (prepare) await prepare(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `public/screenshots/${name}.png` });
  await ctx.close();
  console.log('saved', name);
}

const phone = { width: 390, height: 844, scale: 3 };
await shot('home-narrow', phone);
await shot('advanced-narrow', {
  ...phone,
  entry: 'advanced',
  prepare: async (page) => {
    await page.locator('.ion-page.hydrated #raw-us').fill('96');
    await page.locator('.ion-page.hydrated #raw-us').blur();
  },
});
await shot('history-narrow', {
  ...phone,
  path: '/history',
  prepare: async (page) => {
    await page.locator('.ion-page.hydrated .game-head').first().click();
  },
});
await shot('home-wide', { width: 1280, height: 800, scale: 1 });

await browser.close();
