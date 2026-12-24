/* 新版檢查：手機常常一直開著舊分頁，或拿到快取裡的舊首頁。
 * 載入後、切回分頁、開啟或使用 AI 助教時，向網站問一次最新版本（不走快取）；有新版就提示，點了才更新。
 * 只有「剛打開、還沒碰過畫面」時才自動換新，不會打斷作答。離線、file:// 或查不到時什麼都不做。 */
const FRESH = (() => {
  const cur = +(((document.currentScript && document.currentScript.src) || '').match(/[?&]v=(\d+)/) || [])[1] || 0;
  const web = /^https?:$/.test(location.protocol), KEY = 'fresh_reload';
  let last = -1e9, busy = null, touched = false, bar = null, latest = cur, closed = 0;
  ['pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, () => { touched = true; }, { capture: true, once: true, passive: true }));
  async function update() {
    try { sessionStorage.setItem(KEY, latest); } catch (e) {}
    try { await fetch(location.pathname + location.search, { cache: 'reload' }); } catch (e) {}   // 先把快取裡的舊首頁換掉
    location.reload();
  }
  function show() {
    if (closed === latest) return;
    if (!bar) { bar = document.createElement('div'); bar.id = 'freshBar'; bar.setAttribute('role', 'status'); document.body.appendChild(bar); }
    bar.innerHTML = `<span>有新版 v${latest}（目前 v${cur}）<br><small>更新會重新載入頁面，對話會清空</small></span><button class="px-btn small gold" data-fresh="go">更新</button><button class="px-btn small" data-fresh="no" aria-label="稍後再說">✕</button>`;
    bar.onclick = e => { const b = e.target.closest('[data-fresh]'); if (!b) return; if (b.dataset.fresh === 'go') { b.disabled = true; update(); } else { closed = latest; bar.remove(); bar = null; } };
  }
  /* 回傳最新版本號；60 秒內不重複問 */
  function check() {
    if (!web || !cur) return Promise.resolve(cur);
    if (busy) return busy;
    if (performance.now() - last < 60000) return Promise.resolve(latest);
    last = performance.now();
    return busy = fetch(location.pathname, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(h => {
      const v = +(h.match(/js\/version\.js\?v=(\d+)/) || [])[1] || 0; if (v <= cur) return cur;
      latest = v; let tried = null; try { tried = sessionStorage.getItem(KEY); } catch (e) { tried = String(v); }
      if (!touched && performance.now() < 15000 && tried !== String(v)) update(); else show();
      return v;
    }).catch(() => { last = -1e9; return cur; }).finally(() => { busy = null; });
  }
  if (web) {
    if (document.readyState === 'complete') check(); else addEventListener('load', () => check(), { once: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    addEventListener('pageshow', e => { if (e.persisted) check(); });
  }
  return { cur, check };
})();
