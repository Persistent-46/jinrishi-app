const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:8765/';
const OUT = path.resolve(__dirname, '..', 'promo', 'raw');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const page = await context.newPage();
  await page.clock.install({ time: new Date('2026-11-30T09:00:00+08:00') });
  await page.goto(BASE);
  await page.evaluate(() => {
    localStorage.clear();
    const tasks = [
      { id: 'p1', text: '整理高数笔记', date: '2026-11-30', done: false, priority: 1, createdAt: 1, doneAt: null },
      { id: 'p2', text: '背 50 个单词', date: '2026-11-30', done: false, priority: 3, createdAt: 2, doneAt: null },
      { id: 'p3', text: '给妈妈打个电话', date: '2026-11-30', done: false, priority: null, createdAt: 3, doneAt: null },
      { id: 'p4', text: '晨跑 3 公里', date: '2026-11-30', done: true, priority: null, createdAt: 0, doneAt: 4 }
    ];
    const courses = [
      { id: 'c1', title: '高等数学', date: '2026-11-30', start: '08:00', end: '09:40', location: '教学楼 A101', teacher: '张老师', type: '课程' },
      { id: 'c2', title: '大学英语', date: '2026-11-30', start: '10:00', end: '11:40', location: '教学楼 B203', teacher: '李老师', type: '课程' },
      { id: 'c3', title: '数据结构', date: '2026-11-30', start: '14:00', end: '15:40', location: '教学楼 C305', teacher: '王老师', type: '课程' },
      { id: 'c4', title: '线性代数', date: '2026-12-01', start: '08:00', end: '09:40', location: '教学楼 A102', teacher: '赵老师', type: '课程' },
      { id: 'c5', title: '体育', date: '2026-12-01', start: '16:00', end: '17:40', location: '东区操场', teacher: '刘老师', type: '课程' },
      { id: 'c6', title: '计算机网络', date: '2026-12-02', start: '10:00', end: '11:40', location: '教学楼 B201', teacher: '陈老师', type: '课程' },
      { id: 'c7', title: '大学物理', date: '2026-12-03', start: '14:00', end: '15:40', location: '教学楼 D401', teacher: '周老师', type: '课程' },
      { id: 'c8', title: '程序设计实验', date: '2026-12-04', start: '10:00', end: '11:40', location: '实验楼 E202', teacher: '吴老师', type: '课程' }
    ];
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    localStorage.setItem('jinrishi.courses.v1', JSON.stringify(courses));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({ theme: 'light', kaoyan: { school: '浙江大学', date: '2026-12-19' } }));
  });
  await page.reload();
  await page.waitForTimeout(600);
  console.log('date', await page.locator('#datePicker').inputValue());
  await page.screenshot({ path: path.join(OUT, 'main-light.png') });

  await page.locator('.task').first().locator('.cb').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'complete.png') });
  await page.locator('[data-action="cancel-complete"]').click();
  await page.waitForTimeout(400);

  await page.locator('.course-week').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'week.png') });
  await page.locator('.sheet-close').click();
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('jinrishi.prefs.v1')) || {};
    p.theme = 'dark';
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify(p));
  });
  await page.reload();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'dark.png') });

  await browser.close();
  console.log('raw promo screenshots done');
})();
