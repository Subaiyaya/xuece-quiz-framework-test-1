// 剩餘金幣換魂晶回歸：單一隔離、靜音、無頭 Edge；本機 HTTP、外部網址全擋、合成存檔，用完即丟。
// PowerShell: $env:NODE_PATH='E:\NEWTEST\skull-atlas-3d\node_modules'; node tools/gold-exchange-qa/check.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.resolve(__dirname, '../..'), shots = path.join(root, 'output/playwright');
const report = { at: new Date().toISOString(), checks: [], issues: [] };
const check = (name, pass, details) => { report.checks.push({ name, pass: !!pass, ...(details !== undefined ? { details } : {}) }); if (!pass) report.issues.push(name); console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass || details === undefined ? '' : ' ' + JSON.stringify(details))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const missing = [];
const newsIds = [...fs.readFileSync(path.join(root, 'js/screens.js'), 'utf8').matchAll(/id: '([^']+)', (?:vouchers|title)/g)].map(m => m[1]);
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); }
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { missing.push(q.url); r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--headless=new', '--mute-audio'] });
  try {
    // 同一個 Edge、兩個互不相通的 context 並行
    await Promise.all([[390, 844, 0], [1280, 800, 1]].map(async ([w, h, core]) => {
      const T = `${w}x${h} core${core}`, errors = [];
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
      await ctx.route(u => u.hostname !== '127.0.0.1', r => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      page.on('pageerror', e => errors.push(e.message));
      const ready = () => page.waitForFunction(() => typeof EXCHANGE !== 'undefined' && typeof RunUI !== 'undefined' && document.querySelector('.menu-tile')).catch(async e => { throw new Error(`${T} 沒進到營地：` + JSON.stringify({ errors, missing, text: (await page.evaluate(() => document.body.innerText)).slice(0, 300) })); });
      const bal = () => page.evaluate(() => ({ gold: Store.gold(), gems: Store.profile.gems, top: +document.querySelector('#resGem').textContent, disk: (({ gold, gems }) => ({ gold, gems }))(JSON.parse(localStorage.getItem(SKEY('profile')) || '{}')) }));
      const noOverflow = async n => { const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, out: [...document.querySelectorAll('.modal, .modal *, #goldBank, #goldBank *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length })); check(`${T} ${n}：無水平溢出`, o.sw <= o.cw && !o.out, o); };
      await page.goto(base + '?sharedCore=' + core); await page.waitForFunction(() => typeof EXCHANGE !== 'undefined' && document.querySelector('#screen').children.length);
      // 舊版存檔：沒有 gold 欄位，帶魂晶、作答、錯題
      const old = await page.evaluate(news => {
        const ids = Object.keys(Store.Q).slice(0, 2), p = JSON.parse(JSON.stringify(Store.profile));
        delete p.gold; p.gems = 137; p.starterPicked = true; p.newsSeen = news; p.pets.cat = { lv: 1, xp: 0 }; p.activePet = 'cat'; p.stats.answered = 9; p.stats.correct = 7;
        const qs = { [ids[0]]: { a: 5, c: 5, w: 0, last: 1, t: 1 }, [ids[1]]: { a: 4, c: 2, w: 2, last: 0, t: 2 } }, wrong = { [ids[1]]: { t: 2, n: 2, streak: 0, done: false } };
        localStorage.setItem(SKEY('profile'), JSON.stringify(p)); localStorage.setItem(SKEY('qstats'), JSON.stringify(qs)); localStorage.setItem(SKEY('wrong'), JSON.stringify(wrong));
        return { qs: JSON.stringify(qs), wrong: JSON.stringify(wrong) };
      }, newsIds);
      await page.reload(); await ready();
      const kept = () => page.evaluate(o => JSON.stringify(Store.qs) === o.qs && JSON.stringify(Store.wrong) === o.wrong && Store.profile.stats.answered === 9, old);
      let b = await bal();
      check(`${T} 舊存檔：金幣 0、魂晶 137、作答與錯題不變`, b.gold === 0 && b.gems === 137 && await kept(), b);
      await page.click('.menu-tile[data-go="exchange"]');
      check(`${T} 0 金幣：四顆按鈕都禁用`, await page.$$eval('#goldEx button', a => a.length === 4 && a.every(x => x.disabled)));
      await page.click('.modal .close');

      // 真的走一次遠征結算
      const settle = (gold, earned) => page.evaluate(([gold, earned]) => {
        const r = Run.create({ mode: 'free', title: 'QA', subjects: [], types: ['single'] }, Object.keys(Store.Q).slice(0, 5));
        r.p.gold = gold; r.s.stats.gold = earned; r.s.phase = 'retreat'; r.save(); App.go('run', r);
      }, [gold, earned]);
      await settle(35, 0);
      await page.waitForSelector('#again'); await page.waitForTimeout(50);
      check(`${T} 開場就撤退：起始金幣不入帳`, (await bal()).gold === 0 && !await page.$('#goldBank'));
      await settle(273, 253); await page.waitForSelector('#goldBankGo'); await page.waitForTimeout(800);   // 等結算後的成就檢查跑完
      b = await bal();
      check(`${T} 結算入帳 253（扣掉起始 20）並寫入存檔`, b.gold === 253 && b.disk.gold === 253, b);
      check(`${T} 結算後單場存檔已清除`, await page.evaluate(() => Store.loadRun() === null));
      await page.evaluate(() => Store.saveRun(null));
      check(`${T} 同一場重複清檔不會重複入帳`, (await bal()).gold === 253);
      await page.locator('#goldBank').scrollIntoViewIfNeeded(); await noOverflow('結算面板');
      await page.screenshot({ path: path.join(shots, `gold-exchange-settle-${w}.png`) });
      await page.click('#goldBankGo');
      const g0 = (await bal()).gems, txt = () => page.$eval('#goldEx', e => e.innerText);
      check(`${T} 預設全部：預覽 253→3、+25`, /253\s*→\s*3\b/.test(await txt()) && new RegExp(`${g0}\\s*→\\s*${g0 + 25}\\b`).test(await txt()), await txt());
      await page.click('[data-gx="1"]'); check(`${T} 換 1 顆預覽 253→243`, /253\s*→\s*243\b/.test(await txt()));
      await noOverflow('兌換視窗'); await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, `gold-exchange-modal-${w}.png`) });
      await page.$eval('.gx-go', e => { for (let i = 0; i < 20; i++) e.click(); });
      b = await bal();
      check(`${T} 同步連點 20 下只換 1 顆`, b.gold === 243 && b.gems === g0 + 1 && b.top === b.gems, b);
      await page.waitForTimeout(600); await page.click('[data-gx="5"]'); await page.click('.gx-go');
      b = await bal(); check(`${T} 換 5 顆：剩 193 金幣`, b.gold === 193 && b.gems === g0 + 6, b);
      await page.waitForTimeout(600); await page.click('[data-gx="max"]'); await page.click('.gx-go');
      b = await bal(); check(`${T} 全部兌換：剩 3 零頭、+19 顆、寫入存檔`, b.gold === 3 && b.gems === g0 + 25 && b.disk.gold === 3 && b.disk.gems === g0 + 25, b);
      await page.waitForTimeout(600);
      check(`${T} 不足 10：按鈕全禁用並提示`, await page.$$eval('#goldEx button', a => a.every(x => x.disabled)) && /金幣不足/.test(await txt()));
      const after = b;
      await page.goto(base + '?sharedCore=' + core); await ready(); b = await bal();
      await noOverflow('營地'); check(`${T} 營地顯示剩餘金幣`, await page.$$eval('[data-gold-bal]', a => a.length === 2 && a.every(e => e.textContent === '3')));
      await page.locator('.menu-tile[data-go="exchange"]').scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(shots, `gold-exchange-hub-${w}.png`) });
      check(`${T} 重整後金幣、魂晶、作答與錯題都在`, b.gold === 3 && b.gems === after.gems && await kept(), b);

      if (w === 390) {
        const r = await page.evaluate(() => {
          const P = Store.profile, out = {}; P.gold = 100; Store.saveProfile(); const gems = P.gems;
          out.bad = [0, -1, 1.5, NaN, Infinity, '1', null, undefined, 11].every(n => !Store.exchangeGold(n).ok) && P.gold === 100 && P.gems === gems;
          const set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); };
          const f = Store.exchangeGold(2); Storage.prototype.setItem = set;
          out.quota = !f.ok && f.reason === 'save' && P.gold === 100 && P.gems === gems;
          const k = SKEY('profile'), o = JSON.parse(localStorage.getItem(k)); o.gold = 20; localStorage.setItem(k, JSON.stringify(o));   // 別的分頁剛換掉 80
          out.tab = !Store.exchangeGold(5).ok && Store.gold() === 20 && Store.exchangeGold(2).ok && Store.gold() === 0;
          out.corrupt = ['abc', -50, null, NaN, {}].every(v => { Store.profile.gold = v; return Store.gold() === 0 && Store.goldMax() === 0; });
          Store.profile.gold = 59.9; out.float = Store.goldMax() === 5 && Store.exchangeGold(5).ok && Store.profile.gold === 9;
          Store.profile.gold = 77; Store.saveProfile(); const exp = Store.exportAll(); Store.profile.gold = 0; Store.importAll(exp); out.roundtrip = Store.gold() === 77;
          const d = JSON.parse(exp); delete d.profile.gold; Store.importAll(JSON.stringify(d)); out.oldBackup = Store.gold() === 0 && Store.profile.gems === d.profile.gems;
          return out;
        });
        for (const [k, n] of [['bad', '非法數量與超額一律拒絕'], ['quota', '存檔寫不進去時整筆還原'], ['tab', '別的分頁先花掉時以最新餘額為準'], ['corrupt', '損壞的金幣欄位當 0'], ['float', '小數金幣取整，不產生浮點餘額'], ['roundtrip', '匯出／匯入保留金幣'], ['oldBackup', '舊備份沒有金幣欄位可匯入']]) check(`${T} ${n}`, r[k], r);
      }
      check(`${T} 零 JS 錯誤`, !errors.length, errors);
      await ctx.close();
    }));
    check('零本機 404', !missing.length, missing);
  } catch (e) { check('流程跑完', false, e.message); }
  finally { await browser.close(); server.close(); }
  fs.mkdirSync(path.join(root, 'docs/gold-exchange'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/gold-exchange/qa.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.checks.length - report.issues.length}/${report.checks.length} passed`);
  process.exit(report.issues.length ? 1 : 0);
})();
