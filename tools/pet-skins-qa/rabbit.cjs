// Rabbit pets (2026-12-13): 10 rabbit looks + special pet 白襪子. Disposable Edge contexts, file://, 1100px and 390px, muted.
// Checks: frames load, fresh-save starter picker, old save gets 白襪子 without losing anything, news, pet house order/gallery,
// unlock + try-on + buy + wear + switch, camp/battle display, fixed name, import of an old backup, console/page errors.
// Run: NODE_PATH=E:\NEWTEST\skull-atlas-3d\node_modules node tools/pet-skins-qa/rabbit.cjs [screenshotDir]
const { chromium } = require('playwright');
const path = require('path'), url = require('url'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.argv[2] || path.join(ROOT, 'output', 'playwright', 'rabbit');
fs.mkdirSync(SHOTS, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'pets', 'manifest.json'), 'utf8'));
const results = [], errors = [];
const ok = (name, pass, info) => { results.push({ name, pass: !!pass, info }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass || !info ? '' : ' ' + JSON.stringify(info).slice(0, 400))); };
const INDEX = url.pathToFileURL(path.join(ROOT, 'index.html')).href;

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] });
  for (const width of [1100, 390]) {
    const tag = `[${width}]`, sfx = width === 390 ? '-390' : '';
    const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, hasTouch: width === 390 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(tag + ' pageerror ' + String(e)));
    // The only tolerated error: on file:// the page probes the local Peglin launcher (127.0.0.1:18769), refused when it is not
    // running. Same on main before this change (see CLAUDE.md 彈珠刷題). Everything else counts.
    page.on('console', m => { if (m.type() === 'error' && !/127\.0\.0\.1:18769/.test((m.location() || {}).url || '')) errors.push(tag + ' console ' + m.text() + ' @ ' + ((m.location() || {}).url || '')); });
    const boot = async () => {
      await page.goto(INDEX);
      await page.waitForFunction(() => typeof App !== 'undefined' && typeof Store !== 'undefined' && typeof PetArt !== 'undefined');
      await page.evaluate(() => { if (window.SFX) SFX.play = () => {}; if (window.BGM) BGM.play = () => {}; });
      await page.waitForTimeout(300);
    };
    const shot = async (name, sel) => { const f = path.join(SHOTS, name + sfx + '.png'); if (sel) { await page.waitForTimeout(600); await page.locator(sel).first().screenshot({ path: f }); } else await page.screenshot({ path: f, fullPage: false }); return f; };

    // 1. fresh save: the starter picker shows 白襪子 first
    await boot();
    const backup = await page.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
    const starter = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#stp .pet-pick')];
      return { ids: cards.map(c => c.dataset.id), tag: !!cards[0]?.querySelector('.pet-special-tag'), owned: !!Store.profile.pets.socks };
    });
    ok(`${tag} fresh save: starter picker lists 白襪子 first with the special tag; it is already owned`, starter.ids[0] === 'socks' && starter.tag && starter.owned && starter.ids.includes('cat'), starter);
    await page.evaluate(() => document.querySelector('#stp .pet-pick[data-id="socks"]').click());
    const lock = await page.evaluate(() => ({ v: document.querySelector('#stn').value, dis: document.querySelector('#stn').disabled }));
    ok(`${tag} picking 白襪子 fixes the name field`, lock.v === '白襪子' && lock.dis, lock);
    await shot('starter-picker', '.modal');
    await page.evaluate(() => document.querySelector('#stn').removeAttribute('disabled'));
    await page.fill('#stn', '亂改');
    await page.evaluate(() => [...document.querySelectorAll('#modalRoot button')].find(b => b.textContent.includes('就決定是你了')).click());
    await page.waitForTimeout(1200);
    const st = await page.evaluate(() => ({ active: Store.profile.activePet, name: Store.petName('socks'), news: (document.querySelector('#modalRoot .modal h2, #modalRoot .modal .m-title') || {}).textContent || document.querySelector('#modalRoot')?.textContent.slice(0, 40) }));
    ok(`${tag} starting with 白襪子 keeps the fixed name`, st.active === 'socks' && st.name === '白襪子', st);
    ok(`${tag} first camp visit shows the rabbit news first`, /兔子夥伴登場/.test(st.news || ''), st);
    const newsImgs = await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll('#modalRoot img')];
      await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      return { n: imgs.length, broken: imgs.filter(i => !i.naturalWidth).map(i => i.src) };
    });
    ok(`${tag} news shows 白襪子 and the 10 rabbit looks (all images load)`, newsImgs.n >= 11 && !newsImgs.broken.length, newsImgs);
    await shot('news', '.modal');

    // 2. every rabbit frame loads
    if (width === 1100) {
      const bad = await page.evaluate(async m => {
        const dirs = ['assets/pets/rabbit/white/', 'assets/pets/rabbit/socks/'].concat(m.pets.rabbit.map(s => s.img)), miss = [];
        for (const d of dirs) for (const pose of m.poses) {
          const okk = await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth === 240); i.onerror = () => r(false); i.src = d + pose + '.png'; });
          if (!okk) miss.push(d + pose);
        }
        return { n: dirs.length, miss };
      }, manifest);
      ok(`${tag} all ${bad.n} rabbits x 6 poses load at 240px`, bad.n === 11 && !bad.miss.length, bad);
      ok(`${tag} 9 rabbit skins registered with price and folder; 3 lops`, await page.evaluate(m => m.pets.rabbit.length === 9 && m.pets.rabbit.every(s => (C.PET_SKINS.rabbit || []).some(x => x.id === s.id && x.img === s.img && x.cost === s.cost)), manifest));
    }

    // 3. old save (before rabbits): nothing lost, 白襪子 added, active pet kept
    await page.evaluate(() => {
      const old = { gems: 1000, starterPicked: true, pets: { cat: { lv: 3, xp: 2 }, fox: { lv: 1, xp: 0 } }, activePet: 'cat', petNames: { cat: '小黑' },
        petSkin: { cat: 'art_moon' }, ownedSkins: ['cat:art_moon'], petAcc: {}, ownedAcc: [], newsSeen: ['decor-shop-2026-10-31', 'ai-tutor-2026-11-01'], stats: { runs: 5 } };
      const k = Object.keys(localStorage).find(k => /profile$/.test(k)) || 'qg_profile';
      localStorage.setItem(k, JSON.stringify(old));
    });
    await boot();
    const old = await page.evaluate(() => { const p = Store.profile; return { cat: p.pets.cat, socks: p.pets.socks, active: p.activePet, name: Store.petName('cat'), skin: p.petSkin.cat, gems: p.gems, runs: p.stats.runs, news: document.querySelector('#modalRoot')?.textContent.includes('兔子夥伴登場') }; });
    ok(`${tag} old save loads: pets/skin/name/gems kept, 白襪子 granted, active pet unchanged`, old.cat.lv === 3 && old.socks && old.active === 'cat' && old.name === '小黑' && old.skin === 'art_moon' && old.gems === 1000 && old.runs === 5, old);
    ok(`${tag} old save sees the rabbit news once`, old.news, old);
    await shot('camp-old-save');
    await page.evaluate(() => U.clearModals());

    // 4. pet house: 白襪子 first, rabbit card with a 10-look gallery
    await page.evaluate(() => App.go('pets'));
    await page.waitForTimeout(300);
    const house = await page.evaluate(async () => {
      const cards = [...document.querySelectorAll('#pl .pet-card')];
      const rab = cards.find(c => c.textContent.includes('小兔子'));
      const imgs = rab ? [...rab.querySelectorAll('.pet-gal img')] : [];
      await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      return { first: cards[0]?.textContent.includes('白襪子'), firstTag: !!cards[0]?.querySelector('.pet-special-tag'), socksStyleBtn: [...cards[0].querySelectorAll('button')].some(b => b.textContent.trim() === '造型'),
        gal: imgs.length, broken: imgs.filter(i => !i.naturalWidth).length, names: imgs.map(i => i.alt), hs: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    ok(`${tag} pet house: 白襪子 first with special tag and no style button`, house.first && house.firstTag && !house.socksStyleBtn, house);
    ok(`${tag} rabbit card shows all 10 looks (images load)`, house.gal === 10 && house.broken === 0, house);
    ok(`${tag} pet house has no horizontal scroll`, !house.hs, house);
    await shot('pet-house-top');
    await page.locator('#pl .pet-card', { hasText: '小兔子' }).scrollIntoViewIfNeeded();
    await shot('pet-house-rabbit-card', '#pl .pet-card:has-text("小兔子")');

    // 5. unlock rabbit (120), open a look from the gallery, try on, buy, wear, switch to it
    const g0 = await page.evaluate(() => Store.profile.gems);
    await page.locator('#pl .pet-card', { hasText: '小兔子' }).locator('button', { hasText: '解鎖' }).click();
    await page.waitForTimeout(200);
    const unl = await page.evaluate(() => ({ own: !!Store.profile.pets.rabbit, gems: Store.profile.gems }));
    ok(`${tag} unlocking the rabbit costs 120`, unl.own && g0 - unl.gems === 120, { g0, unl });
    const spotted = manifest.pets.rabbit.find(s => s.id === 'art_spotted');
    await page.locator('#pl .pet-card', { hasText: '小兔子' }).locator('.pet-gal-b[data-skin="art_spotted"]').click();
    await page.waitForSelector('#fit');
    const tryOn = await page.evaluate(() => ({ fit: document.querySelector('#fit img').getAttribute('src'), buy: (document.querySelector('#buy') || {}).textContent || '', arts: document.querySelectorAll('#sksArt .style-opt').length, mhs: [...document.querySelectorAll('.modal')].some(m => m.scrollWidth > m.clientWidth + 1) }));
    ok(`${tag} gallery opens the wardrobe trying that look (9 drawn looks listed)`, tryOn.fit.startsWith(spotted.img) && tryOn.buy.includes(String(spotted.cost)) && tryOn.arts === 9 && !tryOn.mhs, tryOn);
    await shot('wardrobe-try', '.modal');
    const g1 = await page.evaluate(() => Store.profile.gems);
    await page.click('#buy');
    const bought = await page.evaluate(() => ({ gems: Store.profile.gems, owned: Store.profile.ownedSkins.includes('rabbit:art_spotted'), wear: Store.profile.petSkin.rabbit }));
    ok(`${tag} buying 乳牛斑 deducts ${spotted.cost} and wears it`, g1 - bought.gems === spotted.cost && bought.owned && bought.wear === 'art_spotted', bought);
    // switch between owned looks: back to 原色 (free) then to 乳牛斑 again
    await page.evaluate(() => [...document.querySelectorAll('#sks .style-opt')].find(b => b.textContent.includes('原色')).click());
    await page.click('#wear');
    const back = await page.evaluate(() => Store.profile.petSkin.rabbit);
    await page.evaluate(() => [...document.querySelectorAll('#sksArt .style-opt')].find(b => b.textContent.includes('乳牛斑')).click());
    await page.click('#wear');
    ok(`${tag} switching looks: 原色 then 乳牛斑 again without paying`, back === '' && await page.evaluate(g => Store.profile.petSkin.rabbit === 'art_spotted' && Store.profile.gems === g, bought.gems), back);
    await page.evaluate(() => U.clearModals());
    await page.evaluate(() => App.go('pets'));
    await page.locator('#pl .pet-card', { hasText: '小兔子' }).locator('button', { hasText: '出戰' }).click();
    ok(`${tag} rabbit set as active pet`, await page.evaluate(() => Store.profile.activePet === 'rabbit'));

    // 6. camp + battle show the worn rabbit look
    await boot();
    await page.evaluate(() => U.clearModals());
    const camp = await page.evaluate(() => (document.querySelector('#cPet img') || {}).getAttribute?.('src'));
    ok(`${tag} camp shows the rabbit in its 乳牛斑 look`, (camp || '').startsWith(spotted.img), camp);
    await shot('camp-rabbit', '#camp');
    const battle = async (name) => {
      await page.evaluate(() => {
        const q = Object.values(Store.Q).find(q => q.type === 'single' && q.key?.length === 1);
        const run = Run.create({ mode: 'free', cls: Store.profile.activeClass, types: ['single'], subjects: [q.subj], count: 3 }, [q.id, q.id, q.id]);
        App.go('run', run); run.s.mon.hp = 9999; run.s.mon.maxHp = 9999;
      });
      await page.waitForSelector('#stage');
      if (await page.locator('#modalRoot .modal-bg').count()) { const b = page.getByRole('button', { name: '迎戰！', exact: true }); if (await b.count()) await b.click(); }
      await page.waitForTimeout(500);
      const src = await page.evaluate(() => [...document.querySelectorAll('#stage img')].map(i => i.getAttribute('src')).find(s => /assets\/pets\//.test(s)) || '');
      await shot(name, '#stage');
      await page.evaluate(() => { Store.saveRun && Store.saveRun(null); });
      return src;
    };
    const b1 = await battle('battle-rabbit');
    ok(`${tag} battle stage shows the rabbit look`, b1.startsWith(spotted.img), b1);

    // 7. 白襪子: switch, camp, battle, wardrobe has no rename, fixed name ignores stored names
    await page.evaluate(() => { Store.profile.activePet = 'socks'; Store.profile.petNames.socks = '別的名字'; Store.saveProfile(); });
    await boot();
    await page.evaluate(() => U.clearModals());
    const sc = await page.evaluate(() => ({ src: (document.querySelector('#cPet img') || {}).getAttribute?.('src'), name: Store.petName('socks'), info: document.querySelector('.camp-wrap')?.textContent.includes('白襪子') }));
    ok(`${tag} camp shows 白襪子 with its fixed name`, (sc.src || '').startsWith('assets/pets/rabbit/socks/') && sc.name === '白襪子', sc);
    await shot('camp-socks', '#camp');
    const b2 = await battle('battle-socks');
    ok(`${tag} battle stage shows 白襪子`, b2.startsWith('assets/pets/rabbit/socks/'), b2);
    await page.evaluate(() => App.go('pets'));
    await page.waitForTimeout(200);
    await shot('pet-house-socks', '#pl .pet-card.pet-special');

    // 8. importing an old backup (no 白襪子) grants it again
    const imp = await page.evaluate(() => {
      const d = JSON.parse(Store.exportAll()); delete d.profile.pets.socks; d.profile.activePet = 'cat'; Store.importAll(JSON.stringify(d));
      return { socks: !!Store.profile.pets.socks, active: Store.profile.activePet };
    });
    ok(`${tag} importing a backup without 白襪子 grants it, keeps the active pet`, imp.socks && imp.active === 'cat', imp);

    await page.evaluate(b => { localStorage.clear(); Object.entries(JSON.parse(b)).forEach(([k, v]) => localStorage.setItem(k, v)); }, backup);
    await ctx.close();
  }
  await browser.close();
  ok('no page or console errors', errors.length === 0, errors);
  const out = path.join(ROOT, 'docs', 'pet-skins', 'rabbit-qa.json');
  fs.writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), pass: results.filter(r => r.pass).length, total: results.length, results, errors, shots: SHOTS }, null, 1));
  console.log(`${results.filter(r => r.pass).length}/${results.length} passed -> ${out}`);
  process.exit(results.every(r => r.pass) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
