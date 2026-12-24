/* 從學生的問句直接讀出要畫哪一種圖和數值，讓網頁自己放卡片，不必等 AI 決定；
 * 另外負責：核對 AI 文字裡的數字、把編號步驟轉成步驟卡。純文字處理，不碰畫面，可用 Node 測試（tools/ai-card-qa/ask.cjs）。
 * 原則：讀不到的數值用預設並說明；讀到互相衝突的就講出來，不偷偷決定。 */
const CARDASK = (() => {
  const CATALOG = 'quiz-dungeon:tutor-cards:1';
  const MEDIA = { 空氣: 1, 真空: 1, 水: 1.33, 玻璃: 1.5, 鑽石: 2.4 };
  const DEF = { ThinLensDiagram: { power: 5, objectDistance: -30 }, VertexDistanceDiagram: { spectaclePower: -10, vertexDistance: 12 }, RefractionDiagram: { n1: 1.33, n2: 1, incidenceAngle: 30 } };
  const RANGE = { power: [-20, 20], objectDistance: [-200, 60], spectaclePower: [-20, 20], vertexDistance: [0, 20], n1: [1, 2.5], n2: [1, 2.5], incidenceAngle: [0, 89] };
  const NAME = { power: ['屈光力', 'D'], objectDistance: ['物距', 'cm'], spectaclePower: ['眼鏡度數', 'D'], vertexDistance: ['頂點距離', 'mm'], n1: ['入射側折射率', ''], n2: ['折射側折射率', ''], incidenceAngle: ['入射角', '度'] };
  const say = (k, v) => `${NAME[k][0]} ${(['power', 'spectaclePower', 'objectDistance'].includes(k) && v > 0 ? '+' : '') + String(+v.toFixed(3)).replace('-', '−')}${NAME[k][1] ? ' ' + NAME[k][1] : ''}`;

  /* 全形轉半形、各種負號統一、中文數字（只在單位前）轉阿拉伯數字 */
  function cnNum(s) {
    const D = '零一二三四五六七八九', d = c => c === '兩' ? 2 : c === '〇' ? 0 : D.indexOf(c);
    const [a, b] = s.split('點'); let n = 0;
    if (/[十百]/.test(a)) { let cur = 0; for (const c of a) { if (c === '百') { n += (cur || 1) * 100; cur = 0; } else if (c === '十') { n += (cur || 1) * 10; cur = 0; } else cur = d(c); } n += cur; }
    else n = +[...a].map(d).join('');
    return b ? +`${n}.${[...b].map(d).join('')}` : n;
  }
  const UNIT = 'D(?![a-z])|屈光度|公分|厘米|公厘|毫米|公尺|米|cm|mm|m(?![a-z])|度|°';
  function norm(text) {
    return String(text || '').normalize('NFKC').replace(/[−–—﹣‐‑]/g, '-')
      .replace(new RegExp(`[零〇一二兩三四五六七八九十百]+(?:點[零〇一二三四五六七八九]+)?(?=\\s*(?:${UNIT}))`, 'gi'), cnNum)
      .replace(/(?:負|減)\s*(?=\d)/g, '-').replace(/正\s*(?=\d)/g, '+').replace(/([+-])\s+(?=\d)/g, '$1');
  }
  const N = '([+-]?\\d+(?:\\.\\d+)?|[+-]?\\.\\d+)';
  const LEN = `${N}\\s*(公分|厘米|公厘|毫米|公尺|米|cm|mm|m(?![a-z]))`;
  const inCm = (v, u) => v * (/^(公分|厘米|cm)$/i.test(u) ? 1 : /^(公厘|毫米|mm)$/i.test(u) ? 0.1 : 100);
  const all = (t, re) => [...t.matchAll(new RegExp(re, 'gi'))];
  const uniq = a => [...new Set(a)];
  /* 畫不出來的主題：交給 AI 用文字回答 */
  const UNSUPPORTED = /厚透鏡|面鏡|凹鏡|凸鏡|反射鏡|雙透鏡|兩[片個枚塊]|2[片個枚塊]|三[片個]|3[片個]|第[一二三12]片|組合|系統矩陣|稜鏡|散光|柱[鏡面]|眼軸|纖維|光纖/;

  function kindOf(t) {
    if (/隱形|頂點距離|隐形/.test(t)) return 'VertexDistanceDiagram';
    if (/入射角|折射角|臨界角|全反射|司乃耳|斯涅爾|snell/i.test(t) && !/透鏡/.test(t)) return 'RefractionDiagram';
    if (/透鏡|放大鏡|透镜|鏡片|物距|虛物|實物|lens/i.test(t)) return 'ThinLensDiagram';
    if (/折射|射[向入進到]|(?:從|由|自)(?:空氣|水|玻璃|鑽石|真空).{0,4}(?:進|到|往|射)/.test(t) && !/屈光|驗光|眼鏡|近視|遠視/.test(t)) return 'RefractionDiagram';
    return null;
  }

  function lens(t, r) {
    const concave = /凹透|負透鏡|發散透鏡|凹的?鏡片/.test(t), convex = /凸透|正透鏡|會聚透鏡|放大鏡/.test(t);
    let rest = t.replace(new RegExp(`(?:物|像)?(?:體|的)?(?:高度?|大小)\\s*(?:是|為|=|約)?\\s*${LEN}|${LEN}\\s*高`, 'gi'), ' ');
    const ps = uniq(all(rest, `${N}\\s*(?:D(?![a-z])|屈光度)`).map(m => m[1])), fm = rest.match(new RegExp(`(?:焦距|f['′]?\\d?)\\s*(?:是|為|=|約|:)?\\s*${LEN}`, 'i'));
    const sign = (raw, v) => {
      if (/^[+-]/.test(raw)) { if ((concave && v > 0) || (convex && v < 0)) r.notes.push(`文字寫${concave ? '凹（負）' : '凸（正）'}透鏡，數值卻是 ${raw}；先照數值畫，請確認。`); return v; }
      if (concave) { r.notes.push('凹透鏡的屈光力取負值。'); return -v; }
      return v;
    };
    if (ps.length) { r.values.power = sign(ps[0], +ps[0]); if (ps.length > 1) r.conflict.push(`讀到 ${ps.length} 個屈光力（${ps.join('、')} D），先用第一個。`); }
    if (fm) {
      const f = inCm(+fm[1], fm[2]); rest = rest.replace(fm[0], ' ');
      if (!ps.length && f) { r.values.power = sign(fm[1], 100 / f); r.notes.push(`由焦距換算屈光力：100 ÷ ${Math.abs(+f.toFixed(3))} cm。`); }
      else if (ps.length && f && Math.abs(Math.abs(100 / f) - Math.abs(r.values.power)) > .05) r.conflict.push('屈光力和焦距對不上，先用屈光力。');
    }
    // 像距是要反推的題目，不是起始值
    const image = new RegExp(`(?:像距|像(?:成|落|出現)?在|成像[在於]|v\\s*=)[^\\d,，。;；]{0,10}${LEN}`, 'i');
    if (image.test(rest)) { r.reverse = true; rest = rest.replace(image, ' '); }
    const ds = all(rest, LEN);
    if (ds.length) {
      const [whole, raw, u] = ds[0]; let d = inCm(+raw, u);
      const near = rest.slice(Math.max(0, ds[0].index - 14), ds[0].index + whole.length + 8);
      const behind = /虛物/.test(rest) || (/後[面方側]?|右[邊側]/.test(near) && !/前|左/.test(near)), explicit = /^[+-]/.test(raw);
      if (behind) { d = Math.abs(d); r.notes.push('物體在透鏡後方，當成虛物，物距取正值。'); }
      else if (!explicit) { d = -Math.abs(d); if (!/前|左|實物/.test(near)) r.notes.push('沒有寫物體在哪一側，當成透鏡前方的實物。'); }
      else if (d > 0) { if (/前|左/.test(near)) d = -d; else r.notes.push('物距寫成正值，照教材慣例當成虛物（透鏡後方）。'); }
      r.values.objectDistance = d;
      if (uniq(ds.map(x => inCm(+x[1], x[2]).toFixed(4))).length > 1) r.conflict.push(`讀到不只一個距離（${ds.map(x => x[0].trim()).join('、')}），先把 ${whole.trim()} 當物距。`);
    }
  }
  function vertex(t, r) {
    let rest = t;
    const dm = rest.match(new RegExp(`(?:頂點距離|鏡眼距離?|vertex(?: distance)?|d\\s*=)[^\\d]{0,6}${LEN}`, 'i')) || rest.match(new RegExp(LEN, 'i'));
    if (dm) { const x = dm.slice(1).filter(y => y !== undefined); r.values.vertexDistance = +(Math.abs(inCm(+x[0], x[1])) * 10).toFixed(4); rest = rest.replace(dm[0], ' '); }
    const myo = /近視/.test(t), hyp = /遠視/.test(t);
    const found = all(rest, `${N}\\s*(D(?![a-z])|屈光度|度)`).map(m => ({ raw: m[1], deg: m[2] === '度', v: +m[1] })).filter(x => !x.deg || Math.abs(x.v) >= 50);
    const ps = uniq(found.map(x => x.raw));
    if (ps.length) {
      const x = found[0]; let v = x.deg ? x.v / 100 : x.v; const signed = /^[+-]/.test(x.raw);
      if (!signed && myo !== hyp) { v = myo ? -v : v; r.notes.push(`${myo ? '近視取負值' : '遠視取正值'}：${say('spectaclePower', v)}。`); }
      else if (!signed) r.conflict.push(`沒有寫近視或遠視，先當成 ${say('spectaclePower', v)}。`);
      else if ((v > 0 && myo && !hyp) || (v < 0 && hyp && !myo)) r.conflict.push(`文字寫${myo ? '近視' : '遠視'}，數值卻是 ${x.raw}；先照數值畫，請確認。`);
      r.values.spectaclePower = v; if (ps.length > 1) r.conflict.push(`讀到 ${ps.length} 個度數（${ps.join('、')}），先用第一個。`);
    }
    // 反過來（隱形眼鏡換眼鏡）圖上算不了
    if (/隱形(?:眼鏡|鏡片)?[^,，。]{0,14}(?:換|改|轉)(?:算|回|成|為)*[^隱]{0,4}(?:框架|一般|普通)?眼鏡/.test(t)) r.reverse = true;
  }
  function refraction(t, r) {
    let rest = t; const am = rest.match(new RegExp(`入射角(?:度)?[^\\d]{0,6}${N}`)), face = rest.match(new RegExp(`(?:介面|界面|表面|水面|平面)[^\\d]{0,6}${N}\\s*(?:度|°)`));
    if (am) r.values.incidenceAngle = Math.abs(+am[1]);
    else if (face) { r.values.incidenceAngle = 90 - Math.abs(+face[1]); r.notes.push(`角度是和介面夾的，換成從法線量：90 − ${Math.abs(+face[1])} = ${r.values.incidenceAngle} 度。`); }
    else if (new RegExp(`(?:折射角|臨界角)[^\\d]{0,6}${N}\\s*(?:度|°)`).test(rest)) r.reverse = true;
    else { const a = rest.match(new RegExp(`${N}\\s*(?:度|°)`)); if (a) { r.values.incidenceAngle = Math.abs(+a[1]); r.notes.push(`把 ${a[1]} 度當成入射角（從法線量）。`); } }
    rest = rest.replace(new RegExp(`${N}\\s*(?:度|°)`, 'g'), ' ');
    const names = Object.keys(MEDIA).join('|'), num = '(\\d(?:\\.\\d+)?)';
    const re = new RegExp(`(?:折射率|n\\s*[12]?(?=\\s*(?:=|是|為)))\\s*(?:是|為|=|約)?\\s*${num}\\s*(?:的)?\\s*(${names}|介質|材料)?|(${names})(?!晶體|平)\\s*[(,]?\\s*(?:的?折射率|n)?\\s*(?:是|為|=)?\\s*(\\d\\.\\d+)?`, 'gi');
    const list = [...rest.matchAll(re)].map(m => ({ i: m.index, n: +(m[1] || m[4] || MEDIA[m[3]]), name: m[2] || m[3], n12: (m[0].match(/^n\s*([12])/i) || [])[1] }));
    const tagged = k => list.find(x => x.n12 === k);
    let a = tagged('1'), b = tagged('2');
    if (!a && !b && list.length) {
      const from = rest.search(/從|由|自|在/), to = rest.search(/射[向入進到]|進入|進到|到|往|→|->/);
      if (list.length === 1) {
        const only = list[0], inside = to >= 0 && only.i > to && !(from >= 0 && from < only.i && only.i < to), air = { n: 1 };
        if (inside) { a = air; b = only; } else { a = only; b = air; }
        if (only.n === 1) { a = b = null; r.values[inside ? 'n2' : 'n1'] = 1; } else r.notes.push('另一側沒有寫，當成空氣（折射率 1）。');
      } else {
        [a, b] = list;
        if (from >= 0 && to >= 0 && to < from && list[0].i > to && list[1].i > from) [a, b] = [b, a];   // 「射向水，從空氣」
        if (list.length > 2 && uniq(list.map(x => x.n)).length > 2) r.conflict.push('讀到超過兩種介質，先用前兩種。');
      }
    } else if (a && !b) b = list.find(x => x !== a); else if (b && !a) a = list.find(x => x !== b);
    if (a) r.values.n1 = a.n; if (b) r.values.n2 = b.n;
  }

  const DIAGRAM = /互動圖|互動卡|互動式|可調|拉桿|拉拉看|光線圖|光路圖|成像圖|折射圖|示意圖|畫(?:出|個|一|張|給|成|.{0,12}圖)|(?:給|要|看|做|來)[^,。]{0,6}(?:張|個)?圖(?!片|鑑)/;
  const ASKS = /[?？嗎呢]|什麼|多少|幾|哪|求|算|換算|換成|會怎|怎樣|如何|怎麼|結果|實像|虛像|位置|性質|多大|會不會/;
  const wantsDiagram = text => DIAGRAM.test(norm(text));
  const wantsSteps = text => /步驟卡|一步一步|一步步|逐步|分步|按步驟|step by step/i.test(norm(text));

  /* 回傳 null（不是這三種圖），或 { component, values, notes, card }；card 為 null 代表超出圖的範圍。
     opt.explicit：按了「互動圖」按鈕；opt.prev：上一張網頁畫的圖，給「改成 30 公分呢」這種追問用 */
  function read(text, opt = {}) {
    const t = norm(text), explicit = !!opt.explicit || DIAGRAM.test(t);
    if (UNSUPPORTED.test(t)) return null;
    const r = { values: {}, notes: [], conflict: [], reverse: false };
    let component = kindOf(t), follow = false;
    const more = /改成|換成|變成|改為|如果|那|再來/.test(t) && new RegExp(`${N}\\s*(?:${UNIT})`, 'i').test(t);
    if (!component && opt.prev && more && t.length < 40) { component = opt.prev.component; follow = true; }
    if (!component && explicit && /\dD(?![a-z])/i.test(t.replace(/\s/g, '')) && new RegExp(LEN, 'i').test(t)) component = 'ThinLensDiagram';
    if (!component) return null;
    ({ ThinLensDiagram: lens, VertexDistanceDiagram: vertex, RefractionDiagram: refraction })[component](t, r);
    if (follow && !Object.keys(r.values).length) return null;
    if (r.reverse) return null;                                   // 要反推的題目：圖的輸入不是題目給的數值
    const keys = Object.keys(DEF[component]), miss = keys.filter(k => r.values[k] === undefined);
    if (follow) { miss.forEach(k => { r.values[k] = opt.prev.values[k]; }); r.notes.push('其他數值沿用上一張圖。'); }
    else if (!explicit) {
      // 沒有指名要圖：主要數值都讀得到、沒有衝突、而且是在問結果，才主動放圖
      const optional = component === 'VertexDistanceDiagram' ? ['vertexDistance'] : component === 'RefractionDiagram' && /臨界角/.test(t) ? ['incidenceAngle'] : [];
      if (r.conflict.length || miss.some(k => !optional.includes(k)) || !ASKS.test(t)) return null;
    }
    const filled = follow ? [] : miss; filled.forEach(k => { r.values[k] = DEF[component][k]; });
    if (component === 'RefractionDiagram' && !follow && miss.includes('n1') !== miss.includes('n2')) { const k = miss.includes('n1') ? 'n1' : 'n2'; r.values[k] = r.values[k === 'n1' ? 'n2' : 'n1'] === 1 ? 1.33 : 1; }
    const values = {}; keys.forEach(k => { values[k] = +(+r.values[k]).toFixed(4); });
    const notes = [...r.conflict, ...r.notes];
    if (filled.length) notes.unshift(`題目沒有寫的先用預設：${filled.map(k => say(k, values[k])).join('、')}，可以自己拉。`);
    const out = keys.filter(k => values[k] < RANGE[k][0] || values[k] > RANGE[k][1]), zero = component === 'ThinLensDiagram' && !values.objectDistance;
    if (out.length || zero) return { component, values, notes: [zero ? '物距是 0，物體就在透鏡上，畫不出成像圖。' : `${out.map(k => `${say(k, values[k])} 超出圖的範圍（${String(RANGE[k][0]).replace('-', '−')} 到 ${RANGE[k][1]}）`).join('、')}，這題不放互動圖。`], card: null };
    return { component, values, notes, card: { version: '1.0', createSurface: { surfaceId: 'site', catalogId: CATALOG, components: [{ id: 'root', component, ...values }] } } };
  }
  const block = card => '```a2ui\n' + JSON.stringify(card) + '\n```';

  /* ---------- 核對 AI 的文字 ---------- */
  const close = (a, b, abs, rel) => Math.abs(Math.abs(a) - Math.abs(b)) <= Math.max(abs, Math.abs(b) * rel);
  /* facts：A2UI.facts() 的結果。回傳不一致的說明（空陣列＝沒發現） */
  function check(text, facts) {
    const bad = [], t = norm(text).replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/\*\*|`/g, '').replace(/\[\d{1,2}(?:\s*,\s*\d{1,2})*\]/g, '');
    const lines = t.split(/\n|[。;；!]/).filter(l => !/如果|若|假如|假設|例如|舉例|比方|當.{0,12}時|改成|移到|查證關鍵字/.test(l)), body = lines.join('\n');
    const add = (what, got, want) => { const s = `${what}寫 ${got}，應為 ${want}`; if (!bad.includes(s)) bad.push(s); };
    const word = (right, wrong, what) => { const strip = body.replace(/放大率|放大鏡|放大倍|(?:不是|不會|並非|而非|不形成)[^,，\n]{0,8}/g, ''); if (strip.includes(wrong) && !strip.includes(right)) add(what, `「${wrong}」`, `「${right}」`); };
    const claims = (label, unit) => lines.flatMap(l => [...l.matchAll(new RegExp(`${label}[^\\d\\n+\\-]{0,14}${N}\\s*${unit}`, 'gi'))]);
    if (facts.component === 'ThinLensDiagram' && !facts.r.atLens) {
      const r = facts.r;
      if (r.infinite) { if (!/無限遠|無窮遠|平行/.test(body) && claims('像', `(?:公分|cm)`).length) add('像的位置', claims('像', `(?:公分|cm)`)[0][1] + ' cm', '無限遠'); return bad; }
      const P = facts.values.power, u = facts.values.objectDistance, known = [r.v, u, 100 / P, 200 / P, 100 * r.U, r.v - u];
      const ok = v => close(v, r.v, .15, .015);
      lines.forEach(l => {
        if (/高|大小/.test(l.replace(/高斯/g, ''))) return;
        for (const m of l.matchAll(new RegExp(LEN, 'gi'))) {
          const v = inCm(+m[1], m[2]), before = l.slice(0, m.index), tail = l.slice(m.index + m[0].length, m.index + m[0].length + 14);
          const direct = /(?:像距|像(?:會)?(?:成|落|出現)?在|v\s*=)[^=\d]{0,14}$/i.test(before) || (/^\s*\)?\s*(?:處|的位置|,|，)?[^\d]{0,8}(?:形成|成|產生|有)/.test(tail) && /像/.test(l) && /後|對側|前|處/.test(before + tail));
          if (direct ? !ok(v) && !(close(v, u, .1, .005) && !/像距|v\s*=/i.test(before.slice(-12))) && !/焦點?距?[^,，]{0,8}$/.test(before) : /像距|v\s*=/i.test(l) && !known.some(k => close(v, k, .15, .015)) && !new RegExp(LEN, 'i').test(l.slice(m.index + m[0].length)) && /=\s*$/.test(before)) add('像距', `${m[1]} ${m[2]}`, `${facts.text.v}`);
        }
      });
      for (const m of claims('(?:放大率|倍率|\\bm)', '(?!\\d|\\.|\\s*(?:/|÷|×|cm|mm|公分|D))')) if (/=|為|是|約|:|：|放大率|倍率/.test(m[0]) && !close(+m[1], r.m, .02, .015)) add('放大率', m[1], facts.text.m);
      word(r.real ? '實像' : '虛像', r.real ? '虛像' : '實像', '像的種類'); word(r.upright ? '正立' : '倒立', r.upright ? '倒立' : '正立', '像的方向');
      const a = Math.abs(r.m); if (Math.abs(a - 1) > .005) word(a > 1 ? '放大' : '縮小', a > 1 ? '縮小' : '放大', '像的大小');
      if (facts.region) { const beyond = /(?:2F|2f|2\s*倍焦距|兩倍焦距|二倍焦距)[^,，\n]{0,4}(?:以外|之外|外)/; const inside = /(?:1\s*倍)?(?:焦點|焦距|F)\s*(?:以內|之內|內)/; if (facts.region !== '2F 以外' && beyond.test(body)) add('物體位置', '2F 以外', facts.region); if (facts.region !== 'F 以內' && inside.test(body.replace(/(?:2|兩|二)\s*倍焦距\s*(?:以內|之內|內)/g, ''))) add('物體位置', 'F 以內', facts.region); }
    } else if (facts.component === 'VertexDistanceDiagram') {
      const F = facts.values.spectaclePower, c = facts.r.Fc, q = Math.round(c * 4) / 4;
      const nums = lines.flatMap(l => [...l.matchAll(new RegExp(`${N}\\s*D(?![a-z])`, 'gi'))].map(m => ({ v: +m[1], s: m[0], l, at: m.index })));
      const good = x => (close(x.v, c, .011, .002) || Math.abs(Math.abs(x.v) - Math.abs(q)) <= .251) && (Math.sign(x.v) === Math.sign(c) || !/^[+-]/.test(x.s));
      nums.forEach(x => { if (/(?:隱形(?:眼鏡|鏡片)?(?:的)?(?:度數)?|F_?c|結果)[^,，\d]{0,12}$/i.test(x.l.slice(0, x.at)) && !good(x) && !close(x.v, F, .001, 0) && !close(x.v, facts.r.diff, .02, 0)) add('隱形眼鏡度數', x.s, facts.text.Fc); });
      if (!bad.length && nums.length && !nums.some(good)) { const x = nums.filter(y => !close(y.v, F, .001, 0) && ![.25, 4].includes(Math.abs(y.v))).pop(); if (x) add('隱形眼鏡度數', x.s, facts.text.Fc); }
    } else if (facts.component === 'RefractionDiagram') {
      const r = facts.r; const deg = '(?:度|°)';
      if (r.critical != null) claims('臨界角', deg).forEach(m => { if (!close(+m[1], r.critical, .15, .01) && !close(+m[1], facts.values.incidenceAngle, .01, 0)) add('臨界角', m[1] + '°', facts.text.critical); });
      if (r.total) { claims('折射角', deg).forEach(m => { if (+m[1] !== 90) add('折射角', m[1] + '°', '沒有折射光（全反射）'); }); if (!/全反射/.test(body) || /(?:不會|沒有|未|不)(?:發生)?全反射/.test(body)) add('結果', '不會全反射', '全反射'); }
      else { claims('折射角', deg).forEach(m => { if (!close(+m[1], r.angle, .15, .01) && +m[1] !== 90 && !close(+m[1], facts.values.incidenceAngle, .01, 0)) add('折射角', m[1] + '°', facts.text.angle); }); if (/(?:會|已|就|產生|發生)(?:發生|產生)?全反射/.test(body.replace(/(?:不會?|沒有|未|尚未|才|還沒)[^,，\n]{0,6}全反射/g, ''))) add('結果', '全反射', '有折射光'); }
    }
    return bad.slice(0, 3);
  }

  /* ---------- 編號步驟 → 步驟卡 ---------- */
  function steps(text, title) {
    if (/```a2ui/.test(text) || /教材沒有寫到/.test(text.slice(0, 40))) return null;
    const lines = text.split('\n'), HEAD = /^(?:#{1,6}\s*)?(?:\*\*)?\s*(?:(?:第\s*)?(\d{1,2}|[一二三四五六七八九十]{1,2})\s*(?:[.．](?!\d)|[)、]|步(?:驟)?\s*[:：.、]?)|步驟\s*(\d{1,2}|[一二三四五六七八九十]{1,2})\s*[:：.、]?)\s*(?=\S)/;
    const num = s => /\d/.test(s) ? +s : cnNum(s); let best = null, cur = null;
    lines.forEach((l, i) => {
      const m = /^\s{2,}/.test(l) ? null : l.match(HEAD), n = m && num(m[1] || m[2]);
      if (m && cur && n === cur.items.length + 1) cur.items.push({ at: i, head: l.slice(m[0].length), bold: /\*\*\s*(?:第|步|\d|[一二三四五六七八九十])/.test(m[0]) });
      else if (m && n === 1) { cur = { items: [{ at: i, head: l.slice(m[0].length), bold: /\*\*/.test(m[0]) }] }; }
      else if (cur && (/^#{1,6}\s/.test(l) || /^\s*(?:---|\*\*\*)\s*$/.test(l) || (/^\S/.test(l) && !lines[i - 1]?.trim() && !/^[-*•]/.test(l) && !lines.slice(i).some(x => { const k = x.match(HEAD); return k && num(k[1] || k[2]) === cur.items.length + 1; })))) { cur.end = i; if (!best || cur.items.length > best.items.length) best = cur; cur = null; }
    });
    if (cur) { cur.end = lines.length; if (!best || cur.items.length > best.items.length) best = cur; }
    if (!best || best.items.length < 2 || best.items.length > 12) return null;
    const tidy = s => s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/`|^#+\s*/g, '').replace(/\s+/g, ' ').trim(), last = best.items.length - 1;
    const out = best.items.map((x, k) => {
      const sub = lines.slice(x.at + 1, k < last ? best.items[k + 1].at : best.end); if (sub.some(l => /^\s*(?:\||```|:::)/.test(l))) return null;
      let head = tidy(x.head); if ((head.match(/\*\*/g) || []).length % 2) head = head.replace('**', '');
      const why = sub.map(tidy).filter(Boolean).join('；'); return head && head.length <= 400 && why.length <= 400 ? { text: head, ...(why ? { why } : {}) } : null;
    });
    if (out.some(x => !x)) return null;
    const card = { version: '1.0', createSurface: { surfaceId: 'steps', catalogId: CATALOG, components: [{ id: 'root', component: 'StepCard', title: tidy(title || '一步一步看').slice(0, 60) || '一步一步看', steps: out }] } };
    return [...lines.slice(0, best.items[0].at), '', block(card), '', ...lines.slice(best.end)].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  /* AI 又自己畫了同一種圖時拿掉（網頁那張為準），步驟卡留著 */
  const dropDiagrams = text => text.replace(/^[ \t]*```a2ui[^\n]*\n([\s\S]*?)(?:^[ \t]*```[ \t]*$|(?![\s\S]))/gm, (all, raw) => /"StepCard"/.test(raw) ? all.replace(/,?\s*\{[^{}]*"component"\s*:\s*"(?:ThinLens|VertexDistance|Refraction)Diagram"[^{}]*\}/g, '').replace(/("children"\s*:\s*\[)([^\]]*)(\])/g, (x, a, ids, b) => a + ids.split(',').filter(id => { const k = id.trim(); return all.replace(/,?\s*\{[^{}]*"component"\s*:\s*"(?:ThinLens|VertexDistance|Refraction)Diagram"[^{}]*\}/g, '').includes(`"id":${k}`) || all.replace(/\s/g, '').replace(/\{[^{}]*"component":"(?:ThinLens|VertexDistance|Refraction)Diagram"[^{}]*\}/g, '').includes(`"id":${k}`); }).join(',') + b) : '').replace(/\n{3,}/g, '\n\n').trim();
  return { norm, read, block, check, steps, wantsDiagram, wantsSteps, dropDiagrams };
})();
if (typeof module !== 'undefined') module.exports = CARDASK;
