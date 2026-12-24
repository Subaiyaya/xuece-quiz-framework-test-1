# AI 助教互動卡（A2UI）

助教覺得分步驟或看圖比較好懂時，回答裡會多一張卡：**步驟卡**（一步一步點開）或**可調圖**（拉數值，圖和結果即時更新）。只供閱讀，沒有作答、計分或獎勵。

## 格式

依 [A2UI v1.0](https://a2ui.org/specification/v1.0-a2ui/)（2026-12-24 讀取官方 repo `c2e13e5`）的訊息封套，元件用自己的目錄 `docs/a2ui/catalog.json`（`quiz-dungeon:tutor-cards:1`）。模型把訊息放在回答的 ` ```a2ui ` 區塊裡；範例與壞資料在 `docs/a2ui/examples.json`。

**這不是完整相容的 A2UI 顯示程式**，只支援下面這些：

| 項目 | 支援 | 不支援 |
|---|---|---|
| 訊息 | `createSurface`（可內含 components、dataModel）、`updateComponents`、`updateDataModel`、`deleteSurface`；陣列、單一物件或一行一則 | `callRendererFunction`、`agentFunctionResponse`，以及所有回傳給模型的訊息 |
| 取值 | 直接寫值、`{"@path":"/x"}`（拉桿會寫回本機資料模型） | `{"@call":…}`、清單樣板、相對路徑、文字內插 |
| 元件 | `Column`、`Text`、`StepCard`、`ThinLensDiagram`、`VertexDistanceDiagram`、`RefractionDiagram` | 官方 Basic Catalog、`@checks`、action |
| 其他 | 不認得的額外欄位（含 `@accessibility`、`@metadata`）略過 | 多目錄混用、串流中逐步顯示（助教是整段回傳） |

和規格不同的地方：缺少的子元件不畫佔位，整張退回文字；每個區塊各自獨立，不同回答可以用同一個 `surfaceId`。

沒有用官方網頁套件：`@a2ui/web_core` 0.19.1 解開約 12 MB，還要 lit、zod 等相依套件與打包流程，這個站是不打包的靜態網頁。

## 安全與退回

- `js/cards.js`（約 5 KB，每頁載入）先把區塊換成文字版；頁面上真的有卡片才載入 `js/a2ui.js`、`css/a2ui.css`。
- 不認識的元件、超出範圍、JSON 壞掉或被截斷、程式載入失敗：保留文字版，不會空白。
- 畫面只用 `createElement`／`textContent`，不吃 HTML。圖上的數字全部由 `A2UI.calc` 計算。模型寫的步驟文字仍可能有錯，跟一般回答一樣要對照教材。
- 收藏存的是原文，重開會再畫成卡片；複製和對話紀錄用文字版。
- 學習頁上還沒作答的題目不附卡片格式，避免圖直接算出答案。

## 公式出處（正負號與教材一致）

| 圖 | 公式 | 出處（`content/learn/physopt/`） |
|---|---|---|
| 薄透鏡 | U = 1/u、V = P + U、v = 1/V、m = U/V；實物 u 為負 | `physopt-u3-thinlens.json` 108、201、271 行 |
| 頂點距離 | Fc = Fs/(1 − d·Fs)，d 用公尺 | `physopt-u4-thicklens.json` 3365、3390 行；範例 3451 行起 |
| 折射 | n₁ sinθ₁ = n₂ sinθ₂；sinθc = n₂/n₁；θ₁ ≥ θc 且 n₁ > n₂ 時全反射 | `physopt-u2-interface.json` 255、1358、1329 行 |

瞳孔光反射步驟卡：`content/learn/optometry/semester114/s114-optometry-pupil-response-p2.json` 517 行起。

## 改了之後要跑

```bash
python tools/ai-card-qa/make_catalog.py <官方 specification/v1_0 資料夾>
node tools/ai-card-qa/unit.cjs
python tools/ai-card-qa/make_demo.py <示範頁.html>
node tools/ai-card-qa/check.cjs <示範頁.html>
```
