const { chromium } = require('playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:8765/');
  await page.evaluate(() => {
    const p = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const today = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const now = Date.now();
    const tasks = [1,2,3].map((n) => ({ id: 'd'+n, text: '完成的事'+n, date: today, done: true, priority: null, createdAt: now+n, doneAt: now+n }));
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({ theme: 'light' }));
    localStorage.removeItem('jinrishi.courses.v1');
  });
  await page.reload();
  await page.waitForTimeout(500);
  const boxes = await page.evaluate(() => {
    const ring = document.querySelector('.ring').getBoundingClientRect();
    const num = document.querySelector('.ring .num').getBoundingClientRect();
    const svg = document.querySelector('.ring svg').getBoundingClientRect();
    return {
      ring: {x:ring.x,y:ring.y,w:ring.width,h:ring.height,cx:ring.x+ring.width/2,cy:ring.y+ring.height/2},
      num: {x:num.x,y:num.y,w:num.width,h:num.height,cx:num.x+num.width/2,cy:num.y+num.height/2},
      svg: {x:svg.x,y:svg.y,w:svg.width,h:svg.height,cx:svg.x+svg.width/2,cy:svg.y+svg.height/2},
      text: document.querySelector('.ring .num').textContent
    };
  });
  console.log(JSON.stringify(boxes, null, 2));
  const r = boxes.ring;
  await page.screenshot({ path: 'shots/ring-debug.png', clip: { x: r.x - 18, y: r.y - 18, width: r.w + 36, height: r.h + 36 } });
  await browser.close();
})();
