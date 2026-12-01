const path = require('path');
const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:8765/';
const OUT = path.resolve(__dirname, '..', 'open-source', 'docs');

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const page = await context.newPage();
  await page.goto(BASE);
  await page.evaluate(() => {
    localStorage.clear();
    const now = Date.now();
    const tasks = [
      { id: 't1', text: '整理高数笔记', date: '2026-11-30', done: false, priority: 1, createdAt: now, doneAt: null },
      { id: 't2', text: '去图书馆还书', date: '2026-11-30', done: false, priority: null, createdAt: now + 1, doneAt: null },
      { id: 't3', text: '晨跑 3 公里', date: '2026-11-30', done: true, priority: null, createdAt: now - 1000, doneAt: now - 500 }
    ];
    const courses = [
      { id: 'g1', title: '高等数学', date: '2026-11-30', start: '08:00', end: '09:40', location: '教学楼 A101', teacher: '张老师', weeks: '第12周', periods: '第1 2节', type: '课程' },
      { id: 'g2', title: '大学英语', date: '2026-11-30', start: '10:00', end: '11:40', location: '教学楼 B203', teacher: '李老师', weeks: '第12周', periods: '第3 4节', type: '课程' },
      { id: 'g3', title: '数据结构', date: '2026-11-30', start: '14:00', end: '15:40', location: '教学楼 C305', teacher: '王老师', weeks: '第12周', periods: '第5 6节', type: '课程' },
      { id: 'g4', title: '线性代数', date: '2026-12-01', start: '08:00', end: '09:40', location: '教学楼 A102', teacher: '赵老师', weeks: '第12周', periods: '第1 2节', type: '课程' },
      { id: 'g5', title: '体育', date: '2026-12-01', start: '16:00', end: '17:40', location: '东区操场', teacher: '刘老师', weeks: '第12周', periods: '第7 8节', type: '课程' },
      { id: 'g6', title: '计算机网络', date: '2026-12-02', start: '10:00', end: '11:40', location: '教学楼 B201', teacher: '陈老师', weeks: '第12周', periods: '第3 4节', type: '课程' },
      { id: 'g7', title: '大学物理', date: '2026-12-03', start: '14:00', end: '15:40', location: '教学楼 D401', teacher: '周老师', weeks: '第12周', periods: '第5 6节', type: '课程' },
      { id: 'g8', title: '程序设计实验', date: '2026-12-04', start: '10:00', end: '11:40', location: '实验楼 E202', teacher: '吴老师', weeks: '第12周', periods: '第3 4节', type: '课程' }
    ];
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    localStorage.setItem('jinrishi.courses.v1', JSON.stringify(courses));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({ theme: 'light', kaoyan: { school: '浙江大学', date: '2026-12-19' } }));
  });
  await page.reload();
  await page.waitForTimeout(500);
  await page.locator('#datePicker').fill('2026-11-30');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'screenshot-main.png') });
  await page.locator('.course-week').click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(OUT, 'screenshot-week.png') });
  await browser.close();
  console.log('generic screenshots saved to open-source/docs');
})();
