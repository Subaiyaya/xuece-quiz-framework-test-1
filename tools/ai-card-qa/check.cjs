/* 互動卡瀏覽器驗收：node tools/ai-card-qa/check.cjs [示範頁.html]。單一靜音無畫面 Edge，不連外網。 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const root = path.resolve(__dirname, '../..'), ex = JSON.parse(fs.readFileSync(path.join(root, 'docs/a2ui/examples.json'), 'utf8'));
const shots = process.env.CARD_SHOTS, out = [], ok = (name, v) => out.push({ name, ok: !!v });
const block = raw => '```a2ui\n' + raw + '\n```', good = n => block(JSON.stringify(ex.good.find(e => e.name === n).messages));
async function open(browser, width, opt = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 500, ...opt }), page = await ctx.newPage(), errors = [], asked = [];
  await page.route('**/*', r => { const u = r.request().url(); asked.push(u); return /^(file|data|blob):/.test(u) ? r.continue() : r.abort(); });
  page.on('pageerror', e => errors.push(e.message)); return { ctx, page, errors, asked };
}
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.a2c')].every(c => c.scrollWidth <= c.clientWidth + 1));
async function app(browser, width) {
  const { ctx, page, errors, asked } = await open(browser, width), T = s => `${width} ${s}`;
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href); await page.waitForFunction(() => typeof LEARN_UI !== 'undefined' && typeof App !== 'undefined');
  ok(T('沒有卡片時不載入 a2ui'), !asked.some(u => /a2ui\.(js|css)/.test(u)));
  const pack = await page.evaluate(() => LEARN_UI.packs.find(p => C.SUBJECTS[p.subject] && p.lessons.length).id);
  await page.evaluate(p => App.go('learn', { pack: p }), pack); await page.locator('[data-play="0"]').click();
  await page.evaluate(() => {
    for (const [k, v] of [['signedIn', true], ['email', 'qa']]) Object.defineProperty(CLOUD, k, { configurable: true, get: () => v });
    CLOUD.cfg = () => ({ url: 'https://test.invalid', key: 'test' }); CLOUD.token = async () => 'test'; window.__req = []; window.__clip = ''; window.__answer = '';
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { __clip = t; } } });
    window.fetch = async (u, o) => { const st = String(u).includes('ai_status'); if (!st) __req.push(JSON.parse(o.body)); return new Response(JSON.stringify(st ? { allowed: true } : { text: __answer, provider: 'fixture' }), { status: 200 }); };
    AI.open();
  });
  let k = 0;
  const ask = async (q, answer) => { await page.evaluate(a => { __answer = a; }, answer); await page.locator('#aiPanel textarea').fill(q); await page.locator('#aiPanel [data-act=send]').click(); k++; await page.waitForFunction(n => document.querySelectorAll('.ai-msg.bot [data-act=star]').length === n, k); return page.locator('.ai-msg.bot').last(); };
  const last = () => page.evaluate(() => { const c = __req.at(-1).messages.at(-1).content; return typeof c === 'string' ? c : c[0].text; });
  // 一般問題維持文字
  let m = await ask('什麼是瞳孔', '瞳孔是虹膜中央的開口 [1]。'); ok(T('一般問題不附卡片格式'), !/【本次/.test(await last()) && await m.locator('.a2ui-slot').count() === 0 && !asked.some(u => /a2ui\.js/.test(u)));
  // 步驟卡
  m = await ask('一步一步說明瞳孔光反射', '照一眼，兩眼都會縮 [1]。\n\n' + good('pupil') + '\n\n查證關鍵字：瞳孔｜pupil'); await m.locator('.a2c').waitFor();
  const inst = await last(); ok(T('附上卡片格式'), inst.includes('【本次互動卡格式】') && inst.includes('```a2ui\n{"version":"1.0"') && !inst.includes('【本次流程圖格式】'));
  ok(T('送出的系統提示沒變長到被截斷'), await page.evaluate(() => __req.at(-1).system.length < 6000));
  const shown = () => m.locator('.a2c-step:visible').count(), btn = n => m.locator('.a2c').getByRole('button', { name: n });
  ok(T('先開第一步 1/6'), await shown() === 1 && await m.locator('.a2c-prog').innerText() === '1/6');
  await btn('下一步').click(); await btn('下一步').click(); ok(T('下一步 3/6'), await shown() === 3 && await m.locator('.a2c-prog').innerText() === '3/6' && await m.locator('[aria-current=step]').count() === 1);
  await btn('上一步').click(); ok(T('上一步 2/6'), await shown() === 2);
  await btn('下一步').click(); const why = m.locator('.a2c-whybtn:visible').first(); ok(T('為什麼先收合'), await why.getAttribute('aria-expanded') === 'false' && await m.locator('.a2c-why:visible').count() === 0);
  await why.click(); ok(T('為什麼展開'), await why.getAttribute('aria-expanded') === 'true' && await m.locator('.a2c-why:visible').count() === 1);
  ok(T('名詞連結'), await m.locator('.a2c .gl').count() > 0); await m.locator('.a2c .gl:visible').first().click(); ok(T('名詞視窗'), await page.locator('.gl-pop').count() === 1); await page.keyboard.press('Escape');
  if (await page.locator('#aiPanel').isHidden()) await page.evaluate(() => AI.open());
  ok(T('Esc 只關名詞視窗後卡片還在'), await m.locator('.a2c').count() === 1);
  await btn('全部顯示').click(); ok(T('全部顯示'), await shown() === 6 && await m.locator('.a2c-note').isVisible() && await btn('下一步').getAttribute('aria-disabled') === 'true');
  await btn('從頭看').click(); await btn('下一步').click(); await btn('下一步').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  ok(T('鍵盤操作且焦點不跑掉'), await shown() === 4 && await page.evaluate(() => document.activeElement.textContent.includes('下一步'))); ok(T('朗讀提示'), /第 4 步，共 6 步/.test(await m.locator('.a2c-sr').textContent()));
  ok(T('步驟卡不溢出'), await fits(page)); ok(T('下一步按鈕留在可視範圍'), await btn('下一步').evaluate(b => { const r = b.getBoundingClientRect(), l = b.closest('.aip-list').getBoundingClientRect(); return r.top >= l.top - 1 && r.bottom <= l.bottom + 1; }));
  await page.waitForTimeout(300); ok(T('淡入後全部清楚'), await m.locator('.a2c-step:visible').evaluateAll(a => a.every(e => getComputedStyle(e).opacity === '1'))); if (shots) await m.screenshot({ path: path.join(shots, `step-${width}.png`) });
  await m.locator('[data-act=copy]').click(); const clip = await page.evaluate(() => __clip); ok(T('複製成文字'), clip.includes('步驟 6：') && !/[{}]|surfaceId/.test(clip));
  // 收藏（重畫後卡片狀態要留著）
  await m.locator('[data-act=star]').click(); await page.locator('.modal-bg').getByRole('button', { name: '收藏', exact: true }).click();
  ok(T('重畫後停在同一步'), await shown() === 4 && await m.locator('[data-act=star]').innerText() === '★ 已收藏');
  // 三種圖
  m = await ask('給我互動圖：透鏡 +5 D，物距 100 cm', '算給你看。\n\n' + good('lens')); await m.locator('.a2c-svg').waitFor(); const txt = () => m.locator('.a2c-out').innerText();
  ok(T('歷史對話不帶 JSON'), await page.evaluate(() => !__req.at(-1).messages.slice(0, -1).some(x => JSON.stringify(x).includes('surfaceId'))));
  ok(T('薄透鏡起始值'), /\+4\.00 D/.test(await txt()) && /\+25\.0 cm/.test(await txt()) && /−0\.25/.test(await txt()) && /實像、倒立、縮小/.test(await m.locator('.a2c-say').innerText()));
  const num = i => m.locator('.a2c-num').nth(i), range = i => m.locator('.a2c-range').nth(i);
  await num(0).fill('7'); await num(1).fill('-10'); ok(T('改數字即時更新'), /−3\.00 D/.test(await txt()) && /−33\.3 cm/.test(await txt()) && await range(1).inputValue() === '-10' && /虛像、正立、放大/.test(await m.locator('.a2c-svg').getAttribute('aria-label')));
  await num(1).fill('999'); ok(T('打錯數字有提示、結果不變'), await m.locator('.a2c-err:visible').count() === 1 && /−33\.3 cm/.test(await txt())); await range(1).focus(); ok(T('離開後還原'), await num(1).inputValue() === '-10' && await m.locator('.a2c-err:visible').count() === 0);
  const page0 = await page.evaluate(() => JSON.stringify(LEARN_UI.curPage())), before = await m.locator('.a2c-svg').innerHTML();
  await page.keyboard.press('ArrowLeft'); ok(T('拉桿方向鍵可用且不翻頁'), await num(1).inputValue() === '-11' && await m.locator('.a2c-svg').innerHTML() !== before && await page.evaluate(() => JSON.stringify(LEARN_UI.curPage())) === page0);
  await num(1).fill('0'); ok(T('物距 0 不壞'), /在透鏡上/.test(await m.locator('.a2c-say').innerText())); await num(0).fill('5'); await num(1).fill('-20'); ok(T('像在無限遠'), /無限遠/.test(await m.locator('.a2c-say').innerText()));
  await m.getByRole('button', { name: '回到起始值' }).click(); ok(T('回到起始值'), /\+25\.0 cm/.test(await txt())); if (shots) await m.screenshot({ path: path.join(shots, `lens-${width}.png`) });
  m = await ask('−10 D 換算隱形眼鏡', good('vertex')); await m.locator('.a2c-svg').waitFor(); ok(T('計算題自動附卡片格式'), (await last()).includes('【本次互動卡格式】')); ok(T('頂點距離 −8.93'), /−8\.93 D/.test(await txt()) && /−112\.0 mm/.test(await txt()));
  if (shots) await m.screenshot({ path: path.join(shots, `vertex-${width}.png`) }); await num(0).fill('10'); ok(T('頂點距離 +11.36'), /\+11\.36 D/.test(await txt()) && /\+88\.0 mm/.test(await txt())); if (shots) await m.screenshot({ path: path.join(shots, `vertexplus-${width}.png`) });
  m = await ask('臨界角怎麼算', good('refraction')); await m.locator('.a2c-svg').waitFor(); ok(T('臨界角 48.8'), /48\.8°/.test(await txt())); if (shots) await m.screenshot({ path: path.join(shots, `refr-${width}.png`) }); await num(2).fill('50'); ok(T('全反射'), /沒有折射光/.test(await txt()));
  m = await ask('互動圖', good('bound')); await m.locator('.a2c-svg').waitFor(); ok(T('資料綁定與多則訊息'), /−3\.00 D/.test(await txt()) && await m.locator('.a2c-p strong').innerText() === '放大鏡');
  ok(T('圖卡不溢出'), await fits(page));
  // 壞資料：一律有字、沒有卡片、不當機、不執行 HTML
  const bad = await page.evaluate(async list => { const r = []; for (const e of list) { const d = document.createElement('div'); d.innerHTML = U.md('前文\n\n```a2ui\n' + e.raw + '\n```\n\n後文', { scrollTables: true }); document.body.append(d); const n = await CARDS.mount(d); r.push({ name: e.name, ok: n === 0 && !d.querySelector('.a2c,img,script') && d.querySelector('.a2ui-slot').textContent.trim().length > 5 && !/surfaceId|\{/.test(d.textContent) && d.textContent.includes('後文') }); d.remove(); } return r; }, ex.bad);
  bad.forEach(b => ok(T('壞資料 ' + b.name), b.ok));
  m = await ask('一步一步', '先說結論。\n\n```a2ui\n' + ex.bad[0].raw); ok(T('截斷時顯示文字'), await m.locator('.a2c').count() === 0 && /步驟 1：近視/.test(await m.innerText()) && !/surfaceId/.test(await m.innerText())); if (shots) await m.screenshot({ path: path.join(shots, `bad-${width}.png`) });
  const evil = '<img src=x onerror="window.__xss=1">'; m = await ask('一步一步', block(JSON.stringify({ version: '1.0', createSurface: { surfaceId: 'c', catalogId: 'quiz-dungeon:tutor-cards:1', components: [{ id: 'root', component: 'StepCard', title: evil, steps: [{ text: evil + ' [1] [99]', why: evil }, { text: '"><svg onload=window.__xss=1>' }] }] } }))); await m.locator('.a2c').waitFor(); await m.locator('.a2c').getByRole('button', { name: '全部顯示' }).click();
  ok(T('HTML 全部當文字'), await m.locator('.a2c img, .a2c svg').count() === 0 && /<img src=x/.test(await m.locator('.a2c-title').innerText()) && await page.evaluate(() => !window.__xss)); ok(T('不存在的出處有標示'), await m.locator('.a2c .ai-badcite').count() === 1);
  // 格式優先順序；表格、流程照舊
  m = await ask('用表格一步一步比較', '| a | b |\n|---|---|\n| 1 | 2 |'); ok(T('表格優先'), (await last()).includes('【本次表格格式】') && !(await last()).includes('【本次互動卡格式】') && await m.locator('table').count() === 1);
  m = await ask('房水的流出途徑', '::: flow\n甲\n乙\n:::'); ok(T('流程圖照舊'), (await last()).includes('【本次流程圖格式】') && await m.locator('.md-flow').count() === 1);
  await page.evaluate(() => { __answer = '好'; }); if (await page.locator('[data-act=page]').count()) { await page.locator('[data-act=page]').click(); await page.waitForFunction(n => __req.length > n, k); ok(T('整頁說明不附卡片格式'), !(await last()).includes('【本次互動卡格式】')); }
  // 筆記重開；舊的純文字收藏也要在
  await page.evaluate(() => { const p = LEARN_UI.lessonPacks.find(x => C.SUBJECTS[x.subject] && x.lessons?.length); LEARN_UI.aiStar({ p: p.id, l: p.lessons[0].id, q: '舊收藏', a: '**舊**的回答\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```\nlet x = 1\n```' }); AI.toggle(false); App.go('learn', { tab: 'notes' }); });
  await page.selectOption('#knowledgeType', 'ai'); const notes = page.locator('.knowledge-ai'); await notes.locator('.a2c').first().waitFor();
  ok(T('收藏重開成卡片'), await notes.count() === 2 && await notes.locator('.a2c-step:visible').count() === 1 && await notes.locator('.a2c .gl').count() > 0); await notes.locator('.a2c').getByRole('button', { name: '下一步' }).click(); ok(T('收藏的卡片可操作'), await notes.locator('.a2c-step:visible').count() === 2);
  ok(T('舊收藏照常'), await notes.locator('table').count() === 1 && /let x = 1/.test(await notes.locator('pre').innerText())); ok(T('筆記不溢出'), await fits(page));
  ok(T('沒有程式錯誤 ' + errors.join('｜')), !errors.length); await ctx.close();
}
async function loadFail(browser) {
  const { ctx, page, errors } = await open(browser, 390); await page.route('**/js/a2ui.js*', r => r.abort());
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href); await page.waitForFunction(() => typeof CARDS !== 'undefined' && typeof App !== 'undefined');
  const r = await page.evaluate(async a => { const d = document.createElement('div'); d.innerHTML = U.md(a, { scrollTables: true }); document.body.append(d); const n = await CARDS.mount(d); return { n, t: d.textContent }; }, good('optics')); ok('程式載入失敗時保留文字', r.n === 0 && /−8\.93 D/.test(r.t) && !errors.length); await ctx.close();
}
async function demo(browser, file, width) {
  const { ctx, page, errors, asked } = await open(browser, width, { reducedMotion: 'reduce' }), T = s => `示範頁 ${width} ${s}`; await page.goto(pathToFileURL(path.resolve(file)).href);
  const tabs = page.locator('#tabs button'), n = await tabs.count(); ok(T('項目'), n === 10);
  for (let i = 0; i < n; i++) { await tabs.nth(i).click(); const cards = await page.locator('.a2c').count(), text = (await page.locator('#view').innerText()).trim(); ok(T('第 ' + (i + 1) + ' 項'), (i < 6 ? cards === 1 : cards === 0) && text.length > 5 && !/surfaceId/.test(text) && await fits(page)); if (shots && (i < 1 || i === 6)) await page.screenshot({ path: path.join(shots, `demo${i}-${width}.png`) }); }
  await tabs.nth(0).click(); ok(T('減少動態'), await page.locator('.a2c-step').first().evaluate(e => getComputedStyle(e).animationName) === 'none'); ok(T('按鈕高度 44'), await page.locator('.a2c .px-btn:visible').evaluateAll(b => b.every(x => x.getBoundingClientRect().height >= 44)));
  ok(T('離線且無錯誤'), !errors.length && asked.every(u => /^(file|data|blob):/.test(u))); await ctx.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio'] });
  const run = async (name, f) => { try { await f(); } catch (e) { ok(name + ' 中斷：' + String(e.message).slice(0, 400), false); } };
  // 同一個瀏覽器裡平行跑，互不共用儲存空間
  try { await Promise.all([...[375, 1280].map(w => run('app ' + w, () => app(browser, w))), run('loadFail', () => loadFail(browser)), ...(process.argv[2] ? [375, 1280].map(w => run('demo ' + w, () => demo(browser, process.argv[2], w))) : [])]); } finally { await browser.close(); }
  const fail = out.filter(x => !x.ok); fail.forEach(x => console.log('✗', x.name)); console.log(`互動卡 ${out.length - fail.length}/${out.length}`); process.exitCode = fail.length ? 1 : 0;
})();
