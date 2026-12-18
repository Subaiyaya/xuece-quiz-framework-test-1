/* 多頁面／雲端同步的資料安全重現測試（不開瀏覽器）：
   用 Node vm 建好幾個「頁面」，共用同一份 localStorage，storage 事件由測試決定何時送達，
   載入實際的 js/store.js（App 頁另載 js/cloud.js），重現審查報告的三種情況。
   用法：node tools/final-exam-qa/sync-race-check.cjs [--rev <git commit>] [--out <json>]
   --rev：改用該 commit 的 store.js／cloud.js（拿來證明修正前會失敗）。 */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const REV = opt('--rev'), OUT = opt('--out');
const src = f => REV ? execSync(`git show ${REV}:${f}`, { cwd: ROOT, encoding: 'utf8' }) : fs.readFileSync(path.join(ROOT, f), 'utf8');
const STORE = src('js/store.js'), CLOUDJS = src('js/cloud.js');
const PID = 'demo', SK = k => `qg_${PID}_${k}`;

/* ---------- 共用 localStorage 與頁面 ---------- */
function world() {
  const m = new Map(), pages = [], queue = [];
  function emit(from, key, oldValue, newValue) { pages.forEach(p => { if (p !== from) queue.push({ to: p, key, oldValue, newValue }); }); }
  function storageFor(page) {
    return {
      getItem: k => m.has(k) ? m.get(k) : null,
      setItem(k, v) { const o = m.has(k) ? m.get(k) : null; v = String(v); m.set(k, v); emit(page, k, o, v); },
      removeItem(k) { if (!m.has(k)) return; const o = m.get(k); m.delete(k); emit(page, k, o, null); },
      clear() { m.clear(); emit(page, null, null, null); },
      key: i => [...m.keys()][i] ?? null, get length() { return m.size; }
    };
  }
  function deliver(to) {   // 把排隊中的 storage 事件送給 to（不給＝全部頁面）
    for (let i = 0; i < queue.length;) {
      const e = queue[i]; if (to && e.to !== to) { i++; continue; }
      queue.splice(i, 1);
      (e.to.win.__ls.storage || []).forEach(fn => fn({ key: e.key, oldValue: e.oldValue, newValue: e.newValue, storageArea: e.to.win.localStorage }));
    }
  }
  function page(name, { cloud = false, fetchImpl } = {}) {
    const p = { name, reloads: 0, toasts: [] };
    const listeners = {}, docListeners = {};
    const win = {
      __ls: listeners,
      addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
      removeEventListener() {}, console, Date, Math, JSON, Object, Array, Set, Map, Promise, Error, Number, String, Symbol, isNaN, parseInt, parseFloat,
      setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
      Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
      navigator: { userAgent: 'Windows' }, location: { reload() { p.reloads++; } },
      atob: s => Buffer.from(s, 'base64').toString('binary'),
      fetch: fetchImpl || (() => Promise.reject(new Error('no net'))),
      document: {
        hidden: false, body: { contains: () => false },
        getElementById: () => null, querySelector: () => null,
        addEventListener: (t, fn) => { (docListeners[t] = docListeners[t] || []).push(fn); },
        dispatchEvent: () => true
      },
      U: { toast: (m) => p.toasts.push(m), esc: s => String(s), modal: () => { throw new Error('unexpected modal'); }, confirm: async () => false },
      C: { RELICS: [], PETS: [{ id: 'socks', special: true }] },
      QB: { meta: { id: PID }, subjects: [], exams: [{ id: 'ex1', subj: 's' }], groups: {}, questions: ['qA', 'qB', 'qC', 'qD'].map(id => ({ id, exam: 'ex1', type: 'single' })) },
      CLOUD_CFG: cloud ? { url: 'https://cloud.test', key: 'anon' } : undefined
    };
    win.window = win; win.globalThis = win; win.localStorage = storageFor(p);
    win.SKEY = k => 'qg_' + PID + '_' + k;
    p.win = win;
    const ctx = vm.createContext(win);
    vm.runInContext(STORE + '\n;window.Store = Store;', ctx, { filename: 'store.js' });
    if (cloud) vm.runInContext(CLOUDJS + '\n;window.CLOUD = CLOUD;', ctx, { filename: 'cloud.js' });
    p.Store = win.Store; p.CLOUD = win.CLOUD;
    p.exp = () => JSON.parse(p.Store.exportAll());
    pages.push(p); return p;
  }
  return { m, page, deliver, queue, pages };
}
const baseSave = (extra = {}) => ({ profile: Object.assign({ gems: 50, stats: { runs: 0, wins: 0, answered: 1, correct: 1, bestFloor: 0, kills: 0, bosses: 0, gemsEarned: 0, deaths: 0 }, heroSkin: { knight: 'px_knight_m3' } }, extra), qs: { qD: { a: 1, c: 1, w: 0, last: 1, t: 1 } }, wrong: {}, favorites: { folders: [], items: {} } });
function seed(w, s = baseSave()) {
  w.m.set(SK('profile'), JSON.stringify(s.profile)); w.m.set(SK('qstats'), JSON.stringify(s.qs));
  w.m.set(SK('wrong'), JSON.stringify(s.wrong)); w.m.set(SK('favorites'), JSON.stringify(s.favorites));
}
const persisted = (w, k) => JSON.parse(w.m.get(SK(k)) || 'null');

/* ---------- 測試 ---------- */
const results = [];
function check(name, ok, info) { results.push({ name, ok: !!ok, info }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + JSON.stringify(info) : '')); }

// 1a. 兩頁都已載入；考點頁收藏＋答錯 qA，App 在事件送達前收藏＋答錯 qB
(function () {
  const w = world(); seed(w);
  const app = w.page('app'), pts = w.page('points');
  pts.Store.setFavorite('qA', true); pts.Store.record('qA', false);
  app.Store.setFavorite('qB', true); app.Store.record('qB', false);
  w.deliver();
  for (const p of [app, pts]) {
    const e = p.exp();
    check(`1a ${p.name} 匯出含兩頁的收藏`, e.favorites.items.qA && e.favorites.items.qB, Object.keys(e.favorites.items));
    check(`1a ${p.name} 匯出含兩頁的作答`, e.qs.qA && e.qs.qB && e.qs.qD, Object.keys(e.qs));
    check(`1a ${p.name} 匯出含兩頁的錯題`, e.wrong.qA && e.wrong.qB, Object.keys(e.wrong));
    check(`1a ${p.name} 總作答 = 1+2`, e.profile.stats.answered === 3, e.profile.stats.answered);
  }
  const pq = persisted(w, 'qstats'), pf = persisted(w, 'favorites'), pw = persisted(w, 'wrong'), pp = persisted(w, 'profile');
  check('1a 存檔含 qA、qB 作答／收藏／錯題', pq.qA && pq.qB && pf.items.qA && pf.items.qB && pw.qA && pw.qB);
  check('1a 存檔總作答 = 3', pp.stats.answered === 3, pp.stats.answered);
})();

// 1b. 事件送達後 App 才作答／改錯題本／建資料夾（一般情況）也不互蓋
(function () {
  const w = world(); seed(w);
  const app = w.page('app'), pts = w.page('points');
  pts.Store.setFavorite('qA', true); pts.Store.record('qA', true);
  w.deliver();
  app.Store.setWrongbook('qB', true); app.Store.createFavoriteFolder('期末');
  pts.Store.setWrongbook('qC', true);
  app.Store.record('qC', false);
  w.deliver();
  const e = app.exp(), pw = persisted(w, 'wrong'), pf = persisted(w, 'favorites');
  check('1b 錯題本含 qB（App 手動）與 qC', pw.qB && pw.qC && pw.qC.n === 1, Object.keys(pw));
  check('1b 收藏 qA 仍在且資料夾已建', pf.items.qA && pf.folders.length === 1);
  check('1b App 匯出總作答 = 3', e.profile.stats.answered === 3, e.profile.stats.answered);
})();

// 2. 雲端：App 按同步，查詢雲端回應延後期間考點頁寫入；之後不能無備份地清掉
for (const delivered of [true, false]) (function () {
  const w = world(); seed(w);
  let releaseHead; const headGate = new Promise(r => { releaseHead = r; });
  let heads = 0;
  const cloudRow = { rev: 2, device: '其他裝置', updated_at: new Date(Date.now() + 3600e3).toISOString(),
    data: Object.assign(baseSave(), { qs: { qD: { a: 1, c: 1, w: 0, last: 1, t: 1 }, qB: { a: 4, c: 4, w: 0, last: 1, t: 2 } }, profile: Object.assign(baseSave().profile, { stats: Object.assign(baseSave().profile.stats, { answered: 5 }) }) }) };
  const fetchImpl = async (url) => {
    let body;
    if (url.includes('select=rev,device,updated_at,data')) body = [cloudRow];
    else if (url.includes('select=rev,device,updated_at')) { heads++; if (heads === 1) await headGate; body = [{ rev: 2, device: cloudRow.device, updated_at: cloudRow.updated_at }]; }
    else body = [];
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  };
  const app = w.page('app', { cloud: true, fetchImpl });
  const pts = w.page('points');
  // App 已和雲端同步（rev 1、目前快照）
  const o = JSON.parse(app.Store.exportAll()); delete o.at; const s = JSON.stringify(o);
  let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  const hash = (h >>> 0).toString(36) + '.' + s.length;
  w.m.set(SK('cloud'), JSON.stringify({ sess: { at: 't', rt: 'r', exp: Date.now() / 1000 + 9999, uid: 'u', email: 'x@y' }, rev: 1, hash, seenHash: hash, localAt: Date.now() - 1000 }));
  // 重新載入 App 讓 cloud.js 讀到 M
  w.pages.splice(w.pages.indexOf(app), 1);
  const app2 = w.page('app', { cloud: true, fetchImpl });
  const p = app2.CLOUD.sync('manual');
  return (async () => {
    await new Promise(r => setImmediate(r));
    pts.Store.setFavorite('qC', true); pts.Store.record('qC', false);
    if (delivered) w.deliver(app2);
    releaseHead(); await p;
    const local = { qs: persisted(w, 'qstats'), fav: persisted(w, 'favorites'), wrong: persisted(w, 'wrong') };
    const keptLocal = local.qs && local.qs.qC && local.fav && local.fav.items.qC && local.wrong && local.wrong.qC;
    const bak = JSON.parse(w.m.get(SK('cloud-bak')) || '[]');
    const inBak = bak.some(b => { const d = JSON.parse(b.data); return d.qs && d.qs.qC && d.favorites && d.favorites.items.qC && d.wrong && d.wrong.qC; });
    check(`2 雲端回應延後期間寫入（storage 事件${delivered ? '已' : '未'}送達）：收藏／作答／錯題留在本機或已備份`, keptLocal || inBak, { keptLocal: !!keptLocal, inBak, reloads: app2.reloads, toasts: app2.toasts });
  })();
})().then ? null : null;

// 3a. 另一頁重置全部進度：本頁不復活舊統計／魂晶
(function () {
  const w = world(); seed(w);
  const a = w.page('a'), b = w.page('b');
  // a 執行重置（resetAll 會刪鍵並重新整理）
  a.Store.resetAll();
  w.deliver(b);
  let e = b.exp();
  check('3a 收到重置後個人作答統計歸零', e.profile.stats.answered === 0 && e.profile.gems === 0, { answered: e.profile.stats.answered, gems: e.profile.gems });
  b.Store.record('qA', true);
  const pp = persisted(w, 'profile'), pq = persisted(w, 'qstats');
  check('3a 再答一題後存檔魂晶不回到 50、總作答 = 1', pp.gems === 0 && pp.stats.answered === 1 && Object.keys(pq).length === 1, { gems: pp.gems, answered: pp.stats.answered, qs: Object.keys(pq) });
})();

// 3b. 另一頁匯入缺少 heroSkin 的舊備份：本頁移除該欄位，下次存檔不寫回
(function () {
  const w = world(); seed(w);
  const a = w.page('a'), b = w.page('b');
  const old = baseSave(); delete old.profile.heroSkin; old.profile.gems = 7;
  a.Store.importAll(JSON.stringify(old));
  w.deliver(b);
  let e = b.exp();
  check('3b 匯入舊備份後本頁不再匯出舊造型', !('heroSkin' in e.profile) && e.profile.gems === 7, { heroSkin: e.profile.heroSkin, gems: e.profile.gems });
  b.Store.saveProfile();
  check('3b 本頁存檔不寫回 heroSkin', !('heroSkin' in persisted(w, 'profile')));
})();

// 3c. 未送達事件就匯出：也讀到最新（另一頁的匯入）
(function () {
  const w = world(); seed(w);
  const a = w.page('a'), b = w.page('b');
  const old = baseSave(); delete old.profile.heroSkin; old.qs = {};
  a.Store.importAll(JSON.stringify(old));
  const e = b.exp();
  check('3c 事件未送達時匯出也是新版本', !('heroSkin' in e.profile) && !e.qs.qD);
})();

// 4. 首次登入已有雲端存檔的帳號，本機只有收藏／收藏資料夾／手動錯題：不能當空白存檔直接被雲端覆蓋，要先詢問並備份
for (const kind of ['收藏', '收藏資料夾', '手動錯題']) (async function () {
  const w = world();
  const empty = { profile: { gems: 0, stats: { runs: 0, wins: 0, answered: 0, correct: 0, bestFloor: 0, kills: 0, bosses: 0, gemsEarned: 0, deaths: 0 } }, qs: {}, wrong: {}, favorites: { folders: [], items: {} } };
  seed(w, empty);
  const cloudRow = { rev: 3, device: '其他裝置', updated_at: new Date().toISOString(),
    data: Object.assign(baseSave(), { qs: { qD: { a: 2, c: 2, w: 0, last: 1, t: 1 } }, profile: Object.assign(baseSave().profile, { stats: Object.assign(baseSave().profile.stats, { answered: 2 }) }) }) };
  const fetchImpl = async (url) => {
    const body = url.includes('select=rev,device,updated_at') ? [cloudRow] : [];
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  };
  w.m.set(SK('cloud'), JSON.stringify({ sess: { at: 't', rt: 'r', exp: Date.now() / 1000 + 9999, uid: 'u', email: 'x@y' } }));   // 已登入、這台還沒同步過（rev 未知）
  const app = w.page('app', { cloud: true, fetchImpl });
  if (kind === '收藏') app.Store.setFavorite('qA', true);
  else if (kind === '收藏資料夾') app.Store.createFavoriteFolder('期末');
  else app.Store.setWrongbook('qB', true);
  const asked = [];
  app.win.U.modal = o => { asked.push(o.title); o.buttons[1].onClick(); };   // 詢問時選「用雲端的進度」
  await app.CLOUD.sync('manual');
  const bak = JSON.parse(w.m.get(SK('cloud-bak')) || '[]');
  const inBak = bak.some(b => { const d = JSON.parse(b.data); return kind === '收藏' ? d.favorites.items.qA : kind === '收藏資料夾' ? d.favorites.folders.length === 1 : d.wrong.qB && d.wrong.qB.manual; });
  check(`4 首次登入、本機只有${kind}：先詢問`, asked.length === 1, asked);
  check(`4 首次登入、本機只有${kind}：被雲端取代前已備份`, inBak, { backups: bak.length, reloads: app.reloads });
})();

setTimeout(() => {
  const fail = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - fail}/${results.length} 通過${REV ? `（版本 ${REV}）` : ''}`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ rev: REV || 'working tree', pass: results.length - fail, fail, results }, null, 1));
  process.exitCode = fail ? 1 : 0;
}, 300);
