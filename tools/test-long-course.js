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
    const courses = [
      { id: 'x1', title: '单片机原理及应用实验', date: '2026-11-30', start: '10:25', end: '12:00', location: '信息与通信学院楼-信息与通信学院楼4楼412室', teacher: '李绍文', type: '课程' },
      { id: 'x2', title: '通信原理实验', date: '2026-11-30', start: '14:30', end: '16:05', location: '信息与通信学院楼-信息与通信学院楼2楼220室', teacher: '李天松', type: '课程' },
      { id: 'x3', title: 'SoC原理与设计实践', date: '2026-11-30', start: '16:30', end: '18:05', location: '第17教学楼-17303*', teacher: '陈永和', type: '课程' },
      { id: 'x4', title: 'IC设计基础实验', date: '2026-11-30', start: '19:30', end: '21:10', location: '信息与通信学院楼-信息与通信学院楼2楼209室', teacher: '翟江辉', type: '课程' }
    ];
    localStorage.setItem('jinrishi.courses.v1', JSON.stringify(courses));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({ theme: 'dark', kaoyan: null }));
    localStorage.setItem('jinrishi.tasks.v1', '[]');
  });
  await page.reload();
  await page.waitForTimeout(400);
  await page.locator('#datePicker').fill('2026-11-30');
  await page.waitForTimeout(600);
  const overflow = await page.evaluate(() => {
    const list = document.querySelector('.course-list').getBoundingClientRect();
    return [...document.querySelectorAll('.course-item')].map((el) => {
      const r = el.getBoundingClientRect();
      const meta = el.querySelector('.course-meta').getBoundingClientRect();
      return { itemRight: r.right, listRight: list.right, metaRight: meta.right, metaText: el.querySelector('.course-meta').textContent };
    });
  });
  console.log(JSON.stringify(overflow, null, 2));
  await page.screenshot({ path: path.resolve(__dirname, '..', 'shots', 'demo-course-long.png') });
  await browser.close();
})();
