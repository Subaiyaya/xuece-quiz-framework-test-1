/* 網頁自己放圖、兩個按鈕、核對提示：node tools/ai-card-qa/site.cjs [網址]。單一靜音無畫面 Edge；AI 回答一律用假資料，不連正式 AI。
 * 給網址時改測那個網站（例如正式站），流程完全相同。 */
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
const root = path.resolve(__dirname, '../..'), URL0 = process.argv[2] || pathToFileURL(path.join(root, 'index.html')).href, shots = process.env.CARD_SHOTS;
const out = [], ok = (name, v, info) => out.push({ name, ok: !!v, info });
const Q = '給我互動圖 薄透鏡5D 物體在他前面35公分';
const WRONG = '助教目前無法直接傳送互動圖的畫面截圖。\n\n物體在 2 倍焦距外，會在透鏡後方約 23.33 公分處，形成一個**倒立、縮小的實像**。';
const RIGHT = '物體在 F 與 2F 之間，會在透鏡後方 46.7 cm 形成倒立、放大的實像，放大率 −1.33。';
async function app(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 667 : 900 }, hasTouch: width < 500, isMobile: width < 500 }), page = await ctx.newPage(), errors = [], T = s => `${width} ${s}`;
  page.on('pageerror', e => errors.push(e.message)); const site = new URL(URL0);
  await page.route('**/*', r => { const u = new URL(r.request().url()); return ['data:', 'blob:'].includes(u.protocol) || (u.protocol === site.protocol && u.host === site.host) ? r.continue() : r.abort(); });
  await page.goto(URL0); await page.waitForFunction(() => typeof AI !== 'undefined' && typeof App !== 'undefined' && typeof CARDASK !== 'undefined');
  await page.evaluate(() => {
    for (const [k, v] of [['signedIn', true], ['email', 'qa']]) Object.defineProperty(CLOUD, k, { configurable: true, get: () => v });
    CLOUD.cfg = () => ({ url: 'https://test.invalid', key: 'test' }); CLOUD.token = async () => 'test'; window.__req = []; window.__hold = null; window.__mode = 'ok'; window.__answer = ''; const real = window.fetch;
    window.fetch = async (u, o) => { u = String(u); if (!u.startsWith('https://test.invalid')) return real(u, o); if (u.includes('ai_status')) return new Response('{"allowed":true}'); __req.push(JSON.parse(o.body)); if (__hold) await __hold; if (__mode === 'net') throw new Error('斷線'); return __mode === 'fail' ? new Response('{"error":"all_failed"}', { status: 503 }) : new Response(JSON.stringify({ text: __answer, provider: 'fixture' })); };
    AI.open();
  });
  const idle = () => page.waitForFunction(() => !document.querySelector('#aiPanel [data-act=send]').disabled), bot = () => page.locator('.ai-msg.bot').last();
  const set = (answer, mode = 'ok') => page.evaluate(([a, m]) => { __answer = a; __mode = m; }, [answer, mode]);
  const go = async (q, answer, mode) => { await set(answer, mode); await page.locator('#aiPanel textarea').fill(q); await page.locator('#aiPanel [data-act=send]').click(); await idle(); return bot(); };
  const sent = () => page.evaluate(() => { const c = __req.at(-1).messages.at(-1).content; return typeof c === 'string' ? c : c[0].text; });
  const res = m => m.locator('.a2c-out').first().innerText(), right = async m => { await m.locator('.a2c-svg').first().waitFor(); const t = await res(m), s = await m.locator('.a2c-say').first().innerText(); return /\+46\.7 cm/.test(t) && /−1\.33/.test(t) && /實像、倒立、放大/.test(s); };
  const fresh = () => page.locator('#aiPanel [data-act=new]').click();

  // 1. 他的原句：AI 還沒回、回錯、回對、失敗、斷線，圖都要在而且正確
  await page.evaluate(() => { window.__hold = new Promise(r => { window.__go = r; }); }); await set(WRONG);
  await page.locator('#aiPanel textarea').fill(Q); await page.locator('#aiPanel [data-act=send]').click();
  let m = bot(); ok(T('AI 還沒回答就有正確的圖'), await right(m) && /思考中/.test(await m.innerText()));
  const seen = () => page.locator('.a2c-svg').last().evaluate(s => { const r = s.getBoundingClientRect(), l = s.closest('.aip-list').getBoundingClientRect(); return r.top >= l.top - 1 && r.top < l.bottom - 60; });
  ok(T('圖在可視範圍'), await seen());
  await m.locator('.a2c-num').nth(1).fill('-30'); ok(T('等待時就能拉'), /\+60\.0 cm/.test(await res(m)));
  await page.evaluate(() => { __go(); window.__hold = null; }); await idle(); m = bot(); await m.locator('.a2c-svg').waitFor();
  ok(T('AI 回來後圖仍可見'), await seen()); if (shots) await page.screenshot({ path: path.join(shots, `site-first-${width}.png`) });
  ok(T('AI 回來後保留拉過的位置'), /\+60\.0 cm/.test(await res(m))); await m.getByRole('button', { name: '回到起始值' }).click(); ok(T('回到題目的值'), await right(m));
  const txt = await m.innerText(); ok(T('AI 算錯有明顯提示'), /以上面的圖為準/.test(txt) && /23\.33/.test(txt) && /\+46\.7 cm/.test(txt), txt);
  const s = await sent(); ok(T('固定事實有交給 AI'), /網頁已算好的結果/.test(s) && /\+46\.7 cm/.test(s) && /−1\.33/.test(s) && /F 與 2F 之間/.test(s) && /\+20\.0 cm/.test(s), s.slice(-600)); if (shots) await page.screenshot({ path: path.join(shots, `site-owner-${width}.png`) });
  m = await go('那改成 30 公分呢', '像在 +60 cm。'); await m.locator('.a2c-svg').waitFor(); ok(T('追問沿用 5 D'), /\+60\.0 cm/.test(await res(m)) && /沿用上一張圖/.test(await m.innerText())); ok(T('歷史不帶 JSON'), await page.evaluate(() => !JSON.stringify(__req.at(-1).messages.slice(0, -1)).includes('surfaceId')));
  await fresh(); m = await go(Q, RIGHT); ok(T('AI 答對時不提示'), await right(m) && !/以上面的圖為準/.test(await m.innerText()));
  const dup = '```a2ui\n{"version":"1.0","createSurface":{"surfaceId":"c","catalogId":"quiz-dungeon:tutor-cards:1","components":[{"id":"root","component":"ThinLensDiagram","power":5,"objectDistance":-100}]}}\n```';
  await fresh(); m = await go(Q, RIGHT + '\n\n' + dup); ok(T('AI 多畫的圖不重複'), await right(m) && await m.locator('.a2c-svg').count() === 1);
  for (const [mode, name] of [['fail', 'AI 全部失敗'], ['net', '斷線']]) { await fresh(); await go(Q, '', mode); const c = page.locator('.ai-msg.bot').first(); ok(T(name + '時圖還在'), await right(c) && await page.locator('.ai-bub.err').count() === 1); }
  // 2. 收藏後重開
  await fresh(); m = await go(Q, WRONG); await m.locator('[data-act=star]').click(); await page.locator('.modal-bg').getByRole('button', { name: '收藏', exact: true }).click(); ok(T('收藏'), /已收藏/.test(await bot().locator('[data-act=star]').innerText()));
  // 3. 一般問題不出圖
  await fresh(); for (const q of ['什麼是瞳孔？', '近視和遠視差在哪裡？', '薄透鏡和厚透鏡差在哪']) { m = await go(q, '一般回答。'); ok(T('維持文字：' + q), await m.locator('.a2ui-slot').count() === 0 && !/網頁已算好/.test(await sent())); }
  m = await go('給我眼球的互動圖', '眼球分三層。'); ok(T('畫不出來的圖有說明'), /只會畫薄透鏡成像/.test(await m.innerText()) && await m.locator('.a2c').count() === 0);
  // 4. 按鈕與表單
  await fresh(); const box = await page.locator('.aip-tools .px-btn').evaluateAll(b => b.map(x => { const r = x.getBoundingClientRect(); return { t: Math.round(r.top), l: r.left, r: r.right, cut: x.scrollWidth > x.clientWidth + 1 }; })), pr = await page.locator('#aiPanel').boundingBox();
  ok(T('四個按鈕同一排、不超出、不截字'), box.length === 4 && box.every(b => b.t === box[0].t && !b.cut && b.l >= pr.x && b.r <= pr.x + pr.width), box);
  const forms = () => page.locator('#aiPanel form:visible').count(), act = a => page.locator(`#aiPanel [data-act=${a}]`).click();
  for (const a of ['table', 'flow', 'steps', 'diagram']) { await act(a); ok(T('表單一次一個 ' + a), await forms() === 1); } await act('diagram'); ok(T('再按收起'), await forms() === 0);
  await page.locator('#aiPanel textarea').fill('薄透鏡5D 物體在他前面35公分'); await act('diagram'); const F = page.locator('.ai-diagram-form'), field = k => F.locator(`[name=${k}]`);
  ok(T('表單帶入已打的數值'), await field('power').inputValue() === '5' && await field('objectDistance').inputValue() === '35'); ok(T('表單不超出畫面'), await F.evaluate(f => f.scrollWidth <= f.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth)); if (shots) await page.screenshot({ path: path.join(shots, `site-form-${width}.png`) });
  await set(RIGHT); await F.locator('[type=submit]').click(); await idle(); ok(T('互動圖按鈕'), await right(bot()) && await page.locator('#aiPanel textarea').inputValue() === '');
  await act('diagram'); await field('power').fill('abc'); await F.locator('[type=submit]').click(); ok(T('不是數字不送出'), await F.isVisible()); await field('power').fill('－４'); await set('好'); await F.locator('[type=submit]').click(); await idle(); await bot().locator('.a2c-svg').waitFor(); ok(T('空白用預設並說明'), /沒有寫的先用預設：物距 −30 cm/.test(await bot().innerText()) && /−4/.test(await bot().locator('.a2c-num').first().inputValue().then(x => x.replace('-', '−'))));
  await act('diagram'); await F.locator('select').selectOption('VertexDistanceDiagram'); await field('spectaclePower').fill('-10'); await field('vertexDistance').fill('12'); await set('隱形眼鏡是 −11.36 D。'); await F.locator('[type=submit]').click(); await idle(); await bot().locator('.a2c-svg').waitFor(); ok(T('頂點距離表單與核對'), /−8\.93 D/.test(await res(bot())) && /以上面的圖為準/.test(await bot().innerText()));
  await act('diagram'); await F.locator('select').selectOption('RefractionDiagram'); await field('n1').fill('1.5'); await field('n2').fill('1'); await field('incidenceAngle').fill('60'); await F.locator('[type=submit]').click(); await idle(); await bot().locator('.a2c-svg').waitFor(); ok(T('折射表單'), /41\.8°/.test(await res(bot())) && /全反射/.test(await bot().innerText()));
  await act('steps'); const G = page.locator('.ai-steps-form'); await G.locator('[name=topic]').fill('瞳孔光反射'); await set('照一眼，兩眼都縮。\n\n1. **光進入右眼**\n   - 視網膜接收\n2. 經視神經傳入\n3. 到中腦'); await G.locator('[type=submit]').click(); await idle(); await bot().locator('.a2c').waitFor();
  ok(T('編號回答轉成步驟卡'), await bot().locator('.a2c-prog').innerText() === '1/3' && /瞳孔光反射/.test(await bot().locator('.a2c-title').innerText())); ok(T('步驟卡要求有寫進問題'), /本次一定要分步/.test(await sent()));
  await act('steps'); await G.locator('[name=topic]').fill('某主題'); await set('教材沒有寫到這個主題。'); await G.locator('[type=submit]').click(); await idle(); ok(T('教材沒有時照常顯示文字'), /教材沒有寫到/.test(await bot().innerText()) && await bot().locator('.a2c').count() === 0);
  if (/^http/.test(URL0)) ok(T('標題列有版本號'), /v\d+/.test(await page.locator('.aip-ver').innerText())); else ok(T('版本號'), await page.locator('.aip-ver').innerText() === 'v' + await page.evaluate(() => FRESH.cur));
  await page.evaluate(() => { AI.toggle(false); App.go('learn', { tab: 'notes' }); }); await page.selectOption('#knowledgeType', 'ai'); const k = page.locator('.knowledge-ai').first(); await k.locator('.a2c-svg').waitFor(); ok(T('收藏重開仍是可拉的圖'), await right(k) && /以上面的圖為準/.test(await k.innerText()));
  ok(T('沒有程式錯誤 ' + errors.join('｜')), !errors.length); await ctx.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio'] });
  try { await Promise.all([375, 1280].map(w => app(browser, w).catch(e => ok(`${w} 中斷：${String(e.message).slice(0, 500)}`, false)))); } finally { await browser.close(); }
  const fail = out.filter(x => !x.ok); fail.forEach(x => console.log('✗', x.name, x.info ? JSON.stringify(x.info).slice(0, 700) : '')); console.log(`網頁放圖 ${out.length - fail.length}/${out.length}`); process.exitCode = fail.length ? 1 : 0;
})();
