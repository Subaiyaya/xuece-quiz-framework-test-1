/* 雲端同步：信箱驗證碼登入（Supabase Auth）＋存檔同步（Supabase 資料表 saves）。
 * - 不用 SDK，直接 fetch REST API，file:// 也能用；沒有設定或沒登入時完全不影響遊戲。
 * - 同步內容＝Store.exportAll()（設定頁「匯出存檔」的同一份）；導入素材（IndexedDB）不同步。
 * - 版本控制：雲端每次寫入 rev+1，寫入時帶「我上次看到的 rev」，被別台搶先就重新比對，不會盲蓋。
 * - 衝突（兩邊都改過）：進度多的一方為準；進度一樣才看修改時間；進度少的一方要蓋掉進度多的一方時一律詢問。
 *   沒用到的那份存進本機備份（最多 10 份、進度最多的一份固定保留，可在面板還原）。
 * 設定步驟：docs/雲端同步設定.md */
const CLOUD = (() => {
  const PROJECT = (window.QB && QB.meta && QB.meta.id) || 'default';
  const MK = SKEY('cloud'), BK = SKEY('cloud-bak'), CK = 'qg_cloudcfg', DK = 'qg_cloud_device';
  const TICK = 30000;
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let M = rd(MK, {});                         // { sess, rev, hash, seenHash, localAt, lastActive, lastSync, apply }
  const saveM = () => wr(MK, M);
  let busy = false, err = '', panelEl = null;

  /* ---------- 設定與裝置 ---------- */
  function cfg() {
    const f = window.CLOUD_CFG || {};
    if (f.url && f.key) return { url: f.url.replace(/\/+$/, ''), key: f.key, file: true };
    const s = rd(CK, null);
    return s && s.url && s.key ? { url: s.url.replace(/\/+$/, ''), key: s.key, file: false } : null;
  }
  function device() {
    let d = rd(DK, null);
    if (!d) {
      const ua = navigator.userAgent;
      const kind = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : '裝置';
      d = { name: kind + '-' + Math.random().toString(36).slice(2, 6) }; wr(DK, d);
    }
    return d.name;
  }

  /* ---------- REST ---------- */
  async function api(path, opt = {}) {
    const c = cfg(); if (!c) throw new Error('尚未設定雲端專案');
    const headers = { apikey: c.key, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (opt.token || c.key) };
    if (opt.prefer) headers.Prefer = opt.prefer;
    const body = opt.body === undefined ? undefined : JSON.stringify(opt.body);
    let r;
    try { r = await fetch(c.url + path, { method: opt.method || 'GET', headers, body, keepalive: !!(opt.keepalive && body && body.length < 60000) }); }
    catch (e) { throw Object.assign(new Error('連不上雲端（請確認網路）'), { net: true }); }
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) {
      const m = (j && (j.msg || j.message || j.error_description || j.error)) || ('HTTP ' + r.status);
      throw Object.assign(new Error(m), { status: r.status, code: j && (j.code || j.error_code) });
    }
    return j;
  }
  function setSess(j) {
    M.sess = { at: j.access_token, rt: j.refresh_token, exp: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)), uid: j.user.id, email: j.user.email };
    saveM();
    document.dispatchEvent?.(new Event('cloud-session'));
  }
  async function token() {
    if (!M.sess) throw new Error('尚未登入');
    if (M.sess.exp - 60 > Date.now() / 1000) return M.sess.at;
    try { setSess(await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: M.sess.rt } })); }
    catch (e) { if (!e.net) { M.sess = null; saveM(); document.dispatchEvent?.(new Event('cloud-session')); status(); throw new Error('登入已過期，請重新登入'); } throw e; }
    return M.sess.at;
  }
  // 私密課只沿用現有登入。不要另存權杖，也不要為讀課程競爭更新同步用的 session。
  function readerUntil() {
    const s = M.sess, saved = rd(MK, {})?.sess;
    if (!s?.at || !s.uid || saved?.uid !== s.uid || saved.at !== s.at) return 0;
    return Number.isFinite(s.exp) && s.exp * 1000 > Date.now() ? s.exp * 1000 : 0;
  }
  async function readLesson(kind, signal, image) {
    const c = cfg(), s = M.sess;
    if (!readerUntil() || !c?.file || !c.key.startsWith('sb_publishable_') || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.url)) throw Error();
    let path;
    if (kind === 'title') path = '/rest/v1/lesson_vault_f7c2?select=title:payload->>title,subject:payload->>subject&id=eq.1';
    else if (kind === 'body') path = '/rest/v1/lesson_vault_f7c2?select=payload&id=eq.1';
    else if (kind === 'image' && typeof image === 'string' && /^[a-z0-9_-]{1,80}\.(jpg|png|webp)$/.test(image))
      path = '/storage/v1/object/authenticated/lesson-vault-f7c2/' + image;
    else throw Error();
    const response = await fetch(c.url + path, {
      headers: { apikey: c.key, Authorization: 'Bearer ' + s.at },
      cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal
    });
    if (!response.ok) throw Error();
    const data = kind === 'image' ? await response.blob() : await response.json();
    if (signal.aborted || s !== M.sess || !readerUntil()) throw Error();
    if (kind === 'image') {
      if (!/^image\/(jpeg|png|webp)$/.test(data.type) || !data.size) throw Error();
      return data;
    }
    if (!Array.isArray(data) || data.length !== 1) throw Error();
    return kind === 'title' ? data[0] : data[0].payload;
  }

  const rowQ = () => `/rest/v1/saves?user_id=eq.${M.sess.uid}&project=eq.${encodeURIComponent(PROJECT)}`;
  async function head() { const a = await api(rowQ() + '&select=rev,device,updated_at', { token: await token() }); return a && a[0] || null; }
  async function full() { const a = await api(rowQ() + '&select=rev,device,updated_at,data', { token: await token() }); return a && a[0] || null; }

  /* ---------- 哥布林彈珠存檔（js/peglin.js 網頁版）：同一張 saves 表另一筆 project＝<題庫 id>:peglin；
     只在開遊戲時讀一次、玩的時候有變動才寫，不跟著每 30 秒的進度同步。較晚寫入的蓋過較早的。 */
  const pgQ = () => `/rest/v1/saves?user_id=eq.${M.sess.uid}&project=eq.${encodeURIComponent(PROJECT + ':peglin')}`;
  async function peglinGet() {
    if (!cfg() || !M.sess) return null;
    const a = await api(pgQ() + '&select=rev,device,updated_at,data', { token: await token() }); return a && a[0] || null;
  }
  async function peglinPut(data, rev, keepalive) {
    if (!cfg() || !M.sess) return null;
    const tk = await token(), body = { rev: (rev || 0) + 1, data, device: device(), updated_at: new Date().toISOString() };
    if (rev == null) {
      try { const r = await api('/rest/v1/saves', { method: 'POST', token: tk, prefer: 'return=representation', body: Object.assign({ user_id: M.sess.uid, project: PROJECT + ':peglin' }, body), keepalive }); if (r && r[0]) return r[0]; }
      catch (e) { if (e.status !== 409) throw e; }   // 別台已經建過這一筆：改成更新
    }
    const r = await api(pgQ(), { method: 'PATCH', token: tk, prefer: 'return=representation', body, keepalive }); return r && r[0] || null;
  }

  /* ---------- 本機狀態 ---------- */
  function snap() {
    const o = JSON.parse(Store.exportAll()); delete o.at;
    const s = JSON.stringify(o);
    let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return { obj: o, hash: (h >>> 0).toString(36) + '.' + s.length };
  }
  /* 偵測本機改動時間（用來判斷衝突時誰比較新） */
  function touch(cur) {
    if (cur.hash !== M.seenHash) { M.seenHash = cur.hash; M.localAt = Date.now(); }
    M.lastActive = Date.now(); saveM();
  }
  function hasProgress() {
    let les = 0; try { les = Object.keys((LEARN_UI.exportData() || {}).les || {}).length; } catch (e) {}
    // 只有收藏（含收藏資料夾）或錯題本（含手動加入）也算有進度，不能被當成空白存檔直接用雲端覆蓋
    const fav = Store.favorites || {};
    return Object.keys(Store.qs || {}).length > 0 || les > 0
      || Object.keys(fav.items || {}).length > 0 || (fav.folders || []).length > 0
      || Object.keys(Store.wrong || {}).length > 0;
  }

  /* ---------- 進度量（衝突時用它判斷新舊，不只看存檔時間） ----------
     作答次數、題數、帳號總經驗、完成課數；存檔物件可能來自舊版，缺欄位一律當 0。 */
  const accNeed = lv => (window.Store && Store.accNeed) ? Store.accNeed(lv) : Math.round(120 * Math.pow(lv, 1.35));
  function progress(o) {
    o = o || {};
    const qs = o.qs || {}, pf = o.profile || {}, les = ((o.learn || {}).les) || {};
    let ans = 0; for (const k in qs) ans += +(qs[k] && qs[k].a) || 0;
    ans = Math.max(ans, +((pf.stats || {}).answered) || 0);
    const lv = Math.max(1, +pf.accLv || 1); let xp = +pf.accXp || 0;
    for (let i = 1; i < lv; i++) xp += accNeed(i);
    let done = 0; for (const k in les) if (les[k] && les[k].done) done++;
    return { ans, q: Object.keys(qs).length, xp, lv, les: done };
  }
  const DIMS = ['ans', 'q', 'xp', 'les'];
  /* 1＝a 比 b 多（每項 ≥ 且至少一項 >）、-1＝a 比 b 少、0＝完全相同、NaN＝各有多有少 */
  function cmpProgress(a, b) {
    let more = false, less = false;
    DIMS.forEach(k => { if (a[k] > b[k]) more = true; else if (a[k] < b[k]) less = true; });
    return more && less ? NaN : more ? 1 : less ? -1 : 0;
  }
  const isEmpty = p => DIMS.every(k => !p[k]) && p.lv <= 1;
  const desc = p => `Lv ${p.lv}・經驗 ${p.xp.toLocaleString()}・題數 ${p.q.toLocaleString()}（作答 ${p.ans.toLocaleString()} 次）・完成 ${p.les} 課`;
  /* 比較雙方的說明表（衝突詢問用） */
  function cmpHTML(lp, cp, la, ca) {
    const n = 'style="padding:3px 4px;white-space:nowrap"';
    const row = (name, p, at) => `<tr style="border-top:1px solid rgba(255,255,255,.15)"><td style="padding:3px 4px;text-align:left"><b>${name}</b>${at ? '<br><span class="dim">' + U.esc(at) + '</span>' : ''}</td><td ${n}>Lv ${p.lv}</td><td ${n}>${p.xp.toLocaleString()}</td><td ${n}>${p.q.toLocaleString()}</td><td ${n}>${p.ans.toLocaleString()}</td><td ${n}>${p.les}</td></tr>`;
    return `<table class="small-t" style="width:100%;border-collapse:collapse;text-align:center;margin:6px 0"><tr class="dim"><td></td><td ${n}>等級</td><td ${n}>經驗</td><td ${n}>題數</td><td ${n}>作答</td><td ${n}>完成課</td></tr>${row('這台裝置', lp, la)}${row('雲端', cp, ca)}</table>`;
  }

  /* 衝突備份：最多 10 份；進度最多的一份固定保留，不會被後來的備份（包括「還原前的進度」）擠掉；
     內容完全相同的備份不重複存（重複還原不會洗掉其他備份）。 */
  const BMAX = 10;
  function bakHash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + '.' + s.length; }
  function bakProg(b) { if (!b.p) { try { b.p = progress(JSON.parse(b.data)); } catch (e) { b.p = progress({}); } } return b.p; }
  function bestIdx(list) {
    let bi = -1;
    list.forEach((b, i) => { if (bi < 0) { bi = i; return; } const c = cmpProgress(bakProg(b), bakProg(list[bi])); if (c === 1 || (c !== c && bakProg(b).ans > bakProg(list[bi]).ans)) bi = i; });
    return bi;
  }
  function backup(from, obj, at) {
    let list = rd(BK, []);
    const data = typeof obj === 'string' ? obj : JSON.stringify(obj), hash = bakHash(data);
    const dup = list.findIndex(b => (b.h || bakHash(b.data)) === hash);
    if (dup >= 0) list.splice(dup, 1);
    list.unshift({ from, at: at || new Date().toISOString(), saved: new Date().toISOString(), data, h: hash, p: progress(JSON.parse(data)) });
    const trim = () => {                                       // 丟最舊的；剛加入的這份（第 0 份）與進度最多的那份不丟
      const keep = bestIdx(list);
      for (let i = list.length - 1; i >= 1; i--) if (i !== keep) { list.splice(i, 1); return true; }
      return false;
    };
    while (list.length > BMAX && trim());
    while (!wr(BK, list)) if (!trim()) return false;           // 空間不夠就再丟最舊的；還是存不下就回報失敗
    return true;
  }
  /* 要蓋掉一份進度之前先備份；備份存不下就停止同步，不冒險蓋掉 */
  function mustBackup(from, obj, at) {
    if (!backup(from, obj, at)) throw Object.assign(new Error('這台裝置的儲存空間不足，無法先備份要被取代的進度，已暫停同步（請先匯出存檔）'), { loud: true });
  }

  /* ---------- 上傳／套用 ---------- */
  async function push(cur, keepalive) {
    const tk = await token(), now = new Date().toISOString(), dev = device();
    let row;
    if (M.rev == null) {
      try { row = await api('/rest/v1/saves', { method: 'POST', token: tk, prefer: 'return=representation', body: { user_id: M.sess.uid, project: PROJECT, rev: 1, data: cur.obj, device: dev, updated_at: now }, keepalive }); }
      catch (e) { if (e.status === 409) return false; throw e; }
    } else {
      row = await api(rowQ() + '&rev=eq.' + M.rev, { method: 'PATCH', token: tk, prefer: 'return=representation', body: { rev: M.rev + 1, data: cur.obj, device: dev, updated_at: now }, keepalive });
    }
    if (!row || !row.length) return false;            // 被別台搶先寫入
    M.rev = row[0].rev; M.hash = cur.hash; M.lastSync = Date.now(); saveM();
    return true;
  }
  function apply(row) {
    Store.importAll(JSON.stringify(row.data));
    M.rev = row.rev; M.apply = { device: row.device, at: row.updated_at }; M.lastSync = Date.now(); saveM();
    location.reload();
  }
  const when = t => { const d = new Date(t); return isNaN(d) ? '—' : d.toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  /* 回傳 0＝按 a、1＝按 b；hi 指定哪一顆是醒目（建議）的按鈕，預設 b */
  function ask(title, msg, a, b, hi = 1) {
    return new Promise(res => U.modal({ title, body: `<div>${msg}</div>`, narrow: true, closable: false, buttons: [
      { label: a, cls: hi === 0 ? 'gold' : '', onClick: () => res(0) }, { label: b, cls: hi === 1 ? 'gold' : '', onClick: () => res(1) }] }));
  }
  /* 進度少的一方要蓋掉進度多的一方（或兩邊各有多有少）時的詢問；回傳 'local'（用這台）或 'cloud'（用雲端） */
  async function askPick(title, why, lp, cp, row, rec) {
    const msg = `${why}<br>${cmpHTML(lp, cp, '最後改動 ' + when(M.localAt || Date.now()), (row.device || '其他裝置') + '・' + when(row.updated_at))}
      <span class="small-t">沒選的那一份會先備份在這台裝置，之後可以在「雲端同步」裡還原。</span>`;
    const pick = await ask(title, msg, '用這台的進度', '用雲端的進度', rec === 'local' ? 0 : 1);
    return pick === 0 ? 'local' : 'cloud';
  }
  async function keepLocal(cur, row) { mustBackup('雲端', row.data, row.updated_at); M.rev = row.rev; return push(cur); }
  function useCloud(cur, row) { mustBackup('這台裝置', cur.obj); return apply(row); }

  /* 同步主流程。mode：'start'（開遊戲）、'manual'（按按鈕／剛登入）、'tick'（定時）、'resume'（切回分頁）、'hide'（離開分頁） */
  async function sync(mode = 'tick') {
    if (busy || !cfg() || !M.sess) return;
    busy = true; status();
    // 等網路或等使用者選擇的期間，這台（或同源的其他頁面）可能又寫入了進度：套用雲端前重新比對，變了就重新判斷（會走「兩邊都改過」並先備份）
    const moved = cur => snap().hash !== cur.hash;
    try {
      for (let tries = 0; tries < 3; tries++) {
        const cur = snap(); touch(cur);
        const dirty = cur.hash !== M.hash;
        const h = await head();
        if (!h) { M.rev = null; if (await push(cur, mode === 'hide')) break; continue; }
        if (M.rev == null) {                                   // 這台第一次連上已有雲端存檔的帳號
          const row = await full(); if (!row) continue;
          const lp = progress(cur.obj), cp = progress(row.data);
          if (!hasProgress() && isEmpty(lp)) { if (moved(cur)) continue; return apply(row); }   // 這台是空的（沒作答、沒上課、沒經驗）：直接載入雲端
          if (isEmpty(cp)) { if (await keepLocal(cur, row)) break; continue; }   // 雲端是空存檔：保留這台
          const c = cmpProgress(lp, cp);
          if (c === 0) { if (await keepLocal(cur, row)) break; continue; }   // 進度一樣：保留這台（雲端那份仍備份）
          const pick = await askPick('雲端已有存檔', '這台裝置和雲端都有進度，要用哪一份？', lp, cp, row, c === 1 ? 'local' : 'cloud');
          if (pick === 'cloud') { if (moved(cur)) continue; return useCloud(cur, row); }
          if (await keepLocal(cur, row)) break; continue;
        }
        if (h.rev === M.rev) { if (dirty && !(await push(cur, mode === 'hide'))) continue; break; }
        // 雲端被別台更新過
        const row = await full(); if (!row) continue;
        const lp = progress(cur.obj), cp = progress(row.data), c = cmpProgress(lp, cp);
        if (!dirty) {
          // 這台沒有新改動：通常直接載入雲端；但雲端進度比這台少（或各有多有少）時，不默默載入
          if (c === 1 || c !== c) {
            const pick = await askPick('雲端的進度比這台少', `${U.esc(row.device || '其他裝置')} 在 ${when(row.updated_at)} 上傳的進度，比這台裝置${c === 1 ? '少' : '有些項目少'}。要載入雲端那份嗎？`, lp, cp, row, 'local');
            if (pick === 'cloud') { if (moved(cur)) continue; return useCloud(cur, row); }
            if (await keepLocal(cur, row)) break; continue;
          }
          if (mode === 'start' || mode === 'manual') { if (moved(cur)) continue; return apply(row); }
          const pick = await ask('雲端有新進度', `${U.esc(row.device || '其他裝置')} 在 ${when(row.updated_at)} 更新了進度。要現在載入嗎？（畫面會重新整理）`, '稍後', '載入');
          if (pick === 1) { if (moved(cur)) continue; return apply(row); }
          break;
        }
        // 兩邊都改過：進度多的一方為準（進度一樣才看修改時間）；
        // 若「較晚修改」的一方進度反而較少，或兩邊各有多有少，一律詢問，不默默蓋掉。
        const newer = (M.localAt || 0) >= Date.parse(row.updated_at) ? 'local' : 'cloud';
        let pick;
        if (c === 0) pick = newer;
        else if (c !== c) pick = await askPick('雲端與這台都有改動', '兩邊各有一些對方沒有的進度，只能選一份（另一份會備份）。', lp, cp, row, lp.ans >= cp.ans ? 'local' : 'cloud');
        else {
          const more = c === 1 ? 'local' : 'cloud';
          pick = more === newer ? more : await askPick('進度較少的一方比較晚存檔', `${newer === 'local' ? '這台裝置' : '雲端'}的存檔時間比較晚，但進度比${newer === 'local' ? '雲端' : '這台裝置'}少。要用哪一份？`, lp, cp, row, more);
        }
        if (pick === 'local') {
          mustBackup('雲端', row.data, row.updated_at); M.rev = row.rev;
          U.toast('雲端與這台都有改動，已保留這台的進度（雲端那份已備份）', 5000);
          if (await push(cur)) break; continue;
        }
        if (moved(cur)) continue;
        mustBackup('這台裝置', cur.obj);
        U.toast('雲端與這台都有改動，正在載入雲端的進度（這台的進度已備份）', 5000);
        return apply(row);
      }
      err = '';
    } catch (e) { err = e.message; if (mode === 'manual' || e.loud) U.toast('同步失敗：' + e.message, e.loud ? 8000 : 4000); }
    finally { busy = false; status(); }
  }

  /* ---------- 登入 ---------- */
  async function sendCode(email) { await api('/auth/v1/otp', { method: 'POST', body: { email, create_user: true } }); }
  async function verify(email, code) {
    setSess(await api('/auth/v1/verify', { method: 'POST', body: { type: 'email', email, token: code } }));
    M.rev = null; M.hash = null; saveM();
    await sync('manual');
  }
  async function logout() {
    if (busy) return;
    const c = snap();
    if (c.hash !== M.hash) await sync('manual');            // 登出前先把最後的進度送上去
    try { await api('/auth/v1/logout', { method: 'POST', token: M.sess.at }); } catch (e) {}
    M = { seenHash: M.seenHash, localAt: M.localAt }; saveM(); document.dispatchEvent?.(new Event('cloud-session')); err = ''; status();
  }

  /* ---------- 介面 ---------- */
  function status() {
    const b = document.getElementById('cloudMini');
    if (b) {
      const st = !cfg() || !M.sess ? 'off' : busy ? 'busy' : err ? 'err' : 'ok';
      b.className = 'px-btn small cloud-' + st;
      b.textContent = st === 'busy' ? '☁…' : st === 'err' ? '☁!' : st === 'ok' ? '☁✓' : '☁';
      b.title = st === 'off' ? '雲端同步：未登入' : st === 'err' ? '雲端同步失敗：' + err : st === 'busy' ? '同步中…' : '雲端同步：' + M.sess.email + (M.lastSync ? '（' + when(M.lastSync) + ' 已同步）' : '');
    }
    if (panelEl && document.body.contains(panelEl) && !panelEl.querySelector('input:focus')) render(panelEl);
  }
  function open() {
    const m = U.modal({ title: '☁ 雲端同步', body: '<div></div>', onClose: () => { panelEl = null; } });
    panel(m.body.firstElementChild);
  }
  function panel(el) { panelEl = el; render(el); }
  function render(el) {
    const c = cfg();
    if (!c) {
      el.innerHTML = `<p class="small-t">用信箱登入後，進度會自動存到雲端，在手機、平板、其他電腦登入同一個信箱就能接著玩。</p>
        <p class="small-t dim">還沒設定雲端專案。照 <b>docs/雲端同步設定.md</b> 建好 Supabase 專案後，把 Project URL 與 anon key 貼在下面（或寫進 js/cloud-config.js，所有裝置都不用再貼）。</p>
        <input class="px-input" id="ccUrl" placeholder="https://xxxx.supabase.co" style="width:100%">
        <input class="px-input mt" id="ccKey" placeholder="anon／publishable key" style="width:100%">
        <div class="row mt"><button class="px-btn blue" id="ccSave">儲存設定</button></div>`;
      el.querySelector('#ccSave').onclick = () => {
        const url = el.querySelector('#ccUrl').value.trim(), key = el.querySelector('#ccKey').value.trim();
        if (!/^https:\/\/.+/.test(url) || key.length < 20) return U.toast('網址或金鑰格式不對');
        if (/service_role|sb_secret_/.test(key) || /"role"\s*:\s*"service_role"/.test(atobSafe(key.split('.')[1]))) return U.toast('這是 secret／service_role 金鑰，請改用 anon／publishable key');
        wr(CK, { url, key }); render(el); status();
      };
      return;
    }
    if (!M.sess) {
      el.innerHTML = `<p class="small-t">輸入信箱，我們會寄一組驗證碼給你；輸入驗證碼就登入，不需要密碼。第一次使用會自動建立帳號。</p>
        <div class="row"><input class="px-input" id="ccEmail" type="email" placeholder="you@example.com" style="flex:1;min-width:200px" value="${U.esc(rd(SKEY('cloud-email'), ''))}"><button class="px-btn blue" id="ccSend">寄驗證碼</button></div>
        <div id="ccStep2" hidden><p class="small-t mt">驗證碼已寄出，請到信箱查看（可能在垃圾郵件）。</p>
        <div class="row"><input class="px-input" id="ccCode" inputmode="numeric" autocomplete="one-time-code" placeholder="驗證碼" style="width:140px;letter-spacing:3px"><button class="px-btn gold" id="ccGo">登入</button></div></div>
        ${c.file ? '' : '<div class="row mt"><button class="px-btn small" id="ccReset">更換雲端專案設定</button></div>'}`;
      const em = el.querySelector('#ccEmail'), send = el.querySelector('#ccSend'), go = el.querySelector('#ccGo'), code = el.querySelector('#ccCode');
      send.onclick = async () => {
        const email = em.value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return U.toast('請輸入正確的信箱');
        send.disabled = true; send.textContent = '寄送中…';
        try { await sendCode(email); wr(SKEY('cloud-email'), email); el.querySelector('#ccStep2').hidden = false; code.focus(); U.toast('驗證碼已寄出');
          let s = 60; const t = setInterval(() => { send.textContent = `重新寄送（${--s}）`; if (s <= 0) { clearInterval(t); send.disabled = false; send.textContent = '重新寄送'; } }, 1000);
        } catch (e) { send.disabled = false; send.textContent = '寄驗證碼'; U.toast(e.status === 429 ? '寄送太頻繁，請稍等一下再試' : '寄送失敗：' + e.message, 4000); }
      };
      em.onkeydown = e => { if (e.key === 'Enter') send.click(); };
      code.onkeydown = e => { if (e.key === 'Enter') go.click(); };
      go.onclick = async () => {
        const v = code.value.replace(/\s/g, ''); if (!/^\d{6,10}$/.test(v)) return U.toast('請輸入信中的數字驗證碼');
        go.disabled = true;
        try { await verify(em.value.trim(), v); U.toast('登入成功，已開始同步'); render(el); }
        catch (e) { go.disabled = false; U.toast(/expired|invalid/i.test(e.message) ? '驗證碼錯誤或已過期' : '登入失敗：' + e.message, 4000); }
      };
      const rs = el.querySelector('#ccReset'); if (rs) rs.onclick = () => { localStorage.removeItem(CK); render(el); status(); };
      return;
    }
    const baks = rd(BK, []), bestI = baks.length > 1 ? bestIdx(baks) : -1;
    el.innerHTML = `<p>已登入：<b>${U.esc(M.sess.email)}</b></p>
      <p class="small-t">${busy ? '同步中…' : err ? '<span style="color:#e06c5c">同步失敗：' + U.esc(err) + '</span>' : M.lastSync ? '最後同步：' + when(M.lastSync) : '尚未同步'}<br><span class="dim">這台裝置：${U.esc(device())}・作答後約 30 秒內自動上傳，開啟遊戲時自動下載最新進度。</span></p>
      <div class="row"><button class="px-btn blue" id="ccSync" ${busy ? 'disabled' : ''}>立即同步</button><button class="px-btn" id="ccOut" ${busy ? 'disabled' : ''}>登出</button></div>
      ${baks.length ? `<hr class="px"><h3>衝突備份</h3><p class="small-t dim">兩台裝置都改過時，被取代的那份會留在這裡（最多 ${BMAX} 份，進度最多的那份 ★ 固定保留）。還原後會成為最新進度並上傳。</p>
        ${baks.map((b, i) => `<div class="row small-t">${i === bestI ? '★ ' : ''}${U.esc(b.from)}・${when(b.at)}<span class="dim">${desc(bakProg(b))}</span><button class="px-btn small" data-bak="${i}">還原</button></div>`).join('')}` : ''}
      <p class="small-t dim mt">導入素材（📥）與音量等本機設定不會同步。</p>`;
    el.querySelector('#ccSync').onclick = () => sync('manual');
    el.querySelector('#ccOut').onclick = async () => { if (await U.confirm('登出雲端', '登出後這台裝置的進度仍會保留，但不再自動同步。')) { await logout(); render(el); } };
    el.querySelectorAll('[data-bak]').forEach(b => b.onclick = async () => {
      const it = baks[+b.dataset.bak]; if (!it) return;
      if (!(await U.confirm('還原備份', `要把進度換成「${U.esc(it.from)}・${when(it.at)}」那份嗎？目前的進度會先備份。<br>${cmpHTML(progress(snap().obj), bakProg(it)).replace('>雲端<', '>這份備份<')}`))) return;
      if (!backup('還原前的進度', snap().obj)) return U.toast('儲存空間不足，無法先備份目前進度，未還原', 6000);
      Store.importAll(it.data); M.localAt = Date.now() + 1; saveM(); location.reload();
    });
  }
  function atobSafe(s) { try { return atob((s || '').replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return ''; } }

  function mountMini() {
    const res = document.getElementById('topRes'); if (!res || document.getElementById('cloudMini')) return;
    const b = document.createElement('button'); b.id = 'cloudMini'; b.onclick = open;
    const calc = document.getElementById('calcMini') || document.getElementById('pomoMini');
    res.insertBefore(b, calc ? calc.nextSibling : res.firstChild);
    status();
  }

  /* ---------- 啟動 ---------- */
  function init() {
    mountMini();
    if (M.apply) {                                           // 剛套用雲端存檔並重新整理
      const cur = snap(); M.hash = M.seenHash = cur.hash; M.localAt = Date.now();
      U.toast(`已載入雲端進度（${U.esc(M.apply.device || '其他裝置')}・${when(M.apply.at)}）`, 4000);
      delete M.apply; saveM();
    } else if (M.sess) {
      const cur = snap();                                     // 上次關掉前還沒上傳的改動：用最後活動時間當修改時間
      if (cur.hash !== M.seenHash) { M.seenHash = cur.hash; M.localAt = M.lastActive || Date.now(); saveM(); }
    }
    if (!cfg() || !M.sess) return;
    sync('start');
  }
  setInterval(() => {
    if (!M.sess || document.hidden) return;
    const cur = snap(); touch(cur);
    if (cur.hash !== M.hash) sync('tick');
  }, TICK);
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (!M.sess) return;
    if (document.hidden) { hiddenAt = Date.now(); if (snap().hash !== M.hash) sync('hide'); }
    else if (Date.now() - hiddenAt > 60000) sync('resume');
  });
  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));

  return { open, panel, sync, cfg, token, readerUntil, readLesson, peglinGet, peglinPut, _t: { progress, cmpProgress, backup, bestIdx }, get signedIn() { return !!M.sess; }, get email() { return M.sess ? M.sess.email : ''; } };
})();
