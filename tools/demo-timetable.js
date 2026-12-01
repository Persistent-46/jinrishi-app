const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ICS = 'D:\\QQ\\GUET校园圈2026-2027上学期_课程表_20261128_221112.ics';
const OUT = path.resolve(__dirname, '..', 'shots');
const BASE = 'http://127.0.0.1:8765/';

(async () => {
  const ics = fs.readFileSync(ICS, 'utf8');
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true,
    hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai'
  });
  const page = await context.newPage();
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(350);

  await page.evaluate((text) => window.JinRiImportTimetable(text), ics);
  await page.waitForTimeout(350);
  await page.locator('[data-action="confirm"]').click();
  await page.waitForTimeout(600);

  const best = await page.evaluate(() => {
    const cs = JSON.parse(localStorage.getItem('jinrishi.courses.v1')) || [];
    const counts = {};
    for (const c of cs) counts[c.date] = (counts[c.date] || 0) + 1;
    // pick the busiest day in the current/upcoming week
    const days = ['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05','2026-12-06'];
    let best = days[0], max = -1;
    for (const d of days) { const n = counts[d] || 0; if (n > max) { max = n; best = d; } }
    return { date: best, count: max };
  });
  console.log('chosen date', best);

  await page.locator('#datePicker').fill(best.date);
  await page.waitForTimeout(450);
  await page.waitForTimeout(2600); // let import toast go away

  // Add two real tasks so the page feels complete.
  for (const text of ['整理通信原理复习提纲', '去图书馆还书']) {
    await page.locator('#taskInput').fill(text);
    await page.locator('#addBtn').click();
    await page.waitForTimeout(150);
  }
  await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0; });
  await page.waitForTimeout(3300);
  await page.screenshot({ path: path.join(OUT, 'demo-course-current.png') });

  await page.locator('.course-week').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'demo-timetable-current.png') });

  await browser.close();
})();
