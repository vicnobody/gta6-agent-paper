# Building a Real-Time Black-Box PS5 GTA VI Agent — Interactive Bilingual Research Paper

**在黑箱 PS5 上打造即時 GTA VI 自主代理：從模型拼裝、自訓潛在世界模型到目標函數優先的十天工程紀實與學術審計**

[![Live Interactive Paper](https://img.shields.io/badge/Live%20Paper-GitHub%20Pages-1e40af?style=for-the-badge)](https://vicnobody.github.io/gta6-agent-paper/)
[![Bilingual](https://img.shields.io/badge/Language-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87%20%7C%20English-047857?style=for-the-badge)](https://vicnobody.github.io/gta6-agent-paper/?lang=en)
[![Showcase Media](https://img.shields.io/badge/Highlight%20Cinema-Google%20Drive%20(37%20Assets)-b45309?style=for-the-badge)](https://drive.google.com/drive/folders/1P4zu4Q9XSvaWqxlZIxA0V_1IImnd5j7r)
[![15-Min Deep-Dive Video](https://img.shields.io/badge/15:21%20Explainer-1080p%20ZH%20Video-be123c?style=for-the-badge)](https://drive.google.com/file/d/1J28qV5NfbN5QmLTy0hpZjcx58VHBSWvy/view)

---

## Read the Paper · 閱讀論文

- **Live Interactive Paper (繁體中文 / English)**: [https://vicnobody.github.io/gta6-agent-paper/](https://vicnobody.github.io/gta6-agent-paper/)
  - Traditional Chinese default (`?lang=zh`) & English edition (`?lang=en`), Warm Paper Light & Dark Lab themes, unified Distill.pub grid rail, Vic Hsu Human-vs-AI decision ledger, 6 interactive empirical labs, 101 KaTeX equations/symbols, Featured 15-minute animated explainer video, and 37 curated real PS5 footage & diagnostic figures.
- **15-Minute Animated Deep-Dive Video (雙男聲繁中深度導讀 · 1080p · 15:21)**: [Watch on Google Drive](https://drive.google.com/file/d/1J28qV5NfbN5QmLTy0hpZjcx58VHBSWvy/view)
- **Standalone Offline Bilingual Markdown Edition**: [`GTA6_Agent_Research_Paper_Bilingual.md`](./GTA6_Agent_Research_Paper_Bilingual.md)
- **Public Google Drive Highlight Cinema Folder (19 Videos + 18 Figures)**: [GTA6_Agent_Paper_Public_Showcase](https://drive.google.com/drive/folders/1P4zu4Q9XSvaWqxlZIxA0V_1IImnd5j7r)

## Key Empirical Highlights (Dec 16 – Dec 25, 2026 · 10 Days · 5 Stages)

| Milestone | Key Verified Result |
| :--- | :--- |
| **Stage 1 · Model Stitching** | Exposed the dual wall on single-machine Apple M4 + black-box PS5 Remote Play: Cloud Gemini P50 `1,469–2,693 ms` (`36.7%` err), Local MLX `d1-omni-600M` P50 `2,516 ms` (`34.3%` err, Metal GPU contention), LeRobot ACT MPS `147 ms`. |
| **Stage 2 · Custom Latent World Model (V2.2)** | `ConvNeXt-Femto` (`5.315M`) + Causal Latent World Model (`2.437M`) trained on 1× NVIDIA L4 for **USD 8.1**: **`4.867 ms` (`205.5 FPS`) Pure-ANE (`0%` Metal GPU)**, `51.60 dB` recon, `82.68%` depth `δ<1.25`, `0.8364` risk AUROC, zero degradation under `75%` frame drop. |
| **Stage 3 · Forensics, Flow-Warp & Skill FSM (V3.0–V3.3)** | USD 0 forensic cleanup of 125K frames (`12/12` Red-Team Gates PASS, **`4.423 ms` / `226.1 FPS`**); explicit `+1/+5/+10` Flow-Warp (`F.grid_sample`) + **11D Exogenous PhysRisk** doubled unseen crash `AUC_hard` (`0.3611 → 0.7226`, `0.9733` T-bone); hot-reload JS Skill FSM (`24` nodes, `17` SFs, `5` GFs `K2–K6`) slimmed Swift by **`-74.1%`** (`95,368 → 24,711` lines). |
| **Stage 4 · Objective-Function-First & 12Hr Sprint** | Paused model churn to lock `100%` SF takeover, anti-reward-hacking `S15` scoring, 1 Hz Vitality Sparkline `V(t)`, and 12-epoch automated data engine (`94` clips, `14` `100% 0%-HUD` Gold clips / `523.6s`, `0.0s` TriLeak, `24` steals, `17` GPS locks, `19` survivals). |
| **Stage 5 · V4.0 Living Roadmap & SOTA Audit** | Code-grounded V4.0 Causal-Flow World Model blueprint + interactive 14-task living roadmap (`src/data/roadmap_v4.json`) and honest 2011–2026 audit of **29 verified SOTA papers**. |

## Repository Structure

```text
.
├── GTA6_Agent_Research_Paper_Bilingual.md   # Standalone offline bilingual Markdown paper
├── src/
│   ├── data/                                # paper_zh.json, paper_en.json, roadmap_v4.json
│   ├── widgets/                             # 6 interactive labs (Latency, Architecture, Control FSM, Benchmarks, Literature, Roadmap)
│   └── components/                          # Distill layout, KaTeX RichText, Google Drive Highlight Cinema & Lightbox
├── research/                                # Verified metrics_data.json, literature_matrix.json, media_manifest.json, dossiers
├── public/media_fallback/                   # Lightweight local JPG/SVG posters & figures (no MP4s in git)
└── .github/workflows/deploy.yml             # Official GitHub Pages Actions workflow
```

## Local Development

```bash
npm ci
npm run dev      # http://localhost:5173/
npm run build    # Type-checks (tsc --noEmit) and builds static site to dist/
npm run preview  # Preview production build locally
```

To update the Stage 5 Living Roadmap, toggle task statuses directly in the interactive board, click **Export Updated `roadmap_v4.json`**, replace `src/data/roadmap_v4.json`, and push to `main` — GitHub Actions automatically rebuilds and redeploys GitHub Pages.

---

**Authors**: Vic Hsu (`@vicnobody`) & AI Research Swarm (Antigravity Multi-Agent Team) · December 2026
