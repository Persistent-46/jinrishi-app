const path = require('path');
const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:8765/');
  await page.evaluate(() => {
    localStorage.clear();
    const p = (n) => String(n).padStart(2, '0');
    const k = (d) => d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const now = new Date();
    const today = k(now);
    const y = new Date(now); y.setDate(y.getDate() - 1);
    const base = Date.now();
    const tasks = [
      { id: 'a', text: '把项目周报写完', date: today, done: false, priority: 1, createdAt: base, doneAt: null },
      { id: 'b', text: '买菜：番茄、鸡蛋、牛奶', date: today, done: false, priority: 10, createdAt: base + 1, doneAt: null },
      { id: 'c', text: '晨跑 3 公里', date: today, done: true, priority: null, createdAt: base - 1000, doneAt: base + 2 }
    ];
    const exam = new Date(now); exam.setDate(exam.getDate() + 21);
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({ theme: 'light', kaoyan: { school: '北京大学', date: k(exam) } }));
  });
  await page.reload();
  await page.waitForTimeout(600);
  console.log(await page.evaluate(() => ({ innerWidth, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, ih: innerHeight })));
  await page.screenshot({ path: path.resolve(__dirname, '..', 'shots', 'demo-small-360.png') });
  await browser.close();
})();
