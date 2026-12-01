const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ICS = 'D:\\QQ\\GUET校园圈2026-2027上学期_课程表_20261128_221112.ics';
const BASE = 'http://127.0.0.1:8765/';
const OUT = path.resolve(__dirname, '..', 'shots');
const errors = [];

(async () => {
  const ics = fs.readFileSync(ICS, 'utf8');
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true,
    hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', acceptDownloads: true
  });
  const page = await context.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(400);

  await page.evaluate((text) => window.JinRiImportTimetable(text), ics);
  await page.waitForTimeout(450);
  assert.match(await page.locator('.sheet').textContent(), /识别到 183 节课/);
  assert.match(await page.locator('.sheet').textContent(), /导入后会替换/);
  await page.locator('[data-action="confirm"]').click();
  await page.waitForTimeout(500);

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('jinrishi.courses.v1')));
  assert.equal(stored.length, 183);
  const firstDate = stored[0].date;
  const firstTitle = stored.find((c) => c.date === firstDate).title;
  console.log('first course', firstDate, firstTitle);

  await page.locator('#datePicker').fill(firstDate);
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.course-section').isVisible(), true);
  assert.equal(await page.locator('.course-item').count() > 0, true);
  assert.match(await page.locator('.course-section').textContent(), new RegExp(firstTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  await page.screenshot({ path: path.join(OUT, 'demo-course-day.png') });

  await page.locator('.course-week').click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.tt-day').count(), 7);
  assert.match(await page.locator('.sheet').textContent(), /课程表/);
  assert.equal(await page.locator('.tt-course').count() > 0, true);
  await page.screenshot({ path: path.join(OUT, 'demo-timetable.png') });

  await page.locator('.tt-course').first().click();
  await page.waitForTimeout(350);
  assert.match(await page.locator('.sheet').textContent(), /课程详情/);
  await page.locator('.sheet-close').click();
  await page.waitForTimeout(350);

  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(350);
  assert.match(await page.locator('[data-action="timetable"]').textContent(), /已导入 183 节/);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-action="export"]').click();
  const download = await downloadPromise;
  const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert.equal(backup.version, 3);
  assert.equal(backup.courses.length, 183);
  assert.equal(backup.tasks.length, 0);

  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(300);
  await page.locator('[data-action="timetable"]').click();
  await page.waitForTimeout(350);
  await page.locator('[data-action="clear-timetable"]').click();
  await page.waitForTimeout(300);
  await page.locator('[data-action="confirm"]').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('.course-section').count(), 0);
  assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('jinrishi.courses.v1')))).length, 0);

  assert.deepEqual(errors, []);
  console.log('timetable test passed');
  await browser.close();
})().catch((err) => {
  console.error('FAILED:', err && err.stack || err);
  console.error('console errors:', errors);
  process.exit(1);
});
