/* 問句辨識、數字核對、編號轉步驟的單元測試：node tools/ai-card-qa/ask.cjs */
const path = require('path'), A = require('../../js/cards-ask.js'), UI = require('../../js/a2ui.js'); let bad = 0, n = 0;
const ok = (name, v, info) => { n++; if (!v) { bad++; console.log('✗', name, info === undefined ? '' : JSON.stringify(info)); } };
const L = 'ThinLensDiagram', V = 'VertexDistanceDiagram', R = 'RefractionDiagram';
// [問句, 種類, 值, 提示要包含（可省略）]
const yes = [
  ['給我互動圖 薄透鏡5D 物體在他前面35公分', L, [5, -35]], ['給我互動圖：薄透鏡 +5.00 D，實物在透鏡前 30 cm', L, [5, -30]], ['薄透鏡５Ｄ，物體在前面３５公分，像在哪裡？', L, [5, -35]],
  ['我要互動圖 -3.00D 透鏡 物體在左邊 50cm', L, [-3, -50]], ['畫一張圖 凸透鏡 +10D 物體在前方0.2公尺', L, [10, -20]], ['凹透鏡 4D 物體前方 50 公分 會成什麼像', L, [-4, -50], '取負'],
  ['互動圖 焦距20公分的凸透鏡，物距35公分', L, [5, -35], '焦距換算'], ['幫我畫光線圖 透鏡負5D 物距u=-25cm', L, [-5, -25]], ['薄透鏡 +7.00 D，實物位於透鏡前 10.0 cm，求像距', L, [7, -10]],
  ['給我薄透鏡的互動圖', L, [5, -30], '沒有寫的先用預設'], ['互動圖 薄透鏡 5D', L, [5, -30], '物距 −30 cm'], ['五D的薄透鏡 物體在前面三十五公分 像在哪', L, [5, -35]], ['互動圖 薄透鏡 -5D 虛物在後面10公分', L, [-5, 10], '虛物'],
  ['我想拉拉看 透鏡 8 D 東西放在它前面 15 公分', L, [8, -15]], ['互動圖 +5D 和 -5D 透鏡 物體前面 20 公分', L, [5, -20], '2 個屈光力'], ['給我互動圖 凸透鏡 -5D 物體前面 20 公分', L, [-5, -20], '請確認'], ['互動圖 5D 35公分', L, [5, -35], '當成透鏡前方'], ['薄透鏡5D 物高2公分 物體在前面35公分 像距多少', L, [5, -35]],
  ['給我互動圖：眼鏡 +8.00 D、頂點距離 14 mm，換成隱形眼鏡', V, [8, 14]], ['−6.00 D 的眼鏡換算成隱形眼鏡是多少？頂點距離 12 mm', V, [-6, 12]], ['近視1000度換隱形眼鏡要幾度', V, [-10, 12], '頂點距離 12 mm'], ['遠視 800 度，頂點距離1.2公分，隱形眼鏡度數多少', V, [8, 12]],
  ['互動圖 隱形眼鏡', V, [-10, 12], '沒有寫的'], ['眼鏡10D換隱形眼鏡 給我互動圖', V, [10, 12], '沒有寫近視或遠視'], ['一步一步算給我看：眼鏡 −10.00 D、頂點距離 12 mm，換成隱形眼鏡是幾度？', V, [-10, 12]],
  ['給我互動圖：光從水（折射率 1.33）射向空氣，入射角 40 度', R, [1.33, 1, 40]], ['光從空氣進入玻璃 入射角45度 折射角多少', R, [1, 1.5, 45]], ['互動圖 全反射 玻璃到空氣', R, [1.5, 1, 30], '入射角 30 度'], ['水到空氣的臨界角是幾度？', R, [1.33, 1, 30]],
  ['光由折射率1.6的介質射向空氣，入射角 50° 會全反射嗎', R, [1.6, 1, 50]], ['n1=1.5 n2=1.33 入射角 60 度 會怎樣', R, [1.5, 1.33, 60]], ['畫折射圖 光射入水 入射角 30 度', R, [1, 1.33, 30], '當成空氣'], ['一束光由空氣射入玻璃，和介面夾 30 度，折射角多少', R, [1, 1.5, 60], '從法線量'], ['給我互動圖 折射', R, [1.33, 1, 30], '沒有寫的'],
];
for (const [q, c, v, note] of yes) { const r = A.read(q), got = r && Object.values(r.values); ok(q, r && r.card && r.component === c && got.every((x, i) => Math.abs(x - v[i]) < 1e-6) && (!note || r.notes.join('').includes(note)), r && [r.component, got, r.notes]); if (r && r.card) { UI.build([r.card]); ok('可計算 ' + q, UI.facts(r.component, r.values).lines.length > 3); } }
// 要維持文字的問題
for (const q of ['什麼是瞳孔？', '近視和遠視差在哪裡？', '臨界角的計算要注意什麼觀念？', '一步一步說明青光眼雷射手術的健保申請流程', '薄透鏡和厚透鏡差在哪', '為什麼 -10D 和 +10D 換隱形眼鏡一個變弱一個變強', '薄透鏡公式是什麼', '房水的流出途徑', '用表格比較近視和遠視', '隱形眼鏡戴久了會怎樣？', '隱形眼鏡 −8 D 換回眼鏡是幾度', '凹面鏡焦距 20 公分 物體前面 30 公分 給我互動圖', '兩片透鏡 5D 和 3D 相距 10 公分 物體前 20 公分 像在哪', '薄透鏡 5D 像在後面 40 公分，物距多少', '眼壓 21 mmHg 算高嗎', '瞳孔直徑 3 mm 時景深多少', '水晶體的功能是什麼', '視力 1.0 是什麼意思', '近視 500 度算高度近視嗎？', '給我瞳孔的圖片', '角膜屈光力大約 43 D，為什麼？', '一步一步說明瞳孔光反射：照右眼時，為什麼兩眼都會縮？', '折射率是什麼', '驗光時檢影鏡距離 50 公分要扣多少 D？', '調節力 5D 的人近點在幾公分？', '這題為什麼答案是 B？其他選項錯在哪？']) { const r = A.read(q); ok('維持文字：' + q, r === null, r); }
{ const r = A.read('互動圖 薄透鏡 50D 物體前面 10 公分'); ok('超出範圍有說明、不放圖', r && !r.card && /超出圖的範圍/.test(r.notes[0]), r); ok('物距 0', A.read('互動圖 薄透鏡 5D 物距 0 公分').card === null); }
{ const p = A.read('互動圖 薄透鏡5D 物體前面35公分'), r = A.read('那改成 15 公分呢', { prev: p }); ok('追問沿用', r && r.values.power === 5 && r.values.objectDistance === -15 && /沿用/.test(r.notes.join('')), r); ok('追問不亂抓', A.read('那近視呢', { prev: p }) === null && A.read('那改成 15 公分呢') === null); }
{ const r = A.read('薄透鏡', { explicit: true }); ok('按鈕視為指名', r && r.card); }
// 他的那一題
const f = UI.facts(L, { power: 5, objectDistance: -35 }); ok('5 D、35 cm', Math.abs(f.r.v - 46.667) < .01 && Math.abs(f.r.m + 1.3333) < .001 && f.r.real && !f.r.upright && f.region === 'F 與 2F 之間', f);
const owner = '**一句話結論：**\n物體在 2 倍焦距外，會在透鏡後方（對側）約 23.33 公分處，形成一個**倒立、縮小的實像** [3]。\n\n1. **計算焦距（f）**：\n   - 公式：f = 100 / P [2]\n   - f = 100/5 = 20 cm';
const got = A.check(owner, f); ok('抓到他收到的錯誤答案', got.length === 3 && /23\.33/.test(got.join()) && /縮小/.test(got.join()) && /2F 以外/.test(got.join()), got);
const fine = (t, x, name) => { const g = A.check(t, x); ok('正確文字不誤報 ' + name, !g.length, g); }, wrong = (t, x, name) => ok('抓錯 ' + name, A.check(t, x).length > 0);
fine('物體在 F 與 2F 之間（f = 20 cm，2F = 40 cm），會在透鏡後方 46.7 cm 處形成倒立、放大的實像。\nU = 1/(−0.35) = −2.86 D\nV = 5 − 2.86 = +2.14 D\nv = 1/2.14 = 0.467 m = 46.7 cm\nm = U/V = −2.86/2.14 = −1.33\n如果移到 2F 以外，像就會縮小。', f, 'lens'); fine('像距約 +46.7 公分，放大率約 −1.33 倍，是倒立放大的實像。不是虛像。', f, 'lens2');
wrong('像距約 25 公分。', f, '像距'); wrong('放大率約 −0.67 倍。', f, '倍率'); wrong('形成正立放大的虛像。', f, '虛像'); wrong('v = 100/4.29 = 23.33 cm', f, 'v=');
const f2 = UI.facts(L, { power: 5, objectDistance: -20 }); fine('物體剛好在焦點上，出射光平行，像在無限遠。', f2, '無限遠');
const g = UI.facts(V, { spectaclePower: -10, vertexDistance: 12 }); fine('隱形眼鏡約 −8.93 D，實務上取 −9.00 D。±4 D 以內差別不到 0.25 D。', g, 'vertex'); fine('Fc = −10.00 / (1 − 0.012 × (−10.00)) = −10.00 / 1.12 ≈ −8.93 D', g, 'vertex2'); wrong('換成隱形眼鏡約為 −11.36 D。', g, 'vertex'); wrong('結果是 −9.5 D。', g, 'vertex2'); wrong('隱形眼鏡約 +8.93 D。', g, '正負號');
const h = UI.facts(R, { n1: 1.33, n2: 1, incidenceAngle: 40 }); fine('臨界角約 48.8°，入射角 40° 小於臨界角，所以不會發生全反射，折射角約 58.7°。', h, 'refr'); wrong('折射角約 28.9°。', h, 'refr'); wrong('臨界角約 41.8 度，所以沒有折射。', h, 'θc'); wrong('這時會發生全反射。', h, 'TIR');
const h2 = UI.facts(R, { n1: 1.5, n2: 1, incidenceAngle: 60 }); fine('臨界角 41.8°，入射角 60° 比較大，所以發生全反射。', h2, 'TIR'); wrong('折射角約 35.3 度。', h2, 'TIR');
for (const i of [3, 4, 5, 6]) { const p = path.join('E:/NEWTEST/_雜項/暫存/助教步驟卡小樣', `agy-${i}.json`); if (!require('fs').existsSync(p)) continue; const t = JSON.parse(require('fs').readFileSync(p, 'utf8')).response; fine(t, UI.facts(...{ 3: [L, { power: 5, objectDistance: -30 }], 4: [V, { spectaclePower: 8, vertexDistance: 14 }], 5: [R, { n1: 1.33, n2: 1, incidenceAngle: 40 }], 6: [V, { spectaclePower: -6, vertexDistance: 12 }] }[i]), '真實回答 ' + i); const d = A.dropDiagrams(t); ok('拿掉重複的圖 ' + i, !/Diagram"/.test(d) && (i < 6 || (() => { UI.build(UI.parse(d.match(/```a2ui\n([\s\S]*?)\n```/)[1])); return !/"diagram"/.test(d); })()), d.slice(-400)); }
// 編號 → 步驟卡
const s1 = A.steps('結論先說。\n\n1. **光進入右眼** [1]\n   - 視網膜接收\n2. 經視神經傳入\n3. 到中腦\n\n最後提醒：不經 LGN。', '光反射'); const c1 = s1 && JSON.parse(s1.match(/```a2ui\n(.*)\n```/)[1]).createSurface.components[0]; ok('數字編號', c1 && c1.steps.length === 3 && c1.steps[0].why === '視網膜接收' && s1.startsWith('結論先說。') && s1.endsWith('不經 LGN。'), s1); if (s1) UI.build(UI.parse(s1.match(/```a2ui\n(.*)\n```/)[1]));
ok('步驟一二三', /StepCard/.test(A.steps('步驟一：先看\n步驟二：再算\n步驟三：檢查') || '')); ok('粗體標題', /StepCard/.test(A.steps('**1. 換單位**\n0.012 m\n\n**2. 代入**\n−8.93 D') || '')); ok('第一步', /StepCard/.test(A.steps('第一步：看\n\n第二步：算') || ''));
ok('沒有編號不動', A.steps('只有一段話。') === null); ok('只有一項不動', A.steps('1. 一項') === null); ok('有表格不動', A.steps('1. 甲\n| a | b |\n2. 乙') === null); ok('教材沒有寫到不動', A.steps('教材沒有寫到。\n1. 甲\n2. 乙') === null); ok('小數不當編號', A.steps('1.5 倍\n2.5 倍') === null);
console.log(`問句與核對 ${n - bad}/${n}`); process.exitCode = bad ? 1 : 0;
