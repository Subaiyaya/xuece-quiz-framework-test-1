/* 剩餘金幣換魂晶：遠征結算時沒花完的金幣存進 profile.gold（js/store.js 的 bankGold），在這裡換成魂晶。
 * 入口：營地「金幣兌換」與遠征結算畫面。匯率與扣款規則都在 Store（GOLD_RATE、exchangeGold），這裡只有畫面。
 * 結算畫面有兩套（js/battle.js 與 shared/game/battle.js，後者有雜湊鎖定），所以用 goldbanked 事件加上面板，不改那兩個檔。 */
const EXCHANGE = (() => {
  const RATE = Store.GOLD_RATE, LOCK_MS = 500;
  const num = n => Number(n).toLocaleString('en-US');
  /* 畫面上其他地方的餘額（營地、結算）跟著更新，不必整頁重畫 */
  function refresh() {
    U.$$('[data-gold-bal]').forEach(el => { el.textContent = num(Store.gold()); });
    U.$$('[data-gem-bal]').forEach(el => { el.textContent = Store.profile.gems; });
  }

  function open() {
    if (U.$('#goldEx')) return;
    let mode = 'max', lockedUntil = 0, last = '';
    const m = U.modal({ title: '🪙 金幣換魂晶', narrow: true, body: '<div id="goldEx" class="gold-ex"></div>', onClose: () => window.removeEventListener('storage', sync) });
    const box = U.$('#goldEx', m.body);
    box.innerHTML = `<p class="small-t dim">遠征結束時沒花完的金幣會存在這裡。匯率 <b class="gold-t">${RATE} 金幣</b> ＝ <b class="purple-t">1 魂晶</b></p>
      <div class="gx-amounts" role="group" aria-label="兌換數量">
        <button class="px-btn" data-gx="1">換 1 顆</button><button class="px-btn" data-gx="5">換 5 顆</button><button class="px-btn" data-gx="max">全部兌換</button>
      </div>
      <div class="gx-rows"><div class="gx-row"><span>金幣</span><b data-gx-gold></b></div><div class="gx-row"><span>魂晶</span><b data-gx-gem></b></div></div>
      <p class="small-t gx-note" role="status" aria-live="polite"></p>
      <button class="px-btn purple big gx-go"></button>`;
    const go = U.$('.gx-go', box);
    const want = () => mode === 'max' ? Store.goldMax() : Number(mode);
    function draw() {
      const gold = Store.gold(), gems = Store.profile.gems, max = Store.goldMax();
      if (mode !== 'max' && Number(mode) > max) mode = 'max';
      const n = want(), ok = n >= 1 && n <= max;
      U.$$('[data-gx]', box).forEach(b => {
        const k = b.dataset.gx;
        b.disabled = (k === 'max' ? 1 : Number(k)) > max;
        b.classList.toggle('sel', ok && k === mode); b.setAttribute('aria-pressed', String(ok && k === mode));
        if (k === 'max') b.textContent = max ? `全部 ${num(max)}\u00a0顆` : '全部兌換';
      });
      const line = (from, to, cls) => `<span class="dim">${num(from)}</span>${ok ? ` → <span class="${cls}">${num(to)}</span>` : ''}`;
      U.$('[data-gx-gold]', box).innerHTML = line(gold, gold - n * RATE, 'gold-t');
      U.$('[data-gx-gem]', box).innerHTML = line(gems, gems + n, 'purple-t');
      U.$('.gx-note', box).textContent = last || (ok ? `不足 ${RATE} 的零頭會留著，下次再換。` : `還差 ${num(RATE - gold)} 金幣才能換 1 顆魂晶。`);
      go.disabled = !ok || Date.now() < lockedUntil;
      go.textContent = ok ? `用 ${num(n * RATE)} 金幣換 ${num(n)} 顆魂晶` : '金幣不足';
      refresh();
    }
    function sync() { setTimeout(() => { if (box.isConnected) { last = ''; draw(); } }, 0); }   // 別的分頁改了存檔
    window.addEventListener('storage', sync);
    U.$$('[data-gx]', box).forEach(b => { b.onclick = () => { mode = b.dataset.gx; last = ''; draw(); }; });
    go.onclick = () => {
      if (Date.now() < lockedUntil) return;   // 連點只算一次
      lockedUntil = Date.now() + LOCK_MS;
      const n = want(), r = Store.exchangeGold(n);
      last = r.ok ? `✔ 已換到 ${num(n)} 顆魂晶` : r.reason === 'save' ? '存檔空間不足，這次沒有兌換，金幣沒有減少。' : '餘額有變動，請確認後再換一次。';
      draw();
      setTimeout(() => { if (box.isConnected) draw(); }, LOCK_MS + 20);
    };
    draw();
  }

  /* 遠征結算：事件在畫面畫好之前送出，等這一輪跑完再加面板 */
  document.addEventListener('goldbanked', e => setTimeout(() => {
    const again = U.$('#again'); if (!again || U.$('#goldBank')) return;
    const el = U.h(`<div class="panel dark mt gold-bank" id="goldBank"><div class="grow"><b>剩餘金幣 <span class="gold-t">+${num(e.detail.gained)}</span></b>
      <div class="small-t dim">本場賺到又沒花完的金幣（起始金幣不算）。目前共 <b class="gold-t" data-gold-bal>${num(Store.gold())}</b> 金幣，${RATE} 金幣換 1 魂晶。</div></div>
      <button class="px-btn purple" id="goldBankGo">換魂晶</button></div>`);
    again.parentElement.before(el);
    U.$('#goldBankGo', el).onclick = open;
  }, 0));

  return { open, refresh };
})();
