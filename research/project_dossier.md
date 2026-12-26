# GTA VI PS5 Autonomous Agent — Ground-Truth Project Dossier & Engineering Chronicle (Dec 16–25, 2026)

> **Role**: Project Historian & Empirical Evidence Miner (`@historian`)  
> **Scope**: 10-day, 5-stage ground-truth technical chronicle, verified metrics, architecture contracts, failure post-mortems, and human–AI turning points across `PS5GeminiAgent` (Stage 1) and `PS5AIStudio` (Stages 2–5).  
> **Zero-Hallucination Pledge**: Every number, commit hash, latency, dataset count, and human quote in this dossier is traced directly to on-disk repositories, SQLite telemetry logs, JSON evaluation artifacts, research papers, or redacted conversation transcripts. Zero secrets or credentials are included.

---

## Executive Overview & Master 10-Day Chronology

Between **December 16 and December 25, 2026**, Vic Hsu (`vicnobody`) and an iterative AI Research Swarm built a real-time, closed-loop PlayStation 5 autonomous agent for **GTA VI** operating strictly over **PlayStation Remote Play (`libchiaki`)** on a single **Apple Silicon Mac mini M4** (supplemented by short, low-cost GCP `NVIDIA L4 24GB` training bursts).

Over ten days (`1` monolithic commit + `34,712` telemetry rows in `PS5GeminiAgent`; `158` commits up to `dd9ac30` + `46,228` Chiaki telemetry rows + 4 GCP L4 training runs + a 12-epoch live Sprint in `PS5AIStudio`), the system evolved across **five distinct engineering paradigms**:

| Stage | Dates (2026) | Core Paradigm | Representative Stack / Models | Headline Empirical Result | Why We Pivoted |
|---|---|---|---|---|---|
| **Stage 1** | Dec 16–17 | **Model Stitching** (`PS5GeminiAgent`) | `libchiaki` 60 FPS + Cloud Gemini (`2.5-flash` / `3.5-flash-lite` / Jev) + Local MLX `d1-omni-600M` + CoreML `YOLO11n` & `DepthAnythingV2-Small` + PyTorch MPS LeRobot ACT | Cloud P50 **`1,469–2,693 ms`** (`36.7%` err on Meta); Local `d1-omni` P50 **`2,516 ms`** (`34.3%` err); ACT MPS P50 **`147 ms`** (3 eps / 867f); HSV-PID `1.0 ms` (semantically blind) | Cloud far too slow for driving; local stitched models saturated M4 Metal GPU (dropping stream to 20–30 FPS) and lacked spatial/temporal unity. |
| **Stage 2** | Dec 18–23 | **Self-Trained Local World Model** (`V2.0 → V2.2-Final`) | `VisionV2_2` (`ConvNeXt-Femto 5.315M`) + `WorldModelV2_1` (`2.437M` Causal Transformer + 576-cell Looming Motion + 3-Layer Calibrated Conf) + CLIP-512 12-Intent Bank | **`4.867 ms` P50 (`205.5 FPS`)** CoreML FP16 / **`5.16 ms` (`0%` Metal GPU)** native `CPU_AND_NE`; Test Recon **`51.60 dB`**; Depth **`82.68% δ<1.25`**; `act6_mae -31.4%`; Risk AUROC **`0.8364`**; total cloud cost **USD 8.1** | 2.5-hour live PS5 marathon (`203,670` frames) yielded **`0`** long road cruises (`82.32%` rule hijacking, `38.30%` dry-wall water false positive, HUD burned into the sole MP4); `51.60 dB` relied on `s1` skip shortcuts while `z_wm`-only decoded to only `24.6 dB`. |
| **Stage 3** | Dec 23–25 | **Scaling, Data-Centric Hardening & Skill FSM** (`V3.0 → V3.3 + SF/GF K6`) | `V3.0` (No-Skip `z_wm` `33.59 dB` + RoPE + 32-Slot EgoMem) → `V3.1` (`125K` forensic clean, **`4.423 ms` / `226.1 FPS`**) → `V3.2-MH` (`+1/+5/+10` & `ego_speed`) → `V3.3` (**Flow-Warp `F.grid_sample` + 11D Exogenous PhysRisk**, **`5.445 ms` / `183.7 FPS`**) + Minimal Core JS Skill FSM (`24` nodes, `17` SFs, `5` GFs `K2–K6`, `9` K6 masks) | `V3.1` `ep=48` `LX -29.8% / R2 -42.8% / L2 -28.6%`; `V3.3` unseen `ep=48` `AUC_hard 0.3611 → 0.7226`, Gate B **`100%`** monotonic scaling, Gate C beats BOTH Copy-Last & Dumb-Blur on `+1/+5/+10`; Swift slimmed **`-74.1%`** (`95,368 → 24,711` lines) | Live closed-loop revealed "Hybrid Policy Tug-of-War" (`takeoverActConf=0.80` fighting SF), Gate A lateral counterfactual inertia shortcut (`0.236 px` vs `2.435 px` GT), `ego_speed` stationary bias (`0.17–0.21`), and scarce crash/sell training data. |
| **Stage 4** | Dec 25 | **Objective-Function-First Scoring, 12Hr Sprint & V4.0 Data Engine** | **100% SF Takeover** (`takeoverActConf=1.01`, V3.3 sensor + shadow only) + **$S_{15}$ 15-Min Objective Function** + **1Hz Live Vitality Sparkline $V(t)$** + Active Survival SF + 60Hz Clip Recorder + 4-Tier Forensic Auditor + V3.4/V4.0 Harvester & Shard Packer | **12 Epochs completed**: `94` clips audited, **`14` Gold clips** (`523.6s` clean), `13` before-fix evidence clips, `67` waste quarantined, `27` Drive-verified, **`100%` Gold 0%-HUD**; `8,969` frames (`3.97 GB`, 21 eps) packed for V4.0; `34` fake-30FPS slideshows caught | Deliberately paused rushing V4.0 GPU training until the 100% SF steal-and-sell loop & automated data engine harvest sufficient scarce negative/recovery/sell episodes. |
| **Stage 5** | Planned (To-Do) | **V4.0 Causal-Flow Action-Chunk World Model & Closed-Loop Sell-Car RL** | `models_v40.py` (`WorldModelV40_CausalFlow_ActionChunk`, `<3.1M`) + `gcp_v40_step2_world_model.py` (Two-Phase Decoupled Training: Phase A pure physics → Phase B frozen physics + `H=4` ActionChunk + K6-DPO + 12-SF Skill Router) | Ready in code; targets **`+60,000` new high-signal frames** (`~182K` total), Gate A `>1.5 px` steer divergence, `PhysRisk11 AUC_hard >= 0.85`, stationary `ego_speed < 0.03`, `< 6.0 ms` M4 Pure-ANE | Open blockers: `0` end-to-end Pay 'n' Spray car sales captured in Ep 01–12; PS5 GTA VI still in 30Hz Fidelity mode (`TIER_A = 0`); remaining stationary stalls/water/police traps. |

---

## Stage 1: Model Stitching — `PS5GeminiAgent` (Dec 16–17, 2026)

### 1.1 Initial Architecture & Rapid Pivot to Native `libchiaki`
- **Original Plan** (`<local-notes>/ps5_gemini_agent_plan.md`, Dec 16 18:38): A macOS Swift CLI capturing the external `chiaki-ng` window via `ScreenCaptureKit`, sending 720p JPEGs to `gemini-2.5-flash` for structured JSON `GameDecision(observation, reasoning, keys, duration)`, and injecting keyboard presses via `CGEvent`.
- **Day-1 Pivot (Dec 16 evening)**: Window-scraping + `CGEvent` immediately failed due to window focus stealing, capture overhead, and lack of analog sticks/triggers. Following Vic's instruction to wrap Chiaki directly in Swift, the team built a C bridge (`Sources/CLibChiaki/chiaki_bridge.c`) embedding `libchiaki` directly inside a native macOS app with Apple `VideoToolbox` zero-copy 60 FPS H.264 decoding and direct 19-DoF DualSense state transmission (`NativeChiakiSession.swift`, `H264HardwareDecoder.swift`, `PhysicalGamepadManager.swift`).
- **Gameplay Knowledge Injection**: Vic supplied a comprehensive spoiler-free GTA VI mechanics guide (`<local-notes>/gta6_general_gameplay_skill.md`) plus a 10-module skill pack (`<local-notes>/gta6_agent_skills_10pack/01_map_regions_and_navigation.md` .. `10_hunting_races_and_100pct.md`) covering map regions, economy/laundering, heists, vehicle trackers (`Slim Jim`, `Key Cloner`, `Pay 'n' Spray`), safe codes, weapons, stealth/wanted stars, chapters, collectibles, and hunting/races.

### 1.2 Exact Models Stitched & Ground-Truth Telemetry Latencies
From `PS5GeminiAgent/telemetry.sqlite` (`34,712` events across `29` sessions, `2026-12-16T14:56:34Z` to `2026-12-17T06:48:33Z`, plus disk audits of `models/`, `local_d1/`, `outputs/act_ps5_v1/`):

| Model / Module | Backend & Footprint | Calls (`lat > 0`) | Errors (Rate) | Mean Latency | **P50 Latency** | P95 Latency | Max Latency | Empirical Role & Bottleneck |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **`gemini-3.5-flash-lite`** (`MetaQuestionArchitectClient`) | Cloud REST API | `638` | `370` (`36.7%`, `356` HTTP 400) | `2,739.3 ms` | **`2,693 ms`** | `3,558 ms` | `5,170 ms` | Dynamic meta-question generation; ~2.7s latency = ~60m blind driving at 80 km/h |
| **`local-d1-omni-600m`** (`local_d1/server.py`) | Apple M4 MLX 4-bit (`492.40 MB`) | `497` | `259` (`34.3%`: `198` conn fail, `56` timeout) | `2,579.8 ms` | **`2,516 ms`** | `3,470 ms` | `4,139 ms` | Local multimodal Jev classifier; surprisingly as slow as Cloud API while competing for Metal GPU |
| **`local-d1-menu-skill`** | Local MLX 4-bit | `10` | `0` | `1,534.8 ms` | **`2,161 ms`** | `2,771 ms` | `2,771 ms` | Menu navigation fallback; still >2 seconds per step |
| **Cloud VLM Slow Vision** (`GeminiDecisionsClient` / Jev + `gemini-2.5-flash` Macro) | Cloud REST API (`960px` JPEG, 1–4 step macros) | `1,737` | `20` (`1.1%`) | `1,151.7 ms` | **`1,469 ms`** | `2,950 ms` | `4,545 ms` | Structured choice / macro planner (`211` macro TX events, `640` `gemini-decision-1` TX events); far too slow for closed-loop steering |
| **`local-act-30hz`** (`lerobot_ps5/act_server.py` + `outputs/act_ps5_v1`) | PyTorch MPS (`1,238.20 MB` ckpts) | `109` | `0` | `176.4 ms` | **`147 ms`** | `280 ms` | `397 ms` | Trained on only **3 episodes / 867 frames** (`lerobot_dataset_v3/meta/info.json`: `256×256` AV1 + 6D state → 19D DualSense: `跑步` 135f, `搶車，開車逃逸` 271f, `偷車，勾車鎖，開車逃逸` 461f); ran at ~6.8 Hz on MPS and overfit immediately |
| **`ANEPerceptor`** (`DepthAnythingV2SmallF16` + `YOLO11n`) | CoreML (`49.88 MB` + `5.49 MB`) | `7` prompt events | `0` | `709.7 ms` (prompt pipe) | `884 ms` | `1,723 ms` | `1,723 ms` | Separate off-the-shelf models stitched via Swift + Vision OCR; fragmented memory copies & inconsistent spatial coordinates |
| **`local-hsv-pid-60fps`** (`fast_loop`) | Apple M4 CPU | `3,099` | `0` | `1.2 ms` | **`1.0 ms`** | `3 ms` | `6 ms` | Ultra-fast lane/color heuristic + Layer-0 QTE reflex; completely blind to semantics, menus, traffic, and geometry |

### 1.3 What Failed & Why We Pivoted
1. **Cloud Latency Wall**: At `1,469–2,693 ms` P50, a car moving at `72–100 km/h` (`20–28 m/s`) travels **`30–75 meters` completely blind** between decisions, making obstacle avoidance and urban cornering physically impossible.
2. **Local Stitched Resource Wall**: Running `d1-omni-600M` (MLX 4-bit) or `ACT` (PyTorch MPS, `1.24 GB`) simultaneously with `DepthAnythingV2`, `YOLO11n`, Vision OCR, and 60 FPS Chiaki H.264 decoding saturated M4 unified memory/GPU queues—Vic observed both Training Mode and Compact Mode dropping to **20–30 FPS**, with `259` `local-d1-omni-600m` server disconnects/timeouts.
3. **Architectural Fragmentation ("Single-Choice Jev Blindness")**: As Vic diagnosed on Dec 16 (`13:56–13:59 UTC+8`), System-1 choice classifiers like Jev have zero temporal memory or physical intuition ("it doesn't think 'I've hit a wall for 3 seconds, reverse!'—it just picks the highest-probability mutually exclusive option from an impoverished state prompt").
4. **The Pivot Moment (Dec 17)**: After testing the 3-episode ACT policy (`05:44–05:45 UTC`), Vic candidly told the agent: *"我覺得做得好糟糕喔，怎麼辦？感覺行不通"* ("I feel this turned out terrible, what should we do? It feels like a dead end") and pushed to record DualSense demonstrations at high FPS and build a dedicated, sub-50ms end-to-end local brain. This launched **`PS5AIStudio`**.

---

## Stage 2: Self-Trained Local World Model — `V2.0 → V2.2-Final` (Dec 18–23, 2026)

### 2.1 Classical Geometry Bridge (Dec 18–21, Commits `b170579`–`6450d3b`)
Before neural World Model V2 matured, `PS5AIStudio` rapidly iterated through `~85` engineering commits (`C21–C85`) exploring pure-ANE perception (`5-tile MobileCLIP-S0`, `3-frame sliding median DepthAnything`, `21-lane swept BEV corridor`), a **15Hz + 133ms-lag Smith Predictor**, and a **Pacejka 1.5-ton 60–80 km/h inertia & counter-steer traffic simulator** (`0/100` naive vs `100/100` counter-steer survival, `2,417` obstacles dodged). While valuable for understanding PS5 latency physics, maintaining dozens of brittle CV heuristics (`95,368` lines of Swift across `83` files) proved unscalable, motivating a single unified neural **Vision Encoder + Causal World Model**.

### 2.2 Vision Encoder ↔ World Model Architecture & Tensor Contract (`V2.2-Final`)
Source: `PS5AIStudio/docs/GTA6_V2_2_WorldModel_Paper.md` & `PS5AIStudio/world_model/v2_1_trained/coreml_v2_2/intent_bank_clip512.json`.

The entire neural perception + control pipeline was co-designed for the **Apple M4 Neural Engine (ANE)** with **strictly `0%` Metal GPU utilization** (`MLComputeUnits.cpuAndNeuralEngine`), total deployed parameters **`7.752M`** (`14.8 MB` FP16):

1. **Model A — `VisionV2_1Unified` (`ConvNeXt-Femto`, `5.315M` deployed, `3.677 ms` P50 ANE)**:
   - **Why ImageNet-1K Pretrained `ConvNeXt-Femto`?** Ablation `V2.1.1` (trained from scratch) achieved `36.10 dB` Recon via local texture memorization but suffered a catastrophic **`-9.58 dB`** depth collapse (`24.81 → 15.23 dB`) on unseen Bonus scenes. Switching to ImageNet-1K pretrained `convnext_femto.d1_in1k` (pure ANE-friendly `7×7` depthwise + `1×1` pointwise convs) unlocked cross-domain 3D geometry.
   - **Multi-Scale Pyramid**: From `288×512` RGB FP16 input → `s1 [48, 72, 128]`, `s2 [96, 36, 64]`, `s3 [192, 18, 32]`, `s4 [384, 9, 16]`, plus a lightweight `edge_stem` `h0 [24, 144, 256]` strictly isolated from the reconstruction decoder.
   - **Dual Latent Bridge** (eliminating multi-task gradient tug-of-war):
     - `f8 [1, 64, 36, 64]`: High-resolution perception latent feeding `TrueDecoupledSemSegNeck` (`8` classes `144×256`), CenterNet `ObjDet` (`36×64` 2D Gaussian heatmaps), and train-only norm-free `EDSR` reconstruction decoders (`ICNR` PixelShuffle, **`0.00 ms` deployment overhead**).
     - `z_wm [1, 64, 18, 32]`: Bounded world-model spatial grid (`576` cells), constrained via $z_{\text{wm}} = 4.0 \tanh(0.25 \cdot \operatorname{Conv}_{1\times 1}(g_{18})) \in (-4, 4)$ so vision latents and dynamics predictions live on the exact same bounded manifold without clipping mismatch.
   - **5-Scale Global DPT-Lite Depth Neck**: Top-down fusion `s4 → s3 → s2 → s1 → h0` with non-saturating output $\hat{D} = 1.04\sigma(\cdot) - 0.02$.
   - **Anti-Explosion Saturated Log-PSNR Loss**: Standard $\log_{10}(\text{MSE} + 2\times 10^{-5})$ blew up gradients by **`3,000–10,000×`** once Recon crossed `41 dB` ($\text{MSE} < 8\times 10^{-5}$). Raising the saturation floor to $\mathcal{L}_{\text{db}}(e_i) = \log_{10}(e_i + 2.5\times 10^{-4}) + 3.6$ with `grad_clip = 1.0` stabilized convergence smoothly to **`51.60 dB`**.
   - **Stage B Frozen-Backbone Protocol**: Locking Stage A backbone & BatchNorm stats in `.eval()` while training lightweight downstream heads (`GameState-13`, `QTE-4`, `NavAux`, `S0-Reflex`) achieved **`0.00 dB`** geometric degradation.
2. **Model B — `WorldModelV2_1` (`2.437M` deployed + `1.2K` confidence params, `1.190 ms` P50 ANE)**:
   - **Strictly Causal 8-Slot Drop-Tolerant Ring Buffer**: Inputs `z_seq [1, 8, 64, 18, 32]`, past-shifted `a_hist [1, 8, 16]` (`a_hist[j] = a[j-1]`, with `45%` zero-dropout and `25%` Gaussian noise to prevent causal confusion), exact `dt_seq [1, 8]`, `valid_mask [1, 8]`, exogenous **`CLIP-512` `intent_vec [1, 512]`** (sampled from 12 canonical intents: `drive_straight`, `turn_left`, `turn_right`, `brake_stop`, `overtake_avoid`, `cruise_highway`, `walk_explore`, `approach_car`, `scan_surroundings`, `interact_unlock`, `combat_evade`, `hold_position` with `50%` dropout), and `nav_hint [1, 2]` (`70%` dropout).
   - **3-Layer Causal Temporal Transformer (`d=256, 4H`)** with FiLM intent modulation (`x * (1 + 0.3*tanh(γ)) + 0.3*β`) and ANE-native additive causal+drop bias.
   - **576-Cell Spatial Cross-Attention over Looming Optical Motion**: Constructs $\mathbf{F}_{\text{spatial}} = \operatorname{Concat}(z_t, (z_t - z_{t-1})m_{t-1}, X_{\text{grid}}, Y_{\text{grid}})$ over `18×32 = 576` cells, queried independently by $q_{\text{act}}(h_t)$ and $q_{\text{risk}}(h_t)$ to cure V2.0's collision blindness.
   - **FP16-Safe Polar Unit-Disk Stick Head**: $\hat{\mathbf{u}} = \frac{\mathbf{d}}{\sqrt{\|\mathbf{d}\|_2^2 + 10^{-3}}}\sigma(s)$ preventing FP16 underflow on ANE.
   - **Zero-Latency Three-Layer Calibrated Confidence (`+1.2K` params, `+0.00 ms` ANE)**:
     1. *Heteroscedastic Action Confidence (`act_conf`)* via stop-gradient Gaussian NLL → correlates with true Test control error at **`r = -0.3294`** (Val up to `-0.4159`).
     2. *Post-Hoc Validation Temperature Scaling* (`T_risk = 2.3667`, `T_btn = 1.10`, `T_stuck = 0.50`) → Val Risk NLL `0.5922 → 0.5170`, Test **`ECE = 0.0961`**.
     3. *World-Model OOD Latent Surprise*: $\text{OOD\_conf}_t = \exp(-2.5 \cdot \text{RMSE}(\hat{z}_t, z_t))$ catching abrupt camera cuts, menus, and unseen transitions instantaneously.

### 2.3 Four-Teacher Distillation & Label Contamination ("污染標籤") Forensics
Dataset: **`97,036` frames** (`38,528` PS5 49 eps stratified `37/6/6` + `30,480` Web Bonus 30 clips + `28,028` 84K public driving `stride=3` with `150`-frame `~5s` embargo), distilled offline on GCP L4 into a `13.42 GiB` permanent cache using minimap-masked `SegFormer-B0`, strictly per-frame $p_2..p_{98}$-normalized `DepthAnythingV2-Large (335M ViT-L)`, 2D-Gaussian `YOLO11n`, and `MobileCLIP-S1`.

**Major Label Contamination & Training Failure Modes Uncovered in Stage 2**:
1. **V2.0 Implicit Risk Leakage**: `V2.0` leaked `risk05[i]` into `intent_vec` and dumped false `risk=0` labels onto the 84K public driving dataset → offline metrics looked artificially high while Golden-50 recall was **`0/11 (0.0%)`** and continuous live collision audit was **`0/271 (0.0%)`**.
2. **Step 3 Ep 01 Double-Amplification Overfitting (`17.5–60×`)**: Combining `3.5–4.0×` event oversampling with `pos_weight = 5–15×` on static cached `z_wm` blew up Val risk loss to **`9.45`** and produced **`1,342`** button false positives on Test (`ep29 FP = 31`). Fixing with `1.8×` gentle sampling, sqrt-capped Focal BCE ($\gamma=1.5, \varepsilon=0.04$), and 3D `z_wm` noise/scale/cutout augmentation slashed `act6_mae` by **`-31.4%`** (`0.1482 → 0.1016`), halved `R2/L2` MAE **`-48.4%`** (`0.1769 → 0.0912`), doubled lane-centering correlation (`0.0841 → 0.1848`), and cut `ep29` button FPs by **`-87.1%`** (`31 → 4`).
3. **Why Overall Performance Still Improved Markedly**: Despite lingering Stage-2 dataset imperfections (missing Cityscapes `Water` class, legacy button noise later caught in V3.1), replacing fragmented stitched pipelines with a single pretrained `ConvNeXt-Femto` backbone + leak-free multi-teacher distillation + strict causal masking delivered a step-function leap across every metric:
   - Test Recon **`23.39 → 51.60 dB`** (`+28.21 dB`; `100%` of `11,029` Val frames `>= 44.26 dB`)
   - Depth vs `335M ViT-L`: **`82.68%` $\delta<1.25$**, `MAE 0.0481`, 16-scene **`27.97 dB`** (`+13.27 dB`)
   - SemSeg **`75.50%`** mIoU (`+17.4%`, Road `82.72%`, Vehicle `69.89%`), ObjDet **`80.93%`** F1 (`+14.7%`), CLIP cosine **`0.8949`**
   - **75% Drop-Frame Stress Test (`k=8 → k=2`)**: Zero degradation (`act6_mae 0.1016 → 0.1010`, `z_next cos = 0.9441` constant!)
   - **Apple M4 Pure-ANE 4-Backend Proof**: `CPU_AND_NE` **`5.16 ms` (`193.8 Hz`, `0%` GPU)** matched `ALL` (`5.14 ms`) within `0.02 ms`, beating `CPU_AND_GPU` (`11.74 ms`, `2.28×` slower + starves VLM) and `CPU_ONLY` (`13.79 ms`, `2.67×` slower); standalone `coremltools` hit **`4.867 ms` P50 (`205.5 FPS`)**. Total GCP L4 training cost for the entire V2.2 campaign: **`~7.35 hours` = USD 8.1**.

### 2.4 The Brutal 2.5-Hour Live PS5 Marathon Wake-Up Call (Dec 23)
Deploying `V2.2-Final` onto real PS5 hardware for 2.5 hours (`203,670` frames, `2.75 GB`) proved hardware endurance (`12.63–12.70 ms` Swift end-to-end, `0%` GPU, zero thermal throttling), yet exposed a catastrophic **offline-vs-online gap**:
- **`0` long-distance road cruises** across 51 segments.
- **Run 1 (`152,509` frames)**: `82.32%` hijacked by misfiring rules—`38.30%` (`58,404` frames) stuck against a dry white `Shade Shack` wall falsely flagged `IN_WATER_SWIM`; `16.58%` (`25,284` frames) frozen in dark parking lots as `CUTSCENE_HOLD`; Ep 29 floored `R2` for `90.1 s` inside an un-hotwired SUV until busted by police; `S0` neural control active only `11.90%` of the time.
- **Run 2A (`23,810` frames)**: JSON metrics claimed `in_vehicle = 25.33%`, but visual frame inspection exposed the character was **swimming in a canal under a top-down camera** (Cityscapes had no `Water` class!).
- **Data Destruction**: The sole recorded `live_hud.mp4` permanently burned black telemetry bars, green YOLO boxes, and pink lines into all `203,670` frames with no `raw.mp4`, rendering `100%` of the marathon unusable for training.
- **Skip-Connection Illusion**: `V2.2`'s `51.60 dB` Recon relied on high-res `s1` skip connections; decoding strictly from `z_wm` yielded only **`24.60 dB`**, starving world-model dynamics of sharp pixel supervision.

---

## Stage 3: Scaling & Hardening `V3.0 → V3.3` + Skill FSM (Dec 23–25, 2026)

### 3.1 `V3.0` — Pixel-Manifold World Model (`8.199M`, `5.445 ms` P50 Pure-ANE)
Source: `PS5AIStudio/docs/GTA6_WorldModel_Master_Research_Paper_V22_to_V30.md`, `V3_RedTeam_Reflection_and_Verification_Roadmap.md`, `v3_trained_coreml_m4_benchmark.json`.

- **Architectural Upgrades**:
  1. **No-Skip `SharedLatentDecoderV3` (`3.576M`, train-only `0.00 ms` ANE)**: Deleted all `s1/h0` skip connections, forcing `z_wm [1, 64, 18, 32] ∈ (-4, 4)` alone to carry `>30 dB` pixel-manifold geometry (`Val-50 33.59 dB`, `2,000-Val 32.41 dB` — **`+8.99 dB`** over V2.2's `24.60 dB`!), plus Option 1A Matryoshka alignment (`z_wm[:, 0:16]`, `0.070M`) and 3-band `cam_pose [1, 3]`.
  2. **Continuous-Time RoPE** (`0.5–16 Hz` CPU-precomputed `cos/sin`, `+0.02 ms` ANE) replacing absolute Fourier `dt` encodings.
  3. **32-Slot Ego-Centric Object Memory Pool** (`0.02 ms` CPU 2D yaw rotation + `<12°` NMS merge + ANE Cross-Attn) → `2.78°` overall / `5.29°` out-of-FOV bearing error.
  4. **3× FiLM Residual Dynamics CNN** trained with frozen decoder pixel-manifold backprop, 2-step AR rollout, Counterfactual Action-Sensitivity Margin Loss, and DAgger-AWR (`4.0×` `tri_suppress`, `3.0×` `anti_climb`) over **`125,403` unified frames** (adding `28,367` newly audited 50fps human demo frames with ADE20K `Water`).
- **Apple M4 Pure-ANE**: `VisionV3` (`5.461M`, `3.376 ms`) + `WorldModelV3` (`2.738M`, `2.069 ms`) = **`5.445 ms` P50 (`183.7 FPS`, `0%` Metal GPU)**; all bounded heads passed `< 0.005` FP16 parity on 32 real Val samples (`act_cont = 0.00068`).
- **3-Regime Physics Benchmark (`N=300` each)**: Active Moving **`+1.202 dB`** vs Copy-Last (`CF 100%`), Zero-Input Inertia **`+0.900 dB`**, Input-Blocked Stationary `28.584 dB` (but `stuck_prob = 5.44%` — proving neural stuck detection cannot replace Swift K2/K3 kill switches!).
- **Honest Red-Team Failures Identified**:
  1. Hard-50 Depth dropped to `62.89% δ<1.25 / MAE 0.0879` (capacity trade-off of `5.46M ConvNeXt-Femto` carrying no-skip `33.59 dB` RGB + 3D Depth).
  2. **97K Cityscapes `Water=0` Poisoning** dragged `Water IoU` down from Warm Ep02 `0.3576` to Final `0.2391` / Val-50 `0.1201`.
  3. **Stage 0 `cam_pose` Sign-Inversion Bug**: `argmax(|grad|)` fallback labeled top-down pickup roofs as `GT pitch = +0.95` (sky!), causing Proof 3 `TD F1 = 0.000` (yet `WorldModelV3` still learned `100%` correct `RY` camera-leveling direction from temporal `z_seq`!).
  4. **Stage 2 Risk Overfitting**: `val_risk_loss` exploded from `0.2161` (Ep 01) to `0.7413` (Ep 14), capping `val_risk_auroc` at `0.6659` (`temp_risk = 3.5667`).
  5. **32-Slot `slot[15]` Shortcut + Open-Loop Yaw Drift**: `Hit AUROC = 1.000` proved routing on CPU-supplied `slot[15]`, not visual Matryoshka matching or drift-free closed-loop search.

### 3.2 `V3.1` — Data-Centric 125K Forensic Cleaning & Sigmoid TTC Risk (`4.423 ms` P50 / `226.1 FPS`)
Source: `PS5AIStudio/docs/GTA6_V31_DataCentric_Downstream_Paper_and_Log.md` & `v31_trained_coreml_m4_benchmark.json`.

Before spending another dollar on GCP, a **`$0.00` local forensic audit** of all `125,403` frames across 4 domains uncovered **9 severe label-poisoning bugs (`RT-01..RT-09`)**:
- **`RT-01`**: `ep=46 (0802)` leaked old AI shadow predictions into human `act16`, injecting **`3,346` fake `dpad_right`** (`97.4%` of the entire 97K dataset!) and **`534` fake `triangle`** (teaching the policy to jump out of moving cars!). Rebuilt to `0.000000` max diff.
- **`RT-02`**: All 18 PS5 clips used synthetic `frameIndex * 0.02` (`50 Hz`) timestamps while macOS `monotonicNs` proved true capture rate was **`28.59–29.00 FPS`** (`1.73–1.78×` distortion warping RoPE `dt` and yaw integration!).
- **`RT-03`**: Val `ep=48` had mirrored buttons (`r1==l1`, `dpad_up==dpad_left`); `ep=44/46` mapped `L3 → dpad_up`.
- **`RT-04`**: Public 84K `ep=79/80` split across Train/Val/Test with only **`0.10 s`** gap (directly leaking 8-frame Stage 2 windows!). Split into 6 disjoint IDs with **`10.70 s`** embargo.
- **`RT-05`**: Masked `4,325`–`4,525` frozen/corrupt/embargo frames (`ep=46` had `21.56%` frozen frames!) and zeroed `15,313` 84K micro-drift steering frames.
- **Human-AI Arbitration**: Local M4 `Qwen2.5-VL-3B-6bit` (`1.125 s/f = 0.89 FPS`) achieved `92.6%` (`25/27`) on scene state (catching 8/15 rule bugs on disputed frames) but only `55.6%` on QTEs (hallucinating `triangle` on `11/25` frames), proving 3B VLMs must act as **dispute tie-breakers**, never blind auto-labelers. Vic resolved **`34/34`** human verdicts via a local review UI (`:8790`), passing **12/12 Red-Team Verification Gates**.
- **Physics-Grounded Soft Risk (`Sigmoid Speed × Depth × Control + Impact-Anchored Steep Sigmoid TTC`)**: Locked `132` exact physical impact frames (`== 1.000`) with a `2.0 s` backward steep Sigmoid (`k=5.5, mid=0.90s`) and deleted Stage 2's destructive `R2/L2` target overwrite. Achieved **`10.9×`** calm-vs-hard-steer (`p50 0.043 vs 0.469`) and **`10.6×`** calm-vs-hard-brake (`0.043 vs 0.455`) separation.
- **Frozen-Backbone Downstream Training (`~1h 58m` on 1× L4, Stage 1-B `8.8 min`)**: Zero drift (`Δ = 0.000`) on `32.47 dB` Vision Stage-A; Stage 1-B jumped `on_foot F1 +28.16%` (`0.4895 → 0.7711`), `state13 F1 +9.40%`, `qte macro F1 +11.12%`, `gps_mae -13.8%`. On Apple M4 Pure-ANE, `V3.1` ran at **`4.423 ms` P50 (`226.1 FPS`, `0%` GPU)** and crushed `V3.0` on 100% unseen Val `ep=48`: **`LX -29.8%` (`0.1328→0.0932`), `R2 -42.8%` (`0.2314→0.1323`), `L2 -28.6%` (`0.0430→0.0307`)**, `calm_p50` noise cut **`5.5×`** (`0.4209→0.0764`), `steer/calm` flipped from inverted `0.80× → 5.01×`, and `ep5016` T-Bone crash hit `AUC_hard 0.9998 / impact_max 0.9907`.
- **Remaining Gap**: On unseen `ep=48`, Tier-2 impact peaks reached only **`0.3267` (`0/2 >= 0.75`)** (`AUC_hard 0.3611`) — proving visual features alone memorize training crash textures rather than generalizing physical TTC!

### 3.3 `V3.2-proto` & `V3.2-MH` — Depth-to-Risk, `ego_speed`, Multi-Horizon `+1/+5/+10` & The MSE Blur Paradox
Source: `PS5AIStudio/docs/GTA6_V32_DepthRisk_Speed_Ablation_Report.md`.

- Added continuous-time `z_vel`, student upper-hood 3-band `depth_cue [1, 6]` (`[uL, uC, uR, duL/dt, duC/dt, duR/dt]` directly from frozen `vision_v31_best.pt`, zero teacher-student gap), decoupled `ego_speed [1, 2]` (`Corr = 0.967` vs optical flow speed), deterministic full-positive validation (`53/53` crash + `267/267` buttons), and **train-only Multi-Horizon (`+1f / +5f / +10f`) dynamics** (`0.00 ms` extra ANE, `2.723M` WM, **`1.581 ms` P50 ANE**).
- **Three Landmark Discoveries Leading to Honest Early-Stop at Ep 06**:
  1. **`16:1` Visual Drowning Effect (`V3.2-proto`)**: At Ep 01 (before visual overfit), `depth_cue` drove unseen 53/53 crash `AUC_hard` straight to **`0.833`** (`T2p50 = 0.599`)! By Ep 02–03, `512D` visual features overwhelmed `32D` `depth_cue`, pulling `AUC_hard` down to `0.523–0.572`.
  2. **The MSE Blur Paradox (`V3.2-MH` Ep 04)**: On `+5f/+10f` long horizons (`0.7–1.0 s`), `V3.2-MH` appeared to beat `Copy-Last` (`12.53 vs 11.37 dB` on Row #8; `13.12 vs 12.10 dB` on Row #1), until pixel verification revealed **`Dumb-Blur(x_t) = 12.63 / 13.46 dB`** and **`Flat-Mean gray = 13.97 / 14.78 dB`** beat `Copy-Last` even harder! Mathematically, when $\text{Cov}(\hat{y}, y) \approx 0$, minimizing MSE rewards variance collapse (blurring toward gray) over predicting motion.
  3. **Ep 05 `hard_edge` Overfit Collapse**: With only `414` frames (`~15` clips) of Tier-2 crashes in `101K` Train, doubling `hard_edge` sampling to `31–34%` + `tier2_risk_w=10.0` at Ep 05 caused even a compressed `64D` visual risk branch to emit `-4.2` negative logits on unseen crash textures, collapsing `T2p50` from `0.194 → 0.015`. The team immediately early-stopped V3.2-MH and terminated the VM to save GPU budget.

### 3.4 `V3.3` — Explicit Optical Flow-Warp (`F.grid_sample`) & 11D Exogenous Pure-Physics Risk (`5.445 ms` P50)
Source: `PS5AIStudio/docs/GTA6_V33_FlowWarp_PhysRisk_Paper_and_Log.md`, `v33_trained_coreml_m4_benchmark.json`, `v33_qa_ab_report.json`.

- **Explicit Flow-Warp Dynamics (`+1f / +5f / +10f`)**: Predicts 2D backward optical flow `flow_2d [B, 2, 18, 32]` and warps `z_now` via CoreML-native `F.grid_sample(z_now, base_grid + flow_2d) + 0.35*tanh(warp_res)`, supervised by OpenCV `DISOpticalFlow` (`117,732 / 107,557 / 99,141` valid flows) + sharp `L1 + MSGrad` photometric loss.
- **Red-Team Ep 03 Catch — The Coasting-Crash Shortcut Trap (`v33_run1 → v33_run2`)**: `v33_run1` used a 17D physics risk head including `a_last[6]`. Red-Team discovered **`90.1%` (`373/414`) of Train crashes involved active steering/braking**, whereas **`100.0%` (`53/53`) of unseen Val `ep=48` crashes were hands-off coasting (`LX=LY=R2=L2=0`)**! Including `a_last[6]` taught the model "no steering = safe", crashing `AUC_hard` from `0.550 → 0.292`. Removing `a_last[6]` created the **11D Pure-Exogenous Physics Risk Head** (`[depth_cue(6), ego_speed(2), flow_div_3band(3)]` → `17→48→24→1` → `11→48→24→1`, mathematically `d(risk)/d(z_seq) == None` and `d(risk)/d(a_hist) == None`) paired with flat sampling (`hard_edge = 5/32`, `tier2_risk_w = 4.0`) and shifting primary counterfactual flow margin loss from `+1f (33 ms)` to **`+5f (~170 ms)`**.
- **Verified `v33_run2` Results (`8.242M` total, `5.445 ms` P50 / `183.7 FPS` Pure-ANE, live Swift `4.745 ms` P50, all 12 outputs `< 0.0034` FP16 MAE)**:
  - **Unseen `ep=48` Exogenous Risk**: **`AUC_hard = 0.7226`** (**`+0.3615`** over V3.1!), `impact_max = 0.4854`, `TriLeak = 0.000%`, `L2 MAE = 0.0143`.
  - **`ep=5016` T-Bone Crash**: **`AUC_hard = 0.9733`** with **zero visual texture inputs**, `impact_max = 0.7593 (1/1 PASS)`, `ego_speed` drops cleanly from `~0.40 → ~0.05` on impact.
  - **Unseen `ep5017` & `ep5010` Control**: New all-time lows (`ep5017 LX 0.1765 / R2 0.0980 / L2 0.0353`; `ep5010 LX 0.1503 / R2 0.1635 / L2 0.0366`; `Val ActMAE` lowest `0.0445`, `BtnAP` `0.840`).
  - **Model-Based RL Physics Gates (`N=100` strictly moving unseen Val frames)**:
    - **Gate C (Convergent Multi-Horizon `T*-10 / T*-5 / T*-1 → T*`) — `PASS`**: Beat **BOTH** `Copy-Last` and `Dumb-Blur` at all three horizons (`+1f`: Warp SSIM **`0.7593`** > Copy `0.7149` > Blur `0.5322`, `EPE 0.938 px`, `Cos 0.7857`; `+5f`: **`0.5631`** > `0.5400` > `0.5012`; `+10f`: **`0.4903`** > `0.4721` > `0.4839`).
    - **Gate B (`1× / 2× / 4×` Skip-Frame Flow Scaling) — `100.0% PASS`**: Strict monotonicity `||f(1x)|| < ||f(2x)|| < ||f(4x)||` (`1.324 < 1.507 < 1.755 px`) and `R2 > L2` acceleration curvature (`1.305 > 1.294`) both **`100.0%`**.
    - **Gate A (Counterfactual Opposite Actions) — `HONEST SPLIT`**: `R2=1` vs `L2=1` radial looming divergence passed **`97.0%` (`+1f`) / `100.0%` (`+5f`)**; however, under frozen visual history, opposite steering `LX=-1` vs `LX=+1` shifted `+5f` flow by only **`0.236 px`** (vs `2.435 px` real DIS GT, `0.0%` sign-flip pass) because `~95%` of `flow_2d` was still dominated by visual inertia `[z_now, z_vel, h_now]`. This directly motivated **V4.0's Homogeneous Zero-at-Zero Action-Causal Flow Decomposition**.

### 3.5 Minimal Core v0.1, Skill FSM (`SF`), Guard FSM (`GF K2–K6`) & Minimap-3D Sync
Sources: `config/fsm/fsm_call_graph.json`, `config/fsm/static_guards.js`, `MINIMAP_3D_SYNC_REPORT.md`, `V3_HANDOFF_WORKLOG_20261224.md`, commits `746a93d`..`dd9ac30`.

- **Codebase Radical Slimming (Dec 24, `d7d9c99`)**: Purged legacy Tier 1+2 CV/BEV/Cloud Gemini engines to Google Drive, cutting Swift from **`83 files / 95,368 lines` → `24 files / 24,711 lines` (`-74.1%`)** and introducing a **JavaScriptCore hot-reloadable Minimal Core v0.1 FSM** (`POST /api/v3/fsm/load`, zero Xcode recompilation!).
- **Call Graph Topology (`config/fsm/fsm_call_graph.json`)**: **`24` nodes**, **`17` Skill FSMs (SF)**, **`5` Guard FSMs (GF K2–K6)**, **`9` K6 Stage Action Masks**, **`60` edges** (`14` Call, `14` Return, `4` Loop, `17` SF→GF, `5` GF→SF):
  - **Orchestrators**: `main_loop` (continuous `while(true)`) → `steal_and_sell_car` (4-stage mission orchestrator).
  - **Domain & Atomic Micro-Skills**: `lock_and_approach_target` (3-phase visual servo approach), `steal_car`, `qte_lockpick` (6-step `(R)` hot-red sweet-spot sweep & `1.35s` hold with sunlit white-roof fix), `qte_mash_square` (break-window), `switch_seat` (CPU CV `換座位 ◀/▶`), `k3_hotwire` (circle-mash + `(R)` ignition sweep), `set_paynspray_waypoint` (zero-VLM pause-map macro), `navigate_menu_atlas` (order-independent visual icon/text menu navigator), `opt_a_toggle_shield` / `opt_a_driving_shield` (3-in-1 Corridor Driving SF fusing `corridorDepth9 × corridorRoad9 × minimapNavSteer` + `egoSpeed` shields + bumper unstuck), `sell_car_menu`, `evade_police_sf`, `swim_to_shore_sf`, plus 3 automated system-ID packs (`sysid_pack_{a,b,c}`).
  - **5 Hard Safety Guards (GF K2–K6)** in `static_guards.js`:
    - `K2` (30s continuous zero motion E-Stop), `K3` (8s in-vehicle full-throttle zero-speed → trigger hotwire), `K4` (30s water-stuck E-Stop), `K5` (30s non-moving single-state dwell cap), and **`K6` Per-Stage Hard Action Masks** (60Hz whitelist stripping illegal axes/buttons per active stage: e.g., `driving` strictly allows ONLY `["lx", "r2", "l2"]` with **`[]` buttons** → mathematically guarantees `TriLeak = 0.00%`; `qte_lockpick` allows ONLY `["rx", "ry"]`; `switch_seat` allows ONLY `["dpad_left", "dpad_right"]`; `on_foot` caps `rx ∈ [-0.45, +0.45]`).
- **Minimap ↔ 3D Synchronization Study (`MINIMAP_3D_SYNC_REPORT.md`)**:
  - Calibrated **Mint-Cyan Player Waypoint GPS (`設定目的地`)** (`G>170, B>150, G-R>55, B-R>55, B-G<42`, tightened ROI `y0 = 0.758` to exclude top-right turn-arrow icon) achieving **`98.3%–100%`** detection (`0.0%` false positive vs `8.07%` neural `hasGpsAux` recall).
  - Fixed **`±120°` chevron player-arrow aliasing** using complex 3rd moments `z³` + notch luminance (`< 0.02 ms`).
  - Quantified **Temporal Phase Lag**: DualSense → 3D optical flow yaw = **`+87.97 ms`** (`r = 0.9308`, median `+135.0 ms`); DualSense → Minimap rotation (dynamic transient) = **`+243.21 ms`** (`+235.6 ms` spring-damper lag behind 3D view; `-8.2 ms` steady-state) → **never differentiate minimap angle!**
  - Quantified **Intersection Lookahead Lead Time**: Minimap turns lead 3D side-road openings by median **`0.40 s`** (mean `1.97 s`, P90 `5.77 s`), creating a **`57.24%`** premature wall-steer risk without 3D corridor gating → led to the 4-regime `minimap3dSyncScore ∈ [0, 1]` (`IN_SYNC`, `TURN_PRELOAD`, `DESYNC`, `NO_GPS`).

---

## Stage 4: Objective-Function-First Scoring, 12Hr Sprint & V4.0 Data Engine (Dec 25, 2026)

### 4.1 Why We Paused Model Iterations: The Hybrid Tug-of-War & `17:26` Pillar-Pin Incident
Source: `GTA6_V33_FlowWarp_PhysRisk_Paper_and_Log.md` (§6), `SWARM_OBJECTIVE_FUNCTION.md`, commit `dd9ac30`.

Live PS5 closed-loop testing on Dec 25 proved that blending V3.3 neural `act_cont` (`takeoverActConf = 0.80`) with Skill FSM caused catastrophic **Hybrid Policy Tug-of-War**:
- Whenever `ActC >= 80%`, neural `mlAct` took over and frequently emitted `R2 = 2%` stalls, phantom `L2` brakes, or low-speed oscillations, while Swift simultaneously fired `LOW_CONF_CAUTION` slowdowns.
- **Smoking-Gun Incident (`2026-12-25 17:26`, `CORKED WINES` dark van, 484 ft from Pay 'n' Spray)**: Under a dark overpass, `VisionV31` flickered `s1State = "on_foot"`, kicking control back to walking (where K6 zeroed `R2/L2`), while **oncoming traffic optical flow spoofed V3.3's `egoSpeed = 0.29`** (`> 0.05` stuck threshold), completely disabling reverse unstuck!
- **Strategic Architectural Lock (Dec 25 17:30)**:
  1. **100% SF + GF K6 Takeover** (`takeoverActConf = 1.01, takeoverOodConf = 1.01`): V3.3 strictly demoted to **(a) 60Hz pure sensor** (`depth`, `semSeg`, `PhysRisk11`, `egoSpeed`) + **(b) background Shadow evaluator** harvesting `mlAct vs sfAct` DPO/DAgger pairs.
  2. Added **Causal Vehicle Latch** (immune to dark-car `on_foot` flicker) and **Zero-Momentum Wall Reverse** (`cmdR2 >= 0.18 && motion < 0.35` for `>= 1.5s`, immune to oncoming traffic `egoSpeed` spoofing).
  3. **Single-PS5 Exclusive Lease Queue (`ps5_lease_broker.py`)** + offline parallel QA/harvesting + strict `4.0 GB` SSD temp cap (after an uncapped script wrote `19 GB` temp files at `377%` CPU).

### 4.2 Swarm 15-Minute Objective Function ($S_{15}$) & 1 Hz Live Vitality Sparkline ($V(t)$)
To stop both humans and AI agents from drifting into dead loops without noticing, Vic designed—and the Swarm formalized in `SWARM_OBJECTIVE_FUNCTION.md`—an objective-first measurement layer:

1. **15-Minute Swarm Objective Score ($S_{15}$)**:
   $$S_{15} = \max(0,\, 5 - T_{\text{dead}}) \times \left[ U_{\text{eff}} \cdot \sum_k W_k \left(\frac{3.0}{\max(T_k, 0.5)}\right)^2 + 150\sqrt{B_{\text{found}} \cdot B_{\text{fixed}}}\cdot \rho_{\text{proof}} \right] \cdot M_{\text{combo}} \cdot M_{\text{novelty}} \cdot M_{\text{sys}} - 400 \cdot \max(0,\, T_{\text{dead}} - 5)^2$$
   - **Anti-Reward-Hacking Split**: Splitting `(5 - T_dead)` at `0` prevents negative survival multipliers from inverting positive milestone incentives when $T_{\text{dead}} > 5\text{ min}$; `0` dead minutes earns a **`5×` survival crit**, while `> 5` dead minutes triggers quadratic bleed (`-400 (T_dead - 5)²`).
   - **Milestones ($W_k$)**: Steal car `+150`, Ignite/Switch seat `+200`, Set Pay 'n' Spray GPS `+400`, `+50` per `100 ft` GPS closed, Verified `0%-HUD` V4 clip `+800`, End-to-End Car Sold **`+3,000`**.
   - **Proof Lock ($\rho_{\text{proof}}$)**: Bug fixes score `× 0` without Before-failure clip + After-fix clip + passing unit test.
   - **Multipliers & Red Cards**: Streak `M_combo = 1 + 0.25*streak`, Scarcity `M_novelty` (`3.0×` for scarce near-miss/sell events, $1/\sqrt{N}$ decay for boring straight roads), Hygiene `M_sys = 0.5×` if CPU `> 200%` or temp disk `> 4.0 GB`. Touching forbidden user saves (`Slot 1` or `Slots 7–13`) or poisoning HUD = instant $-\infty$ halt.
2. **1 Hz CPU-Style Live Vitality Sparkline ($V(t) \in [0, 100]$)** (`V3LiveVitalityScoreTracker.swift`, `<0.05 ms` CPU, `0%` GPU):
   - Instantaneous target $r(t) = \operatorname{clip}(S_{\text{progress}}[0..60] + S_{\text{safety}}[0..25] + S_{\text{stage}}[0..15] - P_{\text{stall}}[0..100] + B_{\text{survival}}[+20],\, 0,\, 100)$, smoothed via light EMA $V(t) = 0.65\,V(t-1) + 0.35\,r(t)$ over a 60-second ring buffer with 10s slope `V(t) - V(t-10)`.
   - Triggers `survivalRecommended` if $V(t) < 40$ or $\text{slope}_{10\text{s}} < -12$; `scoreDropAlert` after `15` consecutive seconds `< 30`; hard red-card events (`Busted`, `Wasted`, `TriLeak`) slam $V(t) \le 5$.
3. **Active Survival SF Inversion**: Every $T_{\text{dead}}$ hazard (`wall_pin`, `switch_seat`, `k3_hotwire`, `menu_escape`, `evade_police_sf`, `swim_to_shore_sf`) both protects live $S_{15}$ AND harvests scarce **Recovery DAgger** episodes that smooth human demos lack.

### 4.3 12-Hour Sprint Telemetry: Epochs 01–12 Empirical Progression
Source: `PS5AIStudio/world_model/v3_live_audit/epoch_scoreboard_history.json` & `v40_sprint_dataset/sprint_dataset_manifest.json` (`10 min` live run + `5 min` F1 pit-stop review/hotfix cadence, starting `2026-12-25 19:00 UTC+8`, Epoch 13 live at archive snapshot):

| Epoch | Window (UTC+8) | Final $S$ | Peak $S$ | $T_{\text{dead}}$ (m) | $U_{\text{eff}}$ | Steals / GPS / Surv / Sells | Clips (Gold / Evid / Waste) | Clean Sec / DeadWall Sec | Primary Failure Mode (`deadBreakdownSec`) |
|---:|---|---:|---:|---:|---:|---|---|---|----|
| **01** | `19:00–19:10` | `37,098.09` | `121,689.94` | `1.533` | `48.5%` | `10 / 5 / 5 / 0` | `10` (`1 / 2 / 7`) | `20.1s / 80.3s` | Stationary Stall (`82s`), Wall Pin (`10s`) |
| **02** | `19:15–19:25` | `6,996.67` | `6,996.67` | `0.684` | `45.3%` | `1 / 1 / 2 / 0` | `8` (`1 / 1 / 6`) | `35.1s / 378.8s` | Unintended Pause (`33s`), Wall Pin (`8s`) |
| **03** | `19:30–19:40` | `8,134.88` | `8,615.00` | `0.367` | `76.2%` | `1 / 1 / 0 / 0` | `7` (`0 / 1 / 6`) | `0.0s / 599.7s` | Stationary Stall (`22s`); passing traffic false-ring abort |
| **04** | `19:45–19:55` | `10,865.78` | `12,191.69` | `1.117` | `70.2%` | `2 / 3 / 1 / 0` | `10` (`2 / 1 / 7`) | `63.0s / 182.2s` | Unintended Pause (`33s`), Stationary Stall (`26s`) |
| **05** | `20:00–20:10` | `12,167.09` | `12,167.09` | `0.483` | **`88.8%`** | `3 / 4 / 0 / 0` | `9` (`0 / 1 / 8`) | `0.0s / 575.7s` | Stationary Stall (`17s`); balcony railing corner trap |
| **06** | `20:15–20:25` | `4,215.89` | `4,310.08` | `1.267` | `61.5%` | `1 / 0 / 1 / 0` | `7` (`1 / 1 / 5`) | **`89.1s`** / `353.9s` | Wall/Pillar Pin (`65s`); 1-star police parking-booth bust |
| **07** | `20:30–20:40` | `4,535.34` | `4,535.34` | `2.001` | `60.3%` | `1 / 1 / 2 / 0` | `8` (`2 / 1 / 6`) | `81.1s / 197.8s` | Stationary Stall (`75s`), Wall Pin (`45s`); lockpick pitchdown loop |
| **08** | `20:45–20:55` | `-18.78` | `5,066.73` | `5.217` | `46.5%` | `2 / 1 / 2 / 0` | `8` (`2 / 1 / 5`) | `71.1s / 204.9s` | Unintended Pause (`174s`), Busted (`91s`), Water (`38s`) |
| **09** | `21:00–21:10` | `-920.54` | `131.54` | `6.517` | `4.0%` | `0 / 0 / 0 / 0` | `7` (`0 / 1 / 4`) | `0.0s / 365.0s` | Water (`365s`) — Slot 2 canal drop seawall swim trap |
| **10** | `21:15–21:25` | `3,315.32` | `4,685.66` | `2.750` | `47.5%` | `1 / 1 / 2 / 0` | `7` (`2 / 1 / 4`) | `61.9s / 88.8s` | Stationary Stall (`106s`), Unintended Pause (`40s`); Ryder yellow-roof R-ring |
| **11** | `21:30–21:40` | `1,745.84` | `2,199.21` | `2.750` | `46.5%` | `0 / 0 / 2 / 0` | `7` (`1 / 1 / 5`) | `34.3s / 443.1s` | Stationary Stall (`128s`), Water (`32s`); hotel glass alcove trap |
| **12** | `21:45–21:55` | `4,903.86` | `6,076.33` | `1.617` | `51.1%` | `2 / 0 / 2 / 0` | `7` (`2 / 1 / 4`) | `68.1s` / **`0.0s`** | Wall/Pillar Pin (`33s`), Unintended Pause (`28s`); **`0.0s` dead-wall marathons!** |
| **Total** | **12 Epochs** | — | — | — | — | **`24 / 17 / 19 / 0`** | **`94` curated (`95` recorded; `14 / 13 / 67`)** | **`523.6s / 3,105.1s`** | **`TriLeak = 0.0s` across ALL 12 epochs!** **`100.0%` Gold 0%-HUD**, `27` Drive-verified, `22` local evicted to protect SSD (`51.5 GB` free) |

### 4.4 60Hz Clip Recording, Forensic Video Audit & V4.0 Data Engine
- **4-Tier Video Forensic Audit** (`VIDEO_DATASET_VALUE_REPORT.md`, `459` total / `295` unique MP4s):
  - Caught **`34` fake-30FPS slideshows** (`1.0–4.0` true unique FPS due to old `@MainActor` throttling + `ffmpeg -r 30` frame duplication) — barred from optical-flow training (`TIER_C`).
  - Upgraded to non-blocking native **60Hz clip recorder** (`POST /api/v3/clip/record {"fps": 60}` achieving `50.0+` decoded frames/s). Pixel odd/even auditing proved PS5 GTA VI was running in **30 FPS Fidelity Mode** (every 2nd 60Hz packet is a new 3D render → `21–30` unique FPS, classifying all clean clips as **`TIER_B_SILVER_30FPS_USABLE` (`28` unique clips / `7,378` unique frames)**, `TIER_A = 0` until PS5 is switched to 60 FPS Performance Mode, `TIER_C = 262`, `TIER_D = 5` quarantined HUD/anti-theft Pfister EV hijacks).
- **Automated Tagging & DAgger Harvesting (`harvest_v34_training_data.py`, `v34_harvest_manifest.json`)**:
  - Zero-HUD enforced (`100%`), `>10s` dead-wall marathons auto-rejected, game-script hijack blacklists enforced (`training_exclude_clips.json`).
  - Live preview harvest counts already extracted: `k6_contrastive_dpo = 1,691` (`187` spans: `688` blocked `rx` spins, `640` illegal `ly`, `136` phantom `L2`, `70` opposite-steer overrides, `56` emergency brake vs neural throttle), `corridor_dagger_distill = 1,458` (`12` spans / `90.1s`), `pre_crash_and_stuck_10s = 3,256` (`19` spans: `12` crash cuts, `5` stuck-rev, `2` upper-hood brakes), `ego_speed_zero_calibration = 227` (`13` spans proving `0.1727` P50 / `0.2008` mean stationary bias!), `hierarchical_skill_transitions = 3,577` (`85` episodes, `59` verified returns, `248` `stage_done=1` frames), and `auto_sysid_counterfactual_packs = 17` episodes (`12` Pack A, `3` Pack B, `2` Pack C; `4,716` `policyWeight=0` open-loop flow frames + `4,317` `policyWeight=1` frames + `185` zero-speed anchors).
- **V4.0 Packed Shards (`pack_v40_summary.json`)**: `21` episodes / **`8,969` frames** (`7,731` train / `1,238` val) packed into `frames_288x512_rgb.u8` (**`3.9676 GB`** obeying `4.0 GB` hard cap) + `v40_meta.npz` (`4,684` active policy, `4,285` open-loop `pw=0`, `441` K6 contrastive negatives, `128` zero-speed anchors, `1,432` hard risk positives, `6,279` labeled 12-SF skills, `47` verified `stage_done` positives) and byte-verified archived to Google Drive.
- **Latest Human DualSense Demo**: `<local-datasets>/PS5AIStudio_Datasets/20261225_170626_GTA6示範_1706_開車` (`2,262` frames @ 30 FPS, `45.24 s`, `1,933` human intervention frames).

---

## Stage 5: To-Do / V4.0 Concrete Roadmap & Open Blockers

Sources: `models_v40.py`, `gcp_v40_step2_world_model.py`, `V34_NEXT_GEN_TRAINING_DATA_BLUEPRINT.md`, `V3_RedTeam_Reflection_and_Verification_Roadmap.md`, `VIDEO_DATASET_VALUE_REPORT.md`, `epoch_scoreboard_history.json`.

### 5.1 V4.0 Architecture Upgrades (Already Designed & Isolated in `models_v40.py` + `gcp_v40_step2_world_model.py`)
1. **Homogeneous Zero-at-Zero Action-Causal Optical Flow Decomposition** (Directly solves V3.3 Gate A `0.236 px` lateral inertia shortcut!):
   $$\text{flow}_k = \text{flow}_{\text{inertia}}(h_{\text{now}}, z_{\text{now}}, z_{\text{vel}}, \Delta t_k) + \Delta\text{flow}_{\text{action}}\big(\operatorname{sg}(z_{\text{now}}), a_{\text{exec}}, \operatorname{sg}(v_{\text{ego}}), \Delta t_k\big)$$
   - `flow_inertia` never sees `a_exec` ($\partial \text{flow}_{\text{inertia}} / \partial a_{\text{exec}} \equiv 0$).
   - `delta_flow_action` uses bias-free multiplicative homogeneous gating over `K = 8` learned kinematic spatial basis fields so $a_{\text{exec}} = 0 \Rightarrow \Delta\text{flow}_{\text{action}} \equiv 0.0$ exactly (`< 1e-7` FP32, exact `0.0` FP16/ANE) while preserving non-zero Jacobian at `0`, supervised with horizontal-flip symmetry `L_cf_sym` + `2×` mirror residual flow.
2. **`H = 4` Continuous Action Chunking (`act_chunk [B, 4, 6]`)**: Multi-step polar unit-disk sticks + triggers for smooth temporal ensembling (`act_cont = act_chunk[:, 0, :]` preserves 100% V3.3 drop-in CoreML compatibility).
3. **`12-SF Skill Router` (`skill_logits [B, 12]`) + Calibrated `stage_done_prob`**: 1-to-1 aligned with the 12 canonical live Minimal-FSM skills (`SKILL_NAMES_12`) plus temperature-calibrated subgoal completion.
4. **Two-Phase Decoupled Training Schedule (`< 3.1M` WM params, Pure-ANE)**:
   - **Phase A (Ep 1–5)**: Pure Physics & Causal Dynamics (`flow_inertia + delta_flow_action + ego_speed` with stationary `L_zero_spd` + `11D PhysRisk` + exogenous `temporal`), **zero imitation policy gradient interference**.
   - **Phase B (Ep 6–14)**: Strictly freezes peak Phase-A Physics/Risk/Inertia/Temporal in `.eval()` (**`0.000000` drift!**), converging `ctrl_adapter`, `H=4` `act_chunk` (respecting `policyWeight=0` on weave packs), `K6 Action-DPO` margin loss, `BtnAP`, `32-Slot Memory`, `12-SF Skill Router`, and `delta_flow_action`.
5. **Vision V3.1/V4.0 Companion Upgrades (from Red-Team Roadmap)**: Re-run ADE20K SegFormer-B2 on the legacy 97K cache (`~15 min` L4) to cure `Water IoU` poisoning, fix Stage 0 `cam_pose` sign inversion, and optionally use the `+1.55 ms` M4 ANE headroom to upgrade `ConvNeXt-Femto (5.46M)` → `ConvNeXt-Pico (~9M)` for `>= 86%` 3D Depth.

### 5.2 Concrete Data Targets & Evaluation Exit Criteria
- **Target Dataset Expansion (`+60,000` frames → `~182K–185K` total)**: `12,000` `k6_contrastive_dpo`, `18,000` `corridor_dagger_distill`, `10,000` `pre_crash_and_stuck_10s`, `4,000` `ego_speed_zero_calibration`, `6,000` `hierarchical_skill_transitions`, `10,000` `auto_sysid_counterfactual_packs` (`Pack A/B/C` + `2×` mirror).
- **V4.0 Quantitative Exit Criteria**:
  - Apple M4 Pure-ANE CoreML FP16 total P50 **`< 6.0 ms`** (`0%` Metal GPU), all bounded heads `< 0.005` FP16 MAE.
  - **Gate A**: Frozen-history `LX=-1` vs `LX=+1` `+5f` flow divergence **`> 1.5 px`** with opposite-sign pass + `< 1e-7` zero-at-zero invariant.
  - **11D PhysRisk**: Unseen `ep=48` `AUC_hard >= 0.85` (zero Phase B drift).
  - **Zero-Speed Calibration**: Stationary `ego_speed` P50 bias reduced from `0.17–0.21` to **`< 0.03`**.
  - **Skill & Safety**: `stage_done_prob F1 >= 0.88`, `TriLeak = 0.00%`, JS SF takeover rate reduced `> 50%` (Shield Retirement KPI).
  - **End-to-End Live Mission**: Repeatable Pay 'n' Spray car sales (`>= 1` verified clean sell/epoch, routing across multiple shops as sold-out shops enter cooldown).

### 5.3 Open Blockers (Honestly Documented as of Dec 25, 22:00 UTC+8)
1. **Zero End-to-End Car Sales Captured (`sells = 0` in Ep 01–12)**: Carjacking (`24` steals), GPS locking (`17` locks), and survival recoveries (`19`) work repeatedly, but reaching the garage bay and executing `sell_car_menu` without police busts, stationary stalls, or unintended pauses remains unclosed.
2. **PS5 GTA VI in 30 FPS Fidelity Mode (`TIER_A = 0`)**: Until the PS5 game setting is toggled to **60 FPS Performance Mode**, even the 60Hz clip recorder captures `21–30` unique FPS (`TIER_B`), capping 60Hz optical-flow fidelity.
3. **Top Live Dead-Time Sinks in Sprint**: `stationary_stall` (`504 s` across 12 epochs, e.g. yellow-roof Ryder `(R)` ring stall, hotel glass alcove trap), `water` (`467 s`, especially Ep 09 Slot-2 seawall canal drop `365 s`), `unintended_pause` (`343 s`), `wall_pin` (`173 s`), and `busted_wasted` (`91 s` in Ep 08 + Ep 12 1-star chase).
4. **Multi-Shop Pay 'n' Spray Cooldown**: As Vic noted on Dec 25 (`13:59 UTC`), each Pay 'n' Spray enters a processing cooldown after buying a car, requiring dynamic selection of progressively farther shops rather than hardcoding the nearest location.

---

## Section 6: Human–AI Collaboration Chronicle & Critical Turning Points

Excavated from git histories (`PS5GeminiAgent` + `PS5AIStudio`) and redacted user messages across the 6 GTA/PS5 project transcripts (`c13a782e`, `352975d0`, `f897e6b0`, `7ae9a3c3`, `6b0aeb08`, `2e6f13b3`; Dec 16–25, 2026).

### 6.1 Where Vic's Human Intuition Redirected the Project (12 Key Turning Points)
1. **Wrapping `libchiaki` Directly in Swift (Dec 16 `12:46 UTC`)**: When external `chiaki-ng` window scraping proved sluggish and stole focus, Vic asked *"這樣太慢了，有辦法直接自己寫一個 swift 把 chiaki 包進來？"* — spawning the zero-copy 60 FPS `VideoToolbox` + `CLibChiaki` native studio foundation that powered all 10 days.
2. **4-Tier Goal Hierarchy & Physical Analog Skill Design (Dec 16 `13:15–13:46 UTC`)**: Vic defined the control hierarchy (`Long-Term Goal > Short-Term Goal [User] > Ultra-Short-Term [Agent] > Actions`, where ultra-short cannot violate short-term) and explicitly described GTA VI's analog lockpicking mechanics (*"出現紅色的時候停住，沒有出現紅色繞一圈，必須持續推動香菇頭"*) plus injected the 10-pack GTA VI mechanics skills.
3. **Refusing Pure Cloud & Demanding `< 50 ms` + DualSense Training Mode (Dec 17 `04:20–06:38 UTC`)**: Seeing `2.5 s` inference latency and failing stitched local models (*"我覺得做得好糟糕喔，怎麼辦？感覺行不通"*), Vic drove the pivot to **physical DualSense recording** (*"有沒有可能我接手把把畫面跟動作記錄下來給 agent 訓練"*) and self-verifying web telemetry—laying the seed for Stage 2's World Model.
4. **Radical Codebase Slimming (`-74.1%` Swift) & Headless Web Architecture (Dec 24 `01:49–07:37 UTC`)**: Vic questioned why `:8766` and `:8767` duplicated web rendering, demanded an architecture SVG first, moved the app to a headless menu-bar daemon (*"以後不要再開啟 app 介面了，太浪費 CPU"*), and approved archiving legacy CV/BEV/Gemini Swift code to Google Drive (`95,368 → 24,711` lines) so builds ran >2× faster.
5. **10-Second Step-Mode, Save Protection & Video-Backed Accountability (Dec 24 `04:55–16:35 UTC`)**: Frustrated by long blind runs and stale reports (*"不要再拿一個小時前的影片... 你為什麼不錄影自己分析"*), Vic instituted timestamped video proofs (`YYYYMMDD_HHMM_meaning.mp4`), protected user save slots (`Slots 7–13` + `Slot 1`, dedicating `Slots 2–6` to AI with saved-date tracking), and forced hourly evidence-based status updates.
6. **Designing Spatial & Depth HUD Overlays & Spotting Avatar Self-Detection (Dec 25 `00:03–00:40 UTC`)**: Inspecting live overlays, Vic caught a subtle perception flaw (*"常常會把主角當作是一個物體擺在前方"*), proposed depth-mapped pixel transparency without distracting outlines, reminded the team of camera-facing mirroring (*"主角朝向鏡頭，要往左則遮罩往右"*), and specifically directed combining **minimap arrow + GPS heading + 3D depth** — directly triggering the `MINIMAP_3D_SYNC_REPORT.md` breakthrough!
7. **Co-Designing Skill FSM (`SF`) vs Guard FSM (`GF`), K6 Hard Masks & Call Graph (Dec 24 `23:16` – Dec 25 `01:38 UTC`)**: Vic named the `SF` / `GF` split, demanded a **30-second sliding window** for causal debugging, invented **per-stage K6 action masks** (*"看到三角形就只剩下三角形可以按，開車就只有 R2/L2 跟 L，讓每個階段的動作很局限"*), demanded **3-in-1 corridor fusion** (Nav + Depth + Road Seg) to eliminate low-confidence slowdowns, called out continuous OCR CPU waste (*"一直跑 OCR 很損耗 CPU"*), and asked for an interactive Call/Return Call Graph with editable node thresholds.
8. **Enforcing Multi-Agent PS5 Lease Queuing & Order-Independent Menu Atlas (Dec 25 `05:05 UTC`)**: When agents thrashed over PS5 control, Vic proposed a registration/lease queue so PS5 never sits idle while offline workers analyze clips, plus an order-independent icon/text menu matcher (`navigate_menu_atlas`) without brittle native OCR.
9. **Ending Hybrid Tug-of-War: "100% SF Takeover" (Dec 25 `09:12–09:28 UTC`)**: Recognizing V3.3's strategy head was fighting the FSM (*"是不是 100% 給 SF 接管比較好？"*), Vic halted hybrid tuning and demanded documenting in the paper *why* over-trusting an uncalibrated neural policy caused two-system conflict.
10. **Inventing the $S_{15}$ Objective Function, Active Survival SF & Live Vitality Sparkline (Dec 25 `09:42–10:31 UTC`)**: Vic personally specified the exact structural ingredients of $S_{15}$ (*"玩的遊戲時間占比、達成目標、與時間平方成反比、找到問題 × 修掉的問題、乘上 (5 - 死掉時間)，被警察抓也當死亡"*), flipped high $T_{\text{dead}}$ into an active **Survival SF** opportunity (*"往好處想，每個狀況都是你可以學習如何處理的事情"*), and specified the 1-minute CPU-style EMA/derivative **Live Vitality Sparkline** so the agent feels cumulative momentum rather than memoryless bouncing.
11. **Pausing Premature V4.0 Training & Launching the "F1 Pit-Stop" 12Hr Sprint (Dec 25 `10:40–11:03 UTC`)**: Rather than immediately spending GPU hours on V4.0 with insufficient data, Vic challenged the Swarm (*"感覺還不用訓練？等到我們都順暢、資料都驗過"*), set a single North Star (**100% SF sell-car + Survival SF + V4.0 data**), instituted the **10-min run / 5-min F1 pit-stop** cadence with live scoreboard & Drive-offload SSD eviction, and kept the PS5 running continuously for the entire week.
12. **Catching Multi-Shop Pay 'n' Spray Cooldown Economics (Dec 25 `13:59 UTC`)**: Pointed out that selling to the same Pay 'n' Spray triggers a shop cooldown, meaning subsequent runs naturally require longer-distance multi-shop driving (which should yield higher driving value scores).

### 6.2 Surprising Engineering Discoveries & Subtle Bugs Uncovered by the AI Swarm
1. **>41 dB Log-PSNR Gradient Explosion (`V2.2`)**: Standard $\log_{10}(\text{MSE} + 2\times 10^{-5})$ amplified gradients `3,000–10,000×` above `41 dB`, fixed by raising the saturation floor to `2.5×10⁻⁴` (`51.60 dB` stable).
2. **`17.5–60×` Sampler × Loss Double-Amplification Overfitting (`V2.2`)**: Oversampling rare events `3.5–4×` while also applying `pos_weight = 5–15×` multiplied effective class weight up to `60×`, causing Val risk loss to explode to `9.45` and `1,342` Test button FPs.
3. **Silent Dataset Forensics (`V3.1 RT-01..RT-05`)**: Discovering `ep=46` injected **`3,346` fake `dpad_right`** (`97.4%` of the 97K set!) and **`534` fake `triangle`**, all 18 PS5 clips suffered **`1.73–1.78×` fake 50Hz clock compression**, `ep=48` had mirrored buttons, and `84K` had a **`0.10 s` cross-split leak** — plus catching a `200`-frame memmap index offset (`125,603 vs 125,403`) minutes before launching GCP L4 training!
4. **Stage 0 `cam_pose` `argmax(|grad|)` Sign-Inversion Bug (`V3.0`)**: On top-down shots of dark truck roofs with no sky, the gradient fallback placed the horizon at the bottom truck edge (`y=0.90`), inverting straight-down into `+0.95` (straight up at the sky!).
5. **The MSE Blur Paradox (`V3.2-MH`)**: Proving quantitatively that `Dumb-Blur` (`12.63–13.46 dB`) and `Flat-Mean Gray` (`13.97–14.78 dB`) beat `Copy-Last` (`11.37–12.10 dB`) on `+10f` MSE without predicting any motion—forcing the paradigm shift to explicit `F.grid_sample` Flow-Warp + `Warp-SSIM` vs both baselines.
6. **The Coasting-Crash Shortcut Trap (`V3.3 run1`)**: Discovering `90.1%` of Train crashes had active steering whereas **`100%` (`53/53`) of unseen Val `ep=48` crashes were hands-off coasting** (`LX=LY=R2=L2=0`), proving `a_last[6]` inside a risk head creates an inverted anti-generalization shortcut (`AUC_hard 0.292 → 0.7226` once removed).
7. **Fake-30FPS `@MainActor` Slideshows & PS5 30Hz Fidelity Mode (`Stage 4`)**: Pixel-diff forensics caught `34` videos claiming `30.0 FPS` that actually contained `1–4` unique FPS (`85–100%` duplicate frames), AND proved GTA VI's 30 FPS Fidelity Mode halves unique frames inside a 60Hz Remote Play stream.
8. **GTA VI Environmental Edge Cases**: Autonomous **anti-theft Pfister EV** locking doors and self-driving the player straight to the police station (poisoning DAgger unless quarantined!); oncoming traffic optical flow spoofing neural `egoSpeed = 0.29` while pinned against a pillar; and **`±120°` minimap chevron aliasing** + **`+235 ms` minimap spring-damper lag** vs 3D camera yaw.
9. **CoreML FP16 Polar Singularity**: Uncovering why untrained `UnitDiskStickHeadFP16` had `37×` higher FP16 parity error (`0.02494`) near `(0,0)` singularity, which vanished (`0.00051–0.00068`) once trained weights moved away from zero.
10. **Pure-ANE Zero-GPU Parity**: Demonstrating empirically on Apple M4 that locking `MLComputeUnits.cpuAndNeuralEngine` (`5.16 ms`) matches `ALL` (`5.14 ms`) while cutting Metal GPU contention to **`0%`** and running `2.28×` faster than `CPU_AND_GPU` (`11.74 ms`).

### 6.3 What Proved Strictly Infeasible (Verified Dead Ends)
1. **Cloud VLM or Local 600M–3B VLM in the Real-Time Driving Loop**: `1,125–2,693 ms` P50 (`0.37–0.89 FPS`) is 200–500× too slow for 60Hz urban driving (`30–75 m` blind travel) and suffers high timeout/GPU contention rates.
2. **Running Neural Vision/WM on Metal GPU Alongside Local MLX VLM & Remote Play**: `CPU_AND_GPU` (`11.74 ms`) is `2.28×` slower than Pure-ANE (`5.16 ms`) and starves both Chiaki H.264 decoding and MLX VLM.
3. **Training Compact Vision Encoders from Scratch for Open-World 3D Depth**: `V2.1.1` proved from-scratch backbones memorize training textures and collapse by `-9.58 dB` on unseen geometry; ImageNet-1K pretraining (`ConvNeXt-Femto`) is mandatory.
4. **Pure Behavioral Cloning / 50–50 Hybrid Neural+SF Control Without Negative Boundaries**: Without K6 action masks and negative-action DPO, BC policies suffer covariate shift, mid-drive `△` bailouts, and low-confidence oscillations that actively fight deterministic FSMs.
5. **Direct Multi-Horizon (`+5f/+10f`) Pixel Prediction via MSE**: Mathematically incentivizes variance collapse into blurry gray frames (`MSE Blur Paradox`); requires explicit optical-flow warping (`F.grid_sample`) + action-causal decomposition (`V4.0`).
6. **Using 3B VLM for Full-Dataset Auto-Labeling**: `Qwen2.5-VL-3B-6bit` would take `8.86 hours` for 28K frames while scoring only `55.6%` on QTE prompts (`44%` triangle hallucination) and `70.4%` on sidewalks — strictly restricted to dispute tie-breaking.
7. **Trusting Neural `stuck_logit` or Single-Frame `s1State` Without Deterministic Watchdogs**: Regime C proved `stuck_prob = 5.44%` on dead-wall stalls, and dark vehicles flicker `s1 = "on_foot"`; deterministic `K1–K5` kill switches and causal latches are non-negotiable.
8. **Blind Long-Duration Marathons Without `K1–K5` Integrity Gates**: Liveness-only monitoring (`FPS=56, ANE=12.6ms`) green-lit a 2.5-hour wall-pushing session that burned HUD overlays into `203,670` frames (`100%` data loss).
9. **Differentiating Minimap Heading for High-Frequency Steering Damping**: GTA VI's `+155–245 ms` radar spring-damper lag and `0.40–5.77 s` lookahead lead cause `57.24%` premature curb-turning unless gated by 3D corridor feasibility.

---

## Ground-Truth Source File Index
- Stage 1: `PS5GeminiAgent/{README.md, telemetry.sqlite, lerobot_dataset_v3/meta/info.json, lerobot_ps5/act_server.py, local_d1/server.py}`; `<local-notes>/{ps5_gemini_agent_plan.md, gta6_general_gameplay_skill.md, gta6_agent_skills_10pack/}`
- Stage 2: `PS5AIStudio/docs/{GTA6_V2_2_WorldModel_Paper.md, GTA6_WorldModel_Master_Research_Paper_V22_to_V30.md}`; `PS5AIStudio/world_model/v2_1_trained/coreml_v2_2/intent_bank_clip512.json`
- Stage 3: `PS5AIStudio/docs/{GTA6_V31_DataCentric_Downstream_Paper_and_Log.md, GTA6_V32_DepthRisk_Speed_Ablation_Report.md, GTA6_V33_FlowWarp_PhysRisk_Paper_and_Log.md, V3_RedTeam_Reflection_and_Verification_Roadmap.md, MINIMAP_3D_SYNC_REPORT.md, V3_HANDOFF_WORKLOG_20261224.md}`; `world_model/{v3_trained, v31_trained, v32_trained, v33_trained}/**/*.json`; `config/fsm/{fsm_call_graph.json, static_guards.js, fsm_bundle_manifest.json}`
- Stage 4: `PS5AIStudio/docs/{SWARM_OBJECTIVE_FUNCTION.md, V34_NEXT_GEN_TRAINING_DATA_BLUEPRINT.md, VIDEO_DATASET_VALUE_REPORT.md}`; `Sources/PS5GeminiAgent/Native/V3LiveVitalityScoreTracker.swift`; `world_model/v3_live_audit/{epoch_scoreboard_history.json, epoch_scoreboard_live.json, v40_sprint_dataset/sprint_dataset_manifest.json, v34_harvested_preview/v34_harvest_manifest.json, v40_packed_shards/pack_v40_summary.json, v33_field_test_20261225/v33_live_field_report.json}`; `<local-datasets>/PS5AIStudio_Datasets/20261225_170626_GTA6示範_1706_開車/meta.json`
- Stage 5: `PS5AIStudio/world_model/v3_pipeline/{models_v40.py, gcp_v40_step2_world_model.py, pack_v40_memmap_shard.py, export_v40_coreml.py}`


---

## Addendum (2026-12-26): 5-Tier Control Hierarchy, SF vs. GF Architecture & Exact 24-Node FSM Call Graph

> **Structured Data Source**: `gta6-agent-paper/research/fsm_callgraph_hierarchy.json`  
> **Code Sources**: `PS5AIStudio/config/fsm/{fsm_call_graph.json, static_guards.js, fsm_bundle_manifest.json, skill_survival_sf.js}`, `PS5AIStudio/Sources/PS5GeminiAgent/Native/{V3MinimalFSMHost.swift, V3MinimalFSMController.swift, WorldModelV3Pipeline.swift, V3LiveVitalityScoreTracker.swift, V3WebSyncedWidgets.swift}`, `PS5AIStudio/Tests/PS5GeminiAgentTests/CallGraphLayoutGeometryTests.swift`.

### A.1 Full 5-Tier Closed-Loop Control Hierarchy (`Goal → S2/S1 → Vision/WM → SF & GF → DualSense`)

| Tier | Layer Name | Hardware Lane & Tick Rate | Core Symbols & Responsibilities | Downward Command / Upward Feedback |
|---|---|---|---|---|
| **T1** | **Goal / Objective Layer** | Host CPU / Swarm (`15m` $S_{15}$ + `1 Hz` Vitality) | `SWARM_OBJECTIVE_FUNCTION`, `V3LiveVitalityScoreTracker`, `ps5_lease_broker.py` — defines real progress vs. $T_{\text{dead}}$ waste | Down: mission priority & milestone weights; Up: `V(t) < 40` or `slope10s < -12` triggers `survivalRecommended` |
| **T2** | **S2 Deliberative & S1 Tactical Layer** | M4 Metal GPU (event VLM) + Swift CPU (`60 Hz` S1) | `V3S2PlanSnapshot`, `CLIP-512` 12-intent bank, `V3S1Perception` (EMA hysteresis over 13 states, 9-bin corridor depth/road, dual-color purple/cyan minimap GPS & `minimap3dSyncScore`), `0.08 ms` CPU `cv.match` | Down: `intent_vec [1,512]`, stable `s1` state & corridor geometry; Up: `>3.5s` unintended menu dwell escalates to M4 GPU VLM |
| **T3** | **Vision Encoder & World Model Layer** | **M4 Pure-ANE** (`CPU_AND_NE`, strictly `0%` Metal GPU, `4.42–5.45 ms` P50) | `VisionV31_ConvNeXtFemto` (`5.461M`) + `WorldModelV33_FlowWarp_PhysRisk` (`2.781M`, RoPE, 32-Slot EgoMemory, `F.grid_sample` Flow-Warp, `11D Exogenous PhysRisk`, `egoSpeed`, `depth_cue [1,6]`, `flow_1f`, `actConf`, `oodConf`) | Down: packs 47-field `MinimalObs` (`ctx.obs`) + shadow `mlAct`; Up: `mlAct vs sfAct` diffs feed V4.0 K6-DPO harvesting |
| **T4A** | **Skill FSM (`SF`, Slot 2)** | Swift `JavaScriptCore` CPU (`< 0.5 ms`, `60 Hz`, hot-reloadable via `POST /api/v3/fsm/load`) | Procedural goal-seeking state machines with hierarchical Loop / Call-Return `activeCallStack` (`main_loop` → `steal_and_sell_car` → 17 canonical SFs + 2 Sprint Survival SFs `evade_police_sf` / `swim_to_shore_sf`) | Down: candidate DualSense action + explicit `stage` tag; Up: `return` outcomes & verified `stage_done` transitions |
| **T4B** | **Guard FSM (`GF`, Slot 1)** | Swift `JavaScriptCore` CPU (`60 Hz`, boot-locked immutable `static_guards.js`) | Synchronous post-SF safety gate (`checkStaticGuards`): `K2` (30s zero motion E-stop), `K3` (8s in-vehicle hotwire watchdog), `K4` (30s water-stuck E-stop), `K5` (30s non-moving dwell cap), `K6` (9-stage hard action-mask whitelist), plus universal on-foot water-cliff barrier | Down: K6-masked safe DualSense command or E-stop; Up: `gf_k3` emits `ctx.flags.k3NeedsHotwire` back to Slot 2 SFs, `gf_k6` logs masked inputs for V4.0 DPO |
| **T5** | **Actuator & Telemetry Flywheel** | PS5 LAN (`libchiaki` `60 Hz` TX) + `VideoToolbox` (`60 FPS` RX) | `NativeChiakiSession`, `PhysicalGamepadManager` (human DAgger takeover), `V3SlidingWindowBuffer` (30s debug), `V3LiveClipRecorder` (60Hz `0%-HUD` MP4) | Up: clean `0%-HUD` 720p frames back into Tier 3 Vision/WM (`+88 ms` control-to-3D yaw lag) |

### A.2 Authority Shift Across Stages 1 → 4 & Why Splitting `SF` vs `GF` Stops State Explosion
- **Stage 1 → 4 Authority Evolution**: Stage 1 had Cloud/Local VLMs directly pressing keys (`1.47–2.69 s` lag); Stage 2 let `WorldModel V2.2` drive directly with monolithic Swift rule overrides (`82.3%` marathon hijack); Stage 3 introduced hybrid switching (`takeoverActConf = 0.80`) which caused neural-vs-SF tug-of-war; **Stage 4 locked 100% SF Takeover (`takeoverActConf = 1.01`)**, transforming `Vision + World Model` into a strictly decoupled 60Hz pure-ANE physics sensor (`ctx.obs`) + shadow DPO evaluator while `SF` owns procedural execution and `GF` owns immutable safety.
- **Orthogonal SF vs. GF Separation**: Baking 9 action constraints and 5 watchdog timers into 17 skills would cause combinatorial state explosion (`17 × 9 × 5`) and allow hotfixes to break safety. Splitting hot-reloadable Slot 2 (`SF`) from boot-locked Slot 1 (`GF`) guarantees every skill automatically inherits 60Hz K6 masking (driving allows strictly `[lx, r2, l2]` and zero buttons → **`0.0 s` `TriLeak` across all 12 Sprint epochs!**).

### A.3 Exact 24-Node / 60-Edge Zero-Overlap Call Graph Inventory
- **Canonical Static Graph (`PS5AIStudio/config/fsm/fsm_call_graph.json`, `schemaVersion 1.3`)**: **`24` nodes** (`2` I/O nodes `obs_input` / `dualsense_output`, **`17` Skill FSMs** across orchestrator/domain/atomic tiers, **`5` Guard FSMs** `gf_k2..gf_k6`) and **`60` directed edges** (`14` `call`, `14` `return`, `4` self-`loop`, `17` `sf_to_gf`, `5` `gf_to_sf` from `gf_k3`, `6` pipeline/output).
- **Stage 4 Sprint Survival Extensions (`config/fsm/skill_survival_sf.js` & `fsm_bundle_manifest.json`)**: Hot-loaded **`+2` Survival SFs** (`evade_police_sf` using `0.08 ms` CPU wanted-star CV signature, and `swim_to_shore_sf` using shore depth gradients + K6-safe climb taps), delivering `19` live survival escapes across Epochs 01–12.
- **Existing Call Graph Visual Assets in `PS5AIStudio`**: No static PNG/SVG is committed; `generate_fsm_call_graph.py` renders a standalone interactive zero-overlap SVG (`PS5AIStudio/world_model/v3_live_audit/fsm_call_graph.html`) mirrored natively in `V3WebSyncedWidgets.swift` (`V3CallGraphLayoutEngine`), verified with zero node AABB overlaps (`minH >= 28pt`, `minV >= 56pt`) across 4 viewports (`420×600` to `1600×960`) in `CallGraphLayoutGeometryTests.swift`.
