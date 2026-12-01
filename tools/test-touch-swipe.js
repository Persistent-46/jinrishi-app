const assert = require('assert');
const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(400);
  const client = await context.newCDPSession(page);

  async function swipe(x1, y1, x2, y2) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 0 }] });
    for (let i = 1; i <= 6; i++) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: Math.round(x1 + (x2 - x1) * i / 6), y: Math.round(y1 + (y2 - y1) * i / 6), id: 0 }]
      });
      await page.waitForTimeout(16);
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  const before = await page.locator('#datePicker').inputValue();
  await swipe(310, 520, 150, 520);
  await page.waitForTimeout(500);
  const after = await page.locator('#datePicker').inputValue();
  console.log('swipe left', before, '->', after);
  assert.notEqual(after, before);

  await swipe(150, 520, 310, 520);
  await page.waitForTimeout(500);
  const back = await page.locator('#datePicker').inputValue();
  console.log('swipe right ->', back);
  assert.equal(back, before);

  await swipe(300, 700, 300, 350);
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#datePicker').inputValue(), before);
  assert.deepEqual(errors, []);
  console.log('touch swipe test passed');
  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
