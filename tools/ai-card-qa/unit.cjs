/* 公式與驗證的單元測試（Node，不開瀏覽器）：node tools/ai-card-qa/unit.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const root = path.resolve(__dirname, '../..'), A = require(path.join(root, 'js/a2ui.js'));
let n = 0; const near = (a, b, tol, msg) => { n++; assert.ok(Math.abs(a - b) <= tol, `${msg}：${a} ≠ ${b}`); }, eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };
const { thinLens: T, vertex: X, refract: R } = A.calc;
// 薄透鏡：對照 content/learn/physopt/physopt-u3-thinlens.json 的範例
for (const [P, u, U, V, v, m] of [[5, -100, -1, 4, 25, -.25], [7, -10, -10, -3, -33.3, 3.33], [-4, -50, -2, -6, -16.7, .333], [20, -10, -10, 10, 10, -1], [-5, 10, 10, 5, 20, 2]]) {
  const r = T(P, u); near(r.U, U, .001, 'U'); near(r.V, V, .001, 'V'); near(r.v, v, .05, 'v'); near(r.m, m, .005, 'm'); eq(r.real, V > 0); eq(r.upright, m > 0);
}
eq(T(5, -20).infinite, true, '物在 F₁'); eq(T(5, 0).atLens, true); near(T(0, -50).m, 1, 1e-9, 'P=0');
// 頂點距離：對照 physopt-u4-thicklens.json
near(X(-10, 12).Fc, -8.93, .005, 'Fc−'); near(X(10, 12).Fc, 11.36, .005, 'Fc+'); near(X(-10, 12).fromCornea, -112, 1e-9, '112'); near(X(10, 12).fromCornea, 88, 1e-9, '88');
eq(X(0, 12).Fc, 0); near(X(-7, 0).Fc, -7, 1e-9, 'd=0'); assert.ok(Math.abs(X(-4, 12).diff) < .25); n++;
for (let F = -20; F <= 20; F += .25) for (let d = 0; d <= 20; d++) { const r = X(F, d); assert.ok(Number.isFinite(r.Fc) && Math.sign(r.Fc) === Math.sign(F)); if (F) near(1000 / r.Fc, r.fromCornea, 1e-6, '1/Fc＝從角膜量的距離'); }
// 折射：對照 physopt-u2-interface.json
near(R(1, 1.5, 60).angle, 35.3, .05, '35.3'); near(R(1, 1.5, 30).angle, 19.47, .01, '19.47'); near(R(1, 2, 30).angle, 14.48, .01, '14.48'); near(R(1.5, 1, 30).angle, 48.6, .05, '48.6');
near(R(1.33, 1, 0).critical, 48.8, .06, '水'); near(R(1.5, 1, 0).critical, 41.8, .05, '玻璃'); eq(R(1.33, 1, 50).total, true); eq(R(1.5, 1, 60).total, true); eq(R(2, 1, 30).total, true, '剛好臨界角'); eq(R(2, 1, 29.9).total, false);
eq(R(1, 1.5, 89).total, false); eq(R(1, 1.5, 89).critical, null); eq(R(1.4, 1.4, 89).total, false);
// 整個可調範圍不出現 NaN
for (let a = 1; a <= 2.5; a += .1) for (let b = 1; b <= 2.5; b += .1) for (let d = 0; d <= 89; d++) { const r = R(a, b, d); assert.ok(r.total || (r.angle >= 0 && r.angle <= 90)); }
for (let P = -20; P <= 20; P += .25) for (let u = -200; u <= 60; u++) { const r = T(P, u); assert.ok(r.atLens || r.infinite || (Number.isFinite(r.v) && Number.isFinite(r.m))); if (r.m) near(r.v / u, r.m, 1e-6, 'm=v/u'); }
// 文字版
const ctx = vm.createContext({ document: {}, console }); vm.runInContext(fs.readFileSync(path.join(root, 'js/cards.js'), 'utf8') + ';this.CARDS=CARDS', ctx);
const C = ctx.CARDS, ex = JSON.parse(fs.readFileSync(path.join(root, 'docs/a2ui/examples.json'), 'utf8')), fence = s => '前文\n```a2ui\n' + s + '\n```\n後文';
for (const e of ex.good) { const t = C.plain(fence(JSON.stringify(e.messages, null, 1))); n++; assert.ok(t.startsWith('前文\n') && t.endsWith('\n後文') && !/[{}]|a2ui|surfaceId/.test(t), e.name + t); }
for (const e of ex.bad) { const t = C.toText(e.raw); n++; assert.ok(t.trim() && !/surfaceId|"component"/.test(t), e.name); assert.ok(C.plain(fence(e.raw)).includes('後文')); }
eq(C.plain('```js\nlet a=1\n```'), '```js\nlet a=1\n```', '一般程式碼不動'); eq(C.plain('| a | b |\n::: flow\n甲\n:::'), '| a | b |\n::: flow\n甲\n:::');
n++; assert.ok(C.plain('說明\n```a2ui\n{"version":"1.0","createSurface":{"components":[{"title":"截斷","steps":[{"text":"第一步').includes('截斷'));
n++; assert.ok(!C.slot('[1] "><script>\ud800', s => s).includes('data-a2ui="[1]'));
console.log('unit OK', n);
