/* 舊版快取 → 新版：node tools/ai-card-qa/update.cjs [舊版 commit，預設 79c9365（v278）]
 * 本機伺服器照 GitHub Pages 給 max-age=600，瀏覽器用真的 HTTP 快取（不攔截請求，攔截會停用快取）。 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '../..'), OLD = process.argv[2] || '79c9365', memo = new Map(), out = [], ok = (n, v, i) => out.push({ n, ok: !!v, i });
const old = p => { if (!memo.has(p)) { let b = null; try { b = execFileSync('git', ['show', `${OLD}:${p}`], { cwd: root, maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {} memo.set(p, b); } return memo.get(p); };
const NOW = +fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/version\.js\?v=(\d+)/)[1], NEXT = NOW + 1, MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', json: 'application/json' };
async function server() {
  const st = { mode: 'now', docs: 0 };
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html', b = null; const doc = q.headers['sec-fetch-dest'] === 'document'; if (p === 'index.html' && doc) st.docs++;
    if (st.mode === 'old') b = old(p); else { const f = path.join(root, p); if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile()) b = fs.readFileSync(f); }
    if (p === 'index.html' && b && (st.mode === 'next' || (st.mode === 'stuck' && !doc))) b = Buffer.from(b.toString('utf8').replaceAll('?v=' + NOW, '?v=' + NEXT));
    r.writeHead(b ? 200 : 404, { 'Content-Type': MIME[p.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(b || '');
  });
  await new Promise(d => s.listen(0, '127.0.0.1', d)); return { st, url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() };
}
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
  const run = async (name, f) => { const sv = await server(), ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); try { await f(sv.st, page, sv.url, ctx); } catch (e) { ok(name + ' 中斷 ' + String(e.message).slice(0, 300), false); } finally { await ctx.close(); sv.close(); } };
  const ready = page => page.waitForFunction(() => typeof AI !== 'undefined' && typeof App !== 'undefined'), ver = page => page.evaluate(() => +document.querySelector('script[src*="js/ai.js"]').src.match(/v=(\d+)/)[1]);
  const code = page => page.evaluate(() => ({ ask: typeof CARDASK !== 'undefined', btn: (AI.open(), !!document.querySelector('[data-act=diagram]')) }));
  const until = (page, v) => page.waitForFunction(v => { const s = document.querySelector('script[src*="js/ai.js"]'); return s && s.src.endsWith('v=' + v) && typeof App !== 'undefined'; }, v, { timeout: 20000 });
  await Promise.all([
    run('v278', async (st, page, url) => {
      st.mode = 'old'; await page.goto(url); await ready(page); ok('起點是 v278、沒有卡片程式', await ver(page) === 278 && !(await code(page)).ask);
      st.mode = 'now'; await page.goto('about:blank'); await page.goto(url); await ready(page); ok('（已知限制）10 分鐘內重新點開網址仍是快取裡的 v278', await ver(page) === 278);
      await page.reload(); await ready(page); const c = await code(page); ok('v278 重新整理一次就到新版', await ver(page) === NOW && c.ask && c.btn, c);
    }),
    run('auto', async (st, page, url) => {
      await page.goto(url); await ready(page); st.mode = 'next'; await page.goto('about:blank'); await page.goto(url); await until(page, NEXT); ok('快取裡是舊首頁：剛打開就自動換新', true);
      await page.waitForTimeout(1500); ok('換新後不再重載、沒有提示', await ver(page) === NEXT && await page.locator('#freshBar').count() === 0 && st.docs === 2, st);
    }),
    run('open', async (st, page, url) => {
      await page.goto(url); await ready(page); await page.waitForTimeout(500); await page.mouse.click(200, 300); ok('已是最新時沒有提示', await page.locator('#freshBar').count() === 0);
      st.mode = 'next'; await page.evaluate(() => { const t = performance.now.bind(performance); performance.now = () => t() + 70000; document.dispatchEvent(new Event('visibilitychange')); });
      const bar = page.locator('#freshBar'); await bar.waitFor(); ok('用到一半只提示、不自動重載', await ver(page) === NOW && new RegExp('v' + NEXT).test(await bar.innerText())); ok('提示不超出 375', await bar.evaluate(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
      if (process.env.CARD_SHOTS) await page.screenshot({ path: path.join(process.env.CARD_SHOTS, 'update-375.png') });
      await bar.locator('[data-fresh=no]').click(); ok('可以先關掉', await bar.count() === 0); await page.evaluate(() => { const t = performance.now; performance.now = () => t() + 70000; AI.open(); }); await page.waitForTimeout(500); ok('關掉後同一版不再吵', await bar.count() === 0);
      await page.reload(); await ready(page); ok('重新整理到新版', await ver(page) === NEXT);
    }),
    run('button', async (st, page, url) => {
      await page.goto(url); await ready(page); await page.waitForTimeout(500); await page.mouse.click(200, 300); st.mode = 'next'; await page.evaluate(() => { const t = performance.now.bind(performance); performance.now = () => t() + 70000; AI.open(); });
      await page.locator('#freshBar [data-fresh=go]').click(); await until(page, NEXT); ok('打開助教時提示，按「更新」到新版', true);
    }),
    run('stuck', async (st, page, url) => {
      st.mode = 'stuck'; await page.goto(url); await page.waitForTimeout(6000); await ready(page); ok('換新沒成功也不會一直重載', st.docs === 2 && await page.locator('#freshBar').count() === 1, st);
    }),
  ]);
  await browser.close(); const fail = out.filter(x => !x.ok); fail.forEach(x => console.log('✗', x.n, x.i ? JSON.stringify(x.i) : '')); console.log(`更新 ${out.length - fail.length}/${out.length}`); process.exitCode = fail.length ? 1 : 0;
})();
