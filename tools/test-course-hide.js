const assert = require('assert');
const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);

  const seed = (bothFinished) => page.evaluate((bothFinished) => {
    const p = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const key = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const courses = [
      { id: 'finished', title: '已结束的课', date: key, start: '08:00', end: '00:01', location: 'A101', type: '课程' }
    ];
    if (!bothFinished) {
      courses.push({ id: 'upcoming', title: '还没上的课', date: key, start: '23:00', end: '23:59', location: 'B202', type: '课程' });
    } else {
      courses.push({ id: 'finished2', title: '也结束了', date: key, start: '10:00', end: '00:02', location: 'C303', type: '课程' });
    }
    localStorage.setItem('jinrishi.courses.v1', JSON.stringify(courses));
    localStorage.setItem('jinrishi.tasks.v1', '[]');
  }, bothFinished);

  await seed(false);
  await page.reload();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.course-item').count(), 1);
  assert.match(await page.locator('.course-section').textContent(), /还没上的课/);
  assert.doesNotMatch(await page.locator('.course-section').textContent(), /已结束的课/);
  await page.screenshot({ path: 'shots/demo-course-hide-finished.png' });

  await seed(true);
  await page.reload();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.course-item').count(), 0);
  assert.match(await page.locator('.course-empty').textContent(), /今天的课都上完了/);
  assert.match(await page.locator('#subline').textContent(), /今天的课都上完了/);

  assert.deepEqual(errors, []);
  console.log('hide finished courses test passed');
  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
