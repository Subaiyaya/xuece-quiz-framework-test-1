/* AI 助教：浮動聊天視窗（頂部 ☰ 選單、營地「AI 助教」、題目詳解旁的「💬 問 AI」都能開）。
 * - 問題先在本機題庫與學習教材裡找最相關的段落（中文雙字詞 BM25），連同問題送給 AI，回答附 [1][2] 出處，點了可以開題目或課程。
 * - AI 走雲端同步同一個 Supabase 專案的轉送程式（supabase/functions/ai-chat）：金鑰只在 Supabase，網頁只送登入憑證。
 *   需要登入（信箱驗證碼）；預設不限次數，管理員可以在後台對個別帳號設上限或停用。說明：docs/AI助教設定.md
 * - 在課程與知識筆記中提問會自動附當頁圖文；「✨ 把這頁講得更好懂」沿用同一份 pageCtx 與圖片像素。
 * - 🔎 查證：用 AI 回答最後附的關鍵字查維基百科與 PubMed（網頁直接查，不扣次數），可以再請 AI 對照（扣 1 次）。
 * - 對話只存在這次開啟的記憶體裡，不進存檔、不同步。 */
const AI = (() => {
  const MAX_CTX = 5200, PER_DOC = 700, TOP = 6, HISTORY = 6;
  const S = { msgs: [], q: null, busy: false, st: null, stErr: '' };
  let panel = null, list, inp, sendBtn, stEl, ctxEl, pageEl;

  /* ---------- 連線 ---------- */
  const cfg = () => (typeof CLOUD !== 'undefined' && CLOUD.cfg && CLOUD.cfg()) || null;
  const endpoint = c => { try { return localStorage.getItem('ai_endpoint') || c.url + '/functions/v1/ai-chat'; } catch (e) { return c.url + '/functions/v1/ai-chat'; } };
  async function refreshStatus() {
    const c = cfg();
    if (!c) { S.st = { reason: 'nocfg' }; return paintStatus(); }
    if (!CLOUD.signedIn) { S.st = { reason: 'login' }; return paintStatus(); }
    try {
      const tk = await CLOUD.token();
      const r = await fetch(c.url + '/rest/v1/rpc/ai_status', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: '{}' });
      const j = await r.json().catch(() => null);
      if (r.status === 404) S.st = { reason: 'nosetup' };
      else if (!r.ok || !j) S.st = { reason: 'err', msg: (j && j.message) || 'HTTP ' + r.status };
      else S.st = j.allowed ? j : { reason: j.reason || 'blocked', email: j.email };
    } catch (e) { S.st = { reason: 'err', msg: e.message }; }
    paintStatus();
  }
  function paintStatus() {
    if (!stEl) return;
    const st = S.st || {};
    let h;
    if (st.allowed) h = (st.limit == null ? `<span class="dim">不限次數・今天問了 ${st.used || 0} 次</span>` : `今天還可以問 <b class="gold-t">${st.remaining}</b> / ${st.limit} 次`) + `<span class="dim">・${U.esc(CLOUD.email || '')}</span>`;
    else if (st.reason === 'login') h = `登入後就能使用（和雲端同步同一個帳號）<button class="px-btn small blue" data-ai="login">登入</button>`;
    else if (st.reason === 'blocked') h = `<span class="red-t">這個帳號（${U.esc(st.email || CLOUD.email || '')}）的 AI 助教已被停用。</span>`;
    else if (st.reason === 'nocfg') h = '<span class="dim">這個網頁還沒有設定雲端專案，無法使用 AI 助教。</span>';
    else if (st.reason === 'nosetup') h = '<span class="dim">雲端專案還沒有建立 AI 助教（見 docs/AI助教設定.md）。</span>';
    else if (st.reason === 'err') h = `<span class="red-t">讀取狀態失敗：${U.esc(st.msg || '')}</span>`;
    else h = '<span class="dim">讀取中…</span>';
    stEl.innerHTML = h;
  }

  /* ---------- 本機知識檢索 ---------- */
  let KB = null;
  const decode = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };   // &#039; 這類符號轉回文字
  const plain = s => String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<[^>]+>/g, '').replace(/\*\*|__|`/g, '').replace(/[ \t]+/g, ' ').trim();
  // 問句裡常見、對檢索沒幫助的雙字詞
  const STOP = new Set('什麼 為什 麼是 答案 選項 其他 哪裡 在哪 錯在 這題 這個 請問 解釋 可以 一下 下列 何者 正確 錯誤 敘述 如何 怎麼 為何 是否 還是 請你 告訴 說明 以及 因為 所以 如果 的是 是什 有什 一個 不是 沒有'.split(' '));
  // 學生問句裡的客套與泛用說法先拿掉再切詞，剩下的才是真正要查的主題
  const ASK_FILL = /這一?[題頁張格步個]|圖上的?|為什麼|為何|什麼|怎麼|如何|哪[裡個些一]|其他選項|答案是?\s*[A-Ea-e]?|錯在|請問|請你?|幫我|告訴我|可以|解釋|說明|意思|關係|旁邊|重點|整理|比較|表格|流程圖?|一下|簡單|詳細|編號|是否|以及|還有|[嗎呢吧啊]/g;
  const askTerms = s => [...new Set(qterms(String(s || '').replace(ASK_FILL, ' ')))];
  const qterms = s => terms(s).filter(t => !STOP.has(t));
  function terms(s) {
    s = String(s || '').normalize('NFKC').toLowerCase();
    const out = [];
    (s.match(/[㐀-鿿]+/g) || []).forEach(run => { if (run.length === 1) out.push(run); for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2)); });
    (s.match(/[a-z0-9α-ω]{2,}/g) || []).forEach(w => out.push(w));
    return out;
  }
  function buildKB() {
    const docs = [];
    (window.QB.questions || []).forEach(q => {
      const ex = Store.EX[q.exam]; if (!ex) return;
      const ch = (q.choices || []).map((c, i) => `${QV.labelOf(q, i)}. ${plain(c)}`).join('\n');
      docs.push({ k: 'q', id: q.id, subj: ex.subj, title: `${QV.exLabel(ex).replace(/^【[^】]*】\s*/, '')}・第 ${q.n} 題`,
        text: [plain(q.stem), ch, `答案：${q.ans}`, q.ex ? '詳解：' + plain(q.ex) : '', q.tag ? '考點：' + q.tag : ''].filter(Boolean).join('\n') });
    });
    const packs = typeof LEARN_UI !== 'undefined' ? LEARN_UI.packs : [];
    packs.forEach(p => p.lessons.forEach(l => l.steps.forEach((s, si) => {
      if (s.type !== 'card' && s.type !== 'recap' && s.type !== 'diagram') return;
      const pts = (s.points || []).map(x => typeof x === 'string' ? x : `${x.name}${x.desc ? '：' + x.desc : ''}`);
      docs.push({ k: 'card', pack: p.id, sid: `${p.id}/${l.id}/${si}`, subj: p.subject, title: `${p.title}・${l.title}${s.title ? '・' + s.title : s.type === 'recap' ? '・本課重點' : ''}`,
        text: [s.title, plain(s.body), ...(s.keys || []).map(plain), ...pts.map(plain)].filter(Boolean).join('\n') });
    })));
    const post = new Map(), len = [];
    docs.forEach((d, i) => {
      const tf = new Map(); const ts = terms(d.title + '\n' + d.text);
      ts.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
      tf.forEach((n, t) => { let a = post.get(t); if (!a) post.set(t, a = []); a.push(i, n); });
      len.push(ts.length);
    });
    KB = { docs, post, len, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, len.length), packN: packs.length };
  }
  /* 長段落只取最相關的部分：保留第一行（標題／題幹開頭），再從命中最多的那一行往前後擴到字數上限 */
  function excerpt(text, weight) {
    if (text.length <= PER_DOC) return text;
    const parts = text.split('\n').flatMap(l => l.length > 240 ? l.match(/[^。；！？]{1,240}[。；！？]?/g) : [l]).filter(Boolean);
    const head = parts[0].slice(0, 160), rest = parts.slice(1);
    if (!rest.length) return text.slice(0, PER_DOC) + '…';
    const sc = rest.map(l => [...new Set(terms(l))].reduce((n, t) => n + (weight.get(t) || 0), 0));
    let a = sc.indexOf(Math.max(...sc)), b = a, used = head.length + rest[a].length;
    for (;;) {
      const up = a > 0 && used + rest[a - 1].length < PER_DOC, down = b < rest.length - 1 && used + rest[b + 1].length < PER_DOC;
      if (!up && !down) break;
      if (up && (!down || sc[a - 1] > sc[b + 1])) used += rest[--a].length; else used += rest[++b].length;
    }
    return head + (a > 0 ? '\n…\n' : '\n') + rest.slice(a, b + 1).join('\n') + (b < rest.length - 1 ? '\n…' : '');
  }
  /* query：目前頁面／題目的內容；ask：學生打的那句話。兩邊各自算分、除以自己的最高分再相加，
     頁面文字很長也不會把問題蓋掉；問句越具體（有效詞越多）權重越高，只問「這是什麼」時就以頁面為主。 */
  function search(query, subj, skip, ask) {
    if (!(skip instanceof Set)) skip = new Set(skip ? [skip] : []);
    // 學習單元可能稍後才載入（導入素材在 IndexedDB），數量變了就重建
    if (!KB || KB.packN !== (typeof LEARN_UI !== 'undefined' ? LEARN_UI.packs.length : 0)) buildKB();
    const N = KB.docs.length, weight = new Map();
    const score = (ts, w) => {
      const out = new Float64Array(N); let hit = 0;
      ts.forEach(t => {
        const a = KB.post.get(t); if (!a) return;
        const df = a.length / 2, idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        hit++; weight.set(t, Math.max(weight.get(t) || 0, idf * w));
        for (let i = 0; i < a.length; i += 2) { const d = a[i], f = a[i + 1]; out[d] += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * KB.len[d] / KB.avg)); }
      });
      return { out, hit };
    };
    const base = score([...new Set(qterms(query))], 1), sc = base.out;
    if (ask) {
      const own = score(askTerms(ask), 3), w = Math.min(2, own.hit * 0.4);
      const top = x => x.reduce((m, v) => Math.max(m, v), 0) || 1, mb = top(sc), mo = top(own.out);
      for (let i = 0; i < N; i++) sc[i] = sc[i] / mb + w * own.out[i] / mo;
    }
    const idx = [];
    for (let i = 0; i < N; i++) if (sc[i] > 0 && !skip.has(KB.docs[i].id) && !skip.has(KB.docs[i].sid)) idx.push(i);
    if (subj) idx.forEach(i => { if (KB.docs[i].subj === subj) sc[i] *= 1.3; });
    idx.sort((a, b) => sc[b] - sc[a]);
    // 教材卡最多 3 筆排前面（講觀念），其餘給題庫題（講考法）
    const best = idx.length ? sc[idx[0]] : 0;
    const cards = idx.filter(i => KB.docs[i].k === 'card' && sc[i] >= best * 0.4).slice(0, 3), qs = idx.filter(i => KB.docs[i].k === 'q');
    const pick = cards.concat(qs).slice(0, TOP * 2);
    const out = []; let used = 0;
    for (const i of pick) {
      const d = KB.docs[i], txt = excerpt(d.text, weight);
      if (used + txt.length > MAX_CTX || out.length >= TOP) break;
      used += txt.length; out.push({ ...d, text: txt });
    }
    return out;
  }

  /* ---------- 送出 ---------- */
  const SYSTEM = () => `你是「${APP_TITLE}」裡的 AI 助教，學生多半是台灣驗光系大學生，準備期中考與驗光師國考。
規則：
1. 一律用繁體中文（台灣用語），專有名詞可以附英文。
2. 先根據使用者訊息裡的【參考資料】回答，用到哪一筆就在句尾標 [1]、[2]。參考資料是這門課的題庫與教材；彼此衝突時以老師講義與題庫詳解為準。
3. 只根據使用者訊息裡附的內容回答（參考資料、學習頁面、題目與詳解、附圖、外部資料、學生自己給的條件）。先判斷這些內容夠不夠回答：
   - 不夠時，第一句就直接說「教材沒有寫到」並講清楚缺哪一部分；有寫到的部分照樣回答，沒寫到的不要猜。
   - 絕對不要編造數值、年份、人名、儀器型號、考古題或出處；只能使用【參考資料】裡真的有的編號。
   - 學生明確要求補充（例如「請補充」「用一般知識回答」）時，才可以用一般專業知識，那一段開頭要標「（補充，非課程教材）」；沒把握的仍然直接說不確定。
   - 參考資料是自動找的，可能和問題無關；無關的就不要用，也不要硬標編號。
4. 計算題寫出公式、代入過程與單位，一步一步算，注意正負號慣例。
5. 不要用 LaTeX 或 $ 符號；公式用一般文字寫，例如 P = P₁ + P₂、V = U + P、f = 1/P。
6. 要好懂：先一句話講結論，再分點說明，需要時舉生活例子；精簡，不要重抄題目。
7. 如果附了【目前的學習頁面】，「這頁」「這題」指的就是它。附圖是該頁的真實圖片，包含顯示中的編號標記；請結合圖像、編號對照與頁面文字回答構造位置、方向及關係。看不清楚時明說，不能只按名稱猜圖；沒有附圖時不要聲稱已看過圖片。互動動畫未附即時截圖時，你只能讀取其文字說明。請你「講得更好懂」時，先一句話講重點，再拆成很小的步驟，點出容易搞錯的地方；名詞、數值、正負號慣例要和頁面一致。
8. 標示「學生還沒作答」的題目：除非學生明確要答案，否則只講需要的觀念和思考方向，不要說出正確答案，也不要一路排除到只剩一個選項。
學生要求比較時，表格必須使用有效的 Markdown pipe 表格格式。
學生要求途徑或流程時，使用 ::: flow 區塊，每行一站，最後以 ::: 結束。
9. 回答最後另起一行，照這個格式輸出查證用關鍵字（學生看不到這行）：
查證關鍵字：中文關鍵字1, 中文關鍵字2｜English keyword 1, English keyword 2`;
  const TODO = '※ 學生還沒作答這題：除非學生明確要答案，否則不要說出正確答案。';
  const TABLE_INSTRUCTION = '【本次表格格式】請輸出一個 Markdown pipe 表格：比較項目為欄、比較面向為列，第一欄是面向名稱；每格簡短（約 25 個中文字以內），格內不要換行。表格之後最多列出 3 點「易混淆提醒」。使用參考資料時在對應儲存格內標註 [n]。使用繁體中文。';
  const FLOW_INSTRUCTION = '【本次流程圖格式】請用一個或多個 ::: flow 區塊呈現途徑，每行一站、依順序排列，每站不超過 12 個中文字，區塊以 ::: 結尾。分支或平行路徑各用獨立區塊，前面各加一行粗體標籤，例如 **交感路徑**。突觸或中繼站標示換元，例如上頸神經節（換元）。流程後最多列 3 點「考點提醒」，使用參考資料處標註 [n]。使用繁體中文。';
  // 互動卡：A2UI v1.0 訊息格式＋自己的小目錄（docs/a2ui/README.md）。數字由網頁的固定公式計算，模型只選圖和起始值
  const CARD_INSTRUCTION = `【本次互動卡格式】先用一兩句話直接回答；如果分步驟或看圖真的比較好懂，再接一個互動卡，最多一個。只是一般觀念、教材不足或缺少數值時就不要用互動卡，照常用文字回答。
互動卡是一個 \`\`\`a2ui 區塊，裡面只放一則合法 JSON（A2UI 1.0），不要寫 HTML 或程式。範例：
\`\`\`a2ui
{"version":"1.0","createSurface":{"surfaceId":"card","catalogId":"quiz-dungeon:tutor-cards:1","components":[{"id":"root","component":"StepCard","title":"標題","steps":[{"text":"這一步做什麼、得到什麼 [1]","why":"為什麼這樣做"},{"text":"下一步"}],"note":"最後一句重點"}]}}
\`\`\`
root 只能是下面其中一種；兩種都要時，root 用 {"id":"root","component":"Column","children":["a","b"]}，再另外列出 a、b。
- StepCard：流程或計算。2 到 8 步，每步 text 一句話（計算要寫算式與單位）；why 可省略；note 可省略。
- ThinLensDiagram：空氣中薄透鏡成像。power（D，−20 到 20）、objectDistance（cm，−200 到 60，不可為 0，實物為負）。
- VertexDistanceDiagram：眼鏡換算隱形眼鏡。spectaclePower（D，−20 到 20）、vertexDistance（mm，0 到 20）。
- RefractionDiagram：光線折射與全反射。n1、n2（1 到 2.5）、incidenceAngle（度，0 到 89，從法線量）。
圖的數值直接寫數字、負號用 -，不要寫算好的答案，網頁會自己算。卡片裡的內容一樣只能根據參考資料，不要出題或計分。`;
  const STEPS_INSTRUCTION = '【本次一定要分步】學生要一步一步看：請用 StepCard 互動卡回答；做不到時，改用 1. 2. 3. 編號逐步列出，每步一行。教材不足時照規則直說。';
  // 明確要求表格時優先，否則依途徑關鍵字套用流程格式。
  const wantsTable = text => /表格|比較表|列表比較|做成表/.test(text);
  const wantsFlow = text => /途徑|路徑|流程圖|路線|傳導路|反射弧|怎麼走|流向/.test(text);
  const asksCard = text => /步驟卡|互動卡|互動圖|一步一步|一步步|逐步|分步|拉桿|拉拉看/.test(text);
  const wantsCalc = text => /怎麼算|如何算|計算|換算|算給我|幾度|多少\s*(?:D|度|公分|cm|mm)|像距|成像|臨界角|全反射|折射角/i.test(text);
  /* 這次要附哪一種格式說明：表格 → 指名要卡片 → 流程圖 → 計算題的卡片；還沒作答的題目不給卡片，避免圖直接算出答案 */
  function formatFor(text, opt, todo) {
    if (opt.table || (!opt.flow && wantsTable(text))) return TABLE_INSTRUCTION;
    const card = !opt.flow && !opt.raw && !opt.page && !todo;
    if (card && (opt.steps || CARDASK.wantsSteps(text))) return CARD_INSTRUCTION + '\n' + STEPS_INSTRUCTION;
    if (card && (opt.diagram || asksCard(text))) return CARD_INSTRUCTION;
    if (opt.flow || wantsFlow(text)) return FLOW_INSTRUCTION;
    return card && wantsCalc(text) ? CARD_INSTRUCTION : '';
  }
  /* ---------- 網頁自己放的圖：讀得出數值就先畫，不等 AI ---------- */
  const askDiagram = (text, opt) => opt.diagram || /互動圖|互動卡|拉桿|可調/.test(text);
  function siteCard(text, opt, todo) {
    if (opt.raw || opt.page || opt.noCtx || opt.table || opt.flow || wantsTable(text)) return null;
    if (todo && !askDiagram(text, opt)) return null;   // 還沒作答的題目：學生自己開口要圖才畫
    const prev = S.msgs[S.msgs.length - 1]?.site, r = CARDASK.read(text, { explicit: opt.diagram, prev: prev && prev.card ? prev : null });
    if (r) r.md = [r.card ? CARDASK.block(r.card) : '', ...r.notes.map(n => '📌 ' + n)].filter(Boolean).join('\n\n');
    return r;
  }
  const factsBlock = f => `【網頁已算好的結果】\n${f.lines.map(x => '- ' + x).join('\n')}\n網頁已經把這張可以拉的互動圖放在你的回答上方。以上數字是固定事實，請直接照抄來說明，不要自己重算出別的數字；不要說你無法提供圖，也不要再輸出同一種圖。`;
  /* 把 AI 的文字和網頁的圖組成一則回答：數字對不上時明講以圖為準 */
  function compose(site, facts, body) {
    if (site && site.card) body = CARDASK.dropDiagrams(body);
    const bad = facts ? CARDASK.check(CARDS.plain(body), facts) : [];
    return { bad, text: [site && site.md, bad.length ? `⚠️ **以上面的圖為準。**下面 AI 的文字和網頁算的不一樣：${bad.join('；')}。` : '', body].filter(Boolean).join('\n\n') };
  }
  function qBlock(q, todo) {
    const ex = Store.EX[q.exam];
    const ch = (q.choices || []).map((c, i) => `${QV.labelOf(q, i)}. ${plain(c)}`).join('\n');
    return `【目前在看的題目】（${ex ? QV.exLabel(ex) : ''}・第 ${q.n} 題）\n${plain(q.stem)}\n${ch}\n正確答案：${q.ans}${q.ex ? '\n題庫詳解：' + plain(q.ex) : ''}${todo ? '\n' + TODO : ''}`;
  }
  /* 學習模式目前的頁面（不在課程裡就是 null） */
  const page = () => (typeof LEARN_UI !== 'undefined' && LEARN_UI.pageCtx && LEARN_UI.pageCtx()) || null;
  // 送像素而非本機路徑；畫布保留底圖，另外繪上頁面目前顯示的編號。
  async function imagePart(item) {
    const render = src => new Promise((resolve, reject) => {
      const im = new Image(), timer = setTimeout(() => { im.src = ''; reject(new Error('圖片讀取逾時')); }, 12000);
      if (!src.startsWith('file:')) im.crossOrigin = 'anonymous';
      im.onload = () => {
        clearTimeout(timer);
        try {
          const scale = Math.min(1, 2048 / Math.max(im.naturalWidth, im.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(im.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(im.naturalHeight * scale));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
          const radius = Math.max(11, Math.round(Math.min(canvas.width, canvas.height) / 45));
          for (const pin of item.pins || []) {
            const x = pin.x / 100 * canvas.width, y = pin.y / 100 * canvas.height;
            ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = '#ffcf4a'; ctx.fill(); ctx.strokeStyle = '#d44836'; ctx.lineWidth = Math.max(2, radius / 6); ctx.stroke();
            ctx.fillStyle = '#21190d'; ctx.font = `bold ${radius}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pin.label, x, y, radius * 1.8);
          }
          let url = canvas.toDataURL('image/jpeg', .9);
          if (url.length > 2100000) url = canvas.toDataURL('image/jpeg', .7);
          if (url.length > 2100000) throw new Error('圖片太大，請先縮小圖片');
          resolve({ type: 'image_url', image_url: { url } });
        } catch (e) { reject(e); }
      };
      im.onerror = () => { clearTimeout(timer); reject(new Error('無法讀取圖片')); };
      im.src = src;
    });
    try { return await render(item.src); }
    catch (e) {
      const base = new URL('.', location.href).href, assets = window.CLOUD_CFG?.assets;
      if (location.protocol === 'file:' && assets && item.src.startsWith(base)) return render(new URL(item.src.slice(base.length), assets).href);
      throw e;
    }
  }
  async function pageContent(full, pg) {
    const images = pg?.images || [];
    if (!images.length) return full;
    if (images.length > 8) throw new Error('這頁超過 8 張圖片，請先用單元篩選或收合部分筆記，再提問。');
    const parts = await Promise.all(images.map(imagePart));
    if (parts.reduce((n, x) => n + x.image_url.url.length, 0) > 7800000) throw new Error('這頁圖片總量太大，請先收合部分筆記，再提問。');
    return [{ type: 'text', text: full + '\n\n【本次附圖】\n' + images.map((im, i) => `圖 ${i + 1}：${im.label}${im.pins?.length ? '；編號位置：' + im.pins.map(p => `${p.label}（距左${p.x.toFixed(1)}%、距上${p.y.toFixed(1)}%）`).join('、') : ''}`).join('\n') }, ...parts];
  }
  const EASY = '請把這一頁講得更好懂：先用一句話說重點、舉一個生活比喻，再一步一步慢慢解釋，最後提醒我容易搞錯的地方。';
  const EASY_Q = '這題我還沒作答，請把這題要用到的觀念講得更好懂，告訴我該怎麼想，但先不要告訴我答案。';
  function askPage() {
    const pg = page(); if (!pg) { U.toast('請先打開學習模式的課程'); return; }
    send(pg.todo ? EASY_Q : EASY, { page: pg, show: '✨ 把這頁講得更好懂' });
  }
  // 萬一還是寫了 LaTeX（$...$），轉成一般文字
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const deTex = t => t.replace(/\$\$?([^$\n]{1,200}?)\$\$?/g, (m, x) => x
    .replace(/\\(?:text|mathrm|mathbf)\{([^}]*)\}/g, '$1').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
    .replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\approx/g, '≈').replace(/\\pm/g, '±').replace(/\\(?:to|rightarrow)/g, '→')
    .replace(/_\{?(\d)\}?/g, (a, d) => SUB[d]).replace(/\^\{?2\}?/g, '²').replace(/[{}\\]/g, '').trim());
  function splitKw(text) {
    text = text.split(/(^[ \t]*```a2ui[\s\S]*?(?:^[ \t]*```[ \t]*$|(?![\s\S])))/m).map((x, i) => i % 2 ? x : deTex(x)).join('');   // 互動卡的 JSON 不動
    const m = text.match(/\n?[ \t*#>]*查證關鍵字[:：]\s*([^\n]*)\s*$/);
    if (!m) return { text: text.trim(), kw: null };
    const [zh, en] = m[1].replace(/\*+/g, '').split(/[｜|]/);
    const sp = s => (s || '').split(/[,，、;；]/).map(x => x.trim()).filter(Boolean).slice(0, 4);
    return { text: text.slice(0, m.index).trim(), kw: { zh: sp(zh), en: sp(en) } };
  }
  async function send(text, opt = {}) {
    text = String(text || '').trim();
    if (!text || S.busy) return;
    const c = cfg();
    if (!c || !CLOUD.signedIn) { await refreshStatus(); U.toast('請先登入雲端帳號'); return; }
    if (S.st && S.st.reason === 'blocked') { U.toast('這個帳號的 AI 助教已被停用'); return; }
    let pg = opt.noCtx ? null : (opt.page || page());
    // 3D 動畫頁：送出前向頁面要一次最新的拉桿數值與畫面截圖
    if (pg && pg.refresh) { if (S.fresh) return; S.fresh = true; try { pg = (await pg.refresh()) || pg; } catch (e) {} finally { S.fresh = false; } if (S.busy) return; }
    // 附上的題目：手動附的那題，加上學習頁面正在做的題庫題（同一題只附一次）
    const qs = opt.noCtx ? [] : [...new Set([pg && pg.qid, S.q].filter(Boolean))].map(id => Store.Q[id]).filter(Boolean);
    const q = qs[0] || null;
    // 頁面／題目內容與學生的問句分開計分（見 search）；「講得更好懂」這種固定按鈕沒有自己的主題，只用頁面。略過頁面本身那張卡
    const subj = pg ? pg.subj : q && Store.EX[q.exam] && Store.EX[q.exam].subj;
    const query = [pg && pg.query, ...qs.map(x => `${plain(x.stem)}\n${x.tag || ''}\n${x.tag || ''}`)].filter(Boolean).join('\n') || text;
    const refs = opt.noCtx ? [] : search(query, subj, new Set([...qs.map(x => x.id), ...(pg ? pg.skip : [])]), query === text || opt.page ? '' : text);
    const ref = refs.length ? '【參考資料】\n' + refs.map((r, i) => `[${i + 1}]（${r.k === 'q' ? '題庫' : '教材'}｜${r.title}）\n${r.text}`).join('\n\n') + '\n\n' : opt.noCtx ? '' : '【參考資料】\n（這次在題庫與教材裡沒有找到相關內容。）\n\n';
    const pgText = pg ? plain(pg.text) + (pg.todo && !pg.qid ? '\n' + TODO : '') + '\n\n' : '';
    const fmt = formatFor(text, opt, pg && pg.todo);
    const full = (opt.raw ? text : `${ref}${pgText}${qs.map(x => qBlock(x, pg && pg.todo && x.id === pg.qid) + '\n\n').join('')}【問題】\n${text}`) + (fmt && '\n\n' + fmt);
    // 之前的對話（只帶成功的一問一答，問題不含參考資料，省字數）
    let hist = [];
    for (let i = 0; i < S.msgs.length - 1; i++) {
      const u = S.msgs[i], a = S.msgs[i + 1];
      if (u.role === 'user' && a.role === 'assistant' && !a.err && !a.pending) { hist.push({ role: 'user', content: u.plain }, { role: 'assistant', content: CARDS.plain(a.text) }); i++; }
    }
    hist = hist.slice(-HISTORY);
    const site = siteCard(text, opt, pg && pg.todo);
    const userMsg = { role: 'user', show: opt.show || text, plain: pg ? `${pgText}【問題】\n${text}` : text, q: q && q.id, pageLabel: pg && pg.label, lessonCtx: typeof LEARN_UI !== 'undefined' && LEARN_UI.curPage(), imageCount: 0 };
    S.msgs.push(userMsg);
    const pending = { role: 'assistant', pending: true, t0: Date.now(), site };
    S.msgs.push(pending); S.busy = true; draw();
    try {
      let facts = null;
      if (site && site.card) try { await CARDS.ready(); facts = A2UI.facts(site.component, site.values); } catch (e) {}
      const content = await pageContent(facts ? full + '\n\n' + factsBlock(facts) : full, pg);
      userMsg.imageCount = pg?.images?.length || 0;
      const currentChars = typeof content === 'string' ? content.length : content.reduce((n, part) => n + (part.text?.length || 0), 0);
      while (hist.length && hist.reduce((n, m) => n + m.content.length, 0) + currentChars + SYSTEM().length > 39500) hist.splice(0, 2);
      const tk = await CLOUD.token();
      const r = await fetch(endpoint(c), { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' },
        body: JSON.stringify({ system: SYSTEM(), messages: [...hist, { role: 'user', content }] }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = { login: '登入已過期，請重新登入。', blocked: `這個帳號（${j.email || CLOUD.email || ''}）的 AI 助教已被停用。`, quota: `今天的 ${j.limit || ''} 次已經用完，明天（台灣時間 0 點）會重置。`,
          vision_unavailable: '能看圖的 AI 服務目前無法回答，這次不扣次數，請稍後再試。', all_failed: '所有 AI 服務都暫時無法回答（可能都在忙或額度用完），這次不扣次數，請稍後再試。', bad_request: '問題或附帶圖文超過上限或格式不符，請縮小範圍後再試。' }[j.error] || `發生錯誤（HTTP ${r.status}）。`;
        Object.assign(pending, { pending: false, err: true, text: msg, detail: j.tried });
        if (j.error === 'login' || j.error === 'blocked' || j.error === 'quota') refreshStatus();
      } else {
        let { text: body, kw } = splitKw(String(j.text || ''));
        if ((opt.steps || CARDASK.wantsSteps(text)) && !opt.raw && !opt.page && !opt.table && !opt.flow && !wantsTable(text)) body = CARDASK.steps(body, (opt.topic || text).slice(0, 40)) || body;
        const made = compose(site, facts, body);
        if (!site && askDiagram(text, opt) && !opt.raw && !opt.page && !CARDS.has(body)) made.text += '\n\n📌 這次沒有放互動圖：網頁只會畫薄透鏡成像、眼鏡換隱形眼鏡、光線折射這三種。可以按下面的「🔭 互動圖」選一種、填數值。';
        Object.assign(pending, { pending: false, text: made.text, mismatch: made.bad.length, kw, refs, provider: j.provider, model: j.model, truncated: j.truncated, q: q && q.id, ask: text });
        if (S.st && S.st.allowed) { S.st.remaining = j.remaining; S.st.limit = j.limit; if (j.used != null) S.st.used = j.used; paintStatus(); }
      }
    } catch (e) {
      Object.assign(pending, { pending: false, err: true, text: '這次未送出或連線未完成：' + e.message });
    }
    const pictureTerm = !pending.err && !site && /長怎樣|長什麼樣|的圖|看圖|照片/.test(text) ? PICFIND.findTerms(text)[0] : null;
    if (pictureTerm) pending.pictureNote = pictureTerm.zh || pictureTerm.en;
    S.busy = false; draw();
    if (typeof FRESH !== 'undefined') FRESH.check();
    if (pictureTerm) PICFIND.open(pictureTerm);
  }

  /* ---------- 查證：維基百科＋PubMed（網頁直接查，不扣次數） ---------- */
  async function verify(m) {
    const kw = m.kw || { zh: [m.ask || ''], en: [] };
    m.ver = { loading: true }; draw();
    const enQ = kw.en.slice(0, 3).join(' ');
    // 維基百科：先找標題完全相符的條目（含重新導向），找不到才用搜尋，且只留標題或摘要真的含關鍵字的結果；中文版＋英文版
    const W = 'wikipedia.org/w/api.php?action=query&format=json&origin=*';
    const item = (lang, title, snip) => ({ src: lang === 'zh' ? '維基百科' : 'Wikipedia', title, snip: decode(plain(snip || '')),
      url: lang === 'zh' ? `https://zh.wikipedia.org/zh-tw/${encodeURIComponent(title)}` : `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` });
    const wikiExact = async (lang, ts) => {
      if (!ts.length) return { hit: [], found: new Set() };
      const j = await (await fetch(`https://${lang}.${W}&redirects=1&prop=extracts&exintro=1&explaintext=1&exchars=200&titles=${encodeURIComponent(ts.join('|'))}`)).json();
      const qy = j.query || {}, found = new Set();
      [...(qy.normalized || []), ...(qy.redirects || [])].forEach(x => found.add(x.from));
      const hit = Object.values(qy.pages || {}).filter(p => p.pageid && !('missing' in p)).map(p => { found.add(p.title); return item(lang, p.title, p.extract); });
      return { hit, found };
    };
    const wikiSearch = async (lang, t) => {
      const j = await (await fetch(`https://${lang}.${W}&list=search&srlimit=3&srsearch=${encodeURIComponent(t)}`)).json();
      return ((j.query && j.query.search) || []).filter(x => (x.title + plain(x.snippet)).toLowerCase().includes(t.toLowerCase())).slice(0, 1).map(x => item(lang, x.title, x.snippet));
    };
    const wiki = async () => {
      const zh = kw.zh.slice(0, 3), en = kw.en.slice(0, 2);
      const [a, b] = await Promise.all([wikiExact('zh', zh), wikiExact('en', en)]);
      const miss = zh.filter(t => !a.found.has(t));
      const more = (await Promise.all(miss.map(t => wikiSearch('zh', t).catch(() => [])))).flat();
      const seen = new Set();
      return [...a.hit, ...more, ...b.hit].filter(x => !seen.has(x.url) && seen.add(x.url)).slice(0, 5);
    };
    const pubmed = async () => {
      if (!enQ) return [];
      const base = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
      let ids = [];
      for (const term of [enQ, kw.en.slice(0, 2).join(' '), kw.en[0]].filter(Boolean)) {
        const j = await (await fetch(`${base}esearch.fcgi?db=pubmed&retmode=json&retmax=3&sort=relevance&term=${encodeURIComponent(term)}`)).json();
        ids = (j.esearchresult && j.esearchresult.idlist) || []; if (ids.length) break;
      }
      if (!ids.length) return [];
      const s = await (await fetch(`${base}esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}`)).json();
      return ids.map(id => s.result && s.result[id]).filter(Boolean).map(x => ({ src: 'PubMed', title: decode(x.title), snip: [x.fulljournalname || x.source, (x.pubdate || '').slice(0, 4)].filter(Boolean).join('・'), url: `https://pubmed.ncbi.nlm.nih.gov/${x.uid}/` }));
    };
    const [a, b] = await Promise.allSettled([wiki(), pubmed()]);
    m.ver = { items: [...(a.value || []), ...(b.value || [])], fail: [a, b].filter(x => x.status === 'rejected').length, kw };
    draw();
  }
  function compare(m) {
    const items = (m.ver && m.ver.items) || []; if (!items.length) return;
    const src = items.map((x, i) => `(${i + 1}) ${x.src}「${x.title}」${x.snip ? '：' + x.snip : ''}`).join('\n');
    send(`請對照下面查到的外部資料，檢查你上一則回答有沒有錯誤或需要補充的地方；兩邊不一致時說明可能的原因與哪個比較可信。外部資料只有標題與摘要片段，資訊不足時請直說。\n\n【外部資料】\n${src}`,
      { noCtx: true, raw: true, show: '🔎 請對照查到的外部資料，檢查上一則回答' });
  }

  /* ---------- 畫面 ---------- */
  const cite = (html, n) => html.replace(/\[(\d{1,2})\]/g, (s, k) => +k >= 1 && +k <= n ? `<a class="ai-cite" data-ref="${k}">[${k}]</a>` : `<span class="ai-badcite" title="AI 標了不存在的出處，這句請自行查證">[${k}？無此出處]</span>`);
  function msgHTML(m, i) {
    if (m.role === 'user') return `<div class="ai-msg me"><div class="ai-bub">${U.esc(m.show)}${m.pageLabel ? `<div class="ai-pg dim">📖 ${U.esc(m.pageLabel)}${m.imageCount ? `・附 ${m.imageCount} 張圖片` : '・附文字'}</div>` : ''}</div></div>`;
    const own = m.site ? U.md(m.site.md, { scrollTables: true }) : '';
    if (m.pending && own) return `<div class="ai-msg bot" data-i="${i}"><div class="ai-bub">${own}<p class="dim">圖由網頁直接算好；AI 說明思考中…<span class="ai-sec" data-t0="${m.t0}"></span></p></div></div>`;
    if (m.pending) return `<div class="ai-msg bot"><div class="ai-bub dim">思考中…<span class="ai-sec" data-t0="${m.t0}"></span><br><small>忙碌時會自動換下一個 AI 服務</small></div></div>`;
    if (m.err) return `${own ? `<div class="ai-msg bot" data-i="${i}"><div class="ai-bub">${own}<p class="dim small-t">圖由網頁直接計算，不受下面的連線問題影響。</p></div></div>` : ''}<div class="ai-msg bot"><div class="ai-bub err">${U.esc(m.text)}${m.detail && m.detail.length ? `<details class="small-t"><summary>詳細</summary>${m.detail.map(U.esc).join('<br>')}</details>` : ''}</div></div>`;
    const refs = m.refs || [];
    const ver = m.ver;
    return `<div class="ai-msg bot" data-i="${i}"><div class="ai-bub">${cite(U.md(m.text, { scrollTables: true }), refs.length)}${m.truncated ? '<p class="dim small-t">（回答太長被截斷了，可以請它「繼續」）</p>' : ''}
      ${m.pictureNote ? `<p class="dim small-t">已為你找出「${U.esc(m.pictureNote)}」的圖</p>` : ''}
      ${refs.length ? `<div class="ai-refs">${refs.map((r, k) => `<button class="ai-ref" data-ref="${k + 1}" title="${U.esc(r.title)}">[${k + 1}] ${r.k === 'q' ? '📝' : '📘'} ${U.esc(r.title)}</button>`).join('')}</div>` : ''}
      <div class="ai-foot"><span class="dim">${U.esc(m.provider || '')}${m.model ? '・' + U.esc(m.model) : ''}</span><span class="grow"></span>
        ${/^\s*:::\s*flow(?:\s|$)/m.test(m.text) ? '<button class="px-btn small" data-act="copy-flow">📋 複製流程</button>' : ''}${/^\s*\|/m.test(m.text) ? '<button class="px-btn small" data-act="copy-table">📋 複製表格</button>' : ''}<button class="px-btn small" data-act="star">${typeof LEARN_UI !== 'undefined' && LEARN_UI.aiFind(m.ask || S.msgs[i - 1]?.show || '', m.text) ? '★ 已收藏' : '☆ 收藏'}</button><button class="px-btn small" data-act="picture">🖼 看圖</button><button class="px-btn small" data-act="verify" ${ver && ver.loading ? 'disabled' : ''}>🔎 查證</button><button class="px-btn small" data-act="copy">複製</button></div>
      ${ver ? ver.loading ? '<div class="ai-ver dim small-t">查詢維基百科與 PubMed…</div>' : `<div class="ai-ver small-t">
        <div class="dim">關鍵字：${U.esc([...(ver.kw.zh || []), ...(ver.kw.en || [])].join('、') || '（無）')}</div>
        ${ver.items.length ? ver.items.map(x => `<div class="ai-vi"><b>${x.src}</b> <a href="${U.esc(x.url)}" target="_blank" rel="noopener">${U.esc(x.title)}</a>${x.snip ? `<div class="dim">${U.esc(x.snip.slice(0, 160))}</div>` : ''}</div>`).join('')
          : `<div class="dim">沒有找到相關的外部資料${ver.fail ? '（部分查詢失敗）' : ''}。</div>`}
        ${ver.items.length ? '<button class="px-btn small mt" data-act="compare">🤖 請 AI 對照這些來源（用 1 次）</button>' : ''}
        <div class="dim">外部資料可能用簡體、英文或不同教科書的用語；考試以老師講義為準。</div></div>` : ''}
    </div></div>`;
  }
  /* 平常捲到最底；最後一則是網頁放的圖時，停在問題那裡，一眼就看到圖 */
  function settle() {
    const m = S.msgs[S.msgs.length - 1], me = m && m.site && !m.ver && [...list.querySelectorAll('.ai-msg.me')].pop();
    list.scrollTop = me ? list.scrollTop + me.getBoundingClientRect().top - list.getBoundingClientRect().top - 4 : list.scrollHeight;
  }
  function draw() {
    if (!panel) return;
    list.innerHTML = S.msgs.length ? S.msgs.map(msgHTML).join('') : `<div class="ai-empty dim small-t">
      <p>可以問觀念、問題目為什麼選這個答案、請它出類似題或整理重點。</p>
      <p>回答會先參考這個遊戲裡的題庫與教材，並標出處 [1]；點出處可以直接打開那一題或那一課。</p>
      <p>想一步一步看，就說「一步一步算給我看」；想自己拉數值，就按「互動圖」或直接說「給我互動圖，薄透鏡 5D，物體在前面 35 公分」（薄透鏡成像、眼鏡換隱形眼鏡、光線折射）。</p>
      <p>教材沒寫到的，它會直接說「教材沒有寫到」；想聽一般知識就回「請補充」。</p>
      <p>AI 也會出錯，重要的內容請對照講義，或按 🔎 查證。</p></div>`;
    if (typeof GLOSS !== 'undefined') list.querySelectorAll('.ai-msg.bot[data-i] .ai-bub').forEach(el => GLOSS.scan(el));
    settle();
    // 每則回答記住自己的卡片看到哪裡，重畫後接著看
    list.querySelectorAll('.ai-msg.bot[data-i]').forEach(el => { const m = S.msgs[+el.dataset.i]; if (m) CARDS.mount(el, { states: m.cards ||= {}, refs: (m.refs || []).length, after: () => { if (el.isConnected && m === S.msgs[S.msgs.length - 1]) settle(); } }); });
    sendBtn.disabled = S.busy;
    const q = S.q && Store.Q[S.q];
    ctxEl.hidden = !q;
    if (q) { const ex = Store.EX[q.exam]; ctxEl.innerHTML = `<span>📎 一起附上：${U.esc(ex ? QV.exLabel(ex).replace(/^【[^】]*】\s*/, '') : '')}・第 ${U.esc(q.n)} 題</span><button class="ai-x" data-act="unq" title="不附這題">✕</button>`; }
    drawPage();
  }
  /* 「把這頁講得更好懂」：只在學習模式的課程裡出現，換頁時跟著更新 */
  function drawPage() {
    if (!panel) return;
    const pg = page();
    pageEl.hidden = !pg;
    if (!pg) return;
    pageEl.innerHTML = `<button class="px-btn small blue" data-act="page" ${S.busy ? 'disabled' : ''}>✨ 把這頁講得更好懂</button><span class="dim" title="${U.esc(pg.label)}">📖 ${U.esc(pg.label)}・提問會附本頁文字${pg.images?.length ? `與 ${pg.images.length} 張圖` : ''}</span>`
      + (pg.quick?.length ? `<div class="aip-quick">${pg.quick.map(q => `<button class="px-btn small" data-act="quick" data-q="${U.esc(q)}" ${S.busy ? 'disabled' : ''}>${U.esc(q)}</button>`).join('')}</div>` : '');
  }
  document.addEventListener('learnpage', () => { if (panel && !panel.hidden) drawPage(); });
  setInterval(() => { if (panel && !panel.hidden) U.$$('.ai-sec', panel).forEach(e => { e.textContent = `（${Math.round((Date.now() - +e.dataset.t0) / 1000)} 秒）`; }); }, 1000);

  function openRef(m, k) {
    const r = (m.refs || [])[k - 1]; if (!r) return;
    if (r.k === 'q') { const q = Store.Q[r.id]; if (q) QV.practiceModal(q); }
    else { App.go('learn', { pack: r.pack }); }
  }
  async function bookmark(m, i) {
    if (typeof LEARN_UI === 'undefined') return;
    const q = m.ask || S.msgs[i - 1]?.show || '', found = LEARN_UI.aiFind(q, m.text);
    if (found) { panel.style.zIndex = '49'; try { if (await U.confirm('取消收藏', '確定要移除這則 AI 問答？')) { LEARN_UI.aiUnstar(found[0]); draw(); } } finally { panel.style.zIndex = ''; } return; }
    const packs = LEARN_UI.lessonPacks.filter(p => C.SUBJECTS[p.subject] && p.lessons?.length);
    if (!packs.length) { U.toast('目前沒有可收藏的課程'); return; }
    const preferred = LEARN_UI.curPage() || S.msgs[i - 1]?.lessonCtx || LEARN_UI.lastInfo();
    const initial = packs.find(p => p.id === preferred?.p && p.lessons.some(l => l.id === preferred.l)) || packs[0];
    const body = U.h('<div class="ai-star-form col"><label>科目 <select class="px-in" data-field="subject"></select></label><label>單元 <select class="px-in" data-field="pack"></select></label><label>課 <select class="px-in" data-field="lesson"></select></label></div>');
    const sub = body.querySelector('[data-field=subject]'), pack = body.querySelector('[data-field=pack]'), lesson = body.querySelector('[data-field=lesson]');
    const opts = (select, items, selected) => { select.innerHTML = items.map(([v, t]) => `<option value="${U.esc(v)}">${U.esc(t)}</option>`).join(''); if (selected) select.value = selected; };
    const setLessons = selected => { const p = packs.find(x => x.id === pack.value); opts(lesson, p.lessons.map(l => [l.id, l.title]), selected); };
    const setPacks = (selected, lid) => { opts(pack, packs.filter(p => p.subject === sub.value).map(p => [p.id, p.title]), selected); setLessons(lid); };
    opts(sub, [...new Set(packs.map(p => p.subject))].map(id => [id, C.SUBJECTS[id].name]), initial.subject);
    setPacks(initial.id, preferred?.p === initial.id ? preferred.l : null);
    sub.onchange = () => setPacks(); pack.onchange = () => setLessons();
    const dialog = U.modal({ title: '收藏 AI 問答', body, narrow: true, buttons: [{ label: '取消' }, { label: '收藏', cls: 'gold', onClick: () => { if (LEARN_UI.aiStar({ p: pack.value, l: lesson.value, q, a: m.text })) { U.toast('已收藏到知識筆記'); draw(); } } }] });
    dialog.el.parentElement.style.zIndex = '100';
  }
  function build() {
    panel = U.h(`<div id="aiPanel" class="aip" hidden tabindex="-1">
      <div class="aip-head"><span>💬 AI 助教${typeof FRESH !== 'undefined' && FRESH.cur ? ` <small class="dim aip-ver">v${FRESH.cur}</small>` : ''}</span><span class="grow"></span><button class="aip-btn" data-act="new" title="新對話">🗑</button><button class="aip-btn" data-act="close" title="關閉（Esc）">✕</button></div>
      <div class="aip-st small-t"></div>
      <div class="aip-list"></div>
      <div class="aip-ctx small-t" hidden></div>
      <div class="aip-page small-t" hidden></div>
      <form class="ai-table-form" hidden><label>要比較的東西</label><div class="ai-table-items"><input class="px-in" placeholder="項目 1" required><input class="px-in" placeholder="項目 2" required></div><button type="button" class="px-btn small" data-act="table-add">＋ 新增項目</button><label>比較哪些面向（可留空，讓 AI 決定）<input class="px-in" name="aspects"></label><button class="px-btn small gold" type="submit">做表格 ▶</button></form>
      <form class="ai-flow-form" hidden><label>要畫什麼的途徑／流程<input class="px-in" name="topic" placeholder="例如：瞳孔光反射" required></label><label>起點（可留空）<input class="px-in" name="start"></label><label>終點（可留空）<input class="px-in" name="end"></label><button class="px-btn small gold" type="submit">畫流程圖 ▶</button></form>
      <form class="ai-card-form ai-steps-form" hidden><label>想一步一步看什麼<input class="px-in" name="topic" placeholder="例如：瞳孔光反射、−10 D 換隱形眼鏡" required></label><button class="px-btn small gold" type="submit">做步驟卡 ▶</button></form>
      <form class="ai-card-form ai-diagram-form" hidden><label>要哪一種圖<select class="px-in" name="kind"></select></label><div class="ai-diagram-fields"></div><p class="dim small-t">空白的欄位會用預設值，畫好後還可以自己拉。</p><button class="px-btn small gold" type="submit">畫互動圖 ▶</button></form>
      <div class="aip-in"><textarea rows="2" placeholder="輸入問題（Enter 送出，Shift+Enter 換行）"></textarea><button class="px-btn gold" data-act="send">送出</button><div class="aip-tools"><button class="px-btn small" data-act="table">📊 比較表</button><button class="px-btn small" data-act="flow">➜ 流程圖</button><button class="px-btn small" data-act="steps">👣 步驟卡</button><button class="px-btn small" data-act="diagram">🔭 互動圖</button></div></div>
    </div>`);
    document.body.appendChild(panel);
    list = U.$('.aip-list', panel); inp = U.$('textarea', panel); sendBtn = U.$('[data-act="send"]', panel); stEl = U.$('.aip-st', panel); ctxEl = U.$('.aip-ctx', panel); pageEl = U.$('.aip-page', panel);
    const tableForm = U.$('.ai-table-form', panel), tableItems = U.$('.ai-table-items', panel);
    const flowForm = U.$('.ai-flow-form', panel), stepsForm = U.$('.ai-steps-form', panel), diagramForm = U.$('.ai-diagram-form', panel), forms = [tableForm, flowForm, stepsForm, diagramForm];
    // 四個小表單一次只開一個；回傳現在是不是打開的
    const openForm = f => { const show = f.hidden; forms.forEach(x => { x.hidden = x !== f || !show; }); return show; };
    let draft = '';   // 表單從輸入框帶入的字，送出後清掉輸入框
    const usedDraft = () => { if (draft && inp.value.trim() === draft) inp.value = ''; draft = ''; };
    stepsForm.onsubmit = e => { e.preventDefault(); if (S.busy) return; const topic = stepsForm.elements.topic.value.trim(); if (!topic) return; stepsForm.hidden = true; usedDraft(); stepsForm.reset(); send(`請一步一步說明：${topic}`, { steps: true, topic }); };
    // 物體一律填「透鏡前方幾公分」的正數，不用自己想正負號
    const KINDS = {
      ThinLensDiagram: { name: '薄透鏡成像', fields: [['power', '透鏡屈光力（D，凹透鏡填負的）', '5'], ['objectDistance', '物體在透鏡前方幾公分', '30']], say: v => ['薄透鏡', v.power && `${v.power} D`, v.objectDistance && (/^-/.test(v.objectDistance) ? `虛物在透鏡後方 ${v.objectDistance.slice(1)} 公分` : `物體在透鏡前方 ${v.objectDistance} 公分`)] },
      VertexDistanceDiagram: { name: '眼鏡換隱形眼鏡', fields: [['spectaclePower', '眼鏡度數（D，近視填負的）', '-10'], ['vertexDistance', '頂點距離（mm）', '12']], say: v => ['眼鏡換隱形眼鏡', v.spectaclePower && `${/^[+-]/.test(v.spectaclePower) ? '' : '+'}${v.spectaclePower} D`, v.vertexDistance && `頂點距離 ${v.vertexDistance} mm`] },
      RefractionDiagram: { name: '光線折射與全反射', fields: [['n1', '光從哪裡來：折射率', '1.33'], ['n2', '進到哪裡：折射率', '1'], ['incidenceAngle', '入射角（度，從法線量）', '30']], say: v => ['光線折射', v.n1 && `n1 = ${v.n1}`, v.n2 && `n2 = ${v.n2}`, v.incidenceAngle && `入射角 ${v.incidenceAngle} 度`] },
    };
    const kindSel = diagramForm.elements.kind, fieldsEl = U.$('.ai-diagram-fields', panel);
    kindSel.innerHTML = Object.entries(KINDS).map(([k, x]) => `<option value="${k}">${x.name}</option>`).join('');
    const drawFields = (values = {}) => { fieldsEl.innerHTML = KINDS[kindSel.value].fields.map(([k, label, eg]) => `<label>${label}<input class="px-in" name="${k}" autocomplete="off" placeholder="預設 ${eg}" value="${values[k] ?? ''}"></label>`).join(''); };
    kindSel.onchange = () => drawFields(); drawFields();
    diagramForm.onsubmit = e => {
      e.preventDefault(); if (S.busy) return;
      const kind = KINDS[kindSel.value], v = {};
      for (const [k, label] of kind.fields) { const el = diagramForm.elements[k], x = CARDASK.norm(el.value).trim().replace(/\s*(?:D|cm|mm|公分|度|°)$/i, ''); if (x && !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(x)) { U.toast(`「${label}」請填數字`); el.focus(); return; } v[k] = x; }
      diagramForm.hidden = true; usedDraft(); send(`給我互動圖：${kind.say(v).filter(Boolean).join('，')}`, { diagram: true }); drawFields();
    };
    flowForm.onsubmit = e => { e.preventDefault(); if (S.busy) return; const topic = flowForm.elements.topic.value.trim(); if (!topic) return; const start = flowForm.elements.start.value.trim(), end = flowForm.elements.end.value.trim(); flowForm.hidden = true; send(`請畫出${topic}的途徑／流程${start ? `，起點：${start}` : ''}${end ? `，終點：${end}` : ''}`, { flow: true }); };
    tableForm.onsubmit = e => { e.preventDefault(); if (S.busy) return; const items = [...tableItems.querySelectorAll('input')].map(x => x.value.trim()).filter(Boolean); if (items.length < 2) { U.toast('請輸入至少兩個比較項目'); return; } const aspects = tableForm.elements.aspects.value.trim(); tableForm.hidden = true; send(`請用表格比較：${items.join('、')}${aspects ? `（面向：${aspects}）` : ''}`, { table: true }); };
    panel.addEventListener('click', e => {
      const a = e.target.closest('[data-act],[data-ai],[data-ref]'); if (!a) return;
      const mEl = a.closest('[data-i]'), m = mEl && S.msgs[+mEl.dataset.i];
      if (a.dataset.ref && m) return openRef(m, +a.dataset.ref);
      if (a.dataset.ai === 'login') return CLOUD.open();
      switch (a.dataset.act) {
        case 'send': return go();
        case 'flow': if (openForm(flowForm)) flowForm.elements.topic.focus(); return;
        case 'table': if (openForm(tableForm)) tableItems.querySelector('input').focus(); return;
        case 'steps': if (openForm(stepsForm)) { draft = inp.value.trim(); if (draft) stepsForm.elements.topic.value = draft; stepsForm.elements.topic.focus(); } return;
        case 'diagram': if (openForm(diagramForm)) {
          draft = inp.value.trim(); const r = draft && CARDASK.read(draft, { explicit: true });
          if (r) { kindSel.value = r.component; const v = { ...r.values }; if ('objectDistance' in v) v.objectDistance = -v.objectDistance; drawFields(v); } else draft = '';
          kindSel.focus();
        } return;
        case 'table-add': { const n = tableItems.children.length; if (n >= 6) return; const input = document.createElement('input'); input.className = 'px-in'; input.placeholder = `項目 ${n + 1}`; tableItems.appendChild(input); if (n + 1 === 6) a.disabled = true; input.focus(); return; }
        case 'page': return askPage();
        case 'quick': return send(a.dataset.q);
        case 'close': return toggle(false);
        case 'new': S.msgs = []; S.q = null; draw(); return;
        case 'unq': S.q = null; draw(); return;
        case 'star': return m && bookmark(m, +mEl.dataset.i);
        case 'picture': return m && PICFIND.choose(CARDS.plain(m.text), m.ask || S.msgs[+mEl.dataset.i - 1]?.show || '');
        case 'verify': return m && verify(m);
        case 'compare': return m && compare(m);
        case 'copy': if (m) navigator.clipboard && navigator.clipboard.writeText(CARDS.plain(m.text)).then(() => U.toast('已複製'), () => U.toast('無法複製')); return;
        case 'copy-flow': { if (!navigator.clipboard) { U.toast('無法複製'); return; } const flows = [...mEl.querySelectorAll('.md-flow')].map(flow => { const prev = flow.previousElementSibling; const label = prev && prev.tagName === 'P' && prev.children.length === 1 && prev.firstElementChild.tagName === 'STRONG' ? prev.innerText.trim() + '：' : ''; return label + [...flow.querySelectorAll('.md-fstep')].map(step => step.innerText.trim()).join(' → '); }); navigator.clipboard.writeText(flows.join('\n')).then(() => U.toast('已複製流程'), () => U.toast('無法複製')); return; }
        case 'copy-table': { const table = mEl.querySelector('table'); if (!table || !navigator.clipboard) { U.toast('無法複製'); return; } const tsv = [...table.rows].map(row => [...row.cells].map(cell => cell.innerText.replace(/[\t\r\n]+/g, ' ').trim()).join('\t')).join('\n'); navigator.clipboard.writeText(tsv).then(() => U.toast('已複製表格'), () => U.toast('無法複製')); return; }
      }
    });
    const go = () => { const t = inp.value; if (!t.trim() || S.busy) return; inp.value = ''; send(t); };
    // 視窗內的按鍵不要觸發作答快捷鍵
    panel.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') toggle(false);
      else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target === inp) { e.preventDefault(); go(); }
    });
    U.grip(panel, { key: 'ai', minW: 300, minH: 320, mobileH: true, apply: (w, h) => { panel.style.width = w + 'px'; panel.style.height = h + 'px'; }, reset: () => { panel.style.width = panel.style.height = ''; } });
    const head = U.$('.aip-head', panel);
    // 拖曳標題列移動（手機也可以：拖過之後就不再貼底，雙擊標題列回到原位）
    head.onpointerdown = e => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      try { head.setPointerCapture(e.pointerId); } catch (err) {}
      head.onpointermove = ev => {
        if (!panel.classList.contains('free')) { panel.classList.add('free'); if (innerWidth <= 640) panel.style.setProperty('--mh', Math.min(r.height, innerHeight - 60) + 'px'); }
        const w = panel.getBoundingClientRect().width;
        panel.style.left = U.clamp(ev.clientX - dx, 0, Math.max(0, innerWidth - w)) + 'px';
        panel.style.top = U.clamp(ev.clientY - dy, 0, innerHeight - 40) + 'px';
        panel.style.right = 'auto'; panel.style.bottom = 'auto';
      };
      head.onpointerup = head.onpointercancel = () => { head.onpointermove = head.onpointerup = head.onpointercancel = null; };
    };
    head.ondblclick = e => { if (e.target.closest('button')) return; panel.classList.remove('free'); panel.style.left = panel.style.top = panel.style.right = panel.style.bottom = ''; };
    draw();
  }
  function toggle(show) {
    if (!panel) build();
    if (show === undefined) show = panel.hidden;
    panel.hidden = !show;
    const b = document.getElementById('aiMini'); if (b) b.classList.toggle('on', show);
    if (show && S.owner !== CLOUD.email) { S.owner = CLOUD.email; S.msgs = []; }   // 換了帳號就清掉上一個人的對話
    if (show && typeof FRESH !== 'undefined') FRESH.check();
    if (show) { refreshStatus(); draw(); if (!matchMedia('(pointer:coarse)').matches) inp.focus(); }
  }
  /* 從題目詳解開啟：附上這題，並預填一個常見問法 */
  function askAbout(qid) {
    const q = Store.Q[qid]; if (!q) return toggle(true);
    toggle(true); S.q = q.id; draw();
    if (!inp.value.trim()) { inp.value = q.choices && q.choices.length ? `這題為什麼答案是 ${q.ans}？其他選項錯在哪？` : '請解釋這題的觀念與解法。'; inp.select(); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-askai]'); if (b) { e.preventDefault(); e.stopPropagation(); askAbout(b.dataset.askai); } });

  /* 頂部按鈕（toolmenu.js 會把它收進 ☰ 選單） */
  function mountMini() {
    const res = document.getElementById('topRes'); if (!res || document.getElementById('aiMini')) return;
    const b = document.createElement('button');
    b.className = 'px-btn small'; b.id = 'aiMini'; b.title = 'AI 助教'; b.textContent = '💬';
    b.onclick = () => toggle();
    res.appendChild(b);
  }
  mountMini();

  /* 從 3D 動畫頁的「💬 問 AI」開啟：當頁內容由 LEARN_UI.pageCtx() 提供，問題框預填一個快捷問句 */
  function openLab() {
    toggle(true);
    const pg = page();
    if (pg && pg.quick?.length && !inp.value.trim()) { inp.value = pg.quick[0]; if (!matchMedia('(pointer:coarse)').matches) inp.select(); }
  }
  return { open: () => toggle(true), toggle, askAbout, askPage, search, openLab };
})();
