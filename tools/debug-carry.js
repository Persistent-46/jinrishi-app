const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto('http://127.0.0.1:8765/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => {
    const p = (n) => String(n).padStart(2, '0');
    const k = (d) => d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const now = new Date();
    const y = new Date(now); y.setDate(y.getDate() - 1);
    const tasks = [{ id: 'cy1', text: '昨天没完成的事', date: k(y), done: false, createdAt: Date.now() - 100000, doneAt: null }];
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    return { today: k(now), yesterday: k(y), now: now.toString() };
  });
  console.log('seed', info);
  await page.reload();
  await page.waitForTimeout(500);
  console.log(await page.evaluate(() => ({
    dateTitle: document.getElementById('dateTitle').textContent,
    eyebrow: document.getElementById('eyebrow').textContent,
    carry: document.getElementById('carryWrap').innerHTML,
    raw: localStorage.getItem('jinrishi.tasks.v1'),
    visible: !!document.getElementById('carryBtn') && getComputedStyle(document.querySelector('.banner')).display,
    scroll: document.getElementById('scroll').scrollHeight
  })));
  await page.screenshot({ path: 'shots/debug-carry.png' });
  await browser.close();
})();
