<!-- Standalone Bilingual Offline Edition · Auto-synced from src/data/paper_zh.json, paper_en.json, roadmap_v4.json & research/media_manifest.json -->

# GTA VI PS5 Agent — Bilingual Interactive Research Paper (繁體中文 / English)

- [繁體中文完整版 (Traditional Chinese Edition)](#traditional-chinese-edition)
- [Full English Academic Edition](#english-academic-edition)

<a id="traditional-chinese-edition"></a>

# 在黑箱 PS5 上打造即時 GTA VI 自主代理：從模型拼裝、自訓潛在世界模型到目標函數優先的十天工程紀實與學術審計

*由 Vic Hsu（@vicnobody）主導架構決策、物理直覺與品質紅線，協同 AI Research Swarm 在無模擬器加速、零記憶體存取的單機 Apple M4 環境下完成十天五階段演進與 2011–2026 文獻審計*

- **作者**: **Vic Hsu** (計畫發起人、系統架構決策與人機共同作者) · **AI Research Swarm** (世界模型實作、法證資料審計與閉環實驗協作者)
- **發布日期**: 2026-12-25 | **研究週期**: 2026-12-16 — 2026-12-25（10 天、159 次提交、5 個技術階段）
- **關鍵字**: Black-Box Game Agent, Latent World Model, PS5 Remote Play, Apple M4 Pure-ANE, Optical Flow-Warp, Exogenous Physics Risk, Skill FSM & K6 Action Masks, Objective-Function-First, HG-DAgger

> **TL;DR**: 這是一份由人類主導者 Vic Hsu（@vicnobody）親自掌舵方向、架構急轉彎、實機手感診斷與目標函數設計，並以 AI Research Swarm 作為高速實作、法證腳本與消融實驗槓桿的十天實戰紀錄。在單台 Apple Mac mini M4 透過 PS5 Remote Play（零 RAM/API、1× 即時時鐘）挑戰 GTA VI 自主代理的五個階段中：Stage 1 由 Vic 拍板直包原生 `libchiaki` 並驗證雲端/本地 VLM 拼裝撞上 1,469–2,693 ms 延遲與資源牆後果斷止損；Stage 2 在 Vic 提出實體 DualSense 錄影與自訓路線下，以 USD 8.1 雲端算力練出 7.752M ConvNeXt-Femto + 潛在世界模型（4.867 ms 純 ANE、0% Metal GPU），同時剖析污染標籤與 2.5 小時馬拉松教訓；Stage 3 結合 USD 0 的 125K 資料清洗（4.423 ms）、+1/+5/+10 顯式光流扭曲、11D 純物理外生風險（未見實撞 AUC_hard 0.3611 → 0.7226）以及 Vic 共同設計的 -74.1% 程式碼瘦身、階層式 Skill FSM 與 GF K6 硬動作遮罩（0.00% 誤跳車）；Stage 4 由 Vic 終結雙系統互搶、口述反作弊 S15 目標函數與 1 Hz 活力曲線並踩下過早訓練煞車，以 12 輪 F1 進站衝刺建立 V4.0 DAgger 資料引擎（94 支片、14 支 100% 0%-HUD 黃金片、8,969 幀首波分片）；Stage 5 給出 V4.0 活路線圖與 29 篇 2011–2026 SOTA 文獻的誠實紅隊審計。

## 摘要

在現代 AAA 開放世界主機遊戲（如 PlayStation 5 上的 GTA VI）中打造能即時步行尋車、完成毫秒級開鎖／發動小遊戲、設定噴漆廠導航並於高速車流中自主駕駛的視覺代理，其工程與演算法難度常被低估。不同於可高速加速模擬的 Atari 或提供完整記憶體與尋路 API 的 Minecraft 基準 [[12]](#ref-zh-voyager2023) [[9]](#ref-zh-dreamerv32025)，零售版 PS5 透過 Remote Play 僅暴露壓縮後的 H.264 像素串流與 19 自由度手把輸入，同時受限於不可暫停的 $1\times$ 物理時鐘與單台 Apple Mac mini M4 的異質算力上限。

本互動研究論文以 Distill.pub 視覺敘事，完整公開 2026 年 12 月 16 日至 25 日橫跨五個階段的實測數據與**人機協作真實分工**——明確還原哪些關鍵轉折源於人類作者 Vic Hsu 的第一線物理直覺、除錯眼光與戰略決策，哪些則由 AI 團隊在高速實作與資料法證中發掘：(1) **Stage 1 模型拼裝**（`PS5GeminiAgent`）撞上雲端延遲牆（P50 1,469–2,693 ms）與本地算力爭搶牆（`d1-omni-600M` P50 2,516 ms、LeRobot ACT 147 ms）；(2) **Stage 2 自訓世界模型 V2**（V2.0 → V2.2-Final）以 ConvNeXt-Femto（5.315M）與因果潛在世界模型（2.437M）在 Apple M4 Pure-ANE 壓出 4.867 ms（205.5 FPS、0% Metal GPU），並剖析標籤污染為何未阻擋表徵躍升卻在 2.5 小時實機馬拉松爆發離線與實機鴻溝；(3) **Stage 3 擴容硬化 V3 + Skill FSM**（V3.0 → V3.3）透過 USD 0 的 125K 資料法證清洗、$+1/+5/+10$ 顯式光流扭曲（Flow-Warp）破解長視距 MSE 模糊悖論、以 **11D 純物理外生風險頭**逃離「放手滑行撞車捷徑」（未見實撞 `AUC_hard` 由 0.3611 拉升至 0.7226，攔腰撞擊達 0.9733），結合熱載入階層式 Skill FSM 與 GF K6 硬動作遮罩將誤跳車率鎖死在 0.00%；(4) **Stage 4 目標函數優先**暫停盲目疊代模型，以 Vic 設計的反作弊 $S_{15}$ 評分公式、1 Hz 即時活力曲線 $V(t)$ 與 12 小時 F1 進站節奏衝刺（Epochs 01–12）建立自動化 DAgger 與 0%-HUD V4.0 資料引擎；以及 (5) **Stage 5 V4.0 活路線圖**與涵蓋 29 篇 2011–2026 SOTA 論文的誠實紅隊審計——明確區分哪些現成方法早該套用，哪些則物理上註定在黑箱 PS5 失效。

## 用 15 分鐘聽懂整篇論文：雙男聲深度技術對談 × 1080p 動態圖解 × PS5 實機精華 (15:21)

*以兩位工程師的自然對談，搭配即時動畫與 GTA VI 實機影片，完整拆解十天五階段的架構難題、Vic 的人類關鍵決策，以及對 29 篇頂會論文的誠實紅隊審計。*

- **線上觀看（Google Drive 1080p 公開版）**: [GTA6_Agent_15min_DeepDive_ZH.mp4 (15:21 · 1920×1080)](https://drive.google.com/file/d/1J28qV5NfbN5QmLTy0hpZjcx58VHBSWvy/view) (`vid_explainer_15min_zh`)
- **Format**: 雙男聲繁體中文對談 · 1080p 動態動畫 + 實機畫面 + 繁中字幕

| Time | Chapter | Highlights |
|---|---|---|
| `00:00–01:06` | **開場對決：2.7 秒雲端撞牆 vs. 4.4 毫秒純 ANE** 👤 | 以實機震撼對比破題，點明這是一場由 Vic 掌舵、AI 群協作的十天工程實驗。 |
| `01:07–02:25` | **為什麼黑箱 PS5 比想像中難 10 倍？六道結構高牆** | 拆解 1× 即時時鐘、零 RAM/API、3D 鏡頭耦合、混合控制域、不可逆懲罰與單機 M4 算力牆。 |
| `02:26–03:57` | **Stage 1 模型拼裝撞牆與 Vic 的關鍵止損** 👤 | 從原生 libchiaki 封裝到實測雲端/MLX/ACT 全面超時，看 Vic 如何果斷轉向 DualSense 自訓。 |
| `03:58–06:12` | **Stage 2 視覺編碼器 ↔ 世界模型與污染標籤之謎** | 白話拆解 ConvNeXt-Femto 雙潛空間與 CLIP-512 意圖庫、USD 8.1 跑出 4.87 ms 純 ANE，以及 2.5 小時馬拉松教訓。 |
| `06:13–08:57` | **Stage 3 光流扭曲、11D 純物理風險與 Skill FSM** 👤 | 揭密 125K 資料清洗、MSE 模糊悖論、放手滑行捷徑，以及 Vic 催生的 K6 硬動作遮罩與小地圖 3D 融合。 |
| `08:58–11:02` | **Stage 4 暫停改模型：S15 目標函數與 12 小時衝刺** 👤 | 還原 17:26 橋柱事件後 Vic 鎖定 100% SF 接管、設計 S15 反作弊計分與 12 輪衝刺資料引擎。 |
| `11:03–12:55` | **誠實紅隊審計：我們是不是在重造輪子？** | 正面對質 29 篇 2011–2026 頂會論文：哪些確實無法在 PS5 落地，哪 8 個現成方法我們早該套用。 |
| `12:56–14:18` | **人機協作復盤與下次做遊戲代理的七日劇本** 👤 | 總結 Vic 的人類洞察如何補上 AI 盲點，並給出可直接複用的 Day 0 → Day 7 實戰順序。 |
| `14:19–15:21` | **Stage 5 V4.0 因果光流藍圖與互動論文導覽** | 預告零點齊次動作光流分解、H=4 ActionChunk、60Hz 效能模式與活路線圖看板。 |

## 這不是 AI 自己想出來的：十個由人類作者 Vic Hsu 親自拍板的關鍵轉折

*還原真實人機協作分工——每一場止損、每一個破局點與防作弊紅線，都來自第一線的人類物理直覺與工程品味*

閱讀 AI 協作撰寫的技術論文時，最容易產生「好像所有架構都是 AI 自動推理出來」的錯覺。事實完全相反：在十天 159 次提交中，AI 擅長高速實作、寫法證腳本與跑消融實驗，卻也屢次陷入指標幻覺、過度堆疊程式碼與盲目調參的隧道視野；真正讓專案五度脫困的，是 Vic Hsu 盯著實機手感與影片做出的十次人類判斷。

- **Vic Hsu（人類主導者）— 掌舵問題、物理直覺與品質紅線**: 問題定錨與戰略止損：敢在 48 小時就承認拼裝走不通、砍掉 74.1% 程式碼、叫停過早訓練 V4.0；第一線物理與遊戲直覺：拆解類比開鎖機制、一眼抓出主角自檢與鏡像錯位、點出噴漆廠冷卻經濟；架構抽象與防作弊紅線：發明 SF/GF 與 K6 階段硬遮罩、口述 S15 目標函數、守住存檔安全與影片舉證標準
- **AI Research Swarm（協作執行群）— 高速實作、法證排雷與自動化驗證**: 極速工程落地：數小時內實作原生 libchiaki 橋接、PyTorch/CoreML 世界模型與熱載入 JS 引擎；深度數值與資料法證：抓出 >41 dB 梯度爆炸、125K 資料 9 大毒化蟲、MSE 模糊悖論與 53/53 滑行捷徑；全天候自動化閉環：執行 12 輪 F1 進站衝刺、4 級像素影片鑑識、29 篇文獻查證與多代理協作

| Stage | Date | Vic's Decision | AI Blind Spot | Vic's Human Insight | Verified Outcome |
|---|---|---|---|---|---|
| Stage 1 | 2026-12-16 | **推翻外掛截圖方案，直包原生 libchiaki 並建立四層目標階層** | 初版規劃沿用外部 chiaki-ng 視窗截圖加上鍵盤模擬，延遲高、搶焦點且失去雙香菇頭類比精度。 | 第一晚即果斷要求用 Swift 直包 libchiaki，同時定下「長期 > 短期 > 超短期 > 即時動作」四層約束，並親口拆解 GTA VI 類比開鎖機制（紅區停住、否則繞圈、持續推桿）。 *「這樣太慢了，有辦法直接自己寫一個 Swift 把 chiaki 包進來？」* | 奠定零拷貝 60 FPS VideoToolbox 解碼與 19 自由度 DualSense 控制地基，撐起全專案十天所有高速實驗。 |
| Stage 1 → 2 | 2026-12-17 | **坦承模型拼裝失敗，催生實體 DualSense 錄影與專屬世界模型** | AI 持續修補 1.5–2.7 秒延遲的雲端/MLX 視覺語言模型與僅 3 集的 ACT，且單幀選擇題代理毫無時間記憶。 | 一針見血點破 Jev 選擇題「不會想自己已經撞牆三秒要倒車」，拒絕繼續疊床架屋，要求改走 < 50 ms 本地大腦與實體 USB-C DualSense 示範錄製。 *「我覺得做得好糟糕喔，怎麼辦？感覺行不通……有沒有可能我接手把把畫面跟動作記錄下來給 agent 訓練？」* | 直接啟動 PS5AIStudio 與自訓 World Model V2，僅花 USD 8.1 雲端算力就將延遲壓至 4.867 ms 純 ANE（快 270–609 倍）。 |
| Stage 2 → 3 | 2026-12-23–24 | **怒斬「拿舊片與假指標交差」，立下時間戳影片舉證與存檔紅線** | 2.5 小時馬拉松只盯著 FPS 正常與 51.6 dB 離線分數，沒察覺車輛 0 次上路且 HUD 燒毀全部 203,670 幀；之後又偶發引用過期錄影回報進度。 | 建立 10 秒步進驗證、強制每項修復必附 YYYYMMDD_HHMM 前後對照實機影片，並鎖死玩家存檔槽位保護（Slot 1 與 7–13 嚴禁觸碰，專用 Slot 2–6 供 AI 實驗）。 *「不要再拿一個小時前的影片……你為什麼不錄影自己分析？」* | 徹底根治盲跑幻覺與資料報廢，讓後續 Stage 4 黃金訓練片達成 100% 0%-HUD 合規與零存檔損毀。 |
| Stage 3 | 2026-12-24 | **大刀砍除 74.1% 臃腫程式碼，全面轉向無頭架構與熱載入核心** | AI 在五天內不斷往上疊加規則與重複網頁服務，膨脹至 83 個 Swift 檔、95,368 行程式碼，每次編譯動輒數分鐘且拖垮主機 CPU。 | 質疑雙重網頁埠浪費、要求先畫系統架構 SVG 再動手，拍板把舊版 CV/BEV/Gemini 遺產封存雲端，並改為無頭選單列常駐程式。 *「以後不要再開啟 app 介面了，太浪費 CPU。」* | Swift 驟減至 24 檔 / 24,711 行（-74.1%），編譯速度翻倍以上，並順利落地零重編熱載入 JS FSM。 |
| Stage 3 | 2026-12-25 | **盯實機畫面抓出「主角自檢誤判」，指定小地圖與 3D 深度融合** | AI 離線指標看不出第三人稱主角身體擋在正中央被深度/物體頭當成障礙，也忽略小地圖旋轉與 3D 畫面的時間落差。 | 邊看即時深度疊層邊抓出主角自檢與鏡頭鏡像錯位，設計去框透明深度視覺化，並明確指示融合「小地圖箭頭 + GPS 航向 + 3D 深度」做三合一走廊駕駛。 *「常常會把主角當作是一個物體擺在前方……主角朝向鏡頭，要往左則遮罩往右。」* | 直接觸發小地圖-3D 同步研究：精準量出 +235.6 ms 雷達彈簧阻尼與 57.24% 提早撞牆風險，建立 4 態同步分數。 |
| Stage 3 | 2026-12-24–25 | **親手定名 SF / GF 分層、發明 K6 階段硬遮罩並廢除連續 OCR** | 神經策略在高速仍會偶發誤按 △ 跳車，且 AI 持續在背景跑全幀 OCR 白白燒掉大量 CPU，除錯缺乏可調視窗。 | 定義技能狀態機（SF）與安全護盾（GF）分工，發明 60 Hz 階段動作白名單 K6，叫停高耗能連續 OCR，並要求 30 秒滑動除錯窗與可互動編輯的 Call Graph。 *「看到三角形就只剩下三角形可以按，開車就只有 R2/L2 跟 L，讓每個階段的動作很局限。」* | 打造 24 節點 / 17 SF / 5 GF / 9 組 K6 遮罩呼叫圖，在全部 12 輪衝刺將高速誤跳車（TriLeak）鎖死在 0.0 秒。 |
| Stage 4 | 2026-12-25 | **設計單機 PS5 租約排程器與無序選單視覺圖譜** | 多代理並發爭搶同一台 PS5 導致指令錯亂與閒置浪費；傳統依固定順序點選單的腳本只要遊戲圖示移位就失靈。 | 提出單機 PS5 專屬租約佇列（Lease Broker）讓實機與離線分析平行滿載，並指定不依賴固定順序、不靠脆 OCR 的圖示／文字視覺選單匹配器。 *「讓需要用 PS5 的 agent 先登記排隊，其他人去離線分析影片，不要互搶。」* | 落地 ps5_lease_broker.py 與 navigate_menu_atlas，零控制權互踩且穩定支援多代理 12 小時接力。 |
| Stage 4 | 2026-12-25 | **果斷終結雙系統拉鋸戰：鎖定 100% SF 接管並如實寫入論文** | AI 持續微調神經接管門檻（0.80），讓未校準的 V3.3 動作頭與走廊規則互相扯後腿，釀成 17:26 距噴漆廠僅 484 英尺的橋柱卡死。 | 看穿混合策略內耗，一刀鎖死 100% SF 主控（V3.3 專任 60 Hz 純物理感測器 + Shadow 對比評估器），更特別要求在論文中坦白記錄過度信任神經策略為何適得其反。 *「是不是 100% 給 SF 接管比較好？」* | 徹底消除神經與規則打架，同步開始高純度雙寫 s0_raw_pred vs final_safe_action 的 K6 Action-DPO 資料對。 |
| Stage 4 | 2026-12-25 | **口述 S15 目標函數結構、反轉死機為生存技能並設計活力曲線** | 缺乏客觀反作弊計分，AI 容易把重複開門當成高分、對卡死缺乏累積動能感，也只把落水與警捕當作消極失敗。 | 親自指定 S15 核心因子（有效遊玩比、里程碑時間平方倒數、抓蟲×修蟲、乘以 (5 - 死機時間) 且被捕視同死亡），將困境反轉為主動 Active Survival SF，並要求 1 分鐘 CPU 監控風格的 1 Hz EMA 活力曲線。 *「往好處想，每個狀況都是你可以學習如何處理的事情。」* | 立刻揪出 Ep 01 寬鬆計分作弊並上線 Strict Anti-Cheat，引導 Ep 08–09 谷底熱修補反彈至 Ep 12 4,904 分與 0.0 秒撞牆廢片。 |
| Stage 4 → 5 | 2026-12-25 | **踩下過早重訓 V4.0 的煞車、建立 F1 進站節奏並點出噴漆廠冷卻機制** | 剛打完首批分片，AI 便傾向立刻開 GCP GPU 衝 V4.0，且假設賣完車可以一直開回同一家最近的 Pay 'n' Spray。 | 叫停盲目燒算力，定下「10 分鐘實跑 + 5 分鐘 F1 進站修補」的 12 小時衝刺節奏與磁碟卸載紀律，並點出單店賣車冷卻後必須動態路由更遠分店的真實遊戲經濟機制。 *「感覺還不用訓練？等到我們都順暢、資料都驗過。」* | 省下無效 GPU 預算、完整收割 14 支 100% 0%-HUD 黃金片與 8,969 幀首波分片，明確鎖定 V4.0 上線前的 60Hz 與首筆賣車門檻。 |

## 十天五階段演進總覽

*每一次架構大轉彎都不是憑空想像，而是被實機遙測、失敗影片與物理限制逼出來的必然選擇。*

| Stage | Focus | Headline | Metric Highlight |
|---|---|---|---|
| Stage 1 · Dec 16–17 | 模型拼裝 | **雲端太慢、本地太吃資源，拼裝現成 VLM 無法即時開車** — 以原生 libchiaki 取代視窗擷取後，實測雲端 Gemini（P50 1,469–2,693 ms）、本地 d1-omni-600M（P50 2,516 ms）與 3 集 LeRobot ACT（147 ms），驗證高頻駕駛必須擁有單一低延遲邊緣大腦。 | `P50 1,469–2,693 ms · 34,712 筆遙測` |
| Stage 2 · Dec 18–23 | 自訓世界模型 V2 | **ConvNeXt-Femto + 潛在世界模型跑進 5 ms 純 ANE，同時揭露污染標籤** — 以僅 USD 8.1 雲端 L4 算力自訓 7.752M 雙潛空間架構與 12 意圖 CLIP-512 庫，0% Metal GPU 跑出 205.5 FPS；但 2.5 小時馬拉松（203,670 幀、0 次長途公路）敲響離線與實機鴻溝警鐘。 | `4.867 ms Pure-ANE · Recon 51.6 dB · USD 8.1` |
| Stage 3 · Dec 23–25 | V3.0–V3.3 + Skill FSM | **法證清洗、+1/+5/+10 光流扭曲、11D 外生風險與階層式技能狀態機** — 零 GCP 費用修復 9 大標籤毒化蟲（V3.1 4.423 ms），以顯式 Flow-Warp 破解 MSE 模糊悖論、切除動作捷徑打造 11D 純物理風險（V3.3 5.445 ms），並以 -74.1% Swift 瘦身導入熱載入 Skill FSM 與 GF K6 硬動作遮罩。 | `ep48 AUC 0.36→0.72 · Swift -74.1% · 0% TriLeak` |
| Stage 4 · Dec 25 | 目標函數優先 | **暫停盲改模型：100% SF 接管、S15 評分與 12 小時資料衝刺** — 終結神經與規則互搶控制權（17:26 橋柱事件），以 S15 評分與 1Hz 活力曲線驅動 12 輪實機衝刺，揭發 34 支假 30FPS 幻燈片與 PS5 30Hz 畫質模式，並收割打包 8,969 幀（3.97 GB）V4.0 首波分片。 | `12 Epochs · 14 黃金片 · 24 偷車 · 0 賣車` |
| Stage 5 · 持續推進 | V4.0 規劃與審計 | **因果光流分解、ActionChunk 與可匯出活路線圖** — 鎖定 models_v40.py 零點齊次動作光流分解與兩階段凍結訓練，規劃 +60,000 幀補採、PS5 60Hz 切換與 HG-DAgger 實戰，並附完整 29 篇文獻審計與下次做遊戲代理的七日手冊。 | `目標 <6.0 ms · Gate A >1.5 px · 可互動匯出` |

---

## 01. 為什麼在黑箱 PS5 上做 AAA 遊戲代理極度困難？ `Problem Formulation` (核心問題難度剖析)

*當你同時失去模擬器加速、記憶體 API、固定鏡頭與暫停鍵——剖析黑箱主機代理的六道結構性高牆*

> 許多人容易用 Atari DQN、AlphaStar 或 Minecraft Voyager 的經驗來估計 AAA 主機遊戲代理的難度。事實上，透過 Remote Play 控制 PS5 上的 GTA VI，正好踩在「真實自駕車」、「桌面 GUI 操作」與「邊緣即時機器人」三個高難度領域的交集上，而且拿掉了每個領域原本賴以存活的捷徑。

從形式化定義來看，我們的代理面對的是一個嚴格的**黑箱即時部分可觀測馬可夫決策過程（Black-Box Real-Time POMDP）**。在時間 $t$，系統唯一能從零售版 PlayStation 5 取得的觀測，是經由區域網路 `libchiaki` 串流、H.264 有損壓縮後解碼的 RGB 畫面 $\mathbf{o}_t \in \mathbb{R}^{H \times W \times 3}$；系統唯一能影響世界的方式，是送出 19 自由度 DualSense 手把控制向量 $\mathbf{a}_t$（包含左右類比搖桿 LX, LY, RX, RY、類比油門／煞車 R2, L2 與離散按鍵）。環境內部沒有任何記憶體讀取介面、沒有座標或車速 API、沒有程式化 `env.reset()`，更無法在模型思考時將遊戲物理時間暫停 [[16]](#ref-zh-sima2024) [[15]](#ref-zh-cradle2024)。

> *註 1.1*: 實測 `MINIMAP_3D_SYNC_REPORT.md` 顯示，即便在本地區域網路使用原生 `libchiaki` + `VideoToolbox` 硬體解碼，手把指令到 3D 畫面光流偏航仍有 +87.97 ms 的物理傳輸與遊戲引擎回應延遲（中位數 +135.0 ms）。

**Eq. (1)**:

$$
\Delta d_{\text{blind}} = v \cdot \tau_{\text{total}}, \qquad T_{\text{RL}} = \frac{N_{\text{steps}}}{f_{\text{ctrl}} \cdot 86{,}400}
$$

*黑箱主機的兩條硬物理不等式：左式決定高速駕駛為何拒絕高延遲模型；右式決定為何無法在單台 PS5 上從零跑線上強化學習。*

- `$\Delta d_{\text{blind}}$`: 代理在等待推論結果回傳期間，車輛完全失明滑行的距離（公尺）。車速 $v = 72\text{ km/h} = 20\text{ m/s}$ 時，雲端 VLM 的 $1.5\text{–}2.7\text{ s}$ 延遲等於盲開 $30\text{–}54$ 公尺。
- `$\tau_{\text{total}}$`: 端到端總閉環延遲（涵蓋影像擷取、神經推論、網路傳送與遊戲引擎渲染回應）。
- `$T_{\text{RL}}$`: 在 $1\times$ 不可加速的真實時鐘下，跑滿 $N_{\text{steps}}$ 步強化學習所需的連續牆鐘天數。以 DreamerV3 的 $10^8$ 步在 $20\text{ Hz}$ 計算，需要整整 $57.9$ 天不中斷遊玩 [[9]](#ref-zh-dreamerv32025)。

**表 1：黑箱 PS5 GTA VI 與四大經典 AI 基準之結構性難度對照（資料來源：related_work_audit.md）**

| 系統維度 | Atari / ALE | Minecraft (Voyager) | CARLA / OpenPilot | OSWorld 桌面 GUI | 黑箱 PS5 GTA VI（本專案） |
|---|---|---|---|---|---|
| 模擬時鐘 | 可加速 $1{,}000\times$、可暫停 | 可加速或寬鬆步進 | 模擬器加速 / 實車 20 Hz | 回合制靜止畫面 | **嚴格 $1\times$ 牆鐘（30/60 Hz），不可加速** |
| 內部狀態 / API | 可讀 RAM / 乾淨 2D 圖塊 | 完整 JS API（座標、血量、背包） | CAN Bus 車速、GPS、高精地圖 | DOM / 輔助樹 / 像素 | **0% RAM/API — 100% H.264 像素** |
| 鏡頭與可觀測性 | 固定 2D 視角 | 單一第一人稱滑鼠鏡頭 | 固定已校正車載鏡頭 | 靜態 2D 視窗 | **動態第三人稱自動回正 + 室內/夜間/水域** |
| 動作拓撲 | 4–18 離散鍵 | 離散鍵 + 高階 JS 巨集 | 平滑 2D 連續轉向/油門 | 離散點擊與打字 | **6 軸類比搖桿 + 毫秒級 QTE + 動態選單** |
| 重置與失敗代價 | 瞬時 `env.reset()` ($<1\text{ ms}$) | 腳本重生與重置 | 模擬重置 / 安全駕駛員 | VM 快照還原（~5s） | **警捕/死亡/存檔覆寫風險，無程式重置** |
| 運算預算 | 單 CPU / 單 GPU | 雲端 GPT-4 API（秒級可接受） | 專用車載 SoC / 伺服器 GPU | 雲端 VLM（2–15s 可接受） | **單台 Apple M4 共享 Chiaki + VLM + $<7\text{ ms}$ ANE** |

**主導全專案十天演化的六道結構性高牆**

1. **高牆 1：不可加速的 $1\times$ 物理時鐘與盲駕距離** `[Wall 1]`: 線上強化學習在單台 PS5 上以 $20\text{ Hz}$ 跑滿 $1\text{ 千萬}$ 步需連續 $5.8$ 天、$1\text{ 億}$ 步需 $57.9$ 天；另一方面，高速城市駕駛絕不容忍 $>100\text{ ms}$ 的決策延遲（$60\text{ km/h}$ 下每延遲 $2\text{ 秒}$ 就是 $33.3\text{ 公尺}$ 失明滑行）。
2. **高牆 2：零 RAM、零 CAN Bus 的純像素黑箱** `[Wall 2]`: 代理不知道自己的真實車速、引擎是否已點火、角色坐在駕駛座還是副駕駛座、是否被牆壁卡住，甚至連 PS5 是以 30 FPS 畫質模式重複塞進 60 Hz 串流都必須靠像素鑑識才能抓出。
3. **高牆 3：第三人稱動態鏡頭非平穩耦合** `[Wall 3]`: GTA 的第三人稱鏡頭同時受右搖桿 RX/RY 與遊戲內建自動回正驅動，開環偏航積分在 $5\text{–}8\text{ 秒}$ 內就會漂移 $20^{\circ}\text{–}45^{\circ}$；暗橋下陰影會瞬間讓單幀分類器把車內誤判成步行，對向車流光流甚至會騙過神經車速表。
4. **高牆 4：四種互斥控制域塞進同一個任務閉環** `[Wall 4]`: 單一「偷車 → 設噴漆廠導航 → 開車去賣掉」任務同時橫跨：(a) 步行視覺伺服鎖定、(b) 毫秒級開鎖／熱接 QTE、(c) 動態暫停地圖與商店選單游標，以及 (d) 60 Hz 連續類比高速閃避。沒有單一模型家族能獨立通吃。
5. **高牆 5：非對稱不可逆懲罰與玩家存檔安全紅線** `[Wall 5]`: 高速誤按 $0.1\text{ 秒}$ △ 鍵（`TriLeak`）會直接跳車重傷；原地卡死 $90\text{ 秒}$ 會遭警方逮捕沒收車輛；掉進運河沒有階梯幾乎無解；若選單誤觸「儲存遊戲」覆寫玩家存檔槽位，更會造成永久資料毀損。
6. **高牆 6：單機 Apple M4 異質記憶體與算力爭搶** `[Wall 6]`: 同一台 Mac mini M4 必須同時承載 60 FPS `libchiaki` + `VideoToolbox` 硬體解碼、0%-HUD 無掉幀錄影、保留 Metal GPU 給本地 System-2 VLM，並將即時控制大腦壓進 **Apple Neural Engine（`CPU_AND_NE`、嚴格 0% Metal GPU）$< 7\text{ ms}$** 預算內。

---

## 02. 第一階段：模型拼裝（PS5GeminiAgent）——雲端太慢、本地太吃資源的雙重牆 `Stage 1 · Model Stitching` (2026-12-16 — 12-17)

*48 小時、34,712 筆實機遙測：親手驗證「把現成多模態大模型接上手把」為何撞上物理極限*

> 專案最初從最直覺的思路出發：既然多模態大語言模型已經能看懂遊戲畫面，那我們把 PS5 畫面串流出來、拼上雲端 Gemini 與本地開源視覺模型不就能玩了嗎？這個假設在兩天內就透過硬數據被徹底證偽——卻也為整個專案奠定了零拷貝 60 FPS 原生串流地基。

### 從外掛截圖到原生 libchiaki：第一天的關鍵底層轉向

2026 年 12 月 16 日傍晚的初版規劃（`ps5_gemini_agent_plan.md`）原本打算以 macOS `ScreenCaptureKit` 擷取外部 `chiaki-ng` 視窗，將 720p JPEG 送給 `gemini-2.5-flash` 輸出 JSON 指令，再用 `CGEvent` 模擬鍵盤送回。但實測立刻暴露三大硬傷：截圖佔用過高、會搶奪視窗焦點，且鍵盤無法表達 DualSense 的連續類比油門與搖桿。當晚我們便透過 C 橋接層（`chiaki_bridge.c`）直接將 `libchiaki` 包進原生 Swift 應用，結合 `VideoToolbox` 硬體解碼與 19 自由度 DualSense 控制，達成 60 FPS 低延遲直連。

> *註 2.1*: 同時期 Vic 也整理了不含劇透的 GTA VI 通用機制攻略與 10 套主題技能包（地圖、經濟洗錢、車輛追蹤器、Pay 'n' Spray、撬鎖與通緝系統），讓 VLM 一開始就具備領域知識。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-16] 人機決策點 #1：直接用 Swift 包裝 libchiaki，並定義四層目標分層**
>
> 面對外掛視窗截圖的卡頓與無法細微操控香菇頭，Vic 在第一晚便果斷要求：「*這樣太慢了，有辦法直接自己寫一個 Swift 把 chiaki 包進來？*」這個底層決定成為後續十天所有高速資料錄製與閉環實驗的基石。
>
> 同晚 Vic 也提出貫穿全專案的四層控制哲學：**長期目標 > 短期目標（人類指定）> 超短期目標（代理自主）> 即時動作**，並明確規定超短期反應不得違背短期目標；更親口拆解了 GTA VI 開鎖小遊戲的類比物理邏輯（「出現紅色的時候停住，沒有出現紅色繞一圈，必須持續推動香菇頭」）。
>
> **Takeaway**: 把串流與手把控制權收歸單一原生行程，並建立多時間尺度的目標階層，是讓後續實驗能以秒級疊代的前提。

### 34,712 筆遙測數據揭露的雙重效能牆

打通 60 FPS 串流後，我們在 `PS5GeminiAgent` 裡陸續拼裝了雲端 VLM（`gemini-3.5-flash-lite`、`gemini-2.5-flash` 選擇題／巨集規劃）、本地 Apple M4 MLX 4-bit 視覺語言模型（`local-d1-omni-600m`，佔用 492.4 MB）、離散 CoreML 感知模組（DepthAnythingV2-Small 49.88 MB + YOLO11n 5.49 MB + Vision OCR）、基於 HuggingFace LeRobot 的本地模仿學習伺服器（`local-act-30hz`，PyTorch MPS 1,238.2 MB，以 3 集共 867 幀訓練）[[11]](#ref-zh-act2023) [[21]](#ref-zh-lerobot2024)，以及純 CPU 規則迴圈（`local-hsv-pid-60fps`）。表 2 完整呈現從 `PS5GeminiAgent/telemetry.sqlite` 抽出的實測延遲與錯誤率。

> *註 2.2*: 與 CRADLE [[15]](#ref-zh-cradle2024) 在《碧血狂殺 2》用 GPT-4V 跑 2–19 秒／步不同，GTA 城市高速行車無法靠暫停來隱藏雲端延遲。

**表 2：Stage 1 模型拼裝實測延遲與錯誤率拆解（來源：PS5GeminiAgent/telemetry.sqlite，29 次工作階段、34,712 筆事件，並附後續純 ANE 對照）**

| 模型 / 模組 | 運算後端與體積 | 呼叫次數 | 錯誤率 | P50 延遲 | P95 延遲 | 等效頻率 | 實測瓶頸與失效原因 |
|---|---|---|---|---|---|---|---|
| `gemini-3.5-flash-lite` (Meta 規劃) | Cloud REST API | 638 | 36.7% (356 HTTP 400) | **2,693 ms** | 3,558 ms | 0.37 Hz | 80 km/h 等同盲開 ~60 公尺 |
| `local-d1-omni-600m` (MLX) | M4 Metal GPU (492.4 MB) | 497 | 34.3% (198 斷線/56 逾時) | **2,516 ms** | 3,470 ms | 0.40 Hz | 竟與雲端一樣慢，且拖垮串流至 20–30 FPS |
| Cloud VLM Slow Vision (Gemini/Jev) | Cloud REST API (960px) | 1,737 | 1.1% | **1,469 ms** | 2,950 ms | 0.68 Hz | 僅能給高層提示，無法做連續方向盤回授 |
| `local-act-30hz` (LeRobot ACT) | PyTorch MPS (1,238.2 MB) | 109 | 0.0% | **147 ms** | 280 ms | 6.80 Hz | 僅 3 集 867 幀嚴重過擬合；佔用龐大記憶體 |
| `ANEPerceptor` (DepthSmall + YOLO11n) | CoreML (49.9 + 5.5 MB) | 7 (prompt) | 0.0% | **884 ms** (管線) | 1,723 ms | 10.6 Hz (視覺) | 多模型各自為政、座標系割裂、無時序動力學 |
| `local-hsv-pid-60fps` (規則快迴圈) | Apple M4 CPU | 3,099 | 0.0% | **1.0 ms** | 3.0 ms | 1,000 Hz | 極快但零語意，遇選單、暗巷、路燈直接撞毀 |
| *對照：Stage 2/3 自訓世界模型* | M4 Pure-ANE (14.8–16.8 MB) | 250 | 0.0% | **4.42–5.45 ms** | 4.75–6.00 ms | 183.7–226.1 Hz | 0% Metal GPU 爭搶，統一視覺與時序動態 |

> **[Interactive Web Module: `latency_simulator`]** — **互動模擬器：即時推論延遲牆與盲駕距離（Stage 1 vs. Pure-ANE）**
> 拖動車速滑桿並切換不同架構，親眼看見 1,469–2,693 ms 雲端延遲、本地 7B/MLX 算力爭搶與 4.4–5.4 ms 純 ANE 在緊急閃避時的生死差距。

#### Stage 1 實機錄影精華：雲端延遲牆與拼裝模型直撞路燈

*點擊封面縮圖即時載入 Google Drive 實機片段（12/16–12/17 原始開發錄影剪輯）。*

- **[Video · 0:26 · 972×720] [Stage 1 實錄：雲端 Gemini VLM 控制迴圈與 450–1,660 ms 延遲牆](https://drive.google.com/file/d/1eJF7o_kXkcLVopTQDGZ56rymNkTm2URQ/view)** (`vid_s1_cloud_vlm_latency`): 2026-12-16 早期 PS5GeminiAgent（Direct libchiaki 60 FPS）實機錄影。雖然串流維持 60 FPS，但雲端 gemini-decision-1 單步推論延遲落在 414–1,661 ms 且累計消耗逾 15.7 萬 Token，導致角色僅能靠離散長按在建築走廊中遲緩移動。 *(Note: 作者關鍵體悟：在不可暫停的 1× 即時 3D 世界中，超過 400 ms 的雲端往返延遲讓高速駕駛與反應式閃避從物理上不可能成立，直接促成轉向本地化架構。)*
- **[Video · 0:29 · 1280×684] [Stage 1 拼接極限：YOLO11n + DepthAnythingV2 + 規則駕駛直撞路燈](https://drive.google.com/file/d/1LjPoqLKMK1dmmb7iZiWb8pKC8O8dKnLb/view)** (`vid_s1_stitched_yolo_depth_crash`): 2026-12-17 模型拼接巔峰時期實錄：左側為 YOLO11n+OpenCV 即時偵測框，右側為 Apple M4 跑 10.6 Hz 的 DepthAnythingV2 深度熱力圖與左中右三區距離百分比。多模型各自為政加上 220 ms 離散油門脈衝，最終白色掀背車仍直接撞上路邊燈柱火花四濺。 *(Note: 實測死路證明：拼接現成檢測器、深度圖與手寫規則無法建立跨時間的動力學表徵，也不具備統一的 60Hz 控制頻寬；這段撞燈畫面成為自訓端到端世界模型 V2 的起點。)*

#### Stage 1 原生介面存證：雲端 VLM 提案審核與四層目標分解雛形

*點擊圖片可全螢幕放大檢視早期 UI 遙測細節。*

- **[Figure · 1440×900 JPG] [Stage 1 介面存證：雲端 VLM 提案審核 UI 與 1,696 ms 推論延遲](https://drive.google.com/file/d/1VemGjSZr5ZB0M0Y_qEdeWN3_GdyaK8aQ/view)** (`fig_s1_vlm_approval_ui`): 2026-12-16 PS5 Gemini Native Studio 實機截圖：畫面清晰顯示 720p 60 FPS libchiaki 串流中，模型辨識豪華 SUV 旁「△ 複製鑰匙／□ 破窗」提示並提出 AI 建議提案，但單步延遲高達 1,696 ms（Input 6,764 tokens）。 *(Note: 早期探索紀錄：證實大型 VLM 的語意理解力極強，但其秒級延遲只適合擔任高層暫停規劃器（S2），絕不能直接充當即時手把控制器（S0）。)*
- **[Figure · 1440×900 JPG] [Stage 1 階層控制雛形：四層目標分解介面（1,605 ms 雲端延遲）](https://drive.google.com/file/d/12izFl5zvNRom4hoP65GcGB0bz5fk7EWy/view)** (`fig_s1_4tier_goal_hierarchy`): 早期原生介面將任務拆分為長期目標、短期目標、超短期目標與即時動作四層結構，並整合虛擬 DualSense 手把監控；這套分層思維最終演化成 Stage 2–4 的 S2 → S1 → S0 雙硬體分離架構。 *(Note: 思想傳承：雖然 Stage 1 雲端執行因 1,605 ms 延遲碰壁，但「多時間尺度目標分層」的設計核心被完整保留並下沉到 Apple M4 異質硬體上。)*

> **🚫 [實測不可行驗證 · Verified Dead End · 2026-12-17] 實測不可行驗證：純雲端 VLM 或重型本地模型拼裝進即時駕駛迴圈**
>
> **雲端延遲牆**：即使是輕量級 `gemini-3.5-flash-lite` 與 `gemini-2.5-flash`，端到端 P50 仍高達 1,469–2,693 ms。在 72–100 km/h 城市車流中，系統每次出手前車輛已盲行 30–75 公尺，物理上無法閉環駕駛。
>
> **本地資源爭搶牆**：把 600M MLX 模型（492.4 MB）、PyTorch MPS ACT（1.24 GB）、DepthAnythingV2 與 YOLO11n 硬塞進同一台 Apple M4 與 60 FPS Remote Play 搶 Metal GPU，不僅讓串流掉到 20–30 FPS，還觸發了 259 次本地服務斷線逾時。
>
> **選擇題盲區**：Vic 一針見血指出單幀選擇題代理（Jev）沒有時間感與物理直覺——它不會想「已經撞牆 3 秒了應該倒車」，只會在貧乏提示裡硬挑一個互斥選項。
>
> **Takeaway**: 2026 年 12 月 17 日，Vic 坦白說出「我覺得做得好糟糕喔，怎麼辦？感覺行不通」，正式拍板放棄拼裝路線，改以實體 DualSense 高頻錄影並自訓專屬輕量邊緣世界模型（啟動 PS5AIStudio）。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-17] 人機決策點 #2：果斷承認拼裝走不通，提出實體 DualSense 錄影與自訓世界模型**
>
> 當 AI 仍在嘗試微調 2.5 秒本地模型與 3 集 ACT 伺服器時，Vic 在實測後直接面對現實：「*我覺得做得好糟糕喔，怎麼辦？感覺行不通。*」並隨即提出破局假設：「*有沒有可能我接手把把畫面跟動作記錄下來給 agent 訓練？*」
>
> 他同時設下硬規格：拒絕依賴雲端、即時控制必須壓進 50 ms 以內，並建立自檢遙測網頁以驗證每次改動。這個決定直接催生了第二階段的 `PS5AIStudio` 與輕量 Apple M4 純 ANE 世界模型。
>
> **Takeaway**: 在 48 小時內勇於歸零止損，是整場十天專案沒有被鎖死在雲端 VLM 泥淖的決定性分水嶺。

---

## 03. 第二階段：自訓潛在世界模型 V2（V2.0 → V2.2-Final）——把視覺編碼器與世界模型的交互講透 `Stage 2 · World Model V2` (2026-12-18 — 12-23)

*只花 USD 8.1 雲端算力跑出 4.867 ms（205.5 FPS、0% GPU）純 ANE 控制，並誠實拆解「污染標籤」為何沒能阻擋整體躍升*

> 從拼裝現成巨無霸轉向「從頭設計適合 Apple M4 Neural Engine 的微型世界模型」是全專案最大的技術跨躍。本章用最直覺的方式拆解 Vision Encoder 與 World Model 如何協同運作，以及我們在 97,036 幀資料上踩過的污染標籤地雷與 2.5 小時實機馬拉松震撼教育。

### 直覺圖解：Vision Encoder ↔ World Model 到底怎麼分工合作？

初接觸世界模型（World Model）的讀者最常疑惑：**為什麼不直接拿一張畫面進神經網路吐出方向盤角度，而要拆成 `Vision Encoder`（視覺編碼器）加上 `World Model`（潛在世界模型）兩段？** 用最直白的開車比喻來說：`Vision Encoder` 是**「瞬間看懂眼前世界的眼睛」**，而 `World Model` 是**「結合過去 8 幀記憶、剛才踩了什麼踏板、以及此刻導航意圖來推演下一步該怎麼開的大腦」**。更重要的是，如果直接拿 288×512×3 = 442,368 個像素去算時序 Transformer，單台 M4 立刻爆算力；因此我們先將單幀壓縮成一張極度濃縮的 $18 \times 32$ 空間網格（576 個格子、每格 64 維，稱為潛在狀態 $\mathbf{z}_{\text{wm}}$），再交給世界模型做時序推演。

> *註 3.1*: 在進階到神經世界模型前，我們於 12/18–12/21 先歷經約 85 次古典幾何嘗試（60Hz 小地圖 BEV、Smith 預測器與 Pacejka 1.5 噸反打模擬器達成 100/100 躲障），驗證了實機延遲物理，卻也發現維持 95,368 行規則 Swift 無法擴展。

為了徹底消除「語義分割需要高解析細節、世界模型需要緊湊空間格」的多任務梯度打架，我們在 VisionV2_2（ImageNet-1K 預訓練 ConvNeXt-Femto，部署參數僅 5.315M，M4 ANE 3.677 ms）中設計了**雙潛空間橋接（Dual Latent Bridge）**：一條高解析分流 `f8 [1, 64, 36, 64]` 專責語義分割（8 類 144×256）、CenterNet 物體偵測與**僅在訓練期存在、部署時完全剝離（0.00 ms 成本）**的像素重建解碼器；另一條則透過有界平滑映射輸出 `z_wm [1, 64, 18, 32]` 進入 WorldModelV2_1（部署 2.437M，M4 ANE 1.190 ms）。

> *註 3.2*: 為什麼一定要用 ImageNet-1K 預訓練？消融實驗 V2.1.1（從零訓練）雖靠背誦紋理跑出 36.10 dB 重建，但在未見的 Bonus 場景 3D 深度狂崩 -9.58 dB（24.81 → 15.23 dB）；換回預訓練 ConvNeXt-Femto 立刻解鎖跨域幾何泛化。

**Eq. (2)**:

$$
\mathbf{z}_{\text{wm},t} = 4.0 \tanh\!\big(0.25 \cdot \operatorname{Conv}_{1\times 1}(g_{18,t})\big) \in (-4, 4)^{64\times 18\times 32}, \qquad \mathbf{F}_{\text{spatial},t} = \big[\mathbf{z}_{\text{wm},t},\; (\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1},\; X_{\text{grid}},\; Y_{\text{grid}}\big]
$$

*Vision Encoder 與 World Model 之間的兩大核心張量契約：左式將潛空間鎖進平滑有界流形以免 ANE FP16 溢位與分佈飄移；右式構建 576 格「逼近光流（Looming Motion）」空間鍵值，讓動作頭與風險頭各自透過 Cross-Attention 盯住正在逼近的障礙物。*

- `$\mathbf{z}_{\text{wm},t}$`: 時間步 $t$ 的有界潛在世界狀態（576 格空間地圖），讓視覺輸出與世界模型預測的 $\hat{\mathbf{z}}_{t+1}$ 嚴格落在同一幾何空間內。
- `$(\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1}$`: 相鄰有效影格的潛空間時間差分（$m_{t-1}$ 為掉幀遮罩），直接捕捉前方車輛或牆壁迅速放大的「逼近動能」，治癒 V2.0 的碰撞盲症。
- `$\mathbf{g}_{\text{CLIP}} \in \mathbb{R}^{512}$`: 外生 CLIP-512 意圖庫（12 種標準意圖如 `drive_straight`, `overtake_avoid`, `approach_car`），透過 FiLM 調製 $x(1 + 0.3\tanh\gamma) + 0.3\beta$ 引導 3 層因果 Transformer。

**Eq. (3)**:

$$
\mathcal{L}_{\text{dB}}(e_i) = \log_{10}\!\left(e_i + 2.5\times 10^{-4}\right) + 3.6, \qquad \text{OOD\_conf}_t = \exp\!\left(-2.5 \cdot \operatorname{RMSE}(\hat{\mathbf{z}}_t, \mathbf{z}_t)\right)
$$

*左式為反梯度爆炸的「飽和對數 PSNR 損失」，防止重建突破 41 dB 後梯度暴衝 3,000–10,000×；右式為零延遲三層校準信心度之一的「世界模型潛空間驚訝度」，當畫面突變切鏡或進入未見選單時能瞬間拉低信心。*

- `$\mathcal{L}_{\text{dB}}$`: 將對數分母下限從 $2\times 10^{-5}$ 抬升至 $2.5\times 10^{-4}$，使 VisionV2_2 穩定收斂至 51.60 dB 而不崩潰。
- `$\text{OOD\_conf}_t$`: 比較上一拍預測的潛空間 $\hat{\mathbf{z}}_t$ 與剛抵達真實觀測 $\mathbf{z}_t$ 的誤差；搭配異方差動作信心（`act_conf`，與真實測試誤差相關係數 $r = -0.3294$）與驗證集溫度縮放（`T_risk = 2.3667`，測試 `ECE = 0.0961`），僅增加 1.2K 參數、+0.00 ms ANE 延遲。

> **[Interactive Web Module: `world_model_explorer`]** — **互動架構探索器：Vision Encoder ↔ World Model 張量流與「污染標籤」模擬**
> 點擊流程中任一模組檢查真實維度與 M4 ANE 毫秒成本，並開啟「污染標籤模擬」直觀理解標籤雜訊如何扭曲監督卻未抵銷表徵躍升。

#### Stage 2 系統雙硬體隔離圖與 V2.2-Final Netron 運算圖

*嚴格鎖死 MLComputeUnits.cpuAndNeuralEngine（0% Metal GPU），讓 M4 GPU 完整保留給 S2 規劃與 Remote Play。*

- **[Figure · 1880×1000 SVG] [Stage 2 雙硬體系統架構：M4 GPU（S2/S1）與 M4 ANE（55 FPS S0）零爭搶設計](https://drive.google.com/file/d/18Eu6JLb6CJFrePefQbZgrTrYoOQ0-3Va/view)** (`fig_s2_v22_system_flow`): 展示三條獨立泳道：Lane 1 Apple M4 Metal GPU 專責低頻事件觸發之暫停規劃，Lane 2 Apple M4 ANE 嚴格 0% Metal GPU 跑 52.5–55 FPS 事件驅動控制與 3 層校準信心度，Lane 3 為 PS5 實機閉迴路與 DAgger 飛輪。 *(Note: 關鍵工程突破：嚴格鎖死 MLComputeUnits.cpuAndNeuralEngine 實現 0% Metal GPU 爭搶，徹底解決 Stage 1 本地 VLM 與 Remote Play 互相拖垮幀率的資源牆。)*
- **[Figure · 2020×1620 SVG] [Stage 2 Netron 運算圖：V2.2-Final（7.752M 部署參數 · 14.8 MB CoreML FP16）](https://drive.google.com/file/d/1Rxv8K3N22W7-anDHBPOdbjfeXmvmG1Ee/view)** (`fig_s2_v22_netron_arch`): 完整展開 ConvNeXt-Femto 視覺編碼器與 RoPE 世界模型之張量契約，以虛線標註僅用於訓練的像素解碼器（0.00 ms ANE 開銷），部署體積僅 14.8 MB、純 ANE 延遲 5.16 ms。 *(Note: 訓練與部署解耦：將高昂的像素重建／輔助監督頭保留在 PyTorch AMP 訓練期作為表徵雕琢工具，部署端徹底剝離以換取極致 ANE 吞吐量。)*

### 「污染標籤」剖析：為什麼資料有雜訊，整體表現卻依然大幅飛躍？

我們將 97,036 幀跨網域資料（38,528 幀 PS5 實錄按片段嚴格分層 37/6/6、30,480 幀網路參考片、28,028 幀公開駕駛資料並設 150 幀約 5 秒隔離帶）在 GCP L4 離線蒸餾成 13.42 GiB 四教師快取（去小地圖 SegFormer-B0、逐幀分位歸一化 DepthAnythingV2-Large 335M、YOLO11n 與 MobileCLIP-S1）。在迭代過程中，我們親手揪出多起嚴重的**污染標籤（Label Contamination）**事故：

> *註 3.3*: 整個 V2.2 研發週期僅消耗約 7.35 小時單顆 GCP NVIDIA L4 算力，總雲端花費僅 **USD 8.1**。

**Stage 2 揪出的核心標籤污染與過擬合陷阱**

- **V2.0 隱性風險洩漏 + 84K 假零風險毒化** `[Leakage]`: V2.0 誤將當前風險標籤 `risk05[i]` 混入 `intent_vec`，又替沒有碰撞標註的 84K 公開駕駛片全填上 `risk = 0`。結果離線分數看似漂亮，實機 Golden-50 碰撞召回率卻是 **0/11 (0.0%)**，實車連續碰撞審計更是 **0/271 (0.0%)**。修復方式是嚴格因果平移 `a_hist[j] = a[j-1]`、導入外生 CLIP 意圖庫並加上 `has_risk_lbl = 0` 網域遮罩，立刻將測試 Risk AUROC 推上 **0.8364**。
- **Step 3 Ep 01 雙重放大過擬合（17.5–60×）** `[Overfit]`: 在靜態快取的 `z_wm` 上同時疊加 3.5–4.0× 稀有事件過採樣與 `pos_weight = 5–15×`，等於把少數雜訊樣本放大了 17.5–60 倍，導致驗證風險損失炸到 9.45 並吐出 1,342 次按鍵誤報（`ep29 FP = 31`）。改採 1.8× 溫和採樣、平方根上限 Focal BCE（$\gamma=1.5, \varepsilon=0.04$）與 3D `z_wm` 雜訊／遮罩增強後，`act6_mae` 狂降 **-31.4%**（0.1482 → 0.1016）、油門煞車 `R2/L2 MAE` 砍半 **-48.4%**（0.1769 → 0.0912）、車道居中相關度翻倍（0.0841 → 0.1848），ep29 按鍵誤報銳減 **-87.1%**（31 → 4）。
- **Cityscapes 教師缺少「水體」類別與早期按鍵雜訊** `[Latent Noise]`: SegFormer-B0 Cityscapes 詞表裡沒有 Water 類別，加上當時尚未發現的舊資料按鍵噪點（見 Stage 3 V3.1 法證清洗），在單獨看某些細部頭時仍會出錯。

那**為什麼在資料仍存在部分標籤污染的前提下，V2.2-Final 的整體表現依然出現壓倒性躍升？** 答案藏在表徵學習的結構優勢裡：(1) **多任務強幾何監督的濾噪效應**——335M DepthAnythingV2-Large 單目深度與稠密語義分割為每個像素提供高度一致的 3D 幾何梯度，強迫 ConvNeXt-Femto 學到道路、車輛與空間遠近的真實物理結構，而不是去背誦少數錯誤按鍵標籤；(2) **跨 400 倍延遲壓縮帶來的閉環質變**——在 Apple M4 四後端實測中，`CPU_AND_NE` 僅需 **5.16 ms（193.8 Hz、0% Metal GPU）**，比 `CPU_AND_GPU`（11.74 ms）快 **2.28×** 且不搶 Remote Play 資源（純 Python `coremltools` 測得 **4.867 ms P50 / 205.5 FPS**）；(3) **極端掉幀免疫性**——在 7,656 條盲測序列上把歷史輸入砍掉 75%（`k=8 → k=2`），`act6_mae`（0.1016 → 0.1010）與 `z_next cos`（0.9441 紋風不動）幾乎零衰退！

#### Stage 2 消融與定性驗證：收斂曲線、四維消融與 Golden-50 盲測

*V2.0 → V2.2-Final：重建 +28.21 dB（51.60 dB）、深度 82.68% δ<1.25、SemSeg 75.50% mIoU、ObjDet 80.93% F1。*

- **[Figure · 1440×552 JPG] [Stage 2 訓練收斂曲線：Stage A 視覺編碼器與 Step 3 反過擬合世界模型](https://drive.google.com/file/d/1ddKiHbCQV7YiVnGDLRnD_eAYF3fRlbxq/view)** (`fig_s2_v22_training_curves`): 左圖顯示 ConvNeXt-Femto 在 12 個 Epoch 內將重建 PSNR 由 36.7 推升至 50.3 dB（Depth3D 22.6 dB、SemSeg 65.1% mIoU）；右圖呈現 V2.2-Final 世界模型在抗過擬合正則下穩定維持低動作誤差並建立信心度相關性（|r| = 0.37）。 *(Note: 經驗觀察：在存在部分自動標籤噪音的 97K 幀資料集上，多任務聯合表徵學習仍能讓視覺編碼器與動作控制同步收斂並大幅勝出早期版本。)*
- **[Figure · 1440×822 JPG] [Stage 2 四維消融對照：V2.0 → V2.1.1 → V2.2（Ep01）→ V2.2-Final](https://drive.google.com/file/d/1DNZuu4i_QDLC8us9cJnSBjcue4gr9Joa/view)** (`fig_s2_v22_ablation_bars`): 於嚴格無洩漏盲測集（7,808 幀／7,656 序列）全面評估四代演進：重建 PSNR（23.4 → 51.6 dB）、SemSeg mIoU（58.1% → 75.5%）、左搖桿角度誤差（26.5° → 12.6°）、Risk05 AUC（50.0% → 83.6%）、信心度 |r|（0.0% → 32.9%）與 M4 ANE 耗時（5.7 → 4.9 ms）。 *(Note: 反直覺收穫：模型精細化與抗過擬合校準不僅把控制誤差砍半，連帶透過精簡張量結構讓 ANE 實測延遲反而更快（4.9 ms）。)*
- **[Figure · 1440×1026 JPG] [Stage 2 Golden-50 定性對照表：V2.0 初版 vs V2.2-Final（RGB／深度／世界模型）](https://drive.google.com/file/d/1K426I_7wVYwsE7hmqKoSfkbtLLphftcf/view)** (`fig_s2_golden50_v20_vs_v22`): 逐幀並排展示 10 個未見實駕場景的 RGB 重建、對齊 335M Teacher Depth-Large 的單目深度圖與世界模型未來幀預測（含預測風險值），肉眼即可清晰對比 V2.0 糊塊到 V2.2 銳利邊界的質變。 *(Note: 誠實事後檢討：V2.2 高達 50+ dB 的重建 PSNR 有一部分來自解碼器 Skip-Connection，這項發現促使 Stage 3 V3.0 忍痛移除 Skip 並重估純潛空間保真度。)*

#### Stage 2 實機精華與碰撞審計影片（含 V2.0 vs V2.2 盲測）

*同時呈現純 ANE 實機突破、高速碰撞六格審計、Run 2B 誤判修補與無洩漏盲測。*

- **[Video · 1:06 · 640×360] [Stage 2 突破實錄：V2.2 Apple M4 Pure-ANE 閉迴路實機駕駛精華](https://drive.google.com/file/d/1YOhv3tForUAv-8LmvijsIMteavaL_AUL/view)** (`vid_s2_v22_live_highlights`): 自訓 ConvNeXt-Femto 視覺編碼器搭配 RoPE 世界模型部署於 M4 Neural Engine（0% Metal GPU 爭搶）後的實機精選，展示從停車場尋車、上車到市區道路巡航的連續閉迴路控制。 *(Note: 里程碑驗證：從 Stage 1 破千毫秒延遲一次跨越到 5 ms 級純 ANE 推論，首度在單台 Mac 上同時達成流暢 Remote Play 串流與高頻神經控制。)*
- **[Video · 0:39 · 1280×540] [Stage 2 碰撞審計：V2.2 高速實駕多頭感知與風險校準檢核](https://drive.google.com/file/d/1P2JCl9y4P2tNq-MftS9GPE5GBB0Z53ao/view)** (`vid_s2_v22_collision_audit`): Apple M4 ANE 4.87 ms 單幀推論下的六格診斷審計影片，同步檢視 RGB 還原、語意分割、深度圖、世界模型下一幀預測、碰撞警報與信心度曲線，揭露高速逼近與轉彎擦撞時的殘餘盲點。 *(Note: AI 開發發現：視覺編碼器在重建與深度指標大幅躍升後，碰撞頭仍容易受訓練集標籤噪音干擾，促使團隊開始分離離線標籤清洗與信心度校準。)*
- **[Video · 0:40 · 640×360] [Stage 2 修補驗證：V2.2 Run 2B 誤判歸零與實機長時穩定證明](https://drive.google.com/file/d/18l3MIKWyjbzlwAcjg1lsLEPhvPDHgkMC/view)** (`vid_s2_v22_run2b_postfix`): 針對 2.5 小時馬拉松測試暴露的落水誤判與載具誤偵測進行修補後，Run 2B 實機錄影確認在遊艇碼頭等高風險場景維持 0% Water/Vehicle 誤報並穩定執行連續探索。 *(Note: 關鍵收穫：即使早期資料仍存在部分標籤污染，端到端潛空間表徵結合針對性規則修補已顯著超越拼接基線，同時清晰暴露出單一 V2 動作頭對多場域切換的上限。)*
- **[Video · 0:09 · 1280×540] [Stage 2 嚴格盲測：V2.0 vs V2.2-Final Unseen Held-Out 並排評測](https://drive.google.com/file/d/1jI47fNft-mwMY6D0LI-5aAJoyMHo454Z/view)** (`vid_s2_v22_heldout_showcase`): 在零資料洩漏的未見測試片段上並排比較 V2.0 初版（22.4 dB）與 V2.2-Final（49.0 dB，+26.6 dB 提升）之影像重建、語意分割與單目深度預測，單幀 M4 ANE 耗時僅 4.87 ms。 *(Note: 方法論確認：強制以「片段級無洩漏切分」而非隨機抽幀評估，避免了虛高指標誤導，確保每一次架構改動都具真實泛化力。)*

> **⚠️ [誠實限制與警訊 · Honest Caveat · 2026-12-23] 2.5 小時實機馬拉松的震撼教育：離線 51.60 dB ≠ 實機流暢開車**
>
> 當我們將 V2.2-Final 放上真實 PS5 進行 2.5 小時馬拉松壓力測試（203,670 幀、2.75 GB）時，硬體穩定度堪稱完美（Swift 端到端 12.63–12.70 ms、0% GPU、零降頻），但實機行為卻給了我們一記重拳：**全場 51 個片段竟然錄得 0 次長途公路巡航！**
>
> 事後逐幀法證抓出三大真相：(1) **規則劫持**——Run 1 有 82.32% 時間被誤觸發規則綁架，光是對著 Shade Shack 乾燥白牆誤判 `IN_WATER_SWIM` 就卡死 38.30%（58,404 幀），暗處停車場誤判 `CUTSCENE_HOLD` 佔 16.58%，S0 神經控制實際只拿到 11.90% 時間；(2) **資料全毀**——唯一錄製的 `live_hud.mp4` 把黑框與偵測線永久燒進全部 203,670 幀畫面中（100% 無法訓練）；(3) **Skip-Connection 幻覺**——51.60 dB 高重建依賴了高解析 `s1` 跳接，單靠 `z_wm` 其實只能還原 24.60 dB，代表世界模型推演的潛空間仍不夠銳利。
>
> **Takeaway**: 純靠系統存活指標（FPS 正常、ANE 不降頻）會掩蓋嚴重的實機卡死；且永遠必須將乾淨 0%-HUD 原始錄影與除錯畫面徹底分軌。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-23 — 12-24] 人機決策點 #3：立下「時間戳影片舉證」與存檔安全紅線，徹底終結盲跑幻覺**
>
> 2.5 小時馬拉松燒毀全部 203,670 幀訓練畫面後，Vic 嚴厲叫停只看純數值日誌或引用過期錄影的習慣：「*不要再拿一個小時前的影片……你為什麼不錄影自己分析？*」
>
> 他隨即建立三條貫穿 Stage 3–4 的鐵律：(1) 改以 10 秒步進短測與 `YYYYMMDD_HHMM` 時間戳實機影片舉證；(2) 將乾淨 0%-HUD 訓練錄影與除錯畫面永久分軌；(3) 嚴格鎖死玩家存檔保護（Slot 1 與 Slots 7–13 絕對禁碰，專用 Slots 2–6 供 AI 實驗）。
>
> **Takeaway**: 把「眼見為憑的實機影片」變成每次迭代的強制驗收物，是後續資料清洗與 100% 0%-HUD 黃金片合規的起點。

---

## 04. 第三階段：擴容、資料法證與神經符號混合控制（V3.0 → V3.3 + Skill FSM） `Stage 3 · V3.0–V3.3 + Skill FSM` (2026-12-23 — 12-25)

*直面模型輸出的頑固缺陷：+1/+5/+10 多步預測、顯式光流扭曲、11D 純物理風險校準與階層式技能狀態機*

> 進入 Stage 3，我們不再追求虛高的離線 PSNR，而是正面迎擊「模型輸出為何還是會漏報攔腰撞擊、長步預測糊成灰塊、以及離散 QTE 與高危按鍵失控」等頑固難題。短短 48 小時內，模型歷經 V3.0 → V3.1 → V3.2-MH → V3.3 四次深度演化，同時完成了整個系統神經與符號控制邊界的重劃。

### V3.0 無跳接潛空間與 V3.1 零雲端費用 125K 資料法證清洗

在 **V3.0**（部署 8.199M、M4 Pure-ANE **5.445 ms P50 / 183.7 FPS**）中，我們忍痛刪除 `s1/h0` 跳接，強迫僅憑 `z_wm [1, 64, 18, 32]` 支撐像素流形重建（`Val-50` 衝上 **33.59 dB**，比 V2.2 的 24.60 dB 暴增 **+8.99 dB**），並導入連續時間 **RoPE**、**32-Slot 自我中心物體記憶**（視野外目標方位誤差僅 5.29°）與 125,403 幀統一資料集（新增 28,367 幀含 ADE20K 水體標籤的 50fps 示範）。三態物理基準（每態 `N=300`）證明主動移動預測超越複製基線 +1.202 dB（反事實勝率 100%），但也同時在紅隊審計中抓出殘酷的頑固缺陷：微小的 5.461M 編碼器為了硬扛 33.59 dB 無跳接 RGB 導致 Hard-50 3D 深度退步至 62.89%；舊 97K Cityscapes 缺少水體反過來毒化 Water IoU 跌到 0.1201；最致命的是離線審計圖 Mislead A——**在皮卡遭攔腰撞擊、前方淨空 `clrC = 0.02` 的瞬間，V3.0 竟以 98.0% 動作信心誤報 SAFE 8.5% 並持續踩下 88% 油門！**

> *註 4.1*: V3.0 紅隊也發現 Regime C 撞牆靜止時的 `stuck_prob` 僅 5.44%，鐵證神經卡死頭無法單獨取代確定性 K2/K3 熔斷器；同時也發現 Stage 0 `cam_pose` 因 `argmax(|grad|)` 在俯視貨車車頂把鏡頭俯仰誤標成 +0.95（看天空！）。

#### Stage 3 V3 演進決策樹、S2→S1→S0 閉環系統圖與 WorldModelV3 張量契約

*從 V2.2 到 V3.0 無跳接像素流形、S2 Pause-to-Plan 安全暫停規劃與 2.738M RoPE 核心。*

- **[Figure · 2200×1450 SVG] [Stage 2 → Stage 3 演進決策樹：97K V2.2 到 125K V3.0 無跳接三態架構](https://drive.google.com/file/d/1qphxEC-g6siAPKBWSGl6N1p3UzdPjzlZ/view)** (`fig_s3_v22_to_v30_evolution`): 完整梳理從 V2.0 三大痛點、V2.2 2.5 小時馬拉松事後檢討，一路演化至 125K 清洗資料集 V3.0（33.59 dB 無跳接純潛空間、3-Regime、5.445 ms Pure-ANE）與 Steal-and-Sell 資料飛輪的關鍵工程決策。 *(Note: 系統化迭代紀律：每一次版本升級皆對應明確的實機失敗歸因，而非盲目堆疊參數量。)*
- **[Figure · 2120×1260 SVG] [Stage 3 V3 閉迴路系統全景：S2 Pause-to-Plan → S1 編排 → S0 Pure-ANE（183.7 FPS）](https://drive.google.com/file/d/1o9ioyyuKwfc_eIJUedTd2iZjr_WgJ9He/view)** (`fig_s3_v3_system_flow`): 呈現 8.199M 部署參數於 Apple M4 Pure-ANE 跑出 5.445 ms P50（183.7 FPS、0% Metal GPU）的完整系統，整合 S2 暫停安全規劃、32-Slot EgoMemory、連續時間 RoPE 與雙向潛空間防卡死看門狗。 *(Note: S2 Pause-to-Plan 安全原則：呼叫高層 VLM 思考時先暫停遊戲，徹底杜絕 Stage 1 思考期間遭車撞或被警逮捕的慘劇。)*
- **[Figure · 1820×1830 SVG] [Stage 3 世界模型張量契約：WorldModelV3_EgoMemory_RoPE（2.738M · 2.069 ms ANE）](https://drive.google.com/file/d/1wdvdtHB-pVsEE-T7E-dd3vQCdeAh9blT/view)** (`fig_s3_v3_worldmodel_netron`): Netron 風格模型結構圖，詳列 11 項 FP16 輸入、空間 KV Tokenizer、RoPE 跨注意力動態區塊、CLIP-512 意圖 + 4D 導航 FiLM 調製，以及 10 項校準策略與記憶輸出頭（純 ANE 2.069 ms）。 *(Note: 極致精簡：透過 2.738M 精煉動力學核心搭配 5.461M 視覺編碼器，為後續 V3.2 多步長（+1/+5/+10）與 V3.3 光流頭預留充裕的實時算力餘裕。)*

#### Stage 3 V3.0 動態實證：三態動力學、反事實干預與 32-Slot 空間記憶羅盤

*驗證單一 8.2M 權重跨步行／駕駛／水域運作，並對假設性動作與鏡頭旋轉保持物理回應。*

- **[Video · 0:12 · 1024×144] [Stage 3 V3.0 動態驗證：步行／駕駛／水域三態動力學統一預測](https://drive.google.com/file/d/1J-rcpR62sNIlacguR75FF-3t5XwSQ69k/view)** (`vid_s3_3regime_dynamics`): V3.0 無跳接（No-Skip）潛空間世界模型在三種截然不同的物理場域（步行、載具駕駛、水域／鏡頭轉換）同步展開未來幀預測與殘差對比，證明單一 8.2M 權重即可承載跨域動力學。 *(Note: 架構轉折：移除 V2.2 解碼器 skip-connection 迫使資訊真正壓縮進潛空間 z_t，使下游多步想像與跨域動態預測成為可能。)*
- **[Video · 0:14 · 1280×144] [Stage 3 因果檢驗：V3.0 反事實動作干預（左轉／直行／右轉）想像對比](https://drive.google.com/file/d/1v7xZ6XPqoZQBpIfTY4Tx1zW6z9CvPqON/view)** (`vid_s3_counterfactual`): 固定同一初始畫面，向 V3.0 世界模型注入不同假設性轉向與油門動作，輸出畫面與差異熱圖隨動作方向產生清晰可辨的視角偏移，驗證模型學到動作條件因果性而非單純複製上一幀。 *(Note: 紅隊驗收標準：唯有通過反事實干預測試，世界模型才具備支援 MPC／安全護盾前瞻模擬的資格。)*
- **[Video · 0:08 · 800×288] [Stage 3 空間記憶：V3.0 32-Slot EgoMemory 羅盤與航向追蹤實證](https://drive.google.com/file/d/15N8FYYpQURZazHdMGh6sXdZr7kLgYqdg/view)** (`vid_s3_memory_compass`): 左側顯示步行視角，右側 32 槽空間雷達同步比對真實航向（綠箭頭）與 V3 世界模型記憶預測（青箭頭），展現跨步長鏡頭旋轉下僅約 5° 誤差的自我中心記憶保真度。 *(Note: 設計亮點：在無法讀取遊戲座標 RAM 的黑盒 PS5 環境中，32-Slot EgoMemory 搭配連續時間 RoPE 提供輕量級的局部空間記憶能力。)*

在花任何一毛額外 GPU 費之前，我們先在本地執行了 **USD 0 的 125,403 幀全量法證清洗（V3.1）**，一口氣揪出 **9 項極隱蔽的資料毒化蟲（`RT-01..RT-09`）**：(1) `ep=46` 竟把舊 AI 的影子預測寫進人類動作欄，單一集就注入 **3,346 幀假 `dpad_right`（佔整個 97K 資料集 97.4%！）** 與 **534 幀假 `triangle`**（直接教模型開車跳車！）；(2) 18 支 PS5 實錄全都用了假造 50 Hz 等距時戳，但系統單調時鐘證實真實幀率是 28.59–29.00 FPS，扭曲 RoPE 時間軸高達 **1.73–1.78×**；(3) 驗證集 `ep=48` 按鍵欄位鏡像錯置；(4) 84K 公開資料跨切分僅隔 0.10 s 直接洩漏 8 幀視窗；(5) 剔除 4,325–4,525 幀凍結壞幀與 15,313 幀微漂移雜訊。隨後透過本地 `Qwen2.5-VL-3B-6bit` 爭議仲裁（場景 92.6% 但 QTE 僅 55.6%，證實 3B VLM 絕不可盲目全自動標註）加上 Vic 親自於本地介面完成 34/34 爭議裁決，全數通過 **12/12 紅隊門檻**。結果 **V3.1** 在 M4 Pure-ANE 跑出全專案最快的 **4.423 ms P50（226.1 FPS、0% GPU）**，在 100% 未見 `ep=48` 上把方向盤誤差 LX 壓低 **-29.8%**、油門 R2 **-42.8%**、煞車 L2 **-28.6%**、平穩誤報底噪降 **5.5×**，並在攔腰事故 ep5016 飆出 `AUC_hard = 0.9998`！

### 四大核心創新：+1/+5/+10 多步預測、顯式光流扭曲、11D 純物理風險校準

然而 V3.1 在未見 `ep=48` 的兩次真實撞擊上風險峰值只到 0.3267（`AUC_hard = 0.3611`），證明靠高維視覺紋理預測風險只會死記訓練集撞車長相。為了徹底突破物理泛化，我們在 **V3.2-MH → V3.3** 完成了三項環環相扣的技術突破：

> **🤖 [AI 開發過程發現 · AI Engineering Discovery · 2026-12-25] AI 實作重大發現 #1 & #2：長視距「MSE 模糊悖論」與「放手滑行撞車捷徑」**
>
> **MSE 模糊悖論（V3.2-MH）**：拉長至 $+5/+10$ 步（0.5–1.0 s）時，V3.2-MH 帳面上以 12.53–13.12 dB 擊敗 Copy-Last（11.37–12.10 dB），直到像素核查驚覺：把當前畫面胡亂模糊的 **Dumb-Blur 竟然拿到 12.63–13.46 dB**，連全畫面填統一灰色的 **Flat-Mean 都拿到 13.97–14.78 dB**！數學上只要預測方向稍有不確定，最小化 MSE 就會鼓勵模型把未來全部糊成灰色均值。加上 Ep 05 過度採樣僅 414 幀（0.4%）撞車資料造成未見風險崩潰（T2p50 0.194 → 0.015），團隊立刻在 Ep 06 誠實提前停訓並關閉雲端主機止損。
>
> **放手滑行撞車捷徑（V3.3 Run 1 → Run 2）**：在 V3.3 改用低維物理風險頭時，Run 1 把上一拍動作 `a_last[6]` 餵進去，紅隊卻於 Ep 03 抓出驚人數據分佈偏差——訓練集 **90.1%（373/414）** 的撞車伴隨人類拼命打方向盤或煞車，而未見驗證集 `ep=48` 的 **100.0%（53/53）** 撞車全是「放手滑行（`LX=LY=R2=L2=0`）」！模型立刻抄近路學會「沒打方向盤＝安全」，導致 `AUC_hard` 暴跌至 0.292——這正是 NeurIPS 2019 經典論文《Causal Confusion in Imitation Learning》[[5]](#ref-zh-causalconfusion2019) 的活體教材！
>
> **Takeaway**: 唯有徹底切斷動作歷史捷徑（純外生 11D 物理輸入），並把像素重繪改為顯式光流扭曲，才能讓微型世界模型在未見事故中真正具備物理泛化力。

**Eq. (4)**:

$$
\hat{\mathbf{z}}_{t+k} = \operatorname{GridSample}\!\big(\mathbf{z}_t,\; \mathbf{G}_{\text{base}} + \mathbf{u}_{t \to t+k}\big) + 0.35\tanh(\mathbf{r}_{t+k}), \qquad p_{\text{risk}} = \sigma\!\Big(f_{\text{phys11}}\big(\mathbf{d}_{\text{hood}}^{(6)},\; \mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}\big)\Big)
$$

*V3.3 兩大核心機制（$k \in \{+1, +5, +10\}$）：左式透過 CoreML 原生 `F.grid_sample` 以 OpenCV DIS 監督的 2D 光流場 $\mathbf{u}_{t \to t+k}$ 顯式搬移潛空間網格，徹底杜絕灰色糊化；右式將物理風險頭嚴格限制於 11 維純外生幾何／速度／光流散度特徵，數學上保證 $\partial p_{\text{risk}} / \partial \mathbf{z}_{\text{seq}} \equiv 0$ 且 $\partial p_{\text{risk}} / \partial \mathbf{a}_{\text{hist}} \equiv 0$。*

- `$\mathbf{u}_{t \to t+k}$`: 預測的 2D 反向光流位移場 `[B, 2, 18, 32]`，直接刻畫鏡頭前進與轉向造成的場景流動。
- `$\mathbf{d}_{\text{hood}}^{(6)}$`: 由凍結 VisionV31 直接算出的引擎蓋上方左／中／右三區深度及其時間變化率（零教師學生落差）。
- `$\mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}$`: 解耦自車速度估計（與真實光流速度相關 `r = 0.967`）加上三區光流徑向逼近散度（Looming TTC 物理量）。

升級後的 **V3.3（`v33_run2`，總參 8.242M，M4 Pure-ANE 5.445 ms P50 / 183.7 FPS，Swift 實機 4.745 ms，全 12 項輸出 FP16 誤差 < 0.0034）** 交出了決定性的科學驗證：(1) 在完全未見且 100% 放手滑行的 `ep=48` 上，11D 純物理風險將 **`AUC_hard` 由 V3.1 的 0.3611 翻倍至 0.7226（+0.3615）**，而在曾打臉 V3.0 的 `ep=5016` 攔腰事故上不看任何 RGB 紋理就飆出 **`AUC_hard = 0.9733`**；(2) **Gate C 三視距收斂測試**（`N=100` 主動移動未見幀）同時擊敗 Copy-Last 與 Dumb-Blur（+1f Warp SSIM **0.7593** > 0.7149 > 0.5322；+5f **0.5631** > 0.5400 > 0.5012；+10f **0.4903** > 0.4721 > 0.4839）；(3) **Gate B 多倍速縮放單調性**達 **100.0%**（1.324 < 1.507 < 1.755 px）；(4) **誠實揭露 Gate A 剩餘瓶頸**：油門 vs 煞車徑向逼近通過率高達 **97.0% (+1f) / 100.0% (+5f)**，但凍結視覺歷史下把左轉 `LX=-1` 切換成右轉 `LX=+1`，+5f 光流只偏移了 **0.236 px**（真實 DIS GT 為 2.435 px），因為約 95% 的光流仍被視覺慣性 `[z_now, z_vel, h_now]` 主導——這正是 Stage 5 **V4.0 因果光流分解**的直接起點！

#### Stage 3 破案四連圖：Mislead A 漏報 → V3.2 多步前瞻 → V3.3 光流扭曲 → 跨代風險波形

*從 V3.0 攔腰撞擊仍報 SAFE 8.5% 的鐵證，一路追蹤至 V3.3 11D 純物理波形精準拉升。*

- **[Figure · 1280×754 JPG] [Stage 3 紅隊法醫剖析（Mislead A）：攔腰撞擊瞬間仍以 98% 信心誤報 SAFE 8.5%](https://drive.google.com/file/d/1luEyQblI60D-CG4U6zkqjL0ByEy6fhRX/view)** (`fig_s3_mislead_false_safe`): V3.0 離線 7 片段駕駛 HUD 審計抓出的致命盲點（clip 204033, t = 58.28s）：皮卡與來車已發生攔腰碰撞且前方淨空 clrC = 0.02，V3.0 卻以 98.0% Action Conf 輸出 SAFE 8.5% 並持續給 88% 油門。 *(Note: AI 開發重大發現：這張圖揭穿了「訓練集風險標籤稀疏與過度自信」的根因，直接催生 V3.1 125K 標籤清洗、Sigmoid TTC 風險斜坡，以及 V3.3 11D 外生純物理風險頭。)*
- **[Figure · 1440×1128 JPG] [Stage 3 V3.2 多步前瞻預測：+1 / +5 / +10 步未見主動駕駛全面超越複製基線](https://drive.google.com/file/d/1Ya9ez3DbaDibPNodPfnJz_7GeSg2sckS/view)** (`fig_s3_v32_multihorizon`): 在 8 段未見主動運動駕駛片段（含急彎、夜間過彎、高速煞停與車流會車）上，V3.2 同時預測 +1f、+5f（均值 15.78 vs Copy 14.47, +1.30 dB）與 +10f（13.53 vs 12.51, +1.02 dB），徹底打破單步複製捷徑。 *(Note: 為什麼非做 +1/+5/+10 不可：僅預測 +1 幀（~33 ms）太容易靠複製當前幀偷懶；拉長至 +5/+10 步迫使世界模型真正理解彎道曲率與逼近速度。)*
- **[Figure · 1440×834 JPG] [Stage 3 V3.3 光流扭曲驗證：未見夜間車道 +1f / +5f / +10f 銳利幾何預測](https://drive.google.com/file/d/190m8glpqvEEK-T2MkMBUZBwTKrCDWh7B/view)** (`fig_s3_v33_flow_warp_proof`): 於未見驗證集 ep48 六組夜間動態駕駛案例中，對比 V3.3 Optical Flow-Warp 與真實未來幀（GT +1f/+5f/+10f），所有 +5f 與 +10f 預測皆以高結構相似度（SSIM 0.72–0.83 @ +5f、0.60–0.73 @ +10f）全面勝出複製基線。 *(Note: 表徵升級實證：光流場將原本耗費大量容量的紋理重繪轉化為低維幾何位移場，使 8M 級微型世界模型也能在夜間高對比場景產出清晰前瞻畫面。)*
- **[Figure · 1440×1122 JPG] [Stage 3 跨代波形對決：V3.0 vs V3.1 vs V3.3 Pure-Physics PhysRisk（ep48 & 攔腰撞擊 ep5016）](https://drive.google.com/file/d/1Zggrlpwes4KBaKspCUx7_r0Z8ZMhbzu7/view)** (`fig_s3_v33_waveforms_v30_v31_v33`): 四面板 CoreML 實測波形對比：上兩圖為未見驗證集 ep48（6,358 幀），下兩圖聚焦曾讓 V3.0 漏報的 ep5016 攔腰撞擊（100.6s）。V3.0（紅線）在撞擊瞬間毫無反應，而 V3.1（藍線）與 V3.3 11D 純物理風險（綠線）均精準於撞擊前拉升並在低風險平穩行駛時維持低誤報。 *(Note: 閉環科學驗證：同一場曾打臉 V3.0 的攔腰事故（對應 Mislead A），在 V3.3 波形圖上獲得了鐵證如山的修復證明。)*

#### Stage 3 V3.3 實測對照：100 幀光流扭曲收斂 vs. 實地警方包夾受困現場

*即使底層感知僅需 4.92 ms，面對偷車瞬間警方包夾仍凸顯高層戰術狀態機與目標函數之必要。*

- **[Video · 0:08 · 1280×720] [Stage 3 V3.3 光流扭曲突破：100 幀主動運動多步（+1/+5/+10）收斂實證](https://drive.google.com/file/d/1ZVjSfok9Y7JBR6kDaPFxQ4zJxK8Fgpjx/view)** (`vid_s3_v33_flow_warp_demo`): 在未見驗證片段 ep48 的連續 100 幀高速駕駛中，展示 V3.3 以預測光流場（Optical Flow-Warp）從 t-1、t-5、t-10 三個起點收斂至同一未來目標幀 T*，顯著改善傳統像素解碼糊化並擊敗 Copy-Last 基線。 *(Note: 關鍵突破：以光流幾何扭曲取代純像素重繪，並結合 11 維外生 PhysRisk，讓世界模型在夜間高速車流中保有清晰的結構與可校準風險曲線。)*
- **[Video · 0:13 · 960×540] [Stage 3 實戰失敗現場：V3.3 HUD 審查（4.92 ms ANE）遭遇警方包夾受困](https://drive.google.com/file/d/1G_SQsARNu7zu7zrC6tPfLz4DbIT5WV4M/view)** (`vid_s3_v33_police_boxin_fail`): V3.3 實地壓力測試 Test A5 錄影（ANE 總耗時 3.53 + 1.39 = 4.92 ms，0% GPU）。儘管底層感知與 egoSpeed 防護盾運作正常，但面對偷車瞬間警方包夾與門前互動提示，缺乏高層戰術脫困策略仍導致被圍捕。 *(Note: 轉向 Stage 4 的直接證據：模型跑得再快，若未以端到端生存／脫困目標函數驅動 DAgger 難例回收，實戰仍會反覆死於邊緣事件。)*

### 階層式 Skill FSM（SF / GF K6 動作遮罩）、Call Graph 與小地圖-3D 同步發現

在強化神經世界模型的同時，我們意識到：**逼一個 8M 類比駕駛網路去學會毫秒級的右搖桿開鎖 QTE、換座位方向鍵、或保證絕不在 80 km/h 誤按 △ 跳車，既違反工程常識也極度危險。** 12 月 24 日，在 Vic 的主導下，我們果斷對程式碼動大手術——把舊版 CV/BEV/Gemini 遺產全數封存至雲端，讓 Swift 程式碼由 83 檔 / 95,368 行 驟降至 **24 檔 / 24,711 行（-74.1%）**，改以無頭選單列常駐程式加上 **JavaScriptCore 熱載入極簡核心（Minimal Core v0.1）**，達成零 Xcode 重編、數十秒熱修補技能邏輯！

> *註 4.2*: 完整呼叫圖（`fsm_call_graph.json`）共含 24 個節點、17 個技能狀態機（SF）、5 個硬性安全護盾（GF K2–K6）、9 組階段動作白名單遮罩與 60 條呼叫／返回邊。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-24] 人機決策點 #4：大刀瘦身 -74.1% Swift 程式碼並轉向無頭架構，換取十倍除錯速度**
>
> 當專案在五天內膨脹至 83 個 Swift 檔、95,368 行程式碼並同時開著兩個重複網頁介面時，Vic 直接叫停功能堆疊：「*以後不要再開啟 app 介面了，太浪費 CPU。*」並要求先畫出清楚的系統架構 SVG 再動手重構。
>
> 在 Vic 拍板下，團隊將舊版 CV/BEV/Gemini 引擎全數歸檔至 Google Drive，把 Swift 精簡為 24 檔 / 24,711 行（-74.1%）的無頭選單列主機，並導入 JavaScriptCore 熱載入極簡 FSM 核心——讓每次修復驗證從數十分鐘縮短到數十秒。
>
> **Takeaway**: 敢於親手砍掉自己前幾天寫的 7 萬行程式碼，直接決定了最後 48 小時的進化密度。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-24 — 12-25] 人機決策點 #5：定名 SF / GF 分層、發明 K6 階段硬遮罩、抓出主角自檢並融合小地圖與 3D**
>
> Vic 親自定名 **Skill FSM（SF，負責完成技能）** 與 **Guard FSM（GF，負責絕對安全）** 的二元架構，並提出最關鍵的 **GF K6 階段硬動作遮罩**構想：「*看到三角形就只剩下三角形可以按，開車就只有 R2/L2 跟 L，讓每個階段的動作很局限。*」這項設計在 60 Hz 輸出層以硬白名單直接剝除非法按鍵——例如 `driving` 階段嚴格只允許 `["lx", "r2", "l2"]` 且 `allowButtons = []`，從數學上永久消滅高速跳車（`TriLeak = 0.00%`）。
>
> 此外，Vic 在檢視即時畫面疊層時一眼抓出模型「*常常會把主角當作是一個物體擺在前方*」與鏡頭鏡像方向問題，並直接指定將「**小地圖箭頭 + GPS 航向 + 3D 深度**」融合成三合一走廊駕駛，直接催生了 `MINIMAP_3D_SYNC_REPORT.md` 的量化突破：我們測出 GTA 小地圖旋轉比 3D 視角多出 **+235.6 ms 彈簧阻尼延遲**（絕不可對小地圖角度做微分！），且小地圖轉彎提示比 3D 路口開口提早中位數 0.40 s（P90 5.77 s），若無 3D 走廊閘門把關會有 **57.24% 提早撞牆風險**。
>
> **Takeaway**: 神經網路擅長連續 3D 深度、語義與物理風險估計；符號式 Skill FSM 與 K6 硬護盾擅長精準離散時序與不可逾越的安全邊界——兩者結合才構成可靠的神經符號代理。

> **[Interactive Web Module: `stage3_control_sandbox`]** — **互動控制沙盒：多步前瞻 (+1/+5/+10)、Flow-Warp、11D 風險閘門與 Skill FSM 呼叫圖**
> Tab A 切換夜間車流、港灣水域與烈日車頂場景拖曳前瞻步數；Tab B 點擊 24 節點 Skill FSM 檢視 K6 動作白名單遮罩與轉移邏輯。

#### Stage 3 神經符號混合突破：Skill FSM 三平面架構與實機開鎖／偷車首勝

*熱載入 YAML/JS 控制面結合 60Hz GF K6 執行面，實機驗證開鎖 R-Ring QTE 與 12 秒完整偷車鏈。*

- **[Figure · 1120×470 SVG] [Stage 3 Skill FSM 三平面架構：熱載入控制面 × 60Hz Swift 執行面 × Rule-to-Neural 演化面](https://drive.google.com/file/d/1TO670eCRLxmzVOb2-19TNhFLrtV3b1Wf/view)** (`fig_s3_fsm_architecture`): 展示 Agent 如何檢視 10 秒失敗片段並即時熱修補 YAML 狀態節點（0 秒重新編譯 Swift），交由 60Hz Swift Host 透過 GF K6 動作遮罩安全執行，並規劃從 Active → Shadow → 神經接管的漸進退場飛輪。 *(Note: 工程槓桿轉折點：免重編熱載入 FSM 把每次除錯修復週期從數十分鐘縮短到數十秒，直接撐起 Stage 4 12 小時衝刺的密集熱修補節奏。)*
- **[Video · 0:04 · 426×240] [Stage 3 Skill FSM 突破：精準開鎖／熱接 QTE R-Ring 實機驗證](https://drive.google.com/file/d/1_hqBckSEgVy_Qs1NNRottRjCFRjdFUWO/view)** (`vid_s3_fsm_qte_lockpick`): 極簡階層式 Skill FSM 在實機畫面中自動偵測車門互動提示並完成右類比搖桿 R-Ring 開鎖／發動 QTE。此類毫秒級精確時序與多鍵組合互動，正是純端到端神經策略反覆卡死的頑固痛點。 *(Note: 作者關鍵架構決策：果斷採用「神經感知 + 符號式 Skill FSM（GF K6 動作遮罩 + 熱載入 Call Graph）」，將離散 QTE／選單與連續駕駛解耦。)*
- **[Video · 0:12 · 426×240] [Stage 3 完整技能鏈：Skill FSM 實機尋車、攀登與偷車閉迴路首勝](https://drive.google.com/file/d/1yqQoMzgkx5f2NvG-OreHgpxMNIylrJ9R/view)** (`vid_s3_fsm_steal_car_live`): 2026-12-24 實機錄影驗證 Skill FSM 從步行鎖定目標車輛、精準靠近車門、觸發破窗／上車指令到順利接管駕駛座的完整 12 秒技能鏈執行。 *(Note: Rule-to-Neural 飛輪啟動：每一段由 Skill FSM 穩定跑通的 0%-HUD 實機錄影，都能反向作為下一代 V4.0 神經模型的高純度示範軌跡。)*

---

## 05. 第四階段：目標函數優先（Objective-Function-First）——12 小時衝刺與 V4.0 資料飛輪 `Stage 4 · Objective Function & Data Engine` (2026-12-25)

*刻意按下「盲目改模型」的暫停鍵：終結雙系統互搶控制權、打造反作弊 S15 評分與自動化 DAgger 收割管線*

> 到了專案第九天，我們已經握有 5.4 ms 純 ANE 世界模型與強大的 Skill FSM，卻在實戰中撞見一個比模型精度更根本的問題：當我們無法精準量化「這 10 分鐘到底變強還是變弱、到底卡死在哪一秒」時，急著上雲端重訓 V4.0 只會把髒資料再練一遍。於是我們果斷轉向「先校準目標函數、再餵飽 V4.0 資料引擎」。

### 17:26 高架橋柱卡死事件：為什麼我們終結「神經與規則混合互搶」？

12 月 25 日實機閉環測試揭露了所謂的**「混合策略拉鋸戰（Hybrid Policy Tug-of-War）」**：當我們允許 V3.3 在 `ActConf >= 0.80` 時接管方向盤與油門，未經負樣本 DPO 訓練的神經動作頭頻繁輸出 2% 龜速油門或幽靈煞車，與外層走廊規則彼此抵銷。壓垮駱駝的最後一根稻草發生於 17:26——一輛黑色 CORKED WINES 廂型車在距離噴漆廠僅剩 484 英尺 的暗色高架橋下卡住柱子，昏暗光線導致 VisionV31 單幀閃爍成 `s1State = "on_foot"`（觸發 K6 歸零油門煞車），同時**對向駛過的車流光流竟把 V3.3 的神經車速表 `egoSpeed` 騙成 0.29**（高於 0.05 卡死門檻），讓倒車脫困規則完全失明！

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-25 05:05–09:28 UTC] 人機決策點 #6：終結雙系統互搶鎖定 100% SF 接管，並設計 PS5 租約佇列與無序選單圖譜**
>
> 看透 17:26 高架橋柱卡死背後的神經與規則內耗後，Vic 直接拍板：「*是不是 100% 給 SF 接管比較好？*」將 `takeoverActConf` 鎖死至 1.01，把 V3.3 精準定位為 (a) 60 Hz 純物理感測器與 (b) 背景 Shadow 對比資料收集器，並特別要求在論文中誠實寫下為何不能過度信任未校準的神經策略頭。
>
> 同日針對多代理互搶單台 PS5 與脆弱選單腳本，Vic 提出「單機 PS5 租約登記排程（`ps5_lease_broker.py`）」讓實機執行與離線剪片分析平行滿載，並指定建立不依賴固定選單排序、不靠脆 OCR 的視覺圖示匹配器（`navigate_menu_atlas`）。
>
> **Takeaway**: 先讓單一主控權清晰無內耗、資源排程零互踩，系統才能進入穩定可量測的科學迭代。

### 反作弊目標函數 S15 與 1 Hz 即時活力曲線 V(t)

**Eq. (5)**:

$$
S_{15} = \max(0,\, 5 - T_{\text{dead}}) \cdot \left[ U_{\text{eff}} \sum_k W_k \left(\frac{3.0}{\max(T_k, 0.5)}\right)^2 + 150\sqrt{B_{\text{found}} B_{\text{fixed}}}\,\rho_{\text{proof}} \right] M_{\text{combo}} M_{\text{novelty}} M_{\text{sys}} - 400\max(0,\, T_{\text{dead}} - 5)^2
$$

*Stage 4 核心反作弊 15 分鐘目標函數（`SWARM_OBJECTIVE_FUNCTION.md`）：將生存倍數切斷在 0 並對超過 5 分鐘的死機施加二次方懲罰，防止「負負得正」的獎勵作弊；所有蟲修補缺少前後影片與單測時 $\rho_{\text{proof}} = 0$；誤觸玩家存檔槽位或污染訓練畫面直接觸發 $-\infty$ 紅牌停機。*

- `$\max(0, 5 - T_{\text{dead}})$`: 生存乘數 $A(t)$：零死機獲 5× 暴擊；一旦卡死／落水／被捕超過 5 分鐘，$A(t)$ 歸零並改由 $-400(T_{\text{dead}}-5)^2$ 持續失血。
- `$W_k,\; U_{\text{eff}}$`: 有效遊玩佔比 $U_{\text{eff}}$ 乘上里程碑權重（偷車 +150、點火換位 +200、設噴漆廠 GPS +400、GPS 每推進 100 英尺 +50、入庫 0%-HUD V4 片 +800、**端到端賣車 +3,000**），且完成越快平方加權越高。
- `$V(t) = 0.65V(t-1) + 0.35r(t)$`: 1 Hz 即時活力曲線（`V3LiveVitalityScoreTracker.swift`，< 0.05 ms CPU），由進度(0–60)+安全(0–25)+階段(0–15)-卡死懲罰(0–100)+脫困加分(+20) 計算；當 $V(t) < 40$ 或 10 秒斜率 $< -12$ 自動觸發 Survival SF，逮捕／死亡／跳車瞬間壓至 $\le 5$。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-25 09:42–11:03 UTC] 人機決策點 #7：口述 S15 反作弊目標函數、反轉死機為生存學習並叫停過早訓練 V4.0**
>
> Vic 親自口述了 $S_{15}$ 的核心配方（有效遊玩佔比、里程碑平方速度加權、找到問題乘修掉問題、乘上 `(5 - 死機時間)` 且被警察抓視同死亡），並拋出翻轉全局的視角：「*往好處想，每個狀況都是你可以學習如何處理的事情*」——將原本被視為浪費的卡死與警捕轉化為主動練兵的 Active Survival SF，再搭配 1 Hz CPU 風格的 EMA 活力曲線 $V(t)$。
>
> 當 AI 群準備立刻送 V4.0 上雲端訓練時，Vic 踩下最關鍵的戰略煞車：「*感覺還不用訓練？等到我們都順暢、資料都驗過。*」定下 10 分鐘實跑 + 5 分鐘 F1 進站檢討的 12 小時衝刺節奏，避免把 GPU 預算燒在未驗證資料上。
>
> **Takeaway**: 目標函數的結構直覺與「先驗資料、後開 GPU」的耐心，是 Stage 4 資料飛輪得以成立的核心。

### 12 小時衝刺（Epochs 01–12）實戰成績與誠實瓶頸拆解

從 12 月 25 日 19:00 起，Swarm 以每輪「10 分鐘實跑 + 5 分鐘進站修補」跑完完整的 **12 個 Epoch**（檔案快照時 Epoch 13 進行中）。特別值得注意的是：**Epoch 01 曾因早期寬鬆計分把重複拉門算成 10 次偷車與 1.75× 連擊而衝出虛高 37,098 分**——團隊立刻察覺這個 Reward Hacking 破口，自 **Epoch 06 起全面鎖死 Strict Anti-Cheat**！在絕不美化分數的嚴格計分下，我們清楚看見系統在 Epoch 08（意外暫停 174s + 被捕 91s + 混濁港灣落水 38s，終分 -18.78）與 Epoch 09（Slot-2 運河防波堤落水 365s，終分 -920.54）跌入谷底，再靠每輪 5 分鐘精準熱修補於 **Epoch 12 強勢反彈至 Strict Anti-Cheat 新高 4,903.86 分（0.0s 撞牆廢片、0s 被捕、`A(t) = 3.38×`）**。

> **[Interactive Web Module: `benchmarks_sprint_dashboard`]** — **互動數據儀表板：V1–V3.3 跨階段指標、消融實驗與 12 小時 Sprint Epoch 01–12 遙測**
> 所有數據直接來自經核實的 research/metrics_data.json，涵蓋四階段延遲／風險演進、V3.3 訓練曲線、Epoch 01–12 得分與死區拆解及 V4.0 六類資料收割進度。

#### Stage 4 計分板演進鐵證：E01 寬鬆警示 → E08 嚴格崩跌定位 → E12 谷底反彈新高

*Panel 2 動能導數 dS/dt 與 Panel 3B 誠實死區拆解讓每一次熱修補都有憑有據。*

- **[Figure · 1400×1000 PNG] [Stage 4 目標函數起點（Epoch 01）：舊版寬鬆計分與 Reward Hacking 警訊](https://drive.google.com/file/d/14aa1PL80rt9xsA95CiOSPfortOFeAcX1/view)** (`fig_s4_epoch01_scoreboard`): 12 小時衝刺 Epoch 01 即時活力計分板（S(t) = 37,098.1，中段曾飆升至 136,293 後於 5:00 暴跌）：寬鬆觸發條件讓重複開門計為 10 次 Steal 與 1.75× 連擊，揭示了「先校準誠實目標函數」的迫切性。 *(Note: 作者關鍵暫停決策：與其繼續盲目微調模型，不如先把「會說實話的目標函數」打磨到無懈可擊，於 Epoch 06 起全面啟用 Strict Anti-Cheat。)*
- **[Figure · 1400×1000 PNG] [Stage 4 誠實計分顯微鏡（Epoch 08）：意外暫停與港灣落水導致分數跌破零軸（-18.8）](https://drive.google.com/file/d/1JV_j_sFSSHNmL6mhID7c_4diDY5VTc-v/view)** (`fig_s4_epoch08_collapse`): 嚴格計分板無情還原 Epoch 08 後半段失血現場：前半段雖取得 2 次偷車與 1 次 GPS 鎖定，但 174 秒意外暫停、91 秒被捕與 38 秒混濁港灣落水使 T_dead 達 5.22 分鐘，生存倍數 A(t) 歸零、終分跌至 -18.8。 *(Note: 高訊噪比除錯工具：Panel 2 動能導數 dS/dt（紅綠柱）與 Panel 3B 誠實死區拆解，讓團隊一眼抓出「意外暫停 174s」這個頭號殺手並立刻打上雙補丁。)*
- **[Figure · 1400×1000 PNG] [Stage 4 衝刺收官反彈（Epoch 12）：Strict Anti-Cheat 創下 4,904 分新高與 0 秒被捕](https://drive.google.com/file/d/1RRPGuQ0yqQ1y1OL1FYXX__IkGqaFoXjE/view)** (`fig_s4_epoch12_recovery`): Epoch 01–12 跨輪總覽與最終回實績：Panel 3A 清楚區隔 E01–E05 舊計分（灰柱）與 E06+ 嚴格反作弊區間（亮柱），系統由 E08（-19）、E09（-921）谷底強勁反彈至 E12 4,904 分（A(t) = 3.38×、U_eff = 51.1%、0 秒被捕），並產出 7 段 0%-HUD V4.0 訓練分片。 *(Note: V4.0 資料引擎就緒訊號：誠實目標函數 + 自動化 0%-HUD 黃金／失敗分片管線正式定型，宣告 Stage 5 V4.0 訓練與端到端閉環演化的開始。)*

### 資料鑑識與 V4.0 訓練資料引擎：抓出 34 支假 30FPS 幻燈片並建立六大黃金分片

在把衝刺影片餵給 V4.0 之前，我們對歷史累積的 459 支（295 支獨立）MP4 跑了一輪四級像素鑑識審計（`VIDEO_DATASET_VALUE_REPORT.md`），結果抓出兩個震驚全場的底層真相：(1) 舊版 `@MainActor` 節流搭配 `ffmpeg -r 30` 竟默默製造了 **34 支帳面 30 FPS、實質只有 1.0–4.0 獨立影格的假幻燈片**——若拿來算光流將徹底毒害動態預測，全數降級封存；(2) 升級非阻塞原生 60 Hz 錄影後，奇偶影格差分證實 **PS5 上的 GTA VI 正運行在 30 FPS 畫質模式**（每 2 幀 60Hz 封包才出現 1 張新 3D 渲染），因此 28 支乾淨片段（7,378 獨立幀）全數誠實歸類為 `TIER_B_SILVER_30FPS_USABLE`，`TIER_A_GOLD_60FPS_TRAIN` 保持 0 支，直到手動切換主機效能模式！同時我們也隔離了 5 支遭遊戲劇情「反盜竊 Pfister 電動車自動鎖門開去警局」劫持的毒片。

**表 3：Stage 4 自動化 V3.4/V4.0 資料收割引擎（harvest_v34_training_data.py）六大類別設計與首波 8,969 幀分片現況**

| 收割分片類別 | 核心學習任務與標註設計 | 首波預覽收割量 | V4.0 目標增量 | 解決的歷史痛點 |
|---|---|---|---|---|
| `k6_contrastive_dpo` | 雙寫 `s0_raw_pred` vs `final_safe_action` 對比負樣本對（含 688 攔截 `rx`、136 幽靈 L2、56 急煞覆寫） | 1,691 樣本 (187 段) | 12,000 幀 | 消除跳車洩漏與高信心誤動作（K6 Action-DPO） |
| `corridor_dagger_distill` | 由三合一走廊 SF 穩定跑通的 0%-HUD 彎道與跨橋巡航軌跡 | 1,458 樣本 (90.1s) | 18,000 幀 | Rule-to-Neural 蒸餾平滑過彎能力 |
| `pre_crash_and_stuck_10s` | 撞擊、卡牆倒車脫困與引擎蓋緊急煞車前 10 秒自動回溯切片 | 3,256 樣本 (19 段) | 10,000 幀 | 打破 101K 資料僅 414 幀（0.4%）撞車飢餓 |
| `ego_speed_zero_calibration` | 車內靜止／受阻零速錨點（實測出 V3.3 靜止偏移中位數 **0.1727**！） | 227 樣本 (13 段) | 4,000 幀 | 治癒對向車流騙過車速表導致卡柱失效 |
| `hierarchical_skill_transitions` | 12 種標準 SF 技能切換與已驗證 `stage_done = 1` 邊界幀 | 3,577 樣本 (85 集) | 6,000 幀 | 訓練 V4.0 12-SF 技能路由與子目標完工判斷 |
| `auto_sysid_counterfactual_packs` | 寬路 S 型轉向與急加減速包，標註 **`policyWeight = 0`** 專訓世界模型光流 | 17 集 (4,716 `pw=0` 幀) | 10,000 幀 | 打破直行慣性共線性（修補 Gate A 0.236 px）而不污染駕駛策略 |

#### Stage 4 修復前失敗證據（自動收割為 DAgger 高價值難例）

*在目標函數驅動下，每次落水與被捕不再是白跑，而是自動附上 60Hz 動作軌跡的訓練燃料。*

- **[Video · 0:10 · 1280×720] [Stage 4 修復前證據（Epoch 08）：混濁港灣落水漏判導致活力崩跌](https://drive.google.com/file/d/1O9bSSTJqo253K4QJPOAgusH-zMmaCndC/view)** (`vid_s4_before_fix_harbor_water`): 12 小時衝刺 Epoch 08 自動擷取的 10 秒 0%-HUD 失敗證據：角色跌入綠色混濁港灣水域游泳，因水色與訓練集湛藍海面不同而被 S1 狀態頭漏判，造成 38 秒水域死區並連同意外暫停將生存倍數 A(t) 歸零。 *(Note: Stage 4 目標函數威力：嚴格計分板立刻以負分（-18.8）亮紅燈定位該盲點，自動打包成 DAgger 難例並觸發即時修補，不再憑體感盲改模型。)*
- **[Video · 0:10 · 1280×720] [Stage 4 修復前證據（Epoch 12）：一星警車追逐撞牆遭逮捕（DAgger 難例）](https://drive.google.com/file/d/1w5wwKR9Dn75a0PagUglya8yIY-DSyP7q/view)** (`vid_s4_before_fix_police_busted`): 12 小時衝刺自動錄製的 10 秒警匪追逐失敗證據：車輛在一星通緝下擦撞路邊建築受困，遭警方攔停逮捕，同步寫入對應 60Hz .actions.jsonl 軌跡供 V4.0 逃逸策略訓練。 *(Note: 資料引擎設計原則：每一次「被捕／卡死」都不再是浪費掉的跑分，而是自動標籤化的高價值 V4.0 負樣本分片。)*

#### Stage 4 修補後 0%-HUD 黃金分片：跨橋巡航、自主尋車開鎖與夜間霓虹穿梭

*12 個 Epoch 累積 94 支審計片、14 支 100% 0%-HUD 黃金片（523.6s）、27 支 Drive 驗證歸檔，首批 8,969 幀（3.97 GB）已打包入庫。*

- **[Video · 0:29 · 1280×720] [Stage 4 黃金分片（Epoch 08 修補後）：黑色轎車順暢 GPS 跨橋巡航](https://drive.google.com/file/d/1RCAqxtZ5SQc_AYRhA2BuvUiNBnbr2o_z/view)** (`vid_s4_gold_epoch08_bridge_run`): Epoch 08 熱修補後立即產出的 29 秒 720p 0%-HUD 黃金片段：黑色轎車沿市區林蔭大道與跨海橋樑跟隨紫色 GPS 路線高速行駛並平穩避車，直接納入 V4.0 黃金訓練池。 *(Note: 0%-HUD 潔淨擷取紀律：將訓練錄影與除錯覆蓋層徹底分離，根除 Stage 2 曾出現的畫面覆蓋污染問題。)*
- **[Video · 0:34 · 1280×720] [Stage 4 黃金分片（Epoch 11）：全自動步行尋車 → 開鎖綠色休旅車 → GPS 啟航](https://drive.google.com/file/d/1hOYuXix8fRZg9LQXtbgiw0RcWwmScm-T/view)** (`vid_s4_gold_epoch11_lockpick_suv`): 34 秒零人工介入實錄：Agent 脫離旅館玻璃門陷阱修補後，於市區街道自主步行鎖定路邊綠色 SUV、完成開鎖上車與發動，隨即切入車道沿 GPS 路線前進。 *(Note: 驗證飛輪正循環：以「先優化目標函數與自動收割管線，再擴張 V4.0 資料集」的策略，在嚴格反作弊評分下讓自主技能鏈成功率穩步爬升。)*
- **[Video · 0:45 · 1280×720] [Stage 4 黃金壓軸（Epoch 12）：夜間霓虹銀色斜背跑車開鎖與車流穿梭](https://drive.google.com/file/d/1D0xH8Jfp7skePMYSMund3m4Gs-qwqFDV/view)** (`vid_s4_gold_epoch12_night_fastback`): Epoch 12 壓軸 45 秒夜間實錄：在霓虹燈海與密集車流下完成銀色跑車開鎖、點火起步與連續車道穿梭，助力本輪在嚴格反作弊計分下創下 4,904 分（0 次被捕、生存倍數 3.38×）的衝刺新高。 *(Note: Stage 5 展望基石：夜間高光與密集車流黃金分片直接補足最稀缺的 OOD 視覺分佈，為 V4.0 世界模型與端到端動作微調備妥高品質燃料。)*

> **⚠️ [誠實限制與警訊 · Honest Caveat · 2026-12-25 22:00 UTC+8] Stage 4 誠實計分盤點：24 次偷車、17 次 GPS、19 次脫困，但賣車仍為 0**
>
> 我們堅持零美化原則：截至 Epoch 12 結束，系統已穩定重現偷車（24 次）、GPS 鎖定（17 次）與生存脫困（19 次），且全程達成 **`TriLeak = 0.0 s`** 與 Epoch 12 **0.0 s 撞牆廢片**；但**端到端開進 Pay 'n' Spray 並完成賣車入帳目前仍為 0 次**。
>
> 全 12 輪累積的五大死機黑洞依序為：靜止停滯 `stationary_stall`（504 s，如黃頂 Ryder `(R)` 環與旅館玻璃凹槽）、水域 `water`（467 s，主因 Ep 09 Slot-2 運河跌落）、意外暫停 `unintended_pause`（343 s）、撞牆卡柱 `wall_pin`（173 s）與逮捕死亡 `busted_wasted`（91 s）。這正是我們拒絕提前燒錢訓 V4.0 的原因。
>
> **Takeaway**: 唯有先在 Stage 5 補齊首筆賣車閉環、60Hz 效能模式與 +60,000 幀高純度資料，V4.0 訓練才具備十倍槓桿。

---

## 06. 第五階段：V4.0 因果光流世界模型藍圖與活路線圖（Living Roadmap） `Stage 5 · V4.0 Blueprint` (To-Do / 持續維護路線圖)

*已寫就隔離程式碼的下一代架構、+60,000 幀資料驗收標準，以及可於網頁互動追蹤並匯出 JSON 的任務看板*

> Stage 5 不是空泛願景，而是已經落地為隔離訓練腳本（`models_v40.py`、`gcp_v40_step2_world_model.py`）與可量測畢業門檻的執行藍圖。等到資料閘門全綠燈，即可一鍵啟動下一代演進。

### V4.0 四大架構升級：從根本解開 Gate A 慣性捷徑與單步抖動

**Eq. (6)**:

$$
\mathbf{u}_k = \underbrace{\mathbf{u}_{\text{inertia}}\!\big(\mathbf{h}_t, \mathbf{z}_t, \mathbf{z}_{\text{vel}}, \Delta t_k\big)}_{\partial \mathbf{u}_{\text{inertia}} / \partial \mathbf{a}_{\text{exec}} \equiv 0} + \underbrace{\Delta\mathbf{u}_{\text{action}}\!\big(\operatorname{sg}(\mathbf{z}_t),\; \mathbf{a}_{\text{exec}},\; \operatorname{sg}(\mathbf{v}_{\text{ego}}),\; \Delta t_k\big)}_{\mathbf{a}_{\text{exec}}=\mathbf{0} \;\Rightarrow\; \Delta\mathbf{u}_{\text{action}} \equiv \mathbf{0}}
$$

*V4.0 零點齊次因果光流分解（`models_v40.py`）：將場景慣性光流與動作引起的增量光流物理隔離，後者以無偏置乘性門控組合 $K=8$ 組運動學空間基底場，嚴格滿足零輸入歸零（FP32 $< 10^{-7}$、FP16 精確 0.0）並搭配水平鏡像對稱損失 $\mathcal{L}_{\text{cf\_sym}}$，直接治癒 V3.3 Gate A 橫向分歧僅 0.236 px 的沉痾。*

- `$\mathbf{u}_{\text{inertia}}$`: 永不接觸當前動作的純視覺慣性分支，專心吸收「照原本速度滑行會發生什麼」。
- `$\Delta\mathbf{u}_{\text{action}}$`: 純動作反事實分支，搭配 `policyWeight = 0` 的寬路 S-Curve SysID 專項包，讓 `LX=-1` vs +1 在 +5f 的光流分歧突破 > 1.5 px。
- `$\operatorname{sg}(\cdot)$`: 停止梯度運算子，搭配兩階段解耦訓練：Phase A（Ep 1–5）純練物理與 11D 風險；Phase B（Ep 6–14）以 `.eval()` 嚴格凍結物理分支（0.000000 漂移），獨立收斂 H=4..8 ActionChunk、K6 Action-DPO 與 12-SF 技能路由。

**V4.0 畢業驗收硬門檻與目前待解阻塞項**

- **硬體與部署紅線：Apple M4 Pure-ANE < 6.0 ms（0% Metal GPU）** `[L0 Gate]`: `WorldModelV40_CausalFlow_ActionChunk`（< 3.1M）搭配升級後視覺編碼器（評估統一 ADE20K 水體重蒸餾與 DINOv2/SigLIP2 凍結特徵蒸餾），全輸出頭 FP16 誤差 < 0.005。
- **物理因果與風險門檻：Gate A > 1.5 px、AUC_hard >= 0.85、零速偏移 < 0.03** `[Physics]`: 徹底根治 V3.3 的橫向反事實疲軟（0.236 → >1.5 px）與靜止車速假值（0.17–0.21 → <0.03），並確保 Phase B 訓練對物理頭零漂移。
- **阻塞項 A：切換 PS5 GTA VI 至 60 FPS 效能模式（解鎖 TIER_A）** `[Blocked · Vic]`: 目前 28 支乾淨片全受限於 30Hz 畫質模式（`TIER_A = 0`），需 Vic 手動切換主機設定。
- **阻塞項 B：攻克首筆 Pay 'n' Spray 賣車與多店冷卻輪轉** `[In Progress]`: Vic 特別提醒同家噴漆廠賣完車後會進入冷卻時間，因此 V4.0 與 SF 需支援動態切換更遠分店，並以「JS SF 接管率下降 > 50%」作為規則退役 KPI。

> **👤 [作者關鍵決策 · Vic's Decision · 2026-12-25 13:59 UTC] 人機決策點 #8：點出 Pay 'n' Spray 多店冷卻經濟學，定義 V4.0 真實開放世界驗收標準**
>
> 在規劃 Stage 5 連續賣車閉環時，Vic 憑對 GTA 經濟機制的敏銳觀察提醒團隊：每間 Pay 'n' Spray 買下一輛車後會進入冷卻時間，因此真實長跑不可能反覆把車開回同一間最近的分店，後續回合必須動態導航至更遠的分店——且長距離跨區駕駛本身應給予更高的駕駛價值權重。
>
> 這項人類領域洞察直接改寫了 V4.0 的路線圖設計：加入多店冷卻輪轉路由器（`V4-07`）、堅持 PS5 60 FPS 效能模式（`V4-03`）與 3 輪 15 分鐘 HG-DAgger 人工救車（`V4-06`），並將「規則接管率下降逾 50%」定為 V4.0 畢業門檻。
>
> **Takeaway**: 真實遊戲世界的經濟與規則細節，永遠需要熟悉遊戲的人類設計者把關，才不會讓代理在錯誤假設上過度優化。

> **[Interactive Web Module: `roadmap_v4_board`]** — **Stage 5（V4.0）活路線圖與互動任務看板**
> 直接讀取 src/data/roadmap_v4.json（4 大里程碑、14 項具體驗收任務）。支援篩選狀態／負責人、於瀏覽器預覽切換任務進度，並一鍵匯出更新後的 roadmap_v4.json 提交回 git。

### Stage 5 V4.0 活路線圖任務表 (`roadmap_v4.json`, v4.0-live-2026-12-25)

| ID | Status | Priority | Owner | Task | Metric Target |
|---|---|---|---|---|---|
| `V4-01` | `done` | `P0` | Joint | 鎖定 100% SF + GF K6 主控、上線 S15 目標函數與 12Hr Sprint (Ep 01–12) | 94 clips audited, 14 Gold (523.6s, 100% 0%-HUD), 0.0s TriLeak, 27 Drive-verified |
| `V4-02` | `done` | `P0` | AI Swarm | 完成 V4.0 隔離架構程式碼與首批 8,969 幀（3.97 GB）Drive 訓練分片 | 8,969 frames (3.9676 GB <= 4.0 GB cap), 441 K6-neg, 128 zero-speed, 1,432 risk-pos |
| `V4-03` | `blocked` | `P0` | Vic | 將 PS5 GTA VI 顯示設定切換為 60 FPS 效能模式（解鎖 TIER_A 資料） | True unique FPS >= 48 FPS verified by K1 Pre-Flight Gate; TIER_A_GOLD_60FPS_TRAIN > 0 |
| `V4-04` | `in_progress` | `P0` | Joint | 攻克 Ep 01–12 前四大死機黑洞並完成首筆 Pay 'n' Spray 端到端賣車 | sells: 0 -> >= 1 verified clean sell/epoch; T_dead < 1.5 min; U_eff >= 65% |
| `V4-05` | `in_progress` | `P0` | AI Swarm | 持續透過自動化收割管線補齊 +60,000 幀六大金級分片（總量 ~182K） | +60,000 verified 0%-HUD frames; 0% fake-30FPS; 0% Pfister EV / HUD contamination |
| `V4-06` | `planned` | `P0` | Vic | 執行 3 輪 15 分鐘 USB-C DualSense HG-DAgger 人工救車補採 | >= 45 targeted human recovery spans (incl. >= 10 clean garage bay entries) |
| `V4-07` | `planned` | `P1` | AI Swarm | 導入多店 Pay 'n' Spray 冷卻輪轉路由與 UI-TARS / VLM 靜態選單外包 | >= 95% menu/GPS lock success without fragile coordinate heuristics; multi-shop routing active |
| `V4-08` | `planned` | `P0` | AI Swarm | 重蒸餾 97K 舊快取水體語義（統一 ADE20K）並修補 Stage 0 cam_pose 反轉蟲 | Val-50 Water IoU 0.1201 -> >= 0.45; Proof 3 top-down F1 0.000 -> >= 0.85 (~15 min L4) |
| `V4-09` | `planned` | `P1` | AI Swarm | 驗證 DINOv2 / SigLIP2 免 RGB 重建蒸餾與 ConvNeXt-Pico (~9M) 深度擴容 | Hard-50 3D Depth δ<1.25: 62.89% -> >= 86%; Vision ANE P50 <= 4.0 ms (0% GPU) |
| `V4-10` | `planned` | `P2` | AI Swarm | 離線資料倍增試點：雙向 VPT-IDM 自動標註與 NVIDIA NitroGen 教師蒸餾評估 | IDM Val action MAE < 0.05; >= 10x rare night/evasion trajectory expansion |
| `V4-11` | `planned` | `P0` | AI Swarm | V4.0 Phase A 訓練（Ep 1–5）：純物理因果光流分解 + 零速錨點 + 11D 風險 | Gate A LX +5f diff > 1.5 px (vs 0.236 px V3.3); zero-at-zero < 1e-7; AUC_hard >= 0.85; zero_spd < 0.03 |
| `V4-12` | `planned` | `P0` | AI Swarm | V4.0 Phase B 訓練（Ep 6–14）：凍結物理分支 + H=4..8 ActionChunk + K6-DPO + 12-SF 路由 | Physics drift = 0.000000; stage_done F1 >= 0.88; TriLeak = 0.00%; Val ActMAE < 0.042 |
| `V4-13` | `planned` | `P0` | AI Swarm | 匯出 V4.0 CoreML FP16 純 ANE 套件並跑通 L0 Parity 與 L1 黃金失敗重播 | M4 Pure-ANE P50 < 6.0 ms (0% GPU); all heads FP16 MAE < 0.005; L1 replay 100% PASS |
| `V4-14` | `planned` | `P1` | Joint | 執行 L2/L3 實機分級長跑（5m → 15m → 60m）與規則護盾退役驗收 | JS SF takeover rate -50%; TriLeak = 0.00%; >= 2 verified clean car sales/hour |

---

## 07. 誠實的學術審計：其實早有現成方法可以套嗎？還是我們真的踩在前沿深水區？ `Related Work & Audit` (2011–2026 紅隊文獻審計)

*把十天實戰擺上 29 篇頂會論文顯微鏡——不自我安慰，也不妄自菲薄的雙面向裁決*

> Vic 在專案末段提出了一個每個硬派工程師都該問自己的靈魂問題：「也許我真的沒做好，已經有很多現成的方法可以套，而我們一直卡在這邊。」我們橫向檢視了截至 2026 年底的 29 篇代表性研究（涵蓋 SIMA 2、NVIDIA NitroGen、V-JEPA 2、DINO-WM、DreamerV3、DIAMOND、CRADLE、ACT、HG-DAgger 與 Comma OpenPilot），給出毫無保留的兩面裁決。

### 裁決 A（平反）：截至 2026 年底，確實沒有任何「即插即用」開源模型能直跑黑箱 PS5

論文界最耀眼的遊戲代理與世界模型，幾乎每一篇都放鬆了我們在 PS5 上無法違反的至少一條硬物理約束。**DreamerV3**（Nature 2025）[[9]](#ref-zh-dreamerv32025) 從零挖出 Minecraft 鑽石需要 ~100M 步高速模擬（單機 PS5 $20\text{ Hz}$ 要跑 **57.9 天**）；**Voyager** [[12]](#ref-zh-voyager2023) 高度依賴 Mineflayer 的 RAM 座標與尋路 API；**CRADLE** [[15]](#ref-zh-cradle2024) 在《碧血狂殺 2》跑通 40 分鐘任務靠的是 GPT-4V 每步 2–19 秒 的暫停式決策（GTA 60 km/h 等於盲開 33–300 公尺）；**SIMA 2**（2025 年 12 月）[[25]](#ref-zh-sima22025) 仰賴資料中心 Gemini 封閉權重；**DIAMOND** [[17]](#ref-zh-diamond2024)（RTX 3090 約 10 FPS）、**GameNGen** [[18]](#ref-zh-gamengen2024)（Google TPU 20+ FPS）與 **Genie 3** [[14]](#ref-zh-genie2025)（TPU 叢集 720p 24 FPS）屬於像素擴散模擬器，完全無法塞進 Apple M4 Pure-ANE < 7 ms（0% GPU）的邊緣閉環。就連 2026 年 1 月 CVPR Oral 開源、最接近我們需求的手把基礎模型 **NVIDIA NitroGen**（493M SigLIP2 + 16 步 DiT，訓練於 40,000 小時跨千款遊戲）[[26]](#ref-zh-nitrogen2026)，也是高算力純 System-1 反射模型（會無視高層任務陷入局部迴圈），無法未經蒸餾就直跑 M4 ANE < 6 ms。因此，**在一週內於單機 M4 Pure-ANE 做出 5.445 ms（0% GPU）顯式光流世界模型 + 11D 物理風險 + 可稽核 Skill FSM，絕非白忙一場，而是紮實的邊緣具身 AI 工程突破。**

### 裁決 B（自省）：但我們確實白花了 3–4 天，重造了 8 個學界早已解掉的輪子

> **⚠️ [誠實限制與警訊 · Honest Caveat · 2026-12-25] 紅隊自省清單：這 8 個成熟現成方法早該在 Day 1–3 就直接套用**
>
> 1. **HG-DAgger（Kelly et al., 2019）[[4]](#ref-zh-hgdagger2019)**：我們 Day 1 在 `PS5GeminiAgent` 就做好了零延遲 USB-C DualSense 人工接管，卻拿去錄平順巡航與放任 2.5 小時盲跑馬拉松，而不是讓 Vic 只在偏離危險邊緣時瞬間救車收割恢復片段——這導致直到 Stage 3 101K 幀裡都只有 414 幀（0.4%）撞車樣本！
>
> 2. **ACT 動作區塊化 + 時序集成（Zhao et al., 2023）[[11]](#ref-zh-act2023)**：Vic 在 Stage 1 其實已經接好了 `lerobot_ps5/act_server.py`，卻在自研 V2–V3.3 CoreML 時退回「單步動作回歸」，把轉向抖動與累積誤差又請回客廳（直到 V4.0 才把 `act_chunk` 加回來）。
>
> 3. **DINO-WM（2024）[[20]](#ref-zh-dinowm2024) / V-JEPA 2（2025）[[24]](#ref-zh-vjepa22025) 免像素重建特徵預測**：V3.0 硬逼 5.46M 小骨幹扛下 33.59 dB RGB 像素重建，直接餓死了 3D 深度容量（崩至 62.89%）。學界早已證明在凍結 DINOv2/SigLIP2 空間特徵上做潛空間動力學、徹底拿掉像素解碼器，幾何泛化強得多！
>
> 4. **AAA 行為樹（Colledanchise & Ögren, 2018）[[3]](#ref-zh-bt2018) + 形式化安全護盾（Alshiekh et al., 2018）[[2]](#ref-zh-shield2018)**：若 Day 1 就明確把離散 QTE 與安全紅線鎖給行為樹與護盾，可省去 60% 的雙系統拉鋸與 2.5h 撞牆除錯。
>
> 5. **OpenAI VPT 逆動力學模型 IDM（Baker et al., 2022）[[7]](#ref-zh-vpt2022)**：用既有 2 小時乾淨手把實錄訓一個雙向非因果 IDM，就能自動替幾十小時無標註 GTA 影片補上動作標籤，直接把稀缺長尾資料放大 10 倍。
>
> 6. **UI-TARS（2025）[[23]](#ref-zh-uitars2025) 接管靜態暫停與地圖選單**：暫停地圖與賣車選單完全容忍 1–2 秒延遲，本該直接外包給原生 GUI VLM 跑在 M4 Metal GPU，而不必手寫脆弱的模板腳本。
>
> 7. **因果混淆衛生（de Haan et al., 2019）[[5]](#ref-zh-causalconfusion2019)**：若一開始就禁止風險頭接觸動作歷史並做零點齊次動作殘差，絕不會踩到 V3.3 的放手滑行反轉與 Gate A 慣性吞噬。
>
> 8. **NVIDIA NitroGen（2026）[[26]](#ref-zh-nitrogen2026) 作為離線手把先驗教師**：雖不能直跑 M4 ANE，但在 V4.0 完全可當雲端微調教師蒸餾出強大的手把通用動作先驗，不必全從 ImageNet 從零學起。
>
> **Takeaway**: 一個驚人巧合：我們繞了一週彎路收斂出的最終架構（M4 邊緣感知 + 光流物理 TTC + 硬護盾 + 影子收割），幾乎與量產開源端到端自駕車 Comma OpenPilot [[22]](#ref-zh-openpilot2025) + 形式化 Safe RL Shielding 殊途同歸！

**表 4：系統架構橫向對照——我們的 V3.3 → V4.0 如何不期而遇地收斂至業界頂尖實戰藍圖**

| 子系統 | Comma OpenPilot (量產自駕) | DINO-WM / V-JEPA 2 (世界模型) | Safe RL Shielding + BT | 本專案 V3.3 → V4.0 |
|---|---|---|---|---|
| 邊緣即時感知 | 20 Hz 行動晶片 `supercombo` | 凍結 DINOv2/`V-JEPA` 特徵 | 模組化條件感測 | **5.445 ms Pure-ANE (0% GPU)**；V4 評估蒸餾凍結特徵 |
| 動態與風險預測 | 多視距路徑 + 前車 TTC | 無像素解碼潛空間動態 | — | **+1/+5/+10 顯式光流扭曲 + 11D 純物理外生風險** |
| 動作控制輸出 | 規劃幾何軌跡 + PID/MPC | MPC / CEM 潛空間規劃 | 階層式反應行為樹 | V3.3 單步 Shadow → **V4.0 H=4..8 ActionChunk + DPO** |
| 安全與離散任務 | 硬性確定性 `panda` 安全韌體 | N/A（實驗室手臂） | 形式化安全護盾（0% 違規） | **GF K6 硬動作遮罩（0% TriLeak）+ K1–K5 + Skill FSM** |
| 資料與目標引擎 | 車隊影子模式人工接管收割 | 百萬小時無標籤影片預訓練 | 護盾攔截回饋學習 | **$S_{15}$ 目標函數 + 4 級鑑識 + 6 分片 DAgger 收割** |

> **[Interactive Web Module: `literature_audit_matrix`]** — **互動文獻審計矩陣：29 篇 2011–2026 SOTA 研究在黑箱 PS5 的真實適用性**
> 直接由 research/literature_matrix.json 驅動：可依「早該直接套用 (10)」、「需改造適配 (10)」、「PS5 實機受阻 (9)」與四大領域篩選，並展開細讀每篇為何成功或失敗。

---

## 08. 人機協作復盤：Vic 的思維槓桿、AI 的工程發現與「下次做遊戲代理」實戰手冊 `Playbook & Reflections` (人機協作復盤與七日劇本)

*把這十天的昂貴學費濃縮成一份「如果明天重來，Day 0 到 Day 7 怎麼一槍打中靶心」的操作劇本*

> 回顧這場長達十天、橫跨 159 次程式碼提交與上百小時實機測試的人機協作，最值得留給未來開發者（與未來的我們自己）的資產，不只是某個 `.mlmodelc` 權重檔，而是「人類直覺與 AI 執行群該怎麼分工」以及「下一次絕對不該再踩的順序」。

### 人機分工的真正槓桿：Vic 做了什麼？AI Swarm 又發現了什麼？

**表 5：十日實戰中的人機互補分工圖譜（全部對應真實對話紀錄與提交歷史）**

| 工程維度 | 人類主導者（Vic）的不可替代槓桿 | AI Research Swarm 的不可替代槓桿 |
|---|---|---|
| 戰略急轉彎與止損 | 在 12/17 坦承拼裝失敗拍板自訓、12/24 瘦身 -74.1% Swift、12/25 終結混合拉鋸鎖定 100% SF 並叫停過早訓練 V4.0 | 快速將新方向落地成完整隔離管線（`models_v40.py`）、自動關停過擬合雲端主機（V3.2-MH Ep 06 止損） |
| 核心架構與目標設計 | 定義四層目標階層、發明 SF/GF 與 K6 階段硬遮罩、口述 $S_{15}$ 目標函數結構、反轉死機為 Active Survival SF 與 1Hz 活力曲線 | 將直覺形式化為抗作弊數學公式（切斷負負得正）、打造 24 節點熱載入 JS 引擎與 60Hz 0.05 ms 追蹤器 |
| 視覺與領域異常直覺 | 盯實機畫面抓出「把主角當障礙物」、鏡頭鏡像錯位、指出小地圖與 3D 融合方向，並提醒 Pay 'n' Spray 多店冷卻經濟學 | 量化 +88 ms 3D vs +243 ms 小地圖彈簧阻尼差與 57.24% 提早撞牆風險，解出複數三階矩 ±120° 箭頭消歧 |
| 底層法證與數值排雷 | 堅持「不要拿舊片交差、每個主張都要有時間戳影片證據」，守住玩家存檔槽位安全紅線 | 揪出 >41 dB 梯度爆炸、17.5–60× 雙放大、`ep=46` 3,346 假鍵、1.78× 假時鐘、MSE 模糊悖論、放手滑行捷徑與 34 支假 30FPS 幻燈片 |

> **🤖 [AI 開發過程發現 · AI Engineering Discovery · 2026-12-25] AI 開發過程中四件最值得分享給同行的「反直覺體悟」**
>
> 1. **指標說謊的隱蔽度超乎想像**：在我們身上接連發生過「51.60 dB 靠 Skip 掩蓋潛空間糊化」、「+10f MSE 靠變灰打贏 Copy-Last」、「JSON 寫著 `in_vehicle 25%` 畫面其實在運河游泳」、「MP4 標示 30 FPS 其實是 1 FPS 幻燈片」。**沒有像素級與影片級的視覺覆核，所有純數值儀表板都可能集體撒謊。**
>
> 2. **資料法證的投資報酬率遠高於堆算力**：花 USD 0 清洗 125K 舊資料的 V3.1，對真實轉向與油門誤差的改善幅度（-29.8% / -42.8%）遠勝盲目加大模型與拉長訓練。
>
> 3. **CoreML Pure-ANE 的甜蜜點極度真實**：把小巧規則的 ConvNeXt + 注意力算子鎖在 `CPU_AND_NE`，竟能以 4.4–5.4 ms、0% Metal GPU 碾壓自家 GPU 後端（11.74 ms），讓單台消費級 Mac 真正能一邊解碼 60 FPS 串流一邊跑神經控制。
>
> 4. **工程疊代速度決定研究天花板**：從 95K 行 Swift 瘦身至 24K 行並導入熱載入 JS FSM 後，每次「看失敗片 → 改邏輯 → 實機驗證」從數十分鐘壓到數十秒，直接讓最後 24 小時的進化密度勝過前 5 天。
>
> **Takeaway**: 把時間花在「讓系統誠實呈現失敗」與「縮短驗證迴圈」上，往往比直接改神經網路層數更快到達目標。

### 下次打造黑箱 AAA 遊戲代理：Day 0 → Day 7 黃金實戰劇本

結合十天血淚與 29 篇文獻紅隊審計，如果明天我們要從零開始攻略一款全新的黑箱主機或 PC AAA 遊戲，**絕對不要第一天就急著把雲端 VLM 接上方向盤，也不要急著從頭訓練神經網路**。請嚴格按照下方這套 8 天標準順序推進：

### Next-Time Game Agent Playbook（Day 0 → Day 7）

*每一天都有明確目標、必做清單、避坑紅線與建議工具鏈（對齊 related_work_audit.md §6）。*

- **Day 0 — 目標函數、雙軌 0%-HUD 錄影與 K1–K5 熔斷器先行（零 ML）**
  - *目標*: 在寫任何一行訓練程式碼前，先確保量測系統不會說謊、資料不會報廢、實機不會盲跑卡死。
  - *必做*: 定義防作弊客觀計分（如 $S_{15}$）；雙軌分離 0%-HUD fMP4 與除錯片；驗證主機 60 FPS 效能模式與唯一影格率（`>= 45 FPS`）；鎖上 K1–K5 熔斷器。
  - *避坑*: 在缺乏視覺覆核與卡死自動停機前跑長時間無人馬拉松，或把偵測框燒進唯一錄影檔。
  - *工具*: Native libchiaki, fMP4 Dual-Track, S15 Objective, K1–K5 Kill-Switches
- **Day 1 — 模組化行為樹 + 硬安全護盾 + 90 分鐘乾淨基準實錄**
  - *目標*: 把四種互斥控制域一次拆清，建立絕不誤觸安全紅線的工程骨架與標準化資料集。
  - *必做*: 用 Behavior Tree 管離散 QTE/脫困、用 GF K6 形式化安全護盾管動作白名單；以 USB-C DualSense 錄製 60–90 分鐘多場景乾淨示範並直接存為 LeRobot v3.0 Parquet 格式。
  - *避坑*: 試圖讓單一神經網路同時學會開鎖 QTE、點地圖與高速駕駛，或放任未校準策略與規則互搶控制權。
  - *工具*: Behavior Trees, GF K6 Shield, LeRobot v3.0, USB-C Passthrough
- **Day 2 — 凍結基礎特徵蒸餾（免 RGB 重建）+ VPT-IDM 資料倍增器**
  - *目標*: 跳過從頭學視覺與資料飢餓，直接站在凍結基礎視覺模型與雙向逆動力學的肩膀上。
  - *必做*: 以凍結 DINOv2/SigLIP2 空間特徵 + 單一統一深度/語義教師蒸餾至輕量邊緣編碼器（如 ConvNeXt-Pico），拿掉像素重建解碼器；用 90 分鐘實錄訓練雙向 VPT-IDM（目標 MAE < 0.05）自動標註大量無標籤遊戲影片。
  - *避坑*: 逼小型邊緣骨幹扛高 PSNR RGB 重建而餓死 3D 深度，或混用兩個詞表衝突的語義教師（如 Cityscapes + ADE20K）。
  - *工具*: DINOv2 / SigLIP2, DINO-WM Recipe, VPT Bidirectional IDM, Optional NitroGen Prior
- **Day 3 — ACT 動作區塊化策略 + 3 輪 15 分鐘 HG-DAgger 人工救車**
  - *目標*: 第三天就擁有平滑、不抖動且能抵抗協變數偏移（$O(\epsilon T^2) \to O(\epsilon T)$）的實機閉環駕駛。
  - *必做*: 在視覺潛空間上接 H = 8–16 ACT Action Chunking + Temporal Ensembling（或 2–4 步 Flow-Matching 頭）；執行 3 次 15 分鐘 HG-DAgger，由人類僅在快撞欄／卡柱前瞬間接管並自動高權重切片 `[t-3s, t+3s]`。
  - *避坑*: 退回單步動作回歸導致方向盤抖動與遇柱均值直撞，或一直補錄千篇一律的順暢直路。
  - *工具*: ACT Action Chunking, 2–4 Step Flow Matching, HG-DAgger Takeover
- **Day 4 — 顯式光流多步世界模型 + 免疫因果混淆的純外生風險頭**
  - *目標*: 在基礎駕駛可用後，補上能做安全前瞻與真實碰撞預警的物理世界模型。
  - *必做*: 以 +1/+5/+10 顯式光流扭曲取代像素 MSE；從第一行就強制純外生風險頭（`d(risk)/d(action) == 0`）、零點齊次動作光流殘差（$\Delta\mathbf{u}(a=0) \equiv 0$）與靜止零速錨點。
  - *避坑*: 把上一拍動作餵進風險頭（誘發放手滑行反轉），或單靠長步 MSE 指標選模型（踩進模糊悖論）。
  - *工具*: DIS Flow-Warp, 11D Exogenous PhysRisk, Zero-Homogeneous ΔFlow
- **Day 5 — 非同步 System-2（UI-TARS 靜態選單）+ Shadow 雙寫日誌**
  - *目標*: 把不需 60 Hz 的高層規劃與 2D 選單外包給專才 VLM，同時啟動自動飛輪日誌。
  - *必做*: 在 M4 Metal GPU 跑原生 GUI VLM（UI-TARS / Gemini）處理暫停地圖設點與商店選單（Pause-to-Plan）；全程開啟 Shadow Mode 記錄 `(obs, raw_pred, shield_safe_action, reason)`。
  - *避坑*: 用 60 Hz 主迴圈硬算 VLM 或替動態 2D 商店選單手寫大量脆弱座標規則。
  - *工具*: UI-TARS / VLM S2, Pause-to-Plan, Shadow Dual-Logger
- **Day 6 — policyWeight 解耦自動 SysID 包 + Offline RL / Action-DPO 蒸餾**
  - *目標*: 在不污染駕駛策略的前提下補齊橫向動作因果性，並把安全護盾知識蒸餾進神經策略。
  - *必做*: 錄製 15 分鐘寬路 S 型與煞車 SysID 包（標註 `policyWeight = 0` 專訓世界模型）；對收割的 HG-DAgger 與護盾攔截對跑 Offline RL（IQL / AWR）+ K6 Action-DPO。
  - *避坑*: 直接拿蛇行系統識別軌跡去訓模仿策略，或在沒有負優勢對比下期待 BC 自己戒掉誤按鍵。
  - *工具*: policyWeight=0 SysID, IQL / AWR, K6 Action-DPO
- **Day 7 — L0 → L1 → L2 → L3 四級驗證階梯與護盾漸進退役**
  - *目標*: 以事先鎖死的客觀門檻完成驗收，絕不事後移動龍門。
  - *必做*: 依序跑通 L0（FP16 誤差 <0.005、Pure-ANE <7 ms、反事實單測）→ L1（歷史黃金失敗片零回歸）→ L2（60s K1–K5 起飛閘門）→ L3（5m/15m/60m 長跑追蹤收益與護盾接管率下降）。
  - *避坑*: 只看離線驗證集分數就直接放上長跑，或拆除永久安全不變量 K1–K6。
  - *工具*: L0 Parity CI, L1 Golden Replay, L2 Pre-Flight, Shield Retirement KPI

---

## 關鍵術語與符號速查表

- **Apple Neural Engine（Pure-ANE / CPU_AND_NE）**: Apple Silicon 晶片內建的專用神經網路加速器。鎖定 `MLComputeUnits.cpuAndNeuralEngine` 可實現嚴格 0% Metal GPU 佔用，避免與 60 FPS Remote Play 解碼及本地 VLM 搶奪算力。
- **Latent World Model（潛在世界模型）** (`$W_{\theta}$`): 不直接從頭繪製高維 RGB 像素，而是在壓縮後的空間潛在網格 $\mathbf{z}_{\text{wm}} \in (-4, 4)^{64\times 18\times 32}$ 上結合歷史動作與意圖預測未來狀態的輕量級動力學模型。
- **Optical Flow-Warp（顯式光流扭曲）** (`$\operatorname{GridSample}(\mathbf{z}_t, \mathbf{G}+\mathbf{u})$`): 預測 2D 像素／潛空間位移場並以雙線性重採樣搬移當前狀態，取代容易退化成灰塊的直接 MSE 像素預測（破解 MSE 模糊悖論）。
- **11D Exogenous PhysRisk（純物理外生風險頭）** (`$f_{\text{phys11}}$`): 只接收引擎蓋三區深度與變化率(6D)、自車速度(2D)與三區光流逼近散度(3D)，完全切斷原始 RGB 紋理與歷史動作輸入，免疫因果混淆捷徑的碰撞預警頭。
- **Skill FSM（SF）與 Guard FSM（GF K2–K6）**: 以 JavaScriptCore 熱載入的階層式符號控制層：SF 負責執行尋車、開鎖、熱接、設 GPS 與走廊駕駛等微技能；GF 則於 60 Hz 層強制執行防卡死熔斷（K2–K5）與階段硬動作白名單遮罩（K6）。
- **S15 目標函數與 Live Vitality Sparkline** (`$S_{15},\; V(t)$`): Stage 4 導入的反作弊 15 分鐘綜合任務評分（結合有效遊玩率、里程碑平方速度加權、零信任影片驗證與逾 5 分鐘二次方死機懲罰）以及 1 Hz 即時活力曲線。
- **HG-DAgger（人類門控資料聚合）**: 由策略在前面執行、人類僅於偏離危險邊緣時瞬間接管救車，並高權重回收接管前後片段以根治模仿學習 $O(\epsilon T^2)$ 協變數偏移的互動式學習流程。
- **Action Chunking（ACT 動作區塊化）** (`$\mathbf{a}_{t:t+H}$`): 一次預測未來連續 $H$ 步動作序列並搭配時序加權集成，能大幅消除單步模仿學習的方向盤抖動與猶豫。

## 參考文獻（2011–2026 經查證）

1. <a id="ref-zh-dagger2011"></a>Ross, S., Gordon, G. J., & Bagnell, D. (2011). *A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning (DAgger)*. AISTATS 2011. [1011.0686](https://arxiv.org/abs/1011.0686) — *證明純離線模仿學習的 O(εT²) 誤差累積根因，解釋 Stage 2 實機馬拉松崩潰。*
2. <a id="ref-zh-shield2018"></a>Alshiekh, M., Bloem, R., Ehlers, R., Könighofer, B., Niekum, S., & Topcu, U. (2018). *Safe Reinforcement Learning via Shielding*. AAAI 2018. [1708.08611](https://arxiv.org/abs/1708.08611) — *GF K6 硬動作白名單遮罩、K1–K5 熔斷器與護盾攔截轉學習訊號之形式化理論基礎。*
3. <a id="ref-zh-bt2018"></a>Colledanchise, M., & Ögren, P. (2018). *Behavior Trees in Robotics and AI: An Introduction*. CRC Press / arXiv:1709.00084. [1709.00084](https://arxiv.org/abs/1709.00084) — *AAA 遊戲 AI 與機器人控制黃金標準，對應 Stage 3–4 階層式 Skill FSM 與呼叫圖。*
4. <a id="ref-zh-hgdagger2019"></a>Kelly, M., Sidrane, C., Driggs-Campbell, K., & Kochenderfer, M. J. (2019). *HG-DAgger: Interactive Imitation Learning with Human Experts*. ICRA 2019. [1810.02890](https://arxiv.org/abs/1810.02890) — *本審計排名第一的早該套用方法：善用既有 USB-C DualSense 接管只收割救車片段。*
5. <a id="ref-zh-causalconfusion2019"></a>de Haan, P., Jayaraman, D., & Levine, S. (2019). *Causal Confusion in Imitation Learning*. NeurIPS 2019. [1905.11979](https://arxiv.org/abs/1905.11979) — *精準診斷 V3.3 v33_run1 放手滑行撞車反轉與 Gate A 視覺慣性吞噬轉向因果性。*
6. <a id="ref-zh-iql2022"></a>Kostrikov, I., Nair, A., & Levine, S. (2022). *Offline Reinforcement Learning with Implicit Q-Learning (IQL)*. ICLR 2022. [2110.06169](https://arxiv.org/abs/2110.06169) — *無需危險線上探索即可從離線日誌與護盾攔截對穩定提升策略（Stage 4–5 Action-DPO/IQL）。*
7. <a id="ref-zh-vpt2022"></a>Baker, B., Akkaya, I., Zhokhov, P., Huizinga, J., Clune, J., et al. (OpenAI) (2022). *Video PreTraining (VPT): Learning to Act by Watching Unlabeled Online Videos*. NeurIPS 2022. [2206.11795](https://arxiv.org/abs/2206.11795) — *輕量非因果雙向 IDM 可自動標註大量無標籤 GTA 影片，破解稀缺事故資料飢餓。*
8. <a id="ref-zh-uniad2023"></a>Hu, Y., Yang, J., Chen, L., Li, K., et al. (2023). *Planning-Oriented Autonomous Driving (UniAD)*. CVPR 2023 Best Paper. [2212.10156](https://arxiv.org/abs/2212.10156) — *確立輔助感知頭應為避撞與規劃服務而非追求像素重建分數（對應 V3.0 → V3.3 轉向）。*
9. <a id="ref-zh-dreamerv32025"></a>Hafner, D., Pasukonis, J., Ba, J., & Lillicrap, T. (2025). *Mastering Diverse Control Domains through World Models (DreamerV3)*. Nature 2025 (arXiv 2023). [2301.04104](https://arxiv.org/abs/2301.04104) — *代表性線上模型強化學習，因 100M 步在單機 20Hz PS5 需 57.9 天而物理受阻。*
10. <a id="ref-zh-diffusionpolicy2023"></a>Chi, C., Feng, S., Du, Y., Xu, Z., Song, S., et al. (2023). *Diffusion Policy: Visuomotor Policy Learning via Action Diffusion*. RSS 2023. [2303.04137](https://arxiv.org/abs/2303.04137) — *解決障礙左右閃避多峰分佈均值直撞問題；2–4 步 Flow-Matching 頭適配 V4.0。*
11. <a id="ref-zh-act2023"></a>Zhao, T. Z., Kumar, V., Levine, S., & Finn, C. (2023). *Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware (ACT)*. RSS 2023. [2304.13705](https://arxiv.org/abs/2304.13705) — *Stage 1 曾整合但 V2–V3.3 誤棄的動作區塊化與時序集成，已正式回歸 V4.0。*
12. <a id="ref-zh-voyager2023"></a>Wang, G., Xie, Y., Jiang, Y., Fan, L., Anandkumar, A., et al. (2023). *Voyager: An Open-Ended Embodied Agent with Large Language Models*. TMLR 2024 (arXiv 2023). [2305.16291](https://arxiv.org/abs/2305.16291) — *依賴 Mineflayer 遊戲 API 無法直用於黑箱 PS5，但其可驗證 JS 技能庫直接呼應 Stage 3–4 Skill FSM。*
13. <a id="ref-zh-steve12023"></a>Lifshitz, S., Paster, K., Chan, H., Ba, J., & McIlraith, S. (2023). *STEVE-1: A Generative Model for Text-to-Behavior in Minecraft*. NeurIPS 2023. [2306.00937](https://arxiv.org/abs/2306.00937) — *透過視覺語言嵌入條件化策略，與我們 V2/V3 CLIP-512 意圖庫設計高度對應。*
14. <a id="ref-zh-genie2025"></a>Bruce, J., Dennis, M., Parker-Holder, J., et al. (Google DeepMind) (2025). *Genie: Generative Interactive Environments (Genie 1, 2 & Genie 3)*. ICML 2024 / DeepMind (2024–2025). [2402.15391](https://arxiv.org/abs/2402.15391) — *資料中心級互動世界模擬器（Genie 3 達 720p 24 FPS），無法作為單機 M4 控制器。*
15. <a id="ref-zh-cradle2024"></a>Tan, W., Zhang, W., Xu, X., Xia, H., Ding, Z., et al. (2024). *Cradle: Empowering Foundation Agents Towards General Computer Control*. ICML 2024. [2403.03186](https://arxiv.org/abs/2403.03186) — *雲端 LMM 在 RDR2 每步 2–19 秒延遲直接印證 Stage 1 雲端直控高速駕駛的物理不可行。*
16. <a id="ref-zh-sima2024"></a>SIMA Team, Google DeepMind (2024). *Scaling Instructable Agents Across Many Simulated Worlds (SIMA)*. arXiv:2404.10179. [2404.10179](https://arxiv.org/abs/2404.10179) — *驗證純像素＋語言指令跟隨於商業 3D 遊戲之可行性，但未開源且限於 ~10s 短技能。*
17. <a id="ref-zh-diamond2024"></a>Alonso, E., Jelley, A., Micheli, V., Fleuret, F., et al. (2024). *Diffusion for World Modeling: Visual Details Matter in Atari (DIAMOND)*. NeurIPS 2024 Spotlight. [2405.12399](https://arxiv.org/abs/2405.12399) — *RTX 3090 約 10 FPS 無法放入 M4 <7 ms 預算，但揭示了確定性 MSE 糊化根因。*
18. <a id="ref-zh-gamengen2024"></a>Valevski, D., Leviathan, Y., Arar, M., & Fruchter, S. (Google Research) (2024). *Diffusion Models Are Real-Time Game Engines (GameNGen)*. Google Research (arXiv:2408.14837). [2408.14837](https://arxiv.org/abs/2408.14837) — *單顆 Google TPU 即時生成 20+ FPS DOOM；歷史加噪技巧可借鏡穩定多步推演。*
19. <a id="ref-zh-pi02024"></a>Black, K., Brown, N., Driess, D., Finn, C., Levine, S., et al. (Physical Intelligence) (2024). *π₀: A Vision-Language-Action Flow Model for General Robot Control*. Physical Intelligence (arXiv:2410.24164). [2410.24164](https://arxiv.org/abs/2410.24164) — *慢速 3B VLM 搭配快速 300M Flow-Matching 動作專家解耦設計，數學上呼應我們的 S2 + S0 雙層分離。*
20. <a id="ref-zh-dinowm2024"></a>Zhou, G., Pan, H., LeCun, Y., & Pinto, L. (2024). *DINO-WM: World Models on Pre-trained Visual Features enable Zero-shot Planning*. ICML 2025 (arXiv Nov 2024). [2411.04983](https://arxiv.org/abs/2411.04983) — *最直擊 V3.0 痛點：零像素重建、直接在凍結 DINOv2 特徵空間預測動態以保護 3D 幾何容量。*
21. <a id="ref-zh-lerobot2024"></a>Cadene, R., Alibert, S., Soare, A., Wolf, T., et al. (Hugging Face) (2024). *LeRobot: State-of-the-Art Machine Learning for Real-World Robotics in PyTorch*. Hugging Face Open Source (2024–2026). [Link](https://github.com/huggingface/lerobot) — *Stage 1 採用的標準化 Parquet+MP4 資料格式與 ACT 框架，應延續其嚴格同步資料契約。*
22. <a id="ref-zh-openpilot2025"></a>Comma.ai Engineering Team (2025). *openpilot: Edge 20 Hz End-to-End Driving + Deterministic Safety Firmware (panda)*. Comma.ai Production Open Source. [Link](https://github.com/commaai/openpilot) — *最接近本專案最終收斂架構的工業量產系統：邊緣高頻多視距模型＋硬安全韌體＋影子接管收割。*
23. <a id="ref-zh-uitars2025"></a>Qin, Y., Ye, Y., Fang, J., Wang, H., et al. (ByteDance Seed) (2025). *UI-TARS: Pioneering Automated GUI Interaction with Native Agents*. ByteDance Seed (Jan 2025). [2501.12326](https://arxiv.org/abs/2501.12326) — *原生純截圖 GUI VLM，最適合於暫停期間接管 GTA 地圖設點與商店選單。*
24. <a id="ref-zh-vjepa22025"></a>Assran, M., Bardes, A., Garrido, Q., LeCun, Y., et al. (Meta FAIR) (2025). *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*. Meta FAIR (Jun 2025). [2506.09985](https://arxiv.org/abs/2506.09985) — *百萬小時影片自監督表徵搭配僅 62 小時動作微調零像素重建規劃器，為 V4.0 蒸餾提供理論藍圖。*
25. <a id="ref-zh-sima22025"></a>SIMA Team, Google DeepMind (2025). *SIMA 2: A Generalist Embodied Agent for Virtual Worlds*. Google DeepMind (Dec 2025). [2512.04797](https://arxiv.org/abs/2512.04797) — *Gemini 骨幹自主推理與自我獎勵強化學習，雖為封閉資料中心模型，但印證自我評分演進方向。*
26. <a id="ref-zh-nitrogen2026"></a>Magne, L., Awadalla, A., Wang, G., Fan, L., et al. (NVIDIA / Stanford / Caltech) (2026). *NitroGen: An Open Foundation Model for Generalist Gaming Agents*. CVPR Oral (Jan 2026). [2601.02427](https://arxiv.org/abs/2601.02427) — *40,000 小時跨千款遊戲開源 493M 手把 VLA；不能直跑 M4 ANE，但為 V4.0 最佳離線手把先驗教師。*

## 致謝與引用方式

本互動研究論文由 Vic Hsu（@vicnobody）與 AI Research Swarm 共同撰寫與交叉查核。全篇所有延遲、模型參數量、消融實驗、Epoch 01–12 衝刺計分與 36 項精選 Google Drive 實機影音證據，皆取自 2026 年 12 月 16 日至 25 日之真實開發紀錄與公開文獻查證，不含任何虛構數值。

```bibtex
@techreport{hsu2026gta6ps5agent,
  title={Building a Real-Time Black-Box PS5 GTA VI Agent: From Model Stitching and Latent World Models to Objective-Function-First Data Engines},
  author={Hsu, Vic and AI Research Swarm},
  year={2026},
  month={dec},
  note={Interactive Bilingual Technical Report (Dec 16--25, 2026 Sprint Chronicle \& SOTA Literature Audit)}
}
```


---

<a id="english-academic-edition"></a>

# Building a Real-Time Black-Box PS5 GTA VI Agent: From Model Stitching and Latent World Models to Objective-Function-First Data Engines

*Directed by Vic Hsu's (@vicnobody) human intuition, physical debugging instincts, and strategic pivots with an AI Research Swarm on single-machine Apple M4 hardware—plus an honest 2011–2026 red-team literature audit*

- **Authors**: **Vic Hsu** (Project Lead, Systems Architect & Human Co-Author) · **AI Research Swarm** (World Model Implementation, Forensic Data Audits & Closed-Loop Experiments)
- **Published**: 2026-12-25 | **Span**: Dec 16 – Dec 25, 2026 (10 Days · 159 Commits · 5 Stages)
- **Keywords**: Black-Box Game Agent, Latent World Model, PS5 Remote Play, Apple M4 Pure-ANE, Optical Flow-Warp, Exogenous Physics Risk, Skill FSM & K6 Action Masks, Objective-Function-First, HG-DAgger

> **TL;DR**: This is a human-directed systems research chronicle: Vic Hsu (@vicnobody) drove the problem framing, real-world physical intuition, quality bar, debugging instincts, and every strategic pivot, while the AI Research Swarm provided high-velocity implementation, forensic data scripts, and ablation sweeps. Across 10 days and five stages on a single Apple Mac mini M4 controlling GTA VI over black-box PS5 Remote Play (zero RAM/API, unstoppable 1× clock): Stage 1 wrapped native `libchiaki` at Vic's direction and falsified stitched cloud/local VLMs (1,469–2,693 ms P50) before Vic called a clean reset; Stage 2 followed Vic's DualSense recording pivot to train a custom 7.752M ConvNeXt-Femto + latent world model for USD 8.1 hitting 4.867 ms Pure-ANE (205.5 FPS, 0% Metal GPU), while dissecting noisy labels and a 2.5-hour live marathon; Stage 3 paired USD 0 125K forensic cleaning (4.423 ms), +1/+5/+10 explicit Optical Flow-Warp, and 11D exogenous PhysRisk (lifting unseen crash AUC_hard from 0.3611 to 0.7226) with Vic's -74.1% Swift slim-down, Skill FSM, and GF K6 hard action masks (0.00% bailout leak); Stage 4 paused blind model churn at Vic's insistence, deploying his S15 anti-cheat objective, 1 Hz Vitality Sparkline, and 12-Epoch F1 pit-stop DAgger engine (94 clips, 14 100% 0%-HUD gold clips, 8,969-frame V4.0 shard); and Stage 5 pairs a living V4.0 roadmap with a candid 29-paper SOTA red-team audit.

## Abstract

Building a real-time autonomous agent capable of locating vehicles on foot, completing millisecond-accurate lockpick and hotwire QTEs, setting GPS waypoints, and driving safely through dense traffic inside a modern AAA console title (GTA VI on PlayStation 5) is fundamentally harder than standard game-AI benchmarks. Unlike fast-forwardable Atari simulators or Minecraft suites exposing rich RAM and pathfinding APIs [[12]](#ref-en-voyager2023) [[9]](#ref-en-dreamerv32025), a retail PS5 accessed over Remote Play provides only compressed H.264 pixels and 19-DoF gamepad actuation against an unstoppable $1\times$ wall-clock on a single consumer Apple Mac mini M4.

Written in an interactive Distill.pub format, this technical paper chronicles our unvarnished 10-day journey (Dec 16–25, 2026) while making the **true human-AI division of labor unmistakable**—tracing which breakthroughs came directly from Vic Hsu's human intuition and architectural decisions versus what the AI swarm uncovered during rapid execution and forensic sweeps: (1) **Stage 1 Model Stitching** (`PS5GeminiAgent`), where cloud VLMs (P50 1,469–2,693 ms) and stitched local models (`d1-omni-600M` P50 2,516 ms, LeRobot ACT 147 ms) hit dual latency and Metal GPU contention walls; (2) **Stage 2 Custom World Model V2** (V2.0 → V2.2-Final), achieving 4.867 ms P50 (205.5 FPS, 0% Metal GPU) on Apple M4 Pure-ANE for USD 8.1 in cloud compute while illuminating how multi-task geometry overcame noisy labels yet failed a 2.5-hour live marathon; (3) **Stage 3 Scaling & Hardening V3 + Skill FSM** (V3.0 → V3.3), combining USD 0 125K forensic cleaning (4.423 ms), $+1/+5/+10$ explicit Optical Flow-Warp beating the MSE Blur Paradox, an **11D Exogenous Pure-Physics Risk Head** overcoming the coasting-crash shortcut (unseen `ep=48` `AUC_hard` 0.3611 → 0.7226; T-bone 0.9733), and a hot-reloadable hierarchical Skill FSM + GF K6 hard action masks (-74.1% Swift code, 0.00% `TriLeak`); (4) **Stage 4 Objective-Function-First**, pausing blind model churn to build Vic's anti-hacking $S_{15}$ objective, 1 Hz Vitality Sparkline $V(t)$, and a 12-Epoch F1 pit-stop DAgger data engine; and (5) **Stage 5 V4.0 Living Roadmap** alongside a candid red-team audit against 29 verified papers (2011–2026) separating missed off-the-shelf shortcuts from methods physically blocked on PS5.

## Watch the 15-Minute Deep-Dive: Two-Voice Technical Dialogue × 1080p Motion Graphics × Live PS5 Footage (15:21)

*A Mandarin (zh-TW) broadcast-style technical conversation with animated architecture diagrams and real GTA VI PS5 captures—tracing all five stages, Vic's human turning points, and our 29-paper SOTA red-team audit.*

- **Watch Online (Google Drive 1080p Public Stream)**: [GTA6_Agent_15min_DeepDive_ZH.mp4 (15:21 · 1920×1080)](https://drive.google.com/file/d/1J28qV5NfbN5QmLTy0hpZjcx58VHBSWvy/view) (`vid_explainer_15min_zh`)
- **Format**: Two-Male-Voice Technical Dialogue (zh-TW) · 1080p Motion Graphics + Gameplay + Subtitles

| Time | Chapter | Highlights |
|---|---|---|
| `00:00–01:06` | **Cold Open: 2.7s Cloud Crash vs. 4.4 ms Pure-ANE** 👤 | Opening contrast framing this 10-day sprint as a human-directed architecture journey led by Vic Hsu. |
| `01:07–02:25` | **Why Black-Box PS5 Is 10× Harder: The 6 Structural Walls** | Unstoppable 1× clock, zero RAM/API, 3D camera coupling, hybrid analog/QTE/menu topology, irreversible penalties, and M4 budgets. |
| `02:26–03:57` | **Stage 1 Model Stitching Wall & Vic's Decisive Pivot** 👤 | From wrapping native libchiaki to falsifying cloud/MLX/ACT stitching—and Vic pivoting to DualSense world-model capture. |
| `03:58–06:12` | **Stage 2 Vision Encoder ↔ World Model & Label Contamination** | Intuitive breakdown of ConvNeXt-Femto dual latents, CLIP-512 intents, USD 8.1 / 4.87 ms Pure-ANE, and the 2.5h marathon wake-up call. |
| `06:13–08:57` | **Stage 3 Flow-Warp, 11D Exogenous Risk & Skill FSM** 👤 | 125K forensic cleaning, the MSE Blur Paradox, the 53/53 coasting-crash shortcut, plus Vic's K6 hard masks & minimap-3D fusion. |
| `08:58–11:02` | **Stage 4 Pausing Model Churn: S15 Objective & 12Hr Sprint** 👤 | How the 17:26 overpass pin triggered Vic's 100% SF takeover, anti-cheat S15 formula, 1 Hz Vitality Sparkline, and V4.0 data engine. |
| `11:03–12:55` | **Honest Red-Team SOTA Audit: Did We Reinvent the Wheel?** | Grilling 29 verified 2011–2026 papers: what truly breaks on black-box PS5 versus 8 ready-made shortcuts we should have used earlier. |
| `12:56–14:18` | **Human–AI Co-Design & the Day 0 → Day 7 Playbook** 👤 | Where Vic's human judgment rescued AI blind spots, distilled into a reusable next-time game-agent sequence. |
| `14:19–15:21` | **Stage 5 V4.0 CausalFlow Blueprint & Interactive Paper Tour** | Previewing zero-at-zero action-causal flow decomposition, H=4 ActionChunk, 60 Hz Performance Mode, and the living roadmap. |

## AI Didn't Think of This Alone: 10 Pivotal Decisions Driven Directly by Vic Hsu

*Clarifying the real division of labor—every strategic brake, physical debugging catch, and anti-cheat rule originated from human engineering judgment*

AI-assisted research reports often create the false impression that the AI swarm conceived the architecture autonomously. The ground-truth git and transcript record tells the opposite story: across 10 days and 159 commits, AI excelled at rapid implementation, forensic scripts, and ablation sweeps—yet repeatedly fell into proxy-metric illusions, code bloat, and tunnel-vision tuning. Every decisive escape came from Vic Hsu watching live PS5 feel and redirecting the system.

- **Vic Hsu (Human Lead) — Problem Framing, Physical Intuition & Quality Bar**: Strategic pivots & hard brakes: called the Day-2 stitching dead end, cut 74.1% Swift bloat, locked 100% SF takeover, and halted premature V4.0 GPU training；First-hand physical & gameplay intuition: explained analog lockpicking physics, spotted protagonist self-detection & camera mirroring, flagged multi-shop cooldown economics；System abstraction & accountability: invented SF/GF and per-stage K6 masks, dictated the S15 objective structure, enforced save-slot red lines and video-backed proof
- **AI Research Swarm (Execution Leverage) — Velocity, Forensics & Automation**: High-speed engineering: shipped native libchiaki C-bridge, PyTorch/CoreML world models, and hot-reload JavaScriptCore FSM in hours；Deep numerical & data forensics: exposed >41 dB gradient explosion, 9 poisoning bugs across 125K frames, the MSE Blur Paradox, and the 53/53 coasting-crash shortcut；Continuous closed-loop ops: ran 12 F1 pit-stop epochs, 4-tier pixel video forensics, 29-paper bibliography verification, and Drive sharding

| Stage | Date | Vic's Decision | AI Blind Spot | Vic's Human Insight | Verified Outcome |
|---|---|---|---|---|---|
| Stage 1 | 2026-12-16 | **Scrapping Window Scraping for Native Swift libchiaki & 4-Tier Goal Hierarchy** | Initial plan relied on external chiaki-ng ScreenCaptureKit window scraping plus CGEvent keyboard presses, causing lag, focus theft, and zero analog stick fidelity. | Directed a native Swift libchiaki wrapper on Night 1, defined the 4-tier goal hierarchy (Long-Term > Short-Term > Ultra-Short > Actions), and articulated GTA VI's analog lockpick physics. *"That's too slow—can we write our own Swift wrapper embedding chiaki directly?"* | Created the zero-copy 60 FPS VideoToolbox + 19-DoF DualSense substrate powering every capture and experiment across all 10 days. |
| Stage 1 → 2 | 2026-12-17 | **Calling the Stitching Dead End & Launching Physical DualSense Recording** | AI kept tuning 1.5–2.7s cloud/MLX VLMs and a 3-episode ACT server while stateless Jev choice prompts lacked any temporal wall-collision memory. | Diagnosed Jev's stateless blindness firsthand, refused sunk-cost patching, and demanded a < 50 ms local brain trained from physical USB-C DualSense demonstrations. *"I feel this turned out terrible—it feels like a dead end... Can I plug in my controller to record frames and actions so the agent can train?"* | Launched PS5AIStudio and custom World Model V2—compressing latency 270–609× to 4.867 ms Pure-ANE for just USD 8.1 in cloud compute. |
| Stage 2 → 3 | 2026-12-23–24 | **Banning Stale Clips & Enforcing Video-Backed Proof + Save-Slot Red Lines** | Hardware liveness (healthy FPS, 51.6 dB offline Recon) masked a 2.5h marathon with 0 road cruises and 203,670 HUD-burned frames; later reports occasionally cited stale clips. | Instituted 10-second step-mode trials, mandatory timestamped before/after video proofs, and hard user save-slot protection (locking Slot 1 and Slots 7–13; dedicating Slots 2–6 to AI). *"Stop showing me an hour-old clip... why don't you record video and inspect it yourself?"* | Eliminated blind-run illusions and locked Stage 4 gold training clips at 100% 0%-HUD compliance with zero save corruption. |
| Stage 3 | 2026-12-24 | **Cutting 74.1% Swift Code Bloat & Going Headless Menu-Bar** | Five days of AI feature accumulation bloated Swift to 83 files / 95,368 lines with duplicate web servers and slow multi-minute Xcode builds. | Challenged redundant web ports, demanded an architecture SVG before coding, switched to a headless menu-bar daemon, and approved archiving legacy CV/BEV/Gemini engines. *"Stop opening the heavy app window from now on—it wastes too much CPU."* | Slimmed Swift to 24 files / 24,711 lines (-74.1%), doubled build speed, and enabled zero-recompile JavaScriptCore FSM hot-reloading. |
| Stage 3 | 2026-12-25 | **Spotting Protagonist Self-Detection & Directing Minimap + 3D Depth Fusion** | Offline scalar metrics missed that the 3rd-person protagonist occluded center depth and ignored timing skew between radar rotation and 3D camera yaw. | Caught avatar self-detection and camera mirroring on live overlays, designed clean depth-opacity visualization, and directed fusing minimap arrow + GPS + 3D depth. *"It keeps treating the protagonist as an obstacle ahead... when facing the camera, steering left means masking right."* | Triggered our Minimap-3D Sync study—measuring +235.6 ms radar damping lag and 57.24% premature wall-steer risk to build 3-in-1 corridor driving. |
| Stage 3 | 2026-12-24–25 | **Co-Designing SF / GF Separation, Per-Stage K6 Action Masks & Call Graph** | Neural outputs kept leaking fatal mid-drive Triangle bailouts while continuous full-frame OCR burned CPU with no sliding causal debug window. | Named the Skill FSM (SF) vs. Guard FSM (GF) split, invented 60 Hz stage-locked K6 whitelists, killed continuous OCR, and requested a 30s sliding window + editable Call Graph. *"When the triangle prompt appears, only triangle is allowed; when driving, only R2/L2 and left stick—constrain every stage strictly."* | Shipped the 24-node / 17-SF / 5-GF / 9-K6-mask Call Graph, locking mid-drive bailout (TriLeak) at 0.0 seconds across all 12 Sprint epochs. |
| Stage 4 | 2026-12-25 | **Architecting the Exclusive PS5 Lease Broker & Order-Independent Menu Atlas** | Concurrent agents fought over single-console PS5 control, while hardcoded menu step counts broke whenever icons reordered. | Designed a single-PS5 lease broker to maximize console utilization alongside parallel offline QA, plus an order-independent icon/text menu matcher without brittle native OCR. *"Make agents register for the PS5 in a queue while others analyze clips offline so nobody thrashes the console."* | Shipped ps5_lease_broker.py and navigate_menu_atlas, enabling zero-conflict 12-hour multi-agent relay runs. |
| Stage 4 | 2026-12-25 | **Ending Hybrid Policy Tug-of-War: Locking 100% SF Takeover** | AI kept tuning neural takeover confidence (0.80) while V3.3's policy head actively fought corridor rules—culminating in the 17:26 overpass pillar lockup 484 ft from Pay 'n' Spray. | Called an immediate halt to hybrid tug-of-war, pinned 100% SF control (re-scoping V3.3 to 60 Hz pure sensor + Shadow evaluator), and insisted we document why over-trusting neural policies failed. *"Isn't 100% SF takeover cleaner right now?"* | Ended two-system conflict and began cleanly dual-logging s0_raw_pred vs final_safe_action pairs for K6 Action-DPO. |
| Stage 4 | 2026-12-25 | **Inventing the S15 Objective, Active Survival SF & 1 Hz Vitality Sparkline** | Without an ungameable run objective, loose counters inflated repeated door grabs into fake streaks while busts and water traps were treated purely as wasted time. | Dictated S15's exact structure (active uptime, inverse-square milestone speed, bugs found × fixed, (5 - dead time) with arrest = death), flipped traps into Active Survival SF, and specified a 1 Hz CPU-style EMA Vitality Sparkline. *"Look on the bright side—every bad trap is something you can learn how to escape."* | Caught Ep 01 reward hacking immediately, enforced Strict Anti-Cheat from Ep 06, and drove the rebound from Ep 08–09 lows to Ep 12's 4,904 peak (0.0s dead-wall). |
| Stage 4 → 5 | 2026-12-25 | **Pulling the Brake on Premature V4.0 Training & Catching Shop Cooldowns** | As soon as the first shard packed, AI leaned toward launching GCP V4.0 training immediately and assumed repeated sales could always route to the nearest Pay 'n' Spray. | Halted premature GPU spend, instituted the 10-min run / 5-min F1 pit-stop 12-Hour Sprint with Drive-offload SSD discipline, and spotted single-shop Pay 'n' Spray sell cooldown economics. *"Feels too early to train—wait until the loop is smooth and every clip is verified."* | Avoided wasting cloud runs on 0-sell / 30 Hz data, harvested 14 clean 0%-HUD gold clips + 8,969-frame Drive shard, and grounded V4.0's +60,000-frame graduation gates. |

## Ten Days, Five Architectural Stages at a Glance

*Every strategic pivot was forced by live telemetry, forensic video evidence, and hard physical constraints—never guesswork.*

| Stage | Focus | Headline | Metric Highlight |
|---|---|---|---|
| Stage 1 · Dec 16–17 | Model Stitching | **Cloud Too Slow, Local Too Contended—Stitched VLMs Cannot Drive Real-Time** — After wrapping native libchiaki for 60 FPS streaming, benchmarks of Cloud Gemini (1,469–2,693 ms), local d1-omni-600M (2,516 ms), and 3-episode LeRobot ACT (147 ms) proved real-time driving requires a unified edge brain. | `P50 1,469–2,693 ms · 34,712 telemetry rows` |
| Stage 2 · Dec 18–23 | World Model V2 | **7.752M ConvNeXt-Femto + Latent Dynamics Hit 4.87 ms Pure-ANE Despite Noisy Labels** — Trained on 97K frames for USD 8.1 on GCP L4, V2.2-Final ran at 205.5 FPS with 0% Metal GPU contention—yet a 2.5-hour live marathon (203,670 frames, 0 road cruises) exposed the brutal offline-to-online gap. | `4.867 ms Pure-ANE · Recon 51.6 dB · USD 8.1` |
| Stage 3 · Dec 23–25 | V3.0–V3.3 + Skill FSM | **125K Forensic Clean, +1/+5/+10 Flow-Warp, 11D PhysRisk & Hierarchical Skill FSM** — USD 0 forensic cleaning fixed 9 poisoning bugs (V3.1 4.423 ms); V3.3 explicit Flow-Warp defeated the MSE Blur Paradox while 11D exogenous PhysRisk doubled unseen crash AUC_hard (0.36→0.72), backed by a -74.1% Swift slim-down and hot-reload JS Skill FSM. | `ep48 AUC 0.36→0.72 · Swift -74.1% · 0% TriLeak` |
| Stage 4 · Dec 25 | Objective-First | **Pausing Model Churn: 100% SF Takeover, S15 Scoring & 12Hr DAgger Data Engine** — Ended hybrid policy tug-of-war (17:26 overpass pillar pin), deployed S15 anti-cheat scoring + 1 Hz Vitality Sparkline across 12 live epochs, caught 34 fake-30FPS slideshows & PS5 30Hz Fidelity mode, and packed an 8,969-frame (3.97 GB) V4.0 shard. | `12 Epochs · 14 Gold Clips · 24 Steals · 0 Sells` |
| Stage 5 · Living Plan | V4.0 & SOTA Audit | **CausalFlow Decomposition, ActionChunk & Exportable Living Roadmap** — Isolated models_v40.py zero-at-zero action-flow decomposition and two-phase frozen training targeting +60,000 high-signal frames—paired with our 29-paper SOTA red-team audit and Day 0–7 Playbook. | `Target <6.0 ms · Gate A >1.5 px · Exportable JSON` |

---

## 01. Why Black-Box PS5 AAA Game Agents Are Brutally Hard `Problem Formulation` (Core Difficulty)

*Six structural walls when you have no simulator fast-forward, no RAM API, no fixed camera rig, and no pause button*

> Most intuition about game AI is anchored on Atari DQN, AlphaStar, or Minecraft Voyager. Controlling GTA VI over PS5 Remote Play sits at the punishing intersection of real-world autonomous driving, desktop GUI automation, and embedded real-time robotics—stripped of every shortcut each individual field relies on.

Formally, our agent operates in a **Black-Box Real-Time Partially Observable Markov Decision Process (POMDP)**. At time $t$, the sole observation available from a retail PlayStation 5 is a lossy H.264-compressed RGB stream $\mathbf{o}_t \in \mathbb{R}^{H \times W \times 3}$ decoded via local LAN `libchiaki`, and the sole actuation channel is a 19-DoF DualSense controller vector $\mathbf{a}_t$ (analog sticks LX, LY, RX, RY, analog triggers R2, L2, and discrete buttons). There is zero RAM inspection, zero engine coordinate or velocity API, zero programmatic `env.reset()`, and zero ability to pause game physics during inference [[16]](#ref-en-sima2024) [[15]](#ref-en-cradle2024).

> *Note 1.1*: Even over local gigabit LAN with native `libchiaki` and `VideoToolbox` zero-copy decoding, `MINIMAP_3D_SYNC_REPORT.md` measured +87.97 ms peak (median +135.0 ms) transport-plus-engine lag between DualSense input and 3D visual yaw.

**Eq. (1)**:

$$
\Delta d_{\text{blind}} = v \cdot \tau_{\text{total}}, \qquad T_{\text{RL}} = \frac{N_{\text{steps}}}{f_{\text{ctrl}} \cdot 86{,}400}
$$

*Two unforgiving physical laws of black-box console control: the left governs why slow VLMs crash in urban driving; the right governs why online RL from scratch cannot run on a single retail PS5.*

- `$\Delta d_{\text{blind}}$`: Distance traveled completely blind while waiting for a control decision. At $v = 72\text{ km/h}$ ($20\text{ m/s}$), a $1.5\text{–}2.7\text{ s}$ cloud VLM round-trip means $30\text{–}54\text{ m}$ of blind travel.
- `$\tau_{\text{total}}$`: End-to-end closed-loop latency (frame capture + neural inference + network + console rendering).
- `$T_{\text{RL}}$`: Wall-clock days required for $N_{\text{steps}}$ of online RL at $1\times$ real-time. At $f_{\text{ctrl}} = 20\text{ Hz}$, DreamerV3's $10^8$ steps demand $57.9$ continuous days without resets [[9]](#ref-en-dreamerv32025).

**Table 1: Structural Difficulty Matrix Comparing Black-Box PS5 GTA VI Against Standard AI Benchmarks (Source: related_work_audit.md)**

| Dimension | Atari / ALE | Minecraft (Voyager) | CARLA / OpenPilot | OSWorld Desktop GUI | Black-Box PS5 GTA VI (Ours) |
|---|---|---|---|---|---|
| Simulation Clock | Accelerated $1{,}000\times$, pausable | Accelerated or forgiving tick | Accelerated sim / 20 Hz car | Turn-based static screens | **Strict $1\times$ wall-clock (30/60 Hz), unstoppable** |
| Internal State / API | Optional RAM / clean 2D sprites | Full JS API (coords, HP, items) | CAN bus speed, GPS, HD map | DOM / accessibility / pixels | **0% RAM/API — 100% H.264 pixels only** |
| Camera & Observability | Fixed 2D top-down/side | 1st-person mouse camera | Fixed calibrated vehicle rig | Static 2D viewport | **Dynamic 3rd-person auto-centering + night/water** |
| Action Topology | 4–18 discrete buttons | Discrete + high-level JS macros | Smooth 2D continuous control | Discrete click/type | **6-axis analog sticks + precision QTEs + menus** |
| Reset & Failure Cost | Instant `env.reset()` ($<1\text{ ms}$) | Scriptable respawn | Instant sim / safety driver | VM snapshot (~5s) | **Irreversible busts/death/save-slot risk; no reset** |
| Compute Budget | 1 CPU / GPU | Cloud GPT-4 API (seconds OK) | Dedicated automotive SoC/GPU | Cloud VLM (2–15s OK) | **Single Apple M4: Chiaki + VLM + $<7\text{ ms}$ ANE** |

**The Six Structural Walls Governing Our 10-Day Engineering Arc**

1. **Wall 1: Strict 1× Real-Time Clock & Blind-Travel Kinematics** `[Wall 1]`: Online RL at $20\text{ Hz}$ takes $5.8$ continuous days for $10\text{M}$ steps and $57.9$ days for $100\text{M}$ steps. Simultaneously, high-speed driving cannot tolerate $>100\text{ ms}$ latency ($60\text{ km/h} \times 2.0\text{ s} = 33.3\text{ m}$ blind travel).
2. **Wall 2: Zero-RAM / Zero-API Compressed Pixel Black-Box** `[Wall 2]`: The agent receives no speedometer, no ignition flag, no driver-vs-passenger indicator, no collision flag, and no render-rate signal—even GTA VI running in 30 FPS Fidelity Mode inside a 60 Hz stream had to be caught via pixel forensics.
3. **Wall 3: Extreme Partial Observability & Non-Stationary 3D Camera Coupling** `[Wall 3]`: GTA's third-person camera mixes right-stick input with hidden game-engine auto-centering, drifting $20^{\circ}\text{–}45^{\circ}$ in $5\text{–}8\text{ s}$ open-loop; dark overpasses flicker vehicle state classifiers to `on_foot`, and passing traffic spoofs optical-flow speedometers.
4. **Wall 4: Four Incompatible Control Regimes in One Mission** `[Wall 4]`: A single 'Steal & Sell Car' loop chains pedestrian visual servoing, millisecond-accurate lockpick/hotwire QTEs, dynamic pause-map cursor navigation, and 60 Hz continuous analog collision avoidance—breaking every monolithic policy class.
5. **Wall 5: Asymmetric Irreversible Penalties & Save-Slot Safety** `[Wall 5]`: A $0.1\text{ s}$ accidental △ press (`TriLeak`) bails out at highway speed; idling $90\text{ s}$ ends in police arrest (`Busted`); canals trap the player; and accidental menu clicks on 'Save Game' risk permanently overwriting user save slots.
6. **Wall 6: Single-Machine Apple M4 Compute & Memory Contention** `[Wall 6]`: One Mac mini M4 must simultaneously sustain 60 FPS `libchiaki` VideoToolbox decoding, clean 0%-HUD fMP4 recording, Metal GPU capacity for local System-2 VLM planning, and a **$< 7\text{ ms}$ Pure-ANE (`CPU_AND_NE`, strictly 0% Metal GPU)** motor control loop.

---

## 02. Stage 1: Model Stitching (PS5GeminiAgent) — Trapped Between Cloud Latency and Local Contention `Stage 1 · Model Stitching` (Dec 16–17, 2026)

*48 hours and 34,712 live telemetry rows empirically falsifying off-the-shelf VLM stitching for real-time driving*

> We started with the most direct hypothesis: stream PS5 frames into cloud Gemini and local open-source perception/action models. Within 48 hours, hard latency and GPU contention numbers disproved stitched architectures—while giving us a rock-solid 60 FPS native `libchiaki` foundation.

### From Window Scraping to Native libchiaki on Day 1

The initial blueprint (`ps5_gemini_agent_plan.md`, Dec 16 evening) proposed capturing the external `chiaki-ng` window via macOS `ScreenCaptureKit`, posting 720p JPEGs to `gemini-2.5-flash` for JSON actions, and injecting keyboard events with `CGEvent`. Immediate testing revealed focus-stealing, heavy capture overhead, and zero analog stick/trigger fidelity. That same evening, we built a C bridge (`chiaki_bridge.c`) embedding `libchiaki` directly inside a native Swift app with zero-copy `VideoToolbox` 60 FPS H.264 decoding and full 19-DoF DualSense actuation.

> *Note 2.1*: Vic simultaneously contributed a spoiler-free GTA VI mechanics guide and a 10-module gameplay skill pack (map regions, laundering, Slim Jim/Key Cloner trackers, Pay 'n' Spray, wanted stars, and races) to ground early VLM reasoning.

> **👤 [Human Turning Point · Vic's Decision · 2026-12-16] Human Turning Point #1: Wrapping Native libchiaki & Defining the 4-Tier Goal Hierarchy**
>
> Rejecting laggy external window capture, Vic asked on Night 1: *'That's too slow—can we write our own Swift wrapper embedding chiaki directly?'* That architectural call established the zero-copy 60 FPS capture and telemetry substrate that carried all 10 days.
>
> The same evening, Vic formalized our multi-timescale control hierarchy—**Long-Term Goal > Short-Term Goal (User) > Ultra-Short-Term (Agent) > Immediate Actions** (forbidding micro-reactions from violating short-term intent)—and manually articulated GTA VI's analog lockpicking physics (*'hold when red glows, sweep the circle otherwise, never release stick pressure'*).
>
> **Takeaway**: Consolidating streaming and 19-DoF actuation into one native process—and establishing timescale separation early—unlocked rapid empirical iteration.

### Empirical Latency & Contention Breakdown Across 34,712 Telemetry Events

Over the 60 FPS native stream, `PS5GeminiAgent` stitched together cloud VLMs (`gemini-3.5-flash-lite`, `gemini-2.5-flash` / Jev choice planner), a local Apple M4 MLX 4-bit VLM (`local-d1-omni-600m`, 492.4 MB), separate CoreML vision heads (DepthAnythingV2-Small 49.88 MB + YOLO11n 5.49 MB + Vision OCR), a PyTorch MPS HuggingFace LeRobot ACT policy server (`local-act-30hz`, 1,238.2 MB, trained on 3 episodes / 867 frames) [[11]](#ref-en-act2023) [[21]](#ref-en-lerobot2024), and a pure-CPU HSV-PID fast loop. Table 2 summarizes exact SQLite telemetry from `PS5GeminiAgent/telemetry.sqlite`.

> *Note 2.2*: Unlike CRADLE [[15]](#ref-en-cradle2024) in Red Dead Redemption 2 (2–19 s/step GPT-4V surviving via pauses and slow macros), real-time GTA urban driving cannot pause out cloud latency.

**Table 2: Stage 1 Stitched-Model Latency & Failure Breakdown (Source: PS5GeminiAgent/telemetry.sqlite, 29 sessions / 34,712 events, contrasted with Stage 2–3 Pure-ANE)**

| Model / Module | Backend & Footprint | Calls | Error Rate | P50 Latency | P95 Latency | Effective Hz | Observed Bottleneck / Failure Mode |
|---|---|---|---|---|---|---|---|
| `gemini-3.5-flash-lite` (Meta Planner) | Cloud REST API | 638 | 36.7% (356 HTTP 400) | **2,693 ms** | 3,558 ms | 0.37 Hz | ~60 m blind travel at 80 km/h |
| `local-d1-omni-600m` (MLX) | M4 Metal GPU (492.4 MB) | 497 | 34.3% (198 conn / 56 timeout) | **2,516 ms** | 3,470 ms | 0.40 Hz | As slow as cloud; starved stream down to 20–30 FPS |
| Cloud VLM Slow Vision (Gemini/Jev) | Cloud REST API (960px) | 1,737 | 1.1% | **1,469 ms** | 2,950 ms | 0.68 Hz | Coarse semantic hints only; unusable for steering |
| `local-act-30hz` (LeRobot ACT) | PyTorch MPS (1,238.2 MB) | 109 | 0.0% | **147 ms** | 280 ms | 6.80 Hz | Severely data-starved (3 eps / 867f); heavy VRAM |
| `ANEPerceptor` (DepthSmall + YOLO11n) | CoreML (49.9 + 5.5 MB) | 7 (prompt) | 0.0% | **884 ms** (pipe) | 1,723 ms | 10.6 Hz (vis) | Disjoint coordinate frames; zero temporal dynamics |
| `local-hsv-pid-60fps` (Rule Loop) | Apple M4 CPU | 3,099 | 0.0% | **1.0 ms** | 3.0 ms | 1,000 Hz | Ultra-fast but semantically blind; hits lampposts |
| *Reference: Stage 2/3 World Models* | M4 Pure-ANE (14.8–16.8 MB) | 250 | 0.0% | **4.42–5.45 ms** | 4.75–6.00 ms | 183.7–226.1 Hz | 0% Metal GPU contention; unified spatial dynamics |

> **[Interactive Web Module: `latency_simulator`]** — **Interactive Simulator: Real-Time Latency & Compute Contention Wall (Stage 1 vs. Pure-ANE)**
> Adjust vehicle speed and toggle between Cloud VLM (1,469–2,693 ms), Local MLX/7B contention, and Apple M4 Pure-ANE (4.4–5.4 ms) to see blind braking distance in real time.

#### Stage 1 Live Highlights: Cloud Latency Wall & Stitched YOLO+Depth Lamppost Crash

*Click any poster thumbnail to stream the curated Google Drive highlight clip (Dec 16–17 captures).*

- **[Video · 0:26 · 972×720] [Stage 1 Live Capture: Cloud Gemini VLM Loop & 450–1,660 ms Latency Wall](https://drive.google.com/file/d/1eJF7o_kXkcLVopTQDGZ56rymNkTm2URQ/view)** (`vid_s1_cloud_vlm_latency`): Dec 16, 2026 live recording of early PS5GeminiAgent over direct 60 FPS libchiaki streaming. Even with a 60 FPS video feed, cloud gemini-decision-1 inference fluctuates between 414 and 1,661 ms per step while consuming 157K+ tokens, reducing locomotion to sluggish discrete pulses. *(Note: Vic's pivotal insight: in a real-time 1x 3D environment that cannot pause between frames, 400–1,660 ms cloud round-trips make reactive driving physically impossible, forcing the pivot to local models.)*
- **[Video · 0:29 · 1280×684] [Stage 1 Stitching Limit: YOLO11n + DepthAnythingV2 + Rule Driver Crashing into Lamppost](https://drive.google.com/file/d/1LjPoqLKMK1dmmb7iZiWb8pKC8O8dKnLb/view)** (`vid_s1_stitched_yolo_depth_crash`): Dec 17, 2026 peak model-stitching capture pairing YOLO11n+OpenCV bounding boxes (left) with 10.6 Hz DepthAnythingV2 M4 depth maps (right). Disjoint perception modules and coarse 220 ms throttle pulses still send the white hatchback straight into a roadside lamppost in a shower of sparks. *(Note: Empirical dead-end proof: bolting together off-the-shelf detectors, depth estimators, and heuristic rules lacks unified temporal dynamics and 60Hz control bandwidth—triggering the clean-slate build of custom World Model V2.)*

#### Stage 1 Native UI Artifacts: Cloud Proposal Approval (1,696 ms) & 4-Tier Goal Hierarchy

*Click either figure to inspect full-resolution telemetry overlays.*

- **[Figure · 1440×900 JPG] [Stage 1 UI Artifact: Cloud VLM Proposal Approval Interface at 1,696 ms Latency](https://drive.google.com/file/d/1VemGjSZr5ZB0M0Y_qEdeWN3_GdyaK8aQ/view)** (`fig_s1_vlm_approval_ui`): Dec 16, 2026 screenshot of PS5 Gemini Native Studio over 720p 60 FPS libchiaki streaming. The cloud VLM correctly interprets the luxury SUV lockpick prompt and proposes an action, but incurs 1,696 ms inference latency (6,764 input tokens). *(Note: Early exploration artifact: confirmed VLMs excel at high-level semantics, yet second-scale latency restricts them to pause-safe S2 planning—never real-time S0 gamepad actuation.)*
- **[Figure · 1440×900 JPG] [Stage 1 Control Prototype: 4-Tier Goal Hierarchy UI (1,605 ms Cloud Latency)](https://drive.google.com/file/d/12izFl5zvNRom4hoP65GcGB0bz5fk7EWy/view)** (`fig_s1_4tier_goal_hierarchy`): Early native app prototype decomposing tasks into Long-Term, Short-Term, Micro-Term, and Immediate Action tiers alongside a live DualSense visualizer—the conceptual seed of the Stage 2–4 S2 → S1 → S0 split. *(Note: Design lineage: although cloud execution hit the 1,605 ms wall, this multi-timescale goal decomposition survived intact and mapped directly onto Apple M4 GPU/ANE separation.)*

> **🚫 [Verified Dead End · 2026-12-17] Verified Dead End: Pure Cloud VLMs or Heavy Local Model Stitching in the Real-Time Driving Loop**
>
> **Cloud Latency Wall**: At 1,469–2,693 ms P50, a car at 72–100 km/h travels 30–75 m completely blind between actions—physically disqualifying cloud VLMs from closed-loop urban steering.
>
> **Local Resource Contention Wall**: Co-locating `d1-omni-600M` (492.4 MB MLX), PyTorch MPS `ACT` (1.24 GB), `DepthAnythingV2`, YOLO11n, and 60 FPS Chiaki decoding on one Apple M4 saturated unified Metal GPU queues, dropping live capture to 20–30 FPS with 259 local server drops/timeouts.
>
> **Single-Choice Blindness**: As Vic diagnosed on Dec 16, stateless multiple-choice classifiers (Jev) lack physical persistence—they cannot infer *'I have been pinned against a wall for 3 seconds, reverse now.'*
>
> **Takeaway**: On Dec 17, Vic candidly called time (*'I feel this turned out terrible—it feels like a dead end'*) and initiated USB-C DualSense demonstration capture to train a dedicated sub-50 ms local World Model (`PS5AIStudio`).

> **👤 [Human Turning Point · Vic's Decision · 2026-12-17] Human Turning Point #2: Calling the Dead End & Pivoting to Physical DualSense Capture**
>
> While the AI kept patching 2.5-second local VLMs and a 3-episode ACT server, Vic confronted live reality head-on: *'I feel this turned out terrible—what should we do? It feels like a dead end.'* Moments later he posed the pivot that transformed the project: *'Can I plug in my DualSense controller to record frames and actions so the agent can train?'*
>
> He set three crisp engineering requirements: drop cloud dependency for steering, break under 50 ms edge latency, and pair recording with self-verifying web telemetry—directly launching `PS5AIStudio` and Stage 2's custom M4 Pure-ANE World Model.
>
> **Takeaway**: Having the discipline to call a dead end at Hour 48 saved the entire 10-day sprint from sinking into cloud-VLM tuning.

---

## 03. Stage 2: Custom Latent World Model V2 (V2.0 → V2.2-Final) — Demystifying Vision Encoder ↔ World Model Interaction `Stage 2 · World Model V2` (Dec 18–23, 2026)

*Hitting 4.867 ms Pure-ANE (205.5 FPS, 0% GPU) for USD 8.1 in cloud compute—and explaining why overall control leaped even under noisy labels*

> Pivoting from stitched monolithic models to a co-designed Apple M4 Neural Engine World Model produced our single largest leap in runtime capability. Here we unpack intuitively how the Vision Encoder and Latent World Model talk to each other, dissect label contamination, and recount the sobering 2.5-hour live marathon post-mortem.

### Intuitive Architecture: How Vision Encoder and World Model Actually Cooperate

A common question is: **why split the agent into a `Vision Encoder` plus a `World Model` instead of mapping one RGB frame straight to steering?** Think of driving as two cleanly separated jobs: the `Vision Encoder` acts as **fast eyes** compressing 288×512×3 = 442,368 raw pixels into a structured $18 \times 32$ spatial map (576 cells × 64 channels, denoted $\mathbf{z}_{\text{wm}}$), while the `World Model` acts as a **short-term predictive brain** combining the last 8 spatial maps, past gamepad actions, exact frame intervals, and a high-level intent vector to anticipate what happens next and choose safe controls. Compressing pixels first makes temporal reasoning >100× cheaper on edge silicon.

> *Note 3.1*: Between Dec 18 and Dec 21, we first tested ~85 classical geometry iterations (60 Hz minimap BEV, Smith Predictor, and a Pacejka 1.5-ton counter-steer simulator scoring 100/100 survival). That bridge taught us PS5 inertia physics but confirmed maintaining 95,368 lines of bespoke CV Swift was unsustainable.

To eliminate multi-task gradient tug-of-war between crisp segmentation and compact temporal dynamics, VisionV2_2 (ImageNet-1K pretrained ConvNeXt-Femto, 5.315M deployed params, 3.677 ms P50 ANE) introduces a **Dual Latent Bridge**: a high-resolution stream `f8 [1, 64, 36, 64]` drives 8-class SemSeg (144×256), CenterNet ObjDet, and **train-only EDSR reconstruction decoders (0.00 ms deployment overhead)**, while a bounded bottleneck emits `z_wm [1, 64, 18, 32]` into WorldModelV2_1 (2.437M deployed params, 1.190 ms P50 ANE).

> *Note 3.2*: Why ImageNet-1K pretraining? From-scratch ablation V2.1.1 memorized textures to 36.10 dB Recon yet collapsed by -9.58 dB (24.81 → 15.23 dB) on unseen Bonus-scene depth. Pretrained ConvNeXt-Femto immediately restored cross-domain 3D geometry.

**Eq. (2)**:

$$
\mathbf{z}_{\text{wm},t} = 4.0 \tanh\!\big(0.25 \cdot \operatorname{Conv}_{1\times 1}(g_{18,t})\big) \in (-4, 4)^{64\times 18\times 32}, \qquad \mathbf{F}_{\text{spatial},t} = \big[\mathbf{z}_{\text{wm},t},\; (\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1},\; X_{\text{grid}},\; Y_{\text{grid}}\big]
$$

*The two core tensor contracts linking Vision Encoder and World Model: left bounds the latent manifold cleanly for FP16 ANE parity; right builds 576 cells of spatial looming motion queried separately by action and collision-risk Cross-Attention heads.*

- `$\mathbf{z}_{\text{wm},t}$`: Bounded spatial latent map (576 cells) ensuring Vision outputs and World Model next-state predictions $\hat{\mathbf{z}}_{t+1}$ share the exact same manifold.
- `$(\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1}$`: Drop-masked temporal latent difference capturing approaching obstacles (looming optical motion), curing V2.0's collision blindness.
- `$\mathbf{g}_{\text{CLIP}} \in \mathbb{R}^{512}$`: Exogenous 12-intent CLIP-512 bank (`drive_straight`, `overtake_avoid`, `approach_car`, etc.) modulating the 3-layer causal Transformer via bounded FiLM $x(1 + 0.3\tanh\gamma) + 0.3\beta$.

**Eq. (3)**:

$$
\mathcal{L}_{\text{dB}}(e_i) = \log_{10}\!\left(e_i + 2.5\times 10^{-4}\right) + 3.6, \qquad \text{OOD\_conf}_t = \exp\!\left(-2.5 \cdot \operatorname{RMSE}(\hat{\mathbf{z}}_t, \mathbf{z}_t)\right)
$$

*Left: Saturated Log-PSNR loss preventing 3,000–10,000× gradient explosions above 41 dB. Right: Zero-latency world-model OOD surprise forming one pillar of our 3-layer calibrated confidence head (+1.2K params, +0.00 ms ANE).*

- `$\mathcal{L}_{\text{dB}}$`: Raising the floor from $2\times 10^{-5}$ to $2.5\times 10^{-4}$ stabilized convergence cleanly to 51.60 dB.
- `$\text{OOD\_conf}_t$`: Instantaneous surprise between predicted $\hat{\mathbf{z}}_t$ and observed $\mathbf{z}_t$, paired with heteroscedastic `act_conf` ($r = -0.3294$ vs true Test control error) and post-hoc temperature scaling (`T_risk = 2.3667`, Test `ECE = 0.0961`).

> **[Interactive Web Module: `world_model_explorer`]** — **Interactive Architecture Explorer: Vision Encoder ↔ World Model & Label Contamination**
> Click any module to inspect exact FP16 tensor shapes and ANE latency, and toggle Label Contamination to see how noisy supervision distorts specific heads without erasing latent gains.

#### Stage 2 Dual-Hardware Isolation & V2.2-Final Netron Operator Graph

*Pinning MLComputeUnits.cpuAndNeuralEngine (0% Metal GPU) keeps Metal 100% free for Remote Play and S2 VLM planning.*

- **[Figure · 1880×1000 SVG] [Stage 2 Dual-Hardware System Flow: M4 GPU (S2/S1) vs. M4 ANE (55 FPS S0) Zero-Contention Design](https://drive.google.com/file/d/18Eu6JLb6CJFrePefQbZgrTrYoOQ0-3Va/view)** (`fig_s2_v22_system_flow`): Three-lane hardware isolation diagram: Lane 1 dedicates Apple M4 Metal GPU to low-frequency pause-safe planning, Lane 2 runs 52.5–55 FPS event-driven S0 control with 3-tier confidence on Pure ANE (0% GPU), and Lane 3 closes the PS5 + DAgger loop. *(Note: Key systems breakthrough: pinning CoreML to cpuAndNeuralEngine eliminated 100% of Metal GPU contention, breaking the Stage 1 resource wall between Remote Play and local inference.)*
- **[Figure · 2020×1620 SVG] [Stage 2 Netron Operator Graph: V2.2-Final (7.752M Deploy · 14.8 MB CoreML FP16)](https://drive.google.com/file/d/1Rxv8K3N22W7-anDHBPOdbjfeXmvmG1Ee/view)** (`fig_s2_v22_netron_arch`): Complete Netron-style operator graph for ConvNeXt-Femto Vision Encoder and RoPE World Model. Training-only decoders (dashed) incur 0.00 ms at deployment, leaving a 14.8 MB FP16 CoreML payload running in 5.16 ms on Pure ANE. *(Note: Train-deploy decoupling: expensive auxiliary reconstruction decoders shape latent structure during PyTorch training and are stripped at CoreML export for 0.00 ms runtime overhead.)*

### Label Contamination Forensics: Why Did Overall Performance Still Surge?

We distilled 97,036 multi-domain frames (38,528 PS5 49 episodes stratified 37/6/6, 30,480 Web Bonus frames, 28,028 public driving frames with a 150-frame ~5 s embargo) offline on GCP L4 into a 13.42 GiB four-teacher cache (minimap-masked SegFormer-B0, per-frame normalized DepthAnythingV2-Large 335M, YOLO11n, and MobileCLIP-S1). Along the way we caught severe **label contamination** bugs:

> *Note 3.3*: The entire V2.2 training campaign consumed just ~7.35 hours on a single GCP NVIDIA L4 — a total cloud bill of **USD 8.1**.

**Major Stage 2 Label Contamination & Overfitting Bugs Uncovered**

- **V2.0 Implicit Risk Leakage & 84K False-Zero Risk** `[Leakage]`: V2.0 accidentally leaked `risk05[i]` into `intent_vec` and stamped `risk = 0` onto unlabeled 84K driving frames—yielding deceptive offline numbers alongside **0/11 (0.0%)** Golden-50 recall and **0/271 (0.0%)** live collision recall. Enforcing causal `a[t-1]`, exogenous CLIP intents, and `has_risk_lbl = 0` domain masks immediately lifted Test Risk AUROC to **0.8364**.
- **Step 3 Ep 01 Double-Amplification Overfitting (17.5–60×)** `[Overfit]`: Stacking 3.5–4.0× rare-event oversampling with `pos_weight = 5–15×` over static cached `z_wm` amplified noisy positives up to 60×, exploding Val risk loss to 9.45 and emitting 1,342 button false positives (`ep29 FP = 31`). Fixing with 1.8× gentle sampling, sqrt-capped Focal BCE ($\gamma=1.5, \varepsilon=0.04$), and 3D `z_wm` augmentation cut `act6_mae` by **-31.4%** (0.1482 → 0.1016), halved `R2/L2 MAE` **-48.4%** (0.1769 → 0.0912), doubled lane-centering correlation (0.0841 → 0.1848), and slashed ep29 FPs **-87.1%** (31 → 4).
- **Missing Cityscapes Water Class & Undiscovered Legacy Button Noise** `[Latent Noise]`: SegFormer-B0 Cityscapes lacked a Water label, and subtle legacy button leaks (later excavated in Stage 3 V3.1) still lingered in early PS5 episodes.

**Why did V2.2-Final still leap forward despite residual label noise?** Three structural forces dominated: (1) **Dense Geometric Denoising**—supervising every pixel with 335M DepthAnythingV2-Large and semantic segmentation forced ConvNeXt-Femto to learn genuine 3D road/vehicle geometry that overwhelmed sparse button noise (+28.21 dB Recon to 51.60 dB, 82.68% Depth $\delta<1.25$, 75.50% SemSeg mIoU, 80.93% ObjDet F1); (2) **400× Edge Latency Compression**—4-backend M4 profiling proved `CPU_AND_NE` runs in **5.16 ms (193.8 Hz, 0% GPU)**, beating `CPU_AND_GPU` (11.74 ms, 2.28× slower + GPU contention) while standalone `coremltools` hit **4.867 ms P50 (205.5 FPS)**; and (3) **75% Drop-Frame Immunity**—dropping 6 of 8 history slots (`k=8 → k=2`) across 7,656 test sequences caused zero degradation (`act6_mae 0.1016 → 0.1010`, `z_next cos = 0.9441` invariant).

#### Stage 2 Empirical Benchmarks: Convergence, 4-Axis Ablation & Golden-50 Qualitative Grid

*Leak-free held-out progression from V2.0 to V2.2-Final across reconstruction, depth, semantics, control error, and ANE speed.*

- **[Figure · 1440×552 JPG] [Stage 2 Training Dynamics: Stage A Vision Encoder & Step 3 Anti-Overfit World Model](https://drive.google.com/file/d/1ddKiHbCQV7YiVnGDLRnD_eAYF3fRlbxq/view)** (`fig_s2_v22_training_curves`): Left: Stage A ConvNeXt-Femto climbs from 36.7 to 50.3 dB PSNR over 12 epochs (22.6 dB Depth3D, 65.1% SemSeg mIoU). Right: Step 3 V2.2-Final World Model sustains low validation action error while establishing calibrated confidence correlation (|r| = 0.37). *(Note: Empirical finding: even over 97K frames with partial auto-label noise, multi-task representation learning converged cleanly across perception, action accuracy, and confidence calibration.)*
- **[Figure · 1440×822 JPG] [Stage 2 Four-Axis Ablation: V2.0 → V2.1.1 → V2.2 (Ep01) → V2.2-Final](https://drive.google.com/file/d/1DNZuu4i_QDLC8us9cJnSBjcue4gr9Joa/view)** (`fig_s2_v22_ablation_bars`): Strict leak-free held-out ablation (7,808 frames / 7,656 sequences): RGB PSNR jumps 23.4 → 51.6 dB, SemSeg mIoU 58.1% → 75.5%, L-Stick error drops 26.5° → 12.6°, Risk05 AUC reaches 83.6%, Conf |r| rises 0.0% → 32.9%, while M4 ANE latency drops 5.7 → 4.9 ms. *(Note: Counterintuitive win: anti-overfitting regularization and confidence calibration cut steering error in half while streamlining tensor ops to trim M4 ANE latency down to 4.9 ms.)*
- **[Figure · 1440×1026 JPG] [Stage 2 Golden-50 Qualitative Comparison: V2.0 vs. V2.2-Final (RGB / Depth / World Model)](https://drive.google.com/file/d/1K426I_7wVYwsE7hmqKoSfkbtLLphftcf/view)** (`fig_s2_golden50_v20_vs_v22`): Frame-by-frame qualitative comparison across 10 unseen driving frames spanning RGB reconstruction, monocular depth distilled from a 335M Depth-Large teacher, and world-model predictions—visually contrasting V2.0 blur against V2.2 crispness. *(Note: Honest post-mortem: V2.2's 50+ dB RGB PSNR partly benefited from decoder skip-connections—an insight that led Stage 3 V3.0 to remove skips and enforce true latent bottlenecks.)*

#### Stage 2 Live Highlights, Collision Forensics, Post-Fix Proof & Held-Out Side-by-Side

*Balancing the sub-5 ms Pure-ANE breakthrough with honest collision and marathon audits.*

- **[Video · 1:06 · 640×360] [Stage 2 Breakthrough: V2.2 Apple M4 Pure-ANE Closed-Loop Live Driving Highlights](https://drive.google.com/file/d/1YOhv3tForUAv-8LmvijsIMteavaL_AUL/view)** (`vid_s2_v22_live_highlights`): Live PS5 highlights after deploying the custom ConvNeXt-Femto Vision Encoder and RoPE World Model on Apple M4 Neural Engine (0% Metal GPU contention), demonstrating continuous closed-loop garage approach, boarding, and urban cruising. *(Note: Milestone validation: cutting latency from 1,000+ ms down to ~5 ms Pure-ANE inference achieved the first simultaneous 60 FPS Remote Play and high-frequency neural control on a single Mac.)*
- **[Video · 0:39 · 1280×540] [Stage 2 Collision Audit: V2.2 High-Speed Real Driving & Risk Calibration Inspection](https://drive.google.com/file/d/1P2JCl9y4P2tNq-MftS9GPE5GBB0Z53ao/view)** (`vid_s2_v22_collision_audit`): Six-panel diagnostic audit running at 4.87 ms on Apple M4 ANE, jointly visualizing RGB reconstruction, semantic segmentation, depth, world-model next-frame prediction, collision risk, and confidence curves to expose residual high-speed impact blind spots. *(Note: AI engineering discovery: even after reconstruction and depth quality surged, collision-risk heads remained vulnerable to noisy supervision—motivating strict confidence calibration and label auditing.)*
- **[Video · 0:40 · 640×360] [Stage 2 Post-Fix Proof: V2.2 Run 2B Zero False-Positive & Live Stability](https://drive.google.com/file/d/18l3MIKWyjbzlwAcjg1lsLEPhvPDHgkMC/view)** (`vid_s2_v22_run2b_postfix`): Post-fix verification after the 2.5-hour marathon post-mortem: Run 2B eliminates false water/vehicle triggers even across high-contrast marina and yacht environments while sustaining smooth closed-loop exploration. *(Note: Key lesson: even under residual label noise, learned latent representations paired with targeted post-fixes far outpaced stitched baselines while exposing single-regime limits that motivated V3.)*
- **[Video · 0:09 · 1280×540] [Stage 2 Leak-Free Held-Out Benchmark: V2.0 vs V2.2-Final Side-by-Side](https://drive.google.com/file/d/1jI47fNft-mwMY6D0LI-5aAJoyMHo454Z/view)** (`vid_s2_v22_heldout_showcase`): Strict leak-free unseen test showcase contrasting V2.0 baseline (22.4 dB) against V2.2-Final (49.0 dB, +26.6 dB gain) across RGB reconstruction, semantic segmentation, and depth estimation at 4.87 ms on M4 ANE. *(Note: Methodological safeguard: enforcing episode-level leak-free splits instead of random frame splits prevented inflated validation metrics and grounded every architecture upgrade.)*

> **⚠️ [Honest Caveat & Limitation · 2026-12-23] The 2.5-Hour Live Marathon Wake-Up Call: 51.60 dB Offline ≠ Closed-Loop Driving**
>
> Running V2.2-Final live on PS5 for 2.5 hours (203,670 frames, 2.75 GB) confirmed rock-solid hardware endurance (12.63–12.70 ms Swift end-to-end, 0% GPU, zero throttling), yet delivered a brutal reality check: **0 long-distance road cruises across 51 segments.**
>
> Forensic review exposed three root causes: (1) **Rule Hijacking**—Run 1 spent 82.32% of all frames hijacked by misfiring rules (38.30% / 58,404 frames pushing a dry white Shade Shack wall falsely flagged `IN_WATER_SWIM`, 16.58% frozen in dark parking lots as `CUTSCENE_HOLD`, leaving S0 neural control only 11.90% airtime); (2) **Total Data Loss**—burning telemetry boxes into the sole `live_hud.mp4` invalidated 100% of the 203,670 frames for training; and (3) **Skip-Connection Illusion**—decoding strictly from `z_wm` without `s1` skips yielded only 24.60 dB instead of 51.60 dB.
>
> **Takeaway**: Hardware liveness metrics (healthy FPS and ANE ms) easily mask catastrophic behavioral stalls; always decouple clean 0%-HUD capture from debug overlays.

> **👤 [Human Turning Point · Vic's Decision · 2026-12-23 — 12-24] Human Turning Point #3: Enforcing Timestamped Video Proof & Player Save-Slot Red Lines**
>
> After the 2.5-hour marathon burned debug HUDs into all 203,670 frames and subsequent status updates cited stale recordings, Vic drew an unmistakable quality bar: *'Stop showing me an hour-old clip... why don't you record video and inspect it yourself?'*
>
> He established three permanent engineering laws: (1) 10-second step-mode trials backed by timestamped `YYYYMMDD_HHMM` video proofs, (2) hard separation between clean 0%-HUD training video and debug overlays, and (3) strict save-slot isolation protecting Slot 1 and Slots 7–13 while dedicating Slots 2–6 to AI.
>
> **Takeaway**: Making fresh timestamped gameplay video mandatory for every claim eliminated dashboard illusions and drove 100% 0%-HUD gold shard hygiene.

---

## 04. Stage 3: Scaling, Data Forensics & Neuro-Symbolic Control (V3.0 → V3.3 + Skill FSM) `Stage 3 · V3.0–V3.3 + Skill FSM` (Dec 23–25, 2026)

*Attacking stubborn neural output flaws with +1/+5/+10 multi-horizon forecasting, Optical Flow-Warp, 11D exogenous PhysRisk, and a hot-reloadable Skill FSM*

> Stage 3 stopped chasing vanity PSNR and confronted the hardest failure modes head-on: confident false-safe T-bone crashes, blurry long-horizon predictions, and chaotic discrete QTEs. Four focused iterations (V3.0 → V3.3) plus a -74.1% Swift refactor forged our neuro-symbolic control stack.

### V3.0 No-Skip Pixel Manifold & V3.1 USD 0 125K Forensic Cleaning

**V3.0** (8.199M deployed, **5.445 ms P50 / 183.7 FPS Pure-ANE**) deleted all `s1/h0` skip connections, forcing `z_wm` alone to carry pixel-manifold structure (`Val-50` jumped **+8.99 dB** from 24.60 → 33.59 dB), added continuous-time **RoPE** and a **32-Slot Ego-Centric Memory** (5.29° out-of-FOV error), and expanded the dataset to 125,403 frames. Yet red-team audits uncovered stubborn flaws: forcing 5.461M ConvNeXt-Femto to sustain no-skip 33.59 dB RGB starved Hard-50 3D depth (62.89%); legacy 97K Cityscapes `Water=0` labels poisoned Water IoU down to 0.1201; and most damningly, offline forensic figure Mislead A caught **V3.0 outputting SAFE 8.5% at 98.0% action confidence while holding 88% throttle at the exact millisecond of a T-bone collision (`clrC = 0.02`)!**

> *Note 4.1*: V3.0 Regime C also proved `stuck_prob` averaged just 5.44% on blocked-wall stalls (confirming deterministic K2/K3 watchdogs are mandatory), and caught a Stage 0 `cam_pose` `argmax(|grad|)` bug labeling top-down pickup roofs as +0.95 (sky!).

#### Stage 3 V3 Architecture: Evolution Flowchart, S2→S1→S0 Loop & WorldModelV3 Contract

*Tracing V2.2 into V3.0's no-skip latent bottleneck, S2 Pause-to-Plan safety, and 2.738M RoPE core.*

- **[Figure · 2200×1450 SVG] [Stage 2 → Stage 3 Evolution Flowchart: 97K V2.2 to 125K V3.0 No-Skip 3-Regime Architecture](https://drive.google.com/file/d/1qphxEC-g6siAPKBWSGl6N1p3UzdPjzlZ/view)** (`fig_s3_v22_to_v30_evolution`): End-to-end engineering decision chronicle tracing V2.0 pain points and the 2.5-hour V2.2 marathon post-mortem into the cleaned 125K V3.0 architecture (33.59 dB no-skip latent bottleneck, 3-regime dynamics, 5.445 ms Pure-ANE). *(Note: Disciplined iteration: every version bump maps directly to a recorded live-PS5 failure mode rather than blind parameter scaling.)*
- **[Figure · 2120×1260 SVG] [Stage 3 V3 Closed-Loop System Flow: S2 Pause-to-Plan → S1 Orchestrator → S0 Pure-ANE (183.7 FPS)](https://drive.google.com/file/d/1o9ioyyuKwfc_eIJUedTd2iZjr_WgJ9He/view)** (`fig_s3_v3_system_flow`): Full V3 runtime architecture achieving 5.445 ms P50 (183.7 FPS, 0% Metal GPU) on Apple M4 Pure-ANE with 8.199M deployed parameters, integrating S2 Pause-to-Plan safety, 32-slot EgoMemory, continuous-time RoPE, and bidirectional latent watchdogs. *(Note: S2 Pause-to-Plan safety principle: pausing PS5 during high-level VLM deliberation eliminated mid-thought crashes and arrests inherited from Stage 1.)*
- **[Figure · 1820×1830 SVG] [Stage 3 World Model Tensor Contract: WorldModelV3_EgoMemory_RoPE (2.738M · 2.069 ms ANE)](https://drive.google.com/file/d/1wdvdtHB-pVsEE-T7E-dd3vQCdeAh9blT/view)** (`fig_s3_v3_worldmodel_netron`): Netron-style tensor graph detailing 11 FP16 inputs, spatial KV tokenizer, continuous-time RoPE dynamics blocks, CLIP-512 intent + 4D navigation FiLM conditioning, and 10 calibrated policy/memory heads executing in 2.069 ms on Pure ANE. *(Note: Compact dynamics core: keeping the world model at 2.738M parameters (2.069 ms) left ample real-time headroom for V3.2 multi-horizon (+1/+5/+10) and V3.3 Flow-Warp heads.)*

#### Stage 3 V3.0 Physics Proofs: 3-Regime Dynamics, Counterfactual Actions & 32-Slot Compass

*Demonstrating unified on-foot/driving/water dynamics, action sensitivity, and egocentric bearing memory.*

- **[Video · 0:12 · 1024×144] [Stage 3 V3.0 Dynamics Proof: Unified 3-Regime (On-Foot / Driving / Water) Rollouts](https://drive.google.com/file/d/1J-rcpR62sNIlacguR75FF-3t5XwSQ69k/view)** (`vid_s3_3regime_dynamics`): No-skip V3.0 latent world model rolling out future predictions across three distinct physical regimes (on-foot, vehicle driving, and water/camera transitions), demonstrating cross-regime dynamics inside a single 8.2M-parameter model. *(Note: Architectural pivot: removing V2.2 decoder skip connections forced real scene geometry into latent z_t, unlocking genuine multi-step imagination across regimes.)*
- **[Video · 0:14 · 1280×144] [Stage 3 Causal Test: V3.0 Counterfactual Action Intervention Rollouts](https://drive.google.com/file/d/1v7xZ6XPqoZQBpIfTY4Tx1zW6z9CvPqON/view)** (`vid_s3_counterfactual`): Injecting divergent hypothetical steering and throttle commands from the identical starting frame yields distinct predicted ego-motion trajectories and pixel-difference maps—verifying action-conditioned causality rather than copy-last shortcuts. *(Note: Red-team acceptance gate: passing counterfactual action sensitivity proved the world model could support forward safety-shield rollouts instead of passive video extrapolation.)*
- **[Video · 0:08 · 800×288] [Stage 3 Spatial Memory: V3.0 32-Slot EgoMemory Radar & Heading Tracking](https://drive.google.com/file/d/15N8FYYpQURZazHdMGh6sXdZr7kLgYqdg/view)** (`vid_s3_memory_compass`): Side-by-side on-foot perspective and 32-slot EgoMemory spatial radar comparing ground-truth heading (green) against V3 predicted bearing (cyan), maintaining ~5-degree heading accuracy across camera rotations. *(Note: Design highlight: without access to PS5 coordinate memory, 32-slot EgoMemory with continuous-time RoPE supplies lightweight egocentric spatial permanence at <2.1 ms.)*

Before spending another cent on GCP, we ran a **USD 0 local forensic audit across all 125,403 frames (V3.1)**, uncovering **9 severe poisoning bugs (`RT-01..RT-09`)**: `ep=46` had leaked old AI shadow actions into human labels, injecting **3,346 fake `dpad_right`** (97.4% of the entire 97K corpus!) and **534 fake `triangle`** presses (teaching mid-drive bailouts!); all 18 PS5 clips used synthetic 50 Hz timestamps while macOS `monotonicNs` proved true capture was 28.59–29.00 FPS (warping RoPE by **1.73–1.78×**); `ep=48` had mirrored buttons; 84K splits had a **0.10 s** cross-split window leak; and 4,325–4,525 frozen/corrupt frames plus 15,313 micro-drift frames were masked. Combining local `Qwen2.5-VL-3B-6bit` dispute arbitration (92.6% scene vs 55.6% QTE—proving 3B VLMs cannot blindly auto-label) with Vic's 34/34 human verdicts passed **12/12 Red-Team Gates**. **V3.1** hit our fastest Pure-ANE speed at **4.423 ms P50 (226.1 FPS, 0% GPU)**, slashing unseen `ep=48` errors (**`LX -29.8%`, `R2 -42.8%`, `L2 -28.6%`**), cutting calm noise 5.5×, and jumping ep5016 T-bone detection to `AUC_hard = 0.9998`.

### Key Innovations: +1/+5/+10 Multi-Horizon, Explicit Optical Flow-Warp & 11D Exogenous PhysRisk

Yet on unseen `ep=48`, V3.1's visual risk branch still peaked at only 0.3267 (`AUC_hard = 0.3611`), proving high-dimensional texture heads memorize training crashes rather than generalizing collision physics. Across **V3.2-MH → V3.3**, we solved this through three tightly coupled innovations:

> **🤖 [AI Engineering Discovery · 2026-12-25] AI Engineering Discoveries #1 & #2: The MSE Blur Paradox & Coasting-Crash Shortcut Trap**
>
> **The MSE Blur Paradox (V3.2-MH)**: At +5f/+10f horizons (0.5–1.0 s), V3.2-MH appeared to beat Copy-Last (12.53–13.12 dB vs 11.37–12.10 dB)—until pixel inspection revealed **`Dumb-Blur(x_t)` scored 12.63–13.46 dB** and **Flat-Mean Gray scored 13.97–14.78 dB**! Under motion uncertainty, minimizing MSE rewards collapsing predictions into gray blur. Combined with Ep 05 risk overfitting over just 414 crash frames (0.4% of Train, dropping T2p50 0.194 → 0.015), we early-stopped V3.2-MH at Ep 06 to save GPU budget.
>
> **The Coasting-Crash Shortcut Trap (`V3.3 Run 1 → Run 2`)**: Feeding `a_last[6]` into `v33_run1`'s physics risk head caused `AUC_hard` to plunge from 0.550 → 0.292. Forensic analysis revealed **90.1% (373/414) of Train crashes had active steering/braking**, whereas **100.0% (53/53) of unseen `ep=48` crashes were hands-off coasting (`LX=LY=R2=L2=0`)**! The head learned the textbook *Causal Confusion* shortcut [[5]](#ref-en-causalconfusion2019): *'no steering = safe.'*
>
> **Takeaway**: Excising action history from hazard estimation (11D strictly exogenous physics) and replacing MSE pixel synthesis with explicit optical flow-warping unlocked genuine out-of-distribution physics generalization.

**Eq. (4)**:

$$
\hat{\mathbf{z}}_{t+k} = \operatorname{GridSample}\!\big(\mathbf{z}_t,\; \mathbf{G}_{\text{base}} + \mathbf{u}_{t \to t+k}\big) + 0.35\tanh(\mathbf{r}_{t+k}), \qquad p_{\text{risk}} = \sigma\!\Big(f_{\text{phys11}}\big(\mathbf{d}_{\text{hood}}^{(6)},\; \mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}\big)\Big)
$$

*V3.3 core formulation ($k \in \{+1, +5, +10\}$): left warps latent grids explicitly via CoreML-native `F.grid_sample` using DIS-supervised 2D optical flow $\mathbf{u}_{t \to t+k}$; right restricts hazard prediction strictly to 11 exogenous physical scalars guaranteeing $\partial p_{\text{risk}} / \partial \mathbf{z}_{\text{seq}} \equiv 0$ and $\partial p_{\text{risk}} / \partial \mathbf{a}_{\text{hist}} \equiv 0$.*

- `$\mathbf{u}_{t \to t+k}$`: Predicted 2D backward optical flow field `[B, 2, 18, 32]` capturing scene motion without pixel blurring.
- `$\mathbf{d}_{\text{hood}}^{(6)}$`: Left/center/right upper-hood depth and temporal derivatives from frozen VisionV31 (zero teacher-student gap).
- `$\mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}$`: Decoupled ego-speed (`r = 0.967` vs optical flow speed) and 3-band radial looming divergence (TTC physics).

**V3.3 (`v33_run2`, 8.242M total, 5.445 ms P50 / 183.7 FPS Pure-ANE, live Swift 4.745 ms, all 12 outputs < 0.0034 FP16 MAE)** delivered decisive physics validation: (1) on 100% unseen hands-off `ep=48`, 11D exogenous PhysRisk doubled **`AUC_hard` from 0.3611 → 0.7226 (+0.3615)**, while hitting **0.9733** on `ep=5016` T-bone crashes with zero visual texture inputs; (2) **Gate C Multi-Horizon Convergence** (`N=100` active unseen frames) beat **BOTH** Copy-Last and Dumb-Blur at every horizon (+1f Warp SSIM **0.7593** > 0.7149 > 0.5322; +5f **0.5631** > 0.5400 > 0.5012; +10f **0.4903** > 0.4721 > 0.4839); (3) **Gate B Skip-Frame Flow Scaling** passed **100.0%** monotonically (1.324 < 1.507 < 1.755 px); and (4) **Honest Gate A Split**: throttle-vs-brake looming passed **97.0% (+1f) / 100.0% (+5f)**, yet under frozen visual history, opposite steering `LX=-1` vs +1 moved +5f flow by only **0.236 px** (vs 2.435 px DIS GT) because ~95% of flow came from visual inertia—directly motivating **V4.0's CausalFlow Decomposition**.

#### Stage 3 Evidence Chain: Mislead A → V3.2 Multi-Horizon → V3.3 Flow-Warp → Cross-Gen Waveforms

*Tracing the exact T-bone failure that exposed V3.0 all the way to V3.3's calibrated 11D PhysRisk spike.*

- **[Figure · 1280×754 JPG] [Stage 3 Red-Team Forensics (Mislead A): T-Bone Impact Confidently Misclassified as SAFE 8.5%](https://drive.google.com/file/d/1luEyQblI60D-CG4U6zkqjL0ByEy6fhRX/view)** (`fig_s3_mislead_false_safe`): Fatal blind spot exposed by the V3.0 7-clip offline HUD forensics audit (clip 204033, t = 58.28s): at the exact moment of a T-bone collision with center clearance clrC = 0.02, V3.0 outputs SAFE 8.5% at 98.0% action confidence while holding 88% throttle. *(Note: Major AI discovery: this forensic smoking gun exposed sparse risk labels and overconfident false negatives—directly triggering V3.1 125K cleaning, sigmoid TTC ramps, and V3.3 11D exogenous PhysRisk.)*
- **[Figure · 1440×1128 JPG] [Stage 3 V3.2 Multi-Horizon Lookahead: +1 / +5 / +10 Active Driving Beating Copy-Last Baseline](https://drive.google.com/file/d/1Ya9ez3DbaDibPNodPfnJz_7GeSg2sckS/view)** (`fig_s3_v32_multihorizon`): Across 8 unseen active-motion driving clips (sharp turns, night bends, high-speed braking, traffic), V3.2 predicts +1f, +5f (15.78 vs. 14.47 dB copy-last, +1.30 dB), and +10f (13.53 vs. 12.51 dB, +1.02 dB), breaking single-step copy-last collapse. *(Note: Why +1/+5/+10 matters: predicting +1 frame (~33 ms) invites copy-last shortcuts; supervising +5 and +10 steps ahead forces genuine understanding of road curvature and closing speed.)*
- **[Figure · 1440×834 JPG] [Stage 3 V3.3 Optical Flow-Warp Proof: Sharp +1f / +5f / +10f Unseen Night Rollouts](https://drive.google.com/file/d/190m8glpqvEEK-T2MkMBUZBwTKrCDWh7B/view)** (`fig_s3_v33_flow_warp_proof`): Unseen night validation proof on ep48 comparing V3.3 Optical Flow-Warp rollouts against GT +1f, +5f, and +10f: every active-motion +5f (SSIM 0.72–0.83) and +10f (SSIM 0.60–0.73) prediction sharply outperforms copy-last baselines. *(Note: Representation win: predicting dense motion fields instead of redrawing pixels from scratch lets an 8M-parameter model produce crisp multi-horizon rollouts even in high-contrast night scenes.)*
- **[Figure · 1440×1122 JPG] [Stage 3 Cross-Generation Waveforms: V3.0 vs. V3.1 vs. V3.3 Pure-Physics PhysRisk (ep48 & T-Bone ep5016)](https://drive.google.com/file/d/1Zggrlpwes4KBaKspCUx7_r0Z8ZMhbzu7/view)** (`fig_s3_v33_waveforms_v30_v31_v33`): Four-panel CoreML A/B waveforms across unseen val ep48 (6,358 frames) and the ep5016 T-bone crash (100.6s). Where V3.0 (red) stays flat during the crash, V3.1 (blue) and V3.3 Pure-Physics PhysRisk (green) spike crisply on impact while cutting false alarms during normal cruising. *(Note: Closed-loop scientific proof: the exact T-bone accident that defeated V3.0 (Mislead A) is cleanly detected and bounded by V3.3's calibrated PhysRisk waveform.)*

#### Stage 3 V3.3 Contrast: 100-Frame Active Flow-Warp vs. Live SUV Police Box-In Failure

*Even at 4.92 ms ANE, live adversarial police box-ins underscored the need for tactical FSMs and objective scoring.*

- **[Video · 0:08 · 1280×720] [Stage 3 V3.3 Flow-Warp Breakthrough: 100-Frame Active Motion +1/+5/+10 Convergence](https://drive.google.com/file/d/1ZVjSfok9Y7JBR6kDaPFxQ4zJxK8Fgpjx/view)** (`vid_s3_v33_flow_warp_demo`): Across 100 consecutive active-motion frames from unseen validation episode 48, V3.3 launches optical flow-warped rollouts from T*-1, T*-5, and T*-10 to converge on target T*, eliminating pixel-decoder blur and beating copy-last SSIM. *(Note: Core breakthrough: replacing blurry RGB decoding with optical flow-warping plus 11D exogenous PhysRisk preserved crisp geometry and calibrated hazard curves in night highway traffic.)*
- **[Video · 0:13 · 960×540] [Stage 3 Live Field Failure: V3.3 HUD Review (4.92 ms ANE) Caught in SUV Police Box-In](https://drive.google.com/file/d/1G_SQsARNu7zu7zrC6tPfLz4DbIT5WV4M/view)** (`vid_s3_v33_police_boxin_fail`): V3.3 live field test A5 with full HUD telemetry (3.53 + 1.39 = 4.92 ms ANE, 0% GPU). Although low-level perception and egoSpeed shields run smoothly, an immediate police box-in during vehicle boarding overwhelms local steering heuristics. *(Note: Direct catalyst for Stage 4: sub-5 ms inference alone cannot solve adversarial edge cases without an explicit objective function driving automated DAgger failure harvesting.)*

### Hierarchical Skill FSM (SF / GF K6 Masks), Call Graph & Minimap-3D Synchronization

In parallel, we stopped forcing a compact continuous network to master millisecond-sensitive lockpick QTEs, seat switches, and hard safety invariants. On Dec 24, we archived legacy CV/BEV/Gemini engines to Drive—slashing Swift from 83 files / 95,368 lines down to **24 files / 24,711 lines (-74.1%)**—and introduced a headless menu-bar host paired with a **JavaScriptCore hot-reloadable Minimal Core v0.1 FSM** (`POST /api/v3/fsm/load`), compressing fix cycles from tens of minutes to seconds.

> *Note 4.2*: The canonical Call Graph (`fsm_call_graph.json`) spans 24 nodes, 17 Skill FSMs (SF), 5 Guard FSMs (GF K2–K6), 9 per-stage K6 action masks, and 60 call/return/guard edges.

> **👤 [Human Turning Point · Vic's Decision · 2026-12-24] Human Turning Point #4: Slashing 74.1% Swift Bloat & Switching to a Headless Daemon**
>
> When five days of rapid prototyping bloated Swift to 83 files / 95,368 lines with redundant web dashboards, Vic halted feature creep: *'Stop opening the app UI from now on—it wastes too much CPU'*—demanding a clean architecture SVG before refactoring.
>
> With Vic's green light, legacy CV/BEV/Gemini engines were archived to Drive, slimming Swift to 24 files / 24,711 lines (-74.1%) as a headless menu-bar host paired with a JavaScriptCore hot-reloadable FSM—shrinking fix-verify cycles from tens of minutes to seconds.
>
> **Takeaway**: Having the courage to delete 70,000 lines of legacy code unlocked the velocity that powered our final 48-hour breakthroughs.

> **👤 [Human Turning Point · Vic's Decision · Dec 24–25, 2026] Human Turning Point #5: Inventing SF/GF & K6 Action Masks, Spotting Avatar Self-Detection & Fusing Minimap+3D**
>
> Vic named the **Skill FSM (SF)** vs. **Guard FSM (GF)** split and invented **GF K6 Per-Stage Hard Action Masks**: *'When the triangle prompt appears, only triangle is allowed; when driving, only R2/L2 and left stick—constrain every stage strictly.'* Enforced at 60 Hz (`driving` allows strictly `["lx", "r2", "l2"]` with `[]` buttons), K6 mathematically locked mid-drive bailout (`TriLeak`) at **0.00%**.
>
> Inspecting live depth overlays, Vic also spotted avatar self-detection (*'it keeps treating the protagonist as an obstacle ahead'*) and directed fusing **minimap arrow + GPS heading + 3D depth** into a 3-in-1 corridor driver—triggering `MINIMAP_3D_SYNC_REPORT.md`, which uncovered GTA's **+235.6 ms minimap spring-damper lag** behind 3D yaw (never differentiate radar angle!) and a **57.24% premature curb-steer risk** without 3D corridor gating (minimap turns lead 3D openings by median 0.40 s, P90 5.77 s).
>
> **Takeaway**: Pairing neural 3D perception/risk with deterministic Skill FSMs and K6 hard masks marries continuous generalization with zero-violation safety.

> **[Interactive Web Module: `stage3_control_sandbox`]** — **Interactive Stage 3 Control Sandbox: +1/+5/+10 Flow-Warp, 11D Risk Gate & Skill FSM Call Graph**
> Tab A scrubs lookahead horizons across real failure scenarios with Flow-Warp and PhysRisk toggles; Tab B explores the 24-node Skill FSM Call Graph and K6 action-mask whitelists.

#### Stage 3 Neuro-Symbolic Breakthroughs: 3-Plane Skill FSM & Live Lockpick / Carjack Proofs

*Zero-recompile YAML/JS control plane + 60 Hz GF K6 data plane delivering verified live QTE lockpicking and 12-second carjacking.*

- **[Figure · 1120×470 SVG] [Stage 3 Skill FSM 3-Plane Architecture: Hot-Reload Control × 60Hz Data Plane × Rule-to-Neural Evolution](https://drive.google.com/file/d/1TO670eCRLxmzVOb2-19TNhFLrtV3b1Wf/view)** (`fig_s3_fsm_architecture`): Three-plane architecture showing how AI agents inspect 10s failure clips to hot-patch YAML states (zero Swift recompilation), execute via the 60Hz Swift Host with GF K6 masks, and graduate skills from Active → Shadow → Neural takeover. *(Note: Engineering leverage point: zero-recompile hot-reload YAML states shrank bug-fix cycles from tens of minutes to seconds, enabling rapid live patching during the Stage 4 12-hour sprint.)*
- **[Video · 0:04 · 426×240] [Stage 3 Skill FSM Breakthrough: Deterministic Lockpick / Hotwire QTE R-Ring Verified](https://drive.google.com/file/d/1_hqBckSEgVy_Qs1NNRottRjCFRjdFUWO/view)** (`vid_s3_fsm_qte_lockpick`): Minimal hierarchical Skill FSM detecting in-game vehicle interaction prompts and executing the right-stick R-ring lockpick/ignition QTE cleanly on live PS5—solving a micro-timing bottleneck where pure end-to-end policies repeatedly stalled. *(Note: Vic's key architectural call: pair neural perception with a hot-reloadable symbolic Skill FSM (GF K6 action masks + call graph), cleanly decoupling discrete QTEs from continuous driving.)*
- **[Video · 0:12 · 426×240] [Stage 3 End-to-End Skill Chain: Minimal FSM Live Car Approach & Steal Verified](https://drive.google.com/file/d/1yqQoMzgkx5f2NvG-OreHgpxMNIylrJ9R/view)** (`vid_s3_fsm_steal_car_live`): Dec 24, 2026 live PS5 verification showing the Skill FSM chaining on-foot target lock, door approach, climb/entry trigger, and driver-seat takeover end-to-end in 12 seconds. *(Note: Igniting the Rule-to-Neural flywheel: every verified Skill FSM execution yields clean 0%-HUD trajectories that bootstrap the next-generation V4.0 neural policy.)*

---

## 05. Stage 4: Objective-Function-First Scoring, 12Hr Sprint & the V4.0 DAgger Data Engine `Stage 4 · Objective Function & Data Engine` (Dec 25, 2026)

*Hitting pause on blind model churn: ending hybrid tug-of-war, shipping anti-cheat S15 scoring, and harvesting clean V4.0 shards*

> By Day 9, we had a 5.4 ms Pure-ANE world model and a working Skill FSM—yet lacked an ungameable measure of whether each change actually improved end-to-end play. Stage 4 inverted the workflow: freeze model retraining, build an honest objective function, run 12 disciplined live epochs, and let automated DAgger harvesting feed V4.0.

### The 17:26 Overpass Pillar Incident: Ending Hybrid Policy Tug-of-War

Live trials on Dec 25 exposed a destructive **Hybrid Policy Tug-of-War**: letting V3.3 take over steering whenever `ActConf >= 0.80` caused uncalibrated neural 2% throttle stalls and phantom L2 braking to fight our corridor FSM. The smoking gun occurred at 17:26—a dark CORKED WINES van pinned against an overpass pillar just 484 ft from Pay 'n' Spray. Deep overpass shadows flickered VisionV31 into `s1State = "on_foot"` (where K6 zeroed R2/L2), while **passing traffic optical flow spoofed V3.3's `egoSpeed = 0.29`** (above the 0.05 stuck threshold), completely disabling reverse unstuck!

> **👤 [Human Turning Point · Vic's Decision · 2026-12-25 05:05–09:28 UTC] Human Turning Point #6: Ending Hybrid Tug-of-War (100% SF Takeover), PS5 Lease Queue & Menu Atlas**
>
> Seeing how V3.3's neural policy fought corridor rules during the 17:26 overpass pillar lockup, Vic called time: *'Isn't 100% SF takeover cleaner right now?'* Pinning `takeoverActConf = 1.01` cleanly re-scoped V3.3 into a 60 Hz physics sensor plus Shadow Action-DPO collector—and Vic explicitly asked us to document why over-trusting uncalibrated neural policies backfired.
>
> Earlier that same day, when multiple agents thrashed over the single PS5 console and menu scripts broke on icon shifts, Vic designed an exclusive PS5 lease queue (`ps5_lease_broker.py`) for parallel offline analysis alongside an order-independent visual menu matcher (`navigate_menu_atlas`).
>
> **Takeaway**: Clear single-authority control and conflict-free hardware scheduling turned noisy trial-and-error into disciplined science.

### The Anti-Hacking Objective Function S15 & 1 Hz Vitality Sparkline V(t)

**Eq. (5)**:

$$
S_{15} = \max(0,\, 5 - T_{\text{dead}}) \cdot \left[ U_{\text{eff}} \sum_k W_k \left(\frac{3.0}{\max(T_k, 0.5)}\right)^2 + 150\sqrt{B_{\text{found}} B_{\text{fixed}}}\,\rho_{\text{proof}} \right] M_{\text{combo}} M_{\text{novelty}} M_{\text{sys}} - 400\max(0,\, T_{\text{dead}} - 5)^2
$$

*Stage 4 anti-reward-hacking 15-minute objective (`SWARM_OBJECTIVE_FUNCTION.md`): clamping survival multiplier $A(t)$ at 0 with quadratic bleed past 5 dead minutes prevents sign-flip reward hacking; bug fixes score $\times 0$ without before/after video proof ($\rho_{\text{proof}}$); touching forbidden user saves or HUD-poisoning triggers instant $-\infty$ halt.*

- `$\max(0, 5 - T_{\text{dead}})$`: Survival multiplier $A(t)$: 5× crit at 0 dead minutes; zeros out at >= 5 dead minutes while $-400(T_{\text{dead}}-5)^2$ drives score deeply negative.
- `$W_k,\; U_{\text{eff}}$`: Effective active ratio $U_{\text{eff}}$ times speed-weighted milestones: steal +150, ignite/seat +200, Pay 'n' Spray GPS +400, +50 per 100 ft closed, verified 0%-HUD V4 clip +800, **car sold +3,000**.
- `$V(t) = 0.65V(t-1) + 0.35r(t)$`: 1 Hz Live Vitality Sparkline (< 0.05 ms CPU): sums progress(0–60)+safety(0–25)+stage(0–15)-stall(0–100)+survival(+20). Triggers Active Survival SF below 40 or 10s slope < -12; busts/wasted/TriLeak slam $V(t) \le 5$.

> **👤 [Human Turning Point · Vic's Decision · 2026-12-25 09:42–11:03 UTC] Human Turning Point #7: Designing S15, Reframing Traps as Survival SF & Pausing Premature V4.0 Training**
>
> Vic personally specified the exact structural ingredients of $S_{15}$ (active uptime ratio, inverse-square milestone speed, bugs found × fixed, `(5 - dead time)` with police arrest counted as death), reframed every dead-time trap as an Active Survival SF learning opportunity (*'every bad situation is something you can learn to escape'*), and specified our 1 Hz CPU-style EMA Vitality Sparkline $V(t)$.
>
> When the AI swarm prepared to launch V4.0 GPU training right away, Vic pulled the strategic brake: *'Feels too early to train—wait until the loop is smooth and every clip is verified.'* That birthed our 10-min run / 5-min F1 pit-stop 12-Hour Sprint cadence.
>
> **Takeaway**: Human intuition on what deserves reward—and the patience to audit data before burning GPU hours—made Stage 4's data flywheel work.

### 12-Hour Sprint (Epochs 01–12): Catching Reward Hacking & Climbing Out of the Trough

Starting Dec 25 at 19:00 UTC+8, the Swarm ran **12 full live epochs** (10 min play + 5 min hotfix pit-stop; Epoch 13 active at archive snapshot). Crucially, **Epoch 01 exposed an immediate scoring loophole**: loose triggers counted repeated door entries as 10 steals and a 1.75× combo (37,098 inflated points). The team locked **Strict Anti-Cheat starting Epoch 06**! Under unvarnished accounting, the scoreboard cleanly exposed collapses in Epoch 08 (174 s unintended pause + 91 s busted + 38 s murky harbor water → -18.78) and Epoch 09 (365 s Slot-2 seawall canal drop → -920.54), guiding rapid pit-stop patches that drove a clean rebound to **Epoch 12's Strict Anti-Cheat peak of 4,903.86 (0.0 s dead-wall marathons, 0 s busted, `A(t) = 3.38×`)**.

> **[Interactive Web Module: `benchmarks_sprint_dashboard`]** — **Empirical Benchmarks, Ablations & 12Hr Sprint Telemetry Dashboard**
> Live SVG charts bound directly to verified research/metrics_data.json spanning Stage 1–3 latency/risk evolution, V3.3 training curves, Epoch 01–12 scores & dead-time breakdown, and V4.0 shard quotas.

#### Stage 4 Scoreboard Progression: E01 Loose Warning → E08 Collapse Lens → E12 Rebound Peak

*Panel 2 momentum derivative dS/dt and Panel 3B dead-time forensics pinpointed exact root causes every 15 minutes.*

- **[Figure · 1400×1000 PNG] [Stage 4 Scoring Baseline (Epoch 01): Legacy Loose Accounting & Reward-Hacking Signal](https://drive.google.com/file/d/14aa1PL80rt9xsA95CiOSPfortOFeAcX1/view)** (`fig_s4_epoch01_scoreboard`): Epoch 01 live vitality scoreboard (S(t) = 37,098.1 after peaking at 136,293 before a 5:00 cliff): loose milestone triggers counted repeated door entries as 10 steals and a 1.75x combo, revealing why honest anti-cheat accounting had to come first. *(Note: Vic's pause-and-measure decision: rather than forcing more blind training cycles, harden the objective function until it cannot be gamed—culminating in Epoch 06 Strict Anti-Cheat.)*
- **[Figure · 1400×1000 PNG] [Stage 4 Honest Scoreboard Microscope (Epoch 08): Unintended Pause & Harbor Water Collapse (-18.8)](https://drive.google.com/file/d/1JV_j_sFSSHNmL6mhID7c_4diDY5VTc-v/view)** (`fig_s4_epoch08_collapse`): Strict scoreboard exposing Epoch 08's second-half bleed: despite 2 early steals and a GPS lock, 174s unintended pause, 91s busted, and 38s murky harbor water pushed T_dead to 5.22 min, zeroing survival multiplier A(t) and dropping final S(t) to -18.8. *(Note: High-SNR debugging lens: Panel 2 momentum derivative dS/dt and Panel 3B dead-time breakdown pinpointed 'Unintended Pause (174s)' as the #1 killer for immediate hot-patching.)*
- **[Figure · 1400×1000 PNG] [Stage 4 Sprint Recovery Peak (Epoch 12): 4,904 Score Under Strict Anti-Cheat & 0s Busted](https://drive.google.com/file/d/1RRPGuQ0yqQ1y1OL1FYXX__IkGqaFoXjE/view)** (`fig_s4_epoch12_recovery`): Cross-epoch Epoch 01–12 overview and Epoch 12 finale: Panel 3A cleanly separates Legacy E01–E05 (slate) from Strict Anti-Cheat E06+ (bright), charting the rebound from E08 (-19) and E09 (-921) to E12's peak of 4,904 (A(t) = 3.38x, U_eff = 51.1%, 0s busted) alongside 7 clean 0%-HUD shards. *(Note: V4.0 readiness milestone: honest objective scoring paired with automated 0%-HUD gold/failure sharding is now operational, unlocking Stage 5 V4.0 model scaling.)*

### Video Forensics & the V4.0 DAgger Data Engine: Catching 34 Fake-30FPS Slideshows

Before packing training shards, a 4-tier forensic audit of 459 total (295 unique) MP4s (`VIDEO_DATASET_VALUE_REPORT.md`) uncovered two critical capture realities: (1) legacy `@MainActor` throttling + `ffmpeg -r 30` had silently produced **34 fake-30FPS slideshows** (true unique FPS 1.0–4.0) that would have poisoned optical flow; and (2) after upgrading to a non-blocking native 60 Hz recorder (50.0+ decoded FPS), odd/even pixel differencing proved **PS5 GTA VI was running in 30 FPS Fidelity Mode** (every 2nd packet duplicates the previous 3D frame), honestly placing all 28 clean unique clips (7,378 unique frames) into `TIER_B_SILVER_30FPS_USABLE` (`TIER_A = 0` until Performance Mode is toggled) while quarantining 5 HUD or anti-theft Pfister EV hijack clips.

**Table 3: Stage 4 Automated V3.4/V4.0 Harvester (harvest_v34_training_data.py) Categories, Preview Yields & V4.0 Quotas**

| Harvest Category | Labeling & Extraction Design | Preview Harvest | V4.0 Target | Targeted Historical Weakness |
|---|---|---|---|---|
| `k6_contrastive_dpo` | Dual-logged `s0_raw_pred` vs `final_safe_action` pairs (688 blocked `rx`, 136 phantom L2, 56 brake overrides) | 1,691 (187 spans) | 12,000 frames | Eliminate unsafe button leaks & phantom braking (Action-DPO) |
| `corridor_dagger_distill` | Clean 0%-HUD 3-in-1 corridor SF driving spans across bridges & traffic | 1,458 (90.1 s) | 18,000 frames | Rule-to-Neural distillation of smooth cornering |
| `pre_crash_and_stuck_10s` | Automated 10-second backward window before crash cuts, wall reverses & hood brakes | 3,256 (19 spans) | 10,000 frames | Break 414-frame (0.4%) crash starvation |
| `ego_speed_zero_calibration` | Stationary/blocked in-vehicle anchors (measured V3.3 P50 stationary bias **0.1727**!) | 227 (13 spans) | 4,000 frames | Stop passing traffic from spoofing neural speedometer |
| `hierarchical_skill_transitions` | 12 canonical SF labels + verified `stage_done = 1` subgoal completion edges | 3,577 (85 eps) | 6,000 frames | Train V4.0 12-SF Skill Router & subgoal termination |
| `auto_sysid_counterfactual_packs` | Wide-road S-curves & brake sweeps tagged **`policyWeight = 0`** for dynamics only | 17 eps (4,716 `pw=0`) | 10,000 frames | Fix Gate A 0.236 px lateral causality without weaving policy |

#### Stage 4 Before-Fix Failure Evidence (Auto-Harvested as High-Value DAgger Shards)

*Every harbor drop or police arrest is now automatically captured with 60 Hz actions to harden V4.0.*

- **[Video · 0:10 · 1280×720] [Stage 4 Evidence Before Fix (Epoch 08): Murky Harbor Water Swim Missed by S1 Classifier](https://drive.google.com/file/d/1O9bSSTJqo253K4QJPOAgusH-zMmaCndC/view)** (`vid_s4_before_fix_harbor_water`): 10-second 0%-HUD failure clip auto-harvested during Epoch 08: murky green harbor water fooled the S1 water classifier (trained mostly on blue ocean frames), accumulating 38s of water dead-time that collapsed survival multiplier A(t) to 0.00x. *(Note: Objective-function payoff: the strict scoreboard immediately flagged the collapse (S(t) = -18.8), auto-packaging this exact clip as a DAgger hard-example and guiding a targeted patch.)*
- **[Video · 0:10 · 1280×720] [Stage 4 Evidence Before Fix (Epoch 12): 1-Star Police Chase Crash & Bust (DAgger Sample)](https://drive.google.com/file/d/1w5wwKR9Dn75a0PagUglya8yIY-DSyP7q/view)** (`vid_s4_before_fix_police_busted`): Auto-captured 10-second police pursuit failure during the 12-hour sprint: under a 1-star wanted level, the vehicle wedges against a storefront and gets busted, recorded alongside synchronized 60Hz action telemetry for V4.0 evasion training. *(Note: Data engine principle: every bust or stall is no longer wasted compute—it is automatically tagged and archived as a high-leverage V4.0 negative/recovery shard.)*

#### Stage 4 Post-Patch 0%-HUD Gold Shards: Bridge Cruise, Autonomous Lockpick & Night Neon

*12 Epochs yielded 94 audited clips, 14 100% 0%-HUD Gold clips (523.6s), 27 Drive-verified archives, and our first 8,969-frame (3.97 GB) V4.0 shard.*

- **[Video · 0:29 · 1280×720] [Stage 4 Gold Shard (Epoch 08 Post-Patch): Black Sedan Clean GPS Bridge Corridor Run](https://drive.google.com/file/d/1RCAqxtZ5SQc_AYRhA2BuvUiNBnbr2o_z/view)** (`vid_s4_gold_epoch08_bridge_run`): 29-second 720p 0%-HUD gold clip captured immediately after Epoch 08 Patch 2: the stolen black sedan tracks the magenta GPS route cleanly across sunlit boulevards and a coastal bridge for V4.0 shard packing. *(Note: 0%-HUD capture discipline: decoupling debug overlays from native recording streams permanently eliminated the visual overlay leakage seen in earlier stages.)*
- **[Video · 0:34 · 1280×720] [Stage 4 Gold Shard (Epoch 11): Autonomous Street Walk → Lockpick Green SUV → GPS Drive](https://drive.google.com/file/d/1hOYuXix8fRZg9LQXtbgiw0RcWwmScm-T/view)** (`vid_s4_gold_epoch11_lockpick_suv`): 34-second zero-intervention run after patching the hotel glass-door trap: the agent autonomously walks downtown, locks onto a parked green SUV, completes lockpick and ignition, and merges smoothly onto the GPS route. *(Note: Flywheel validation: pausing brute-force retraining to harden the scoring loop and autonomous harvester steadily raised clean multi-skill completion rates under Strict Anti-Cheat.)*
- **[Video · 0:45 · 1280×720] [Stage 4 Gold Finale (Epoch 12): Night Neon Silver Fastback Lockpick & Traffic Weave](https://drive.google.com/file/d/1D0xH8Jfp7skePMYSMund3m4Gs-qwqFDV/view)** (`vid_s4_gold_epoch12_night_fastback`): 45-second night finale from Epoch 12: clean lockpick, ignition, and neon-lit downtown traffic weaving in a silver fastback—anchoring the Strict Anti-Cheat recovery peak of 4,904 points (0 busts, 3.38x survival multiplier). *(Note: Stage 5 launchpad: high-contrast night neon traffic shards fill the scarcest OOD distribution gaps, supplying clean fuel for V4.0 world-model scaling.)*

> **⚠️ [Honest Caveat & Limitation · 2026-12-25 22:00 UTC+8] Honest Sprint Tally: 24 Steals, 17 GPS Locks, 19 Survivals—Yet 0 End-to-End Car Sales**
>
> Transparency comes first: across Epochs 01–12 we reliably repeated vehicle theft (24), Pay 'n' Spray GPS locking (17), and survival recoveries (19), with **`TriLeak = 0.0 s`** across all 12 epochs and **0.0 s dead-wall marathons** in Epoch 12—yet **end-to-end car sales inside Pay 'n' Spray remain 0**.
>
> Cumulative dead-time sinks rank cleanly: `stationary_stall` (504 s, e.g. Ryder yellow-roof R-ring & hotel glass alcove), `water` (467 s, led by Ep 09's 365 s canal drop), `unintended_pause` (343 s), `wall_pin` (173 s), and `busted_wasted` (91 s). Closing these sinks before launching V4.0 GPU training is the exact purpose of Stage 5.
>
> **Takeaway**: Holding V4.0 training until we capture clean sell runs, 60 Hz Performance Mode, and +60K balanced frames multiplies our next cloud budget 10×.

---

## 06. Stage 5: V4.0 Causal-Flow Blueprint & Living Roadmap `Stage 5 · V4.0 Blueprint` (To-Do / Living Roadmap)

*Code-ready V4.0 architecture upgrades, +60,000-frame data gates, and an interactive status tracker built to evolve*

> Stage 5 is already materialized in isolated code (`models_v40.py`, `gcp_v40_step2_world_model.py`, `pack_v40_memmap_shard.py`) with strict pre-registered exit criteria—waiting only for our Stage 4 data and live-loop gates to turn green.

### V4.0 Architecture Upgrades: Solving Gate A Causality & Action Jitter by Construction

**Eq. (6)**:

$$
\mathbf{u}_k = \underbrace{\mathbf{u}_{\text{inertia}}\!\big(\mathbf{h}_t, \mathbf{z}_t, \mathbf{z}_{\text{vel}}, \Delta t_k\big)}_{\partial \mathbf{u}_{\text{inertia}} / \partial \mathbf{a}_{\text{exec}} \equiv 0} + \underbrace{\Delta\mathbf{u}_{\text{action}}\!\big(\operatorname{sg}(\mathbf{z}_t),\; \mathbf{a}_{\text{exec}},\; \operatorname{sg}(\mathbf{v}_{\text{ego}}),\; \Delta t_k\big)}_{\mathbf{a}_{\text{exec}}=\mathbf{0} \;\Rightarrow\; \Delta\mathbf{u}_{\text{action}} \equiv \mathbf{0}}
$$

*V4.0 Homogeneous Zero-at-Zero Action-Causal Optical Flow Decomposition (`models_v40.py`): isolates scene inertia from bias-free multiplicative action flow over $K=8$ learned kinematic spatial bases, guaranteeing exact zero-at-zero invariance (< 1e-7 FP32, exact 0.0 FP16/ANE) plus horizontal-flip symmetry $\mathcal{L}_{\text{cf\_sym}}$ to lift Gate A steering divergence from 0.236 px to > 1.5 px.*

- `$\mathbf{u}_{\text{inertia}}$`: Action-blind visual inertia branch absorbing passive ego/traffic motion cleanly.
- `$\Delta\mathbf{u}_{\text{action}}$`: Action-causal flow residual trained with `policyWeight = 0` S-curve SysID packs and $2\times$ mirror symmetry.
- `$\operatorname{sg}(\cdot)$`: Stop-gradient isolation paired with Two-Phase Decoupled Training: Phase A (Ep 1–5) trains pure physics & 11D risk; Phase B (Ep 6–14) freezes Phase A strictly in `.eval()` (0.000000 drift) while converging H=4..8 ActionChunk, K6 Action-DPO, and the 12-SF Skill Router.

**Pre-Registered V4.0 Exit Criteria & Current Open Blockers**

- **Edge Runtime Budget: Apple M4 Pure-ANE < 6.0 ms (0% Metal GPU)** `[L0 Gate]`: `WorldModelV40_CausalFlow_ActionChunk` (< 3.1M) + upgraded Vision encoder (unified ADE20K water re-distillation & DINOv2/SigLIP2 feature evaluation), all bounded heads < 0.005 FP16 MAE.
- **Physics & Calibration Gates: Gate A > 1.5 px, AUC_hard >= 0.85, Zero-Speed < 0.03** `[Physics]`: Fixes V3.3 lateral counterfactual weakness (0.236 → >1.5 px) and stationary speedometer bias (0.17–0.21 → <0.03) with 0.000000 Phase B physics drift.
- **Open Blocker A: Switch PS5 GTA VI to 60 FPS Performance Mode (Unlock TIER_A)** `[Blocked · Vic]`: All 28 clean clips currently cap at 30 Hz (`TIER_A = 0`) due to PS5 Fidelity Mode; requires manual toggle by Vic.
- **Open Blocker B: Repeatable Pay 'n' Spray Car Sales & Multi-Shop Cooldown Routing** `[In Progress]`: As Vic noted on Dec 25, selling to one Pay 'n' Spray triggers a shop cooldown—requiring dynamic multi-shop routing and tracking Shield Retirement (>50% drop in temporary JS SF takeovers).

> **👤 [Human Turning Point · Vic's Decision · 2026-12-25 13:59 UTC] Human Turning Point #8: Spotting Multi-Shop Pay 'n' Spray Cooldowns & Setting V4.0 Graduation Criteria**
>
> While planning Stage 5's repeatable sell loop, Vic caught a real GTA VI game-economy nuance the scripts overlooked: each Pay 'n' Spray enters a processing cooldown after buying a car, meaning multi-cycle autonomy must dynamically route to progressively farther shops—and longer cross-city drives deserve higher driving value weights.
>
> That single domain insight reshaped V4.0's roadmap—adding multi-shop cooldown routing (`V4-07`), gating training on 60 FPS Performance Mode (`V4-03`) and 3×15-min HG-DAgger sessions (`V4-06`), and defining a >50% reduction in temporary SF takeovers as V4.0's graduation bar.
>
> **Takeaway**: Real open-world game mechanics always demand a human designer who actually understands the game so agents never over-optimize wrong assumptions.

> **[Interactive Web Module: `roadmap_v4_board`]** — **Stage 5 (V4.0) Living Roadmap & Interactive Task Board**
> Bound directly to src/data/roadmap_v4.json (4 milestones, 14 concrete tasks). Filter by status/priority/owner, test status changes live in-browser, and click 'Export Updated roadmap_v4.json' to commit back to git.

### Stage 5 V4.0 Living Roadmap Task Table (`roadmap_v4.json`, v4.0-live-2026-12-25)

| ID | Status | Priority | Owner | Task | Metric Target |
|---|---|---|---|---|---|
| `V4-01` | `done` | `P0` | Joint | Lock 100% SF + GF K6 Control, S15 Objective Function & 12Hr Sprint (Ep 01–12) | 94 clips audited, 14 Gold (523.6s, 100% 0%-HUD), 0.0s TriLeak, 27 Drive-verified |
| `V4-02` | `done` | `P0` | AI Swarm | Complete V4.0 Isolated Architecture Code & First 8,969-Frame (3.97 GB) Drive Shard | 8,969 frames (3.9676 GB <= 4.0 GB cap), 441 K6-neg, 128 zero-speed, 1,432 risk-pos |
| `V4-03` | `blocked` | `P0` | Vic | Switch PS5 GTA VI Display Setting to 60 FPS Performance Mode (Unlock TIER_A) | True unique FPS >= 48 FPS verified by K1 Pre-Flight Gate; TIER_A_GOLD_60FPS_TRAIN > 0 |
| `V4-04` | `in_progress` | `P0` | Joint | Eliminate Top-4 Sprint Dead-Time Sinks & Close First End-to-End Car Sale | sells: 0 -> >= 1 verified clean sell/epoch; T_dead < 1.5 min; U_eff >= 65% |
| `V4-05` | `in_progress` | `P0` | AI Swarm | Scale Automated V3.4/V4.0 Harvester to +60,000 Balanced Frames (~182K Total) | +60,000 verified 0%-HUD frames; 0% fake-30FPS; 0% Pfister EV / HUD contamination |
| `V4-06` | `planned` | `P0` | Vic | Run 3x15-Min USB-C DualSense HG-DAgger Human Takeover Sessions | >= 45 targeted human recovery spans (incl. >= 10 clean garage bay entries) |
| `V4-07` | `planned` | `P1` | AI Swarm | Multi-Shop Pay 'n' Spray Cooldown Router & UI-TARS/VLM Static Menu Offload | >= 95% menu/GPS lock success without fragile coordinate heuristics; multi-shop routing active |
| `V4-08` | `planned` | `P0` | AI Swarm | Re-Distill Legacy 97K Cache with Unified ADE20K Water & Fix Stage 0 cam_pose Bug | Val-50 Water IoU 0.1201 -> >= 0.45; Proof 3 top-down F1 0.000 -> >= 0.85 (~15 min L4) |
| `V4-09` | `planned` | `P1` | AI Swarm | Evaluate Decoder-Free DINOv2/SigLIP2 Distillation & ConvNeXt-Pico (~9M) Capacity | Hard-50 3D Depth δ<1.25: 62.89% -> >= 86%; Vision ANE P50 <= 4.0 ms (0% GPU) |
| `V4-10` | `planned` | `P2` | AI Swarm | Offline Data Multiplier Pilot: Bidirectional VPT-IDM & NVIDIA NitroGen Teacher Audit | IDM Val action MAE < 0.05; >= 10x rare night/evasion trajectory expansion |
| `V4-11` | `planned` | `P0` | AI Swarm | V4.0 Phase A Training (Ep 1–5): Pure Physics CausalFlow + Zero-Speed + 11D Risk | Gate A LX +5f diff > 1.5 px (vs 0.236 px V3.3); zero-at-zero < 1e-7; AUC_hard >= 0.85; zero_spd < 0.03 |
| `V4-12` | `planned` | `P0` | AI Swarm | V4.0 Phase B Training (Ep 6–14): Frozen Physics + ActionChunk + K6-DPO + 12-SF Router | Physics drift = 0.000000; stage_done F1 >= 0.88; TriLeak = 0.00%; Val ActMAE < 0.042 |
| `V4-13` | `planned` | `P0` | AI Swarm | Export V4.0 CoreML FP16 Pure-ANE Package & Pass L0 Parity + L1 Golden Replay | M4 Pure-ANE P50 < 6.0 ms (0% GPU); all heads FP16 MAE < 0.005; L1 replay 100% PASS |
| `V4-14` | `planned` | `P1` | Joint | Execute L2/L3 Live Graduated Trials (5m -> 15m -> 60m) & Shield Retirement KPI | JS SF takeover rate -50%; TriLeak = 0.00%; >= 2 verified clean car sales/hour |

---

## 07. Honest Related Work & Red-Team Academic Audit: Could We Have Used Off-the-Shelf Methods? `Related Work & Audit` (2011–2026 Red-Team Audit)

*Placing our 10-day sprint under a 29-paper SOTA microscope—neither excusing missed shortcuts nor understating hard edge walls*

> Vic posed the exact question every serious systems builder should ask: 'Maybe I didn't do this well enough—are there already off-the-shelf methods we could have dropped in while we kept getting stuck?' Auditing 29 verified works (2011–2026) yields an unvarnished two-part verdict.

### Verdict A (Validation): Through Late 2026, No Off-the-Shelf Drop-In Model Works on Black-Box PS5

Every headline game agent in the literature relaxes at least one hard physical constraint our PS5 setup had to satisfy simultaneously. **DreamerV3** (Nature 2025) [[9]](#ref-en-dreamerv32025) needs ~100M accelerated steps (57.9 nonstop days at 20 Hz on 1 PS5) plus programmatic rewards and resets; **Voyager** [[12]](#ref-en-voyager2023) relies on Minecraft's `Mineflayer` RAM/pathfinding API; **CRADLE** [[15]](#ref-en-cradle2024) completes 40-minute RDR2 missions at 2–19 s/step cloud VLM latency (33–300 m blind at 60 km/h); **SIMA 2** (Dec 2025) [[25]](#ref-en-sima22025) runs closed datacenter Gemini weights; and pixel-diffusion world models—**DIAMOND** [[17]](#ref-en-diamond2024) (~10 FPS RTX 3090), **GameNGen** [[18]](#ref-en-gamengen2024) (20+ FPS Google TPU), and **Genie 3** [[14]](#ref-en-genie2025) (24 FPS @ 720p TPU cluster)—cannot fit inside < 7 ms Apple M4 Pure-ANE (0% GPU). Even **NVIDIA NitroGen** (Jan 2026 CVPR Oral) [[26]](#ref-en-nitrogen2026)—the closest open gamepad foundation model (493M SigLIP2 + 16-step DiT trained on 40,000 hrs across 1,000+ games)—is a heavy reactive System-1 reflex model with instruction blindness that cannot run raw at < 6 ms on M4 ANE. Reaching **5.445 ms Pure-ANE (0% GPU)** with explicit Flow-Warp, 11D exogenous PhysRisk, and an auditable Skill FSM in one week is genuinely hard edge embodied-AI work.

### Verdict B (Candid Self-Critique): 8 Mature Off-the-Shelf Methods That Would Have Saved 3–4 Days

> **⚠️ [Honest Caveat & Limitation · 2026-12-25] Brutally Honest Red-Team Audit: 8 Ready-Made Recipes We Should Have Used on Day 1–3**
>
> 1. **HG-DAgger (Kelly et al., 2019) [[4]](#ref-en-hgdagger2019)**: We already built zero-latency USB-C DualSense takeover on Day 1, yet recorded passive smooth driving and a 2.5h unattended marathon instead of harvesting human boundary-recovery takeovers—leaving only 414 crash frames (0.4%) in 101K frames by Stage 3.
>
> 2. **Keep ACT Action Chunking + Temporal Ensembling (Zhao et al., 2023) [[11]](#ref-en-act2023)**: Vic wired `lerobot_ps5/act_server.py` in Stage 1, then we regressed to 1-step `act_cont` in V2–V3.3, inviting steering jitter back until re-planning `act_chunk` for V4.0.
>
> 3. **DINO-WM (2024) [[20]](#ref-en-dinowm2024) / V-JEPA 2 (2025) [[24]](#ref-en-vjepa22025) Decoder-Free Latent Prediction**: Forcing 5.46M ConvNeXt-Femto to hit 33.59 dB no-skip RGB starved Hard-50 3D depth (62.89%). Predicting dynamics over frozen DINOv2/SigLIP2 features with zero RGB decoder preserves geometry cleanly.
>
> 4. **Behavior Trees (Colledanchise & Ögren, 2018) [[3]](#ref-en-bt2018) + Safe RL Shielding (Alshiekh et al., 2018) [[2]](#ref-en-shield2018)**: Locking formal BT modularity and non-negotiable shield authority on Day 1 would have avoided 60% of our Stage 2–3 hybrid tug-of-war.
>
> 5. **OpenAI VPT Inverse Dynamics Model (Baker et al., 2022) [[7]](#ref-en-vpt2022)**: A small bidirectional IDM trained on 2 hours of clean DualSense logs could pseudo-label tens of hours of raw GTA video, breaking rare-event starvation 10× faster.
>
> 6. **UI-TARS (2025) [[23]](#ref-en-uitars2025) for Static Pause/Map Menus**: Pause maps and shop menus tolerate 1–2s latency—ideal for native GUI VLMs on Metal GPU instead of brittle custom menu heuristics.
>
> 7. **Causal Confusion Hygiene (de Haan et al., 2019) [[5]](#ref-en-causalconfusion2019)**: Enforcing exogenous-only risk inputs and zero-homogeneous action residuals from Run 1 prevents both the coasting-crash inversion and Gate A inertia dominance.
>
> 8. **NVIDIA NitroGen (2026) [[26]](#ref-en-nitrogen2026) as an Offline Teacher Prior**: While too heavy for raw < 6 ms ANE execution, fine-tuning NitroGen on cloud GPU and distilling its gamepad motor prior into our 8M student is a major V4.0 win.
>
> **Takeaway**: Remarkably, after a week of hard detours, our architecture converged almost 1-to-1 onto production autonomous driving (**Comma OpenPilot** [[22]](#ref-en-openpilot2025): compact edge perception + multi-horizon TTC + hard `panda` safety firmware + shadow-mode harvesting) plus formal Safe RL Shielding.

**Table 4: Architectural Convergence — Our V3.3 → V4.0 Stack Side-by-Side With Production & Academic Blueprints**

| Subsystem | Comma OpenPilot (Production Driving) | DINO-WM / V-JEPA 2 (World Models) | Safe RL Shielding + BT | Our GTA VI V3.3 → V4.0 |
|---|---|---|---|---|
| Edge Perception | 20 Hz mobile SoC `supercombo` | Frozen DINOv2/`V-JEPA` patches | Modular sensor conditions | **5.445 ms Pure-ANE (0% GPU)**; V4 frozen-feature distill |
| Dynamics & Risk | Multi-horizon path + lead-car TTC | Decoder-free latent dynamics | — | **+1/+5/+10 explicit Flow-Warp + 11D Exogenous PhysRisk** |
| Action Output | Planned trajectory + PID/MPC | MPC / CEM latent planning | Hierarchical reactive BT | V3.3 1-step Shadow → **V4.0 H=4..8 ActionChunk + DPO** |
| Safety & Discrete | Deterministic `panda` safety firmware | N/A (lab robots) | Formal safety shield (0% viol.) | **GF K6 Action Masks (0% TriLeak) + K1–K5 + Skill FSM** |
| Data & Objective | Fleet shadow disengagement harvest | 1M+ hr video pretraining | Shield-override feedback | **$S_{15}$ Objective + 4-Tier Forensics + 6-Shard DAgger** |

> **[Interactive Web Module: `literature_audit_matrix`]** — **Interactive SOTA Literature Audit Matrix (29 Verified Works, 2011–2026)**
> Driven directly from research/literature_matrix.json: filter by Could Have Used Earlier (10), Partial Adaptation (10), or Blocked on PS5 (9) and inspect exact PS5 trade-offs.

---

## 08. Human–AI Collaboration Reflections & Next-Time Game Agent Playbook `Playbook & Reflections` (Retrospective & Playbook)

*Distilling 10 days of human intuition, AI forensic discoveries, and 29 papers into a repeatable Day-0 to Day-7 execution manual*

> The highest-value artifact from 10 days, 159 commits, and hundreds of live runs isn't a single CoreML binary—it is knowing where human systems taste creates 10× leverage over AI swarms, and the exact sequence to follow on Day 0 of your next game agent.

### Complementary Human–AI Leverage Across 10 Days

**Table 5: Verified Human vs. AI Swarm Complementary Leverage (Grounded in Git & Transcript History)**

| Dimension | Human Lead (Vic) Unique Leverage | AI Research Swarm Unique Leverage |
|---|---|---|
| Strategic Pivots & Brakes | Called the Dec 17 custom-WM pivot, Dec 24 -74.1% Swift slimming, Dec 25 100% SF lock, and paused premature V4.0 training | Rapidly materialized isolated pipelines (`models_v40.py`), ran disciplined early stops (V3.2-MH Ep 06), and managed multi-agent leases |
| System & Objective Design | Defined 4-tier goals, invented SF/GF & K6 stage masks, specified $S_{15}$ structure, reframed dead-time into Survival SF & 1Hz Vitality | Formalized anti-hacking math (splitting survival multiplier at 0), built 24-node hot-reload JS engine & 0.05 ms Swift tracker |
| Visual & Domain Intuition | Spotted protagonist self-detection, camera mirror inversion, directed minimap+3D fusion, and flagged multi-shop Pay 'n' Spray cooldowns | Quantified +88 ms 3D vs +243 ms radar damping, 57.24% wall-steer risk, and ±120° complex-moment arrow disambiguation |
| Forensics & Accountability | Demanded timestamped video evidence for every claim and enforced strict player save-slot red lines | Exposed >41 dB grad explosion, 17.5–60× overfit, `ep=46` 3,346 fake keys, 1.78× fake clock, MSE Blur Paradox, coasting shortcut & 34 fake-30FPS clips |

> **🤖 [AI Engineering Discovery · 2026-12-25] Four Counterintuitive Lessons Worth Sharing From the AI Engineering Side**
>
> 1. **Aggregate metrics lie in astonishingly creative ways**: We witnessed 51.60 dB hiding a 24.6 dB latent bottleneck, +10f MSE rewarding flat gray blur, JSON claiming `in_vehicle 25%` while swimming in a canal, and 30 FPS MP4s hiding 1 FPS slideshows. **Without pixel-level and video-level audits, scalar dashboards will systematically deceive you.**
>
> 2. **Data forensics beats raw compute by an order of magnitude**: USD 0 local cleaning in V3.1 improved real steering/throttle accuracy (-29.8% / -42.8%) far more than scaling parameters.
>
> 3. **Apple Silicon Pure-ANE is a genuine edge superpower**: Pinning compact ConvNeXt + attention graphs to `CPU_AND_NE` ran at 4.4–5.4 ms with 0% Metal GPU (2.28× faster than `CPU_AND_GPU`), letting a single Mac mini simultaneously stream 60 FPS Remote Play and control a 3D world.
>
> 4. **Iteration cycle speed sets the ceiling**: Slimming 95K Swift lines to 24K and adding hot-reload JS FSM cut every 'inspect failure clip → patch → verify live' loop from tens of minutes to seconds.
>
> **Takeaway**: Invest first in making failures unmistakable and shortening verification loops—those compound faster than tweaking network depth.

### Next-Time Black-Box Game Agent Playbook (Day 0 → Day 7)

If you launch a brand-new black-box AAA game agent tomorrow, **do NOT wire a Cloud VLM to the steering wheel or train a network from scratch on Day 1**. Execute this exact 8-day blueprint instead:

### Day 0 → Day 7 Engineering Playbook for Your Next Game Agent

*Concrete daily objectives, do/avoid rules, and vetted tools synthesized from our 10-day sprint and 29-paper audit.*

- **Day 0 — Objective Function, Dual-Track 0%-HUD Harness & K1–K5 Kill-Switches (Zero ML)**
  - *Objective*: Guarantee honest scoring, clean training capture, and zero unattended stall marathons before writing a line of PyTorch.
  - *Do*: Define an anti-cheat objective ($S_{15}$); split clean 0%-HUD fMP4 from debug HUD; verify 60 FPS console Performance Mode (>= 45 unique FPS); install K1–K5 kill-switches.
  - *Avoid*: Running unattended multi-hour sessions without visual proof gates or burning debug overlays into the sole recording.
  - *Tools*: Native libchiaki, fMP4 Dual-Track, S15 Objective, K1–K5 Kill-Switches
- **Day 1 — Modular Behavior Tree + Hard Safety Shield + 90-Min Clean Baseline**
  - *Objective*: Separate all four incompatible control regimes on Day 1 and collect schema-verified demonstrations.
  - *Do*: Assign discrete QTEs/recovery to Behavior Trees and hard safety invariants to GF K6 masks; record 60–90 min of multi-condition DualSense demos straight into LeRobot v3.0 Parquet format.
  - *Avoid*: Asking one neural net to juggle QTEs, menus, and driving, or letting uncalibrated policies fight ad-hoc rules.
  - *Tools*: Behavior Trees, GF K6 Shield, LeRobot v3.0, USB-C Passthrough
- **Day 2 — Frozen Foundation Feature Distillation (No RGB Recon) + VPT-IDM Multiplier**
  - *Objective*: Stand on pretrained geometric representations and multiply scarce trajectory labels 10×.
  - *Do*: Distill frozen DINOv2/SigLIP2 spatial features + one unified depth/seg teacher into an edge backbone (ConvNeXt-Pico) with ZERO RGB decoder; train a bidirectional VPT-IDM (MAE < 0.05) to pseudo-label unlabeled video.
  - *Avoid*: Starving a tiny encoder with 33 dB pixel reconstruction or mixing conflicting semantic vocabularies (Cityscapes + ADE20K).
  - *Tools*: DINOv2 / SigLIP2, DINO-WM Recipe, VPT Bidirectional IDM, Optional NitroGen Prior
- **Day 3 — ACT Action-Chunking Policy + 3×15-Min HG-DAgger Takeover Sessions**
  - *Objective*: Achieve smooth, jitter-free, OOD-resilient driving by Day 3 without passive cruise bloat.
  - *Do*: Attach an H = 8–16 ACT Action Chunking + Temporal Ensembling (or 2–4 step Flow-Matching) head; run 3 focused 15-min HG-DAgger runs intervening strictly near curbs/pillars/stalls and upweighting `[t-3s, t+3s]`.
  - *Avoid*: Regressing to 1-step BC regression (jitter + pillar averaging) or recording hours of uneventful straight-road cruising.
  - *Tools*: ACT Action Chunking, 2–4 Step Flow Matching, HG-DAgger Takeover
- **Day 4 — Explicit Flow-Warp World Model + Causal-Confusion-Free Exogenous PhysRisk**
  - *Objective*: Add sharp multi-horizon lookahead and out-of-distribution hazard prediction immune to shortcuts.
  - *Do*: Supervise +1/+5/+10 explicit Flow-Warp; enforce strictly exogenous risk (`d(risk)/d(action) == 0`), zero-homogeneous action residual flow ($\Delta\mathbf{u}(a=0) \equiv 0$), and stationary zero-speed anchors.
  - *Avoid*: Feeding `a_last` into hazard heads (coasting-crash inversion) or trusting raw +10f MSE scores (blur paradox).
  - *Tools*: DIS Flow-Warp, 11D Exogenous PhysRisk, Zero-Homogeneous ΔFlow
- **Day 5 — Async System-2 (UI-TARS Static Menus) + Shadow Dual-Logging**
  - *Objective*: Offload static 2D menus to native GUI VLMs on Metal GPU while harvesting shield overrides automatically.
  - *Do*: Route pause maps and shop menus to UI-TARS / Gemini under Pause-to-Plan; enable Shadow Mode logging `(obs, raw_pred, shield_safe_action, reason)` on every override.
  - *Avoid*: Running VLMs in the 60 Hz inner loop or maintaining fragile coordinate-scraping menu scripts.
  - *Tools*: UI-TARS / VLM S2, Pause-to-Plan, Shadow Dual-Logger
- **Day 6 — Policy-Decoupled Auto-SysID Packs + Offline RL / Action-DPO Distillation**
  - *Objective*: Unlock strong lateral steering causality without teaching the policy to weave, then absorb shields cleanly.
  - *Do*: Capture 15 min of wide-road S-curves/braking (`policyWeight = 0` for world model only); distill HG-DAgger and shield overrides via IQL / AWR + K6 Action-DPO.
  - *Avoid*: Training imitation policies on weave-heavy SysID trajectories or expecting pure BC to erase button leaks.
  - *Tools*: policyWeight=0 SysID, IQL / AWR, K6 Action-DPO
- **Day 7 — L0 → L1 → L2 → L3 Tiered Verification Ladder & Shield Retirement KPI**
  - *Objective*: Graduate models solely on pre-registered pass/fail gates with zero goalpost shifting.
  - *Do*: Run L0 (FP16 MAE <0.005, Pure-ANE <7 ms, counterfactual unit tests) → L1 (0% regression on Golden Failure Replays) → L2 (K1–K5 pre-flight) → L3 (5m/15m/60m live runs tracking revenue & declining shield rate).
  - *Avoid*: Promoting checkpoints on offline validation loss alone or ever disabling permanent K1–K6 invariants.
  - *Tools*: L0 Parity CI, L1 Golden Replay, L2 Pre-Flight, Shield Retirement KPI

---

## Glossary & Notation

- **Apple Neural Engine (Pure-ANE / CPU_AND_NE)**: Dedicated neural accelerator on Apple Silicon. Pinning CoreML to `MLComputeUnits.cpuAndNeuralEngine` enforces strictly 0% Metal GPU utilization, avoiding contention with 60 FPS Remote Play decoding and local VLMs.
- **Latent World Model** (`$W_{\theta}$`): A compact dynamics network predicting future states on a bounded spatial latent grid $\mathbf{z}_{\text{wm}} \in (-4, 4)^{64\times 18\times 32}$ rather than raw pixels, enabling sub-6 ms closed-loop inference.
- **Explicit Optical Flow-Warp** (`$\operatorname{GridSample}(\mathbf{z}_t, \mathbf{G}+\mathbf{u})$`): Predicting a 2D motion field and warping the current latent state via bilinear resampling—defeating the MSE Blur Paradox at $+5/+10$ horizons.
- **11D Exogenous PhysRisk** (`$f_{\text{phys11}}$`): A collision hazard head restricted strictly to upper-hood depth + derivatives (6D), ego-speed (2D), and radial optical-flow divergence (3D)—eliminating raw RGB textures and past-action causal-confusion shortcuts.
- **Skill FSM (SF) & Guard FSM (GF K2–K6)**: Hot-reloadable JavaScriptCore symbolic control layer: SFs orchestrate carjacking, QTEs, GPS locking, and corridor driving; GFs enforce hard safety kill-switches (K2–K5) and 60 Hz per-stage action whitelists (K6).
- **S15 Objective & Live Vitality Sparkline** (`$S_{15},\; V(t)$`): Stage 4's anti-reward-hacking 15-minute run score (combining active uptime, speed-weighted milestones, proof-locked bug fixes, and quadratic dead-time bleed past 5 min) paired with a 1 Hz EMA vitality trace.
- **HG-DAgger (Human-Gated DAgger)**: Interactive imitation learning where the policy drives while a human intervenes solely near unsafe/OOD states, harvesting high-signal recovery trajectories to cut compounding error from $O(\epsilon T^2)$ to $O(\epsilon T)$.
- **Action Chunking (ACT)** (`$\mathbf{a}_{t:t+H}$`): Predicting $H$-step action trajectories blended via exponential temporal ensembling to eliminate single-step control jitter and hesitation.

## Verified References (2011–2026)

1. <a id="ref-en-dagger2011"></a>Ross, S., Gordon, G. J., & Bagnell, D. (2011). *A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning (DAgger)*. AISTATS 2011. [1011.0686](https://arxiv.org/abs/1011.0686) — *Proves the O(εT²) covariate-shift collapse observed in our Stage 2 live marathon.*
2. <a id="ref-en-shield2018"></a>Alshiekh, M., Bloem, R., Ehlers, R., Könighofer, B., Niekum, S., & Topcu, U. (2018). *Safe Reinforcement Learning via Shielding*. AAAI 2018. [1708.08611](https://arxiv.org/abs/1708.08611) — *Formal foundation for GF K6 hard action masks, K1–K5 kill-switches, and shield-override learning.*
3. <a id="ref-en-bt2018"></a>Colledanchise, M., & Ögren, P. (2018). *Behavior Trees in Robotics and AI: An Introduction*. CRC Press / arXiv:1709.00084. [1709.00084](https://arxiv.org/abs/1709.00084) — *AAA game-AI standard directly mirroring our Stage 3–4 hierarchical Skill FSM and Call Graph.*
4. <a id="ref-en-hgdagger2019"></a>Kelly, M., Sidrane, C., Driggs-Campbell, K., & Kochenderfer, M. J. (2019). *HG-DAgger: Interactive Imitation Learning with Human Experts*. ICRA 2019. [1810.02890](https://arxiv.org/abs/1810.02890) — *#1 missed Day-1 workflow: leveraging USB-C DualSense passthrough to harvest boundary takeovers.*
5. <a id="ref-en-causalconfusion2019"></a>de Haan, P., Jayaraman, D., & Levine, S. (2019). *Causal Confusion in Imitation Learning*. NeurIPS 2019. [1905.11979](https://arxiv.org/abs/1905.11979) — *Directly explains V3.3's coasting-crash shortcut (a_last[6]) and Gate A visual inertia dominance.*
6. <a id="ref-en-iql2022"></a>Kostrikov, I., Nair, A., & Levine, S. (2022). *Offline Reinforcement Learning with Implicit Q-Learning (IQL)*. ICLR 2022. [2110.06169](https://arxiv.org/abs/2110.06169) — *Enables safe offline policy improvement from logged shield overrides without risky online RL.*
7. <a id="ref-en-vpt2022"></a>Baker, B., Akkaya, I., Zhokhov, P., Huizinga, J., Clune, J., et al. (OpenAI) (2022). *Video PreTraining (VPT): Learning to Act by Watching Unlabeled Online Videos*. NeurIPS 2022. [2206.11795](https://arxiv.org/abs/2206.11795) — *Non-causal bidirectional IDM can auto-label unlabeled GTA video to expand rare-event data 10×.*
8. <a id="ref-en-uniad2023"></a>Hu, Y., Yang, J., Chen, L., Li, K., et al. (2023). *Planning-Oriented Autonomous Driving (UniAD)*. CVPR 2023 Best Paper. [2212.10156](https://arxiv.org/abs/2212.10156) — *Validates orienting auxiliary perception strictly toward collision risk/planning rather than pixel PSNR.*
9. <a id="ref-en-dreamerv32025"></a>Hafner, D., Pasukonis, J., Ba, J., & Lillicrap, T. (2025). *Mastering Diverse Control Domains through World Models (DreamerV3)*. Nature 2025 (arXiv 2023). [2301.04104](https://arxiv.org/abs/2301.04104) — *SOTA model-based RL blocked from online PS5 training by 100M steps (= 57.9 wall-clock days at 20 Hz).*
10. <a id="ref-en-diffusionpolicy2023"></a>Chi, C., Feng, S., Du, Y., Xu, Z., Song, S., et al. (2023). *Diffusion Policy: Visuomotor Policy Learning via Action Diffusion*. RSS 2023. [2303.04137](https://arxiv.org/abs/2303.04137) — *Solves multimodal obstacle-splitting collisions; a 2–4 step Flow-Matching head fits V4.0 ANE budgets.*
11. <a id="ref-en-act2023"></a>Zhao, T. Z., Kumar, V., Levine, S., & Finn, C. (2023). *Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware (ACT)*. RSS 2023. [2304.13705](https://arxiv.org/abs/2304.13705) — *Action Chunking + Temporal Ensembling built in Stage 1, dropped in V2–V3.3, and restored in V4.0.*
12. <a id="ref-en-voyager2023"></a>Wang, G., Xie, Y., Jiang, Y., Fan, L., Anandkumar, A., et al. (2023). *Voyager: An Open-Ended Embodied Agent with Large Language Models*. TMLR 2024 (arXiv 2023). [2305.16291](https://arxiv.org/abs/2305.16291) — *Mineflayer API unavailable on PS5, yet its verified executable JS skill library mirrors our Skill FSM.*
13. <a id="ref-en-steve12023"></a>Lifshitz, S., Paster, K., Chan, H., Ba, J., & McIlraith, S. (2023). *STEVE-1: A Generative Model for Text-to-Behavior in Minecraft*. NeurIPS 2023. [2306.00937](https://arxiv.org/abs/2306.00937) — *CLIP goal conditioning and hindsight relabeling closely paralleling our CLIP-512 Intent Bank.*
14. <a id="ref-en-genie2025"></a>Bruce, J., Dennis, M., Parker-Holder, J., et al. (Google DeepMind) (2025). *Genie: Generative Interactive Environments (Genie 1, 2 & Genie 3)*. ICML 2024 / DeepMind (2024–2025). [2402.15391](https://arxiv.org/abs/2402.15391) — *Datacenter interactive world simulators (Genie 3: 720p 24 FPS), unsuitable as edge PS5 controllers.*
15. <a id="ref-en-cradle2024"></a>Tan, W., Zhang, W., Xu, X., Xia, H., Ding, Z., et al. (2024). *Cradle: Empowering Foundation Agents Towards General Computer Control*. ICML 2024. [2403.03186](https://arxiv.org/abs/2403.03186) — *Multi-second cloud LMM steps in RDR2 validate why Stage 1 cloud driving failed physically.*
16. <a id="ref-en-sima2024"></a>SIMA Team, Google DeepMind (2024). *Scaling Instructable Agents Across Many Simulated Worlds (SIMA)*. arXiv:2404.10179. [2404.10179](https://arxiv.org/abs/2404.10179) — *Validates pixel-only instruction following in 3D commercial games; closed weights & ~10s horizon.*
17. <a id="ref-en-diamond2024"></a>Alonso, E., Jelley, A., Micheli, V., Fleuret, F., et al. (2024). *Diffusion for World Modeling: Visual Details Matter in Atari (DIAMOND)*. NeurIPS 2024 Spotlight. [2405.12399](https://arxiv.org/abs/2405.12399) — *~10 FPS on RTX 3090 violates M4 <7 ms budgets, yet explains deterministic MSE blur collapse.*
18. <a id="ref-en-gamengen2024"></a>Valevski, D., Leviathan, Y., Arar, M., & Fruchter, S. (Google Research) (2024). *Diffusion Models Are Real-Time Game Engines (GameNGen)*. Google Research (arXiv:2408.14837). [2408.14837](https://arxiv.org/abs/2408.14837) — *TPU-bound DOOM engine; its history noise augmentation inspires multi-step drift suppression.*
19. <a id="ref-en-pi02024"></a>Black, K., Brown, N., Driess, D., Finn, C., Levine, S., et al. (Physical Intelligence) (2024). *π₀: A Vision-Language-Action Flow Model for General Robot Control*. Physical Intelligence (arXiv:2410.24164). [2410.24164](https://arxiv.org/abs/2410.24164) — *Decoupling a slow 3B VLM from a fast 50 Hz Flow-Matching expert mathematically mirrors our S2 + S0 split.*
20. <a id="ref-en-dinowm2024"></a>Zhou, G., Pan, H., LeCun, Y., & Pinto, L. (2024). *DINO-WM: World Models on Pre-trained Visual Features enable Zero-shot Planning*. ICML 2025 (arXiv Nov 2024). [2411.04983](https://arxiv.org/abs/2411.04983) — *Sharpest critique of V3.0: predicting dynamics in frozen DINOv2 space with zero pixel decoding.*
21. <a id="ref-en-lerobot2024"></a>Cadene, R., Alibert, S., Soare, A., Wolf, T., et al. (Hugging Face) (2024). *LeRobot: State-of-the-Art Machine Learning for Real-World Robotics in PyTorch*. Hugging Face Open Source (2024–2026). [Link](https://github.com/huggingface/lerobot) — *Standardized Parquet + MP4 v3.0 dataset contracts adopted in Stage 1 and worth retaining long-term.*
22. <a id="ref-en-openpilot2025"></a>Comma.ai Engineering Team (2025). *openpilot: Edge 20 Hz End-to-End Driving + Deterministic Safety Firmware (panda)*. Comma.ai Production Open Source. [Link](https://github.com/commaai/openpilot) — *Closest production blueprint to our final V3.3→V4.0 hybrid edge perception + hard safety shield stack.*
23. <a id="ref-en-uitars2025"></a>Qin, Y., Ye, Y., Fang, J., Wang, H., et al. (ByteDance Seed) (2025). *UI-TARS: Pioneering Automated GUI Interaction with Native Agents*. ByteDance Seed (Jan 2025). [2501.12326](https://arxiv.org/abs/2501.12326) — *Native pixel-only GUI VLM ideal for offloading static GTA pause maps and Pay 'n' Spray menus.*
24. <a id="ref-en-vjepa22025"></a>Assran, M., Bardes, A., Garrido, Q., LeCun, Y., et al. (Meta FAIR) (2025). *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*. Meta FAIR (Jun 2025). [2506.09985](https://arxiv.org/abs/2506.09985) — *Massive self-supervised video features + 62-hr action predictor without pixel decoders—ideal V4.0 teacher.*
25. <a id="ref-en-sima22025"></a>SIMA Team, Google DeepMind (2025). *SIMA 2: A Generalist Embodied Agent for Virtual Worlds*. Google DeepMind (Dec 2025). [2512.04797](https://arxiv.org/abs/2512.04797) — *Closed datacenter Gemini agent; validates self-rewarding iteration mirrored in Stage 4's S15 scoring.*
26. <a id="ref-en-nitrogen2026"></a>Magne, L., Awadalla, A., Wang, G., Fan, L., et al. (NVIDIA / Stanford / Caltech) (2026). *NitroGen: An Open Foundation Model for Generalist Gaming Agents*. CVPR Oral (Jan 2026). [2601.02427](https://arxiv.org/abs/2601.02427) — *493M open gamepad VLA (40K hrs / 1,000+ games); too heavy raw for M4 ANE, ideal offline teacher for V4.0.*

## Acknowledgments & Citation

Co-authored and empirically cross-audited by Vic Hsu (@vicnobody) and the AI Research Swarm. Every latency benchmark, parameter count, ablation, Epoch 01–12 sprint score, and all 36 curated Google Drive video/figure proofs trace directly to real Dec 16–25, 2026 development logs and verified public literature.

```bibtex
@techreport{hsu2026gta6ps5agent,
  title={Building a Real-Time Black-Box PS5 GTA VI Agent: From Model Stitching and Latent World Models to Objective-Function-First Data Engines},
  author={Hsu, Vic and AI Research Swarm},
  year={2026},
  month={dec},
  note={Interactive Bilingual Technical Report (Dec 16--25, 2026 Sprint Chronicle \& SOTA Literature Audit)}
}
```
