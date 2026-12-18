# 刷題地牢：通用刷題庫遊戲框架

## 作者與原創

**蘇白**於 2026-09-27 首次提交自行構想、設計與開發的[刷題地牢（Study Dungeon）](https://github.com/yc0935019269cloud-create/xuece-quiz-framework-test-1)。[刷框架](https://github.com/yc0935019269cloud-create/study-dungeon)是其開源空白框架版本，於 2026-12-18 首次提交。

自 2026-12-19 本次變更起，原創程式採 [Apache-2.0](LICENSE)。先前以 MIT 發布的版本仍適用 MIT。素材與第三方授權見 [NOTICE](NOTICE)。引用資訊見 [CITATION.cff](CITATION.cff)。

---

把**任何科目**的題目和教材，變成一款可以離線遊玩的 Roguelike 刷題遊戲：答對＝攻擊、答錯＝被反擊，還有深淵遠征、職業、寵物、營地、番茄鐘、學習模式、錯題本與間隔複習。

- 純 HTML／JS，**雙擊 `index.html` 就能玩**，不需安裝、不需網路。
- 題目和教材放在 `content/`，執行一個 Python 指令就會編進遊戲。
- `docs/prompts/` 有現成的 AI 提示詞：把教材變成學習課程、從教材出題、補詳解、把現成考卷轉成題庫格式。

> 這個框架從「學測地牢」（`E:\NEWTEST\高三刷題庫\刷題遊戲`）抽出來，已移除學測題庫與學習內容。目前附的 `demo_sci`、`demo_eng` 是**示範內容，可以整個刪掉**。

---

## 零、最快的方法：在遊戲裡完成（不用指令）

1. 營地選「**📋 AI 提示詞**」，複製適合的提示詞（素材→課程、出題與詳解、補詳解、題目轉題庫、找圖與標記、互動動畫、審查修正）。可以**勾選好幾段、一次複製**（也有「新單元全套」等現成組合）。
2. 開 AI 對話，先上傳素材，再貼提示詞、改最後的【我的設定】。
3. 把 AI 的輸出（zip 解壓縮、JSON 檔，或整段回覆存成 .md）和圖片放進同一個資料夾。
4. 營地選「**📥 導入素材**」→ 選那個資料夾 → 確認辨識結果（科目、年份、分類可以改）→ 導入。
導入的內容存在這台電腦的瀏覽器裡；導入頁可以「下載」成一個檔案，給學生或別台電腦導入，或放進 `content/` 變成內建內容。

## 一、五分鐘做出自己的題庫（進階：用指令建置）

1. **設定科目**：編輯 `content/project.json`（或用 `docs/prompts/00_使用流程.md` 最下面的提示詞請 AI 寫）。
   - `id` 是存檔代號，**每個題庫專案要不一樣**，存檔才不會互相覆蓋。
   - 每個科目選一個 `theme`（決定地區名、首領、怪物）：`lit` 語文、`lang` 外語、`math` 數學、`calc` 計算應用、`hist` 人文社會、`sci` 自然科學、`mix` 綜合。
2. **放題目**：`content/bank/<科目id>/` 底下，一個 JSON 或 CSV 檔＝一個題本（章節／試卷）。
   - 現成題目 → `docs/prompts/04_題目轉題庫.md`，或自己用 Excel 存成 CSV UTF-8。
   - 沒有題目 → `docs/prompts/02_素材轉出題與詳解.md` 請 AI 從教材出題。
   - 沒有詳解 → `docs/prompts/03_既有題目補詳解.md`。
3. **（選用）放學習課程**：`content/learn/<科目id>/`，用 `docs/prompts/01_素材轉學習模式.md`。
4. **建置**（在這個資料夾開終端機）：
   ```bash
   python tools/build.py
   ```
   有錯誤會列出檔名、第幾題、哪裡錯；照著改或用 `docs/prompts/07_審查修正與連結.md` 請 AI 修。
   有學習課程時，單元宣告 `banks`（負責的題本）、每課宣告 `teaches`（教了哪些題目標籤），再跑 `python tools/build.py --coverage`：會列出「教材還沒追上題目」的地方（教材沒提到的標籤、符號、孤兒題；題目不降級，補教材），實戰也只會抽「已經教過」的題。見 `docs/格式_學習模式.md` §9。
5. **雙擊 `index.html`**。

需要 Python 3.8 以上（只用標準函式庫，不必另外安裝套件）。

## 二、資料夾

```
index.html              遊戲入口
content/                ← 你的內容都放這裡
  project.json          專案設定：標題、科目、存檔代號
  bank/<科目id>/*.json|*.csv   題目（一檔一題本）
  learn/<科目id>/*.json        學習模式單元
  _index/               （build --index 自動產生）題目索引，給 AI 挑題用
data/bank.js, learn.js  （自動產生，勿手改）
img/bank/<題本id>/      題目圖片
img/learn/<單元id>/     學習卡圖片
docs/格式_題庫.md        題庫格式完整規格
docs/格式_學習模式.md    學習模式格式完整規格
docs/prompts/           給 AI 的提示詞（00～05）
tools/build.py          建置工具
tools/music_norm.py     新增音樂時統一音量（需要 ffmpeg）
assets/                 美術、字型、音樂、白噪音
js/ css/                遊戲程式
```

## 三、支援的題型

| 題型 | 作答方式 |
|---|---|
| 單選 `single`、多選 `multi` | 點選項（文字選項或圖片題皆可），多選部分正確算擦傷 |
| 是非 `tf` | ⭕ 對／❌ 錯 |
| 填答 `fill` | 有標準答案時**自動批改**（忽略空白、全半形、大小寫、上下標；數字與分數比數值），否則揭曉後自評 |
| 非選 `open` | 寫下答案 → 看參考答案 → 自評 |
| 題組 | 多題共用一段文章／圖表，戰鬥中會連續出同組題目 |

題幹、選項、詳解都支援簡易 Markdown（粗體、清單、表格、引用、程式碼區塊）與圖片。數學式用 Unicode（x²、√2、H₂O），不支援 LaTeX。

## 四、遊戲內容（給玩家）

- **深淵遠征**：三章分岔地圖、各主題首領、試煉等級 0～10。**冒險地圖**：每科一個區域、每個題本一關。**自由遠征**：自選科目、題本、題型、題數。
- **📘 學習模式**：固定節奏「導入 → (概念卡 → 即時檢核) × N → 範例 → 實戰 → 回顧」，答錯先給提示，間隔複習、知識筆記。課程依年級／學期／章節等多層分類；有「🔍 圖解」（點標記看說明＋點出構造的辨識測驗，標記位置可自己調整）與「🎮 互動」（模擬動畫）。
- **學習戰鬥**：每段一隻怪物，讀概念卡累積能量、第一次答對造成傷害、答錯被反擊；實戰有精英怪、課末有魔王總複習。可切換平靜模式。
- **📥 導入素材**、**📋 AI 提示詞**：見上方「零」。
- **題庫**：列表直接顯示完整題幹、選項與圖片；點題目或選項可展開／收合詳解，按「練習此題」進行作答。**錯題本**（連續答對 2 次畢業）、**統計**。
- **題目收藏**：遠征與練習中按「☆ 收藏」即可保存；「收藏資料夾」可把一題放進多個資料夾。普通題庫的「收藏」篩選可找全部收藏、未分類或指定資料夾，並用篩選結果出征；「管理資料夾」可新增、改名與刪除（刪除資料夾會保留收藏題目）。限時遠征整理資料夾時暫停倒數。
- 職業 8 種、寵物 9 隻、營地互動、成就、番茄鐘與專注花園、背景音樂與白噪音。
- **番茄鐘循環**：標準循環（專注／短休息／長休息長度、每幾輪長休息、總輪數或無限）或自訂順序（任意排列專注與休息段落、重複幾次或無限）；可分別設定「專注後自動休息」「短休息後自動繼續」「長休息後自動繼續」，沒自動的地方會停在「下一段」讓你開始、跳過或結束循環。
- 鍵盤：A–J／1–5 作答，Enter 確認／繼續。
- 存檔在瀏覽器裡；「設定與存檔」可匯出／匯入備份。

## 五、分享給別人前注意

- `assets/music/u_*.mp3` 是原作者**自備的商業錄音，僅限個人使用，不可散布**。要把框架給別人或上傳網路前，請先刪掉這些檔案，並把 `js/audio.js` 裡 `BGM.TRACKS` 對應的行移除（其他音樂是 CC0，見 `assets/music/CREDITS.txt`）。
- 題目與教材的著作權屬於原作者；請只放你有權使用的內容。

## 彈珠刷題（Peglin 原版整合，選用）

營地多了「⚪ 彈珠刷題」與「📘 彈珠學習」：在真正的 Peglin 戰鬥裡一題一球、一卡一球。遊戲本體在 `E:\PeglinQuiz`，由本機啟動器 `Start-PeglinQuiz.exe` 連到這個資料夾的題庫；作答紀錄與錯題本存在 `peglin/紀錄/`（不上傳）。沒有啟動器的電腦（包括別人開 GitHub Page）只會看到說明，其他功能不受影響。詳見 `peglin/README.md`。

---

# 開發交接（給接手的 AI／開發者）

- **視光學易讀版（v117）**：MSR／視野／雙眼平衡共27課依使用者認可的JCC第四版逐課改寫。先有具體畫面、再命名、再操作、最後計算；短表格與固定配色，概念可連續多頁。進度在 [SESSION_NOTE_OPTOMETRY.md](SESSION_NOTE_OPTOMETRY.md) 與 `tools/learn-redo/optometry-progress.json`；接手先讀 [改寫方法](docs/視光學_易讀版改寫方法.md)，不要重跑舊匯入器覆蓋教材。

## 技術原則
- 純 HTML／CSS／JS，無建置、無框架、無 CDN；必須能用 `file://` 開（不用 ES modules、不用 fetch；資料以 `data/*.js` 的全域變數提供）。
- 改 JS／CSS 後把 `index.html` 所有 `?v=N` 加一（避免快取）。
- 腳本順序：`data/bank.js → data/learn.js → data/prompts.js → util → sprites → pets → audio → content → content2 → store → favorites → secrets → question → run → fx → battle → screens → camp → pomo → learn → importer → prompts_ui → main`。`main.js` 的 `init` 會先 `await IMP.load()` 再畫營地。

## 與學測版的差異（框架化改了什麼）
| 項目 | 做法 |
|---|---|
| 科目 | `C.SUBJECTS` 由 `QB.subjects`（`content/project.json`）動態產生；缺的欄位用主題預設補上 |
| 主題 | `C.THEMES`（lit/lang/math/calc/hist/sci/mix）。首領 `C.BOSS_DEFS[主題]`、怪物名前綴 `C.PREFIX[主題]` 或科目自訂 `words`；`C.bossTheme(科目)`（mix 隨機）、`C.monPrefix(科目)`。深淵首領狀態存 `{subj, th, idx}` |
| 題本 | 沿用內部名稱 `QB.exams`／`q.exam`（＝題本），`year` 選填；顯示用 `QV.exLabel(ex)` |
| 題目 | 新增 `stem`（Markdown 題幹）、`choices`（文字選項）、`accept`（填答自動批改）、`tf`（是非，編譯成兩選項單選）、題組 `text`。原本的圖片題（`imgs`＋`opts`）仍支援 |
| 篩選 | 「年度」改成「題本」（`Store.filter({exams})`） |
| 存檔鍵 | `SKEY(k)` ＝ `qg_<project.id>_<k>`（util.js），不同題庫互不干擾 |
| 標題 | `APP_TITLE`（project.title） |
| 建置 | `tools/build.py` 同時處理題庫（JSON／CSV）與學習模式 |

## 檔案地圖（主要）
| 檔案 | 負責 |
|---|---|
| `tools/build.py` | 驗證並編譯 `content/` → `data/bank.js`、`data/learn.js`；`--index` 輸出題目索引、`--check`、`--strict` |
| `js/util.js` | `U` 工具（DOM、Markdown、toast、modal、`U.sameAns` 填答比對）、`SKEY`、`APP_TITLE`、懸停提示 |
| `js/question.js` | `QV`：題目呈現與作答（文字／圖片題、題組、單選多選是非、填答自動批改、自評） |
| `js/content.js`／`content2.js` | 主題、科目、怪物、特性、首領、遺物、天賦、道具、職業、寵物、事件、成就 |
| `js/monsters.js` | 怪物擴充包（23 種新怪、手繪 12×12 像素圖、特性 shock/expose/ambush/harden、怪物攻擊演出 `m.fx` → `FX.monStrike`）；新增怪物照此檔格式加 `ART`＋`C.MONSTERS.push` |
| `js/store.js` | 存檔、題目篩選、作答紀錄、錯題本 |
| `js/run.js`／`battle.js`／`fx.js` | 遠征規則、戰鬥畫面、攻擊動畫 |
| `js/screens.js` | 營地、冒險地圖、自由遠征、深淵設定、題庫、錯題本、寵物、圖鑑、統計、設定 |
| `js/learn.js` | 學習模式（課程樹、播放器、檢核題、圖解 `renderDiagram`、互動 `renderInteractive`、學習戰鬥、課末魔王、間隔複習、筆記） |
| `js/importer.js` | `IMP`：導入素材（掃描資料夾、寬鬆解析 JSON／CSV／md、科目與年份判斷 `resolveSubject`／`guessYear`、圖片配對、預覽確認、IndexedDB 儲存 `qg_<id>_import`、啟動時 `IMP.load()` 併入 QB／LEARN、管理與下載） |
| `js/prompts_ui.js` | `PROMPTS_UI`：AI 提示詞面板（資料來自 `data/prompts.js`，由 build 從 `docs/prompts/*.md` 產生；````text 區塊＝可複製的提示詞） |
| `js/camp.js`、`secrets.js`、`pomo.js`、`audio.js`、`pets.js`、`sprites.js` | 營地互動、成就、番茄鐘、音樂音效、寵物與像素圖 |

## 存檔（localStorage，鍵名前綴 `qg_<專案id>_`）
`profile`（魂晶、等級、職業、寵物、深淵紀錄、營地、成就…）、`qstats`（每題作答）、`wrong`（錯題本）、`run`（進行中的遠征）、`settings`、`audio`、`pomo`、`learn`（學習進度、複習盒、`cfg.battle`、課程樹展開狀態、`pins` 圖解自訂標記、`last` 上次學習）。
導入的內容與圖片存在 IndexedDB `qg_<專案id>_import`（stores：`items`、`imgs`），不在匯出存檔裡；用導入頁的「下載」備份。

## 測試
- 預覽：`E:\.claude\launch.json` 的 `framework`（port 8768）。
- 自動化：`U.sleep = () => Promise.resolve()` 跳過動畫；依 `Store.Q[CUR.s.curQ].key`（填答用 `accept[0]`）點正解跑完整場深淵。
- 2026-09-27 建立時已測：六種題型作答與批改、題組、冒險地圖、完整三章深淵（含隱藏首領）無錯誤、學習模式一整課、CSV 匯入（含中文檔名）、存檔前綴。

## 已知問題與待辦
- 番茄鐘循環（pomo.js）：狀態 `st.cyc = {i 目前段落, list 一圈的段落快照, laps 圈數 0＝無限, focusDone}`，`st.phase==='ready'` 時 `st.nextStep` 是等待開始的段落；循環開始時會把段落清單快照下來，循環中改設定要下次開始才生效。
- 導入內容只存在該瀏覽器；清除瀏覽資料會消失（請用導入頁「下載」備份）。
- 自動複製提示詞需要真的用滑鼠點按鈕（瀏覽器限制）；失敗時會提示用 Ctrl+A、Ctrl+C。
- 互動內容由 AI 產生，已放在沙盒 iframe 執行，但正確性仍需人工確認。
- 題本很多（>30）時，自由遠征／題庫的題本 chips 會很長，之後可改成下拉選單或依科目收合。
- `mix` 主題的區域名固定為「科目名＋迷宮」。
- 圖片題（無 `choices`）只顯示字母按鈕，和學測版相同。
- 首領、事件的台詞仍帶有少量學科梗（例如英文首領講英文），選錯主題時會有點違和。
- 學習模式沒有課程解鎖順序（可任意順序上）。


## 114 大一下資源（2026-09-30）

- 本次資源：`資源/114 大一下/`；分類為 `114 大一下 → 原國考年份或114學年度 → 科目 → 單元`，JSON 的 path 與資料夾一致。原遊戲的四科 1,445 題完整保留，轉為 167 題本；六個來源網站合併轉成 78 學習單元、364 課，另含 15 個離線互動與 6 個教學圖解。
- 同步內建內容在 `content/bank/<科目>/semester114/` 與 `content/learn/<科目>/semester114/`；沿用眼解剖生理學 `eye_ans`，新增 `physio`、`optometry`、`basic_optics`。既有 `eye_anat`、`physopt` 內容及使用者原先的未提交改動保留。
- 原題 ID、原編號與原始詳解欄位保留；跨單元題只存一次並保留其他單元標籤。不要改 s114 題本 ID，以免進度失去對應。
- `資源/114 大一下/預覽.html` 可直接離線開啟；`.來源` 為網站與舊資料快照、`.校驗` 為覆蓋對照、ID 對照與驗證，導入器會跳過點號目錄。
- 工具：`semester_sources.py → semester_extract.cjs → semester_convert.py → semester_bilingual.py → semester_preview.py → semester_validate.cjs`，之後 `python tools/build.py --strict --index`。來源已下載時不必重抓。轉換工具只歸檔本次不再使用的 s114 學習檔，保存在 `.校驗/歷次生成/`，不可清除其他使用者檔案。
- 嚴格建置與實際 importer.scan 均通過；來源逐題完整性、課程節奏、圖檔存在及互動 JS／數值邊界已檢查。不是完整醫學審題認證；需確認事項見資源內 `01_需要確認與修正.md`。

## 角色與動畫（2026-10-04）

- 已實裝 5 個職業各 4 男／4 女，共 40 款新造型（用魂晶購買）；職業本身仍沿用原有解鎖規則。入口：職業殿堂 → 造型，可篩選男生／女生、新造型／經典，並試播攻擊與爆擊。
- 圖片模型生成的正本：`assets/heroes/*.png`，每人 8 個獨立姿勢（待機、眨眼、4 種攻擊、爆擊蓄力、爆擊重擊），共 320 個姿勢。動畫由這些姿勢加上播放節奏、位移與職業特效組成，不是逐幀影片。
- `js/heroes.js`：造型註冊、Canvas 姿勢播放器、呼吸／眨眼、攻擊／爆擊；`js/hero-atlas.js`：自動產生的來源範圍、腳底 pivot、共同比例與鄰格遮罩資訊。PNG 正本不經程式改繪。
- 4 種攻擊使用洗牌袋隨機播放（每袋各出現一次）；`js/fx.js` 中遊俠補疾風雙射、聖女補星環祝禱、狂戰士補裂地橫掃；爆擊各有職業特效。營地、職業殿堂、地圖、戰鬥、結算及學習模式共用角色播放器。
- 價格：新造型依款式 1／2／3／4 為 160／180／200／240 魂晶，定價在 `js/heroes.js` 的 `NEW_SKIN_COST`。可免費試穿與試播；新角色預設穿經典預設款，未購買的付費造型會退回預設外觀。舊造型 ID 與已購造型保留在「經典造型」。
- 動畫展示頁：`docs/hero-art/preview.html`（可 file://）；提示詞與造型清單：`docs/hero-art/manifest.json`；來源／修正紀錄：`docs/hero-art/generation-log.json`。
- 重新分析素材：`python tools/hero_atlas.py`（需要 Pillow、NumPy，只寫 metadata，不修改 PNG）；校驗：`docs/hero-art/atlas-check.json`。
- QA 已通過 40 款購買扣款、換裝與保存、320 姿勢非空／差異、160 次普通動畫與 40 次爆擊動畫、5 職業實際答題攻擊、4 招隨機覆蓋、390px 手機版及 file:// 載入。結果：`docs/hero-art/qa-report.json`；截圖：`docs/hero-art/screenshots/`。
- QA 在獨立且用完丟棄的 Edge headless context 內執行，備份／還原該 context 的 localStorage，沒有使用使用者的瀏覽器存檔。測試工具：`tools/check_hero_animations.cjs`、`tools/check_hero_motion.cjs`（Playwright + Edge）；本機可設定 `$env:NODE_PATH='E:\NEWTEST\skull-atlas-3d\node_modules'` 後執行。
- 改 JS／CSS 後需更新 index.html 與展示頁的快取版本；腳本順序為 content2 → monsters → hero-atlas → heroes → store。不要手改自動產生的 hero-atlas.js，也不要改已用於存檔的 px_<職業>_<m/f><1..4> ID。

## 題庫直接閱讀（2026-10-13，v74）

- `js/screens.js` 的 `bank()` 使用完整題目卡片，每頁 30 題；點題幹／選項或「展開詳解」在原卡片開啟答案、考點、詳解與來源，分頁後保留展開狀態。「練習此題」沿用原本的作答視窗，關閉後刷新紀錄、數量與狀態篩選。
- `QV.previewHTML(q)`（`js/question.js`）沿用題幹／圖片／題組呈現並加上靜態選項，支援字母／數字標號、是非、Markdown、圖片標記；閱覽不寫作答紀錄。錯題本仍使用 `qrow()`。卡片樣式在 `css/style.css` 的 lists 段。
- 驗證：Playwright CLI＋Edge 獨立 context，`file://` 載入 2,629 題、46 項檢查通過（各題型、題組、圖片、展開／收合、鍵盤、文字選取、分頁、篩選、練習紀錄、出征題數、錯題本、390px 手機版）。備份並還原測試 context 的 localStorage。截圖與摘要在 `output/playwright/`。

## iPad 音訊播放修正（2026-10-13，v75）

- 使用者回報：iPad 在 Chrome／其他瀏覽器用網址開啟，頁面使用中也會白噪音突然消失、音樂卡住後變調。`js/audio.js` 現在用 `AUDIO_ENGINE` 共用一個 AudioContext，採裝置預設取樣率，支援播放 session、手勢重試、interrupted／停滯恢復；iOS 音樂重用一個媒體播放器，播放速率維持 1。
- iOS 網址的四種短環境音會按需解碼、預先把首尾 2.4 秒交疊，交給 AudioBufferSourceNode 連續循環；音量及靜音仍保留。長背景音樂仍串流，不解碼成巨大記憶體緩衝。桌機沿用原淡入淡出，但下一段播放成功後才關上一段，並取消過期的淡出計時器。解碼失敗時降回單一原生循環播放器。
- 測試：Edge 真實 Web Audio＋iPad／iPhone 路徑模擬各 19 項，桌機 8 項，解碼失敗 fallback 4 項通過；每個 context 都備份／還原 localStorage。摘要 `output/playwright/audio-qa.json`，重跑方式見 `tools/audio-qa/README.md`。
- **沒有實機 iPad 聆聽驗證**；Windows Playwright WebKit 不提供 AudioContext，不能當成 iPadOS 音訊驗證。變調的裝置端原因尚未直接確認；上述共用引擎／穩定 session 是針對風險的修正，待實機確認效果。現有網址版需部署本次程式修改才會套用。

## 合併發布（2026-10-13，v88）

- 已把上述題庫卡片／iPad 音訊修正合併到 `origin/main` 的 v87（`cafa319`）；新版的觸覺回饋、戰鬥打擊演出、可拖曳小工具與學習模式上一頁／跳頁功能保留。所有入口快取參數統一為 v88。
- 合併後重跑 iPad 音訊路徑 19 項與題庫／原生觸覺開關相容性 9 項通過；所有 JS 語法及 `python tools/build.py --check --strict` 通過。內容的 5 個符號覆蓋提醒是上游既有資料，建置輸入與上游一致。

## 題目收藏與資料夾（2026-10-13，v89）

- `js/favorites.js`（Store 之後、question 之前載入）提供共用收藏按鈕、資料夾視窗與管理入口；`QV.metaHTML` 讓遠征／題庫練習／真實題庫的學習實戰可收藏，題庫卡片也有相同控制。資料夾名稱需轉義；一題可以放多個資料夾，未分類可直接收藏，刪除資料夾保留題目與其他分類。
- `Store.favorites` 存在 `SKEY('favorites')`，形狀 `{folders:[{id,name}],items:{qid:{folders:[folderId],at}}}`。收藏不改作答／錯題紀錄；保留尚未載入的導入題目 ID。`Store.filter` 支援 `favorites: all/saved/unfiled` 與 `favoriteFolder`，題庫篩選可和原科目／題本／狀態共同使用，出征沿用同一結果。
- 收藏加入 `exportAll/importAll/resetAll`，既有雲端／備份流程會一起攜帶；舊備份缺少 favorites 時保留本機收藏，含 favorites 的新版備份完整取代（含空收藏）。跨裝置請使用新版網站，沒有另改雲端 SQL 或同步衝突規則。
- 限時遠征的計時扣除 `FAV_UI.pausedTime()`；資料夾視窗接收焦點，避免 Enter 重複啟動底下按鈕，QV 原本的 modal 快捷鍵防護仍有效。所有按鈕事件相容上游 iOS `.hap-sw` 子 input，勿改成只認 e.target 等於 button。
- 測試：Edge iPad 路徑 39 項、桌機 38 項（含 390px）通過，全 JS 解析與 `build.py --check --strict` exit 0；原有符號覆蓋提醒仍在。工具／界限：`tools/favorites-qa/README.md`，摘要／截圖：`output/playwright/favorites-*`。測試 context 的 localStorage 已還原；此輪用 HTTP，沒有實機 iPad、file:// 或使用者帳號雲端往返測試。
## 生理光學公式統整（2026-10-13，v90）

- 六個 `content/learn/physopt/` 單元各有 `notes` → `formula-summary`，顯示在知識筆記該單元最上方，不用先完成課程。共 62 組公式（139 行公式），先列公式清單，可點選跳到講解；每組含生活畫面、符號、簡單數字分步練習、正式例子、記法、易錯處，進階推導另行收合。第六單元仍標期中考不考。
- `js/learn.js` 的 `formulaNote()` 和 notes() 渲染與搜尋（包含 warmup／derivation），不新增 lesson／step／複習卡，不改 earned-card gating；既有課程、pick.ids 與進度 ID 經比對 97 個單元完全相同。欄位規格見 `docs/格式_學習模式.md` §3-A，生成的 data/learn.js 勿手改；notes 不視為 teaches 覆蓋。
- `tools/build.py` 檢查 notes 格式與 ID，`js/importer.js` 保留完整筆記；舊導入單元沒 notes 時保留內建新筆記，明確 notes: [] 可清空。修正原掃描把學習單元的 banks（題本 ID）誤認為 bundle 的情況；仍使用原導入、備份與雲端進度流程。
- 內容沿用課程左負右正、Pe/Pv/Pf/Pn 與向量 [q,h]，另對照 OpenStax／KrakenOS。特別釐清臨界角邊界、約化距離 d/n 與光程 nd、像面 C=0 與無焦 B=0、單縫整數暗紋、膜反射相位與振幅匹配；沒有更動原課程字句。核對來源在各統整底部。
- QA：58 項數值驗算、Edge iPad 路徑 40 項、桌機 40 項通過（含 390px）；嚴格建置 exit 0，原有符號覆蓋提醒仍在。工具 `tools/formulas-qa/`，摘要與截圖 `output/playwright/formulas-*`。獨立 context 已還原 localStorage 並移除導入 fixture；此輪使用 HTTP，沒有實機 iPad／file://／真實國中生閱讀理解測試。
## 生理光學考前必看（2026-10-13，v91）

- 六個生理光學單元新增 `notes` → `exam-cram`，知識筆記固定排在公式統整前，共 22 個重點；每項簡列公式、用途、易錯提醒。閱讀不須先上課，不改原有課程、複習與進度。完整 62 組公式統整仍保留。
- 第一～五單元依已收錄 421 題的考點標籤篩選；第六單元另核對 106～114 年《視覺光學》《眼鏡光學概要》26 份原卷（1,300 題）的題幹，以反射率／抗反射膜為重點。相關題包含觀念題，不是該算式的直接命題次數；樣本止於 114 年，勿改寫成最新考題排名或必考。單狹縫／相位保留在完整統整，第六單元仍標期中考不考。
- 內容正本仍在 `content/learn/physopt/`，勿手改 `data/learn.js`。`js/learn.js` 支援兩類筆記的排序、展開與搜尋；build／importer 檢查新欄位。非空舊匯入 notes 補上缺少的內建筆記 id，同 id 自訂内容保留，明確 notes: [] 可清空。格式見 `docs/格式_學習模式.md` §3-A。
- QA：六單元 22 項來源統計核對、97 個原單元與原公式筆記完整性、原 58 項數值驗算、Edge iPad 路徑 26 項與桌機 26 項（含 390px）通過。工具 `tools/exam-cram-qa/`，摘要／證據／截圖 `output/playwright/exam-cram-*`。一次性 context 還原 localStorage、移除匯入 fixture；本次使用 HTTP，沒有實機 iPad／file://／真實考生閱讀測試。快取版本 v91。

## 知識筆記相關題懸浮視窗（2026-10-13，v92）

- 使用者指定學習模式的知識筆記，且第六單元先不做。第一～第五單元「考前必看」20 組公式新增預設收合的相關題連結，共 378 次連結（343 題不重複題目），使用既有 evidence.questionIds 與 Store.Q；第六單元不新增連結，不改題庫或生成資料。
- `js/learn.js` 的 `.cram-related` 是獨立 details，展開才載入列表，不跟筆記全部展開／搜尋自動展開，重載回到收合。點連結呼叫 `QV.previewModal`（js/question.js），完整顯示題幹、文字選項、圖片／題組與答案詳解，不呼叫 render 或 Store.record。Esc／關閉回到連結，Tab 留在視窗內，事件相容 iOS hap-sw 子 input。
- QA：Edge iPad 路徑 73 項、桌機 93 項（含 390px）、全部 JS 語法與嚴格內容檢查通過；全部來源連結有效，逐組實測開關與詳解，閱讀不改作答／錯題／學習紀錄／獎勵。一次性 context 備份還原 localStorage；HTTP 測試，未做實機 iPad 或本輪 file:// 測試。工具與重跑方式：tools/exam-related-qa/；摘要與截圖：output/playwright/exam-related-*。

## 平板知識筆記題目視窗捲動修正（2026-10-13，v93）

- 依使用者 iPad 截圖修正相關題閱讀視窗；同題 physopt-exam-u5-107-sp-49 在舊版外層捲動後標題 top −65px、關閉鍵 −73px，可重現標題被裁掉。QV.previewModal 改用 U.modal 的 contained 選項，只讓內容區捲動、標題與關閉鍵固定，VisualViewport 同步可見高度／偏移，背景固定並保存原捲動位置。
- 關閉還原 body／html 原 inline styles 與清單位置；巢狀鎖定計數、重複關閉保護、observer 外部移除清理。App.go 用 U.clearModals 清掉閱讀視窗後再切頁，避免離開後頁面仍鎖定。一般視窗維持原佈局，題庫和第六單元內容未改；index.html 所有快取版本 v93。
- QA：Edge iPad 路徑與桌機各 25 項（同題長詳解、橫直轉向、390px、可見視窗收縮／偏移 fixture、關閉／Esc／巢狀／切頁／外部移除）、原相關題 iPad 路徑 73 項回歸通過；全 JS 語法與嚴格建置檢查通過。獨立 context 還原 localStorage，HTTP 模擬，未做實機 iPadOS／Safari 或本輪 file:// 驗證。工具 tools/modal-viewport-qa/，結果與截圖 output/playwright/modal-viewport-*。

## 公式統整相關題（2026-10-13，v94）

- 使用者指定「學習模式 → 知識筆記 → 公式統整」，先做第一～五單元。50 組公式新增 relatedQuestions，632 次連結、495 題不重複題目，其中 67 題為老師講義原題；31 組公式有老師講義題。排序以老師講義優先，再國考、單元練習，列表標明來源。第六單元完整內容與相關題狀態未改。
- js/learn.js 共用 note-related 收合／延後建立列表，保留考前必看的 cram-related 與新增 formula-related，各自預設收合，不隨全部展開。沿用 v93 的固定標題與關閉鍵閱讀視窗。原公式講解與課程流程不變，內容正本在五個 content/learn/physopt JSON，data/learn.js 由 build 生成。
- 依現有題目逐組核對，規則在 tools/formula-related-qa/link.py；沒有老師原題可配的公式用單元練習。第一單元週期搭配頻率換算作延伸，relatedHint 明確說明題目本身沒有問週期。build 檢查 relatedQuestions 的不重複／存在性，importer 保留連結，舊筆記缺少欄位依相同公式 id 補入內建連結，明確 [] 可清空。
- QA：97 個單元（排除新增連結欄位）與原公式講解／進度 id 不變，整個第六單元與題庫完整性一致；原 58 項數值驗算、Edge iPad 路徑 192 項與桌機 192 項、全 JS 語法與嚴格建置檢查通過。獨立 context 還原 localStorage、移除匯入 fixture；HTTP／Edge 模擬，沒有實機 iPadOS 或本輪 file://／雲端往返驗證。工具 tools/formula-related-qa/，報告／截圖 output/playwright/formula-related-*。

## 視光學大一下：九堂總複習（2026-10-18，v124）

- 本次只改114大一下第01～09單元各一堂最後的「國考重點複習」，共9課，均已改寫與驗證；其他正課、99名詞和已完成的大二上27課不動。沿用JCC認可版的具體對象→名詞→原因／操作→數字，短表格、固定配色、自由概念頁節奏。
- 接手讀`SESSION_NOTE_OPTOMETRY_S114_REVIEW.md`、`docs/視光學大一下_總複習改寫.md`、`tools/learn-redo/s114-review-progress.json`。逐課腳本`s114_review_01.py`～`09.py`的基準為a72883c；重跑後先執行`s114_review_corrections.py`，再build和QA，避免13處舊文錯誤回流。
- 保留原32檢核題幹、33記憶卡正面與考題來源；其他正課逐欄比對不變。更正logMAR計分條件、遠點符號／AA、NPC非單項確診與角膜假設指數等，逐欄前後文在`s114-review-corrections.json`。總演練限本單元國考題本。
- 表格CSS只擴至上述九堂複習，快取v124，未改播放器JS或存檔格式；舊進行中頁序可能不同，可回課頭重讀。
- 驗證：18項數值；Edge file:// 1000／390px實際逐頁470次、64判分、36範例展開、6互動狀態、18抽題池／18導航，0問題；strict build通過。一次性context備份還原localStorage；非實機iPad、真人理解測試或完整專業審稿。可攜報告在`docs/s114-review-readability/`。

## 學習戰鬥畫面捲動縮小（2026-10-18，v125）

- `js/learn.js`的`pinBattle()`讓課程戰鬥條捲動後縮小固定於topbar下方；同一角色Canvas與場景繼續出招，不複製或重建動畫。回頂恢復原尺寸，平靜模式連佔位一起收起。
- `.lp-battle-pin`使用sticky，`lpBattleSpacer`補縮小差額，避免教材跳動；rAF節流、ResizeObserver追蹤工具列高度，離課／切頁清理監聽。桌機212→136px、手機168→114px；只改學習播放器，正式遠征不動。
- Edge file://桌機／390px共30項通過，含2次真實答題觸發攻擊、捲動前後教材位移0、旋轉寬度、平靜切換、離課重進與同Canvas保存。工具`tools/learn-battle-pin-qa/check.cjs`，報告`docs/learn-battle-pin/qa.json`；一次性context備份還原localStorage，未做實機iPad測試。

## 視光學大一下59堂正課易讀版（2026-10-18，v126）

- 範圍：01～09的41主要教學＋18串連／整合驗收，共59課。逐課補138頁手寫白話橋梁，先具體對象→命名→原因／操作→數字，短表格與金色重點，再分頁閱讀原完整正文、考點和示範；不新增一堆檢核。
- 保留原167檢核題幹、250記憶卡及進度ID，其他正課欄位、九堂總複習、99名詞與其他科目不動。106處必要更正有before／after／path，PH、COLC、AA、MRP、工作鏡與瞳孔機制等同步改正文、題解與卡背，勿把舊錯誤加回。
- 接手先讀SESSION_NOTE_OPTOMETRY_S114_COURSES.md、docs/視光學大一下_正課易讀版.md及tools/learn-redo/s114-course-progress.json。腳本s114_course_01.py～09.py與s114_course_integrations.py，基準a183a46；重跑後須再跑s114_course_corrections.py、build與QA，不重跑舊匯入器。每課更新Session Note；未驗證不能標完成。
- CSS僅擴到大一下01～09；概念可連續多頁，pace free。散光首課加已驗證的光斑互動，其餘4個原互動保留。v125學習戰鬥固定縮小功能保留；舊進行中頁序可能變，可回課頭重讀，未清除存檔。
- QA：嚴格建置、17數值、原正文／考點／題／卡／編譯ID與其他pack比對通過；Edge file:// 1000／390px實際2276頁、288單選判分、46自評流程、118範例／118實戰／118導航、28互動狀態，0問題。戰鬥固定縮小30項回歸通過。報告docs/s114-course-readability/；獨立context備份還原localStorage，未做實機iPad、真人理解測試或完整專業審稿。

## 星號收藏與知識比較（2026-10-19，v127）

- 學習圖解的每個名稱、知識筆記中已讀圖解的每個名稱都可個別加星號；以單元／課／原圖／名稱識別，保留原圖、來源及該點編號，沿用使用者調整過的 pins。原始內容與點位不改。
- 學習檢核、自編練習、魔王題與複習題在答案揭曉後可「加入知識比較」；題庫實戰也支援，保留題圖、選項、正解與詳解。自評題揭曉後即可加星號，無須先自評。
- 學習模式 → 知識筆記 →「★ 星號收藏・知識比較」可依科目、單元、名稱／答案與搜尋篩選。桌機雙欄、手機單欄，每頁20筆。收藏立即可查，不受課程完成門檻限制；一般概念卡收錄規則照舊。
- `js/learn.js` 的 `D.starred` 儲存內容參照與時間，隨既有 `Store.exportAll/importAll` 的 learn 欄位保存；不與普通題庫的 `Store.favorites` 混用，不改作答、獎勵或複習排程。缺少導入來源時暫不顯示，但保留參照。`js/question.js` 新增可選 onReveal 回呼供學習自評題使用。
- Edge file:// 桌機1100px／手機390px共64項通過，含保存／備份往返、原圖與調整點位、篩選／搜尋、分頁、鍵盤及零頁面錯誤；獨立context的localStorage已還原。JS語法、git diff --check及 `python tools/build.py --check --strict` 通過；既有5個縮寫覆蓋提醒保留。未做實機iPad或真實雲端往返。
- QA與重跑方式：`tools/knowledge-qa/README.md`；結果／截圖：`output/playwright/knowledge-stars-*`。
## AI 助教當頁圖文＋睫狀動脈別名（2026-10-19，v128）

- `LEARN_UI.pageCtx()` 附當頁可見文字與圖片描述；課程與知識筆記的一般提問自動帶入，不必只按一鍵講解。`js/ai.js` 在瀏覽器把圖轉成像素（JPEG，最大2048px）並疊上畫面中的編號位置；每次至多8張，失敗明說，不靜默漏圖。互動iframe沒有即時截圖。
- 本機file://受畫布限制時，從`CLOUD_CFG.assets`的已發布網站取同路徑圖片，HTTP(S)仍用當前網站圖片；未發布的本機導入圖可能無法讀取。圖片只存在請求內，對話記憶不累存base64；文字歷史過長時先移除最舊的完整問答。
- 後端`supabase/functions/ai-chat/index.ts`接受驗證過的JPEG/PNG/WebP data URL與文字，分開限制圖／文字大小。含圖只走明確支援視覺的Google Gemini與OpenRouter Gemma 4免費模型；禁止靜默丟圖轉純文字，全部失敗不扣次數。原文字鏈、登入與用量檢查保留。
- Supabase `ai-chat`已部署version 3（ACTIVE，沿用原verify_jwt=false及函式內登入檢查）；正式端點OPTIONS 204、未登入POST 401。沒有以真實學生帳號驗證模型辨圖品質。
- 名稱判分補「短後睫狀動脈／後短睫狀動脈／睫狀後短動脈」與長血管對應三種寫法；課內name.zh、跑台accept、字源match及專案外`E:\NEWTEST\eye_work\atlas\names.py`同步。維持中英文都要正確，不做任意字序模糊比對。正本content已build，題號／主要答案／英文不變。
- 後端21項、瀏覽器40項（桌機／手機HTTP＋桌機file://）、別名18項及原星號72項回歸通過；fixture沒有真實模型醫學品質或實機iPad驗證。工具與界限：`tools/ai-vision-qa/README.md`，結果／截圖：`output/playwright/ai-vision-*`與`ciliary-alias-*`。
- 星號依使用者追加要求改為：清單不放收藏按鈕，點名稱／編號打開說明後才出現小☆；點字源名詞視窗也有小星星（js/glossary.js），優先收藏目前圖解的該點，保留對應原圖。收藏區以小★取消收藏。

## 實驗課總複習互動圖／其他分類／鮑氏環（2026-10-20，v129）

- 老師講義三單元的總複習「總圖｜原課名」改為先看互動圖：下拉切圖、點標記／名稱、喇叭念英文、小星星、遮住名稱與調整標記；完整標註圖可展開、原總表保留。`js/learn.js` 依總圖標題匹配來源課，共用renderDiagram，GLOSS.speak對外供喇叭使用；星號及pins仍對應原課原圖。
- 只改現有卡片的呈現，課程ID／步驟索引／問題與答案不變，不會重排既有學習進度。改課名須同步總圖標題。互動圖共43張，三單元皆有。
- 眼解剖實驗學習目錄保留「實驗課（依老師講義）」「實驗手冊名詞（考試範圍）」，其餘9個單元收進「其他」。content.path同步，課程／知識筆記入口順序一致；題庫分類未改。
- 標本60的鮑氏環往後移至(23.81%,58.43%)，與梅氏環(19.3%,40.9%)拉開；兩個圖解、總圖、課內題、跑台題同步，4張註記圖加-baum-v2檔名避快取。底圖不改，來源座標E:\NEWTEST\eye_work\vp\bases.py已更新。
- Edge file://桌機與390px手機86次切圖、522項通過；原星號72項回歸通過，strict build與JS語法通過。獨立context已還原localStorage；發音只驗證speechSynthesis事件，未實機iPad或人耳評估。
- 接手與重跑方式：tools/eyelab-qa/REVIEW_ATLAS.md；小範圍更新腳本update_review_atlas.py（不要重跑整套圖鑑產生器覆寫content）；報告與截圖output/playwright/review-atlas-*。

## 新職業與第二批造型（2026-10-24，v149）

- 新增影刃 `assassin`、武僧 `monk`、吟遊詩人 `bard`，各男／女 8 款；原五職業各追加男／女 4 款（`m5..m8`／`f5..f8`）。合計 **128 款圖集造型，1,024 個原繪姿勢**，其中 88 款本次新增。每款待機／眨眼／四招／爆擊蓄力與重擊，由共用播放器組成動畫；PNG 正本未程式改繪。
- 新職業解鎖費 140／150／160 魂晶；各職業 `m1`／`f1` 造型免費，預設穿 `m1`。`js/store.js` 管預設，`js/heroes.js` 管售價：原款價格不變，5～8 款為 200／220／240／260。保留舊造型 ID、已購造型與騎士免費薔薇近衛；不重設存檔、不另送禮物。兌換券排除所有免費款，衣櫃計數依實際清單。
- 能力／15 技能在 `js/content.js`、`js/run.js`：影刃滿血先手與閃避，武僧連擊護盾，吟遊詩人第四次答對增傷與治療。`js/fx.js` 各四招與爆擊；`js/learn.js` 沿用既有課程流程，補新職業被動與各自的能量必殺技。
- 圖片快取保留最近 24 張，另保護畫面內／出招中的角色，避免瀏覽衣櫃後一直持有 128 張已解碼圖集。`HeroAnim.cacheSize/cacheLimit` 可唯讀檢查；靜態姿勢與播放共用 2px 畫布邊界。
- 產製與接手：[SESSION_NOTE_HERO_EXPANSION.md](SESSION_NOTE_HERO_EXPANSION.md)。設計／每款完整提示詞：`docs/hero-art/expansion-old-actors.json`、`expansion-new-actors.json`；生成與修正原路徑在同目錄的 expansion generation logs／`generation-old/`／`generation-root/`。原先 40 張 PNG 的 Git blob 比對完全相同。
- 圖集正本仍在 `assets/heroes/`。`python tools/sync_hero_expansion.py` 合併 128 款 registry／manifest，之後 `python tools/hero_atlas.py` 生成 metadata；不要手改 hero-atlas.js。`--allow-missing` 只供產製中準備 registry，不能當完成檢查。舊版固定 40 款的 QA 工具不適用本版，改用 `check_hero_expansion*.cjs`。
- 展示頁 `docs/hero-art/preview.html` 可 file://，按職業切換 16 款並試播；快取 v149。驗證與界限見交接文件及 `docs/hero-art/expansion-*-qa.json`。Edge 的 file:// 畫布受來源規則限制，像素讀取在 HTTP 驗證，離線流程另測；沒有實機 iPad 或真實帳號雲端往返驗證。

- 本版正式 QA：88 新圖集／128 atlas、1,024 姿勢、128 購買換裝、8 職業實際答題、640 次動畫、154 項 1000／390px 路線／存檔、32 支 JS 與 strict check 全通過。摘要 `docs/hero-art/expansion-qa-summary.json`；獨立 context 的 localStorage 已還原。
