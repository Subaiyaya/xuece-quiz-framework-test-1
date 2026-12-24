/* AI 助教互動卡的入口（很小，每頁都載入）：
 * 認出回答裡的 ```a2ui 區塊、先換成看得懂的文字；頁面上真的有卡片時，才去載入 js/a2ui.js 與 css/a2ui.css。
 * 載入失敗、資料壞掉或被截斷時，畫面就停在文字版，不會空白。格式說明：docs/a2ui/README.md */
const CARDS = (() => {
  const VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
  const BLOCK = /^[ \t]*```([^\n]*)\n([\s\S]*?)(?:^[ \t]*```[ \t]*$|(?![\s\S]))/gm;
  const isCard = (lang, raw) => /^\s*a2ui\b/i.test(lang) || /"(?:createSurface|updateComponents)"\s*:/.test(raw);
  const KEYS = /"(title|text|why|note|component|power|objectDistance|spectaclePower|vertexDistance|n1|n2|incidenceAngle)"\s*:\s*(?:("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)(?=\s*[,}\]]))/g;
  const NUM = { power: ['屈光力', ' D'], objectDistance: ['物距', ' cm'], spectaclePower: ['眼鏡度數', ' D'], vertexDistance: ['頂點距離', ' mm'], n1: ['入射側折射率', ''], n2: ['折射側折射率', ''], incidenceAngle: ['入射角', '°'] };
  const DIAGRAM = { ThinLensDiagram: '薄透鏡成像圖', VertexDistanceDiagram: '眼鏡換隱形眼鏡圖', RefractionDiagram: '光線折射圖' };

  /* 只挑認得的欄位出來排成文字，JSON 壞掉或只剩半截也能用 */
  function toText(raw) {
    const out = [], nums = []; let n = 0, m;
    KEYS.lastIndex = 0;
    while ((m = KEYS.exec(raw))) {
      const k = m[1];
      if (m[3] != null) { if (NUM[k]) nums.push(`${NUM[k][0]} ${m[3].replace('-', '−')}${NUM[k][1]}`); continue; }
      let s; try { s = JSON.parse(m[2]); } catch (e) { continue; }
      s = s.replace(/\s+/g, ' ').trim(); if (!s) continue;
      if (k === 'component') { if (Object.hasOwn(DIAGRAM, s)) out.push(DIAGRAM[s]); }
      else if (k === 'title') out.push(`**${s.replace(/\*/g, '')}**`);
      else if (k === 'why') out.push(`為什麼：${s}`);
      else if (k === 'text') out.push(`步驟 ${++n}：${s}`);
      else if (k === 'note') out.push(s);
    }
    if (nums.length) out.push('起始值：' + nums.join('、'));
    return out.length ? out.join('\n\n') : '（這張互動卡的資料不完整，請看文字說明。）';
  }
  /* 複製、對話紀錄、找圖用：把整段回答裡的卡片換成文字 */
  const plain = text => String(text || '').replace(BLOCK, (all, lang, raw) => isCard(lang, raw) ? toText(raw) + '\n' : all);
  const has = text => plain(text) !== String(text || '');
  /* 給 U.md 用。資料整段編碼後才放進屬性，不會被當成 HTML，也不會被出處連結的取代動到 */
  function slot(raw, md) {
    const safe = String(raw).replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
    return `<div class="a2ui-slot" data-a2ui="${encodeURIComponent(safe)}">${md(toText(safe))}</div>`;
  }

  let loading = null;
  function load() {
    if (typeof A2UI !== 'undefined') return Promise.resolve();
    return loading ||= new Promise((resolve, reject) => {
      const q = VER ? '?' + VER : '', css = document.createElement('link'), js = document.createElement('script');
      let left = 2;
      const done = () => { if (!--left) resolve(); }, fail = () => { loading = null; css.remove(); js.remove(); reject(new Error('互動卡載入失敗')); };
      css.rel = 'stylesheet'; css.href = 'css/a2ui.css' + q; css.onload = done; css.onerror = fail;
      js.src = 'js/a2ui.js' + q; js.onload = done; js.onerror = fail;
      document.head.append(css, js);
    });
  }
  /* opt.states：物件，記住每張卡看到第幾步、拉桿在哪裡（重畫後接著看）；opt.refs：出處數量；opt.after：第一次載入完成後呼叫 */
  function mount(root, opt = {}) {
    const slots = root ? [...root.querySelectorAll('.a2ui-slot:not([data-ready])')] : [];
    if (!slots.length) return Promise.resolve(0);
    const run = () => slots.filter((el, i) => {
      if (!el.isConnected || el.dataset.ready) return false;
      el.dataset.ready = '1';
      try {
        const states = opt.states || {}, node = A2UI.render(decodeURIComponent(el.dataset.a2ui), { state: states[i] ||= {}, refs: opt.refs });
        el.replaceChildren(node);
        if (typeof GLOSS !== 'undefined') GLOSS.scan(el);
        return true;
      } catch (e) { el.dataset.fallback = String(e.message || e).slice(0, 120); return false; }
    }).length;
    if (typeof A2UI !== 'undefined') return Promise.resolve(run());
    return load().then(() => { const n = run(); if (n && opt.after) opt.after(); return n; }, () => 0);
  }
  return { isCard, toText, plain, has, slot, mount, ready: load };
})();
