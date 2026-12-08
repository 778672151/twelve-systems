// 零依赖浏览器验收：本地服务器 + Edge headless + CDP。
// 覆盖：封面、开始、返回上一组、72 条计分 + 3 道场外全流程、结果结构、390px 移动端、file:// 离线。
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const shotsDir = path.join(root, 'docs', 'screenshots');
mkdirSync(shotsDir, { recursive: true });

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
if (!existsSync(EDGE)) throw new Error(`找不到 Edge：${EDGE}`);
if (typeof WebSocket !== 'function') throw new Error('当前 Node 没有全局 WebSocket，需要 Node 22+。');

const PORT = 4174;
const DEBUG_PORT = 9334;
const userDataDir = path.join(tmpdir(), `twelve-systems-e2e-${process.pid}`);

const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  cwd: root,
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});

const edge = spawn(
  EDGE,
  [
    '--headless=new',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--hide-scrollbars',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

class CDP {
  constructor(url) {
    this.url = url;
    this.ws = null;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.errors = [];
    this.httpErrors = [];
  }

  async connect() {
    this.ws = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = () => reject(new Error('CDP WebSocket 连接失败'));
    });
    this.ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') {
        this.errors.push(message.params.exceptionDetails?.text || 'Runtime exception');
      }
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        this.errors.push(message.params.entry.text);
      }
      if (message.method === 'Network.responseReceived') {
        const response = message.params.response;
        if (response.status >= 400) this.httpErrors.push(`${response.status} ${response.url}`);
      }
      const callbacks = this.listeners.get(message.method) || [];
      for (const callback of callbacks.splice(0)) callback(message.params);
    };
  }

  send(method, params = {}) {
    const id = (this.nextId += 1);
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
  }
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`);
  return response.json();
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/`);
      if (response.ok) return;
    } catch {
      // retry
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('本地服务器没有启动');
}

async function waitForDebugger() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const version = await fetchJson(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (version.webSocketDebuggerUrl) return version;
    } catch {
      // retry
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('Edge 调试端口没有就绪');
}

class Page {
  constructor(cdp) {
    this.cdp = cdp;
  }

  async evaluate(expression) {
    const result = await this.cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  }

  async waitFor(expression, timeout = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await this.evaluate(`Boolean(${expression})`)) return;
      await new Promise((resolve) => setTimeout(resolve, 70));
    }
    throw new Error(`等待超时：${expression}`);
  }

  async goto(url) {
    await this.cdp.send('Page.navigate', { url });
    await this.waitFor(`document.readyState === 'complete'`);
    await new Promise((resolve) => setTimeout(resolve, 180));
  }

  async click(selector) {
    await this.waitFor(`document.querySelector(${JSON.stringify(selector)})`);
    await this.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  }

  async screenshot(name, fullPage = true) {
    let clip;
    if (fullPage) {
      const metrics = await this.cdp.send('Page.getLayoutMetrics');
      const size = metrics.cssContentSize || metrics.contentSize;
      clip = { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 };
    }
    const shot = await this.cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: fullPage,
      ...(clip ? { clip } : {}),
    });
    const file = path.join(shotsDir, name);
    writeFileSync(file, Buffer.from(shot.data, 'base64'));
    console.log(`screenshot: ${path.relative(root, file)}`);
  }
}

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(
    `document.documentElement.scrollWidth - document.documentElement.clientWidth`
  );
  assert.ok(overflow <= 1, `${label} 出现横向溢出：${overflow}px`);
}

async function clickScale(page, rowIndex, value) {
  await page.evaluate(`(() => {
    const row = document.querySelectorAll('.likert-item')[${rowIndex}];
    const button = row?.querySelectorAll('.likert-btn')[${value - 1}];
    button?.click();
  })()`);
  await new Promise((resolve) => setTimeout(resolve, 60));
}

async function fillPage(page, values) {
  await page.waitFor(`document.querySelector('.quiz-likert')`);
  const count = await page.evaluate(`document.querySelectorAll('.likert-item').length`);
  assert.equal(count, 6, '一页应有 6 条自评');
  for (let index = 0; index < count; index += 1) {
    await clickScale(page, index, values[index % values.length]);
  }
  await page.waitFor(`document.querySelector('.quiz-foot-likert .btn:not([disabled])')`);
}

async function clickNextPage(page) {
  const before = await page.evaluate(`document.querySelector('.quiz-section')?.textContent || ''`);
  await page.click('.quiz-foot-likert .btn');
  await page.waitFor(
    `document.querySelector('.quiz-extra') || (document.querySelector('.quiz-section')?.textContent || '') !== ${JSON.stringify(before)}`,
    10000
  );
}

async function answerExtras(page, optionIndex = 0) {
  for (let index = 0; index < 3; index += 1) {
    await page.waitFor(`document.querySelector('.quiz-extra')`);
    await page.evaluate(`document.querySelectorAll('.quiz-extra .option')[${optionIndex % 4}].click()`);
    if (index < 2) {
      await page.waitFor(`document.querySelector('.quiz-extra') && document.querySelector('.quiz-section')?.textContent?.includes('${index + 2} / 3')`, 10000);
    } else {
      await page.waitFor(`document.querySelector('.result')`, 10000);
    }
  }
}

async function answerAll(page, pattern = [1, 3, 0, 2]) {
  for (let pageIndex = 0; pageIndex < 12; pageIndex += 1) {
    await page.waitFor(`document.querySelector('.quiz-likert')`);
    const values = [4, 2, 5, 1, 3, 4].map((value, index) => ((value + pageIndex + index) % 5) + 1);
    await fillPage(page, values);
    await clickNextPage(page);
  }
  await answerExtras(page);
}

async function assertResult(page, label) {
  await page.waitFor(`document.querySelector('.result')`);
  const summary = await page.evaluate(`(() => ({
    name: document.querySelector('.hero-name')?.textContent?.trim(),
    secondary: document.querySelector('.aux-name')?.textContent?.trim(),
    bars: document.querySelectorAll('.bar-row').length,
    evidence: document.querySelectorAll('.evidence-item').length,
    extras: document.querySelectorAll('.extra-chip').length,
    clarity: document.querySelector('.meta-card .meta-value')?.textContent?.trim(),
    body: document.body.innerText
  }))()`);

  assert.ok(summary.name, `${label} 没有主人设名`);
  assert.ok(summary.secondary, `${label} 没有辅助人设`);
  assert.equal(summary.bars, 12, `${label} 维度条不是 12 条`);
  assert.ok(summary.evidence >= 1 && summary.evidence <= 3, `${label} 证据应为 1–3 条`);
  assert.equal(summary.extras, 3, `${label} 场外标签不是 3 个`);
  assert.match(summary.clarity, /%/, `${label} 没有清晰度`);
  assert.ok(!summary.body.includes('超过'), `${label} 出现了人群比较式文案`);
  assert.ok(!summary.body.includes('百分位'), `${label} 出现了百分位`);
  await assertNoOverflow(page, `${label} 结果页`);
  return summary;
}

let page;
try {
  await waitForServer();
  const version = await waitForDebugger();
  const target = await fetchJson(
    `http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent('about:blank')}`,
    { method: 'PUT' }
  );
  const cdp = new CDP(target.webSocketDebuggerUrl || version.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  page = new Page(cdp);

  const live = `http://127.0.0.1:${PORT}/`;

  // 1. 封面
  await page.goto(live);
  await page.waitFor(`document.querySelector('.landing')`);
  assert.equal(await page.evaluate(`document.querySelectorAll('.bar-cell').length`), 12);
  assert.equal(await page.evaluate(`document.querySelectorAll('.option').length`), 0);
  await page.evaluate(`localStorage.clear(); localStorage.setItem('twelve-systems:theme', 'light')`);
  await page.goto(`${live}?fresh=1`);
  await page.waitFor(`document.querySelector('.landing')`);
  await assertNoOverflow(page, '封面');
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.screenshot('01-landing-desktop.png');

  // 主题切换：点顶栏按钮翻转 data-theme，刷新后保持。
  assert.equal(await page.evaluate(`document.documentElement.dataset.theme`), 'light');
  await page.evaluate(
    `[...document.querySelectorAll('.topbar-actions button')].find((button) => button.textContent === '日间').click()`
  );
  assert.equal(await page.evaluate(`document.documentElement.dataset.theme`), 'dark');
  await page.goto(`${live}?theme=1`);
  await page.waitFor(`document.querySelector('.landing')`);
  assert.equal(await page.evaluate(`document.documentElement.dataset.theme`), 'dark');
  await assertNoOverflow(page, '夜间封面');
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.screenshot('01c-landing-desktop-dark.png');
  await page.evaluate(
    `[...document.querySelectorAll('.topbar-actions button')].find((button) => button.textContent === '夜间').click()`
  );
  assert.equal(await page.evaluate(`document.documentElement.dataset.theme`), 'light');
  await page.goto(`${live}?theme=2`);
  await page.waitFor(`document.querySelector('.landing')`);

  // 方法页：可读、可回、没有常模/诊断承诺。
  await page.evaluate(
    `[...document.querySelectorAll('.cta-row button')].find((button) => button.textContent.includes('方法')).click()`
  );
  await page.waitFor(`document.querySelector('.method')`);
  assert.ok(await page.evaluate(`document.body.innerText.includes('不声称常模')`));
  assert.ok(await page.evaluate(`document.body.innerText.includes('本地存储')`));
  await assertNoOverflow(page, '方法页');
  await page.screenshot('01b-method-desktop.png');
  await page.click('.action-row .btn');
  await page.waitFor(`document.querySelector('.landing')`);

  // 2. 分组李克特：先填满一页，再返回，检查选择保留。
  await page.click('.cta-row .btn');
  await page.waitFor(`document.querySelector('.quiz-likert')`);
  await page.screenshot('06-quiz-desktop.png');
  await assertNoOverflow(page, '测验页');
  // 进度头吸顶：滚动后应贴在顶栏下沿（58px），不被内容盖住。
  await page.evaluate('window.scrollTo(0, 400)');
  await new Promise((resolve) => setTimeout(resolve, 120));
  const stickyTop = await page.evaluate(`Math.round(document.querySelector('.quiz-top').getBoundingClientRect().top)`);
  assert.equal(stickyTop, 58, `答题页进度头没有吸顶：top=${stickyTop}`);
  await page.evaluate('window.scrollTo(0, 0)');
  assert.equal(
    await page.evaluate(`document.querySelector('.quiz-foot-likert .btn').disabled`),
    true,
    '未填完时继续按钮应禁用'
  );
  await fillPage(page, [4, 2, 5, 1, 3, 4]);
  const firstSection = await page.evaluate(`document.querySelector('.quiz-section').textContent`);
  assert.equal(
    await page.evaluate(`document.querySelectorAll('.likert-btn.is-selected').length`),
    6,
    '填完一页后应有 6 个选择'
  );
  await page.click('.quiz-foot-likert .btn');
  await page.waitFor(`document.querySelector('.quiz-section').textContent !== ${JSON.stringify(firstSection)}`);
  await page.evaluate(`document.querySelector('.back-btn').click()`);
  await page.waitFor(`document.querySelector('.quiz-section').textContent === ${JSON.stringify(firstSection)}`);
  assert.equal(
    await page.evaluate(`document.querySelectorAll('.likert-btn.is-selected').length`),
    6,
    '返回后没有保留已选答案'
  );

  // 重置，完整跑 12 页 + 3 道场外题。
  await page.evaluate(`document.querySelector('.brand').click()`);
  await page.waitFor(`document.querySelector('.landing')`);
  await page.click('.cta-row .btn');
  await answerAll(page);
  const result = await assertResult(page, '桌面端');
  console.log(`desktop result: ${result.name} / ${result.secondary} / ${result.clarity}`);
  await new Promise((resolve) => setTimeout(resolve, 1400)); // 等入场动画结束再截图
  await page.screenshot('02-result-desktop.png');
  await page.evaluate('window.scrollTo(0, 0)');
  await page.screenshot('02b-result-desktop-hero.png', false);

  // 夜间结果页：同一份结果，换一套配色再验一次结构与溢出。
  await page.evaluate(`localStorage.setItem('twelve-systems:theme', 'dark')`);
  await page.goto(`${live}?dark=1#/r`);
  await assertResult(page, '桌面端夜间');
  await new Promise((resolve) => setTimeout(resolve, 1400));
  await page.evaluate('window.scrollTo(0, 0)');
  await page.screenshot('02c-result-desktop-dark.png', false);
  await page.evaluate(`localStorage.setItem('twelve-systems:theme', 'light')`);

  // 3. 390px 移动端
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await page.goto(`${live}#/`);
  await page.waitFor(`document.querySelector('.landing')`);
  await assertNoOverflow(page, '移动端封面');
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.screenshot('03-landing-mobile.png');
  await page.goto(`${live}#/r`);
  await assertResult(page, '移动端');
  await assertNoOverflow(page, '移动端结果页');
  await new Promise((resolve) => setTimeout(resolve, 1400));
  await page.screenshot('04-result-mobile.png');
  await page.evaluate('window.scrollTo(0, 0)');
  await page.screenshot('04b-result-mobile-hero.png', false);

  // 移动端夜间。
  await page.evaluate(`localStorage.setItem('twelve-systems:theme', 'dark')`);
  await page.goto(`${live}?dark=2#/r`);
  await assertResult(page, '移动端夜间');
  await assertNoOverflow(page, '移动端夜间结果页');
  await new Promise((resolve) => setTimeout(resolve, 1400));
  await page.evaluate('window.scrollTo(0, 0)');
  await page.screenshot('04c-result-mobile-dark.png', false);
  await page.evaluate(`localStorage.setItem('twelve-systems:theme', 'light')`);

  // 移动端答题页：清掉本轮结果，重新从封面进入第一组。
  await page.evaluate(`localStorage.clear(); localStorage.setItem('twelve-systems:theme', 'light')`);
  await page.goto(`${live}?fresh=quiz`);
  await page.waitFor(`document.querySelector('.landing')`);
  await page.click('.cta-row .btn');
  await page.waitFor(`document.querySelector('.quiz-likert')`);
  await page.screenshot('07-quiz-mobile.png', false);
  await assertNoOverflow(page, '移动端测验页');

  // 4. file:// 离线：单文件 bundle 必须能启动、跑完、出结果。
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const fileUrl = pathToFileURL(path.join(root, 'index.html')).href;
  await page.goto(fileUrl);
  await page.waitFor(`document.querySelector('.landing')`);
  assert.equal(await page.evaluate(`document.querySelectorAll('.bar-cell').length`), 12);
  await page.click('.cta-row .btn');
  await answerAll(page);
  await assertResult(page, 'file:// 离线');
  await page.screenshot('05-offline-result.png');

  const exceptions = cdp.errors.filter((message) => !/favicon/i.test(message));
  assert.deepEqual(exceptions, [], `浏览器出现异常/错误日志：\n${exceptions.join('\n')}`);
  const httpErrors = cdp.httpErrors.filter((message) => !/favicon\.ico/i.test(message));
  assert.deepEqual(httpErrors, [], `出现 HTTP 错误：\n${httpErrors.join('\n')}`);

  console.log('BROWSER E2E PASS');
  console.log(`screenshots: ${path.relative(root, shotsDir)}`);
} finally {
  try {
    page?.cdp.close();
  } catch {
    // ignore
  }
  try {
    spawnSync('taskkill', ['/PID', String(edge.pid), '/T', '/F'], { stdio: 'ignore' });
  } catch {
    edge.kill();
  }
  try {
    server.kill();
  } catch {
    // ignore
  }
  // Edge 退出后仍可能短暂占用 user-data-dir；清理失败不应让验收变红。
  await new Promise((resolve) => setTimeout(resolve, 500));
  try {
    rmSync(userDataDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
  } catch (error) {
    console.warn(`临时目录未清理（不影响验收）：${error.code || error.message}`);
  }
}
