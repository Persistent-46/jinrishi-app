const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = path.resolve(__dirname, '..', 'shots');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true,
    hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai'
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/');
  await page.evaluate(() => {
    localStorage.clear();
    const p = (n) => String(n).padStart(2, '0');
    const k = (d) => d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const now = new Date();
    const today = k(now);
    const y = new Date(now); y.setDate(y.getDate() - 1);
    const yKey = k(y);
    const base = Date.now() - 100000;
    const tasks = [
      { id: 's1', text: '把项目周报写完', date: today, done: false, priority: 1, createdAt: base, doneAt: null },
      { id: 's2', text: '买菜：番茄、鸡蛋、牛奶', date: today, done: false, priority: 10, createdAt: base + 1, doneAt: null },
      { id: 's4', text: '晨跑 3 公里', date: today, done: true, priority: 3, createdAt: base - 5000, doneAt: base + 5000 },
      { id: 'y1', text: '取快递', date: yKey, done: false, createdAt: base - 86400000, doneAt: null },
      { id: 'y2', text: '整理桌面', date: yKey, done: false, createdAt: base - 86300000, doneAt: null }
    ];
    const examDate = new Date(now); examDate.setDate(examDate.getDate() + 21);
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({
      theme: 'light',
      kaoyan: { school: '北京大学', date: k(examDate) }
    }));
  });
  await page.reload();
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(OUT, 'demo-main.png') });

  await page.locator('.task').first().locator('.txt').click();
  await page.waitForTimeout(450);
  await page.locator('#priorityInput').fill('1');
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, 'demo-priority.png') });
  await page.locator('.sheet-close').click();
  await page.waitForTimeout(450);

  await page.locator('.done-head').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, 'demo-done.png') });

  await page.locator('#examCard').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'demo-kaoyan.png') });
  await page.locator('[data-action="close"]').first().click();
  await page.waitForTimeout(450);

  await page.locator('.task').first().locator('.cb').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'demo-confirm.png') });
  await page.locator('[data-action="cancel-complete"]').click();
  await page.waitForTimeout(450);

  await page.locator('.task').first().locator('.more').click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(OUT, 'demo-menu.png') });

  await page.locator('[data-action="close"]').click();
  await page.waitForTimeout(450);
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(OUT, 'demo-settings.png') });
  await page.locator('[data-action="close"]').click();
  await page.waitForTimeout(450);

  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('jinrishi.prefs.v1')) || {};
    p.theme = 'dark';
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify(p));
  });
  await page.reload();
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(OUT, 'demo-dark.png') });

  console.log('demo shots saved; page errors:', errors);
  await browser.close();
})();
