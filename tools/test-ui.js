const assert = require('assert');
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:8765/';
const OUT = path.resolve(__dirname, '..', 'shots');
fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const results = [];
function ok(name) { results.push('  ✓ ' + name); }
function log(msg) { console.log(msg); }

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    acceptDownloads: true
  });
  const page = await context.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));

  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(450);

  // 1. Boot
  assert.equal(await page.locator('.empty h2').textContent(), '这里还很安静');
  assert.equal(await page.locator('#ringText').textContent(), '0/0');
  assert.equal(await page.locator('#taskInput').isVisible(), true);
  await page.screenshot({ path: path.join(OUT, 'empty.png') });
  ok('空状态启动正常');

  // 2. Swipe left/right to change day
  const dayBefore = await page.locator('#datePicker').inputValue();
  const box = await page.locator('#scroll').boundingBox();
  const sx = box.x + box.width * 0.7;
  const sy = box.y + box.height * 0.5;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx - 110, sy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  const dayAfter = await page.locator('#datePicker').inputValue();
  assert.notEqual(dayAfter, dayBefore);
  await page.mouse.move(sx - 110, sy);
  await page.mouse.down();
  await page.mouse.move(sx, sy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#datePicker').inputValue(), dayBefore);
  ok('左右滑动换天正常');

  // 3. Add tasks
  const add = async (text) => {
    await page.locator('#taskInput').fill(text);
    await page.locator('#addBtn').click();
    await page.waitForTimeout(80);
  };
  await add('把项目周报写完');
  await add('买菜：番茄、鸡蛋、牛奶');
  await add('给外婆打个电话');
  assert.equal(await page.locator('.task').count(), 3);
  assert.equal(await page.locator('#ringText').textContent(), '0/3');
  assert.equal(await page.locator('.list-head .count').textContent(), '3 / 3');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('jinrishi.tasks.v1')));
  assert.equal(stored.length, 3);
  ok('添加任务、计数、本地保存正常');

  // 3. Complete with confirmation
  await page.locator('.task').first().locator('.cb').click();
  await page.waitForTimeout(400);
  assert.match(await page.locator('.sheet').textContent(), /完成这一件/);
  assert.match(await page.locator('.sheet').textContent(), /取消完成/);
  assert.match(await page.locator('.sheet').textContent(), /确定完成/);
  await page.locator('[data-action="cancel-complete"]').click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#ringText').textContent(), '0/3');
  assert.equal(await page.locator('.task.done').count(), 0);
  await page.locator('.task').first().locator('.cb').click();
  await page.waitForTimeout(400);
  await page.locator('[data-action="confirm-complete"]').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#ringText').textContent(), '1/3');
  assert.equal(await page.locator('.done-head').textContent().then((t) => t.trim().startsWith('已完成 1 件')), true);
  assert.equal(await page.locator('.done-head').getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('.done-list .task.done').count(), 1);
  assert.equal(await page.locator('.done-list .restore').isVisible(), true);
  await page.locator('.done-list .restore').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#ringText').textContent(), '0/3');
  assert.equal(await page.locator('.done-head').count(), 0);
  await page.locator('.task').first().locator('.cb').click();
  await page.waitForTimeout(350);
  await page.locator('[data-action="confirm-complete"]').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#ringText').textContent(), '1/3');
  assert.equal(await page.locator('.done-list .task.done').count(), 1);
  ok('完成确认、取消完成、恢复已完成、进度环正常');

  // 4. Edit
  await page.locator('.task').filter({ hasText: '买菜' }).locator('.txt').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#editInput').isVisible(), true);
  await page.locator('#editInput').fill('买菜：番茄、鸡蛋、牛奶、面包');
  await page.locator('#priorityInput').fill('1');
  await page.locator('#editForm .btn-primary').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.task').filter({ hasText: '面包' }).count(), 1);
  assert.equal(await page.locator('.task').first().textContent().then((t) => t.includes('面包')), true);
  assert.equal(await page.locator('.task .prio-1').count(), 1);
  const prioritized = await page.evaluate(() => {
    const tasks = JSON.parse(localStorage.getItem('jinrishi.tasks.v1'));
    return tasks.find((t) => t.text.includes('面包')).priority;
  });
  assert.equal(prioritized, 1);
  await page.locator('.task').filter({ hasText: '外婆' }).locator('.txt').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('[data-prio-step="-1"]').isDisabled(), true);
  await page.locator('[data-prio-step="1"]').click();
  assert.equal(await page.locator('#priorityInput').inputValue(), '1');
  await page.locator('[data-prio-step="1"]').click();
  assert.equal(await page.locator('#priorityInput').inputValue(), '2');
  await page.locator('#priorityInput').fill('10');
  await page.locator('#editForm .btn-primary').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.task').filter({ hasText: '外婆' }).locator('.prio').textContent(), '10');
  ok('点文字编辑、自定义优先级数字并排序正常');

  // 5. Move to tomorrow
  const today = await page.evaluate(() => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  });
  const tomorrow = await page.evaluate((t) => {
    const [y, m, d] = t.split('-').map(Number);
    const dt = new Date(y, m - 1, d + 1);
    const p = (n) => String(n).padStart(2, '0');
    return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate());
  }, today);
  await page.locator('.task').filter({ hasText: '外婆' }).locator('.more').click();
  await page.waitForTimeout(300);
  await page.locator('.option').filter({ hasText: '移到明天' }).click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.task').filter({ hasText: '外婆' }).count(), 0);
  assert.equal(await page.locator('.day[data-date="' + tomorrow + '"] .dot').count(), 1);
  await page.locator('.day[data-date="' + tomorrow + '"]').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.task').filter({ hasText: '外婆' }).count(), 1);
  await page.locator('#backToday').click();
  await page.waitForTimeout(150);
  ok('移到明天、日期切换正常');

  // 6. Delete + undo
  await add('临时任务');
  await page.locator('.task').filter({ hasText: '临时任务' }).locator('.more').click();
  await page.waitForTimeout(300);
  await page.locator('.option').filter({ hasText: '删除任务' }).click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.task').filter({ hasText: '临时任务' }).count(), 0);
  assert.equal(await page.locator('#toastAction').isVisible(), true);
  await page.locator('#toastAction').click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.task').filter({ hasText: '临时任务' }).count(), 1);
  ok('删除与撤销正常');

  // 7. Carry over with seeded yesterday task
  await page.evaluate(() => {
    const tasks = JSON.parse(localStorage.getItem('jinrishi.tasks.v1')) || [];
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const p = (n) => String(n).padStart(2, '0');
    const y = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    tasks.push({ id: 'carry-test-1', text: '昨天没完成的事', date: y, done: false, createdAt: Date.now() - 86400000, doneAt: null });
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
  });
  await page.reload();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#carryBtn').isVisible(), true);
  assert.match(await page.locator('#carryWrap').textContent(), /昨天还有 1 件没完成/);
  await page.locator('#carryBtn').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.task').filter({ hasText: '昨天没完成的事' }).count(), 1);
  await page.locator('#toastAction').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.task').filter({ hasText: '昨天没完成的事' }).count(), 0);
  ok('昨日未完成提示、顺延和撤销正常');

  // 8. Date picker (future)
  await page.locator('#datePicker').fill('2026-12-05');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#dateTitle').textContent(), '12月5日');
  assert.equal(await page.locator('#eyebrow').textContent(), 'PLAN');
  assert.equal(await page.locator('#backToday').isVisible(), true);
  await page.locator('#backToday').click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#backToday').isHidden(), true);
  ok('日期选择与回到今天正常');

  // 9. Dark theme
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, 'settings.png') });
  await page.locator('[data-theme-choice="dark"]').click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jinrishi.prefs.v1')).theme), 'dark');
  await page.locator('[data-action="close"]').last().click();
  await page.waitForTimeout(350);
  ok('深色模式与设置面板正常');

  // 10. Exam target: dream school + countdown
  const future = await page.evaluate(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  });
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(350);
  await page.locator('[data-action="kaoyan"]').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#schoolInput').isVisible(), true);
  await page.locator('#schoolInput').fill('北京大学');
  await page.locator('#examDateInput').fill(future);
  await page.locator('#kaoyanForm .btn-primary').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#examCard').isVisible(), true);
  assert.match(await page.locator('#examCard').textContent(), /北京大学/);
  assert.equal((await page.locator('.exam-count').textContent()).replace(/\s/g, ''), '30天');
  const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('jinrishi.prefs.v1')));
  assert.equal(prefs.kaoyan.school, '北京大学');
  assert.equal(prefs.kaoyan.date, future);
  await page.locator('#examCard').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#schoolInput').inputValue(), '北京大学');
  assert.equal(await page.locator('#examDateInput').inputValue(), future);
  await page.locator('[data-action="close"]').first().click();
  await page.waitForTimeout(350);
  ok('考研梦校、考试时间和首页倒计时正常');

  // 11. Export (browser download)
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(300);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-action="export"]').click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /^今日事备份-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert.equal(backup.kaoyan.school, '北京大学');
  assert.equal(backup.kaoyan.date, future);
  assert.equal(backup.tasks.find((t) => t.text.includes('面包')).priority, 1);
  ok('导出备份正常（含考研目标）：' + download.suggestedFilename());

  // 11. Import
  const imported = JSON.stringify({
    app: '今日事', version: 1,
    tasks: [
      { id: 'imp-1', text: '导入后的任务一', date: today, done: false, createdAt: 1, doneAt: null },
      { id: 'imp-2', text: '导入后的任务二', date: today, done: true, createdAt: 2, doneAt: 3 }
    ]
  });
  await page.evaluate((json) => window.JinRiImport(json), imported);
  await page.waitForTimeout(400);
  assert.match(await page.locator('.sheet').textContent(), /备份里有 2 条任务/);
  await page.locator('[data-action="confirm"]').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('.task').filter({ hasText: '导入后的任务一' }).count(), 1);
  assert.equal(await page.locator('.done-head').textContent().then((t) => t.trim().startsWith('已完成 1 件')), true);
  ok('导入备份正常');

  // 12. Android back API
  await page.locator('.task').filter({ hasText: '导入后的任务一' }).locator('.more').click();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.JinRiBack()), true);
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.sheet').isHidden(), true);
  await page.locator('#datePicker').fill('2026-12-06');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.JinRiBack()), true);
  assert.equal(await page.locator('#eyebrow').textContent(), 'TODAY');
  ok('安卓返回键接口正常');

  // 13. Persistence
  await page.reload();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('.task').filter({ hasText: '导入后的任务一' }).count(), 1);
  ok('重启后数据仍在');

  // 14. Final screenshots with sample data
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
      { id: 's1', text: '把项目周报写完', date: today, done: false, createdAt: base, doneAt: null },
      { id: 's2', text: '买菜：番茄、鸡蛋、牛奶', date: today, done: false, createdAt: base + 1, doneAt: null },
      { id: 's3', text: '给外婆打个电话', date: today, done: false, createdAt: base + 2, doneAt: null },
      { id: 's4', text: '晨跑 3 公里', date: today, done: true, createdAt: base - 5000, doneAt: base + 5000 },
      { id: 'y1', text: '取快递', date: yKey, done: false, createdAt: base - 86400000, doneAt: null },
      { id: 'y2', text: '整理桌面', date: yKey, done: false, createdAt: base - 86300000, doneAt: null }
    ];
    localStorage.setItem('jinrishi.tasks.v1', JSON.stringify(tasks));
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify({ theme: 'light' }));
  });
  await page.reload();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'main-light.png') });
  await page.locator('.done-head').click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, 'main-light-done-open.png') });

  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('jinrishi.prefs.v1')) || {};
    p.theme = 'dark';
    localStorage.setItem('jinrishi.prefs.v1', JSON.stringify(p));
  });
  await page.reload();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'main-dark.png') });
  ok('最终浅色/深色截图已生成');

  // 15. No JS errors
  assert.deepEqual(errors, [], '页面存在 JS 错误：' + errors.join('\n'));

  log('\n测试结果');
  log(results.join('\n'));
  log('\n没有控制台错误。');

  await browser.close();
})().catch(async (err) => {
  console.error('\n测试失败：', err && err.stack || err);
  console.error('控制台错误：', errors);
  process.exit(1);
});
