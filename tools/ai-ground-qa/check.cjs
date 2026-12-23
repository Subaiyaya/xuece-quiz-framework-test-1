// AI 助教開書回歸：檢索有沒有用到學生的問句、教材不足規則、出處編號檢查。單一靜音無頭 Edge，雲端與模型回應全是假的。
// $env:NODE_PATH='E:\NEWTEST\skull-atlas-3d\node_modules'; node tools/ai-ground-qa/check.cjs [舊版 ai.js 路徑：只印檢索命中數做對照]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.resolve(__dirname, '../..'), OLD = process.argv[2];
const report = { at: new Date().toISOString(), checks: [], issues: [] }, missing = [];
const check = (name, pass, details) => { report.checks.push({ name, pass: !!pass, ...(details !== undefined ? { details } : {}) }); if (!pass) report.issues.push(name); console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass || details === undefined ? '' : ' ' + JSON.stringify(details).slice(0, 1500))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); }
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { missing.push(q.url); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
// [問句, 參考資料裡應該出現的詞]：都站在「淚膜」以外的同一頁上問別的主題
const CASES = [['角膜內皮細胞的功能是什麼？', /內皮/], ['青光眼的視野缺損有哪些特徵？', /青光眼|視野/], ['Horner 症候群為什麼會瞳孔縮小？', /Horner/i], ['阿貝數怎麼算？', /阿貝/], ['水晶體怎麼調節？', /調節/],
  ['黃斑部中央窩有哪些細胞？', /中央窩|黃斑/], ['滑車神經麻痺會怎樣？', /滑車|IV/], ['頂點距離要怎麼換算？', /頂點距離/], ['房水是哪裡製造的？', /房水/], ['紅綠測試是什麼原理？', /紅綠/]];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--headless=new', '--mute-audio'] });
  try {
    await Promise.all([[390, 844], [1280, 800]].slice(0, OLD ? 1 : 2).map(async ([w, h]) => {
      const T = `${w}x${h}`, errors = [], ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
      await ctx.route(u => u.hostname !== '127.0.0.1', r => r.abort());
      if (OLD) await ctx.route(/\/js\/ai\.js/, r => r.fulfill({ path: OLD, contentType: 'text/javascript' }));
      const page = await ctx.newPage(); page.setDefaultTimeout(10000); page.on('pageerror', e => errors.push(e.message));
      await page.goto(url); await page.waitForFunction(() => typeof AI !== 'undefined' && LEARN_UI.packs.length && document.querySelector('#screen').children.length);
      await page.evaluate(() => {
        U.clearModals();
        Object.defineProperty(CLOUD, 'signedIn', { configurable: true, get: () => true }); Object.defineProperty(CLOUD, 'email', { configurable: true, get: () => 'qa' });
        CLOUD.cfg = () => ({ url: 'https://test.invalid', key: 'test' }); CLOUD.token = async () => 'test';
        window.__req = []; window.__ans = '教材沒有寫到出廠序號 [1]，另見 [99]。';
        window.fetch = async (u, o) => { if (String(u).includes('ai_status')) return new Response('{"allowed":true}'); __req.push(JSON.parse(o.body)); return new Response(JSON.stringify({ text: __ans, provider: 'fixture', model: 'fixture' })); };
        const p = LEARN_UI.packs.find(p => p.lessons.some(l => /淚膜/.test(l.title)) && p.lessons[0].steps.length), i = p.lessons.findIndex(l => /淚膜/.test(l.title));
        window.__pack = p.id; window.__idx = i; App.go('learn', { pack: p.id });
      });
      await page.locator(`[data-play="${await page.evaluate(() => __idx)}"]`).first().click();
      await page.evaluate(() => AI.open());
      const send = async t => {
        const n = await page.evaluate(() => __req.length);
        await page.locator('#aiPanel textarea').fill(t); await page.locator('#aiPanel [data-act="send"]').click();
        await page.waitForFunction(n => __req.length > n && !document.querySelector('#aiPanel [data-act="send"]').disabled, n);
        return page.evaluate(() => { const r = __req.at(-1), c = r.messages.at(-1).content, s = typeof c === 'string' ? c : c[0].text, i = s.indexOf('【目前的學習頁面】'); return { system: r.system, all: s, page: i >= 0, refs: s.slice(0, i < 0 ? s.indexOf('【問題】') : i) }; });
      };
      let hit = 0; const miss = [];
      for (const [q, want] of CASES) { const r = await send(q); if (r.page && want.test(r.refs)) hit++; else miss.push({ q, refs: (r.refs.match(/^\[\d.*$/gm) || []) }); }
      if (OLD) return console.log(`舊版檢索命中 ${hit}/${CASES.length}`);
      report.retrieval = { ...(report.retrieval || {}), [T]: `${hit}/${CASES.length}` };
      check(`${T} 在淚膜課問別的主題，10 題都找到對應教材`, hit === CASES.length, miss);
      const vague = await send('這是什麼意思？');
      check(`${T} 只問「這是什麼意思」時仍以本頁主題找教材`, /淚/.test(vague.refs), vague.refs.slice(0, 400));
      check(`${T} 當頁內容照樣附上`, vague.page);
      check(`${T} 系統規則：不足要說「教材沒有寫到」、不編造、要求才補充`, ['教材沒有寫到', '絕對不要編造', '請補充', '（補充，非課程教材）'].every(x => vague.system.includes(x)) && vague.system.length < 6000, vague.system.length);
      const bub = page.locator('.ai-msg.bot').last();
      check(`${T} 有效出處可點、不存在的出處標出來`, await bub.locator('.ai-cite[data-ref="1"]').count() === 1 && await bub.locator('.ai-badcite').count() === 1);
      const ex = await page.evaluate(() => { const r = AI.search('角膜內皮細胞 幫浦 含水量'); return { n: r.length, max: Math.max(...r.map(x => x.text.length)), sum: r.reduce((n, x) => n + x.text.length, 0) }; });
      check(`${T} 每段與總長度仍在上限內`, ex.n && ex.max <= 720 && ex.sum <= 5200, ex);
      const of = await page.evaluate(() => { const l = document.querySelector('.aip-list'), r = document.querySelector('#aiPanel').getBoundingClientRect(); return { page: document.documentElement.scrollWidth - innerWidth, list: l.scrollWidth - l.clientWidth, left: r.left, right: r.right - innerWidth }; });
      check(`${T} 零水平溢出`, of.page <= 0 && of.list <= 0 && of.left >= 0 && of.right <= 0, of);
      await page.screenshot({ path: path.join(root, `output/playwright/ai-ground-${w}.png`) });
      await page.evaluate(() => { AI.toggle(false); App.go('hub'); }); await page.evaluate(() => { AI.toggle(true); });
      const none = await send('zzqx qqzv');
      check(`${T} 找不到教材時明講`, none.refs.includes('沒有找到相關內容'), none.all.slice(0, 300));
      check(`${T} 零 JS 錯誤`, !errors.length, errors);
    }));
    if (!OLD) check('零本機 404', !missing.length, missing);
  } catch (e) { check('流程跑完', false, e.message); }
  finally { await browser.close(); server.close(); }
  if (OLD) return;
  fs.mkdirSync(path.join(root, 'docs/ai-ground'), { recursive: true }); fs.writeFileSync(path.join(root, 'docs/ai-ground/qa.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.checks.length - report.issues.length}/${report.checks.length} passed`); process.exit(report.issues.length ? 1 : 0);
})();
