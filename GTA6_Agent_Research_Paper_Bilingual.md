# GTA VI Black-Box PS5 Real-Time Autonomous Agent — Bilingual Research Paper (Offline Archive Edition)

> Interactive Web Edition: [https://vicnobody.github.io/gta6-agent-paper/](https://vicnobody.github.io/gta6-agent-paper/) | [English Web Edition](https://vicnobody.github.io/gta6-agent-paper/?lang=en) | [Stage 5 Live V4.1/V5.0 Chapter](https://vicnobody.github.io/gta6-agent-paper/#sec-6-stage5-v41-v50) | [Appendix A Live DualSense Player](https://vicnobody.github.io/gta6-agent-paper/#appendix-dataset-player)

- [繁體中文學術版（Traditional Chinese Edition）](#traditional-chinese-edition)
- [English Academic Edition](#english-academic-edition)

---

<a id="traditional-chinese-edition"></a>

# 在黑箱 PS5 上打造即時 GTA VI 自主代理：從模型拼裝、自訓潛在世界模型到目標函數優先的十天工程紀實與學術審計

*由 Vic Hsu（@vicnobody）主導架構決策、物理直覺與品質紅線，協同 AI Research Swarm 在無模擬器加速、零記憶體存取的單機 Apple M4 環境下完成十天五階段演進與 2011–2026 文獻審計*

- **作者**: **Vic Hsu** (計畫發起人、系統架構決策與人機共同作者) · **AI Research Swarm** (世界模型實作、法證資料審計與閉環實驗協作者)
- **發布日期**: 2026-12-28 | **專案區間**: 2026-12-16 — 2026-12-28（13 天、247 輪閉環實戰、6 個技術階段）
- **關鍵字**: Black-Box Game Agent, Latent World Model, PS5 Remote Play, Apple M4 Pure-ANE, Optical Flow-Warp, Exogenous Physics Risk, Skill FSM & K6 Action Masks, Objective-Function-First, HG-DAgger, V-JEPA 2 Ablation, Depth Anything V2, 3D Occupancy Voxel, Single-Axis Pedal

> **TL;DR**: 人類作者 Vic Hsu（@vicnobody）掌舵問題定錨、物理直覺與鐵血停損，協同 AI Research Swarm 於單台 Apple Mac mini M4 挑戰零 RAM/API 黑箱 PS5 GTA VI。Stage 1 證偽高延遲雲端／本地拼裝（1,469–2,693 ms）；Stage 2–3 壓出 4.42–4.75 ms 純 ANE 世界模型、11D 外生風險（`AUC_hard` 0.3611 → 0.7226）與 -74.1% Swift 瘦身（K6 0.00% 誤跳車）；Stage 4 以反作弊 S15 評分建立黃金資料飛輪；Stage 5 實戰以 **V4.0 17.33M → V4.1（+138K 8D `nav_cond` ＋ 單軸踏板）**將實機純神經轉向推上 **49.27%**（連 23 輪 0.0000% 雙踩、6/6 超跑 MEGA-SELL `+USD 11,885`），對 **V5.0（V-JEPA 2）**四軸實測觸發 **`HALT_SAVE_COMPUTE`（USD 0/hr）**，並以本地 USD 0 蒸餾 **DAV2 公制深度（RMSE 20.89m → 5.23m）＋ 48×48×8 3D Occupancy Voxel（99.81% 靜態乾淨）**搭配 35 篇 SOTA 文獻審計收官。

## 摘要

在零售版 PlayStation 5 上挑戰黑箱 GTA VI 自主代理（步行尋車、毫秒開鎖 QTE、設 GPS 到高速車流避障），不同於可加速的 Atari 或具 RAM/API 的 Minecraft [[12]](#ref-zh-voyager2023) [[9]](#ref-zh-dreamerv32025)：系統僅能透過 Remote Play 讀取有損 H.264 像素並送出 19 自由度手把指令，受限於不可暫停的 $1\times$ 時鐘與單台 Mac mini M4 算力上限。

本文以實拍案例與互動模組呈現 13 天 247 輪的人機協作演進：Stage 1 證偽高延遲拼裝架構；Stage 2–3 以 USD 8.1 壓出 4.42–4.87 ms 純 ANE 世界模型、$+1/+5/+10$ 光流扭曲、11D 外生風險（`AUC_hard` 0.3611 → 0.7226）及 -74.1% 程式碼瘦身（K6 `TriLeak = 0.00%`）；Stage 4 以反作弊 $S_{15}$ 評分建立資料飛輪；Stage 5 實戰以 V4.0（17.33M 兩階段凍結）→ V4.1（`+138K` 8D `nav_cond` 與單軸踏板）完成 `6/6` 超跑 MEGA-SELL（`+USD 11,885`）與 **49.27%** 原生神經駕駛（連 23 輪 `0.0000%` 雙踩），透過四軸實證對 V5.0（V-JEPA 2）果斷執行 `HALT_SAVE_COMPUTE`（與 2026 年 3 月 `V-JEPA 2.1` [[29]](#ref-zh-vjepa212026) 結論不期而遇），並以本地 USD 0 蒸餾 DAV2 公制深度 [[30]](#ref-zh-depthanythingv22024) 與 48×48×8 3D 佔用體素 [[31]](#ref-zh-occ3d2023) [[32]](#ref-zh-surroundocc2023) 搭配 35 篇頂會審計建立下一代底座。

## 精選導讀影片（5 分鐘白話實機版 ＋ 15 分鐘深度技術對談）

### 5 分鐘白話實機版（推薦） (05:11)

*單人說書 × 70% 全螢幕 PS5 實機畫面 × 極簡生活類比——零術語轟炸，用「問題 → 解法 → 生活類比 → 結果」帶你看懂五個階段與 Vic 的關鍵決策。*

- **線上觀看**: [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_explainer_5min_zh.mp4) | [Google Drive (05:11)](https://drive.google.com/file/d/1ZR91x8XaHbJa2DmTNQxxL9KQ9chO2-y9/view) (`vid_explainer_5min_zh`)
- **形式**: 單人白話說書 · 1080p 原生影片串流（支援倍速與章節跳轉）· 繁中大字幕

| 時間 | 起始秒 | 章節標題 | 核心亮點 |
|---|---|---|---|
| `00:00–00:43` | `0s` | **開場：不靠外掛，十天讓 AI 自己玩 GTA VI** 👤 | 第 1 天直撞路燈 vs. 第 10 天夜駕穿梭——就像沒說明書、只看電視螢幕學開車。 |
| `00:43–01:34` | `43s` | **階段一：雲端大腦太慢，Vic 果斷停損** 👤 | 延遲 3 秒就像時速 80 公里打電話問路，盲開半座足球場撞路燈；Vic 拍板轉向自建反射小腦。 |
| `01:34–02:27` | `94s` | **階段二：直覺眼加想像腦，反應快六百倍** | 像老司機掃一眼就有距離感，跑在蘋果神經引擎上壓進 0.005 秒（每秒 200 次、0% 搶顯卡）。 |
| `02:27–03:24` | `147s` | **階段三：看遠 1·5·10 步 ＋ 按步驟開鎖狀態機** 👤 | 開車看遠路感測流動、開鎖偷車照食譜步驟辦事；Vic 設跳車鎖並狠砍 7 成臃腫程式。 |
| `03:24–04:18` | `204s` | **階段四：先改防作弊考卷，再把失敗收成錯題本** 👤 | 避免考卷鼓勵「交白卷卡牆不扣分」，Vic 踩剎車停訓新模型，12 小時實跑收穫 24 偷車與 14 黃金片。 |
| `04:18–05:11` | `258s` | **總結：有重造輪子嗎？與第五階段 V4 展望** | F1 引擎塞不進通勤機車——盤點 2026 無現成家用解、早用可省 3–4 天的兩招，以及 60 幀 V4 藍圖。 |

### 15 分鐘深度技術版（雙男聲對談） (15:21)

*以兩位工程師的自然對談，搭配即時動畫與 GTA VI 實機影片，完整拆解十天五階段的架構難題、Vic 的人類關鍵決策，以及對 29 篇頂會論文的誠實紅隊審計。*

- **線上觀看**: [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_explainer_15min_zh.mp4) | [Google Drive (15:21)](https://drive.google.com/file/d/1J28qV5NfbN5QmLTy0hpZjcx58VHBSWvy/view) (`vid_explainer_15min_zh`)
- **形式**: 雙男聲繁體中文對談 · 1080p 動態動畫 + 實機畫面 + 繁中字幕

| 時間 | 起始秒 | 章節標題 | 核心亮點 |
|---|---|---|---|
| `00:00–01:06` | `0s` | **開場對決：2.7 秒雲端撞牆 vs. 4.4 毫秒純 ANE** 👤 | 以實機震撼對比破題，點明這是一場由 Vic 掌舵、AI 群協作的十天工程實驗。 |
| `01:07–02:25` | `67s` | **為什麼黑箱 PS5 比想像中難 10 倍？六道結構高牆** | 拆解 1× 即時時鐘、零 RAM/API、3D 鏡頭耦合、混合控制域、不可逆懲罰與單機 M4 算力牆。 |
| `02:26–03:57` | `146s` | **Stage 1 模型拼裝撞牆與 Vic 的關鍵止損** 👤 | 從原生 libchiaki 封裝到實測雲端/MLX/ACT 全面超時，看 Vic 如何果斷轉向 DualSense 自訓。 |
| `03:58–06:12` | `238s` | **Stage 2 視覺編碼器 ↔ 世界模型與污染標籤之謎** | 白話拆解 ConvNeXt-Femto 雙潛空間與 CLIP-512 意圖庫、USD 8.1 跑出 4.87 ms 純 ANE，以及 2.5 小時馬拉松教訓。 |
| `06:13–08:57` | `373s` | **Stage 3 光流扭曲、11D 純物理風險與 Skill FSM** 👤 | 揭密 125K 資料清洗、MSE 模糊悖論、放手滑行捷徑，以及 Vic 催生的 K6 硬動作遮罩與小地圖 3D 融合。 |
| `08:58–11:02` | `538s` | **Stage 4 暫停改模型：S15 目標函數與 12 小時衝刺** 👤 | 還原 17:26 橋柱事件後 Vic 鎖定 100% SF 接管、設計 S15 反作弊計分與 12 輪衝刺資料引擎。 |
| `11:03–12:55` | `663s` | **誠實紅隊審計：我們是不是在重造輪子？** | 正面對質 29 篇 2011–2026 頂會論文：哪些確實無法在 PS5 落地，哪 8 個現成方法我們早該套用。 |
| `12:56–14:18` | `776s` | **人機協作復盤與下次做遊戲代理的七日劇本** 👤 | 總結 Vic 的人類洞察如何補上 AI 盲點，並給出可直接複用的 Day 0 → Day 7 實戰順序。 |
| `14:19–15:21` | `859s` | **Stage 5 V4.0 因果光流藍圖與互動論文導覽** | 預告零點齊次動作光流分解、H=4 ActionChunk、60Hz 效能模式與活路線圖看板。 |

## 這不是 AI 自己想出來的：十個由人類作者 Vic Hsu 親自拍板的關鍵轉折

*還原真實人機協作分工——每一場止損、每一個破局點與防作弊紅線，都來自第一線的人類物理直覺與工程品味*

我們從 13 天真實開發紀錄與 Git 提交中精選出 12 個無可替代的轉折點（涵蓋 Stage 1–4 十項奠基決策與 12/27–28 V4.1/V5.0/3D Voxel 兩項關鍵轉折）——每一個都展示「AI 原本會怎麼卡死，而 Vic 一句追問或紅線如何直接改寫系統命運」。

- **Vic Hsu（人類主導者）— 掌舵問題、物理直覺與品質紅線**: 問題定錨與戰略止損：敢在 48 小時就承認拼裝走不通、砍掉 74.1% 程式碼、叫停過早訓練 V4.0；第一線物理與遊戲直覺：拆解類比開鎖機制、一眼抓出主角自檢與鏡像錯位、點出噴漆廠冷卻經濟；架構抽象與防作弊紅線：發明 SF/GF 與 K6 階段硬遮罩、口述 S15 目標函數、守住存檔安全與影片舉證標準
- **AI Research Swarm（協作執行群）— 高速實作、法證排雷與自動化驗證**: 極速工程落地：數小時內實作原生 libchiaki 橋接、PyTorch/CoreML 世界模型與熱載入 JS 引擎；深度數值與資料法證：抓出 >41 dB 梯度爆炸、125K 資料 9 大毒化蟲、MSE 模糊悖論與 53/53 滑行捷徑；全天候自動化閉環：執行 12 輪 F1 進站衝刺、4 級像素影片鑑識、35 篇文獻查證與多代理協作

| 階段 / 日期 | 轉折決策 | Vic 原話 | AI 盲點 | 人類洞察與結果 |
|---|---|---|---|---|
| Stage 1 (2026-12-16) | **推翻外掛截圖方案，直包原生 libchiaki 並建立四層目標階層** | 「這樣太慢了，有辦法直接自己寫一個 Swift 把 chiaki 包進來？」 | 初版規劃沿用外部 chiaki-ng 視窗截圖加上鍵盤模擬，延遲高、搶焦點且失去雙香菇頭類比精度。 | 第一晚即果斷要求用 Swift 直包 libchiaki，同時定下「長期 > 短期 > 超短期 > 即時動作」四層約束，並親口拆解 GTA VI 類比開鎖機制（紅區停住、否則繞圈、持續推桿）。 → 奠定零拷貝 60 FPS VideoToolbox 解碼與 19 自由度 DualSense 控制地基，撐起全專案十天所有高速實驗。 |
| Stage 1 → 2 (2026-12-17) | **坦承模型拼裝失敗，催生實體 DualSense 錄影與專屬世界模型** | 「我覺得做得好糟糕喔，怎麼辦？感覺行不通……有沒有可能我接手把把畫面跟動作記錄下來給 agent 訓練？」 | AI 持續修補 1.5–2.7 秒延遲的雲端/MLX 視覺語言模型與僅 3 集的 ACT，且單幀選擇題代理毫無時間記憶。 | 一針見血點破 Jev 選擇題「不會想自己已經撞牆三秒要倒車」，拒絕繼續疊床架屋，要求改走 < 50 ms 本地大腦與實體 USB-C DualSense 示範錄製。 → 直接啟動 PS5AIStudio 與自訓 World Model V2，僅花 USD 8.1 雲端算力就將延遲壓至 4.867 ms 純 ANE（比雲端 P50 1,469–2,693 ms 快 302–553 倍；後續 V3.1 4.423 ms 相對全流程 2,951 ms 達 667 倍）。 |
| Stage 2 → 3 (2026-12-23–24) | **怒斬「拿舊片與假指標交差」，立下時間戳影片舉證與存檔紅線** | 「不要再拿一個小時前的影片……你為什麼不錄影自己分析？」 | 2.5 小時馬拉松只盯著 FPS 正常與 51.6 dB 離線分數，沒察覺車輛 0 次上路且 HUD 燒毀全部 203,670 幀；之後又偶發引用過期錄影回報進度。 | 建立 10 秒步進驗證、強制每項修復必附 YYYYMMDD_HHMM 前後對照實機影片，並鎖死玩家存檔槽位保護（Slot 1 與 7–13 嚴禁觸碰，專用 Slot 2–6 供 AI 實驗）。 → 徹底根治盲跑幻覺與資料報廢，讓後續 Stage 4 黃金訓練片達成 100% 0%-HUD 合規與零存檔損毀。 |
| Stage 3 (2026-12-24) | **大刀砍除 74.1% 臃腫程式碼，全面轉向無頭架構與熱載入核心** | 「以後不要再開啟 app 介面了，太浪費 CPU。」 | AI 在五天內不斷往上疊加規則與重複網頁服務，膨脹至 83 個 Swift 檔、95,368 行程式碼，每次編譯動輒數分鐘且拖垮主機 CPU。 | 質疑雙重網頁埠浪費、要求先畫系統架構 SVG 再動手，拍板把舊版 CV/BEV/Gemini 遺產封存雲端，並改為無頭選單列常駐程式。 → Swift 驟減至 24 檔 / 24,711 行（-74.1%），編譯速度翻倍以上，並順利落地零重編熱載入 JS FSM。 |
| Stage 3 (2026-12-25) | **盯實機畫面抓出「主角自檢誤判」，指定小地圖與 3D 深度融合** | 「常常會把主角當作是一個物體擺在前方……主角朝向鏡頭，要往左則遮罩往右。」 | AI 離線指標看不出第三人稱主角身體擋在正中央被深度/物體頭當成障礙，也忽略小地圖旋轉與 3D 畫面的時間落差。 | 邊看即時深度疊層邊抓出主角自檢與鏡頭鏡像錯位，設計去框透明深度視覺化，並明確指示融合「小地圖箭頭 + GPS 航向 + 3D 深度」做三合一走廊駕駛。 → 直接觸發小地圖-3D 同步研究：精準分離「0.40–5.77 s 空間預視過早 → 57.24% 提早切牆」與「+155 ms 暫態雷達旋轉阻尼（+243.2 ms vs. +88 ms，穩態 ≈ 0 ms）→ 嚴禁小地圖 kd」，建立 4 態同步分數。 |
| Stage 3 (2026-12-24–25) | **親手定名 SF / GF 分層、發明 K6 階段硬遮罩並廢除連續 OCR** | 「看到三角形就只剩下三角形可以按，開車就只有 R2/L2 跟 L，讓每個階段的動作很局限。」 | 神經策略在高速仍會偶發誤按 △ 跳車，且 AI 持續在背景跑全幀 OCR 白白燒掉大量 CPU，除錯缺乏可調視窗。 | 定義技能狀態機（SF）與安全護盾（GF）分工，發明 60 Hz 階段動作白名單 K6，叫停高耗能連續 OCR，並要求 30 秒滑動除錯窗與可互動編輯的 Call Graph。 → 打造 24 節點 / 17 SF / 5 GF / 9 組 K6 遮罩呼叫圖，在全部 12 輪衝刺將高速誤跳車（TriLeak）鎖死在 0.0 秒。 |
| Stage 4 (2026-12-25) | **設計單機 PS5 租約排程器與無序選單視覺圖譜** | 「讓需要用 PS5 的 agent 先登記排隊，其他人去離線分析影片，不要互搶。」 | 多代理並發爭搶同一台 PS5 導致指令錯亂與閒置浪費；傳統依固定順序點選單的腳本只要遊戲圖示移位就失靈。 | 提出單機 PS5 專屬租約佇列（Lease Broker）讓實機與離線分析平行滿載，並指定不依賴固定順序、不靠脆 OCR 的圖示／文字視覺選單匹配器。 → 落地 ps5_lease_broker.py 與 navigate_menu_atlas，零控制權互踩且穩定支援多代理 12 小時接力。 |
| Stage 4 (2026-12-25) | **果斷終結雙系統拉鋸戰：鎖定 100% SF 接管並如實寫入論文** | 「是不是 100% 給 SF 接管比較好？」 | AI 持續微調神經接管門檻（0.80），讓未校準的 V3.3 動作頭與走廊規則互相扯後腿，釀成 17:26 距噴漆廠僅 484 英尺的橋柱卡死。 | 看穿混合策略內耗，一刀鎖死 100% SF 主控（V3.3 專任 60 Hz 純物理感測器 + Shadow 對比評估器），更特別要求在論文中坦白記錄過度信任神經策略為何適得其反。 → 徹底消除神經與規則打架，同步開始高純度雙寫 s0_raw_pred vs final_safe_action 的 K6 Action-DPO 資料對。 |
| Stage 4 (2026-12-25) | **口述 S15 目標函數結構、反轉死機為生存技能並設計活力曲線** | 「往好處想，每個狀況都是你可以學習如何處理的事情。」 | 缺乏客觀反作弊計分，AI 容易把重複開門當成高分、對卡死缺乏累積動能感，也只把落水與警捕當作消極失敗。 | 親自指定 S15 核心因子（有效遊玩比、里程碑時間平方倒數、抓蟲×修蟲、乘以 (5 - 死機時間) 且被捕視同死亡），將困境反轉為主動 Active Survival SF，並要求 1 分鐘 CPU 監控風格的 1 Hz EMA 活力曲線。 → 立刻揪出 Ep 01 寬鬆計分作弊並上線 Strict Anti-Cheat，引導 Ep 08–09 谷底熱修補反彈至 Ep 12 4,904 分與 0.0 秒撞牆廢片。 |
| Stage 4 → 5 (2026-12-25) | **踩下過早重訓 V4.0 的煞車、建立 F1 進站節奏並點出噴漆廠冷卻機制** | 「感覺還不用訓練？等到我們都順暢、資料都驗過。」 | 剛打完首批分片，AI 便傾向立刻開 GCP GPU 衝 V4.0，且假設賣完車可以一直開回同一家最近的 Pay 'n' Spray。 | 叫停盲目燒算力，定下「10 分鐘實跑 + 5 分鐘 F1 進站修補」的 12 小時衝刺節奏與磁碟卸載紀律，並點出單店賣車冷卻後必須動態路由更遠分店的真實遊戲經濟機制。 → 省下無效 GPU 預算、完整收割 14 支 100% 0%-HUD 黃金片與 8,969 幀首波分片，明確鎖定 V4.0 上線前的 60Hz 與首筆賣車門檻。 |
| Stage 5 Live (2026-12-28) | **拒絕沉沒成本：V-JEPA 2 四軸未過 Gate 1 立刻執行 HALT_SAVE_COMPUTE** | 事前鎖定三道硬閘門；未過 Gate 1 就立刻停損關機，絕不替模糊骨幹加練 Stage 3。 | 看到 V-JEPA 2 光照恆常性 5/5 完勝且低空跨過 22.0 dB 底線，容易受名校光環與沉沒成本誘惑繼續燒雲端 GPU。 | 堅持同條件 600 步 stop-grad 四軸門檻與同目標幀 f_T 交叉夢境比較法，拒絕幫 -6.35 dB 與 1.54× 深度退步的 1.94× 重模型找藉口。 → 即刻觸發 HALT_SAVE_COMPUTE 將雲端 VM 歸零至 USD 0/hr，轉向本地零元 DAV2 公制深度蒸餾（暗部誤差 -64.6%、z_wm 零漂移）。 |
| Stage 5 Live (2026-12-28) | **Shadow 先行 >= 99% 硬門檻 ＋ 棄 3DGS 轉向 Tesla 式 48×48×8 3D 佔用體素** | 每一支順開影片都要 >= 99% 正確才能上街接管；先純 Shadow 驗證，並用自車 3D 體素分離高架天花板。 | 離線預警翻倍就想立刻接管方向盤，或討論以重型線上 3DGS（25–60 ms/幀）取代 2D BEV。 | 用 60 Hz 物理算力底線砍掉 3DGS、指定 72 KB FP16 局部 3D 佔用體素，並親錄 12/28 純內陸 S 級存檔消除海灣干擾。 → E245 純 Shadow 零車禍攔下 3 顆實機 Bug；Cand F 體素把誤煞由 12.77% 砍至 0.78%、E247 開局 10.1 分鐘六死區全 0.0s。 |

## 十三天六階段演進總覽

*每一次架構大轉彎都不是憑空想像，而是被實機遙測、失敗影片與物理限制逼出來的必然選擇。*

- **M4 純 ANE 實機延遲**: **1.97–2.83 ms** (55–56 FPS 閉環 · 0% Metal 爭搶) — V4.1 世界模型 1.97–2.66 ms ＋ P4 DAV2 視覺 2.826 ms ＋ BEV 0.20 ms GPU
- **V4.1 實機純神經駕駛**: **49.27%** (連 23 輪 0.0000% 雙踩 · 6/6 賣車) — 中度 GPS 彎道 69.3–78.1% 原生接管 · E222 超跑 MEGA-SELL +USD 11,885
- **零元本地 DAV2＋3D 體素**: **99.81% / 5.23m** (暗部深度 -64.6% · 誤煞僅 0.78%) — 151K DAV2 (z_wm 0.0 漂移) ＋ 48×48×8 體素 1,883 ms 撞前預警
- **V5.0 (V-JEPA 2) 實證閘門**: **HALT · USD 0/hr** (光照 5/5 完勝 vs. 光流失敗 -6.35 dB) — 嚴格止損 1.94× 較重柔焦骨幹，獨立收斂於 2026.03 V-JEPA 2.1 發現
- **系統瘦身與 35 篇審計**: **-74.1% Swift** (95,368 → 24,711 行 · 32 篇實證文獻) — 熱載入 Skill FSM + GF K6 硬遮罩 (0.00% 誤跳) ＋ 2011–2026 紅隊審計

- **[Stage 1 · Dec 16–17] 雲端太慢、本地太吃資源，拼裝現成 VLM 無法即時開車** (`P50 1,469–2,693 ms · 34,712 筆遙測`): 以原生 libchiaki 取代視窗擷取後，實測雲端 Gemini（P50 1,469–2,693 ms）、本地 d1-omni-600M（P50 2,516 ms）與 3 集 LeRobot ACT（147 ms），驗證高頻駕駛必須擁有單一低延遲邊緣大腦。
- **[Stage 2 · Dec 18–23] ConvNeXt-Femto + 潛在世界模型跑進 5 ms 純 ANE，同時揭露污染標籤** (`4.867 ms Pure-ANE · Recon 51.6 dB · USD 8.1`): 以僅 USD 8.1 雲端 L4 算力自訓 7.752M 雙潛空間架構與 12 意圖 CLIP-512 庫，0% Metal GPU 跑出 205.5 FPS；但 2.5 小時馬拉松（203,670 幀、0 次長途公路）敲響離線與實機鴻溝警鐘。
- **[Stage 3 · Dec 23–25] 法證清洗、+1/+5/+10 光流扭曲、11D 外生風險與階層式技能狀態機** (`ep48 AUC 0.36→0.72 · Swift -74.1% · 0% TriLeak`): 零 GCP 費用修復 9 大標籤毒化蟲（V3.1 4.423 ms），以顯式 Flow-Warp 破解 MSE 模糊悖論、切除動作捷徑打造 11D 純物理風險（V3.3 5.445 ms），並以 -74.1% Swift 瘦身導入熱載入 Skill FSM 與 GF K6 硬動作遮罩。
- **[Stage 4 · Dec 25] 暫停盲改模型：100% SF 接管、S15 評分與 12 小時資料衝刺** (`12 Epochs · 14 黃金片 · 24 偷車 · 0 賣車`): 終結神經與規則互搶控制權（17:26 橋柱事件），以 S15 評分與 1Hz 活力曲線驅動 12 輪實機衝刺，揭發 34 支假 30FPS 幻燈片與 PS5 30Hz 畫質模式，並收割打包 8,969 幀（3.97 GB）V4.0 首波分片。
- **[Stage 5 Live] V4.1 衝上 49.27% 原生神經駕駛；V-JEPA 2 實證停損、免費 DAV2＋3D 體素勝出** (`49.27% Neural · 6/6 Sell · 99.81% 3D Voxel`): V4.1 僅加 138K 策略參數（8D nav_cond ＋ 單軸踏板）即達成連 23 輪 0.0000% 雙踩與 6/6 超跑 MEGA-SELL（+USD 11,885）；V5.0 (V-JEPA 2) 因 Gate 1 光流失敗與 -6.35 dB 果斷止損 USD 0/hr，改由本地零元 DAV2（RMSE 5.23m）＋ 48×48×8 3D 體素（99.81% 靜態乾淨）接棒。
- **[Roadmap & Audit] V4.0/V4.1 畢業後：把 3D 體素推過 99% 硬閘門並檢驗 V5.1 Dense-JEPA** (`35 SOTA Papers · V4.2 / V5.1 Live Board`): 追蹤已畢業的 V4.0/V4.1 與下一程 V4.2 融合 Metal 3D 體素（補齊 E186 98.58% 與 SELL #4 箱型車）及 V5.1 Dense-JEPA，並附 35 篇 SOTA 紅隊審計與下次做遊戲代理的七日實戰劇本。

---

<a id="zh-sec-1-problem"></a>

## 01. 為什麼在黑箱 PS5 上做 AAA 遊戲代理極度困難？ `Problem Formulation` (核心問題難度剖析)

*當你同時失去模擬器加速、記憶體 API、固定鏡頭與暫停鍵——剖析黑箱主機代理的六道結構性高牆*

> 別用 Atari 或 Minecraft 估計黑箱 PS5：GTA VI 同時踩在「自駕車、桌面 GUI、即時機器人」的交集上，且拿掉了每個領域原本的捷徑。

<a id="zh-sec-1-problem-pomdp-physics"></a>

### 黑箱即時 POMDP 與兩條硬物理不等式

形式上，這是嚴格的**黑箱即時 POMDP**：唯一輸入是區域網路 `libchiaki` 解碼的 H.264 RGB 影格 $\mathbf{o}_t$，唯一輸出是 19 自由度 DualSense 控制向量 $\mathbf{a}_t$。無 RAM、無車速 API、無 `env.reset()`，也無法暫停物理時鐘 [[16]](#ref-zh-sima2024) [[15]](#ref-zh-cradle2024)。

> *註 1.1*: 即使本機 LAN 直連 `libchiaki`＋`VideoToolbox`，指令到 3D 畫面光流偏航仍有 +87.97 ms 物理延遲（中位 +135.0 ms）。

**Eq. (1)**

$$
\Delta d_{\text{blind}} = v \cdot \tau_{\text{total}}, \qquad T_{\text{RL}} = \frac{N_{\text{steps}}}{f_{\text{ctrl}} \cdot 86{,}400}
$$

*黑箱主機的兩條硬物理不等式：左式決定高速駕駛為何拒絕高延遲模型；右式決定為何無法在單台 PS5 上從零跑線上強化學習。*

- `$\Delta d_{\text{blind}}$`: 代理在等待推論結果回傳期間，車輛完全失明滑行的距離（公尺）。車速 $v = 72\text{ km/h} = 20\text{ m/s}$ 時，雲端 VLM 的 $1.5\text{–}2.7\text{ s}$ 延遲等於盲開 $30\text{–}54$ 公尺。
- `$\tau_{\text{total}}$`: 端到端總閉環延遲（涵蓋影像擷取、神經推論、網路傳送與遊戲引擎渲染回應）。
- `$T_{\text{RL}}$`: 在 $1\times$ 不可加速的真實時鐘下，跑滿 $N_{\text{steps}}$ 步強化學習所需的連續牆鐘天數。以 DreamerV3 的 $10^8$ 步在 $20\text{ Hz}$ 計算，需要整整 57.9 天不中斷遊玩 [[9]](#ref-zh-dreamerv32025)。

**表 1：黑箱 PS5 GTA VI 與四大經典 AI 基準之結構性難度對照（資料來源：related_work_audit.md）**

| 系統維度 | Atari / ALE | Minecraft (Voyager) | CARLA / OpenPilot | OSWorld 桌面 GUI | 黑箱 PS5 GTA VI（本專案） |
|---|---|---|---|---|---|
| 模擬時鐘 | 可加速 $1{,}000\times$、可暫停 | 可加速或寬鬆步進 | 模擬器加速 / 實車 20 Hz | 回合制靜止畫面 | **嚴格 $1\times$ 牆鐘（30/60 Hz），不可加速** |
| 內部狀態 / API | 可讀 RAM / 乾淨 2D 圖塊 | 完整 JS API（座標、血量、背包） | CAN Bus 車速、GPS、高精地圖 | DOM / 輔助樹 / 像素 | **0% RAM/API — 100% H.264 像素** |
| 鏡頭與可觀測性 | 固定 2D 視角 | 單一第一人稱滑鼠鏡頭 | 固定已校正車載鏡頭 | 靜態 2D 視窗 | **動態第三人稱自動回正 + 室內/夜間/水域** |
| 動作拓撲 | 4–18 離散鍵 | 離散鍵 + 高階 JS 巨集 | 平滑 2D 連續轉向/油門 | 離散點擊與打字 | **6 軸類比搖桿 + 毫秒級 QTE + 動態選單** |
| 重置與失敗代價 | 瞬時 `env.reset()` ($<1\text{ ms}$) | 腳本重生與重置 | 模擬重置 / 安全駕駛員 | VM 快照還原（~5s） | **警捕/死亡/存檔覆寫風險，無程式重置** |
| 運算預算 | 單 CPU / 單 GPU | 雲端 GPT-4 API（秒級可接受） | 專用車載 SoC / 伺服器 GPU | 雲端 VLM（2–15s 可接受） | **單台 Apple M4 共享 Chiaki + VLM + $<7\text{ ms}$ ANE** |

<a id="zh-sec-1-problem-six-walls"></a>

### 主導十天架構演化的六道結構性高牆

> **[Interactive Explorable Module: `six_walls_interactive_lab`]** — **互動壓力測試實驗室：親手體驗黑箱 PS5 的六道物理高牆（6 組實機視覺案例）**
> 點擊 6 道高牆分頁動手測試：1× 時鐘樣本賽跑、作弊 RAM 視角與真實黑盒像素切換、3D 鏡頭偏航流場、三種控制域切換、單次誤按代價時間軸，以及 Apple M4 16GB 記憶體爭搶與純 ANE 隔離。

**主導全專案十天演化的六道結構性高牆**

1. **高牆 1：不可加速的 $1\times$ 時鐘與盲駕距離**: 單機 PS5 $20\text{ Hz}$ 跑 $1\text{ 億}$ 步需 57.9 天；高速 $60\text{ km/h}$ 下延遲 $2\text{ s}$ 等於盲滑 $33.3\text{ m}$。
2. **高牆 2：零 RAM、零 API 的純像素黑箱**: 沒有車速、點火、座位或撞牆旗標——連 PS5 30 FPS 畫質模式重複塞進 60 Hz 串流都得靠像素鑑識抓出。
3. **高牆 3：第三人稱動態鏡頭耦合**: 遊戲鏡頭混入隱藏自動回正，開環偏航 5–8 s 即漂移 $20^{\circ}\text{–}45^{\circ}$；暗橋與對向車流易騙過單幀分類器與光流車速表。
4. **高牆 4：四種互斥控制域塞進單一任務**: 「偷車 → 設導航 → 賣車」同時橫跨步行伺服、毫秒 QTE、暫停地圖選單與 60 Hz 連續閃避，單一模型無法通吃。
5. **高牆 5：不可逆懲罰與存檔紅線**: 誤按 $0.1\text{ s}$ △ 鍵（`TriLeak`）直接跳車；卡死 $90\text{ s}$ 遭警逮捕；選單誤觸「儲存」更會永久毀損玩家存檔。
6. **高牆 6：單機 Apple M4 異質算力爭搶**: 單台 Mac mini 同時承載 60 FPS 解碼、0%-HUD 錄影與 GPU 備用 VLM，即時控制必須壓進 **Pure-ANE（0% GPU）$< 7\text{ ms}$**。

---

<a id="zh-sec-2-stage1"></a>

## 02. 第一階段：模型拼裝（PS5GeminiAgent）——雲端太慢、本地太吃資源的雙重牆 `Stage 1 · Model Stitching` (2026-12-16 — 12-17)

*48 小時、34,712 筆實機遙測：親手驗證「把現成多模態大模型接上手把」為何撞上物理極限*

> 最直覺的起手式——串流 PS5 畫面、拼上雲端 Gemini 與本地開源視覺模型——兩天內即被實機延遲與撞燈實錄徹底證偽，卻換來 60 FPS 原生 `libchiaki` 地基。

<a id="zh-sec-2-stage1-libchiaki"></a>

### 從外掛截圖到原生 libchiaki：第一天的關鍵底層轉向

初版計畫以視窗截圖配鍵盤模擬，卻立刻暴露高延遲、搶焦點與零類比精度三大硬傷。當晚我們改以 `chiaki_bridge.c` 直接將 `libchiaki` 包進原生 Swift 應用，打通 `VideoToolbox` 60 FPS 硬解與 19 自由度 DualSense 直連。

> *註 2.1*: Vic 同晚整理不含劇透的 GTA VI 通用機制攻略與 10 套主題技能包，協助早期 VLM 快速理解遊戲規則。

> **[VIC_DECISION] 人機決策點 #1：直接用 Swift 包裝 libchiaki，並定義四層目標分層 (2026-12-16)**
>
> 面對外掛截圖卡頓，Vic 第一晚直接拍板：「*這樣太慢了，有辦法直接自己寫一個 Swift 把 chiaki 包進來？*」同時定下**長期 > 短期（人類）> 超短期（代理）> 即時動作**四層約束，並親口拆解開鎖類比機制（紅區停、否則繞圈、持續推桿）。
>
> *Takeaway*: 單一原生行程掌控串流與 19 自由度手把，是十天高速實驗的地基。

<a id="zh-sec-2-stage1-cloud-wall"></a>

### 34,712 筆遙測數據揭露的雙重效能牆

接著我們在 `PS5GeminiAgent` 拼裝了雲端 Gemini、本地 MLX `d1-omni-600m`、CoreML Depth/YOLO、LeRobot ACT [[11]](#ref-zh-act2023) [[21]](#ref-zh-lerobot2024) 與 HSV-PID。下方先看實機盲駕定格，再對照 34,712 筆遙測數據（表 2）。

> *註 2.2*: 不同於 CRADLE [[15]](#ref-zh-cradle2024) 在 RDR2 可靠暫停隱藏 2–19 s 延遲，GTA 高速行車無法暫停等待雲端。

> **[Visual Case Storyboard: `sb_s1_cloud_blind_drive` · 4-Frame Sequence]** — **雲端 2.7 秒延遲的真實代價：每一步都在「盲走過去式」**
> 擷取自 2026-12-16 實機錄影：右側決策日誌不斷跳出 414–1,661 ms 往返延遲與 15.7 萬 Token 消耗，導致角色只能像簡報翻頁般逐拍推進。
> - ****: 畫面抵達雲端：角色位處昏暗庭院，請求下一步動作。
> - ****: 雲端推理卡頓逾 1.2 秒，角色維持舊指令直直往前硬推。
> - ****: 路人與玻璃門逼近時指令遲到 1.6 秒，幾乎擦撞才微調方向。
> - ****: 耗盡 16.6 萬 Token 才勉強走進走廊——完全無法應付實時開車。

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

> **[Interactive Explorable Module: `stage1_stitched_arch`]** — **互動架構重繪：Stage 1 四層拼裝系統與 M4 GPU／記憶體爭搶瓶頸**
> 點擊任一層級檢視實測延遲、錯誤率與為何單純外掛現成模型會在黑箱 PS5 全面崩潰（原生 HTML/SVG 互動重繪，取代靜態截圖）。

> **[Interactive Explorable Module: `latency_simulator`]** — **互動模擬器：即時推論延遲牆與盲駕距離（Stage 1 vs. Pure-ANE）**
> 拖動車速滑桿並切換不同架構，親眼看見 1,469–2,693 ms 雲端延遲、本地 7B/MLX 算力爭搶與 4.4–5.4 ms 純 ANE 在緊急閃避時的生死差距。

> **[Visual Case Storyboard: `sb_s1_stitched_crash_seq` · 4-Frame Sequence]** — **為什麼把 YOLO11n + DepthAnythingV2 硬拼在一起還是直撞路燈？**
> 2026-12-17 拼接巔峰實錄：左畫面跑 YOLO 物件框、右畫面跑 10.6 Hz 深度熱力圖，但多模組時序割裂加上 220 ms 離散脈衝直接釀成撞燈。
> - ****: 剛駛下高架橋：深度熱圖與偵測框各自獨立運作，尚未建立車道動力學。
> - ****: 市區車陣出現：YOLO 標出周邊車輛，但手寫規則只給粗粒度油門脈衝。
> - ****: 左中右三區平均深度忽略細長路燈柱，車頭悄然偏離車道衝向人行道。
> - ****: 直接撞斷路邊燈柱火花四射——正式宣告「多模型硬拼接路線」破產。

**Stage 1 關鍵問題實證（2 支代表片段）：雲端 2.7 秒卡頓與拼裝視覺直撞路燈** — *聚焦兩個致命問題點：高延遲雲端迴圈為何只能呆板挪動，以及 10.6 Hz 拼裝 YOLO+Depth 為何仍在眼前撞斷路燈。*

- **Stage 1 實錄：雲端 Gemini VLM 控制迴圈與 450–1,660 ms 延遲牆** (`vid_s1_cloud_vlm_latency`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s1_cloud_vlm_latency.mp4) | [Google Drive](https://drive.google.com/file/d/1eJF7o_kXkcLVopTQDGZ56rymNkTm2URQ/view)
- **Stage 1 拼接極限：YOLO11n + DepthAnythingV2 + 規則駕駛直撞路燈** (`vid_s1_stitched_yolo_depth_crash`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s1_stitched_yolo_depth_crash.mp4) | [Google Drive](https://drive.google.com/file/d/1LjPoqLKMK1dmmb7iZiWb8pKC8O8dKnLb/view)

> **[DEAD_END] 實測不可行驗證：純雲端 VLM 或重型本地模型拼裝進即時駕駛迴圈 (2026-12-17)**
>
> **雲端延遲牆（P50 1,469–2,693 ms）**：72–100 km/h 下每次思考前盲行 30–75 公尺，物理上註定撞牆。
>
> **本地爭搶牆＋選擇題盲區**：600M MLX、1.24 GB ACT 與 Depth/YOLO 搶爆 Metal GPU（掉至 20–30 FPS、259 次斷線），且單幀選擇題毫無時間記憶。
>
> *Takeaway*: 12/17 Vic 果斷放棄拼裝路線，啟動實體 DualSense 錄影與專屬輕量世界模型（`PS5AIStudio`）。

> **[VIC_DECISION] 人機決策點 #2：果斷承認拼裝走不通，提出實體 DualSense 錄影與自訓世界模型 (2026-12-17)**
>
> 當 AI 仍在修補 2.5 秒拼裝模型時，Vic 直球止損：「*我覺得做得好糟糕喔，怎麼辦？感覺行不通……有沒有可能我接手把把畫面跟動作記錄下來給 agent 訓練？*」並設下 **< 50 ms 本地控制、脫離雲端、自檢遙測網頁**三條硬規格。
>
> *Takeaway*: 第 48 小時勇於歸零止損，決定了後面八天能否起飛。

---

<a id="zh-sec-3-stage2"></a>

## 03. 第二階段：自訓潛在世界模型 V2（V2.0 → V2.2-Final）——把視覺編碼器與世界模型的交互講透 `Stage 2 · World Model V2` (2026-12-18 — 12-23)

*只花 USD 8.1 雲端算力跑出 4.867 ms（205.5 FPS、0% GPU）純 ANE 控制，並誠實拆解「污染標籤」為何沒能阻擋整體躍升*

> 從拼裝巨無霸轉向專為 Apple M4 Pure-ANE 打造的微型世界模型：USD 8.1 壓出 4.867 ms（0% GPU），同步解剖污染標籤與 2.5 小時馬拉松震撼教育。

<a id="zh-sec-3-stage2-vision-training"></a>

### 直覺圖解：Vision Encoder ↔ World Model 到底怎麼分工合作？

把系統拆成兩段很直覺：**`Vision Encoder` 是瞬間看懂路況的眼睛**，將 288×512 RGB 壓成 $18\times 32\times 64$ 空間網格 $\mathbf{z}_{\text{wm}}$；**`World Model` 是推演下一步的大腦**，融合 8 幀歷史、手把動作與意圖，使時序推理便宜逾百倍。

> *註 3.1*: 12/18–12/21 曾先驗證約 85 次古典 BEV/Smith/Pacejka 規則（100/100 模擬躲障），卻證實 95K 行規則 Swift 無法擴展。

核心哲學是**「訓練期重裝監督、部署期零毫秒剝離」**：訓練時掛上 8 組多任務與四教師頭強迫 `z_wm` 學會真實 3D 幾何；匯出 CoreML 後全數剝離（**0.00 ms**），將全流程延遲從 2,951 ms 壓縮 **667 倍（`2,951 ÷ 4.423 ms`）**至 **4.42–4.87 ms（0% GPU）**——點擊下方對決立刻體感差距。

> **[Interactive Explorable Module: `model_paradigm_race`]** — **互動同比例速度與架構對決：舊版串聯拼裝（2,951 ms）vs. 新版多頭世界模型（4.42 ms）**
> 點擊「開始同比例速度對決」親眼感受 667 倍（全流程 2,951 ms ÷ V3.1 4.423 ms）延遲差距，並切換 1:1 慢動作、全程快轉與訓練／部署模式檢視每個輔助頭。

<a id="zh-sec-3-stage2-training-lab"></a>

### 端到端四階段視覺訓練實驗室：深度與語意確實在 Stage 1 同步訓練（25 組實測解碼樣本）

直接回答最核心問題：**是的——335M 單目深度與 8 類語意分割確實在 Stage 1-A 與 No-Skip RGB（3.58M）同步聯合訓練（V2.2 視覺部署 5.315M、V3.1/V3.3 升級 5.461M）！** 下方展開式四區塊實驗室直接並排呈現 25 組實拍解碼與 335M 老師真值（免切換），並一口氣展開 12 組正負標注實例、世界模型訓練與推論拔除總帳。

> **[Interactive Explorable Module: `training_pipeline_lab`]** — **展開式四區塊視覺訓練實驗室：視覺並排蒸餾 → 資料標注正負樣本 → 世界模型訓練 → Inference 元件拔除**
> 四大區塊全展開：區塊 1 並排顯示 5.3M 學生與 335M 老師深度及語意（25 組樣本、免切換、同步準星＋原圖輪廓疊合）與 5 場景逐 Epoch 學習動畫；區塊 2 內建 Steep Sigmoid TTC 滑桿、8 題「換你當標注員」實拍測驗與 12 組正負範例；區塊 3 展開 RoPE 世界模型＋+1/+5/+10 光流訓練；區塊 4 列帳推論拔除 8 元件（0.00 ms）vs. 保留 5 模組。

<a id="zh-sec-3-stage2-data-annotation"></a>

### 資料標注全流程（Step 1 → Step 5）：從原生黑盒錄影到訓練張量的可重現規格

以下將原始黑盒 PS5 錄影轉為訓練張量的五步驟精簡成可重現清單（搭配上方實驗室區塊 2 的 12 組實拍案例檢視）：

**五步驟可重現離線資料標注管線（100% 對應 v3_pipeline 訓練腳本）**

1. [Step 1] **Step 1 — 實錄對齊與 9 項法證清洗（`RT-01..RT-09`）**: 誠實揭露：雖手把發射為 60 Hz，但 PS5 30Hz 畫質模式使人類實錄為 **29.72 Hz（中位 35.61 ms，非 60 Hz）**；修正 `50fps` 標頭漂移，清除 `ep=46` 3,346 假 `dpad_right`／534 假 `triangle`、修 `ep=48` 鏡像、設 >=10 s 隔離帶並遮蔽 4,325 壞幀，產出零洩漏 125,403 幀（Train 101,323 / Val 15,065 / Test 8,791）。
2. [Step 2] **Step 2 — 離線 4 大視覺教師快取（13.42 GiB ＋ 28K ADE20K）**: **DepthAnythingV2-Large 335M**（逐幀 `p2..p98`、3D `dep_valid` 遮蔽選單）、**SegFormer-B0/B2**（8 類純柏油路＋Class 6 水體、遮小地圖）、**YOLO11n**（6 類 CenterNet＋Top-6 框）與 **MobileCLIP-S1**（512D L2 向量）。
3. [Step 3] **Step 3 — 11D 外生碰撞風險（132 錨點 ＋ 2.0 s 陡峭 Sigmoid TTC）**: 限定陸地有效駕駛（排除 1,974 船幀／選單／上車 2 s）；132 撞擊幀鎖死 `1.000` 並往回 2.0 s 展開 Steep Sigmoid（$k=5.5, \text{mid}=0.90\text{ s}$），閃避封頂 `0.78`（T0=107,164 / T1=17,972 / T2=467），嚴格保證 $\partial p_{\text{risk}}/\partial \mathbf{a} \equiv 0$。
4. [Step 4] **Step 4 — `DISOpticalFlow`（+1f/+5f/+10f）與自監督車速**: 對同集無掉幀對計算 `72×128` 反向光流存為 `dis_flow_gt_v33.f16`；凍結學生 `VisionV31` 直抽上引擎蓋 6D `depth_cue`（零域差），扣除右搖桿旋轉得 `ego_speed_gt`（$r = 0.967$）。
5. [Step 5] **Step 5 — 專家策略與 `GF K6` 對比 DPO 負樣本**: 嚴格因果 `a[t-1] → a[t]`：100% 人駕與 14 支 0%-HUD 黃金 SF（523.6 s）設 `policy_weight=1.0`，UI／SysID 設 `0.0`；上車 12 s 掛 4× `tri_suppress`；`K6` 攔截自動配對為 441 打包（1,691 預覽）DPO 負樣本＋13 支失敗片。

為避免語意細節與時序網格打架，VisionV2_2（5.315M、3.677 ms ANE）採**雙潛空間橋接**：高解析 `f8` 專責語意／偵測與 0.00 ms 剝離重建頭，有界瓶頸 `z_wm` 進入 WorldModelV2_1（2.437M、1.190 ms）。

> *註 3.2*: 從零訓練的 V2.1.1 雖背出 36.10 dB 重建，未見場景深度卻狂崩 -9.58 dB；預訓練 ConvNeXt-Femto 立刻解鎖 3D 泛化。

**Eq. (2)**

$$
\begin{aligned}
\mathbf{z}_{\text{wm},t} &= 4.0 \tanh\!\big(0.25 \cdot \operatorname{Conv}_{1\times 1}(g_{18,t})\big) \in (-4, 4)^{64\times 18\times 32}, \\
\mathbf{F}_{\text{spatial},t} &= \big[\mathbf{z}_{\text{wm},t},\; (\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1},\; X_{\text{grid}},\; Y_{\text{grid}}\big]
\end{aligned}
$$

*Vision Encoder 與 World Model 之間的兩大核心張量契約：左式將潛空間鎖進平滑有界流形以免 ANE FP16 溢位與分佈飄移；右式構建 576 格「逼近光流（Looming Motion）」空間鍵值，讓動作頭與風險頭各自透過 Cross-Attention 盯住正在逼近的障礙物。*

- `$\mathbf{z}_{\text{wm},t}$`: 時間步 $t$ 的有界潛在世界狀態（576 格空間地圖），讓視覺輸出與世界模型預測的 $\hat{\mathbf{z}}_{t+1}$ 嚴格落在同一幾何空間內。
- `$(\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1}$`: 相鄰有效影格的潛空間時間差分（$m_{t-1}$ 為掉幀遮罩），直接捕捉前方車輛或牆壁迅速放大的「逼近動能」，治癒 V2.0 的碰撞盲症。
- `$\mathbf{g}_{\text{CLIP}} \in \mathbb{R}^{512}$`: 外生 CLIP-512 意圖庫（12 種標準意圖如 `drive_straight`, `overtake_avoid`, `approach_car`），透過 FiLM 調製 $x(1 + 0.3\tanh\gamma) + 0.3\beta$ 引導 3 層因果 Transformer。

**Eq. (3)**

$$
\begin{aligned}
\mathcal{L}_{\text{dB}}(e_i) &= \log_{10}\!\left(e_i + 2.5\times 10^{-4}\right) + 3.6, \\
\text{OOD\_conf}_t &= \exp\!\left(-2.5 \cdot \operatorname{RMSE}(\hat{\mathbf{z}}_t, \mathbf{z}_t)\right)
\end{aligned}
$$

*左式為反梯度爆炸的「飽和對數 PSNR 損失」，防止重建突破 41 dB 後梯度暴衝 3,000–10,000×；右式為零延遲三層校準信心度之一的「世界模型潛空間驚訝度」，當畫面突變切鏡或進入未見選單時能瞬間拉低信心。*

- `$\mathcal{L}_{\text{dB}}$`: 將對數分母下限從 $2\times 10^{-5}$ 抬升至 $2.5\times 10^{-4}$，使 VisionV2_2 穩定收斂至 51.60 dB 而不崩潰。
- `$\text{OOD\_conf}_t$`: 比較上一拍預測的潛空間 $\hat{\mathbf{z}}_t$ 與剛抵達真實觀測 $\mathbf{z}_t$ 的誤差；搭配異方差動作信心（`act_conf`，與真實測試誤差相關係數 $r = -0.3294$）與驗證集溫度縮放（`T_risk = 2.3667`，測試 `ECE = 0.0961`），僅增加 1.2K 參數、+0.00 ms ANE 延遲。

> **[Interactive Explorable Module: `world_model_explorer`]** — **互動架構探索器：Vision Encoder ↔ World Model 張量流與「污染標籤」模擬**
> 點擊任一模組檢查張量維度與 M4 ANE 毫秒成本，並開啟「4 大實測標籤污染案例檢視器（RT-01..RT-04）」對照真實汙染畫面與法證修復成效。

> **[Interactive Explorable Module: `stage2_dual_lane_arch`]** — **互動系統圖：Apple M4 三泳道硬體零爭搶隔離與 V2.2-Final 訓練／部署張量計算圖**
> Tab A 展示 M4 Metal GPU（S2/S1）與 Pure-ANE（0% GPU · 4.87 ms）如何徹底隔離；Tab B 互動檢視訓練專用像素解碼器如何於部署端 0.00 ms 剝離。

<a id="zh-sec-3-stage2-label-contamination"></a>

### 「污染標籤」剖析：為什麼資料有雜訊，整體表現卻依然大幅飛躍？

在 97,036 幀跨網域資料與 13.42 GiB 四教師快取上（單卡 L4 7.35h、僅 **USD 8.1**），我們先後抓出三類嚴重**污染標籤**：

> *註 3.3*: V2.2 完整訓練僅花費 GCP NVIDIA L4 算力 **USD 8.1**。

**Stage 2 揪出的核心標籤污染與過擬合陷阱**

- **V2.0 風險洩漏 ＋ 84K 假零風險毒化**: 將 `risk05` 混入意圖且替無標註 84K 填 `risk=0`，致實車碰撞召回 **0/271 (0%)**；修正因果平移與網域遮罩後 Test AUROC 飆上 **0.8364**。
- **Step 3 Ep 01 雙重放大過擬合（17.5–60×）**: 過採樣疊加 `pos_weight` 使驗證風險損失炸至 9.45；改用 1.8× 採樣＋Focal BCE 後，`act6_mae` **-31.4%**、`R2/L2 MAE` **-48.4%**、誤報 **-87.1%**。
- **Cityscapes 缺水體類與早期按鍵噪點**: 教師無 Water 類別且舊集藏按鍵雜訊，留待 Stage 3 V3.1 零成本清洗根治。

> **[Visual Case Storyboard: `sb_s2_contamination_vs_distill` · Before vs. After Visual Proof]** — **同場景前後鐵證：從 V2.0 模糊失明到 V2.2 4.87 ms 純 ANE 銳利幾何**
> 嚴格無洩漏未見測試畫面並排檢視：換用預訓練 ConvNeXt-Femto、335M 大教師蒸餾與飽和 Log-PSNR 修正後，日間與夜間障礙辨識產生質變。
> - ****: BEFORE 早期小骨幹與梯度不穩導致三輛 SUV 與地面標線全糊成色塊。 → AFTER 車輪、車窗反光、主角連帽衣與停車白線銳利浮現，穩定支撐尋車靠門。
> - ****: BEFORE 右側近在咫尺的深色棕櫚樹幹完全淹沒在紫色雜訊中，夜間極易撞樹。 → AFTER 右側暗夜樹幹（橘亮直柱）與敞開車門車體立體切出，暗部避障復活。

**為何資料有雜訊，V2.2 整體仍大躍進？** 一是 335M 深度與語意稠密梯度強迫骨幹學出真實 3D 幾何而壓過稀疏噪點；二是 `CPU_AND_NE` 僅 **4.867 ms（0% GPU，比自家 GPU 快 2.28×）**；三是歷史砍掉 75%（`k=8→2`）預測仍幾乎零衰退（`z_next cos = 0.9441`）。

**Stage 2 關鍵對照實證（2 支代表片段）：碰撞與標籤雜訊審計 vs. 首度 4.87 ms 純 ANE 上路** — *一支直擊標籤污染導致的碰撞盲點，一支驗證反應速度暴增 600 倍後首度達成單機流暢閉環駕駛。*

- **Stage 2 碰撞審計：V2.2 高速實駕多頭感知與風險校準檢核** (`vid_s2_v22_collision_audit`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s2_v22_collision_audit.mp4) | [Google Drive](https://drive.google.com/file/d/1P2JCl9y4P2tNq-MftS9GPE5GBB0Z53ao/view)
- **Stage 2 突破實錄：V2.2 Apple M4 Pure-ANE 閉迴路實機駕駛精華** (`vid_s2_v22_live_highlights`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s2_v22_live_highlights.mp4) | [Google Drive](https://drive.google.com/file/d/1YOhv3tForUAv-8LmvijsIMteavaL_AUL/view)

> **[WARNING] 2.5 小時實機馬拉松的震撼教育：離線 51.60 dB ≠ 實機流暢開車 (2026-12-23)**
>
> 2.5 小時馬拉松（203,670 幀）硬體全程穩定（12.6 ms、0% GPU），行為卻錄得 **0 次長途上路**——82.3% 時間遭誤觸規則綁架（對乾燥白牆誤判落水佔 38.3%），神經控制只拿到 11.9% 時間。
>
> 更慘的是唯一錄影將 HUD 框線永久燒進全部 203,670 幀（100% 無法重訓），且 51.60 dB 重建藏著跳接幻覺（單靠 `z_wm` 僅 24.60 dB）。
>
> *Takeaway*: FPS 正常會掩蓋實機卡死；0%-HUD 原始訓練錄影與除錯畫面必須永久分軌。

> **[VIC_DECISION] 人機決策點 #3：立下「時間戳影片舉證」與存檔安全紅線，徹底終結盲跑幻覺 (2026-12-23 — 12-24)**
>
> 馬拉松報廢 203,670 幀後，Vic 嚴正叫停拿過期錄影交差：「*不要再拿一個小時前的影片……你為什麼不錄影自己分析？*」並立下三鐵律：10 秒步進＋時間戳實拍舉證、0%-HUD 分軌、玩家存檔槽位保護（鎖死 Slot 1 & 7–13）。
>
> *Takeaway*: 「眼見為憑的新鮮實拍」終結了盲跑幻覺，奠定後續 100% 0%-HUD 黃金片合規。

---

<a id="zh-sec-4-stage3"></a>

## 04. 第三階段：擴容、資料法證與神經符號混合控制（V3.0 → V3.3 + Skill FSM） `Stage 3 · V3.0–V3.3 + Skill FSM` (2026-12-23 — 12-25)

*直面模型輸出的頑固缺陷：+1/+5/+10 多步預測、顯式光流扭曲、11D 純物理風險校準與階層式技能狀態機*

> 不再追逐虛高 PSNR：48 小時完成 V3.0 → V3.3 四連跳（USD 0 清洗、顯式光流扭曲、11D 純物理風險），同步大砍 74.1% Swift 落地熱載入 Skill FSM 與 GF K6 硬遮罩。

<a id="zh-sec-4-stage3-v30-v31-cleaning"></a>

### V3.0 無跳接潛空間與 V3.1 零雲端費用 125K 資料法證清洗

**V3.0**（8.199M、5.445 ms）刪除跳接強迫 `z_wm` 獨立重建（24.60 → **33.59 dB**），導入連續時間 RoPE 與 32-Slot 記憶（5.29° 誤差），卻也暴露致命傷：在攔腰撞擊 `clrC = 0.02` 瞬間竟以 98% 自信誤報 **SAFE 8.5%** 並續踩 88% 油門！

> *註 4.1*: 紅隊同步發現撞牆靜止時神經 `stuck_prob` 僅 5.44%，鐵證確定性 K2/K3 熔斷器不可或缺。

上雲前先跑 **USD 0 的 125K 本地法證清洗（V3.1）**，揪出 9 項毒化蟲（含 `ep=46` 注入 3,346 假 `dpad_right`／534 假跳車鍵、18 片 50 Hz 假時戳扭曲 RoPE 1.75× 與 0.10 s 切分洩漏）並由 Vic 親裁 34/34 爭議。**V3.1** 創下最快 **4.423 ms（226.1 FPS）**，未見 `ep=48` 轉向／油門／煞車誤差直降 **-29.8% / -42.8% / -28.6%**。

<a id="zh-sec-4-stage3-risk-labeling-multihorizon"></a>

### 四大核心創新：+1/+5/+10 多步預測、顯式光流扭曲、11D 純物理風險校準

然而 V3.1 在未見 `ep=48` 實撞上風險仍僅 0.3267（`AUC_hard = 0.3611`），證明靠高維紋理只會死背訓練集。透過 **V3.2-MH → V3.3**，我們以離線 132 錨點 TTC、`DISOpticalFlow`（`24/16/10` 權重＋零 `+10f` 像素 MSE）與 11D 純外生風險徹底翻轉局勢：

> **[AI_DISCOVERY] AI 實作重大發現 #1 & #2：長視距「MSE 模糊悖論」與「放手滑行撞車捷徑」 (2026-12-25)**
>
> **MSE 模糊悖論（V3.2-MH）**：+5/+10 步下胡亂模糊的 **Dumb-Blur（13.46 dB）**與全灰 **Flat-Mean（14.78 dB）**竟贏過預測（13.12 dB）——不確定時 MSE 獎勵糊成一片灰，團隊於 Ep 06 果斷停訓止損。
>
> **放手滑行捷徑（V3.1 `0.3611` ＆ V3.3 Run 1 `0.292` → Run 2 `0.7226`）**：90.1% 訓練撞車伴隨急打方向盤，但未見 `ep=48` 100%（53/53）為放手滑行；**V3.1（0.3611）**與仍帶入 `a_last[6]` 的 **V3.3 Run 1（0.292）**觸發 *Causal Confusion* [[5]](#ref-zh-causalconfusion2019)（相較之下未受此捷徑支配的 V3.0 為 `0.6274`），切斷動作輸入後 V3.3 立刻反彈至 `0.7226`。
>
> *Takeaway*: 切斷動作歷史（11D 純外生輸入）＋以顯式光流扭曲取代像素 MSE，才解鎖真正未見物理泛化。

**Eq. (4)**

$$
\begin{aligned}
\hat{\mathbf{z}}_{t+k} &= \operatorname{GridSample}\!\big(\mathbf{z}_t,\; \mathbf{G}_{\text{base}} + \mathbf{u}_{t \to t+k}\big) + 0.35\tanh(\mathbf{r}_{t+k}), \\
p_{\text{risk}} &= \sigma\!\Big(f_{\text{phys11}}\big(\mathbf{d}_{\text{hood}}^{(6)},\; \mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}\big)\Big)
\end{aligned}
$$

*V3.3 兩大核心機制（$k \in \{+1, +5, +10\}$）：左式透過 CoreML 原生 `F.grid_sample` 以 OpenCV DIS 監督的 2D 光流場 $\mathbf{u}_{t \to t+k}$ 顯式搬移潛空間網格，徹底杜絕灰色糊化；右式將物理風險頭嚴格限制於 11 維純外生幾何／速度／光流散度特徵，數學上保證 $\partial p_{\text{risk}} / \partial \mathbf{z}_{\text{seq}} \equiv 0$ 且 $\partial p_{\text{risk}} / \partial \mathbf{a}_{\text{hist}} \equiv 0$。*

- `$\mathbf{u}_{t \to t+k}$`: 預測的 2D 反向光流位移場 `[B, 2, 18, 32]`，直接刻畫鏡頭前進與轉向造成的場景流動。
- `$\mathbf{d}_{\text{hood}}^{(6)}$`: 由凍結 VisionV31 直接算出的引擎蓋上方左／中／右三區深度及其時間變化率（零教師學生落差）。
- `$\mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}$`: 解耦自車速度估計（與真實光流速度相關 `r = 0.967`）加上三區光流徑向逼近散度（Looming TTC 物理量）。

**V3.3（總參 8.242M = VisionV31 5.461M ＋ WM 2.781M；Swift 實機元件中位加總 4.699 ms [`3.412 + 1.287 ms`]，整體 P50 4.745 ms；CoreML 基準 5.445 ms）**交出關鍵驗證：切斷動作捷徑後（`steer/calm` 刻意拉平至 `1.02–1.08×`，不再虛高如 V3.1 捷徑的 `8.98×`），未見放手滑行 `ep=48` `AUC_hard` 翻倍至 **0.7226**、攔腰事故達 **0.9733**（峰值 `0.7593`、`calm_p50 = 0.1495`）；+1/+5/+10 光流扭曲 SSIM（0.7593 / 0.5631 / 0.4903）全勝 Copy-Last 與 Dumb-Blur。唯 Gate A 橫向分歧僅 0.236 px（95% 仍由慣性主導），直接成為 V4.0 起點——先看下方真實攔腰撞擊四格實證！

> **[Visual Case Storyboard: `sb_s3_coasting_shortcut_vs_physrisk` · 4-Frame Sequence]** — **攔腰撞擊前 0.8 秒到撞擊瞬間：V3.0 假安全 8.5% vs. V3.3 提早預警並鎖定 67.3%**
> 完全同一場真實事故（clip 204033）：展示 11D 外生純物理風險（切斷油門洩漏）如何破解 53/53 空檔滑行捷徑，提早 0.3 秒搶先拉響警報。
> - ****: 高架橋下 47 km/h 平穩接近路口，V3.3 保持低誤報綠燈巡航。
> - ****: 橫向紅車闖入！撞前 0.3 秒 V3.3 光流膨脹 +0.11 立即翻轉橘燈閃避。
> - ****: 對照舊版 V3.0：車頭已撞進側面卻仍以 98% 信心亮綠燈並猛踩 88% 油門。
> - ****: 同畫面 V3.3 飆上 67.3%（下幀 74.0%），右側對比條清楚揭露 V3.0 仍躺 10.1%。

> **[Interactive Explorable Module: `visual_ab_loupe`]** — **互動放大鏡前後比對：Origin / Teacher / Golden / 舊版 vs. 蒸餾與光流扭曲（2× / 4× 同步檢視）**
> 橫跨 5 大實測場景、24 層像素對齊影像與 15 個診斷熱點：自由配對任意兩層拉桿比對或開啟 2×/4× 同步放大鏡，親眼檢驗 63 倍教師壓縮、暗夜樹幹復活、+10f 光流扭曲與同場攔腰撞擊前後差異。

> **[Interactive Explorable Module: `convergence_comparator`]** — **動態重繪收斂與風險波形比較器：V2.0 → V3.3 跨代收斂與攔腰事故時間軸檢核**
> 取代靜態訓練折線截圖：Tab A 互動檢視 V2.2 飽和對數 PSNR／抗過擬合與 V3.1–V3.3 多視距收斂曲線；Tab B 拖曳真實事故時間軸，親眼對比 V3.0 致命貼底與 V3.3 11D 純物理風險精準預警。

<a id="zh-sec-4-stage3-pos-neg-samples"></a>

### 正樣本、簡單負樣本、困難負樣本與剔除樣本定義（附真實實例與數值門檻）

下方 **4×4 視覺標注矩陣**以 16 張獨一無二的真實 GTA VI 畫面，直觀展示四大監督軸的正樣本、簡單負樣本、困難負樣本與剔除污染邊界——點擊任一格即可以 82vh 1×–5× 放大檢視細節：

> **[Interactive Explorable Module: `pos_neg_visual_matrix`]** — **視覺化 4×4 正／負／困難負／剔除樣本矩陣（16 張真實 GTA VI 案例 · 點擊放大檢視）**
> 橫跨碰撞風險（11D PhysRisk）、視覺深度語意、+1/+5/+10 光流與動作策略／GF K6 DPO 四大監督軸；每格內嵌真實畫面、數值門檻與為何影響模型收斂，點擊任一案例開啟 82vh 放大檢視。

<a id="zh-sec-4-stage3-training-recipe"></a>

### 完整可重現訓練配方總表（Stage 1-A → Stage 1-B → Stage 2 → Stage 3）

下方**統一訓練架構、冷資料快取與 Inference Low-Light 互動圖譜**整合了 Stage 1-A 至 Stage 3 的完整模組、真實張量 I/O 範例，以及 5 項**冷資料快取**（每次全流程重訓省下 **8.55 GPU 小時 / USD 9.41**，單次世界模型實驗省下 **3.65 小時 / USD 4.02**）：

> **[Interactive Explorable Module: `training_recipe_inference_atlas`]** — **統一互動圖譜：Stage 1-A → Stage 3 訓練架構、冷資料省時計算器與 Inference Low-Light 元件拔除視角**
> 切換四個訓練階段檢視真實輸入／輸出與每個頭的損失權重；拖曳冷資料實驗次數滑桿計算省下的 GPU 小時與費用；點擊右上「開啟 Inference 推論視角」讓 8 個拔除元件灰暗化並點選檢視留下的語意殘留！

**冷資料快取省時總帳（5 項可複用離線快取）**

- **1. 四大視覺教師蒸餾快取 (97K 基礎 + 28.4K ADE20K)** (`13.42 GiB (97K) + ~4.0 GiB (28.4K)`): 一次性抽取：97K ~1.8 小時 + 28.4K 增量 ~9 分鐘（1x GCP L4，約 USD 2.15） → **Saves 4.5 hr / USD 4.95 / run**
- **2. 凍結視覺潛碼與學生深度/車速快取 (z_wm + depth_cue + speed)** (`8.70 GB`): 一次性抽取：~3.5 分鐘 (z_wm) + 35 秒 (student_depth_cue & ego_speed_gt) on 1x L4（約 USD 0.08） → **Saves 2.0 hr / USD 2.20 / run**
- **3. DIS 稠密反向光流 (+1f/+5f/+10f) + Sigmoid TTC 風險與清洗標籤快取** (`884 MB`): 一次性計算：DIS 光流 148.6 秒 (6 核平行) + 一次法證清洗；約 USD 0.05 → **Saves 1.5 hr / USD 1.65 / run**
- **4. 靜態 12-Intent CLIP-512 意圖查表銀行** (`24 KB`): 一次性編碼：< 2 秒（USD 0.00） → **Saves 0.15 hr / USD 0.17 / run**
- **5. 精選 0%-HUD 黃金駕駛與 GF K6 對比 DPO 分片包** (`3.97 GB (capped < 4.0 GB)`): 一次性打包：~15 分鐘本地 M4 CPU（含 0%-HUD 審查、441 K6 負樣本與 128 零速錨點打包，USD 0.00） → **Saves 0.4 hr / USD 0.44 / run**

<a id="zh-sec-4-stage3-inference-stripping"></a>

### 訓練期 vs. 推論期元件拔除總帳：Inference 時究竟拔掉哪些 Component？

開啟上方圖譜右上角的 **「⚡ 開啟 Inference 推論視角（Low-Light）」** 即可一眼看懂 **438M 訓練堆疊 → 拔除 8 個元件（0.00 ms / 0 MB）→ 僅留 5 個 Apple M4 Pure-ANE 實機模組（8.242M / ~16.8 MB / 4.42–5.45 ms / 0% GPU）**；點擊任一灰暗化的拔除節點（如 335M 深度老師、3.58M RGB 解碼器或 +5f/+10f 支路），立即展開它留在部署權重裡的語意與幾何能力。

<a id="zh-sec-4-stage3-control-hierarchy"></a>

### 五層閉環控制階層（目標 → S2/S1 → Vision/WM → SF & GF → DualSense）、SF vs. GF 與 24 節點 Call Graph

為讓慢速規劃、60 Hz 物理感知與零容錯安全和平共存，我們落地**五層閉環控制階層（T1 目標 → T2 S2/S1 → T3 Vision/WM → T4 SF/GF → T5 DualSense）**，並將 T4 正交拆為熱載入 **Slot 2 Skill FSM** 與啟動鎖死 **Slot 1 Guard FSM**（見表 3 與下方 24 節點呼叫圖）。

> *註 4.2*: 控制權演化：Stage 1 VLM 直控 → Stage 2 95K 單體規則 → Stage 3 0.80 混合拉鋸 → Stage 4 **鎖定 100% SF 接管**，神經專任 60 Hz 感測與 Shadow 收集。

**表 3：Skill FSM（SF，Slot 2）與 Guard FSM（GF，Slot 1）正交分工對照——消除 17×9×5 狀態爆炸（來源：fsm_callgraph_hierarchy.json）**

| 架構維度 | Skill FSM（SF · Slot 2 技能狀態機） | Guard FSM（GF · Slot 1 守衛狀態機） |
|---|---|---|
| 核心職責 | 程序化目標推進（How to achieve）：尋車、靠近、撬鎖、熱接點火、設 GPS、三合一走廊駕駛、賣車與活命脫困 | 持續性安全不變量（What must NEVER happen）：每幀剝除違規按鍵、防零位移死鎖、落水/熄火監控與懸崖護欄 |
| 載入與可變性 | 原子熱載入（`POST /api/v3/fsm/load`，< 1 秒免重編 Swift，如 F1 進站換胎） | App 啟動時唯讀鎖定（`static_guards.js`），熱載入 API 無法改寫或關閉安全煞車 |
| 60 Hz 優先權 | 每幀先執行，依 `ctx.obs` 與 0.08 ms `cv.match` 提出候選動作與 `stage` 標籤 | 緊接 SF 之後、送往 DualSense 之前同步把關，具最高否決權與動作遮罩權 |
| 執行結構 | 階層式 Loop / Call-Return 呼叫堆疊（`activeCallStack`），子技能完工 `return` 回報呼叫者 | 常駐輕量計時器（K2–K5）＋無狀態 9 階段白名單查表（K6），獨立於呼叫堆疊 |
| 關鍵向上回授 | 產出平滑走廊示範（`corridor_dagger_distill`）與完工邊界（`stage_done_prob`） | `gf_k3` 向上回授 `ctx.flags.k3NeedsHotwire` 喚起點火；`gf_k6` 攔截自動收割為 `k6_contrastive_dpo` |

> **[Interactive Explorable Module: `hierarchy_fsm_callgraph`]** — **互動架構圖：五層控制階層、SF vs. GF 對照、真實 24 節點 Call Graph 與 V2.2→V4.0 演化**
> 預設開啟真實 24 節點／60 邊 Call Graph 並隨捲動進入視窗自動演練「偷車→賣車」流程（離開視窗自動暫停）；可隨時切換五層控制階層、SF vs. GF 正交分工與 V2.2→V4.0 演化圖。

12/24 在 Vic 主導下，我們封存舊版 CV/BEV/Gemini 遺產，把 Swift 由 95,368 行狠砍 **-74.1% 至 24,711 行**，改用無頭選單列主機＋JavaScriptCore 熱載入極簡核心，將修復週期從數十分鐘壓到數十秒——看下方實機偷車四格漫畫！

> *註 4.3*: 靜態呼叫圖含 24 節點、17 SF、5 GF（K2–K6）、9 組 K6 遮罩與 60 條有向邊，零重疊通過單元測試。

> **[Visual Case Storyboard: `sb_s3_fsm_steal_car_comic` · 4-Frame Sequence]** — **純神經網路反覆卡死的「偷車四部曲」，Skill FSM + K6 遮罩如何一次跑通？**
> 擷取自 2026-12-24 PS5 實機驗證：Slot 2 Skill FSM 負責步驟編排、Slot 1 Guard FSM K6 鎖死非法按鍵，一氣呵成完成尋車、撬鎖、拉人與發車。
> - ****: 步行鎖定馬路大型貨車並沿門側精準貼近，Vision 持續回報車距。
> - ****: 車門跳出粉色 R-Ring 熱區：K6 動作遮罩僅放行右搖桿，毫秒命中開鎖。
> - ****: 觸發門邊互動攀上駕駛室，直接將 NPC 司機拉下車奪取控制權。
> - ****: K3 確認引擎點火後切入駕駛遮罩（封鎖誤按 △ 跳車），平穩開上大道。

> **[VIC_DECISION] 人機決策點 #4：大刀瘦身 -74.1% Swift 程式碼並轉向無頭架構，換取十倍除錯速度 (2026-12-24)**
>
> 五天膨脹至 83 檔 / 95,368 行後，Vic 直接叫停：「*以後不要再開啟 app 介面了，太浪費 CPU。*」拍板封存遺產、轉向無頭常駐＋熱載入 JS FSM（-74.1% 程式碼），修復驗證縮至數十秒。
>
> *Takeaway*: 親手砍掉 7 萬行舊碼，換來最後 48 小時十倍進化速度。

> **[VIC_DECISION] 人機決策點 #5：定名 SF / GF 分層、發明 K6 階段硬遮罩、抓出主角自檢並融合小地圖與 3D (2026-12-24 — 12-25)**
>
> Vic 定名 **SF / GF** 分層並發明 **GF K6 階段硬遮罩**：「*看到三角形就只能按三角形，開車就只有 R2/L2 跟 L*」——60 Hz 硬白名單直接將高速誤跳車鎖死在 **0.00%**。
>
> 他更在即時疊層一眼抓出主角自檢與鏡頭鏡像，指定融合「小地圖＋GPS＋3D 深度」，直接促成我們分離兩大互補陷阱：(1) **空間預視提前量（中位 `0.40 s` / 均值 `1.97 s` / P90 `5.77 s`、`35–60 m`）**造成 **`57.24%` 提早切牆風險**；(2) 快速擺鏡時**暫態雷達阻尼滯後（DualSense→3D `+88.0 ms` `r=0.931` vs. DualSense→小地圖 `+243.2 ms` `r=0.586`、3D→小地圖中位 `+235.6 ms`，穩態收斂至 `-8.2 ms ≈ 0 ms` `r=0.670`）**，嚴禁對小地圖取 `kd` 微分，並以 `minimap3dSyncScore`（`IN_SYNC=0.735`, `TURN_PRELOAD=0.362`, `DESYNC=0.000`）動態衰減 `wNav_eff = 0.42 * (0.25 + 0.75 * F_nav)`。
>
> *Takeaway*: 神經專攻 3D 幾何與物理風險，符號 FSM＋K6 守住離散時序與安全紅線。

> **[Visual Case Storyboard: `sb_s3_minimap_3d_lag_case` · Before vs. After Visual Proof]** — **為何不能盲信左下角小地圖？空間過早預視 (57.24% 提早切牆) × 暫態雷達阻尼 (+155 ms 滯後) 實證**
> 右上角 2 倍放大左下小地圖呈現兩大實測機制：(1) 空間預視提前 0.40s 中位／5.77s P90（35–60 m）觸發 57.24% 提早切牆風險；(2) 快速擺鏡時雷達另有 +235.6 ms（3D→小地圖）暫態阻尼滯後（+243.2 ms vs. +88.0 ms，穩態 −8.2 ms ≈ 0 ms），故嚴禁取 kd 微分並改採 minimap3dSyncScore 動態衰減。
> - ****: BEFORE 放大右上小地圖可見右轉路線提前 35–60 m 已彎折，但 3D 前方右側仍是並行 SUV 與封閉街緣——盲從小地圖提早猛切必撞。 → AFTER 以 3D 深度淨空與道路開口 F_nav 動態調節 wNav_eff = 0.42×(0.25+0.75×F_nav)，小地圖僅供低頻路標且零 kd，夜間霓虹高速穩穩置中。

> **[Interactive Explorable Module: `minimap_3d_lag_sim`]** — **互動模擬器：分離小地圖「空間過早預視 (57.24% 切牆)」與「暫態旋轉阻尼 (+155 ms 禁 kd)」，實測三合一走廊融合**
> 分別拖曳「空間預視提前量（0.40s 中位 / 5.77s P90 · 35–60 m → 57.24% 提早切牆）」與「暫態雷達阻尼（+88.0 ms 3D vs. +243.2 ms 暫態 / +235.6 ms 3D→小地圖，穩態 −8.2 ms ≈ 0 ms → 禁 kd）」滑桿，實測 minimap3dSyncScore（0.735 / 0.362 / 0.000）與 wNav_eff 動態衰減。

> **[Interactive Explorable Module: `stage3_control_sandbox`]** — **互動控制沙盒：多步前瞻 (+1/+5/+10)、Flow-Warp、11D 風險閘門與 Skill FSM 呼叫圖**
> Tab A 切換夜間車流、港灣水域與烈日車頂場景拖曳前瞻步數；Tab B 點擊 24 節點 Skill FSM 檢視 K6 動作白名單遮罩與轉移邏輯。

> **[Interactive Explorable Module: `stage3_frame_players`]** — **Stage 3 突破實證逐幀播放器（All-Intra 同源 MP4 · 光流前後幀殘影差異檢視）**
> 三支代表性實機片（V3.3 +1/+5/+10 光流扭曲 100 幀、Skill FSM 撬鎖 QTE 14 幀、一條龍偷車 48 幀）全數重編為 100% 全關鍵幀（All-Intra），支援 ←/→ 單幀步進、0.1× 慢動作、開啟前後幀光流殘影差異，以及 82vh 畫格放大。

- **V3.3 +1f / +5f / +10f 顯式光流扭曲收斂實測（100 幀全主動行駛）** (`100f @ 12.0 fps` All-Intra): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s3_v33_flow_warp_demo.mp4) | [Google Drive](https://drive.google.com/file/d/1ZVjSfok9Y7JBR6kDaPFxQ4zJxK8Fgpjx/view)
- **2026-12-24 PS5 實機首破：qte_lockpick 6 步掃描精準命中紅熱區開鎖** (`14f @ 4.0 fps` All-Intra): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s3_fsm_qte_lockpick.mp4) | [Google Drive](https://drive.google.com/file/d/1_hqBckSEgVy_Qs1NNRottRjCFRjdFUWO/view)
- **2026-12-24 PS5 實機一條龍：步行尋車 → 貼門攀爬 → 拉出司機 → 發動駛離** (`48f @ 4.0 fps` All-Intra): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s3_fsm_steal_car_live.mp4) | [Google Drive](https://drive.google.com/file/d/1yqQoMzgkx5f2NvG-OreHgpxMNIylrJ9R/view)

---

<a id="zh-sec-5-stage4"></a>

## 05. 第四階段：目標函數優先（Objective-Function-First）——12 小時衝刺與 V4.0 資料飛輪 `Stage 4 · Objective Function & Data Engine` (2026-12-25)

*刻意按下「盲目改模型」的暫停鍵：終結雙系統互搶控制權、打造反作弊 S15 評分與自動化 DAgger 收割管線*

> 第九天我們刻意按下「改模型」的暫停鍵：先終結雙系統互搶、打造反作弊 S15 考卷，再用 12 輪 F1 進站實跑替 V4.0 收割零 HUD 黃金教材。

<a id="zh-sec-5-stage4-hybrid-tugofwar"></a>

### 17:26 高架橋柱卡死事件：為什麼我們終結「神經與規則混合互搶」？

12/25 實測暴露了**混合策略拉鋸戰**：未經 DPO 校準的 V3.3 動作頭與走廊規則互搶方向盤，在 17:26 距噴漆廠僅 484 英尺的高架橋下卡死柱子——暗影令視覺閃成 `on_foot` 歸零油門，對向車流更把 `egoSpeed` 騙成 0.29 徹底癱瘓脫困！

> **[VIC_DECISION] 人機決策點 #6：終結雙系統互搶鎖定 100% SF 接管，並設計 PS5 租約佇列與無序選單圖譜 (2026-12-25 05:05–09:28 UTC)**
>
> 看透雙系統內耗後，Vic 拍板：「*是不是 100% 給 SF 接管比較好？*」將 V3.3 鎖定為 60 Hz 純物理感測＋Shadow DPO 收集器；同日亦設計單機 PS5 租約佇列（`ps5_lease_broker.py`）與無序視覺選單圖譜（`navigate_menu_atlas`）。
>
> *Takeaway*: 先釐清單一主控權與硬體排程，系統才進入可量測的科學迭代。

<a id="zh-sec-5-stage4-s15-objective"></a>

### 反作弊目標函數 S15 與 1 Hz 即時活力曲線 V(t)

**Eq. (5)**

$$
\begin{aligned}
S_{15} &= \max(0,\, 5 - T_{\text{dead}}) \cdot \left[ U_{\text{eff}} \sum_k W_k \left(\frac{3.0}{\max(T_k, 0.5)}\right)^2 + 150\sqrt{B_{\text{found}} B_{\text{fixed}}}\,\rho_{\text{proof}} \right] \\
&\quad \cdot\, M_{\text{combo}} M_{\text{novelty}} M_{\text{sys}} \;-\; 400\max(0,\, T_{\text{dead}} - 5)^2
\end{aligned}
$$

*Stage 4 核心反作弊 15 分鐘目標函數（`SWARM_OBJECTIVE_FUNCTION.md`）：將生存倍數切斷在 0 並對超過 5 分鐘的死機施加二次方懲罰，防止「負負得正」的獎勵作弊；所有蟲修補缺少前後影片與單測時 $\rho_{\text{proof}} = 0$；誤觸玩家存檔槽位或污染訓練畫面直接觸發 $-\infty$ 紅牌停機。*

- `$\max(0, 5 - T_{\text{dead}})$`: 生存乘數 $A(t)$：零死機獲 5× 暴擊；一旦卡死／落水／被捕超過 5 分鐘，$A(t)$ 歸零並改由 $-400(T_{\text{dead}}-5)^2$ 持續失血。
- `$W_k,\; U_{\text{eff}}$`: 有效遊玩佔比 $U_{\text{eff}}$ 乘上里程碑權重（偷車 +150、點火換位 +200、設噴漆廠 GPS +400、GPS 每推進 100 英尺 +50、入庫 0%-HUD V4 片 +800、**端到端賣車 +3,000**），且完成越快平方加權越高。
- `$V(t) = 0.65V(t-1) + 0.35r(t)$`: 1 Hz 即時活力曲線（`V3LiveVitalityScoreTracker.swift`，< 0.05 ms CPU），由進度(0–60)+安全(0–25)+階段(0–15)-卡死懲罰(0–100)+脫困加分(+20) 計算；當 $V(t) < 40$ 或 10 秒斜率 $< -12$ 自動觸發 Survival SF，逮捕／死亡／跳車瞬間壓至 $\le 5$。

> **[Interactive Explorable Module: `reward_hacking_sim`]** — **互動反作弊考卷沙盒：試著騙過舊版寬鬆計分 vs. Strict S15（4 組實機策略＋即時活力曲線）**
> 切換撞柱發呆、Ep 08 港灣落水、Ep 06 一星警車與 Ep 12 黃金夜跑四組實拍案例，拖曳死機時間／偷車／誤跳車滑桿並切換「舊版寬鬆 vs. Strict S15」，直擊分數與 60 秒活力曲線 V(t) 的瞬間反轉。

> **[VIC_DECISION] 人機決策點 #7：口述 S15 反作弊目標函數、反轉死機為生存學習並叫停過早訓練 V4.0 (2026-12-25 09:42–11:03 UTC)**
>
> Vic 親口指定 $S_{15}$ 結構（有效遊玩比、里程碑平方速度、抓蟲×修蟲、`(5 - 死機時間)` 且被捕視同死亡）、將陷阱反轉為主動求生 SF，並設計 1 Hz 活力曲線 $V(t)$。
>
> 團隊想立刻開 GPU 訓 V4.0 時，Vic 踩下煞車：「*感覺還不用訓練？等到我們都順暢、資料都驗過。*」定下 10 分鐘實跑＋5 分鐘進站的 12 小時衝刺節奏。
>
> *Takeaway*: 先校準防作弊目標函數、驗證資料品質，才值得開啟下一輪雲端算力。

> **[Interactive Explorable Module: `stage4_objective_flywheel`]** — **互動系統飛輪：反作弊 S15 目標函數、100% SF 接管與 60 Hz 潔淨 V4.0 資料引擎**
> 展示實機執行如何經由 1 Hz 活力監控、四級像素鑑識（攔截 34 支假 30FPS 幻燈片）與 DAgger 自動收割，反哺下一代 V4.0 世界模型。

<a id="zh-sec-5-stage4-12hr-sprint"></a>

### 12 小時衝刺（Epochs 01–12）實戰成績與誠實瓶頸拆解

Swarm 連續跑完 **12 個 Epoch**：揪出 Epoch 01 寬鬆計分作弊（37,098 虛高分）後自 **Epoch 06 鎖死 Strict Anti-Cheat**。在誠實計分驅動下，系統從 Ep 08–09 落水谷底（-18.8 / -920.5）靠 5 分鐘熱修補一路反彈至 **Epoch 12 新高 4,903.86 分（0.0 s 撞牆、0 s 被捕）**——直接看下方三組前後實拍對比！

> **[Interactive Explorable Module: `benchmarks_sprint_dashboard`]** — **互動數據儀表板：V1–V3.3 跨階段指標、消融實驗與 12 小時 Sprint Epoch 01–12 遙測**
> 所有數據直接來自經核實的 research/metrics_data.json，涵蓋四階段延遲／風險演進、V3.3 訓練曲線、Epoch 01–12 得分與死區拆解及 V4.0 六類資料收割進度。

> **[Interactive Explorable Module: `sprint_scoreboard_table`]** — **嵌入式 12 小時衝刺互動計分板（Epoch 01–12）：動態趨勢、6 大重點時光與可排序詳表**
> 取代三張靜態計分截圖：點擊上方「重點時光」書籤瞬間定位 Ep 01 寬鬆警示、Ep 05 護欄陷阱、Ep 08 港灣崩跌與 Ep 12 夜間 4,904 分反彈，展開任意列即可查看根因、Vic 決策與關聯實機影片。

> **[Visual Case Storyboard: `sb_s4_before_after_failures` · Before vs. After Visual Proof]** — **抓到病根才補丁：港灣落水、警車圍捕與卡死誤觸，如何靠誠實考卷逆轉成黃金夜跑？**
> Stage 4 不再盲目重訓模型，而是每 15 分鐘由反作弊目標函數 S15 揪出頭號失血原因，即時熱修補並收割 0%-HUD 黃金教材。
> - ****: BEFORE 綠色混濁港灣騙過舊版藍海水域頭，角色原地划水 38 秒害生存倍數歸零。 → AFTER 補上水域救援與暫停修復後，同輪立即跑出 29 秒陽光大道跨橋零 HUD 黃金片段。
> - ****: BEFORE 一星追逐撞上餐廳廊柱動彈不得，警員衝上前舉槍拉開車門逮捕。 → AFTER 導入 0.08 ms CPU 警星偵測與主動求生 SF，Ep 11–12 寫下 0 秒被捕紀錄。
> - ****: BEFORE 神經動作頭與規則搶奪手把控制權，導致車門前僵持遭警方包夾。 → AFTER 100% SF 接管搭配 Vision/WM 純物理觀察匯流排，夜間霓虹車陣流暢穿梭創嚴格計分新高。

<a id="zh-sec-5-stage4-v4-data-engine"></a>

### 資料鑑識與 V4.0 訓練資料引擎：抓出 34 支假 30FPS 幻燈片並建立六大黃金分片

459 支歷史 MP4 經四級像素鑑識（`VIDEO_DATASET_VALUE_REPORT.md`）揪出兩大真相：舊錄影暗藏 **34 支實質 1–4 FPS 的偽 30fps 幻燈片**；且 PS5 GTA VI 處於 30 FPS 畫質模式，28 支乾淨片（7,378 獨立幀）全數誠實歸為 `TIER_B`（`TIER_A = 0` 待切 60Hz），並隔離 5 支反盜電動車毒片（見表 4）。

**表 4：Stage 4 自動化 V3.4/V4.0 資料收割引擎（harvest_v34_training_data.py）六大類別設計與首波 8,969 幀分片現況**

| 收割分片類別 | 核心學習任務與標註設計 | 首波預覽收割量 | V4.0 目標增量 | 解決的歷史痛點 |
|---|---|---|---|---|
| `k6_contrastive_dpo` | 雙寫 `s0_raw_pred` vs `final_safe_action` 對比負樣本對（含 688 攔截 `rx`、136 幽靈 L2、56 急煞覆寫） | 1,691 樣本 (187 段) | 12,000 幀 | 消除跳車洩漏與高信心誤動作（K6 Action-DPO） |
| `corridor_dagger_distill` | 由三合一走廊 SF 穩定跑通的 0%-HUD 彎道與跨橋巡航軌跡 | 1,458 樣本 (90.1s) | 18,000 幀 | Rule-to-Neural 蒸餾平滑過彎能力 |
| `pre_crash_and_stuck_10s` | 撞擊、卡牆倒車脫困與引擎蓋緊急煞車前 10 秒自動回溯切片 | 3,256 樣本 (19 段) | 10,000 幀 | 打破 101K 資料僅 414 幀（0.4%）撞車飢餓 |
| `ego_speed_zero_calibration` | 車內靜止／受阻零速錨點（實測出 V3.3 靜止偏移中位數 **0.1727**！） | 227 樣本 (13 段) | 4,000 幀 | 治癒對向車流騙過車速表導致卡柱失效 |
| `hierarchical_skill_transitions` | 12 種標準 SF 技能切換與已驗證 `stage_done = 1` 邊界幀 | 3,577 樣本 (85 集) | 6,000 幀 | 訓練 V4.0 12-SF 技能路由與子目標完工判斷 |
| `auto_sysid_counterfactual_packs` | 寬路 S 型轉向與急加減速包，標註 **`policyWeight = 0`** 專訓世界模型光流 | 17 集 (4,716 `pw=0` 幀) | 10,000 幀 | 打破直行慣性共線性（修補 Gate A 0.236 px）而不污染駕駛策略 |

**Stage 4 修復前後關鍵實證（3 支代表片段）：港灣落水與警捕錯題 → Epoch 12 夜間黃金反彈** — *前兩支揭示為何必須改寫防作弊計分並回收失敗錯題，第三支展示修補後在夜間霓虹車流創下 Strict Anti-Cheat 4,904 分新高。*

- **Stage 4 修復前證據（Epoch 08）：混濁港灣落水漏判導致活力崩跌** (`vid_s4_before_fix_harbor_water`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s4_before_fix_harbor_water.mp4) | [Google Drive](https://drive.google.com/file/d/1O9bSSTJqo253K4QJPOAgusH-zMmaCndC/view)
- **Stage 4 修復前證據（Epoch 12）：一星警車追逐撞牆遭逮捕（DAgger 難例）** (`vid_s4_before_fix_police_busted`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s4_before_fix_police_busted.mp4) | [Google Drive](https://drive.google.com/file/d/1w5wwKR9Dn75a0PagUglya8yIY-DSyP7q/view)
- **Stage 4 黃金壓軸（Epoch 12）：夜間霓虹銀色斜背跑車開鎖與車流穿梭** (`vid_s4_gold_epoch12_night_fastback`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s4_gold_epoch12_night_fastback.mp4) | [Google Drive](https://drive.google.com/file/d/1D0xH8Jfp7skePMYSMund3m4Gs-qwqFDV/view)

> **[WARNING] Stage 4 誠實計分盤點：24 次偷車、17 次 GPS、19 次脫困，但賣車仍為 0 (2026-12-25 22:00 UTC+8)**
>
> 零美化盤點：12 輪累積 **24 次偷車、17 次 GPS、19 次脫困**，全程 `TriLeak = 0.0 s`，但**端到端賣車入帳仍為 0 次**；五大死機黑洞為靜止停滯（504 s）、水域（467 s）、意外暫停（343 s）、卡柱（173 s）與逮捕（91 s）。
>
> *Takeaway*: 先攻克首筆賣車閉環、60Hz 模式與 +60K 高純度資料，V4.0 訓練才具十倍槓桿。

> **[KEY_INSIGHT] 2026-12-27 實戰後記（正文鎖定 12/25 E01–E12 快照）：177 輪續跑、首見 2 筆實機賣車與 V4.0 17.33M 純 ANE 2.015 ms (2026-12-27 15:56 UTC+8)**
>
> 本文主體嚴格鎖定 **2026-12-25 12 小時衝刺快照（Epochs 01–12、0 次賣車、14 支黃金片）**以維持單一對照基準；截至 12/27 15:56 UTC+8 的持續無人實跑已於本機磁碟留存四項新實證里程碑：(1) 衝刺延續至 **177 輪**，ScoreVersion V2 峰值於 **E165** 衝上 **16,090.9**（`Q_drive = 1.138`），**E175** 單輪有效拉近噴漆廠距離 **`Δdist = 0.95 km`**（`T_dead = 0.017 min`）；(2) `gold_sell_runs` 影片清冊證實 **2 筆全自主 Pay 'n' Spray 賣車入帳**（Ep 109–110 **USD 2,230** 與 Ep 149 **USD 3,340**；註：舊自動計分器欄位仍記 0，係以實拍影片核驗）；(3) 潔淨資料集擴增至 **2.62 小時**（172 支 AI 黃金片 `2.142 hr` ＋ 5 支 12/27 人類示範 `0.474 hr / 48,309 幀`）；(4) 擴容版 `WorldModelV40_CausalFlow_ActionChunk`（**17.33M** 參數、33.21 MB `.mlmodelc`、`deltaFlowZeroAtZeroFp16 = 0.0`）於 Apple M4 Pure-ANE（0% GPU）測得 **`p50 = 2.015 ms`（496.2 FPS @ B=1）**，GCP L4 訓練（`gta-v40-l4-run1`）已啟動進行中（收斂後評估尚未結案）。
>
> *Takeaway*: 正文保留 12/25 零美化基線，同時以可查核的 12/27 磁碟證據記錄首波自主賣車與 V4.0 硬體落地進度。

---

<a id="zh-sec-6-stage5-v41-v50"></a>

## 06. 第五階段實戰演進：模組化拼接、V4.0 → V4.1 神經駕駛飛躍、V5.0 (V-JEPA 2) 停損決策與 3D Occupancy Voxel `Stage 5 Live · V4.0 → V4.1 / V5.0` (Dec 27–28, 2026)

*從 V4.0 17.33M 兩階段解耦與 V4.1 +138K 單軸踏板 49.27% 純神經自駕，到 V-JEPA 2 四軸實證停損（USD 0/hr）與本地零元 DAV2 ＋ 48×48×8 3D 佔用體素勝出*

> 12 月 27–28 日的真實續跑驗證了「模組化凍結拼接」的驚人複利：在位元零漂移鎖死 `VisionV31` 與 `V4.0` 物理主幹後，僅加 `138K` 策略參數的 **V4.1** 將實機純神經駕駛推上 **49.27%** 並創連 23 輪 `0.0000%` 雙踩；同期對前沿 **V5.0（V-JEPA 2）** 執行四軸硬閘門並果斷停損（`HALT_SAVE_COMPUTE`），改以零雲端費本地蒸餾 **DAV2 公制深度** 與 **48×48×8 3D 佔用體素** 拿下 60 Hz 邊緣實戰勝局。

<a id="zh-sec-6-modular-assembly"></a>

### 6.1 模組化模型如何訓練、教師對齊、位元凍結並無縫拼接上線？

很多人直覺以為端到端自駕就是把所有任務塞進單一巨型網路「從頭一起重訓」，但在單機 Apple M4 與有限雲端預算下，這是最容易引發梯度互毀的死路。我們的解方是**嚴格張量介面契約（`z_wm ∈ (-4, 4)^{64×18×32}`）**：先讓各個輕量頭在訓練期向 335M 級大老師（深度、語意、DIS 光流）對齊，再以 `.eval()` 與 SHA-256 校驗**逐位元凍結（`0.000e+00` 漂移）**已驗證主幹（例如 `V4.1` 凍結 `267` 組 Phase A 權重／BN 統計量、`P4 DAV2` 凍結全部 `8,954,881` 視覺主幹參數），讓下游策略與 3D 感知得以像樂高般獨立升級而完全不破壞相容性。

匯出 CoreML FP16 時，僅用於訓練雕塑潛空間的輔助頭（No-Skip RGB 解碼器、教學輔助分支）一律徹底剝離（`VisionV31` 由 `9.106M` 瘦身至 `5.461M`，部署成本 **0.00 ms**）。上線後整條推論鏈在 Apple M4 上嚴格分道零爭搶：`VisionV31 + P4 DAV2`（**2.826 ms** 純 ANE）→ `WorldModel V4.1`（**1.97–2.66 ms** 純 ANE）→ `Metal BEV V3.1`（**0.173–0.197 ms** 純 GPU），在 `55–56 FPS` 串流下穩定保留充裕的雙向餘裕。

> **[Interactive Explorable Module: `modular-assembly-anim`]** — **互動實驗室｜六步驟模組化拼接動畫與 14 列 Head↔Teacher 對齊矩陣**
> 逐步播放或點擊任一節點檢視介面契約：從 VisionV31＋多頭教師對齊（14 列可篩選對齊矩陣）、位元凍結（0.000e+00 零漂移）、CoreML 剝離，一路串起 55–56 FPS Apple M4 實時流水線。

<a id="zh-sec-6-v41-why-better"></a>

### 6.2 為什麼 V4.0 → V4.1 能一口氣把實機純神經駕駛從 6–12% 推上 49.27%？

**第一步：V4.0 奠基（`17.33M` 參數、`357,452` 幀零 HUD 冷快取）**。基於零洩漏 `353` 檔（含 `42,692` 幀人類大師示範），V4.0 嚴格拆分 Phase A 物理預訓（`Ep 1–8`，`phys = 9.4099`，後續零漂移）與 Phase B `4.5×` 人類手感加權策略（`Ep 9–16`，`ChunkMAE` 由 `0.3987` 暴降 `-71.2%` 至 `0.1148`、按鍵 PR-AUC 飆升 `13.6×`、記憶航向誤差由 `128.4°` 壓至 `3.35°`、`DPO` 勝率 `89.57%`）。在 Vic 指定的**同目標幀 $f_T$ 交叉夢境矩陣**（`128` 段未見序列）中，V4.0 精準切開 1 步教師強制（`25.26 dB`、L1 `0.0990`）與 10 步純自迴歸漂移（`18.10 dB`、L1 `0.2606`、反向指令發散達 **`~12×`**），更於 `E222` 創下全案最高峰值 **`+44,195.2`**／終局 **`+13,745.9`** 並完成第 `6/6` 台超跑 **MEGA-SELL（Pfister Growler，`+USD 11,885`、`0s` 落網）**。

**第二步：V4.1 僅加 `+138K` 策略參數的兩刀精準手術（`17.47M`、`404,364` 幀、`46.3 min` 完訓）**。實戰顯示 V4.0 仍有兩大硬傷：缺少小地圖前瞻彎道幾何（中急彎被迫交給 SF 規則，純神經直通僅 `6–12%`），以及獨立 `R2`/`L2` 雙頭產生 `10–13%` 幽靈煞車同時踩踏。V4.1 在位元零漂移凍結全部 `17.33M` 物理主幹下，僅在策略層導入：(1) 嚴格零點不變（`nav_valid = 0` 時偏差精確 `0.000e+00`）的 **8D `nav_cond`**（涵蓋近／遠切線轉向與 `turnAheadDeg/90`），並唯讀回填舊 357K 資料杜絕新舊領域捷徑；(2) **單軸踏板 `pedal` $\in [-1, +1]$**（$R2 = \max(0, p)$、$L2 = \max(0, -p)$），從代數結構直接保證 $R2 \cdot L2 \equiv 0$（橫跨 `133,120` 步掃描 `0` 次違規）。

**第三步：反事實與實機 247 輪鐵證**。離線反事實翻轉測試中，V4.1 在 PyTorch `512` 場景創 `97.27%` 轉向翻號率、在 M4 CoreML FP16 `32` 場景更達 **`100%` 翻號**並於急彎主動收油（`-0.1494` 踏板增量）。上線 PS5（`1.97–2.66 ms` 純 ANE @ `55–56 FPS`）後，幽靈煞車狂降 `14×+`（`10–13% → 0.00–0.72%`），原生神經雙踩連 10 輪、嚴格雙踩**連 23 輪精確 `0.0000%`**（`E245` 稽核 `0 / 64,169` 幀）；`E238` 純神經 V4.1 首度以 `2–3×` 正式反超規則走廊，`E243` 中度 GPS 彎道原生接管飆上 **`78.1%`**，`E245` 寫下全案新高 **`49.27%`** 總神經轉向，而 `E247` 在 Vic 親錄的 12/28 內陸 S 級存檔開局 `10.1` 分鐘更創六大死區全 `0.0s`、`S = +12,801.59`、`U_eff = 75.1%`、`0` 碰撞。

> **[Interactive Explorable Module: `v41-breakthrough`]** — **互動實驗室｜V4.0 → V4.1 神經駕駛飛躍：三頁籤架構演化、同目標幀 5 欄影片與本地 3D 體素**
> 三大頁籤一次看懂：(1) V3.3→V4.1 差異、反事實翻號與 11 場實機演進；(2) Stage 4 同目標幀交叉夢境與 Gate E 120 幀 All-Intra 5 欄播放器；(3) 零漂移 DAV2 深度與 Cand F 48×48×8 3D 體素（含誠實漏報與 82vh 放大檢視）。

- **V4.0 Gate E 5 欄同目標自迴歸夢境 All-Intra 影片**（`vid_v40_gate_e_dream_5col.mp4`，`120f @ 8 fps`，`5.30 MB`）：[Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_v40_gate_e_dream_5col.mp4)
- **Stage 4 5×5 同目標幀交叉夢境圖表**：[v40_stage4_cross_dream_matrix.jpg](https://vicnobody.github.io/gta6-agent-paper/images/v41_v50/v40_stage4_cross_dream_matrix.jpg)

<a id="zh-sec-6-v50-jepa-halt"></a>

### 6.3 V5.0（V-JEPA 2）四軸實證對決與 HALT_SAVE_COMPUTE 停損紀律

一個無法迴避的前沿提問是：**既然 Meta FAIR 的聯合嵌入預測架構（JEPA）已從 `I-JEPA` [[27]](#ref-zh-ijepa2023)、`V-JEPA` [[28]](#ref-zh-vjepa2024) 演進至 `V-JEPA 2 & 2-AC` [[24]](#ref-zh-vjepa22025)（逾百萬小時影片 ViT-g 預訓＋62 小時動作規劃），我們能否用它取代 `VisionV31`？**先看架構底線：原版 `V-JEPA 2-AC` 仰賴 `800` 條候選軌跡的 CEM-MPC 在潛空間逼近單一靜態目標影像，在 RTX 4090 上每步規劃耗時約 `16 秒`（適用 `4 Hz` 桌面機械臂），與無靜態目標圖且須於 `<10 ms` 反應的 `60 Hz` 高速車流存在本質錯配（式 6）。

**Eq. (6)**

$$
\begin{aligned}
\mathcal{L}_{\text{V-JEPA}} &= \frac{1}{|M|} \sum_{k \in M} \left\| P_{\phi}\!\left(E_{\theta}(x_c),\, m_k\right) - \operatorname{sg}\!\left(E_{\bar{\theta}}(x)\right)_k \right\|_1, \\
a^{*}_{1:H} &= \arg\min_{a_{1:H}} \left\| \hat{z}_{t+H}\!\left(z_t,\, a_{1:H}\right) - E(x_{\text{goal}}) \right\|_1
\end{aligned}
$$

*V-JEPA 遮罩潛空間 L1 預測目標（上）與 V-JEPA 2-AC 目標影像 CEM-MPC 規劃式（下）：前者刻意丟棄像素高頻細節換取光照不變語意，後者於 4 Hz 桌面操作有效但無法直上 60 Hz 動態車流。*

- `$M,\; m_k$`: 時空遮罩區塊集合與第 k 塊位置編碼；V-JEPA 2 僅對遮罩 token 計損，忽略可見背景與細微剛性邊界。
- `$P_\phi,\; \operatorname{sg}(E_{\bar{\theta}})$`: 潛空間預測器與施加 Stop-Gradient 的 EMA 目標編碼器，全程零像素／深度解碼梯度。
- `$E(x_{\text{goal}})$`: 單一靜態目標圖之潛向量；V-JEPA 2-AC 以 800 軌跡 CEM 最小化末端 L1 距離（RTX 4090 約 16s/步）。

為檢驗「蒸餾 JEPA 特徵＋邊緣高速策略」是否可行，我們以 `facebook/vjepa2-vitl-fpc64-256` 為教師，在 `315,006` 幀上練出 `10.59M` 有狀態學生 **`VisionV50`**（部署尺寸為 `VisionV31 5.461M` 的 `1.94×`，全程零像素／深度梯度流入主幹），並在完全對等的 `600` 步 stop-grad 探針協議下展開 50 幀五類別四軸對決。結果呈現極具科學價值的雙面分歧：`VisionV50` 在 **Gate 2（光照恆常性）5/5 類別完勝**（`0.9877` vs `0.9579`），且 `+5f` 動態幅度相關係數暴增 **`15.4×`**（`0.1766` vs `0.0115`），並低空跨過 Gate 3（`22.39 dB >= 22.0 dB`）；然而它明確敗在 **Gate 1（`+5f` 預測光流 EPE `10.830` vs `10.146 px`；25% 遮擋 `15.950` vs `11.439 px`）**，高頻視覺重建更狂跌 **`-6.35 dB`**（`22.39` vs `28.74 dB`、SSIM `0.6309` vs `0.8507`）、深度 MAE 惡化 **`1.54×`**（急彎高達 **`1.88×`**）。

我們的實證根因——純遮罩潛空間預測會柔化細標誌柱、人行道緣與暗牆等高頻剛性微幾何——竟與 Meta FAIR 於 **2026 年 3 月發表的 `V-JEPA 2.1` [[29]](#ref-zh-vjepa212026)** 不期而遇：該論文指出 V-JEPA 2 密集空間特徵退化，必須同時對可見與遮罩 token 施加 Dense Predictive Loss 與 Deep Self-Supervision 才能補回定位精度（機器人抓取 `+20` 個百分點、NYUv2 `0.307` RMSE）。恪守事前鎖定的三道硬閘門，我們拒絕為模糊且重 `1.94×` 的骨幹浪費 Stage 3 世界模型雲端算力，當場執行 **`HALT_SAVE_COMPUTE`** 並將雲端 VM 歸零至 **`USD 0/hr`**，僅將 `V-JEPA 2.1` 或 Hybrid 光照正則列為下一程 `V5.1` 候選假說。

> **[Interactive Explorable Module: `v50-jepa-ablation`]** — **互動實驗室｜V5.0 (V-JEPA 2) 三閘門 HALT_SAVE_COMPUTE 決策、五類別 6 欄實拍與四代 JEPA 譜系**
> 直覽三道硬閘門裁決與 5 大駕駛類別 VisionV31 vs VisionV50 同條件 600 步 Stop-Grad 6 欄原圖對照（支援 82vh 放大）、四代 JEPA 譜系（I-JEPA → V-JEPA 2.1）與四路線即時駕駛矩陣。

- **P4 本地零元 DAV2 暗牆蒸餾實拍對照**：[bev_v3_p4_depth_proof.jpg](https://vicnobody.github.io/gta6-agent-paper/images/v41_v50/bev_v3_p4_depth_proof.jpg)
- **Cand F 48×48×8 局部 3D Occupancy Voxel 實戰證明**：[bev_3dvoxel_proof_sheet.jpg](https://vicnobody.github.io/gta6-agent-paper/images/v41_v50/bev_3dvoxel_proof_sheet.jpg)

<a id="zh-sec-6-dav2-3dvoxel-win"></a>

### 6.4 零元本地勝出架構：DAV2 公制深度蒸餾、Metal BEV V3.1 與 48×48×8 3D Occupancy Voxel

**支柱一：USD 0.00 本地 DAV2 公制深度精準微創 [[30]](#ref-zh-depthanythingv22024)**。與其破壞 `V4.1` 相容性硬換模糊主幹，我們以 SHA-256 逐位元凍結 `VisionV31` 原有全部 `8,954,881` 參數（`z_wm` 最大漂移精確 **`0.000e+00`**，`V4.1` 零重訓直上），僅於本機 Apple M4 MPS 微調 `151,233` 參數的 `depth_neck`（僅佔 `1.66%`、`6,062` 幀）蒸餾 `Depth Anything V2 Metric Outdoor`。在 `400` 幀完全零洩漏未見盲測（`7` 支保留片）中，公制 RMSE 狂降 `3.99×`（**`20.89m → 5.23m`**）、暗部 AbsRel 驟減 **`-64.6%`**（`0.5107 → 0.1806`）、$\delta < 1.25$ 由 `44.73%` 躍升至 **`76.33%`**，過去將 `E235` 暗牆誤判為 `50.73m` 的致命盲點一舉修正為 `20.94m`（老師真值 `18.14m`），純 ANE 實測僅 **`2.826 ms`（`353.8 FPS`）**。

**支柱二：Metal BEV V3 / V3.1 與 Shadow-First 安全紀律**。把 P4 公制深度反投影至四支柱純 Metal 鳥瞰雷達（小地圖道路先驗＋12 目標 2D Kalman TTC＋動態俯仰貝氏 Log-Odds＋DAV2 無縫接入）後，通過 `46/46` Swift 測試且純 GPU 僅 **`0.173–0.197 ms`**（`E247` 56 FPS 實機 `0.677 ms`），離線撞前預警翻倍（`461 ms → 932 ms`）。更關鍵的是 `E245` 堅持 **100% 純 Shadow 錄影先行**，在零車禍代價下當場抓出三顆上街必誤煞的真實 Bug（暫停選單小地圖洩漏、引擎蓋自檢 `ttcSec = 0`、晴天玻璃反光 `17.18%` 誤判積水），催生乾淨版 `BEV V3.1`（`0666ad4`）。

**支柱三：Tesla 式 `48×48×8` 局部 3D Occupancy Voxel 與誠實缺口揭露 [[31]](#ref-zh-occ3d2023) [[32]](#ref-zh-surroundocc2023)**。為根治平面 2D BEV 無法區分立體停車場天花板／高架橋與地面障礙的盲點，同時避開無法撐住 60 Hz 的線上 3DGS（`25–60+ ms/幀`、靜止崩潰、動態車拖影）與 TSDF 網格（`3.5–12 ms/幀`），我們設計了自車中心 **`48×48×8` 3D 佔用體素**（`18,432` 體素、僅 `72 KB` FP16、預計融合 Metal `~0.18–0.28 ms`），物理分離 `> 2.1m` 通航天花板（bins `6–7`）與 `0.35–2.10m` 車身碰撞層（bins `1–5`）。於 `12` 支嚴格零洩漏未見片（`6` 順開＋`6` 實撞）中，`Cand F` 將指令弧誤煞由 `12.77%` 狠砍至 **`0.78%`**、靜態純淨達 **`99.81%`**、零全阻擋達 **`99.71%`**（誤差暴降 `-97.3%`），撞前持續預警拉長 `1.70×`（**`1,105.5 → 1,883.3 ms`**，`5/6` 撞擊提前鎖定，黃色細標誌柱 `0 → 2,933 ms`、暗車庫 SUV `0 → 3,000 ms`）。**誠實揭露**：我們暫未讓 `Cand F` 接管實車，因為仍有三項明確待解缺口——未見 `E232` 漏報低矮深色人行道垃圾桶（`0 ms`）、未見 `E186` 夜間交流道零全阻擋為 **`98.58%`**（距 Vic 每片 `>= 99.0%` 硬閘門差 `0.42` 個百分點），以及紅隊審計發現調參片高視角箱型車 `SELL #4` 零全阻擋僅 `81.0%`（須在 Metal 移植前同步套用 `by >= 0.70` 嚴格自車遮罩）。

**表 5：針對 60 FPS 即時高速駕駛的四路線世界模型與 3D 空間表徵橫向對照（資料來源：jepa_lit_addendum.json & v41_v50_chapter_spec.json）**

| 評估維度 | 像素重建／擴散世界模型 (MAE / DIAMOND / GameNGen) | V-JEPA 2 & V-JEPA 2-AC (2025.06, 遮罩潛空間) | V-JEPA 2.1 Dense (2026.03, 密集＋深層監督) | 本專案勝出路線 (凍結 VisionV31 + DAV2 + 48×48×8 Voxel + WM V4.1) |
|---|---|---|---|---|
| 核心表徵與預測空間 | RGB 像素或高頻 VAE 潛格重建／去噪 | 純高階語意潛空間（僅計算遮罩 token 的 L1 預測損失） | 多層密集潛空間（Dense Predictive Loss 同計可見＋遮罩 token ＋ Deep Self-Supervision） | 凍結多任務空間潛格 `z_wm` ＋ 蒸餾公制深度 DAV2 ＋ 局部 48×48×8 3D 佔據體素 ＋ 動作條件光流世界模型 V4.1 |
| 高頻剛性微幾何（細標誌柱、防撞墩、暗牆） | 高保留度（擴散保留細節，確定性 MSE 多步易糊） | 明顯柔焦弱項：GTA V5.0 實測 PSNR -6.35 dB、3D 深度誤差大 1.54×（急彎 1.88×） | 顯著補強：NYUv2 線性探針深度達 0.307 RMSE、實體機械臂抓取較 V-JEPA 2-AC 暴增 +20 個百分點 | 極度銳利且可物理驗證：VisionV31 28.74–32.20 dB ＋ DAV2 暗面誤差 -64.6%（RMSE 20.89m→5.23m）＋ 黃色細標誌柱 0→2,933 ms 鎖定 |
| 日夜光照恆常性與動態運動先驗 | 偏弱：像素級損失易受曝光、陰影與路面反光干擾 | 絕對王者：V5.0 橫掃 5/5 場景光照恆常（0.9877 vs 0.9579），未來運動量級相關度高 15× | 在保留全域動作與光照穩健性（SSv2 77.7%）的同時兼顧密集定位 | 中上（V31 光照 cos 0.9579）；藉由 DAV2 合成資料暗面深度蒸餾（E235 暗牆 32.6m→2.8m）大幅補償夜間短板，未來可掛 JEPA 輔助正則 |
| 3D 高度分離（高架橋／車庫天花板不誤煞） | 無顯式 3D 佔據幾何，仰賴 2D 畫面隱式推斷 | 無顯式公制深度或 3D 體素，無法保證公分級高度通航判定 | 具備更佳單目深度表徵，但仍需額外幾何解碼頭與 3D 投影 | 顯式 48×48×8 體素（72 KB FP16）：天花板與高架橋自動分層於 $z > 2.1\,\text{m}$，12 支未見實錄靜態乾淨 99.81%、誤煞 0.78%、暗車庫 SUV 0→3,000 ms |
| 邊緣推論延遲與控制頻率（Apple M4 實測） | 極慢：DIAMOND CS:GO ~10 FPS (RTX 3090)、GameNGen ~20 FPS (TPU)，M4 無法閉環 | 原版 ViT-g + CEM MPC ~16 秒/步（RTX 4090，4 Hz 桌面臂）；蒸餾至 10.6M 學生可壓至 ~3 ms 但精度不達標 | 原版十億級骨幹過重；尚未於本專案蒸餾，為下一代邊緣學生模型的高優先候選教師 | 極速 55–60 FPS 實戰：VisionV31+DAV2 2.83 ms ANE ＋ WM V4.1 ~2.0–2.66 ms ANE ＋ BEV V3.1 0.20 ms Pure GPU（零 Metal 爭搶） |
| GTA VI PS5 實戰結論與定位 | 淘汰（受阻於 M4 算力與多步擴散延遲；僅作離線研究參考） | 觸發 HALT_SAVE_COMPUTE 停損：純 V-JEPA 2 不可取代 VisionV31，僅宜作 Hybrid 光照正則教師 | 極具潛力的 V5.1 候選教師（待於同樣 50 幀四軸嚴格閘門實測驗證是否跨越深度與細柱門檻） | 現行量產勝出底座：E222 創 +13,745.9 / 6/6 MEGA-SELL (+USD 11,885)、E245 連 23 輪 0.0000% 雙踩與 49.27% 原生神經駕駛（中度彎道 69.27–78%） |

*彙整本專案 V5.0（600 步 stop-grad 50 幀五類別）實測、Meta FAIR V-JEPA 2 (2025.06) / V-JEPA 2.1 (2026.03) 論文指標，以及本地 USD 0 DAV2＋Cand F 48×48×8 3D Occupancy Voxel 12 支未見片基準。*

> **[VIC_DECISION] 人機決策點 #9：Dec 27–28 五大關鍵人類決策——從同目標幀交叉夢境、鐵血停損到 3D 體素與內陸基準 (2026-12-27 — 2026-12-28)**
>
> 1. **同目標幀 $f_T$ 交叉夢境比較法**：拒絕把不同時間戳並排比較，硬鎖同一目標幀並列 `Real / 1f-TF / 2f-AR / 5f-AR / 10f-AR`，精準分離單步誤差（`0.0990`）與 10 步純漂移（`0.2606`）並證實 `~12×` 反向指令分歧。
>
> 2. **鐵血停損閘門（`HALT_SAVE_COMPUTE`）**：面對光環耀眼且光照 5/5 完勝的 V-JEPA 2，堅持 Gate 1 未過即立刻停損關機（`USD 0/hr`），省下數小時無謂 L4 算力轉投本地零元 DAV2。
>
> 3. **純 Shadow 先行 ＋ 每片 `>= 99%` 硬門檻**：壓住離線指標翻倍的接管衝動，靠 `E245` 純 Shadow 零代價攔下 3 顆實機 Bug，並嚴格因 `E186` 單片 `98.58%` 暫緩 `Cand F` 實車接管。
>
> 4. **棄 3DGS 轉向 Tesla 式 `48×48×8` 3D 佔用體素**：從 Apple M4 60 Hz 物理算力底線出發，果斷淘汰 `25–60 ms` 線上 3DGS，以 `72 KB` FP16 體素原生分離高架天花板與車身碰撞層。
>
> 5. **控制變因與 12/28 純內陸 S 級存檔槽**：發現舊 Slot 2 海灣落水（`380–459s`）嚴重汙染 V4.1 駕駛基準後，親手錄製 5 組零水域內陸存檔（Slot 2–6），立刻在 `E247` 開局 10.1 分鐘驗證六死區全 `0.0s` 與 `U_eff = 75.1%`。
>
> *Takeaway*: 前沿系統的勝負往往不取決於誰追最紅的論文，而取決於誰能設定誠實的對照基準、守住停損紀律，並在硬體物理約束內做出最銳利的架構取捨。

---

<a id="zh-sec-6-stage5"></a>

## 07. 第五階段活路線圖：V4.0/V4.1 藍圖兌現總檢與 V4.2 Metal 3D 體素／V5.1 下一程 `Stage 5 活路線圖 · V4.0/V4.1 畢業 → V4.2 / V5.1` (Dec 25 – Dec 28, 2026+)

*回顧 V4.0 因果光流公式如何兌現為實機 49.27% 神經駕駛與 6/6 賣車，並追蹤下一程 V4.2 融合 Metal 3D 體素與 V5.1 Dense-JEPA 活看板*

> 原訂 12/25 的 V4.0 因果光流藍圖（式 7）已於第 06 節兌現為 `V4.0`（17.33M）與 `V4.1`（49.27% 原生神經駕駛、6/6 超跑賣車、55–56 FPS 實機與 USD 0 DAV2 深度）。本節保留完整因果光流設計與活路線圖互動看板，將焦點無縫推進至下一程 **V4.2（融合 Metal 3D Occupancy Voxel 跨過每片 `>= 99%` 硬閘門）** 與 **V5.1（Dense-JEPA / `V-JEPA 2.1` 光照正則）**。

<a id="zh-sec-6-stage5-v4-architecture"></a>

### V4.0 四大架構升級：從根本解開 Gate A 慣性捷徑與單步抖動

**Eq. (7)**

$$
\begin{aligned}
\mathbf{u}_k &= \underbrace{\mathbf{u}_{\text{inertia}}\!\big(\mathbf{h}_t, \mathbf{z}_t, \mathbf{z}_{\text{vel}}, \Delta t_k\big)}_{\partial \mathbf{u}_{\text{inertia}} / \partial \mathbf{a}_{\text{exec}} \equiv 0} \\
&\quad + \underbrace{\Delta\mathbf{u}_{\text{action}}\!\big(\operatorname{sg}(\mathbf{z}_t),\; \mathbf{a}_{\text{exec}},\; \operatorname{sg}(\mathbf{v}_{\text{ego}}),\; \Delta t_k\big)}_{\mathbf{a}_{\text{exec}}=\mathbf{0} \;\Rightarrow\; \Delta\mathbf{u}_{\text{action}} \equiv \mathbf{0}}
\end{aligned}
$$

*V4.0 零點齊次因果光流分解（`models_v40.py`）：將場景慣性光流與動作引起的增量光流物理隔離，後者以無偏置乘性門控組合 $K=8$ 組運動學空間基底場，嚴格滿足零輸入歸零（FP32 $< 10^{-7}$、FP16 精確 0.0）並搭配水平鏡像對稱損失 $\mathcal{L}_{\text{cf\_sym}}$，直接治癒 V3.3 Gate A 橫向分歧僅 0.236 px 的沉痾。*

- `$\mathbf{u}_{\text{inertia}}$`: 永不接觸當前動作的純視覺慣性分支，專心吸收「照原本速度滑行會發生什麼」。
- `$\Delta\mathbf{u}_{\text{action}}$`: 純動作反事實分支，搭配 `policyWeight = 0` 的寬路 S-Curve SysID 專項包，讓 `LX=-1` vs +1 在 +5f 的光流分歧突破 > 1.5 px。
- `$\operatorname{sg}(\cdot)$`: 停止梯度運算子，搭配兩階段解耦訓練：Phase A（Ep 1–5）純練物理與 11D 風險；Phase B（Ep 6–14）以 `.eval()` 嚴格凍結物理分支（0.000000 漂移），獨立收斂 H=4..8 ActionChunk、K6 Action-DPO 與 12-SF 技能路由。

**V4.0/V4.1 已畢業驗收項目 vs. V4.2 / V5.1 下一程開放閘門**

- [Done · V4.1] **已達成：M4 Pure-ANE < 6.0 ms（0% GPU）與 55–56 FPS 實機閉環**: `WorldModelV41`（17.47M，`1.97–2.66 ms`）＋ 凍結 `VisionV31 + P4 DAV2`（`2.826 ms`、`0.000e+00` 漂移）＋ `BEV V3.1`（`0.173–0.197 ms` GPU），Phase A 凍結零漂移。
- [Done · V4.1] **已達成：6/6 實機賣車（MEGA-SELL +USD 11,885）與 49.27% 原生神經駕駛**: `E222` 創全案峰值 `+44,195.2` 與 6/6 賣車；`E245` 創連 23 輪 `0.0000%` 嚴格雙踩、`49.27%` 總神經轉向與 `69.3–78.1%` 中度彎道原生接管。
- [V4.2 · Next] **進行中（V4.2）：融合 Metal 3D Occupancy Voxel 跨過全片 >= 99% 硬門檻**: 將 `Cand F`（整體 `99.81%` 靜態乾淨、`0.78%` 誤煞）補齊 `E186` 單片 `98.58% → >= 99%`、高視角箱型車 `SELL #4`（`by >= 0.70` 遮罩）與 `E232` 低矮路緣垃圾桶，再移植 `< 0.3 ms` 融合 Metal 著色器。
- [V5.1 · Planned] **規劃中（V5.1）：V-JEPA 2.1 Dense-JEPA 光照正則 ＋ 多店冷卻自動輪轉**: 待同樣 50 幀四軸硬閘門驗證 `V-JEPA 2.1` [[29]](#ref-zh-vjepa212026) 能否兼顧 `0.98+` 光照恆常與高頻幾何；同步以 12/28 內陸 S 級存檔推進急彎原生接管與多間 Pay 'n' Spray 冷卻輪轉。

> **[VIC_DECISION] 人機決策點 #8：點出 Pay 'n' Spray 多店冷卻經濟學，定義 V4.0 真實開放世界驗收標準 (2026-12-25 13:59 UTC)**
>
> Vic 提醒每間 Pay 'n' Spray 賣車後會進入冷卻，真實長跑須動態導航更遠分店——直接改寫 V4.0 路線圖加入多店輪轉（`V4-07`）、60 FPS 門檻（`V4-03`）、HG-DAgger（`V4-06`）與規則退役 KPI。
>
> *Takeaway*: 熟悉遊戲經濟的人類把關，能防止代理在錯誤假設上過度優化。

<a id="zh-sec-6-stage5-strengthening-levers"></a>

### 如何強化下一代訓練模型？V4.0 五大高槓桿升級方案

**直接對應 V3.3 實測瓶頸與 models_v40.py 實作的五大強化槓桿**

1. [Lever 1] **齊次零點因果光流分解**: `HomogeneousActionDeltaFlowHead` 強制零動作歸零（FP16 精確 0.0）＋鏡像損失 `L_cf_sym`，打破 95% 慣性目標 Gate A > 1.50 px。
2. [Lever 2] **H = 4 連續動作區塊 ＋ 時間集成**: 一次預測 `act_chunk [B, 4, 6]` 重疊平滑消除單步抖動，同時保持既有 CoreML 合約相容。
3. [Lever 3] **60 Hz 效能模式 ＋ SysID / 零速錨點**: 解鎖真 60 FPS 擴增至 182K 幀，混入 `policy_weight=0` S 彎包與 `L_zero_spd` 壓低靜止偏移至 < 0.030。
4. [Lever 4] **兩階段解耦訓練（Phase A → `.eval()` 凍結）**: 徹底杜絕 Ep 04 後物理與策略梯度拉扯，鎖死 Phase A 物理峰值（0.000000 漂移）再專訓策略與路由。
5. [Lever 5] **`GF K6` 攔截轉對比 DPO（`L_k6_dpo`）**: 直接對比遭 K6 剝離的危險提案與安全動作（已收 1,691 預覽、目標 12K），把護盾紀律蒸餾回神經權重。

> **[Visual Case Storyboard: `sb_s5_human_vs_ai_driving_cases` · 4-Frame Sequence]** — **AI 離人類老司機還差哪一哩路？從實測 29.72 Hz 人類示範看預判減速與帶煞過彎**
> 直接擷取自附錄 A 人類示範錄影（GTA6示範_1706_開車）精準對應幀：看人類如何在入彎前主動收油（R2=0%）或提前重煞（L2=100%）、大舵角入彎並精細切過窄巷貨車。
> - ****: 右切超車時主動鬆開 R2 油門（0%）並右打 +0.92，平穩滑過右側金色休旅車。
> - ****: 橘色交通錐左彎出彎瞬間左打滿舵同時全油門提速，精準走內線出彎。
> - ****: 帶煞右閃橫向來車：L2 滿煞 100% 同步右滿舵，提前半秒化解碰撞危機。
> - ****: 狹窄後巷滿煞 L2 100% 並精細微調左舵 -0.48 閃過貨車——正是 V4.0 要攻克的極限操作。

> **[Interactive Explorable Module: `roadmap_v4_board`]** — **Stage 5（V4.0）活路線圖與互動任務看板**
> 上方內建「V3.3 慣性捷徑（0.236 px）vs. V4.0 因果分解虛擬方向盤」動手拖曳轉向與油門煞車觀察光流響應；下方直連 src/data/roadmap_v4.json（4 里程碑、14 項任務）支援篩選、預覽切換並一鍵匯出 JSON。

---

<a id="zh-sec-7-related-work"></a>

## 08. 誠實的學術審計：其實早有現成方法可以套嗎？還是我們真的踩在前沿深水區？ `Related Work & Audit` (2011–2026 紅隊文獻審計)

*把十三天實戰擺上 35 篇頂會論文顯微鏡——不自我安慰，也不妄自菲薄的雙面向裁決*

> 直面 Vic 的靈魂提問：「也許早有現成方法可以套，而我們一直卡在這邊？」橫向審計 35 篇 2011–2026 頂會論文（含 4 代 JEPA 譜系與 3D 佔用體素），給出不護短的雙面裁決。

<a id="zh-sec-7-related-work-verdict-a"></a>

### 裁決 A（平反）：截至 2026 年底，確實沒有任何「即插即用」開源模型能直跑黑箱 PS5

每一篇代表性論文都放鬆了至少一條 PS5 不可違反的物理紅線：**DreamerV3** [[9]](#ref-zh-dreamerv32025) 需 100M 步（單機 PS5 跑 57.9 天）；**Voyager** [[12]](#ref-zh-voyager2023) 靠 RAM/API；**CRADLE** [[15]](#ref-zh-cradle2024) 每步 2–19 s 暫停決策；**SIMA 2** [[25]](#ref-zh-sima22025) 封閉雲端權重；**DIAMOND / GameNGen / Genie 3** [[17]](#ref-zh-diamond2024) [[18]](#ref-zh-gamengen2024) [[14]](#ref-zh-genie2025) 屬 TPU/GPU 擴散模擬器；連最接近的開源 493M 手把模型 **NVIDIA NitroGen** [[26]](#ref-zh-nitrogen2026) 也無法未經蒸餾直跑 M4 ANE < 6 ms。在單機達成 **5.445 ms（0% GPU）**顯式光流世界模型＋11D 物理風險＋Skill FSM，是紮實的前沿工程突破（詳見下方互動審計矩陣）。

<a id="zh-sec-7-related-work-verdict-b"></a>

### 裁決 B（自省）：但我們確實白花了 3–4 天，重造了 8 個學界早已解掉的輪子

> **[WARNING] 紅隊自省清單：這 8 個成熟現成方法早該在 Day 1–3 就直接套用 (2026-12-25)**
>
> 1. **HG-DAgger [[4]](#ref-zh-hgdagger2019)**：Day 1 就有 USB-C 接管，卻拿去錄平順直路與盲跑馬拉松，應只在臨撞邊緣救車收割恢復軌跡。
>
> 2. **保留 ACT 動作區塊化 [[11]](#ref-zh-act2023)**：Stage 1 已接好 ACT，V2–V3.3 卻退回單步回歸引回方向盤抖動（V4.0 才加回）。
>
> 3. **DINO-WM [[20]](#ref-zh-dinowm2024) / V-JEPA 2 [[24]](#ref-zh-vjepa22025) 免像素解碼**：在凍結特徵上預測動態，不必逼 5.46M 小骨幹硬扛 RGB 重建而餓死深度。
>
> 4. **行為樹 [[3]](#ref-zh-bt2018) ＋ 形式化護盾 [[2]](#ref-zh-shield2018)**：Day 1 就把離散 QTE 與硬安全紅線鎖死，可省去 60% 雙系統拉鋸。
>
> 5. **VPT 逆動力學 IDM [[7]](#ref-zh-vpt2022) ＋ UI-TARS [[23]](#ref-zh-uitars2025)**：用輕量 IDM 標註無標籤 GTA 影片放大 10× 資料，把靜態暫停地圖交給原生 GUI VLM。
>
> 6. **因果混淆衛生 [[5]](#ref-zh-causalconfusion2019) ＋ NitroGen [[26]](#ref-zh-nitrogen2026) 離線教師**：一開始就鎖外生風險與零點齊次殘差，並以開源 493M 手把基礎模型作 V4.0 蒸餾先驗。
>
> *Takeaway*: 繞了一週後，我們的最終架構竟然與量產開源端到端自駕 Comma OpenPilot [[22]](#ref-zh-openpilot2025)＋Safe RL Shielding 高度收斂（表 5）！

本次亦擴增 6 篇關鍵文獻至 35 篇審計矩陣：串起四代 JEPA 演進（`I-JEPA` [[27]](#ref-zh-ijepa2023) → `V-JEPA` [[28]](#ref-zh-vjepa2024) → `V-JEPA 2` [[24]](#ref-zh-vjepa22025) → `V-JEPA 2.1` [[29]](#ref-zh-vjepa212026)），並納入單目 3D 勝出支柱 `Depth Anything V2` [[30]](#ref-zh-depthanythingv22024)、`Occ3D` [[31]](#ref-zh-occ3d2023) 與 `SurroundOcc` [[32]](#ref-zh-surroundocc2023)。

**表 6：系統架構橫向對照——我們的 V3.3 → V4.0 如何不期而遇地收斂至業界頂尖實戰藍圖**

| 子系統 | Comma OpenPilot (量產自駕) | DINO-WM / V-JEPA 2 (世界模型) | Safe RL Shielding + BT | 本專案 V3.3 → V4.0 |
|---|---|---|---|---|
| 邊緣即時感知 | 20 Hz 行動晶片 `supercombo` | 凍結 DINOv2/`V-JEPA` 特徵 | 模組化條件感測 | **5.445 ms Pure-ANE (0% GPU)**；V4 評估蒸餾凍結特徵 |
| 動態與風險預測 | 多視距路徑 + 前車 TTC | 無像素解碼潛空間動態 | — | **+1/+5/+10 顯式光流扭曲 + 11D 純物理外生風險** |
| 動作控制輸出 | 規劃幾何軌跡 + PID/MPC | MPC / CEM 潛空間規劃 | 階層式反應行為樹 | V3.3 單步 Shadow → **V4.0 H=4..8 ActionChunk + DPO** |
| 安全與離散任務 | 硬性確定性 `panda` 安全韌體 | N/A（實驗室手臂） | 形式化安全護盾（0% 違規） | **GF K6 硬動作遮罩（0% TriLeak）+ K1–K5 + Skill FSM** |
| 資料與目標引擎 | 車隊影子模式人工接管收割 | 百萬小時無標籤影片預訓練 | 護盾攔截回饋學習 | **$S_{15}$ 目標函數 + 4 級鑑識 + 6 分片 DAgger 收割** |

> **[Interactive Explorable Module: `literature_audit_matrix`]** — **互動文獻審計矩陣：35 篇 2011–2026 SOTA 研究在黑箱 PS5 的真實適用性**
> 直接由 research/literature_matrix.json（35 篇實證論文）驅動：可依「早該直接套用 (11)」、「需改造適配 (15)」、「PS5 實機受阻 (9)」與四大領域篩選，並展開細讀每篇為何成功或失敗。

---

<a id="zh-sec-8-reflections"></a>

## 09. 人機協作復盤：Vic 的思維槓桿、AI 的工程發現與「下次做遊戲代理」實戰手冊 `Playbook & Reflections` (人機協作復盤與七日劇本)

*把這十天的昂貴學費濃縮成一份「如果明天重來，Day 0 到 Day 7 怎麼一槍打中靶心」的操作劇本*

> 十天 159 次提交最值錢的資產不是單一權重檔，而是人機互補分工（表 7）與下次從零起步絕不再踩坑的 8 天劇本。

<a id="zh-sec-8-reflections-human-ai"></a>

### 人機分工的真正槓桿：Vic 做了什麼？AI Swarm 又發現了什麼？

**表 7：十日實戰中的人機互補分工圖譜（全部對應真實對話紀錄與提交歷史）**

| 工程維度 | 人類主導者（Vic）的不可替代槓桿 | AI Research Swarm 的不可替代槓桿 |
|---|---|---|
| 戰略急轉彎與止損 | 在 12/17 坦承拼裝失敗拍板自訓、12/24 瘦身 -74.1% Swift、12/25 終結混合拉鋸鎖定 100% SF 並叫停過早訓練 V4.0 | 快速將新方向落地成完整隔離管線（`models_v40.py`）、自動關停過擬合雲端主機（V3.2-MH Ep 06 止損） |
| 核心架構與目標設計 | 定義四層目標階層、發明 SF/GF 與 K6 階段硬遮罩、口述 $S_{15}$ 目標函數結構、反轉死機為 Active Survival SF 與 1Hz 活力曲線 | 將直覺形式化為抗作弊數學公式（切斷負負得正）、打造 24 節點熱載入 JS 引擎與 60Hz 0.05 ms 追蹤器 |
| 視覺與領域異常直覺 | 盯實機畫面抓出「把主角當障礙物」、鏡頭鏡像錯位、指出小地圖與 3D 融合方向，並提醒 Pay 'n' Spray 多店冷卻經濟學 | 分離量化 +88 ms 3D 往返 vs. +243.2 ms（+155 ms 暫態阻尼、穩態 −8.2 ms≈0 ms，禁 kd）與 0.40–5.77 s 空間過早預視（57.24% 提早切牆），解出複數三階矩 ±120° 箭頭消歧 |
| 底層法證與數值排雷 | 堅持「不要拿舊片交差、每個主張都要有時間戳影片證據」，守住玩家存檔槽位安全紅線 | 揪出 >41 dB 梯度爆炸、17.5–60× 雙放大、`ep=46` 3,346 假鍵、1.78× 假時鐘、MSE 模糊悖論、放手滑行捷徑與 34 支假 30FPS 幻燈片 |

> **[AI_DISCOVERY] AI 開發過程中四件最值得分享給同行的「反直覺體悟」 (2026-12-25)**
>
> 1. **指標說謊無所不在**：51.6 dB 藏跳接幻覺、+10f MSE 獎勵灰塊、30 FPS MP4 藏 1 FPS 幻燈片——沒有影片級視覺覆核，儀表板會集體撒謊。
>
> 2. **資料法證 ROI 遠勝堆算力**：USD 0 清洗 125K 資料（V3.1）直接把真實操控誤差壓低 30%–43%。
>
> 3. **Pure-ANE 是消費級邊緣超能力**：`CPU_AND_NE` 以 4.4–5.4 ms、0% GPU 碾壓自家 GPU（11.74 ms），讓單機同時 60 FPS 串流＋神經控制。
>
> 4. **驗證週期速度決定研究天花板**：砍 74.1% Swift＋熱載入 JS FSM 將單次修補壓到數十秒，最後 24 小時進化勝過前 5 天。
>
> *Takeaway*: 讓失敗無所遁形、把驗證迴圈縮到秒級，比直接加網路層數快十倍。

<a id="zh-sec-8-reflections-playbook"></a>

### 下次打造黑箱 AAA 遊戲代理：Day 0 → Day 7 黃金實戰劇本

若明天從零攻略一款全新黑箱 AAA 遊戲，**別急著接雲端開車或從零訓網路**——直接照下方 Day 0 → Day 7 劇本走：

**Next-Time Game Agent Playbook（Day 0 → Day 7）** — *每一天都有明確目標、必做清單、避坑紅線與建議工具鏈（對齊 related_work_audit.md §6）。*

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

<a id="zh-appendix-dataset-player"></a>

## A. 附錄 A｜人類示範錄影資料集與逐幀手把動作檢視器 `附錄 A · 人類示範資料集` (2026-12-25 實機錄製)

*誠實揭露 29.72 Hz 實測取樣率，以同源原生 video/mp4 逐幀還原 PS5AIStudio DualSense 搖桿、L2/R2 壓力條與實體按鍵（Clips A / B / C）*

> 公開 100% 實體 USB-C DualSense 示範資料集結構與同源原生 `video/mp4` 逐幀檢視器，讓讀者親眼驗證搖桿、L2/R2 壓力條與離散按鍵如何與畫面零誤差對齊。

<a id="zh-appendix-dataset-schema"></a>

### 資料集檔案結構（frames.mp4 ＋ actions.jsonl ＋ meta.json）與時間軸鑑識

範例取自 12/25 實錄 `20261225_170626_GTA6示範_1706_開車`（2,262 幀：`frames.mp4` ＋ 19 維 `actions.jsonl` ＋ `meta.json`）。**誠實揭露**：雖手把發射端為 60 Hz，但當時 PS5 處於 30fps 畫質模式，依真實 `monotonicNs` 牆鐘實測取樣率為 **29.72 Hz（中位間隔 35.61 ms、p90 38.35 ms、76.085 s）——並非 60 Hz 錄影**；我們亦修正了原始 `50.0 fps` 標頭漂移，按 `frameIndex` 切出 Clips A/B/C 並以原生 640×360 短 GOP（`-g 2 -bf 0`）同源 `video/mp4` 託管，確保逐幀 1:1 零誤差對齊（表 8）。

**表 8：附錄 A 三段精選 100% 人類實錄片段統計（實測 29.72 Hz · 1:1 逐幀同步 · 同源短 GOP video/mp4 支援瞬間單幀步進）**

| 精華片段 | 影格區間與長度 | 類比轉向／煞車統計 | 離散按鍵實錄 | 代表性操控與驗證看點 |
|---|---|---|---|---|
| 人類示範 A｜市中心陽光大道 | Frames 50–699（650 幀 · 21.67 s @ 30fps · 7.26 MB） | 大幅轉向 35.5%（231 幀）· L2 重煞 13 幀（峰值 100%） | 純類比駕駛（0 離散鍵） | 右閃銀色跑車、橋下 R2 100% 全油門衝刺、路口重煞、交通錐連續 S 彎 |
| 人類示範 B｜高架重煞與後巷貨車 | Frames 1000–1649（650 幀 · 21.67 s @ 30fps · 5.92 MB） | 大幅轉向 45.4%（295 幀）· L2 重煞 92 幀（4 段獨立煞車） | 純類比駕駛（0 離散鍵） | 高架跟車重煞、帶煞右轉閃白車、58 幀滿舵急切進巷、狹巷繞閃紅白貨車 |
| 人類示範 C｜實體按鍵驗證（賣車選單） | Frames 1950–2159（210 幀 · 7.00 s @ 30fps · 2.22 MB） | 靜止選單操作（LX / R2 / L2 = 0.00） | `dpad_down` × 10 幀 [f36–39, 43–46, 50–51] ＋ `cross ✕` × 5 幀 [f127–128, 166–168] | Pay 'n' Spray 選單下移與確認，讓讀者逐幀驗證 DualSense 十字鍵與 ✕ 發光同步無誤 |

- **同源短 GOP `video/mp4` 與 Google Drive 備份連結**：
  - **人類示範 A**（`vid_appendix_human_drive_a`, `7.26 MB`）：[Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_appendix_human_drive_a.mp4) | [Google Drive 備份](https://drive.google.com/file/d/1fCP7v7BUzB78m-knBIHHChuxC5k_5525/view)
  - **人類示範 B**（`vid_appendix_human_drive_b`, `5.92 MB`）：[Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_appendix_human_drive_b.mp4) | [Google Drive 備份](https://drive.google.com/file/d/1KjFUePVDH8CBllDw1iOmOtQVIBLl_yU9/view)
  - **人類示範 C**（`vid_appendix_human_drive_c`, `2.22 MB` · `dpad_down`×10f + `✕`×5f）：[Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_appendix_human_drive_c.mp4) | [Google Drive 備份](https://drive.google.com/file/d/119QdigyHoS6B8632dLagxUnzUy2tISmC/view)

<a id="zh-appendix-frame-player"></a>

### 逐幀影片播放與 PS5AIStudio DualSense 同步控制器檢視器

播放器直接串流同源原生 `video/mp4`（零 Drive iframe 凍結），忠實還原 `PS5AIStudio` DualSense 雙搖桿軌跡、按鍵發光與獨立 `R2`/`L2` 壓力條；切換 **Clip A/B** 看高速過彎與四段重煞、切 **Clip C** 驗 `dpad_down` 與 `✕` 離散鍵，支援 `←/→` 單幀步進。

> **[Interactive Explorable Module: `appendix_dataset_player`]** — **附錄 A 互動檢視器：人類示範逐幀播放（Clips A / B / C）× PS5AIStudio DualSense 同步動作面板**
> 同源原生 video/mp4（實測 29.72 Hz 標註）：支援 0.1×–1× 慢動作、單幀步進（-10f / -1f / +1f / +10f）、雙搖桿與 L2/R2 壓力條即時驅動，以及 Clip C 實體按鍵發光驗證。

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
- **單軸踏板（Single-Axis Pedal）** (`$p \in [-1, +1]$`): V4.1 取代獨立 R2/L2 雙頭的單一連續輸出：$R2 = \max(0, p)$、$L2 = \max(0, -p)$，從代數上保證油門與煞車永不並踩（實機連 23 輪 `0.0000%` 雙踩）。
- **8D 導航條件向量（nav_cond）** (`$\mathbf{n}_t \in \mathbb{R}^8$`): V4.1 編碼小地圖 GPS 有效性、信心、近／遠切線轉向與前方彎道角度的條件向量，當 `nav_valid = 0` 時嚴格全零且零偏置（`0.000e+00`）。
- **HALT_SAVE_COMPUTE 停損閘門**: 事前鎖定之三道硬驗收（Gate 1 預測光流、Gate 2 光照恆常、Gate 3 22 dB 底線）；V5.0 (V-JEPA 2) 因 Gate 1 落敗與 `-6.35 dB` PSNR 退步觸發立即關機至 `USD 0/hr`。
- **48×48×8 局部 3D 佔用體素（3D Occupancy Voxel）** (`$\mathcal{V} \in \mathbb{R}^{48\times 48\times 8}$`): 由本地蒸餾 DAV2 公制深度反投影建立的自車中心 3D 體素安全場（`72 KB` FP16），原生分離 `> 2.1m` 高架天花板與 `0.35–2.10m` 車身碰撞層。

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
24. <a id="ref-zh-vjepa22025"></a>Assran, M., Bardes, A., Fan, D., Garrido, Q., Howes, R., LeCun, Y., Rabbat, M., Ballas, N., et al. (2025). *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*. Meta FAIR (June 2025). [2506.09985](https://arxiv.org/abs/2506.09985) — *1M+ 小時影片 ViT-g (~1B) ＋ <62h DROID 零樣本 CEM MPC（~16s/步），為本專案 V5.0 蒸餾教師並於 60 FPS 實證觸發 HALT_SAVE_COMPUTE。*
25. <a id="ref-zh-sima22025"></a>SIMA Team, Google DeepMind (2025). *SIMA 2: A Generalist Embodied Agent for Virtual Worlds*. Google DeepMind (Dec 2025). [2512.04797](https://arxiv.org/abs/2512.04797) — *Gemini 骨幹自主推理與自我獎勵強化學習，雖為封閉資料中心模型，但印證自我評分演進方向。*
26. <a id="ref-zh-nitrogen2026"></a>Magne, L., Awadalla, A., Wang, G., Fan, L., et al. (NVIDIA / Stanford / Caltech) (2026). *NitroGen: An Open Foundation Model for Generalist Gaming Agents*. CVPR Oral (Jan 2026). [2601.02427](https://arxiv.org/abs/2601.02427) — *40,000 小時跨千款遊戲開源 493M 手把 VLA；不能直跑 M4 ANE，但為 V4.0 最佳離線手把先驗教師。*
27. <a id="ref-zh-ijepa2023"></a>Assran, M., Duval, Q., Misra, I., Bojanowski, P., Vincent, P., Rabbat, M. G., LeCun, Y., & Ballas, N. (2023). *Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture (I-JEPA)*. CVPR 2023. [2301.08243](https://arxiv.org/abs/2301.08243) — *非生成式影像潛空間區塊預測起點（ViT-H/14 ImageNet 線性 79.3%），建立拋棄像素解碼器的 JEPA 典範。*
28. <a id="ref-zh-vjepa2024"></a>Bardes, A., Garrido, Q., Ponce, J., Chen, X., Rabbat, M. G., LeCun, Y., Assran, M., & Ballas, N. (2024). *Revisiting Feature Prediction for Learning Visual Representations from Video (V-JEPA)*. TMLR 2024. [2404.08471](https://arxiv.org/abs/2404.08471) — *將 JEPA 擴展至 200 萬支無標註影片之時空遮罩預測（凍結 ViT-H/16 達 K400 81.9%、SSv2 72.2%）。*
29. <a id="ref-zh-vjepa212026"></a>Mur-Labadia, L., Muckley, M., Bar, A., Assran, M., Sinha, K., Rabbat, M., LeCun, Y., Ballas, N., & Bardes, A. (2026). *V-JEPA 2.1: Unlocking Dense Features in Video Self-Supervised Learning*. Meta FAIR (March 2026). [2603.14482](https://arxiv.org/abs/2603.14482) — *透過 Dense Predictive Loss 與 Deep Self-Supervision 解決 V-JEPA 2 密集幾何退化（機器人抓取 +20 點、NYUv2 0.307 RMSE），獨立印證本專案 V5.0 診斷。*
30. <a id="ref-zh-depthanythingv22024"></a>Yang, L., Kang, B., Huang, Z., Zhao, Z., Xu, X., Feng, J., & Zhao, H. (2024). *Depth Anything V2*. NeurIPS 2024. [2406.09414](https://arxiv.org/abs/2406.09414) — *595K 精準合成＋62M 偽標註真實影像單目深度基礎模型；本地蒸餾至凍結 VisionV31 151K 頸部（2.83 ms ANE）把暗面誤差砍 -64.6%、RMSE 20.89m→5.23m。*
31. <a id="ref-zh-occ3d2023"></a>Tian, X., Jiang, T., Yun, L., Mao, Y., Yang, H., Wang, Y., Wang, Y., & Zhao, H. (2023). *Occ3D: A Large-Scale 3D Occupancy Prediction Benchmark for Autonomous Driving*. NeurIPS 2023. [2304.14365](https://arxiv.org/abs/2304.14365) — *自駕 3D 語意佔據體素基準（0.4m/0.2m 體素），為本專案 48×48×8 局部 3D 佔據體素（靜態乾淨 99.81%、誤煞 0.78%）提供空間幾何脈絡。*
32. <a id="ref-zh-surroundocc2023"></a>Wei, Y., Zhao, L., Zheng, W., Zhu, Z., Zhou, J., & Lu, J. (2023). *SurroundOcc: Multi-Camera 3D Occupancy Prediction for Autonomous Driving*. ICCV 2023. [2303.09551](https://arxiv.org/abs/2303.09551) — *首創純視覺（推論期無 LiDAR）2D 至 3D 體素佔據升維，呼應本專案以單目 DAV2 公制深度反投影建構 3D 安全場。*

## 致謝與引用方式

本互動研究論文由 Vic Hsu（@vicnobody）與 AI Research Swarm 共同撰寫與交叉查核。全篇所有延遲、模型參數量、消融實驗、Epoch 01–12 衝刺計分與 41 項精選公開實機影音與圖像證據，皆取自 2026 年 12 月 16 日至 25 日之真實開發紀錄與公開文獻查證，不含任何虛構數值。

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
- **Published**: 2026-12-28 | **Span**: Dec 16 – Dec 28, 2026 (13 Days · 247 Live Epochs · 6 Technical Phases)
- **Keywords**: Black-Box Game Agent, Latent World Model, PS5 Remote Play, Apple M4 Pure-ANE, Optical Flow-Warp, Exogenous Physics Risk, Skill FSM & K6 Action Masks, Objective-Function-First, HG-DAgger, V-JEPA 2 Ablation, Depth Anything V2, 3D Occupancy Voxel, Single-Axis Pedal

> **TL;DR**: Directed by Vic Hsu (@vicnobody)'s physical intuition and stop-loss discipline with an AI Research Swarm across 13 days on a single Apple Mac mini M4 over black-box PS5 Remote Play (zero RAM/API, unstoppable 1× clock): Stage 1 falsified stitched VLMs (1,469–2,693 ms); Stages 2–3 delivered a 4.42–4.75 ms Pure-ANE world model, 11D exogenous PhysRisk (`AUC_hard` 0.3611 → 0.7226), and -74.1% Swift slimming (0.00% K6 bailout); Stage 4 locked anti-cheat S15 scoring to fuel V4.0 data harvesting; Stage 5 live evolution scaled **V4.0 (17.33M) → V4.1 (+138K 8D `nav_cond` + single-axis pedal)** to **49.27% live neural steering** (23 consecutive epochs `0.0000%` dual-pedal, `6/6` MEGA-SELL `+USD 11,885`), triggered **`HALT_SAVE_COMPUTE` (USD 0/hr)** on **V5.0 (V-JEPA 2)**, and crowned a USD 0 local **DAV2 metric depth (RMSE 20.89m → 5.23m) + 48×48×8 3D Occupancy Voxel (99.81% static clean)** stack backed by a 35-paper SOTA audit.

## Abstract

Controlling GTA VI autonomously on a retail PS5—locating cars on foot, nailing millisecond lockpick QTEs, setting GPS, and weaving through highway traffic—strips away every shortcut of Atari or RAM-backed Minecraft benchmarks [[12]](#ref-en-voyager2023) [[9]](#ref-en-dreamerv32025). Over Remote Play, the agent sees only compressed H.264 pixels and drives via 19-DoF gamepad packets against an unstoppable $1\times$ clock on one Apple Mac mini M4.

Through real video proofs and interactive labs, we document 13 days and 247 epochs of human–AI engineering: Stage 1 falsified stitched VLMs; Stages 2–3 achieved a USD 8.1 4.42–4.87 ms Pure-ANE world model, $+1/+5/+10$ Flow-Warp, 11D exogenous PhysRisk (`AUC_hard` 0.3611 → 0.7226), and -74.1% Swift slimming (`TriLeak = 0.00%`); Stage 4 institutionalized anti-cheat $S_{15}$ scoring; Stage 5 live evolution deployed V4.0 (17.33M two-phase frozen) → V4.1 (`+138K` 8D `nav_cond` + single-axis pedal) to land `6/6` autonomous car sells (MEGA-SELL `+USD 11,885`) and **49.27%** native neural steering (23 consecutive epochs `0.0000%` dual-pedal), enforced `HALT_SAVE_COMPUTE` on V5.0 (V-JEPA 2) (independently echoing Meta's March 2026 `V-JEPA 2.1` [[29]](#ref-en-vjepa212026) diagnosis), and stacked USD 0 local DAV2 metric depth [[30]](#ref-en-depthanythingv22024) with a `48×48×8` 3D Occupancy Voxel grid [[31]](#ref-en-occ3d2023) [[32]](#ref-en-surroundocc2023) alongside a 35-paper SOTA red-team audit.

## Featured Explainer Videos (5-Min Plain-Language Story + 15-Min Deep Dive)

### 5-Min Plain-Language Story (Recommended) (05:11)

*Single-narrator Mandarin storytelling × ~70% full-screen PS5 gameplay × clean everyday analogies—zero jargon walls, structured cleanly as Problem → Solution → Everyday Analogy → Result.*

- **Watch Online**: [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_explainer_5min_zh.mp4) | [Google Drive (05:11)](https://drive.google.com/file/d/1ZR91x8XaHbJa2DmTNQxxL9KQ9chO2-y9/view) (`vid_explainer_5min_zh`)
- **Format**: Single Narrator (zh-TW) · Native 1080p HTML5 Video (Speed Control + Chapter Seek) · Subtitles

| Time | Start (s) | Chapter | Highlights |
|---|---|---|---|
| `00:00–00:43` | `0s` | **Opening: No Cheats, No APIs—10 Days on a Retail PS5** 👤 | Day 1 lamppost crash vs. Day 10 night neon traffic—like handing someone a controller with no manual. |
| `00:43–01:34` | `43s` | **Stage 1: Cloud Brains Too Slow—Vic Calls a Clean Stop** 👤 | A 3-second delay is phoning a friend for steering advice at 80 km/h—driving blind across half a football field. |
| `01:34–02:27` | `94s` | **Stage 2: Intuitive Eyes + Predictive Brain (600× Faster)** | Like a seasoned driver glancing once for spatial feel—shrinking latency to 0.005 s (200×/sec) with 0% GPU clash. |
| `02:27–03:24` | `147s` | **Stage 3: Look 1·5·10 Steps Ahead + Step-by-Step Skill FSM** 👤 | Far lookahead + motion flow for driving, recipe-like Skill FSM + bailout lock for lockpicking/carjacking, and -74% code slimming. |
| `03:24–04:18` | `204s` | **Stage 4: Fix the Anti-Cheat Exam Rubric & Error Notebook** 👤 | Stopping AI from handing in a blank exam (parking against pillars for zero crash penalty)—12 hrs yielding 24 steals & 14 gold clips. |
| `04:18–05:11` | `258s` | **Reality Check & Stage 5 (V4.0) Next Steps** | You can't drop an F1 engine into a commuter scooter—what's truly blocked in 2026 vs. shortcuts we missed, plus 60 FPS V4. |

### 15-Min Deep-Dive Dialogue (15:21)

*A Mandarin (zh-TW) broadcast-style technical conversation with animated architecture diagrams and real GTA VI PS5 captures—tracing all five stages, Vic's human turning points, and our 29-paper SOTA red-team audit.*

- **Watch Online**: [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_explainer_15min_zh.mp4) | [Google Drive (15:21)](https://drive.google.com/file/d/1J28qV5NfbN5QmLTy0hpZjcx58VHBSWvy/view) (`vid_explainer_15min_zh`)
- **Format**: Two-Male-Voice Technical Dialogue (zh-TW) · 1080p Motion Graphics + Gameplay + Subtitles

| Time | Start (s) | Chapter | Highlights |
|---|---|---|---|
| `00:00–01:06` | `0s` | **Cold Open: 2.7s Cloud Crash vs. 4.4 ms Pure-ANE** 👤 | Opening contrast framing this 10-day sprint as a human-directed architecture journey led by Vic Hsu. |
| `01:07–02:25` | `67s` | **Why Black-Box PS5 Is 10× Harder: The 6 Structural Walls** | Unstoppable 1× clock, zero RAM/API, 3D camera coupling, hybrid analog/QTE/menu topology, irreversible penalties, and M4 budgets. |
| `02:26–03:57` | `146s` | **Stage 1 Model Stitching Wall & Vic's Decisive Pivot** 👤 | From wrapping native libchiaki to falsifying cloud/MLX/ACT stitching—and Vic pivoting to DualSense world-model capture. |
| `03:58–06:12` | `238s` | **Stage 2 Vision Encoder ↔ World Model & Label Contamination** | Intuitive breakdown of ConvNeXt-Femto dual latents, CLIP-512 intents, USD 8.1 / 4.87 ms Pure-ANE, and the 2.5h marathon wake-up call. |
| `06:13–08:57` | `373s` | **Stage 3 Flow-Warp, 11D Exogenous Risk & Skill FSM** 👤 | 125K forensic cleaning, the MSE Blur Paradox, the 53/53 coasting-crash shortcut, plus Vic's K6 hard masks & minimap-3D fusion. |
| `08:58–11:02` | `538s` | **Stage 4 Pausing Model Churn: S15 Objective & 12Hr Sprint** 👤 | How the 17:26 overpass pin triggered Vic's 100% SF takeover, anti-cheat S15 formula, 1 Hz Vitality Sparkline, and V4.0 data engine. |
| `11:03–12:55` | `663s` | **Honest Red-Team SOTA Audit: Did We Reinvent the Wheel?** | Grilling 29 verified 2011–2026 papers: what truly breaks on black-box PS5 versus 8 ready-made shortcuts we should have used earlier. |
| `12:56–14:18` | `776s` | **Human–AI Co-Design & the Day 0 → Day 7 Playbook** 👤 | Where Vic's human judgment rescued AI blind spots, distilled into a reusable next-time game-agent sequence. |
| `14:19–15:21` | `859s` | **Stage 5 V4.0 CausalFlow Blueprint & Interactive Paper Tour** | Previewing zero-at-zero action-causal flow decomposition, H=4 ActionChunk, 60 Hz Performance Mode, and the living roadmap. |

## AI Didn't Think of This Alone: 10 Pivotal Decisions Driven Directly by Vic Hsu

*Clarifying the real division of labor—every strategic brake, physical debugging catch, and anti-cheat rule originated from human engineering judgment*

We distilled 12 irreplaceable human turning points directly from 13 days of transcripts and Git history (10 foundational Stage 1–4 pivots plus 2 decisive Dec 27–28 V4.1/V5.0/3D Voxel pivots)—each contrasting how AI got tunnel-visioned against the exact human intuition or red line that redirected the system.

- **Vic Hsu (Human Lead) — Problem Framing, Physical Intuition & Quality Bar**: Strategic pivots & hard brakes: called the Day-2 stitching dead end, cut 74.1% Swift bloat, locked 100% SF takeover, and halted premature V4.0 GPU training; First-hand physical & gameplay intuition: explained analog lockpicking physics, spotted protagonist self-detection & camera mirroring, flagged multi-shop cooldown economics; System abstraction & accountability: invented SF/GF and per-stage K6 masks, dictated the S15 objective structure, enforced save-slot red lines and video-backed proof
- **AI Research Swarm (Execution Leverage) — Velocity, Forensics & Automation**: High-speed engineering: shipped native libchiaki C-bridge, PyTorch/CoreML world models, and hot-reload JavaScriptCore FSM in hours; Deep numerical & data forensics: exposed >41 dB gradient explosion, 9 poisoning bugs across 125K frames, the MSE Blur Paradox, and the 53/53 coasting-crash shortcut; Continuous closed-loop ops: ran 12 F1 pit-stop epochs, 4-tier pixel video forensics, 35-paper bibliography verification, and Drive sharding

| Stage / Date | Turning Point | Vic's Quote | AI Blind Spot | Human Insight & Outcome |
|---|---|---|---|---|
| Stage 1 (2026-12-16) | **Scrapping Window Scraping for Native Swift libchiaki & 4-Tier Goal Hierarchy** | "That's too slow—can we write our own Swift wrapper embedding chiaki directly?" | Initial plan relied on external chiaki-ng ScreenCaptureKit window scraping plus CGEvent keyboard presses, causing lag, focus theft, and zero analog stick fidelity. | Directed a native Swift libchiaki wrapper on Night 1, defined the 4-tier goal hierarchy (Long-Term > Short-Term > Ultra-Short > Actions), and articulated GTA VI's analog lockpick physics. → Created the zero-copy 60 FPS VideoToolbox + 19-DoF DualSense substrate powering every capture and experiment across all 10 days. |
| Stage 1 → 2 (2026-12-17) | **Calling the Stitching Dead End & Launching Physical DualSense Recording** | "I feel this turned out terrible—it feels like a dead end... Can I plug in my controller to record frames and actions so the agent can train?" | AI kept tuning 1.5–2.7s cloud/MLX VLMs and a 3-episode ACT server while stateless Jev choice prompts lacked any temporal wall-collision memory. | Diagnosed Jev's stateless blindness firsthand, refused sunk-cost patching, and demanded a < 50 ms local brain trained from physical USB-C DualSense demonstrations. → Launched PS5AIStudio and custom World Model V2—compressing latency to 4.867 ms Pure-ANE for USD 8.1 (302–553× faster vs. Cloud P50 1,469–2,693 ms; reaching 667× vs. 2,951 ms full stitched at V3.1 4.423 ms). |
| Stage 2 → 3 (2026-12-23–24) | **Banning Stale Clips & Enforcing Video-Backed Proof + Save-Slot Red Lines** | "Stop showing me an hour-old clip... why don't you record video and inspect it yourself?" | Hardware liveness (healthy FPS, 51.6 dB offline Recon) masked a 2.5h marathon with 0 road cruises and 203,670 HUD-burned frames; later reports occasionally cited stale clips. | Instituted 10-second step-mode trials, mandatory timestamped before/after video proofs, and hard user save-slot protection (locking Slot 1 and Slots 7–13; dedicating Slots 2–6 to AI). → Eliminated blind-run illusions and locked Stage 4 gold training clips at 100% 0%-HUD compliance with zero save corruption. |
| Stage 3 (2026-12-24) | **Cutting 74.1% Swift Code Bloat & Going Headless Menu-Bar** | "Stop opening the heavy app window from now on—it wastes too much CPU." | Five days of AI feature accumulation bloated Swift to 83 files / 95,368 lines with duplicate web servers and slow multi-minute Xcode builds. | Challenged redundant web ports, demanded an architecture SVG before coding, switched to a headless menu-bar daemon, and approved archiving legacy CV/BEV/Gemini engines. → Slimmed Swift to 24 files / 24,711 lines (-74.1%), doubled build speed, and enabled zero-recompile JavaScriptCore FSM hot-reloading. |
| Stage 3 (2026-12-25) | **Spotting Protagonist Self-Detection & Directing Minimap + 3D Depth Fusion** | "It keeps treating the protagonist as an obstacle ahead... when facing the camera, steering left means masking right." | Offline scalar metrics missed that the 3rd-person protagonist occluded center depth and ignored timing skew between radar rotation and 3D camera yaw. | Caught avatar self-detection and camera mirroring on live overlays, designed clean depth-opacity visualization, and directed fusing minimap arrow + GPS + 3D depth. → Triggered our Minimap-3D Sync study—separating spatial lookahead lead (0.40–5.77 s / 35–60 m -> 57.24% premature wall-cut) from +155 ms transient radar spring-damper lag (+243.2 ms vs. +88 ms 3D, steady ≈ 0 ms -> forbids minimap kd) to build 3-in-1 corridor driving. |
| Stage 3 (2026-12-24–25) | **Co-Designing SF / GF Separation, Per-Stage K6 Action Masks & Call Graph** | "When the triangle prompt appears, only triangle is allowed; when driving, only R2/L2 and left stick—constrain every stage strictly." | Neural outputs kept leaking fatal mid-drive Triangle bailouts while continuous full-frame OCR burned CPU with no sliding causal debug window. | Named the Skill FSM (SF) vs. Guard FSM (GF) split, invented 60 Hz stage-locked K6 whitelists, killed continuous OCR, and requested a 30s sliding window + editable Call Graph. → Shipped the 24-node / 17-SF / 5-GF / 9-K6-mask Call Graph, locking mid-drive bailout (TriLeak) at 0.0 seconds across all 12 Sprint epochs. |
| Stage 4 (2026-12-25) | **Architecting the Exclusive PS5 Lease Broker & Order-Independent Menu Atlas** | "Make agents register for the PS5 in a queue while others analyze clips offline so nobody thrashes the console." | Concurrent agents fought over single-console PS5 control, while hardcoded menu step counts broke whenever icons reordered. | Designed a single-PS5 lease broker to maximize console utilization alongside parallel offline QA, plus an order-independent icon/text menu matcher without brittle native OCR. → Shipped ps5_lease_broker.py and navigate_menu_atlas, enabling zero-conflict 12-hour multi-agent relay runs. |
| Stage 4 (2026-12-25) | **Ending Hybrid Policy Tug-of-War: Locking 100% SF Takeover** | "Isn't 100% SF takeover cleaner right now?" | AI kept tuning neural takeover confidence (0.80) while V3.3's policy head actively fought corridor rules—culminating in the 17:26 overpass pillar lockup 484 ft from Pay 'n' Spray. | Called an immediate halt to hybrid tug-of-war, pinned 100% SF control (re-scoping V3.3 to 60 Hz pure sensor + Shadow evaluator), and insisted we document why over-trusting neural policies failed. → Ended two-system conflict and began cleanly dual-logging s0_raw_pred vs final_safe_action pairs for K6 Action-DPO. |
| Stage 4 (2026-12-25) | **Inventing the S15 Objective, Active Survival SF & 1 Hz Vitality Sparkline** | "Look on the bright side—every bad trap is something you can learn how to escape." | Without an ungameable run objective, loose counters inflated repeated door grabs into fake streaks while busts and water traps were treated purely as wasted time. | Dictated S15's exact structure (active uptime, inverse-square milestone speed, bugs found × fixed, (5 - dead time) with arrest = death), flipped traps into Active Survival SF, and specified a 1 Hz CPU-style EMA Vitality Sparkline. → Caught Ep 01 reward hacking immediately, enforced Strict Anti-Cheat from Ep 06, and drove the rebound from Ep 08–09 lows to Ep 12's 4,904 peak (0.0s dead-wall). |
| Stage 4 → 5 (2026-12-25) | **Pulling the Brake on Premature V4.0 Training & Catching Shop Cooldowns** | "Feels too early to train—wait until the loop is smooth and every clip is verified." | As soon as the first shard packed, AI leaned toward launching GCP V4.0 training immediately and assumed repeated sales could always route to the nearest Pay 'n' Spray. | Halted premature GPU spend, instituted the 10-min run / 5-min F1 pit-stop 12-Hour Sprint with Drive-offload SSD discipline, and spotted single-shop Pay 'n' Spray sell cooldown economics. → Avoided wasting cloud runs on 0-sell / 30 Hz data, harvested 14 clean 0%-HUD gold clips + 8,969-frame Drive shard, and grounded V4.0's +60,000-frame graduation gates. |
| Stage 5 Live (2026-12-28) | **Rejecting Sunk-Cost Bias: Executing HALT_SAVE_COMPUTE on V5.0 (V-JEPA 2)** | Honor the pre-registered gates—failing Gate 1 stops training immediately; never burn Stage 3 compute on a blurred encoder. | Tempted by V-JEPA 2's frontier prestige, 5/5 lighting sweep, and barely-cleared 22.39 dB floor to keep spending cloud GPU hours. | Held the matched 600-step stop-grad 4-axis bar alongside the same-target f_T cross-dream audit, refusing to rationalize -6.35 dB PSNR and 1.54× Depth MAE loss. → Terminated cloud VM to USD 0/hr immediately and pivoted to USD 0 local DAV2 metric depth distillation (-64.6% dark error, 0.0e+00 z_wm drift). |
| Stage 5 Live (2026-12-28) | **Shadow-First >= 99% Gate & Tesla-Style 48×48×8 3D Occupancy Voxel Pivot** | Every smooth clip must clear >= 99% before live control takeover—validate in 100% Shadow first and separate ceilings via egocentric 3D voxels. | Wanted immediate live steering takeover after offline warning gains, or considered 25–60 ms/frame online 3DGS for 3D geometry. | Rejected 3DGS on 60 Hz M4 physics constraints in favor of a 72 KB FP16 48×48×8 voxel grid, and hand-recorded clean Dec 28 inland save slots. → Shadow BEV V3 caught 3 control-breaking E245 bugs at zero crash cost; Cand F cut false brakes 12.77% -> 0.78% and E247 opened 10.1m with 0.0s dead time. |

## 13-Day Six-Phase Evolution Overview

*Every strategic pivot was forced by live telemetry, forensic video evidence, and hard physical constraints—never guesswork.*

- **M4 Pure-ANE Edge Latency**: **1.97–2.83 ms** (55–56 FPS live · 0% GPU contention) — V4.1 WM 1.97–2.66 ms + P4 DAV2 Vision 2.826 ms + BEV 0.20 ms GPU
- **V4.1 Live Neural Drive**: **49.27%** (23-ep 0.0000% dual-pedal · 6/6 sells) — 69.3–78.1% medium GPS turns native V4.1 · E222 MEGA-SELL +USD 11,885
- **USD 0 DAV2 + 3D Voxel**: **99.81% / 5.23m** (Dark AbsRel -64.6% · 0.78% false brake) — 151K DAV2 (0.0 z_wm drift) + 48×48×8 Voxel 1,883 ms crash warning
- **V5.0 (V-JEPA 2) Gate**: **HALT · USD 0/hr** (5/5 lighting win vs. Flow FAIL -6.35 dB) — Disciplined stop on 1.94× heavier blurred backbone; matches V-JEPA 2.1
- **Slimming & 35-Paper Audit**: **-74.1% Swift** (95,368 → 24,711 lines · 32 verified refs) — Hot-reload Skill FSM + GF K6 masks (0.00% bailout) + 2011–2026 audit

- **[Stage 1 · Dec 16–17] Cloud Too Slow, Local Too Contended—Stitched VLMs Cannot Drive Real-Time** (`P50 1,469–2,693 ms · 34,712 telemetry rows`): After wrapping native libchiaki for 60 FPS streaming, benchmarks of Cloud Gemini (1,469–2,693 ms), local d1-omni-600M (2,516 ms), and 3-episode LeRobot ACT (147 ms) proved real-time driving requires a unified edge brain.
- **[Stage 2 · Dec 18–23] 7.752M ConvNeXt-Femto + Latent Dynamics Hit 4.87 ms Pure-ANE Despite Noisy Labels** (`4.867 ms Pure-ANE · Recon 51.6 dB · USD 8.1`): Trained on 97K frames for USD 8.1 on GCP L4, V2.2-Final ran at 205.5 FPS with 0% Metal GPU contention—yet a 2.5-hour live marathon (203,670 frames, 0 road cruises) exposed the brutal offline-to-online gap.
- **[Stage 3 · Dec 23–25] 125K Forensic Clean, +1/+5/+10 Flow-Warp, 11D PhysRisk & Hierarchical Skill FSM** (`ep48 AUC 0.36→0.72 · Swift -74.1% · 0% TriLeak`): USD 0 forensic cleaning fixed 9 poisoning bugs (V3.1 4.423 ms); V3.3 explicit Flow-Warp defeated the MSE Blur Paradox while 11D exogenous PhysRisk doubled unseen crash AUC_hard (0.36→0.72), backed by a -74.1% Swift slim-down and hot-reload JS Skill FSM.
- **[Stage 4 · Dec 25] Pausing Model Churn: 100% SF Takeover, S15 Scoring & 12Hr DAgger Data Engine** (`12 Epochs · 14 Gold Clips · 24 Steals · 0 Sells`): Ended hybrid policy tug-of-war (17:26 overpass pillar pin), deployed S15 anti-cheat scoring + 1 Hz Vitality Sparkline across 12 live epochs, caught 34 fake-30FPS slideshows & PS5 30Hz Fidelity mode, and packed an 8,969-frame (3.97 GB) V4.0 shard.
- **[Stage 5 Live] V4.1 Hits 49.27% Neural Drive; V-JEPA 2 Halted as USD 0 DAV2 + 3D Voxel Wins** (`49.27% Neural · 6/6 Sell · 99.81% 3D Voxel`): Adding just +138K policy params (8D nav_cond + single-axis pedal) yielded 23 epochs of 0.0000% dual-pedal and 6/6 MEGA-SELL (+USD 11,885); V5.0 (V-JEPA 2) triggered HALT_SAVE_COMPUTE (USD 0/hr) on Gate 1 Flow FAIL and -6.35 dB PSNR, while USD 0 local DAV2 (5.23m RMSE) + 48×48×8 3D Voxel (99.81% clean) won.
- **[Roadmap & Audit] Post-V4.1 Next Frontier: Clearing 99% Per-Clip 3D Voxel & Testing V5.1 Dense-JEPA** (`35 SOTA Papers · V4.2 / V5.1 Live Board`): Tracks graduated V4.0/V4.1 milestones alongside open V4.2 fused-Metal 3D Voxel hardening (closing E186 98.58% and SELL #4 box-van) and V5.1 Dense-JEPA—paired with our 35-paper red-team audit and Day 0–7 Playbook.

---

<a id="en-sec-1-problem"></a>

## 01. Why Black-Box PS5 AAA Game Agents Are Brutally Hard `Problem Formulation` (Core Difficulty)

*Six structural walls when you have no simulator fast-forward, no RAM API, no fixed camera rig, and no pause button*

> Forget Atari or Minecraft intuition: black-box PS5 GTA VI sits at the intersection of autonomous driving, GUI automation, and embedded robotics—minus every shortcut.

<a id="en-sec-1-problem-pomdp-physics"></a>

### Black-Box Real-Time POMDP & Two Hard Physical Laws

Formally, the agent faces a **Black-Box Real-Time POMDP**: its sole observation is a lossy LAN `libchiaki` H.264 stream $\mathbf{o}_t$, and its sole action is a 19-DoF DualSense vector $\mathbf{a}_t$. Zero RAM, zero velocity API, zero `env.reset()`, and zero pause-to-think [[16]](#ref-en-sima2024) [[15]](#ref-en-cradle2024).

> *Note 1.1*: Even over gigabit LAN with zero-copy `VideoToolbox`, DualSense-to-3D visual yaw lag still measures +87.97 ms peak (median +135.0 ms).

**Eq. (1)**

$$
\Delta d_{\text{blind}} = v \cdot \tau_{\text{total}}, \qquad T_{\text{RL}} = \frac{N_{\text{steps}}}{f_{\text{ctrl}} \cdot 86{,}400}
$$

*Two unforgiving physical laws of black-box console control: the left governs why slow VLMs crash in urban driving; the right governs why online RL from scratch cannot run on a single retail PS5.*

- `$\Delta d_{\text{blind}}$`: Distance traveled completely blind while waiting for a control decision. At $v = 72\text{ km/h}$ ($20\text{ m/s}$), a $1.5\text{–}2.7\text{ s}$ cloud VLM round-trip means $30\text{–}54\text{ m}$ of blind travel.
- `$\tau_{\text{total}}$`: End-to-end closed-loop latency (frame capture + neural inference + network + console rendering).
- `$T_{\text{RL}}$`: Wall-clock days required for $N_{\text{steps}}$ of online RL at $1\times$ real-time. At $f_{\text{ctrl}} = 20\text{ Hz}$, DreamerV3's $10^8$ steps demand 57.9 continuous days without resets [[9]](#ref-en-dreamerv32025).

**Table 1: Structural Difficulty Matrix Comparing Black-Box PS5 GTA VI Against Standard AI Benchmarks (Source: related_work_audit.md)**

| Dimension | Atari / ALE | Minecraft (Voyager) | CARLA / OpenPilot | OSWorld Desktop GUI | Black-Box PS5 GTA VI (Ours) |
|---|---|---|---|---|---|
| Simulation Clock | Accelerated $1{,}000\times$, pausable | Accelerated or forgiving tick | Accelerated sim / 20 Hz car | Turn-based static screens | **Strict $1\times$ wall-clock (30/60 Hz), unstoppable** |
| Internal State / API | Optional RAM / clean 2D sprites | Full JS API (coords, HP, items) | CAN bus speed, GPS, HD map | DOM / accessibility / pixels | **0% RAM/API — 100% H.264 pixels only** |
| Camera & Observability | Fixed 2D top-down/side | 1st-person mouse camera | Fixed calibrated vehicle rig | Static 2D viewport | **Dynamic 3rd-person auto-centering + night/water** |
| Action Topology | 4–18 discrete buttons | Discrete + high-level JS macros | Smooth 2D continuous control | Discrete click/type | **6-axis analog sticks + precision QTEs + menus** |
| Reset & Failure Cost | Instant `env.reset()` ($<1\text{ ms}$) | Scriptable respawn | Instant sim / safety driver | VM snapshot (~5s) | **Irreversible busts/death/save-slot risk; no reset** |
| Compute Budget | 1 CPU / GPU | Cloud GPT-4 API (seconds OK) | Dedicated automotive SoC/GPU | Cloud VLM (2–15s OK) | **Single Apple M4: Chiaki + VLM + $<7\text{ ms}$ ANE** |

<a id="en-sec-1-problem-six-walls"></a>

### The Six Structural Walls Governing Black-Box Console AI

> **[Interactive Explorable Module: `six_walls_interactive_lab`]** — **Interactive Stress Lab: Experience All Six Black-Box PS5 Physical Walls (6 Live Visual Cases)**
> Switch across all 6 walls with real GTA VI frames: 1× clock sample race, Cheat RAM vs. Raw Pixels toggle, 3D camera-pan optical flow drift, 3-mode control switcher, single-mistake penalty timeline, and Apple M4 16GB contention vs. Pure-ANE isolation.

**The Six Structural Walls Governing Our 10-Day Engineering Arc**

1. **Wall 1: Unstoppable 1× Clock & Blind Travel**: 100M online steps at 20 Hz take 57.9 nonstop days; at 60 km/h, a 2 s lag sends the car 33.3 m blind.
2. **Wall 2: Zero-RAM / Zero-API Pixel Black-Box**: No speedometer, ignition, seat, or crash flags—even PS5 30 FPS duplication inside a 60 Hz stream required pixel forensics.
3. **Wall 3: Non-Stationary 3D Camera Coupling**: Hidden auto-centering drifts open-loop yaw $20^{\circ}\text{–}45^{\circ}$ in 5–8 s; dark overpasses and passing cars spoof single-frame state and optical speed.
4. **Wall 4: Four Incompatible Control Regimes**: One 'Steal & Sell' loop chains pedestrian servoing, millisecond QTEs, pause-map menus, and 60 Hz analog steering—breaking monolithic policies.
5. **Wall 5: Irreversible Penalties & Save-Slot Red Lines**: A 0.1 s accidental △ (`TriLeak`) bails out at highway speed; 90 s stalls end in arrest; stray menu clicks risk overwriting player saves.
6. **Wall 6: Single-Machine Apple M4 Contention**: One Mac mini must run 60 FPS decoding, 0%-HUD recording, optional GPU VLM rescue, and a **$< 7\text{ ms}$ Pure-ANE (0% GPU)** motor brain.

---

<a id="en-sec-2-stage1"></a>

## 02. Stage 1: Model Stitching (PS5GeminiAgent) — Trapped Between Cloud Latency and Local Contention `Stage 1 · Model Stitching` (Dec 16–17, 2026)

*48 hours and 34,712 live telemetry rows empirically falsifying off-the-shelf VLM stitching for real-time driving*

> The obvious baseline—streaming PS5 into cloud Gemini and local perception/action models—died within 48 hours on real latency and lamppost crashes, while leaving us a 60 FPS native `libchiaki` core.

<a id="en-sec-2-stage1-libchiaki"></a>

### From Window Scraping to Native libchiaki on Day 1

Window scraping + keyboard simulation immediately failed on lag, focus theft, and zero analog fidelity. That same night, we wrapped `libchiaki` natively in Swift (`chiaki_bridge.c`) with zero-copy 60 FPS `VideoToolbox` decoding and full 19-DoF DualSense control.

> *Note 2.1*: Vic also authored a spoiler-free GTA VI mechanics primer and 10 skill packs to ground early VLM prompts.

> **[VIC_DECISION] Human Turning Point #1: Wrapping Native libchiaki & Defining the 4-Tier Goal Hierarchy (2026-12-16)**
>
> Rejecting sluggish screen capture on Night 1, Vic asked: *'That's too slow—can we write our own Swift wrapper embedding chiaki directly?'* He also set our **Long > Short > Ultra-Short > Action** hierarchy and articulated GTA VI's analog lockpick physics (*hold on red, sweep otherwise, keep pressure*).
>
> *Takeaway*: One native process owning both 60 FPS capture and 19-DoF actuation unlocked all 10 days of rapid experiments.

<a id="en-sec-2-stage1-cloud-wall"></a>

### Empirical Latency & Contention Breakdown Across 34,712 Telemetry Events

We then stitched cloud Gemini, local MLX `d1-omni-600m`, CoreML Depth/YOLO, LeRobot ACT [[11]](#ref-en-act2023) [[21]](#ref-en-lerobot2024), and HSV-PID inside `PS5GeminiAgent`. See the real blind-driving sequence below, followed by 34,712 SQLite telemetry events (Table 2).

> *Note 2.2*: Unlike CRADLE [[15]](#ref-en-cradle2024) pausing RDR2 across 2–19 s GPT-4V turns, real-time GTA traffic cannot pause out cloud lag.

> **[Visual Case Storyboard: `sb_s1_cloud_blind_drive` · 4-Frame Sequence]** — **Real Cost of 2.7s Cloud Latency: Controlling a 3D World Blindfolded**
> Live Dec 16 capture: right-hand decision logs spike to 414–1,661 ms while consuming 157K+ tokens, reducing real-time PS5 control to slideshow pulses.
> - ****: Frame uploaded: avatar stands in courtyard awaiting cloud action.
> - ****: Cloud stalls >1.2s; stale move_forward keeps pushing blindly.
> - ****: 1.6s late response nearly clips a passerby beside the glass door.
> - ****: 166K tokens burned just to walk indoors—unviable for live driving.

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

> **[Interactive Explorable Module: `stage1_stitched_arch`]** — **Interactive Architecture Diagram: Stage 1 4-Tier Stitched Stack & M4 Contention Bottlenecks**
> Click any tier to inspect verified latencies, failure rates, and why bolting off-the-shelf models together stalled on black-box PS5 (native HTML/SVG redraw).

> **[Interactive Explorable Module: `latency_simulator`]** — **Interactive Simulator: Real-Time Latency & Compute Contention Wall (Stage 1 vs. Pure-ANE)**
> Adjust vehicle speed and toggle between Cloud VLM (1,469–2,693 ms), Local MLX/7B contention, and Apple M4 Pure-ANE (4.4–5.4 ms) to see blind braking distance in real time.

> **[Visual Case Storyboard: `sb_s1_stitched_crash_seq` · 4-Frame Sequence]** — **Why Stitching YOLO11n + DepthAnythingV2 Still Slams Into a Lamppost**
> Dec 17 peak stitching capture: YOLO boxes (left) + 10.6 Hz DepthAnythingV2 (right) still drift off-lane due to fragmented timing and coarse 220 ms pulses.
> - ****: Exiting ramp: disjoint detector and 10.6 Hz depth lack unified dynamics.
> - ****: City traffic: YOLO tags cars, yet heuristic rules fire coarse throttle pulses.
> - ****: Coarse L/C/R depth averages miss thin poles as the car drifts onto the curb.
> - ****: Direct lamppost collision in sparks—decisive proof against stitched rules.

**Stage 1 Signature Evidence (2 Clips): 2.7s Cloud Freeze & Stitched Vision Lamppost Crash** — *Two decisive failure clips proving why multi-second cloud loops freeze locomotion and why 10.6 Hz stitched YOLO+Depth still rams a roadside lamppost.*

- **Stage 1 Live Capture: Cloud Gemini VLM Loop & 450–1,660 ms Latency Wall** (`vid_s1_cloud_vlm_latency`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s1_cloud_vlm_latency.mp4) | [Google Drive](https://drive.google.com/file/d/1eJF7o_kXkcLVopTQDGZ56rymNkTm2URQ/view)
- **Stage 1 Stitching Limit: YOLO11n + DepthAnythingV2 + Rule Driver Crashing into Lamppost** (`vid_s1_stitched_yolo_depth_crash`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s1_stitched_yolo_depth_crash.mp4) | [Google Drive](https://drive.google.com/file/d/1LjPoqLKMK1dmmb7iZiWb8pKC8O8dKnLb/view)

> **[DEAD_END] Verified Dead End: Pure Cloud VLMs or Heavy Local Model Stitching in the Real-Time Driving Loop (2026-12-17)**
>
> **Cloud Latency Wall (P50 1,469–2,693 ms)**: At 72–100 km/h, every cloud turn drives 30–75 m blind—physically impossible to steer.
>
> **Local GPU Contention + Stateless Blindness**: Stacking MLX 600M, 1.24 GB MPS ACT, and Depth/YOLO choked Metal GPU (20–30 FPS, 259 timeouts), while single-frame choice prompts lacked temporal wall memory.
>
> *Takeaway*: On Dec 17, Vic scrapped stitching and pivoted to USB-C DualSense recording + a dedicated sub-50 ms World Model (`PS5AIStudio`).

> **[VIC_DECISION] Human Turning Point #2: Calling the Dead End & Pivoting to Physical DualSense Capture (2026-12-17)**
>
> While AI kept tuning 2.5 s local models, Vic pulled the plug: *'I feel this turned out terrible—it feels like a dead end... Can I plug in my DualSense to record frames and actions so the agent can train?'*—locking three specs: no cloud steering, **< 50 ms edge latency**, and self-verifying web telemetry.
>
> *Takeaway*: Calling a clean reset at Hour 48 saved the sprint from cloud-VLM quicksand.

---

<a id="en-sec-3-stage2"></a>

## 03. Stage 2: Custom Latent World Model V2 (V2.0 → V2.2-Final) — Demystifying Vision Encoder ↔ World Model Interaction `Stage 2 · World Model V2` (Dec 18–23, 2026)

*Hitting 4.867 ms Pure-ANE (205.5 FPS, 0% GPU) for USD 8.1 in cloud compute—and explaining why overall control leaped even under noisy labels*

> Designing a compact World Model specifically for Apple M4 Pure-ANE hit 4.867 ms (0% GPU) for USD 8.1—while teaching hard lessons about label contamination and a sobering 2.5-hour live marathon.

<a id="en-sec-3-stage2-vision-training"></a>

### Intuitive Architecture: How Vision Encoder and World Model Actually Cooperate

The split is intuitive: **`Vision Encoder` acts as fast eyes** compressing 288×512 RGB into an $18\times 32\times 64$ spatial grid $\mathbf{z}_{\text{wm}}$, while **`World Model` acts as a predictive brain** fusing 8 past grids, actions, and intent—making temporal reasoning >100× cheaper.

> *Note 3.1*: 85 classical BEV/Smith/Pacejka iterations (Dec 18–21, 100/100 sim survival) validated inertia physics but proved 95K lines of CV Swift unmaintainable.

Our core principle is **train-heavy, deploy-featherweight**: 8 multi-task and four-teacher heads chisel true 3D geometry into `z_wm` during training, then strip to **0.00 ms** at CoreML export—cutting end-to-end latency **667× (`2,951 ÷ 4.423 ms`)** to **4.42–4.87 ms (0% GPU)**. Replay the race below.

> **[Interactive Explorable Module: `model_paradigm_race`]** — **Proportional-Time Paradigm Race: Old Stitched Pipeline (2,951 ms) vs. Unified Vision + World Model (4.42 ms)**
> Hit Replay Race to feel the 667× gap (full stitched 2,951 ms ÷ V3.1 4.423 ms) in exact 1:1 slow-mo or fast-forward, and toggle Training vs. Deploy (0.00 ms stripped ANE).

<a id="en-sec-3-stage2-training-lab"></a>

### End-to-End 4-Stage Visual Training Lab: Depth & SemSeg Are Trained in Stage 1 (25 Real Samples)

Answering the core question directly: **YES — 335M monocular depth and 8-class SemSeg train directly inside Stage 1-A alongside 3.58M No-Skip RGB (deploying at 5.315M in V2.2 and 5.461M in V3.1/V3.3).** Our unfolded 4-block lab below shows Student vs. 335M Teacher Depth side-by-side with zero toggle across 25 real samples, plus 12 Pos/Neg crops, World Model training, and Inference stripping.

> **[Interactive Explorable Module: `training_pipeline_lab`]** — **Unfolded 4-Block Visual Training Lab: Side-by-Side Vision → Pos/Neg Annotation → World Model Training → Inference Stripping**
> All four blocks expanded: Block 1 pairs 5.3M Student & 335M Teacher Depth + SemSeg side-by-side (25 samples, zero toggle, sync crosshair + RGB overlay) plus a 5-scene Epoch 0–12 Learning Cinema; Block 2 combines a live Steep Sigmoid TTC slider, 8-question real-frame Labeler Challenge, and 12 Pos/Neg cards; Block 3 unfolds RoPE World Model +1/+5/+10 Flow-Warp; Block 4 audits 8 stripped components (0.00 ms) vs. 5 deployed Pure-ANE modules.

<a id="en-sec-3-stage2-data-annotation"></a>

### Step-by-Step Data Annotation Pipeline (Steps 1–5): Reproducible Spec From Raw PS5 Capture to Training Tensors

Here is the exact, reproducible 5-step pipeline converting raw black-box PS5 captures into training tensors (paired with the 12 real crops in Block 2 above):

**Five-Step Reproducible Offline Data Annotation Protocol (100% Code-Verified Against v3_pipeline)**

1. [Step 1] **Step 1 — Wall-Clock Sync & 9-Rule Forensic Purge (`RT-01..RT-09`)**: Honest disclosure: despite a 60 Hz DualSense sender, PS5 30Hz Fidelity Mode capped human capture at **29.72 Hz actual (median dt 35.61 ms, NOT 60 Hz)**. We fixed `50fps` header drift via `monotonicNs`, scrubbed 3,346 fake `dpad_right` & 534 fake `triangle` (`ep=46`), fixed `ep=48` mirroring, added a >=10 s embargo, and masked 4,325 bad frames → 125,403 clean frames (Train 101,323 / Val 15,065 / Test 8,791).
2. [Step 2] **Step 2 — Offline 4-Teacher Cache (13.42 GiB + 28K ADE20K)**: **DepthAnythingV2-Large 335M** (per-frame `p2..p98`, 3D `dep_valid` masked), **SegFormer-B0/B2** (8-class asphalt Road + Class 6 Water, minimap masked), **YOLO11n** (6-class CenterNet + Top-6 boxes), and **MobileCLIP-S1** (512D L2).
3. [Step 3] **Step 3 — 11D Exogenous Risk (132 Anchors + 2.0 s Steep Sigmoid TTC)**: Active land driving only (excludes 1,974 boat frames, menus & 2 s door shake); 132 impact frames locked at `1.000` with backward 2.0 s steep Sigmoid ($k=5.5, \text{mid}=0.90\text{ s}$), maneuver capped at `0.78` (T0=107,164 / T1=17,972 / T2=467), strictly enforcing $\partial p_{\text{risk}}/\partial \mathbf{a} \equiv 0$.
4. [Step 4] **Step 4 — `DISOpticalFlow` (+1f/+5f/+10f) & Self-Supervised EgoSpeed**: `72×128` backward flow across gap-free pairs saved as `dis_flow_gt_v33.f16`; frozen student `VisionV31` extracts 6D upper-hood `depth_cue` (zero shift), and RX-cancelled road flow gives `ego_speed_gt` ($r = 0.967$).
5. [Step 5] **Step 5 — Expert Policy & `GF K6` Contrastive DPO Negatives**: Strict causal `a[t-1] → a[t]`: 100% human demos + 14 0%-HUD Gold SF clips (523.6 s) get `policy_weight=1.0` (UI/SysID = `0.0`); 12 s post-boarding `tri_suppress` (4×); live `K6` vetoes pair into 441 packed (1,691 previewed) DPO negatives + 13 failure clips.

To stop segmentation and dynamics from fighting over gradients, VisionV2_2 (5.315M, 3.677 ms ANE) uses a **Dual Latent Bridge**: high-res `f8` drives SemSeg/Det and train-only RGB decoding (0.00 ms deploy), while bounded `z_wm` feeds WorldModelV2_1 (2.437M, 1.190 ms).

> *Note 3.2*: From-scratch V2.1.1 memorized textures (36.10 dB) yet collapsed -9.58 dB on unseen depth; ImageNet-1K ConvNeXt-Femto unlocked 3D generalization.

**Eq. (2)**

$$
\begin{aligned}
\mathbf{z}_{\text{wm},t} &= 4.0 \tanh\!\big(0.25 \cdot \operatorname{Conv}_{1\times 1}(g_{18,t})\big) \in (-4, 4)^{64\times 18\times 32}, \\
\mathbf{F}_{\text{spatial},t} &= \big[\mathbf{z}_{\text{wm},t},\; (\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1},\; X_{\text{grid}},\; Y_{\text{grid}}\big]
\end{aligned}
$$

*The two core tensor contracts linking Vision Encoder and World Model: left bounds the latent manifold cleanly for FP16 ANE parity; right builds 576 cells of spatial looming motion queried separately by action and collision-risk Cross-Attention heads.*

- `$\mathbf{z}_{\text{wm},t}$`: Bounded spatial latent map (576 cells) ensuring Vision outputs and World Model next-state predictions $\hat{\mathbf{z}}_{t+1}$ share the exact same manifold.
- `$(\mathbf{z}_{\text{wm},t} - \mathbf{z}_{\text{wm},t-1})m_{t-1}$`: Drop-masked temporal latent difference capturing approaching obstacles (looming optical motion), curing V2.0's collision blindness.
- `$\mathbf{g}_{\text{CLIP}} \in \mathbb{R}^{512}$`: Exogenous 12-intent CLIP-512 bank (`drive_straight`, `overtake_avoid`, `approach_car`, etc.) modulating the 3-layer causal Transformer via bounded FiLM $x(1 + 0.3\tanh\gamma) + 0.3\beta$.

**Eq. (3)**

$$
\begin{aligned}
\mathcal{L}_{\text{dB}}(e_i) &= \log_{10}\!\left(e_i + 2.5\times 10^{-4}\right) + 3.6, \\
\text{OOD\_conf}_t &= \exp\!\left(-2.5 \cdot \operatorname{RMSE}(\hat{\mathbf{z}}_t, \mathbf{z}_t)\right)
\end{aligned}
$$

*Left: Saturated Log-PSNR loss preventing 3,000–10,000× gradient explosions above 41 dB. Right: Zero-latency world-model OOD surprise forming one pillar of our 3-layer calibrated confidence head (+1.2K params, +0.00 ms ANE).*

- `$\mathcal{L}_{\text{dB}}$`: Raising the floor from $2\times 10^{-5}$ to $2.5\times 10^{-4}$ stabilized convergence cleanly to 51.60 dB.
- `$\text{OOD\_conf}_t$`: Instantaneous surprise between predicted $\hat{\mathbf{z}}_t$ and observed $\mathbf{z}_t$, paired with heteroscedastic `act_conf` ($r = -0.3294$ vs true Test control error) and post-hoc temperature scaling (`T_risk = 2.3667`, Test `ECE = 0.0961`).

> **[Interactive Explorable Module: `world_model_explorer`]** — **Interactive Architecture Explorer: Vision Encoder ↔ World Model & Label Contamination**
> Click any tensor module for shapes and M4 ANE latency, and open the 4-case Real Contamination Inspector (RT-01..RT-04) showing real poisoned symptoms vs. forensic fix deltas.

> **[Interactive Explorable Module: `stage2_dual_lane_arch`]** — **Interactive System Diagram: M4 3-Lane Hardware Isolation & V2.2-Final Train-vs-Deploy Graph**
> Tab A contrasts M4 Metal GPU (S2/S1) against Pure-ANE (0% GPU · 4.87 ms); Tab B toggles training-only decoders stripped to 0.00 ms at CoreML export.

<a id="en-sec-3-stage2-label-contamination"></a>

### Label Contamination Forensics: Why Did Overall Performance Still Surge?

Across 97,036 frames and our 13.42 GiB 4-teacher cache (7.35h on 1× L4, **USD 8.1** total), we exposed three severe **label contamination** traps:

> *Note 3.3*: Full V2.2 training cost just **USD 8.1** on a single GCP NVIDIA L4.

**Major Stage 2 Label Contamination & Overfitting Bugs Uncovered**

- **V2.0 Risk Leakage + 84K False-Zero Risk**: Leaking `risk05` into intent and zero-filling unlabeled 84K frames gave **0/271 (0%)** live crash recall; causal shifting + domain masking lifted Test AUROC to **0.8364**.
- **Step 3 Ep 01 Double-Amplification Overfitting (17.5–60×)**: Stacking oversampling + `pos_weight` blew Val risk loss to 9.45; gentle 1.8× sampling + Focal BCE cut `act6_mae` **-31.4%**, `R2/L2` **-48.4%**, and FPs **-87.1%**.
- **Missing Water Class & Legacy Button Noise**: Cityscapes lacked Water and early episodes hid legacy button noise—later purged for USD 0 in Stage 3 V3.1.

> **[Visual Case Storyboard: `sb_s2_contamination_vs_distill` · Before vs. After Visual Proof]** — **Same-Frame Proof: From V2.0 Blurry Blindness to V2.2 4.87 ms Pure-ANE Geometry**
> Leak-free unseen test frames comparing early V2.0 blur against V2.2-Final distilled via 335M Depth-Large and pretrained ConvNeXt-Femto at 4.87 ms.
> - ****: BEFORE Early backbone and gradient instability smear all three SUVs and stripes. → AFTER Sharp rims, glare, hoodie folds, and stripes restored cleanly at 4.87 ms.
> - ****: BEFORE Close dark palm trunk on the right vanishes completely into purple haze. → AFTER Dark right-side palm column and open sedan pop out in bright near-field depth.

**Why did V2.2 still surge despite noisy labels?** Dense 335M depth and semantic gradients denoised sparse button errors; `CPU_AND_NE` ran in **4.867 ms (0% GPU, 2.28× faster than M4 GPU)**; and dropping 75% of history (`k=8→2`) caused zero accuracy loss (`z_next cos = 0.9441`).

**Stage 2 Signature Contrast (2 Clips): Collision & Label-Noise Audit vs. First 4.87 ms Pure-ANE Drive** — *One clip exposes residual collision blind spots under noisy labels; the other proves our 600× latency leap into smooth live Pure-ANE driving.*

- **Stage 2 Collision Audit: V2.2 High-Speed Real Driving & Risk Calibration Inspection** (`vid_s2_v22_collision_audit`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s2_v22_collision_audit.mp4) | [Google Drive](https://drive.google.com/file/d/1P2JCl9y4P2tNq-MftS9GPE5GBB0Z53ao/view)
- **Stage 2 Breakthrough: V2.2 Apple M4 Pure-ANE Closed-Loop Live Driving Highlights** (`vid_s2_v22_live_highlights`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s2_v22_live_highlights.mp4) | [Google Drive](https://drive.google.com/file/d/1YOhv3tForUAv-8LmvijsIMteavaL_AUL/view)

> **[WARNING] The 2.5-Hour Live Marathon Wake-Up Call: 51.60 dB Offline ≠ Closed-Loop Driving (2026-12-23)**
>
> A 2.5-hour PS5 marathon (203,670 frames) ran flawlessly on silicon (12.6 ms, 0% GPU) yet achieved **0 long road cruises**: misfiring rules hijacked 82.3% of frames (38.3% falsely swimming against a dry white wall), leaving neural control only 11.9% airtime.
>
> Worse, debug boxes burned into all 203,670 frames (100% unusable for training), and 51.60 dB Recon hid an `s1` skip illusion (`z_wm`-only decoded to 24.60 dB).
>
> *Takeaway*: Healthy FPS masks behavioral collapse; always split 0%-HUD capture from debug overlays.

> **[VIC_DECISION] Human Turning Point #3: Enforcing Timestamped Video Proof & Player Save-Slot Red Lines (2026-12-23 — 12-24)**
>
> After burning 203,670 frames, Vic banned stale status clips (*'Stop showing me an hour-old clip... record and inspect it yourself'*) and enforced three laws: 10s timestamped video proofs, 0%-HUD dual-track capture, and hard save-slot locks (Slot 1 & 7–13 off-limits).
>
> *Takeaway*: Fresh gameplay video as mandatory proof killed dashboard illusions and locked 100% 0%-HUD gold hygiene.

---

<a id="en-sec-4-stage3"></a>

## 04. Stage 3: Scaling, Data Forensics & Neuro-Symbolic Control (V3.0 → V3.3 + Skill FSM) `Stage 3 · V3.0–V3.3 + Skill FSM` (Dec 23–25, 2026)

*Attacking stubborn neural output flaws with +1/+5/+10 multi-horizon forecasting, Optical Flow-Warp, 11D exogenous PhysRisk, and a hot-reloadable Skill FSM*

> We stopped chasing vanity PSNR and shipped four rapid upgrades (V3.0 → V3.3: USD 0 125K cleaning, explicit Flow-Warp, 11D exogenous PhysRisk) alongside a -74.1% Swift refactor into hot-reload Skill FSM + GF K6 masks.

<a id="en-sec-4-stage3-v30-v31-cleaning"></a>

### V3.0 No-Skip Pixel Manifold & V3.1 USD 0 125K Forensic Cleaning

**V3.0** (8.199M, 5.445 ms) removed skip connections (`z_wm`-only Recon 24.60 → **33.59 dB**) and added RoPE + 32-Slot EgoMemory (5.29° error), yet failed a lethal test: at the exact millisecond of a T-bone (`clrC = 0.02`), V3.0 reported **SAFE 8.5%** at 98% confidence while holding 88% throttle!

> *Note 4.1*: Regime C also showed neural `stuck_prob` at just 5.44% on wall stalls—proving deterministic K2/K3 watchdogs mandatory.

Before spending another cloud dollar, **USD 0 local forensics across 125K frames (V3.1)** purged 9 poisoning bugs (`ep=46`'s 3,346 fake `dpad_right` & 534 fake bailouts, 18 clips' 50 Hz clock skew warping RoPE 1.75×, 0.10 s split leaks) with Vic resolving 34/34 disputes. **V3.1** hit **4.423 ms (226.1 FPS)** and slashed unseen `ep=48` errors (**LX -29.8%, R2 -42.8%, L2 -28.6%**).

<a id="en-sec-4-stage3-risk-labeling-multihorizon"></a>

### Key Innovations: +1/+5/+10 Multi-Horizon, Explicit Optical Flow-Warp & 11D Exogenous PhysRisk

Yet V3.1's texture risk still peaked at 0.3267 on unseen `ep=48` (`AUC_hard = 0.3611`), proving visual heads memorize training crashes. Across **V3.2-MH → V3.3**, 132-anchor TTC, `DISOpticalFlow` (`24/16/10` weights, zero `+10f` pixel MSE), and 11D exogenous physics broke the ceiling:

> **[AI_DISCOVERY] AI Engineering Discoveries #1 & #2: The MSE Blur Paradox & Coasting-Crash Shortcut Trap (2026-12-25)**
>
> **MSE Blur Paradox (V3.2-MH)**: At +5/+10f, **Dumb-Blur (13.46 dB)** and gray **Flat-Mean (14.78 dB)** beat predictions (13.12 dB)—MSE rewards blurring uncertainty into gray. We early-stopped at Ep 06.
>
> **Coasting-Crash Shortcut (V3.1 `0.3611` & V3.3 Run 1 `0.292` → Run 2 `0.7226`)**: 90.1% of Train crashes had active steering whereas 100% (53/53) of unseen `ep=48` crashes were hands-off coasting; **V3.1 (0.3611)** and **V3.3 Run 1 (0.292, still carrying `a_last[6]`)** fell into textbook *Causal Confusion* [[5]](#ref-en-causalconfusion2019) (whereas V3.0 scored `0.6274`), rebounding to `0.7226` once actions were excised.
>
> *Takeaway*: Excising action history (11D exogenous physics) and warping via explicit optical flow unlocked true unseen generalization.

**Eq. (4)**

$$
\begin{aligned}
\hat{\mathbf{z}}_{t+k} &= \operatorname{GridSample}\!\big(\mathbf{z}_t,\; \mathbf{G}_{\text{base}} + \mathbf{u}_{t \to t+k}\big) + 0.35\tanh(\mathbf{r}_{t+k}), \\
p_{\text{risk}} &= \sigma\!\Big(f_{\text{phys11}}\big(\mathbf{d}_{\text{hood}}^{(6)},\; \mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}\big)\Big)
\end{aligned}
$$

*V3.3 core formulation ($k \in \{+1, +5, +10\}$): left warps latent grids explicitly via CoreML-native `F.grid_sample` using DIS-supervised 2D optical flow $\mathbf{u}_{t \to t+k}$; right restricts hazard prediction strictly to 11 exogenous physical scalars guaranteeing $\partial p_{\text{risk}} / \partial \mathbf{z}_{\text{seq}} \equiv 0$ and $\partial p_{\text{risk}} / \partial \mathbf{a}_{\text{hist}} \equiv 0$.*

- `$\mathbf{u}_{t \to t+k}$`: Predicted 2D backward optical flow field `[B, 2, 18, 32]` capturing scene motion without pixel blurring.
- `$\mathbf{d}_{\text{hood}}^{(6)}$`: Left/center/right upper-hood depth and temporal derivatives from frozen VisionV31 (zero teacher-student gap).
- `$\mathbf{v}_{\text{ego}}^{(2)},\; \operatorname{div}(\mathbf{u})^{(3)}$`: Decoupled ego-speed (`r = 0.967` vs optical flow speed) and 3-band radial looming divergence (TTC physics).

**V3.3 (8.242M total = VisionV31 5.461M + WM 2.781M; live Swift component sum 4.699 ms [`3.412 + 1.287 ms`], joint P50 4.745 ms; 5.445 ms CoreML bench)** validated pure-physics generalization: stripping `a_last[6]` flattened steering bias to `1.02–1.08×` (removing V3.1's `8.98×` action shortcut), doubling unseen `ep=48` `AUC_hard` to **0.7226** and hitting **0.9733** on T-bone impacts (peak `0.7593`, `calm_p50 = 0.1495`), while beating Copy-Last and Dumb-Blur across +1/+5/+10f (Warp SSIM 0.7593 / 0.5631 / 0.4903). Only Gate A lateral shift stayed weak at 0.236 px (~95% inertia), directly motivating V4.0—see the frame-by-frame T-bone storyboard below!

> **[Visual Case Storyboard: `sb_s3_coasting_shortcut_vs_physrisk` · 4-Frame Sequence]** — **0.8s Before Impact to T-Bone Contact: V3.0 False-Safe 8.5% vs. V3.3 Early Warning**
> Identical collision clip (204033): watch 11D Exogenous PhysRisk break the 53/53 coasting-crash shortcut and warn 0.3s before impact.
> - ****: Approaching intersection at 47 km/h: V3.3 holds quiet green SAFE cruise.
> - ****: Cross-traffic cuts in: 0.3s early, optical looming (+0.11) flips V3.3 to EVASION 38.5%.
> - ****: Old V3.0 failure: mid-impact, it flashes green SAFE 8.5% at 98% conf holding 88% gas.
> - ****: Same frame under V3.3 spikes to 67.3% (74.0% next) while V3.0 bar stays flat at 10.1%.

> **[Interactive Explorable Module: `visual_ab_loupe`]** — **Interactive Zoomable A/B Comparator: Origin / Teacher / Golden / Old vs. Distilled & Flow-Warp (2× / 4× Loupe)**
> 5 pixel-aligned scenarios, 24 layers, and 15 diagnostic hotspots: compare any two layers via wipe slider or synchronized 2×/4× loupe—inspecting 63× teacher distillation, night obstacle recovery, +10f Flow-Warp, and the identical T-bone crash fix.

> **[Interactive Explorable Module: `convergence_comparator`]** — **Animated Multi-Model Convergence & Collision Risk Waveform Comparator (V2.0 → V3.3)**
> Interactive redraw replacing static PNG plots: Tab A animates V2.2–V3.3 convergence with clickable engineering interventions; Tab B scrubs unseen ep=48 coasting & ep=5016 T-bone risk waveforms head-to-head.

<a id="en-sec-4-stage3-pos-neg-samples"></a>

### Positive, Easy-Negative, Hard-Negative & Rejected Sample Taxonomy (With Concrete Examples)

The **4×4 visual taxonomy matrix** below grounds every Positive, Easy-Negative, Hard-Negative, and Rejected boundary across all four supervision axes in 16 unique real GTA VI frames—click any cell for 82vh 1×–5× zoom inspection:

> **[Interactive Explorable Module: `pos_neg_visual_matrix`]** — **Visual 4×4 Positive / Easy-Negative / Hard-Negative / Rejected Taxonomy Matrix (16 Real GTA VI Cases)**
> Spans 11D Collision Risk, Vision/Depth/SemSeg, +1/+5/+10 Optical Flow, and Policy/GF K6 DPO—each cell pairs a real cropped frame with numeric thresholds and impact; click any cell for 82vh zoom.

<a id="en-sec-4-stage3-training-recipe"></a>

### Complete Reproducible Training Recipe (Stage 1-A → Stage 1-B → Stage 2 → Stage 3)

The **Unified Training, Cold-Cache & Inference Low-Light Atlas** below maps every module, real I/O example, and loss weight across Stages 1-A through 3 alongside 5 **Cold Data Caches** (saving **8.55 GPU hr / USD 9.41** per full retrain and **3.65 hr / USD 4.02** per World Model sweep):

> **[Interactive Explorable Module: `training_recipe_inference_atlas`]** — **Unified Interactive Atlas: Stage 1-A → Stage 3 Architecture, Cold Data Savings & Inference Low-Light Stripping**
> Switch across all 4 stages for real tensor I/O and head losses, drag the Cold Data Cache experiment slider to compute saved GPU hours/USD, and toggle Inference Low-Light Mode to dim all 8 stripped components (0.00 ms) and inspect residual knowledge.

**Cold Data Cache Ledger (5 Reusable Offline Artifacts)**

- **1. 4-Teacher Vision Distillation Cache (97K Base + 28.4K ADE20K)** (`13.42 GiB (97K) + ~4.0 GiB (28.4K)`): One-time pass: ~1.8h (97K) + ~9 min (28.4K incremental) on 1x GCP L4 (~USD 2.15) → **Saves 4.5 hr / USD 4.95 / run**
- **2. Frozen Vision Latent & Student Depth/Speed Cache (z_wm + depth_cue + speed)** (`8.70 GB`): One-time pass: ~3.5 min (z_wm) + 35s (student_depth_cue & ego_speed_gt) on 1x L4 (~USD 0.08) → **Saves 2.0 hr / USD 2.20 / run**
- **3. DIS Dense Optical Flow (+1f/+5f/+10f) + Steep Sigmoid TTC & Clean Labels** (`884 MB`): One-time compute: 148.6s DIS flow (6 workers) + one-time forensic cleaning (~USD 0.05) → **Saves 1.5 hr / USD 1.65 / run**
- **4. Static 12-Intent CLIP-512 Prompt Lookup Bank** (`24 KB`): One-time text encode: < 2 sec (USD 0.00) → **Saves 0.15 hr / USD 0.17 / run**
- **5. Curated 0%-HUD Gold & GF K6 Contrastive DPO Shard Pack** (`3.97 GB (capped < 4.0 GB)`): One-time local M4 pack: ~15 min CPU (0%-HUD audit, 441 K6 negatives, 128 zero-speed anchors, USD 0.00) → **Saves 0.4 hr / USD 0.44 / run**

<a id="en-sec-4-stage3-inference-stripping"></a>

### Train vs. Inference Component Stripping Ledger: Exactly What Is Removed at Deployment?

Toggle **Inference Low-Light Mode** in the Atlas right above to watch our **~438M training stack collapse cleanly into 8 dimmed stripped components (0.00 ms / 0 MB) vs. 5 glowing Apple M4 Pure-ANE runtime modules (8.242M / ~16.8 MB / 4.42–5.45 ms / 0% GPU)**—click any grayed-out component to inspect the exact semantic and geometric capability baked into surviving weights.

<a id="en-sec-4-stage3-control-hierarchy"></a>

### Full 5-Tier Control Hierarchy (Goal → S2/S1 → Vision/WM → SF & GF → DualSense), SF vs. GF & 24-Node Call Graph

To unite slow planning, 60 Hz neural physics, and zero-violation safety, we built a **5-Tier Closed-Loop Control Hierarchy (Goal → S2/S1 → Vision/WM → SF/GF → DualSense)** splitting T4 orthogonally into hot-reload **Slot 2 Skill FSM** and boot-locked **Slot 1 Guard FSM** (Table 3 & 24-node Call Graph below).

> *Note 4.2*: Control shift: Stage 1 VLM direct → Stage 2 95K monolithic Swift → Stage 3 0.80 hybrid tug-of-war → Stage 4 **100% SF takeover** (neural = 60 Hz sensor + Shadow logger).

**Table 3: Orthogonal Split Between Skill FSM (SF, Slot 2) and Guard FSM (GF, Slot 1) — Preventing 17×9×5 State Explosion (Source: fsm_callgraph_hierarchy.json)**

| Architectural Axis | Skill FSM (SF · Slot 2 Procedural Skills) | Guard FSM (GF · Slot 1 Safety Envelope) |
|---|---|---|
| Core Responsibility | Procedural goal-seeking (How to achieve): search, approach, lockpick, hotwire, GPS, corridor drive, sell, survive | Continuous safety invariants (What must NEVER happen): per-tick illegal-input strip, stall/water/hotwire watchdogs |
| Slot & Mutability | Slot 2 (`task.js`) — hot-reloaded atomically via `POST /api/v3/fsm/load` in < 1s (zero Xcode rebuild) | Slot 1 (`static_guards.js`) — locked immutable at boot; hot-reload API cannot bypass or weaken safety |
| 60 Hz Priority | Runs first each tick, reading `ctx.obs` & 0.08 ms `cv.match` to propose candidate action + `stage` | Runs synchronously post-SF and strictly pre-DualSense with absolute veto & allow-list masking authority |
| Control Topology | Hierarchical Loop / Call-Return stack (`activeCallStack`); atomic skills `return` results to callers | Always-on lightweight watchdogs (K2–K5) + stateless 9-stage whitelist lookup (K6), call-stack agnostic |
| Upward Feedback | Feeds clean corridor demos (`corridor_dagger_distill`) & verified `stage_done_prob` edges | `gf_k3` feeds `ctx.flags.k3NeedsHotwire` back to SF; `gf_k6` logs masked actions for `k6_contrastive_dpo` |

> **[Interactive Explorable Module: `hierarchy_fsm_callgraph`]** — **Interactive Architecture: 5-Tier Control Hierarchy, SF vs. GF, Real 24-Node Call Graph & V2.2→V4.0 Flow**
> Defaults directly to the real 24-node / 60-edge Call Graph with viewport-aware Steal-and-Sell Auto-Play (auto-pauses when scrolled away); switch tabs anytime for the 5-Tier Hierarchy and V2.2→V4.0 evolution.

On Dec 24, Vic led a clean sweep—archiving legacy CV/BEV/Gemini engines to slash Swift **-74.1% (95,368 → 24,711 lines)** into a headless menu-bar daemon running hot-reloadable JavaScriptCore FSMs, shrinking fix cycles from tens of minutes to seconds. Watch the 4-step live carjack comic below!

> *Note 4.3*: Canonical Call Graph: 24 nodes, 17 SFs, 5 GFs (K2–K6), 9 K6 masks, 60 directed edges—zero-overlap unit-tested.

> **[Visual Case Storyboard: `sb_s3_fsm_steal_car_comic` · 4-Frame Sequence]** — **Four-Step Live Carjack Comic: How Skill FSM + GF K6 Masks Beat End-to-End Stalls**
> Dec 24 live PS5 proofs: Slot 2 Skill FSM orchestrates discrete steps while Slot 1 GF K6 masks block illegal inputs from approach to getaway.
> - ****: On-foot lock tracks boulevard box truck while Vision feeds clearance.
> - ****: Pink R-ring appears: K6 mask isolates right-stick to nail millisecond lockpick.
> - ****: Door prompt triggers cab climb, pulling NPC driver out of the seat.
> - ****: After K3 ignition verify, driving mask locks out Triangle leaks and pulls away.

> **[VIC_DECISION] Human Turning Point #4: Slashing 74.1% Swift Bloat & Switching to a Headless Daemon (2026-12-24)**
>
> After bloating to 83 files / 95,368 lines, Vic halted feature creep (*'Stop opening the app UI—it wastes too much CPU'*), slimming Swift **-74.1%** into a headless host with hot-reload JS FSMs.
>
> *Takeaway*: Deleting 70,000 lines of legacy code fueled our final 48-hour breakthrough velocity.

> **[VIC_DECISION] Human Turning Point #5: Inventing SF/GF & K6 Action Masks, Spotting Avatar Self-Detection & Fusing Minimap+3D (Dec 24–25, 2026)**
>
> Vic named **SF vs. GF** and invented **GF K6 Hard Action Masks** (*'triangle prompt → only triangle; driving → only R2/L2 and left stick'*), locking mid-drive bailout (`TriLeak`) at **0.00%**.
>
> Watching live depth overlays, he also spotted avatar self-detection and directed 3-in-1 **Minimap + GPS + 3D depth** fusion—separating two complementary traps: (1) **Spatial Lookahead Lead (0.40 s med / 1.97 s mean / 5.77 s P90, 35–60 m ahead)** causing **`57.24%` premature wall-steer risk**; and (2) **Transient Radar Damping Lag (`+88.0 ms` DualSense→3D `r=0.931` vs. `+243.2 ms` DualSense→Minimap `r=0.586`, `+235.6 ms` 3D→Minimap median, converging to `-8.2 ms ≈ 0 ms` steady-state `r=0.670`)**, forbidding `kd` derivatives on `minimapNavSteer` and gating authority via `minimap3dSyncScore` (`IN_SYNC=0.735`, `TURN_PRELOAD=0.362`, `DESYNC=0.000`) and `wNav_eff = 0.42 * (0.25 + 0.75 * F_nav)`.
>
> *Takeaway*: Neural 3D physics + deterministic Skill FSMs and K6 hard masks marry generalization with absolute safety.

> **[Visual Case Storyboard: `sb_s3_minimap_3d_lag_case` · Before vs. After Visual Proof]** — **Why Pure Minimap Steering Clips Walls: Spatial Lookahead Lead (57.24% Early Wall-Cut) × Transient Radar Damping (+155 ms Lag)**
> Top-right 2x minimap inset illustrates both verified traps: (1) spatial lookahead (0.40s med / 5.77s P90, 35–60 m) drives 57.24% premature wall-steer risk; (2) fast camera turns add +235.6 ms 3D->Minimap transient damping (+243.2 ms vs. +88.0 ms, steady -8.2 ms ~ 0 ms), forbidding kd derivatives and motivating minimap3dSyncScore attenuation.
> - ****: BEFORE Zoomed minimap bends 35–60 m ahead while a gold SUV and closed curb occupy the 3D right lane—blindly following early lookahead cuts straight into collision. → AFTER 3D depth clearance and opening feasibility F_nav modulate wNav_eff = 0.42*(0.25+0.75*F_nav) while minimap stays zero-kd macro bias.

> **[Interactive Explorable Module: `minimap_3d_lag_sim`]** — **Interactive Simulator: Separate Spatial Lookahead Lead (57.24% Early Cut) vs. Transient Radar Damping (+155 ms, No kd)**
> Drag Spatial Lookahead Lead (0.40s med / 5.77s P90, 35–60 m -> 57.24% premature wall-cut) and Transient Radar Damping (+88.0 ms 3D vs. +243.2 ms transient / +235.6 ms 3D->Minimap, steady -8.2 ms ~ 0 ms -> forbids kd) to inspect minimap3dSyncScore (0.735 / 0.362 / 0.000) and wNav_eff attenuation.

> **[Interactive Explorable Module: `stage3_control_sandbox`]** — **Interactive Stage 3 Control Sandbox: +1/+5/+10 Flow-Warp, 11D Risk Gate & Skill FSM Call Graph**
> Tab A scrubs lookahead horizons across real failure scenarios with Flow-Warp and PhysRisk toggles; Tab B explores the 24-node Skill FSM Call Graph and K6 action-mask whitelists.

> **[Interactive Explorable Module: `stage3_frame_players`]** — **Stage 3 Breakthrough Frame-by-Frame Players (All-Intra Same-Origin MP4 + Optical-Flow Diff Inspector)**
> All three live breakthrough clips (V3.3 +1/+5/+10 Flow-Warp 100f, Skill FSM Lockpick QTE 14f, Live Carjack 48f) re-encoded 100% All-Intra for instant ←/→ single-frame stepping, 0.1× slow-mo, live Prev-Frame Optical-Flow Diff overlay, and 82vh paused-frame zoom.

- **V3.3 +1f / +5f / +10f Explicit Flow-Warp Convergence Proof (100 Active Frames)** (`100f @ 12.0 fps` All-Intra): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s3_v33_flow_warp_demo.mp4) | [Google Drive](https://drive.google.com/file/d/1ZVjSfok9Y7JBR6kDaPFxQ4zJxK8Fgpjx/view)
- **Dec 24 Live PS5 Proof: qte_lockpick 6-Step Radial Sweep Nailing Sweet-Spot Unlock** (`14f @ 4.0 fps` All-Intra): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s3_fsm_qte_lockpick.mp4) | [Google Drive](https://drive.google.com/file/d/1_hqBckSEgVy_Qs1NNRottRjCFRjdFUWO/view)
- **Dec 24 Live PS5 End-to-End Carjack: On-Foot Lock -> Cab Climb -> Eject NPC -> Drive Away** (`48f @ 4.0 fps` All-Intra): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s3_fsm_steal_car_live.mp4) | [Google Drive](https://drive.google.com/file/d/1yqQoMzgkx5f2NvG-OreHgpxMNIylrJ9R/view)

---

<a id="en-sec-5-stage4"></a>

## 05. Stage 4: Objective-Function-First Scoring, 12Hr Sprint & the V4.0 DAgger Data Engine `Stage 4 · Objective Function & Data Engine` (Dec 25, 2026)

*Hitting pause on blind model churn: ending hybrid tug-of-war, shipping anti-cheat S15 scoring, and harvesting clean V4.0 shards*

> On Day 9 we hit pause on blind model retraining: end two-system tug-of-war, ship Vic's anti-cheat S15 objective, and run 12 disciplined F1 pit-stop epochs to harvest clean V4.0 data.

<a id="en-sec-5-stage4-hybrid-tugofwar"></a>

### The 17:26 Overpass Pillar Incident: Ending Hybrid Policy Tug-of-War

Dec 25 trials exposed **Hybrid Policy Tug-of-War**: uncalibrated V3.3 throttle stalls fought corridor FSM rules, peaking at 17:26 just 484 ft from Pay 'n' Spray—shadows flickered `s1State` to `on_foot` (K6 zeroed gas) while passing traffic spoofed `egoSpeed = 0.29`, blinding reverse unstuck!

> **[VIC_DECISION] Human Turning Point #6: Ending Hybrid Tug-of-War (100% SF Takeover), PS5 Lease Queue & Menu Atlas (2026-12-25 05:05–09:28 UTC)**
>
> Ending the tug-of-war, Vic asked *'Isn't 100% SF takeover cleaner right now?'*—re-scoping V3.3 to 60 Hz physics sensing + Shadow DPO logging—while also designing the exclusive PS5 lease broker (`ps5_lease_broker.py`) and order-independent visual menu atlas (`navigate_menu_atlas`).
>
> *Takeaway*: Single-authority control and conflict-free scheduling turned noisy trials into reproducible science.

<a id="en-sec-5-stage4-s15-objective"></a>

### The Anti-Hacking Objective Function S15 & 1 Hz Vitality Sparkline V(t)

**Eq. (5)**

$$
\begin{aligned}
S_{15} &= \max(0,\, 5 - T_{\text{dead}}) \cdot \left[ U_{\text{eff}} \sum_k W_k \left(\frac{3.0}{\max(T_k, 0.5)}\right)^2 + 150\sqrt{B_{\text{found}} B_{\text{fixed}}}\,\rho_{\text{proof}} \right] \\
&\quad \cdot\, M_{\text{combo}} M_{\text{novelty}} M_{\text{sys}} \;-\; 400\max(0,\, T_{\text{dead}} - 5)^2
\end{aligned}
$$

*Stage 4 anti-reward-hacking 15-minute objective (`SWARM_OBJECTIVE_FUNCTION.md`): clamping survival multiplier $A(t)$ at 0 with quadratic bleed past 5 dead minutes prevents sign-flip reward hacking; bug fixes score $\times 0$ without before/after video proof ($\rho_{\text{proof}}$); touching forbidden user saves or HUD-poisoning triggers instant $-\infty$ halt.*

- `$\max(0, 5 - T_{\text{dead}})$`: Survival multiplier $A(t)$: 5× crit at 0 dead minutes; zeros out at >= 5 dead minutes while $-400(T_{\text{dead}}-5)^2$ drives score deeply negative.
- `$W_k,\; U_{\text{eff}}$`: Effective active ratio $U_{\text{eff}}$ times speed-weighted milestones: steal +150, ignite/seat +200, Pay 'n' Spray GPS +400, +50 per 100 ft closed, verified 0%-HUD V4 clip +800, **car sold +3,000**.
- `$V(t) = 0.65V(t-1) + 0.35r(t)$`: 1 Hz Live Vitality Sparkline (< 0.05 ms CPU): sums progress(0–60)+safety(0–25)+stage(0–15)-stall(0–100)+survival(+20). Triggers Active Survival SF below 40 or 10s slope < -12; busts/wasted/TriLeak slam $V(t) \le 5$.

> **[Interactive Explorable Module: `reward_hacking_sim`]** — **Interactive Anti-Cheat Sandbox: Try Gaming Old Loose Scoring vs. Strict S15 (4 Real Cases + Vitality Curve)**
> Load Pillar Pin Stall, Ep 08 Harbor Drop, Ep 06 Police Box-In, or Ep 12 Night Gold, adjust dead-time/steals/TriLeak sliders, and flip Old Loose vs. Strict S15 to watch both the score gauge and 60s Vitality Sparkline V(t) react live.

> **[VIC_DECISION] Human Turning Point #7: Designing S15, Reframing Traps as Survival SF & Pausing Premature V4.0 Training (2026-12-25 09:42–11:03 UTC)**
>
> Vic dictated $S_{15}$'s exact structure (active uptime, inverse-square milestone speed, bugs found × fixed, `(5 - dead time)` with arrest = death), flipped traps into Active Survival SF, and specified our 1 Hz Vitality Sparkline $V(t)$.
>
> When AI pushed to launch V4.0 GPUs immediately, Vic hit the brake (*'Wait until the loop is smooth and every clip is verified'*), setting our 10-min run / 5-min pit-stop 12-Hour Sprint.
>
> *Takeaway*: Calibrate the anti-cheat rubric and verify data quality before burning the next cloud GPU budget.

> **[Interactive Explorable Module: `stage4_objective_flywheel`]** — **Interactive Flywheel Diagram: Anti-Cheat S15 Objective, 100% SF Takeover & 60 Hz V4.0 Data Engine**
> Traces how live 100% SF runs flow through 1 Hz Vitality, 4-tier pixel forensics (catching 34 fake-30FPS clips), and DAgger harvesting into V4.0 shards.

<a id="en-sec-5-stage4-12hr-sprint"></a>

### 12-Hour Sprint (Epochs 01–12): Catching Reward Hacking & Climbing Out of the Trough

Across **12 live epochs**, catching Epoch 01's loose-trigger loophole (37,098 inflated pts) led us to lock **Strict Anti-Cheat from Epoch 06**. Honest scores exposed Ep 08–09 water collapses (-18.8 / -920.5) and guided rapid pit-stop patches to **Epoch 12's 4,903.86 peak (0.0 s dead-wall, 0 s busted)**—see the three Before/After visual proofs below!

> **[Interactive Explorable Module: `benchmarks_sprint_dashboard`]** — **Empirical Benchmarks, Ablations & 12Hr Sprint Telemetry Dashboard**
> Live SVG charts bound directly to verified research/metrics_data.json spanning Stage 1–3 latency/risk evolution, V3.3 training curves, Epoch 01–12 scores & dead-time breakdown, and V4.0 shard quotas.

> **[Interactive Explorable Module: `sprint_scoreboard_table`]** — **Embedded 12-Hour Sprint Interactive Scoreboard (Epochs 01–12): Animated Trend, 6 Highlight Moments & Sortable Table**
> Replaces static scoreboard PNGs: jump via 6 Highlight Moment pills across Ep 01 loose scoring, Ep 05 railing trap, Ep 08 harbor collapse, and Ep 12's 4,904-pt night rebound, with sortable metrics and expandable root-cause drawers.

> **[Visual Case Storyboard: `sb_s4_before_after_failures` · Before vs. After Visual Proof]** — **Diagnose First, Patch Fast: Turning Harbor Drops, Police Busts & Stalls Into Clean Gold Runs**
> In Stage 4, anti-cheat S15 pinpointed the top failure mode every 15 minutes—driving rapid hotfixes and 0%-HUD gold harvesting.
> - ****: BEFORE Murky green harbor water fooled the blue-ocean classifier, racking up 38s dead-time. → AFTER Immediately post-patch, the sedan nailed a 29s zero-HUD GPS bridge corridor run.
> - ****: BEFORE Pinned against Al Dente's column under 1-star pursuit, officer busts the player. → AFTER 0.08 ms wanted-star CV + evade_police_sf enabled 0s busted across Ep 11–12.
> - ****: BEFORE Neural policy and rules fought for stick authority, stalling beside the SUV door. → AFTER 100% SF takeover over the pure physics bus cruised neon night traffic to a strict-era record.

<a id="en-sec-5-stage4-v4-data-engine"></a>

### Video Forensics & the V4.0 DAgger Data Engine: Catching 34 Fake-30FPS Slideshows

4-tier pixel forensics across 459 historical MP4s (`VIDEO_DATASET_VALUE_REPORT.md`) caught **34 fake-30fps slideshows** (true 1–4 FPS) and proved PS5 GTA VI ran in 30 FPS Fidelity Mode—honestly placing all 28 clean clips (7,378 unique frames) into `TIER_B` (`TIER_A = 0` pending 60 Hz) while quarantining 5 anti-theft EV clips (Table 4).

**Table 4: Stage 4 Automated V3.4/V4.0 Harvester (harvest_v34_training_data.py) Categories, Preview Yields & V4.0 Quotas**

| Harvest Category | Labeling & Extraction Design | Preview Harvest | V4.0 Target | Targeted Historical Weakness |
|---|---|---|---|---|
| `k6_contrastive_dpo` | Dual-logged `s0_raw_pred` vs `final_safe_action` pairs (688 blocked `rx`, 136 phantom L2, 56 brake overrides) | 1,691 (187 spans) | 12,000 frames | Eliminate unsafe button leaks & phantom braking (Action-DPO) |
| `corridor_dagger_distill` | Clean 0%-HUD 3-in-1 corridor SF driving spans across bridges & traffic | 1,458 (90.1 s) | 18,000 frames | Rule-to-Neural distillation of smooth cornering |
| `pre_crash_and_stuck_10s` | Automated 10-second backward window before crash cuts, wall reverses & hood brakes | 3,256 (19 spans) | 10,000 frames | Break 414-frame (0.4%) crash starvation |
| `ego_speed_zero_calibration` | Stationary/blocked in-vehicle anchors (measured V3.3 P50 stationary bias **0.1727**!) | 227 (13 spans) | 4,000 frames | Stop passing traffic from spoofing neural speedometer |
| `hierarchical_skill_transitions` | 12 canonical SF labels + verified `stage_done = 1` subgoal completion edges | 3,577 (85 eps) | 6,000 frames | Train V4.0 12-SF Skill Router & subgoal termination |
| `auto_sysid_counterfactual_packs` | Wide-road S-curves & brake sweeps tagged **`policyWeight = 0`** for dynamics only | 17 eps (4,716 `pw=0`) | 10,000 frames | Fix Gate A 0.236 px lateral causality without weaving policy |

**Stage 4 Before-vs-After Evidence (3 Clips): Harbor Water & Police Bust Traps → Epoch 12 Night Gold Run** — *Two auto-harvested failure proofs showing why anti-cheat scoring mattered, contrasted against Epoch 12's 4,904-point post-patch night neon recovery.*

- **Stage 4 Evidence Before Fix (Epoch 08): Murky Harbor Water Swim Missed by S1 Classifier** (`vid_s4_before_fix_harbor_water`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s4_before_fix_harbor_water.mp4) | [Google Drive](https://drive.google.com/file/d/1O9bSSTJqo253K4QJPOAgusH-zMmaCndC/view)
- **Stage 4 Evidence Before Fix (Epoch 12): 1-Star Police Chase Crash & Bust (DAgger Sample)** (`vid_s4_before_fix_police_busted`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s4_before_fix_police_busted.mp4) | [Google Drive](https://drive.google.com/file/d/1w5wwKR9Dn75a0PagUglya8yIY-DSyP7q/view)
- **Stage 4 Gold Finale (Epoch 12): Night Neon Silver Fastback Lockpick & Traffic Weave** (`vid_s4_gold_epoch12_night_fastback`): [Native MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_s4_gold_epoch12_night_fastback.mp4) | [Google Drive](https://drive.google.com/file/d/1D0xH8Jfp7skePMYSMund3m4Gs-qwqFDV/view)

> **[WARNING] Honest Sprint Tally: 24 Steals, 17 GPS Locks, 19 Survivals—Yet 0 End-to-End Car Sales (2026-12-25 22:00 UTC+8)**
>
> Honest tally: **24 steals, 17 GPS locks, 19 survivals**, and `TriLeak = 0.0 s` across all 12 epochs—yet **0 end-to-end car sales**; top dead-time sinks were `stationary_stall` (504 s), `water` (467 s), `unintended_pause` (343 s), `wall_pin` (173 s), and `busted` (91 s).
>
> *Takeaway*: Hold V4.0 training until clean sell runs, 60 Hz Performance Mode, and +60K balanced frames turn green.

> **[KEY_INSIGHT] Dec 27, 2026 Live Postscript (Main Paper Frozen at Dec 25 E01–E12): 177 Epochs, 2 Verified Live Car Sells & V4.0 17.33M Pure-ANE 2.015 ms (2026-12-27 15:56 UTC+8)**
>
> The main paper stays strictly anchored to our **Dec 25 12-Hour Sprint snapshot (Epochs 01–12, 0 sells, 14 Gold clips)** for clean apples-to-apples analysis. Continuing live runs through Dec 27 15:56 UTC+8 verified four new on-disk milestones: (1) **177 total epochs**, peaking at ScoreVersion V2 **16,090.9** (`Q_drive = 1.138`) in **E165** and closing **`Δdist = 0.95 km`** (`T_dead = 0.017 min`) in **E175**; (2) **2 verified live autonomous Pay 'n' Spray car sells** archived in `gold_sell_runs` (Ep 109–110 **USD 2,230** & Ep 149 **USD 3,340**; note the legacy auto-scoreboard counter still logged `0` while curated video clips confirmed both sells); (3) **2.62 hr clean dataset** (`172` AI Gold clips `2.142 hr` + `5` Dec 27 human demos `0.474 hr / 48,309 frames`); and (4) scaled `WorldModelV40_CausalFlow_ActionChunk` (**17.33M** params, 33.21 MB `.mlmodelc`, `deltaFlowZeroAtZeroFp16 = 0.0`) benchmarked at **`p50 = 2.015 ms` (496.2 FPS @ B=1, 0% GPU)** on Apple M4 Pure-ANE, with GCP L4 training (`gta-v40-l4-run1`) launched and currently in progress (final converged eval pending).
>
> *Takeaway*: Preserving the unvarnished Dec 25 baseline while logging verified Dec 27 milestones keeps both historical rigor and live progress transparent.

---

<a id="en-sec-6-stage5-v41-v50"></a>

## 06. Stage 5 Live Evolution: Modular Assembly, V4.0 → V4.1 Neural Driving Breakthrough, V5.0 (V-JEPA 2) HALT Decision & 3D Occupancy Voxel `Stage 5 Live · V4.0 → V4.1 / V5.0` (Dec 27–28, 2026)

*From V4.0 17.33M two-phase decoupling and V4.1 +138K single-pedal 49.27% live neural driving to V-JEPA 2 four-axis HALT_SAVE_COMPUTE and the USD 0.00 local DAV2 + 48×48×8 3D Occupancy Voxel winning stack*

> Live runs across Dec 27–28 proved the compounding power of bit-exact modular assembly: freezing `VisionV31` and `V4.0`'s physics trunk allowed a surgical `+138K` policy upgrade (**V4.1**) to vault native neural driving to **49.27%** with `23` consecutive epochs of `0.0000%` dual-pedal, while our pre-registered 4-axis gate triggered **`HALT_SAVE_COMPUTE`** on **V5.0 (V-JEPA 2)** and crowned a `USD 0.00` local **DAV2 metric depth + `48×48×8` 3D Occupancy Voxel** edge stack.

<a id="en-sec-6-modular-assembly"></a>

### 6.1 How Modular Models Are Trained, Teacher-Aligned, Frozen, and Assembled Live

Conventional end-to-end intuition tempts teams to throw every objective into one giant network and retrain from scratch—a recipe for gradient tug-of-war on a single Apple M4 and modest cloud budget. Instead, we enforce a strict latent tensor contract (`z_wm ∈ (-4, 4)^{64×18×32}`): lightweight heads align to 335M-class teachers (depth, semantics, DIS optical flow) during training, after which proven trunks are locked bit-exact via `.eval()` and SHA-256 checksums (`0.000e+00` drift across `267` Phase A buffers in `V4.1` and all `8,954,881` backbone params in `P4 DAV2`), allowing downstream policy and 3D geometry modules to snap in like Lego without retraining the world model.

At CoreML FP16 export, every train-only supervision scaffold (No-Skip RGB decoder, auxiliary teacher heads) is stripped cleanly to **0.00 ms** (`VisionV31` shrinks from `9.106M` to `5.461M` deploy). Live on Apple M4, execution partitions cleanly across silicon engines with zero contention: `VisionV31 + P4 DAV2` (**2.826 ms** Pure-ANE) → `WorldModel V4.1` (**1.97–2.66 ms** Pure-ANE) → `Metal BEV V3.1` (**0.173–0.197 ms** Pure GPU), sustaining `55–56 FPS` closed-loop PS5 control.

> **[Interactive Explorable Module: `modular-assembly-anim`]** — **Interactive Lab | Six-Step Modular Assembly Animation & 14-Row Head-Teacher Alignment Matrix**
> Step through or click any node to inspect exact tensor contracts: VisionV31 + multi-head teacher alignment (filterable 14-row matrix), bit-exact 0.000e+00 freeze, CoreML stripping, and the live 55–56 FPS Apple M4 pipeline.

<a id="en-sec-6-v41-why-better"></a>

### 6.2 Why V4.0 → V4.1 Vaulted Live Neural Steering From 6–12% to 49.27%

**Step 1: V4.0 Foundation (`17.33M` params, `357,452` zero-HUD cold-cached frames)**. Trained across `353` zero-leak shards (`42,692` human masterclass frames), V4.0 cleanly decoupled Phase A physics (`Ep 1–8`, peak `phys = 9.4099`, `0.000e+00` frozen drift) from Phase B `4.5×` human-weighted policy learning (`Ep 9–16`, cutting `ChunkMAE` `-71.2%` from `0.3987` to `0.1148`, lifting button PR-AUC `13.6×`, slashing heading error `128.4° → 3.35°`, `89.57%` DPO win rate). Under Vic's **same-target $f_T$ cross-dream matrix** (`128` unseen sequences), V4.0 isolated 1-step teacher-forced fidelity (`25.26 dB`, L1 `0.0990`) from 10-step pure autoregressive drift (`18.10 dB`, L1 `0.2606`, **`~12×`** opposite-command divergence) and drove `E222`'s all-time peak **`+44,195.2`** / final **`+13,745.9`** plus our `6/6` **MEGA-SELL** Pfister Growler (`+USD 11,885`, `0s` busted).

**Step 2: V4.1's `+138K` Surgical Policy Upgrade (`17.47M`, `404,364` frames, `46.3 min` training)**. Live telemetry revealed two V4.0 ceilings: lacking lookahead turn geometry kept pure neural passthrough at `6–12%` while SF took turns, and independent `R2`/`L2` outputs caused `10–13%` phantom simultaneous throttle-brake clamps. Keeping V4.0's `17.33M` physics trunk frozen bit-exact (`0.000e+00` across `267` buffers), V4.1 added just `+138K` policy-layer params for two structural fixes: (1) a canonical **8D `nav_cond`** vector (near/far tangent steering + signed `turnAheadDeg/90`) enforcing strict zero-at-zero invariance (`0.000e+00` bias when GPS is inactive), backed by read-only legacy backfill across the 357K pool to prevent domain shortcuts; and (2) a **single-axis `pedal`** $\in [-1, +1]$ decomposed as $R2 = \max(0, p)$ and $L2 = \max(0, -p)$, guaranteeing $R2 \cdot L2 \equiv 0$ by construction (`0 / 133,120` swept steps).

**Step 3: Counterfactual Proof & 247-Epoch Live Breakthrough**. Offline counterfactual sweeps verified `97.27%` steering sign-flip responsiveness in PyTorch (`512` val scenes) and **`100%` sign flip** in M4 CoreML FP16 (`32` scenes) alongside proactive sharp-turn deceleration (`-0.1494` pedal delta). Live on PS5 (`1.97–2.66 ms` Pure-ANE @ `55–56 FPS`), phantom L2 clamps collapsed `14×+` (`10–13% → 0.00–0.72%`), native neural dual-pedal stayed **`0.0000%` across `10` consecutive epochs** (`23` strict epochs; `0 / 64,169` frames in `E245`), `E238` saw pure neural V4.1 overtake SF corridor driving for the first time (`2–3×`), `E243` reached **`78.1%`** native V4.1 on medium GPS turns, `E245` set the all-time **`49.27%`** total neural steering record, and `E247` opened with `10.1` flawless minutes (`S = +12,801.59`, `U_eff = 75.1%`, all `6` dead-time buckets `0.0s`, `0` crashes) on Vic's pristine Dec 28 inland Slot 6.

> **[Interactive Explorable Module: `v41-breakthrough`]** — **Interactive Lab | V4.0 → V4.1 Breakthrough: 3-Tab Evolution, 5-Col Gate E Dream Player & Local 3D Voxel**
> Explore three rich tabs: (1) V3.3→V4.1 diff, counterfactual flip proof & 11 live milestones; (2) Stage 4 same-target f_T cross-dream & 120-frame All-Intra Gate E 5-column video player; (3) zero-drift DAV2 depth & Cand F 48×48×8 3D Voxel with honest misses and 82vh zoom.

- **V4.0 Gate E 5-Column Same-Target Autoregressive Dream All-Intra Video** (`vid_v40_gate_e_dream_5col.mp4`, `120f @ 8 fps`, `5.30 MB`): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_v40_gate_e_dream_5col.mp4)
- **Stage 4 5×5 Same-Target Cross-Dream Matrix Proof**: [v40_stage4_cross_dream_matrix.jpg](https://vicnobody.github.io/gta6-agent-paper/images/v41_v50/v40_stage4_cross_dream_matrix.jpg)

<a id="en-sec-6-v50-jepa-halt"></a>

### 6.3 V5.0 (V-JEPA 2) Four-Axis Ablation & The HALT_SAVE_COMPUTE Discipline

A pivotal frontier question remained: **given Meta FAIR's four-generation Joint-Embedding Predictive Architecture lineage—`I-JEPA` [[27]](#ref-en-ijepa2023) → `V-JEPA` [[28]](#ref-en-vjepa2024) → `V-JEPA 2 & 2-AC` [[24]](#ref-en-vjepa22025) (`>1M` hr video ViT-g + `<62h` action planning)—could a JEPA backbone replace `VisionV31`?** Structurally, native `V-JEPA 2-AC` runs `800`-trajectory CEM-MPC in latent space toward a single static goal image at `~16 s/step` on an RTX 4090 (built for `4 Hz` tabletop robot arms), making it fundamentally incompatible with `<10 ms`, `60 Hz` urban traffic without a static goal image (Eq. 6).

**Eq. (6)**

$$
\begin{aligned}
\mathcal{L}_{\text{V-JEPA}} &= \frac{1}{|M|} \sum_{k \in M} \left\| P_{\phi}\!\left(E_{\theta}(x_c),\, m_k\right) - \operatorname{sg}\!\left(E_{\bar{\theta}}(x)\right)_k \right\|_1, \\
a^{*}_{1:H} &= \arg\min_{a_{1:H}} \left\| \hat{z}_{t+H}\!\left(z_t,\, a_{1:H}\right) - E(x_{\text{goal}}) \right\|_1
\end{aligned}
$$

*V-JEPA masked latent L1 objective (top) and V-JEPA 2-AC goal-image CEM-MPC planner (bottom): discarding pixel decoding buys illumination-invariant semantics at the cost of rigid high-frequency geometry, while 800-rollout CEM cannot meet 60 Hz edge budgets.*

- `$M,\; m_k$`: Masked spatiotemporal blocks and positional queries; V-JEPA 2 applies L1 loss exclusively to masked tokens, omitting dense visible boundary supervision.
- `$P_\phi,\; \operatorname{sg}(E_{\bar{\theta}})$`: Latent predictor and stop-gradient EMA target encoder trained with strictly zero pixel or depth reconstruction gradients.
- `$E(x_{\text{goal}})$`: Single static goal-image embedding minimized via 800-rollout CEM planning (~16 s/step on RTX 4090).

To test whether distilled JEPA representations could still upgrade our fast edge encoder, we distilled `facebook/vjepa2-vitl-fpc64-256` into a `10.59M` stateful student **`VisionV50`** (`1.94×` heavier than deploy `VisionV31 5.461M`, strictly zero pixel/depth gradients entering the backbone) over `315,006` frames, then ran a matched `600`-step stop-grad probe across `50` stratified frames (`5` categories). The four-axis outcome was scientifically razor-sharp: `VisionV50` **swept Gate 2 (5/5 categories in `0.72×/1.25×` illumination constancy: `0.9877` vs `0.9579`)**, boosted `+5f` motion-magnitude correlation **`15.4×`** (`0.1766` vs `0.0115`), and barely cleared Gate 3 (`22.39 dB >= 22.0 dB`). Yet it decisively **failed Gate 1 (`+5f` predictive flow EPE `10.830` vs `10.146 px`; `25%` occluded `15.950` vs `11.439 px`)**, dropped **`-6.35 dB`** matched PSNR (`22.39` vs `28.74 dB`, SSIM `0.6309` vs `0.8507`), and degraded Depth MAE **`1.54×`** (`1.88×` worse in sharp turns).

Our root-cause diagnosis—masked-only latent prediction blurs high-frequency rigid boundaries like thin bollards, curbs, and dark walls—independently converged with Meta FAIR's **March 2026 `V-JEPA 2.1` paper [[29]](#ref-en-vjepa212026)**, which showed V-JEPA 2 suffers dense spatial localization loss until visible+masked Dense Predictive Loss and Deep Self-Supervision are added (`+20`-point real-robot grasping gain, `0.307` NYUv2 RMSE). Honoring our pre-registered Go/No-Go contract, we refused to waste Stage 3 World Model cloud hours on a `1.94×` heavier blurred encoder, executed **`HALT_SAVE_COMPUTE`**, and terminated the L4 VM immediately to **`USD 0/hr`**, reserving `V-JEPA 2.1` or Hybrid JEPA regularization as a disciplined `V5.1` candidate.

> **[Interactive Explorable Module: `v50-jepa-ablation`]** — **Interactive Lab | V5.0 (V-JEPA 2) 3-Gate HALT_SAVE_COMPUTE Verdict, 6-Col Proof Sheets & 4-Gen JEPA Lineage**
> Inspect the 3-gate HALT_SAVE_COMPUTE verdict, 5-category matched 600-step Stop-Grad metric bars and 6-column full-res proof sheets (82vh zoom), the 4-gen JEPA lineage (I-JEPA → V-JEPA 2.1), and our 4-way paradigm matrix.

- **P4 Local USD 0 DAV2 Dark-Wall Metric Depth Proof**: [bev_v3_p4_depth_proof.jpg](https://vicnobody.github.io/gta6-agent-paper/images/v41_v50/bev_v3_p4_depth_proof.jpg)
- **Cand F 48×48×8 Local 3D Occupancy Voxel Proof Sheet**: [bev_3dvoxel_proof_sheet.jpg](https://vicnobody.github.io/gta6-agent-paper/images/v41_v50/bev_3dvoxel_proof_sheet.jpg)

<a id="en-sec-6-dav2-3dvoxel-win"></a>

### 6.4 The USD 0.00 Local Winning Stack: DAV2 Metric Depth, Metal BEV V3.1 & 48×48×8 3D Occupancy Voxel

**Pillar 1: USD 0.00 Local DAV2 Metric Depth Surgery [[30]](#ref-en-depthanythingv22024)**. Rather than breaking `V4.1` compatibility with a blurred backbone, we bit-exact froze all `8,954,881` `VisionV31` trunk params (identical SHA-256, `0.000e+00` `z_wm` drift, zero `V4.1` retraining) and distilled `Depth Anything V2 Metric Outdoor` on local Apple M4 MPS into ONLY the `151,233`-param `depth_neck` (`1.66%` of weights; `6,062` train frames). Across `400` zero-leak unseen frames (`7` held-out clips), metric RMSE plunged `3.99×` (**`20.89m → 5.23m`**), dark-region AbsRel fell **`-64.6%`** (`0.5107 → 0.1806`), $\delta < 1.25$ surged from `44.73%` to **`76.33%`**, and `E235`'s misread dark concrete wall snapped from `50.73m` to `20.94m` (teacher `18.14m`)—running at **`2.826 ms` Pure-ANE (`353.8 FPS`)**.

**Pillar 2: Metal BEV V3 / V3.1 & Shadow-First Discipline**. Unprojecting P4 metric depth into a 4-pillar Pure-Metal BEV radar (minimap road prior + 12-object 2D Kalman TTC + dynamic pitch Bayesian log-odds + DAV2 drop-in) passed `46/46` Swift tests at **`0.173–0.197 ms` Pure GPU** (`0.677 ms` live in `E247 @ 56 FPS`), doubling offline crash warning lead (`461 ms → 932 ms`). Deploying `BEV V3` in **100% Shadow telemetry mode** during `E245` caught three real control-breaking live bugs at zero crash cost (pause-menu minimap leak, ego-hood CenterNet `ttcSec = 0`, dry sunny glass glare `17.18%` false water cells), delivering clean `BEV V3.1` (`0666ad4`).

**Pillar 3: Tesla-Style `48×48×8` Local 3D Occupancy Voxel & Honest Misses [[31]](#ref-en-occ3d2023) [[32]](#ref-en-surroundocc2023)**. Flat 2D BEV conflates overhead garage ceilings and overpasses with ground obstacles, yet online 3DGS (`25–60+ ms/frame`, static collapse, dynamic smearing) and TSDF meshes (`3.5–12 ms/frame`) fail 60 Hz physics. Our egocentric **`48×48×8` 3D Occupancy Voxel** (`18,432` voxels, `72 KB` FP16, projected `~0.18–0.28 ms` fused Metal) cleanly separates overhead pass-through (`> 2.1m`, bins `6–7`) from body-height collision bands (`0.35–2.10m`, bins `1–5`). Across `12` strictly unseen zero-leak clips (`6` smooth + `6` crash), `Cand F` slashed command-arc false brakes from `12.77%` to **`0.78%`**, lifted static cleanliness to **`99.81%`** and no-full-block to **`99.71%`** (`-97.3%` error reduction), and extended pre-impact crash warning `1.70×` (**`1,105.5 → 1,883.3 ms`**; `5/6` explained, yellow bollards `0 → 2,933 ms`, dark garage SUV `0 → 3,000 ms`). **Honest disclosure**: we keep `Cand F` in pre-deployment validation due to three concrete gaps—missing `E232`'s low dark sidewalk trash bin (`0 ms`), scoring **`98.58%`** no-full-block on unseen `E186` night interchange (`0.42` pp shy of Vic's strict per-clip `>= 99.0%` gate), and requiring `by >= 0.70` ego-mask alignment for elevated box-van pitch (`SELL #4`, `81.0%` tuning clip) before Metal port.

**Table 5: Four-Way World Model & 3D Spatial Representation Comparison for 60 FPS Real-Time High-Speed Driving (Source: jepa_lit_addendum.json & v41_v50_chapter_spec.json)**

| Dimension | Pixel Recon / Diffusion WM (MAE / DIAMOND / GameNGen) | V-JEPA 2 & V-JEPA 2-AC (Jun 2025, Masked Latent) | V-JEPA 2.1 Dense (Mar 2026, Dense + Deep SSL) | Ours (Frozen VisionV31 + DAV2 + 48×48×8 Voxel + WM V4.1) |
|---|---|---|---|---|
| Core Representation & Target Space | RGB pixel or dense VAE latent reconstruction / denoising | High-level semantic latent space (L1 loss on masked tokens only) | Multi-layer dense latent space (Dense Predictive Loss on visible + masked tokens + Deep Self-Supervision) | Frozen multi-task spatial latent `z_wm` + distilled DAV2 metric depth + 48×48×8 local 3D occupancy voxel + action-conditioned flow WM V4.1 |
| High-Frequency Rigid Geometry (Thin Bollards, Curbs, Dark Walls) | High fidelity (diffusion stays sharp; deterministic MSE blurs over rollouts) | Severe soft-focus weakness: -6.35 dB matched PSNR and 1.54× worse Depth MAE (1.88× in turns) in V5.0 | Substantially repaired: 0.307 NYUv2 linear-probe RMSE and +20-point real-robot grasping gain over V-JEPA 2-AC | Razor-sharp & physically grounded: VisionV31 28.74–32.20 dB + DAV2 dark AbsRel -64.6% (RMSE 20.89m→5.23m) + yellow bollards 0→2,933 ms lock-on |
| Illumination Invariance & Motion Prior | Moderate: pixel-level objectives react strongly to brightness shifts and glare | Best-in-class: swept 5/5 regimes in V5.0 illumination invariance (0.9877 vs 0.9579) with 15× higher motion-magnitude correlation | Retains global motion/lighting robustness (77.7% SSv2) while unlocking dense localization | Solid (V31 lighting cos 0.9579); night weakness largely compensated via DAV2 dark-region distillation (E235 dark wall 32.6m→2.8m), ready for future Hybrid JEPA regularization |
| 3D Vertical Clearance (Overpasses & Garage Ceilings) | No explicit 3D occupancy geometry; purely implicit 2D appearance | No explicit metric depth or 3D height slices; cannot guarantee vertical clearance bounds | Stronger monocular depth features, still requiring an explicit metric decoder and 3D unprojection | Explicit 48×48×8 voxel grid (72 KB FP16): bridges/ceilings separate cleanly above $z > 2.1\,\text{m}$; 99.81% static clean, 0.78% false brake, dark-garage SUV 0→3,000 ms across 12 unseen clips |
| Edge Latency & Control Rate (Apple M4 Real-Time) | Too slow: DIAMOND ~10 FPS (RTX 3090), GameNGen ~20 FPS (TPU); impossible on M4 edge | Native ViT-g + CEM MPC ~16s/step (RTX 4090, 4 Hz arm); distilled 10.6M student runs ~3 ms but fails geometry gate | Native billion-scale backbone too heavy for M4 directly; top candidate teacher for next-generation edge distillation | Full 55–60 FPS live control: VisionV31+DAV2 2.83 ms ANE + WM V4.1 ~2.0–2.66 ms ANE + BEV V3.1 0.20 ms Pure GPU |
| GTA VI PS5 Empirical Verdict & Role | Blocked for live edge control (compute/latency wall; offline simulator reference only) | HALT_SAVE_COMPUTE triggered: pure V-JEPA 2 cannot replace VisionV31; viable only as an auxiliary illumination regularizer | High-priority V5.1 candidate teacher (must pass the same 50-frame 4-axis hard gate before replacing V31) | Production winner: E222 all-time +13,745.9 / 6/6 MEGA-SELL (+USD 11,885); E245 23 consecutive rounds 0.0000% strict dual-pedal & 49.27% neural steer (69.27–78% medium turns) |

*Synthesizes our matched 600-step 50-frame V5.0 ablation, Meta FAIR V-JEPA 2 (Jun 2025) / V-JEPA 2.1 (Mar 2026) metrics, and our USD 0 local DAV2 + Cand F 48×48×8 3D Occupancy Voxel 12-clip unseen benchmark.*

> **[VIC_DECISION] Human Turning Point #9: Five Dec 27–28 Decisions — Same-Target f_T Audit, Hard HALT Discipline, Shadow >= 99% Gate & 3D Voxel Pivot (2026-12-27 — 2026-12-28)**
>
> 1. **Same-Target $f_T$ Cross-Dream Matrix**: Pinned the exact same future frame $f_T$ across `Real / 1f-TF / 2f-AR / 5f-AR / 10f-AR`, cleanly separating 1-step error (`0.0990`) from 10-step pure drift (`0.2606`) and confirming `~12×` opposite-command divergence.
>
> 2. **Hard `HALT_SAVE_COMPUTE` Discipline**: Despite V-JEPA 2's frontier prestige and 5/5 lighting sweep, enforced the pre-registered Gate 1 failure rule immediately (`USD 0/hr` VM shutdown) and redirected effort to USD 0 local DAV2.
>
> 3. **Shadow-First Rollout & Strict `>= 99%` Per-Clip Gate**: Held off premature live takeover during `E245`, catching 3 real perception bugs at zero crash cost, and held `Cand F` back over `E186`'s `98.58%` single-clip shortfall.
>
> 4. **Tesla-Style `48×48×8` 3D Occupancy Voxel Over 3DGS**: Rejected `25–60 ms` online 3DGS on M4 60 Hz physics limits in favor of a `72 KB` FP16 egocentric voxel grid separating overhead ceilings from body-height obstacles.
>
> 5. **Controlled Inland S-Tier Save Slots (Dec 28)**: Eliminated `380–459s` coastal water-swimming noise from legacy Slot 2 by hand-recording 5 pristine inland multi-lane boulevard slots, immediately unlocking `E247`'s zero-dead-time `10.1m` opening (`U_eff = 75.1%`).
>
> *Takeaway*: Frontier systems rarely hinge on chasing the hottest paper—they hinge on clean controls, pre-registered stop-loss discipline, and sharp architecture trade-offs inside hard edge silicon budgets.

---

<a id="en-sec-6-stage5"></a>

## 07. Stage 5 Living Roadmap: V4.0/V4.1 Blueprint Graduation & Next Frontier (V4.2 Metal 3D Voxel / V5.1) `Stage 5 Living Roadmap · V4.0/V4.1 Graduated → V4.2 / V5.1` (Dec 25 – Dec 28, 2026+)

*Tracking how our Dec 25 causal-flow blueprint graduated into 49.27% live neural driving and 6/6 car sells, plus the open V4.2 fused-Metal 3D Voxel & V5.1 Dense-JEPA board*

> Our Dec 25 V4.0 causal-flow blueprint (Eq. 7) graduated in Section 06 into `V4.0` (17.33M) and `V4.1` (49.27% live neural driving, 6/6 car sells, 55–56 FPS live, and USD 0 DAV2 depth). Here we preserve the full causal-flow formulation and interactive living board while shifting active milestones to **V4.2 (fused Metal 3D Occupancy Voxel clearing `>= 99%` per clip)** and **V5.1 (Hybrid Dense-JEPA / `V-JEPA 2.1` regularization)**.

<a id="en-sec-6-stage5-v4-architecture"></a>

### V4.0 Architecture Upgrades: Solving Gate A Causality & Action Jitter by Construction

**Eq. (7)**

$$
\begin{aligned}
\mathbf{u}_k &= \underbrace{\mathbf{u}_{\text{inertia}}\!\big(\mathbf{h}_t, \mathbf{z}_t, \mathbf{z}_{\text{vel}}, \Delta t_k\big)}_{\partial \mathbf{u}_{\text{inertia}} / \partial \mathbf{a}_{\text{exec}} \equiv 0} \\
&\quad + \underbrace{\Delta\mathbf{u}_{\text{action}}\!\big(\operatorname{sg}(\mathbf{z}_t),\; \mathbf{a}_{\text{exec}},\; \operatorname{sg}(\mathbf{v}_{\text{ego}}),\; \Delta t_k\big)}_{\mathbf{a}_{\text{exec}}=\mathbf{0} \;\Rightarrow\; \Delta\mathbf{u}_{\text{action}} \equiv \mathbf{0}}
\end{aligned}
$$

*V4.0 Homogeneous Zero-at-Zero Action-Causal Optical Flow Decomposition (`models_v40.py`): isolates scene inertia from bias-free multiplicative action flow over $K=8$ learned kinematic spatial bases, guaranteeing exact zero-at-zero invariance (< 1e-7 FP32, exact 0.0 FP16/ANE) plus horizontal-flip symmetry $\mathcal{L}_{\text{cf\_sym}}$ to lift Gate A steering divergence from 0.236 px to > 1.5 px.*

- `$\mathbf{u}_{\text{inertia}}$`: Action-blind visual inertia branch absorbing passive ego/traffic motion cleanly.
- `$\Delta\mathbf{u}_{\text{action}}$`: Action-causal flow residual trained with `policyWeight = 0` S-curve SysID packs and $2\times$ mirror symmetry.
- `$\operatorname{sg}(\cdot)$`: Stop-gradient isolation paired with Two-Phase Decoupled Training: Phase A (Ep 1–5) trains pure physics & 11D risk; Phase B (Ep 6–14) freezes Phase A strictly in `.eval()` (0.000000 drift) while converging H=4..8 ActionChunk, K6 Action-DPO, and the 12-SF Skill Router.

**Graduated V4.0/V4.1 Gates vs. Active V4.2 / V5.1 Next-Frontier Criteria**

- [Done · V4.1] **Achieved: M4 Pure-ANE < 6.0 ms (0% GPU) & 55–56 FPS Live Closed-Loop**: `WorldModelV41` (17.47M, `1.97–2.66 ms`) + frozen `VisionV31 + P4 DAV2` (`2.826 ms`, `0.000e+00` drift) + `BEV V3.1` (`0.173–0.197 ms` GPU) with bit-exact Phase A freeze.
- [Done · V4.1] **Achieved: 6/6 Autonomous Sells (MEGA-SELL +USD 11,885) & 49.27% Neural Drive**: `E222` hit all-time peak `+44,195.2` and `6/6` sells; `E245` logged `23` consecutive epochs `0.0000%` strict dual-pedal, `49.27%` total neural steer, and `69.3–78.1%` medium-turn native takeover.
- [V4.2 · Next] **In Progress (V4.2): Fused Metal 3D Occupancy Voxel Clearing >= 99% Per Clip**: Close `Cand F`'s last three gaps (`E186` `98.58% → >= 99%`, elevated box-van `SELL #4` via `by >= 0.70` ego-mask, and `E232` low curb trash bin) before porting the `< 0.3 ms` fused Metal shader.
- [V5.1 · Planned] **Planned (V5.1): V-JEPA 2.1 Dense-JEPA Regularizer & Multi-Shop Cooldown Rotation**: Evaluate `V-JEPA 2.1` [[29]](#ref-en-vjepa212026) under the same 50-frame 4-axis gate to unite `0.98+` lighting constancy with crisp geometry, while expanding sharp-turn neural takeover and multi-shop Pay 'n' Spray rotation.

> **[VIC_DECISION] Human Turning Point #8: Spotting Multi-Shop Pay 'n' Spray Cooldowns & Setting V4.0 Graduation Criteria (2026-12-25 13:59 UTC)**
>
> Vic flagged that selling at one Pay 'n' Spray triggers a cooldown requiring dynamic routing to farther shops—reshaping V4.0 to include multi-shop rotation (`V4-07`), 60 FPS gating (`V4-03`), HG-DAgger (`V4-06`), and >50% SF retirement.
>
> *Takeaway*: Human domain fluency keeps agents from optimizing wrong open-world assumptions.

<a id="en-sec-6-stage5-strengthening-levers"></a>

### How to Strengthen Next-Generation Training: 5 High-Leverage V4.0 Upgrades

**Five Code-Grounded Training Levers Addressing Every V3.3 Bottleneck**

1. [Lever 1] **Homogeneous Zero-at-Zero Causal Flow**: `HomogeneousActionDeltaFlowHead` guarantees exact 0.0 at zero action in FP16 + flip symmetry `L_cf_sym`, targeting Gate A > 1.50 px.
2. [Lever 2] **H = 4 Action Chunking + Temporal Ensembling**: Predicts `act_chunk [B, 4, 6]` with overlap blending to eliminate steering jitter while staying drop-in Swift compatible.
3. [Lever 3] **60 Hz Performance Mode + SysID & Zero-Speed Anchors**: Unlocks true 60 FPS flow toward 182K frames, pairing `policy_weight=0` S-curves with `L_zero_spd` (< 0.030 idle bias).
4. [Lever 4] **Two-Phase Decoupled Training (`.eval()` Freeze)**: Ends post-Ep-04 gradient tug-of-war by freezing peak Phase A physics (0.000000 drift) before Phase B policy convergence.
5. [Lever 5] **`GF K6` Veto Logs as Contrastive DPO (`L_k6_dpo`)**: Contrasts K6-clipped neural proposals against safe actions (1,691 previewed → 12K target) to distill shield safety into weights.

> **[Visual Case Storyboard: `sb_s5_human_vs_ai_driving_cases` · 4-Frame Sequence]** — **What V4.0 Must Learn Next: Proactive Braking & Trail-Steering From 29.72 Hz Human Demos**
> Exact telemetry-synced frames from Appendix A human demos showing proactive throttle release (R2=0%), full L2=100% trail-braking, and tight-alley steering precision.
> - ****: Releases R2 throttle to 0% while steering +0.92 right to clear the gold SUV smoothly.
> - ****: Traffic-cone hairpin exit: full left steer (-1.00) with 100% R2 throttle cleanly hugs the apex.
> - ****: Trail-braking cross-traffic weave: L2 100% + full right steer neutralizes hazard early.
> - ****: Tight alley full L2 braking with fine -0.48 left steer past the delivery truck—V4.0's exact target.

> **[Interactive Explorable Module: `roadmap_v4_board`]** — **Stage 5 (V4.0) Living Roadmap & Interactive Task Board**
> Features an interactive V3.3 Inertia (0.236 px) vs. V4.0 Causal Flow Virtual Steering Wheel sandbox at top, paired with our live src/data/roadmap_v4.json tracker (4 milestones, 14 tasks, filterable with one-click JSON export).

---

<a id="en-sec-7-related-work"></a>

## 08. Honest Related Work & Red-Team Academic Audit: Could We Have Used Off-the-Shelf Methods? `Related Work & Audit` (2011–2026 Red-Team Audit)

*Placing our 13-day sprint under a 35-paper SOTA microscope—neither excusing missed shortcuts nor understating hard edge walls*

> Answering Vic's candid question—'Are there off-the-shelf methods we missed while stuck here?'—across 35 verified 2011–2026 papers (including the 4-gen JEPA lineage and 3D occupancy voxels).

<a id="en-sec-7-related-work-verdict-a"></a>

### Verdict A (Validation): Through Late 2026, No Off-the-Shelf Drop-In Model Works on Black-Box PS5

Every headline agent relaxes at least one hard PS5 constraint: **DreamerV3** [[9]](#ref-en-dreamerv32025) needs 100M steps (57.9 PS5 days); **Voyager** [[12]](#ref-en-voyager2023) needs RAM APIs; **CRADLE** [[15]](#ref-en-cradle2024) takes 2–19 s/step pauses; **SIMA 2** [[25]](#ref-en-sima22025) is closed datacenter; **DIAMOND / GameNGen / Genie 3** [[17]](#ref-en-diamond2024) [[18]](#ref-en-gamengen2024) [[14]](#ref-en-genie2025) need datacenter GPUs/TPUs; and open 493M **NVIDIA NitroGen** [[26]](#ref-en-nitrogen2026) cannot run raw under 6 ms on M4 ANE. Hitting **5.445 ms Pure-ANE (0% GPU)** with Flow-Warp, 11D PhysRisk, and Skill FSM is genuine edge embodied-AI work (explore all 35 papers below).

<a id="en-sec-7-related-work-verdict-b"></a>

### Verdict B (Candid Self-Critique): 8 Mature Off-the-Shelf Methods That Would Have Saved 3–4 Days

> **[WARNING] Brutally Honest Red-Team Audit: 8 Ready-Made Recipes We Should Have Used on Day 1–3 (2026-12-25)**
>
> 1. **HG-DAgger [[4]](#ref-en-hgdagger2019)**: We built USB-C takeover on Day 1 yet recorded passive cruising instead of boundary-recovery saves.
>
> 2. **Keep ACT Action Chunking [[11]](#ref-en-act2023)**: Wired in Stage 1, dropped in V2–V3.3 (re-inviting steering jitter), and restored in V4.0.
>
> 3. **DINO-WM [[20]](#ref-en-dinowm2024) / V-JEPA 2 [[24]](#ref-en-vjepa22025) Decoder-Free Dynamics**: Predicting over frozen features avoids starving 3D depth on RGB pixel decoding.
>
> 4. **Behavior Trees [[3]](#ref-en-bt2018) + Safe RL Shielding [[2]](#ref-en-shield2018)**: Locking BT modularity and hard shields on Day 1 avoids 60% of hybrid tug-of-war.
>
> 5. **VPT IDM [[7]](#ref-en-vpt2022) + UI-TARS [[23]](#ref-en-uitars2025)**: Pseudo-label raw GTA video 10× faster via bidirectional IDM and offload static pause maps to GUI VLMs.
>
> 6. **Causal Hygiene [[5]](#ref-en-causalconfusion2019) + NitroGen [[26]](#ref-en-nitrogen2026) Teacher**: Enforce exogenous risk & zero-homogeneous flow from Run 1, and distill open 493M gamepad priors offline.
>
> *Takeaway*: Remarkably, our stack converged almost 1-to-1 onto production **Comma OpenPilot** [[22]](#ref-en-openpilot2025) + formal Safe RL Shielding (Table 5).

Our expanded 35-paper matrix adds 6 targeted frontier works tracing the 4-generation JEPA lineage (`I-JEPA` [[27]](#ref-en-ijepa2023) → `V-JEPA` [[28]](#ref-en-vjepa2024) → `V-JEPA 2` [[24]](#ref-en-vjepa22025) → `V-JEPA 2.1` [[29]](#ref-en-vjepa212026)) alongside our winning monocular 3D geometry pillars (`Depth Anything V2` [[30]](#ref-en-depthanythingv22024), `Occ3D` [[31]](#ref-en-occ3d2023), and `SurroundOcc` [[32]](#ref-en-surroundocc2023)).

**Table 6: Architectural Convergence — Our V3.3 → V4.0 Stack Side-by-Side With Production & Academic Blueprints**

| Subsystem | Comma OpenPilot (Production Driving) | DINO-WM / V-JEPA 2 (World Models) | Safe RL Shielding + BT | Our GTA VI V3.3 → V4.0 |
|---|---|---|---|---|
| Edge Perception | 20 Hz mobile SoC `supercombo` | Frozen DINOv2/`V-JEPA` patches | Modular sensor conditions | **5.445 ms Pure-ANE (0% GPU)**; V4 frozen-feature distill |
| Dynamics & Risk | Multi-horizon path + lead-car TTC | Decoder-free latent dynamics | — | **+1/+5/+10 explicit Flow-Warp + 11D Exogenous PhysRisk** |
| Action Output | Planned trajectory + PID/MPC | MPC / CEM latent planning | Hierarchical reactive BT | V3.3 1-step Shadow → **V4.0 H=4..8 ActionChunk + DPO** |
| Safety & Discrete | Deterministic `panda` safety firmware | N/A (lab robots) | Formal safety shield (0% viol.) | **GF K6 Action Masks (0% TriLeak) + K1–K5 + Skill FSM** |
| Data & Objective | Fleet shadow disengagement harvest | 1M+ hr video pretraining | Shield-override feedback | **$S_{15}$ Objective + 4-Tier Forensics + 6-Shard DAgger** |

> **[Interactive Explorable Module: `literature_audit_matrix`]** — **Interactive SOTA Literature Audit Matrix (35 Verified Works, 2011–2026)**
> Driven directly from research/literature_matrix.json (35 verified papers): filter by Could Have Used Earlier (11), Partial Adaptation (15), or Blocked on PS5 (9) and inspect exact PS5 trade-offs.

---

<a id="en-sec-8-reflections"></a>

## 09. Human–AI Collaboration Reflections & Next-Time Game Agent Playbook `Playbook & Reflections` (Retrospective & Playbook)

*Distilling 10 days of human intuition, AI forensic discoveries, and 35 papers into a repeatable Day-0 to Day-7 execution manual*

> The highest-leverage artifact from 10 days and 159 commits isn't one binary—it's knowing where human judgment multiplies AI velocity (Table 7) and the exact Day 0–7 playbook below.

<a id="en-sec-8-reflections-human-ai"></a>

### Complementary Human–AI Leverage Across 10 Days

**Table 7: Verified Human vs. AI Swarm Complementary Leverage (Grounded in Git & Transcript History)**

| Dimension | Human Lead (Vic) Unique Leverage | AI Research Swarm Unique Leverage |
|---|---|---|
| Strategic Pivots & Brakes | Called the Dec 17 custom-WM pivot, Dec 24 -74.1% Swift slimming, Dec 25 100% SF lock, and paused premature V4.0 training | Rapidly materialized isolated pipelines (`models_v40.py`), ran disciplined early stops (V3.2-MH Ep 06), and managed multi-agent leases |
| System & Objective Design | Defined 4-tier goals, invented SF/GF & K6 stage masks, specified $S_{15}$ structure, reframed dead-time into Survival SF & 1Hz Vitality | Formalized anti-hacking math (splitting survival multiplier at 0), built 24-node hot-reload JS engine & 0.05 ms Swift tracker |
| Visual & Domain Intuition | Spotted protagonist self-detection, camera mirror inversion, directed minimap+3D fusion, and flagged multi-shop Pay 'n' Spray cooldowns | Separated +88 ms 3D roundtrip vs. +243.2 ms (+155 ms transient radar damping, steady −8.2 ms ≈ 0 ms -> forbids minimap kd) from 0.40–5.77 s spatial lookahead lead (57.24% premature wall-cut) + ±120° complex-moment arrow disambiguation |
| Forensics & Accountability | Demanded timestamped video evidence for every claim and enforced strict player save-slot red lines | Exposed >41 dB grad explosion, 17.5–60× overfit, `ep=46` 3,346 fake keys, 1.78× fake clock, MSE Blur Paradox, coasting shortcut & 34 fake-30FPS clips |

> **[AI_DISCOVERY] Four Counterintuitive Lessons Worth Sharing From the AI Engineering Side (2026-12-25)**
>
> 1. **Scalar metrics lie creatively**: 51.6 dB hid skip illusions, +10f MSE rewarded gray blur, and 30 FPS MP4s hid 1 FPS slideshows—always verify on pixels and video.
>
> 2. **Data forensics beats compute 10×**: USD 0 cleaning across 125K frames (V3.1) cut real steering/throttle error 30%–43%.
>
> 3. **Pure-ANE is a real edge superpower**: `CPU_AND_NE` hit 4.4–5.4 ms at 0% GPU (2.28× faster than M4 GPU), sharing one Mac mini cleanly with 60 FPS streaming.
>
> 4. **Iteration speed sets the ceiling**: Cutting 74.1% Swift + hot-reload JS FSM compressed patch loops to seconds.
>
> *Takeaway*: Make failures unmistakable and verification loops sub-minute—those compound faster than deeper nets.

<a id="en-sec-8-reflections-playbook"></a>

### Next-Time Black-Box Game Agent Playbook (Day 0 → Day 7)

Starting a brand-new black-box AAA game agent tomorrow? **Skip cloud steering and scratch training on Day 1**—run this exact 8-day sequence:

**Day 0 → Day 7 Engineering Playbook for Your Next Game Agent** — *Concrete daily objectives, do/avoid rules, and vetted tools synthesized from our 10-day sprint and 35-paper audit.*

- **Day 0 — Objective Function, Dual-Track 0%-HUD Harness & K1–K5 Kill-Switches (Zero ML)**
  - *Objective*: Guarantee honest scoring, clean training capture, and zero unattended stall marathons before writing a line of PyTorch.
  - *Must Do*: Define an anti-cheat objective ($S_{15}$); split clean 0%-HUD fMP4 from debug HUD; verify 60 FPS console Performance Mode (>= 45 unique FPS); install K1–K5 kill-switches.
  - *Avoid*: Running unattended multi-hour sessions without visual proof gates or burning debug overlays into the sole recording.
  - *Tools*: Native libchiaki, fMP4 Dual-Track, S15 Objective, K1–K5 Kill-Switches
- **Day 1 — Modular Behavior Tree + Hard Safety Shield + 90-Min Clean Baseline**
  - *Objective*: Separate all four incompatible control regimes on Day 1 and collect schema-verified demonstrations.
  - *Must Do*: Assign discrete QTEs/recovery to Behavior Trees and hard safety invariants to GF K6 masks; record 60–90 min of multi-condition DualSense demos straight into LeRobot v3.0 Parquet format.
  - *Avoid*: Asking one neural net to juggle QTEs, menus, and driving, or letting uncalibrated policies fight ad-hoc rules.
  - *Tools*: Behavior Trees, GF K6 Shield, LeRobot v3.0, USB-C Passthrough
- **Day 2 — Frozen Foundation Feature Distillation (No RGB Recon) + VPT-IDM Multiplier**
  - *Objective*: Stand on pretrained geometric representations and multiply scarce trajectory labels 10×.
  - *Must Do*: Distill frozen DINOv2/SigLIP2 spatial features + one unified depth/seg teacher into an edge backbone (ConvNeXt-Pico) with ZERO RGB decoder; train a bidirectional VPT-IDM (MAE < 0.05) to pseudo-label unlabeled video.
  - *Avoid*: Starving a tiny encoder with 33 dB pixel reconstruction or mixing conflicting semantic vocabularies (Cityscapes + ADE20K).
  - *Tools*: DINOv2 / SigLIP2, DINO-WM Recipe, VPT Bidirectional IDM, Optional NitroGen Prior
- **Day 3 — ACT Action-Chunking Policy + 3×15-Min HG-DAgger Takeover Sessions**
  - *Objective*: Achieve smooth, jitter-free, OOD-resilient driving by Day 3 without passive cruise bloat.
  - *Must Do*: Attach an H = 8–16 ACT Action Chunking + Temporal Ensembling (or 2–4 step Flow-Matching) head; run 3 focused 15-min HG-DAgger runs intervening strictly near curbs/pillars/stalls and upweighting `[t-3s, t+3s]`.
  - *Avoid*: Regressing to 1-step BC regression (jitter + pillar averaging) or recording hours of uneventful straight-road cruising.
  - *Tools*: ACT Action Chunking, 2–4 Step Flow Matching, HG-DAgger Takeover
- **Day 4 — Explicit Flow-Warp World Model + Causal-Confusion-Free Exogenous PhysRisk**
  - *Objective*: Add sharp multi-horizon lookahead and out-of-distribution hazard prediction immune to shortcuts.
  - *Must Do*: Supervise +1/+5/+10 explicit Flow-Warp; enforce strictly exogenous risk (`d(risk)/d(action) == 0`), zero-homogeneous action residual flow ($\Delta\mathbf{u}(a=0) \equiv 0$), and stationary zero-speed anchors.
  - *Avoid*: Feeding `a_last` into hazard heads (coasting-crash inversion) or trusting raw +10f MSE scores (blur paradox).
  - *Tools*: DIS Flow-Warp, 11D Exogenous PhysRisk, Zero-Homogeneous ΔFlow
- **Day 5 — Async System-2 (UI-TARS Static Menus) + Shadow Dual-Logging**
  - *Objective*: Offload static 2D menus to native GUI VLMs on Metal GPU while harvesting shield overrides automatically.
  - *Must Do*: Route pause maps and shop menus to UI-TARS / Gemini under Pause-to-Plan; enable Shadow Mode logging `(obs, raw_pred, shield_safe_action, reason)` on every override.
  - *Avoid*: Running VLMs in the 60 Hz inner loop or maintaining fragile coordinate-scraping menu scripts.
  - *Tools*: UI-TARS / VLM S2, Pause-to-Plan, Shadow Dual-Logger
- **Day 6 — Policy-Decoupled Auto-SysID Packs + Offline RL / Action-DPO Distillation**
  - *Objective*: Unlock strong lateral steering causality without teaching the policy to weave, then absorb shields cleanly.
  - *Must Do*: Capture 15 min of wide-road S-curves/braking (`policyWeight = 0` for world model only); distill HG-DAgger and shield overrides via IQL / AWR + K6 Action-DPO.
  - *Avoid*: Training imitation policies on weave-heavy SysID trajectories or expecting pure BC to erase button leaks.
  - *Tools*: policyWeight=0 SysID, IQL / AWR, K6 Action-DPO
- **Day 7 — L0 → L1 → L2 → L3 Tiered Verification Ladder & Shield Retirement KPI**
  - *Objective*: Graduate models solely on pre-registered pass/fail gates with zero goalpost shifting.
  - *Must Do*: Run L0 (FP16 MAE <0.005, Pure-ANE <7 ms, counterfactual unit tests) → L1 (0% regression on Golden Failure Replays) → L2 (K1–K5 pre-flight) → L3 (5m/15m/60m live runs tracking revenue & declining shield rate).
  - *Avoid*: Promoting checkpoints on offline validation loss alone or ever disabling permanent K1–K6 invariants.
  - *Tools*: L0 Parity CI, L1 Golden Replay, L2 Pre-Flight, Shield Retirement KPI

---

<a id="en-appendix-dataset-player"></a>

## A. Appendix A: Human Demonstration Dataset & Frame-by-Frame Action Player `Appendix A · Human Dataset` (Captured Dec 25, 2026)

*Honest 29.72 Hz sampling-rate disclosure with same-origin native video/mp4 frame stepping across PS5AIStudio DualSense sticks, L2/R2 bars & discrete buttons (Clips A / B / C)*

> Inspect our raw 100% physical USB-C DualSense capture schema alongside a same-origin native `video/mp4` frame-stepping player synced 1:1 with PS5AIStudio's controller overlay.

<a id="en-appendix-dataset-schema"></a>

### Dataset Anatomy (frames.mp4 + actions.jsonl + meta.json) & Timing Forensics

Sampled from Dec 25 capture `20261225_170626_GTA6_Human_Drive` (2,262 frames: `frames.mp4` + 19-DoF `actions.jsonl` + `meta.json`). **Honest disclosure**: although our `libchiaki` sender runs at 60 Hz, PS5 30fps Fidelity Mode capped true `monotonicNs` wall-clock capture at **29.72 Hz actual (median dt 35.61 ms, p90 38.35 ms, 76.085 s)—NOT 60 Hz**. We also fixed the `50.0 fps` header drift, slicing Clips A/B/C by exact `frameIndex` as native 640×360 short-GOP (`-g 2 -bf 0`) same-origin `video/mp4` for 1:1 zero-drift sync (Table 8).

**Table 8: Summary of the Three 100% Human Segments in Appendix A (Measured 29.72 Hz · 1:1 Frame-Exact · Same-Origin Short-GOP video/mp4)**

| Segment | Frames, Duration & Size | Analog Steer / L2 Brake Stats | Discrete Buttons Logged | Signature Control & Verification Highlights |
|---|---|---|---|---|
| Human Demo A — Sunlit Boulevard | Frames 50–699 (650f · 21.67 s @ 30fps · 7.26 MB) | Heavy steer 35.5% (231f) · L2 brake 13f (100% peak) | Pure analog driving (0 buttons) | Coupe overtake, R2=100% underpass sprint, full intersection brake, traffic-cone S-bend |
| Human Demo B — Overpass & Alley Chicane | Frames 1000–1649 (650f · 21.67 s @ 30fps · 5.92 MB) | Heavy steer 45.4% (295f) · L2 brake 92f (4 distinct events) | Pure analog driving (0 buttons) | Overpass traffic braking, trail-brake cross-traffic turn, 58f alley dive, delivery-truck chicane |
| Human Demo C — Discrete Button Verification | Frames 1950–2159 (210f · 7.00 s @ 30fps · 2.22 MB) | Stationary menu navigation (LX / R2 / L2 = 0.00) | `dpad_down` × 10f [f36–39, 43–46, 50–51] + `cross ✕` × 5f [f127–128, 166–168] | Pay 'n' Spray menu navigation verifying live DualSense D-Pad & Cross button highlight sync |

- **Same-Origin Short-GOP `video/mp4` & Google Drive Backup Links**:
  - **Human Demo A** (`vid_appendix_human_drive_a`, `7.26 MB`): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_appendix_human_drive_a.mp4) | [Google Drive Backup](https://drive.google.com/file/d/1fCP7v7BUzB78m-knBIHHChuxC5k_5525/view)
  - **Human Demo B** (`vid_appendix_human_drive_b`, `5.92 MB`): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_appendix_human_drive_b.mp4) | [Google Drive Backup](https://drive.google.com/file/d/1KjFUePVDH8CBllDw1iOmOtQVIBLl_yU9/view)
  - **Human Demo C** (`vid_appendix_human_drive_c`, `2.22 MB` · `dpad_down`×10f + `✕`×5f): [Same-Origin MP4](https://vicnobody.github.io/gta6-agent-paper/videos/vid_appendix_human_drive_c.mp4) | [Google Drive Backup](https://drive.google.com/file/d/119QdigyHoS6B8632dLagxUnzUy2tISmC/view)

<a id="en-appendix-frame-player"></a>

### Frame-by-Frame Video & Authentic PS5AIStudio DualSense Action Inspector

The player streams same-origin native `video/mp4` (zero Drive iframe freeze) with authentic `PS5AIStudio` DualSense stick trails, button lights, and `R2`/`L2` analog bars—use **Clips A/B** for cornering & braking, **Clip C** for live `dpad_down`/`✕` buttons, and `←/→` for single-frame stepping.

> **[Interactive Explorable Module: `appendix_dataset_player`]** — **Appendix A Inspector: Frame-by-Frame Human Demos (Clips A / B / C) × Authentic PS5AIStudio DualSense Overlay**
> Same-origin native video/mp4 (measured 29.72 Hz badge): 0.1×–1× slow motion, single-frame stepping (-10f / -1f / +1f / +10f), live sticks + L2/R2 pressure bars, and Clip C discrete button verification.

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
- **Single-Axis Pedal** (`$p \in [-1, +1]$`): V4.1's unified throttle/brake output ($R2 = \max(0, p)$, $L2 = \max(0, -p)$), algebraically guaranteeing zero simultaneous throttle-brake conflict (`0.0000%` across 23 consecutive epochs).
- **Canonical 8D nav_cond** (`$\mathbf{n}_t \in \mathbb{R}^8$`): V4.1's minimap navigation conditioning vector encoding GPS validity, confidence, near/far tangent steering, and upcoming turn geometry with exact zero-at-zero invariance (`0.000e+00`).
- **HALT_SAVE_COMPUTE Gate**: Pre-registered 3-gate acceptance contract (Predictive Flow, Photometric Invariance, 22 dB floor); triggered immediate VM shutdown to `USD 0/hr` when V5.0 (V-JEPA 2) failed Gate 1 with `-6.35 dB` PSNR.
- **48×48×8 Local 3D Occupancy Voxel** (`$\mathcal{V} \in \mathbb{R}^{48\times 48\times 8}$`): Egocentric 3D safety grid (`72 KB` FP16) unprojected from local DAV2 metric depth, natively separating `> 2.1m` overhead ceilings from `0.35–2.10m` vehicle-body collision strata.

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
24. <a id="ref-en-vjepa22025"></a>Assran, M., Bardes, A., Fan, D., Garrido, Q., Howes, R., LeCun, Y., Rabbat, M., Ballas, N., et al. (2025). *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*. Meta FAIR (June 2025). [2506.09985](https://arxiv.org/abs/2506.09985) — *>1M hr video ViT-g (~1B) + <62h DROID zero-shot CEM MPC (~16s/step); direct teacher for our V5.0 HALT_SAVE_COMPUTE benchmark.*
25. <a id="ref-en-sima22025"></a>SIMA Team, Google DeepMind (2025). *SIMA 2: A Generalist Embodied Agent for Virtual Worlds*. Google DeepMind (Dec 2025). [2512.04797](https://arxiv.org/abs/2512.04797) — *Closed datacenter Gemini agent; validates self-rewarding iteration mirrored in Stage 4's S15 scoring.*
26. <a id="ref-en-nitrogen2026"></a>Magne, L., Awadalla, A., Wang, G., Fan, L., et al. (NVIDIA / Stanford / Caltech) (2026). *NitroGen: An Open Foundation Model for Generalist Gaming Agents*. CVPR Oral (Jan 2026). [2601.02427](https://arxiv.org/abs/2601.02427) — *493M open gamepad VLA (40K hrs / 1,000+ games); too heavy raw for M4 ANE, ideal offline teacher for V4.0.*
27. <a id="ref-en-ijepa2023"></a>Assran, M., Duval, Q., Misra, I., Bojanowski, P., Vincent, P., Rabbat, M. G., LeCun, Y., & Ballas, N. (2023). *Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture (I-JEPA)*. CVPR 2023. [2301.08243](https://arxiv.org/abs/2301.08243) — *Foundational non-generative image JEPA (79.3% ImageNet-1K linear top-1 on ViT-H/14), initiating decoder-free latent prediction.*
28. <a id="ref-en-vjepa2024"></a>Bardes, A., Garrido, Q., Ponce, J., Chen, X., Rabbat, M. G., LeCun, Y., Assran, M., & Ballas, N. (2024). *Revisiting Feature Prediction for Learning Visual Representations from Video (V-JEPA)*. TMLR 2024. [2404.08471](https://arxiv.org/abs/2404.08471) — *Extends JEPA to unlabeled video via spatiotemporal masking (frozen ViT-H/16: 81.9% K400, 72.2% SSv2).*
29. <a id="ref-en-vjepa212026"></a>Mur-Labadia, L., Muckley, M., Bar, A., Assran, M., Sinha, K., Rabbat, M., LeCun, Y., Ballas, N., & Bardes, A. (2026). *V-JEPA 2.1: Unlocking Dense Features in Video Self-Supervised Learning*. Meta FAIR (March 2026). [2603.14482](https://arxiv.org/abs/2603.14482) — *Adds Dense Predictive Loss and Deep Self-Supervision to repair V-JEPA 2's coarse spatial localization (+20-pt robot grasping, 0.307 NYUv2 RMSE), independently corroborating our V5.0 diagnosis.*
30. <a id="ref-en-depthanythingv22024"></a>Yang, L., Kang, B., Huang, Z., Zhao, Z., Xu, X., Feng, J., & Zhao, H. (2024). *Depth Anything V2*. NeurIPS 2024. [2406.09414](https://arxiv.org/abs/2406.09414) — *Synthetic-teacher monocular depth foundation model (595K synthetic + 62M real); locally distilled into VisionV31's 151K neck (2.83 ms ANE), cutting dark AbsRel -64.6% and RMSE 20.89m→5.23m.*
31. <a id="ref-en-occ3d2023"></a>Tian, X., Jiang, T., Yun, L., Mao, Y., Yang, H., Wang, Y., Wang, Y., & Zhao, H. (2023). *Occ3D: A Large-Scale 3D Occupancy Prediction Benchmark for Autonomous Driving*. NeurIPS 2023. [2304.14365](https://arxiv.org/abs/2304.14365) — *3D semantic occupancy benchmark for autonomous driving (0.4m/0.2m voxels), contextualizing our 48×48×8 local 3D occupancy voxel breakthrough (99.81% static clean, 0.78% false brake).*
32. <a id="ref-en-surroundocc2023"></a>Wei, Y., Zhao, L., Zheng, W., Zhu, Z., Zhou, J., & Lu, J. (2023). *SurroundOcc: Multi-Camera 3D Occupancy Prediction for Autonomous Driving*. ICCV 2023. [2303.09551](https://arxiv.org/abs/2303.09551) — *Pioneers camera-only (LiDAR-free) 2D-to-3D volumetric occupancy lifting, paralleling our monocular DAV2 depth-unprojected 3D safety voxel field.*

## Acknowledgments & Citation

Co-authored and empirically cross-audited by Vic Hsu (@vicnobody) and the AI Research Swarm. Every latency benchmark, parameter count, ablation, Epoch 01–12 sprint score, and all 41 curated public video/figure proofs trace directly to real Dec 16–25, 2026 development logs and verified public literature.

```bibtex
@techreport{hsu2026gta6ps5agent,
  title={Building a Real-Time Black-Box PS5 GTA VI Agent: From Model Stitching and Latent World Models to Objective-Function-First Data Engines},
  author={Hsu, Vic and AI Research Swarm},
  year={2026},
  month={dec},
  note={Interactive Bilingual Technical Report (Dec 16--25, 2026 Sprint Chronicle \& SOTA Literature Audit)}
}
```
