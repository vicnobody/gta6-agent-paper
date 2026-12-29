export type SlideLang = 'zh' | 'en' | 'kr' | 'jp';

export const SLIDE_LANG_OPTIONS: { id: SlideLang; label: string; htmlLang: string }[] = [
  { id: 'zh', label: '繁中', htmlLang: 'zh-Hant' },
  { id: 'en', label: 'EN', htmlLang: 'en' },
  { id: 'kr', label: '한국어', htmlLang: 'ko' },
  { id: 'jp', label: '日本語', htmlLang: 'ja' },
];

// Dynamically load optional KR/JP overlay JSON without breaking builds before it is authored
const overlayModules = import.meta.glob('../data/slides_translations_kr_jp.json', {
  eager: true,
}) as Record<string, { default?: unknown } | unknown>;

export function getSlideTranslationsOverlay(): any | null {
  const key = Object.keys(overlayModules)[0];
  if (!key) return null;
  const mod = overlayModules[key] as any;
  return mod?.default ?? mod ?? null;
}

export function detectInitialSlideLang(): SlideLang {
  if (typeof window === 'undefined') return 'zh';
  const params = new URLSearchParams(window.location.search);
  const q = (params.get('lang') || '').toLowerCase();
  if (q === 'zh' || q === 'en' || q === 'kr' || q === 'jp') return q;
  if (q === 'ko') return 'kr';
  if (q === 'ja') return 'jp';
  try {
    const saved = (localStorage.getItem('gta6-slides-lang') || '').toLowerCase();
    if (saved === 'zh' || saved === 'en' || saved === 'kr' || saved === 'jp') return saved;
  } catch {
    // ignore storage errors
  }
  return 'zh';
}

export function htmlLangFor(lang: SlideLang): string {
  switch (lang) {
    case 'zh':
      return 'zh-Hant';
    case 'kr':
      return 'ko';
    case 'jp':
      return 'ja';
    default:
      return 'en';
  }
}

// =========================================================================
// Complete 4-Language UI Chrome Dictionary
// =========================================================================
export interface SlideUiStrings {
  backToPaper: string;
  projector: string;
  cinema: string;
  switchToProjector: string;
  switchToCinema: string;
  grid: string;
  gridTip: (count: number) => string;
  notes: string;
  notesTip: (mmss: string) => string;
  print: string;
  printTip: string;
  fullscreen: string;
  fullscreenTip: string;
  prev: string;
  next: string;
  play: string;
  pause: string;
  syncPlayBoth: string;
  startKeynote: (mins: number) => string;
  keynoteBadge: (mins: number) => string;
  timerTitle: (mmss: string) => string;
  readyPace: (mmss: string) => string;
  aheadPace: string;
  behindPace: string;
  onPace: string;
  startTimer: string;
  resetTimer: string;
  target: string;
  navHint: string;
  gridHint: string;
  notesHint: string;
  fullHint: string;
  overviewTitle: (count: number, mins: number) => string;
  overviewSub: (acts: number, mmss: string) => string;
  close: string;
  closeEsc: string;
  loop: string;
  mute: string;
  unmute: string;
  fullscreenVideo: string;
  videoTimeline: string;
  keyPivot: string;
  beforeLabel: string;
  afterLabel: string;
  simulatorLabel: string;
  ps5Label: string;
  storyFrom: string;
  storyFocus: string;
  storyNext: string;
  tableVer: string;
  tableParams: string;
  tablePedal: string;
  tableSteer: string;
  inspectVal50: string;
  quadWinner: string;
  quadPartial: string;
  quadBlocked: string;
  quadZone: string;
  closingThanks: string;
  col5: [string, string, string, string, string];
  widgetEnNotice: string;
  liveDemo: string;
  soundboardTitle: string;
  playSound: string;
  stopSound: string;
  realEventBadge: string;
  radioFpBadge: string;
  expandClip: string;
  telemetryTitle: string;
  navCondTitle: string;
  zeroAtZeroBadge: string;
  antiBlurTitle: string;
  hsvWheelTitle: string;
  flowRight: string;
  flowLeft: string;
  flowDown: string;
  flowUp: string;
  flowZero: string;
  liveFlowVideo: string;
  flowSamplesBtn: (n: number) => string;
  qteWallTab: (n: number) => string;
  fullVideosTab: string;
  antiBlurTab: (n: number) => string;
  matrixTab: string;
}

export const UI_I18N: Record<SlideLang, SlideUiStrings> = {
  zh: {
    backToPaper: '返回完整論文',
    projector: '亮色投影',
    cinema: '暗色劇院',
    switchToProjector: '切換亮色投影模式',
    switchToCinema: '切換暗色劇院模式',
    grid: '總覽',
    gridTip: (n) => `${n} 頁總覽 (G)`,
    notes: '講稿',
    notesTip: (mmss) => `講者備忘與 ${mmss} 計時器 (N)`,
    print: '列印',
    printTip: '列印 / 存成 PDF',
    fullscreen: '全螢幕',
    fullscreenTip: '全螢幕 (F)',
    prev: '上一頁',
    next: '下一頁',
    play: '播放',
    pause: '暫停',
    syncPlayBoth: '同步播放 / 暫停雙影片',
    startKeynote: (m) => `開始 ${m} 分鐘大師課簡報`,
    keynoteBadge: (m) => `${m}:00 Masterclass`,
    timerTitle: (mmss) => `${mmss} 演講配速計時器`,
    readyPace: (mmss) => `待命 ${mmss}`,
    aheadPace: '超前節奏 Ahead',
    behindPace: '稍慢 Behind',
    onPace: '精準節奏 On Pace',
    startTimer: '開始計時',
    resetTimer: '歸零',
    target: '本頁目標',
    navHint: '翻頁',
    gridHint: '總覽',
    notesHint: '講稿',
    fullHint: '全螢幕',
    overviewTitle: (n, m) => `${n} 頁 · ${m} 分鐘大師課全覽（點擊任一頁即跳轉）`,
    overviewSub: (a, mmss) => `${a} 大幕 · 精準 ${mmss}`,
    close: '關閉',
    closeEsc: '關閉 (Esc)',
    loop: '循環播放',
    mute: '靜音',
    unmute: '取消靜音',
    fullscreenVideo: '全螢幕影片',
    videoTimeline: '影片進度',
    keyPivot: '關鍵轉折',
    beforeLabel: 'Before',
    afterLabel: 'After',
    simulatorLabel: '模擬器世界',
    ps5Label: 'PS5 實機黑盒',
    storyFrom: '承接',
    storyFocus: '本頁重點',
    storyNext: '下一頁懸念',
    tableVer: '世代',
    tableParams: '參數量',
    tablePedal: '雙踏板衝突',
    tableSteer: '實機神經轉向',
    inspectVal50: '檢視 Val-50 人類實操 85vh 大圖',
    quadWinner: '🏆 單機邊緣實戰勝出',
    quadPartial: '⚡ 部分適配參考',
    quadBlocked: '⛔ 黑盒 PS5 受阻',
    quadZone: '單機 60Hz 黑盒實戰區',
    closingThanks: '感謝聆聽 · 歡迎現場提問 Q&A！',
    col5: [
      '1. REAL +kf 真實畫面',
      '2. 1-Step TF 單步教師',
      '3. Pure AR 世界模型自推',
      '4. Pure Drift 2.63× 漂移',
      '5. Opp-Act 反向反事實 ~12×',
    ],
    widgetEnNotice: '',
    liveDemo: 'LIVE DEMO',
    soundboardTitle: '48 kHz 實錄音效互動面板（點擊試聽真實事件 vs 廣播誤報）',
    playSound: '播放音檔',
    stopSound: '停止',
    realEventBadge: '真實事件',
    radioFpBadge: '廣播誤報',
    expandClip: '放大檢視',
    telemetryTitle: 'FSM v213 撞前斷油同步遙測（油門 R2 vs 距離）',
    navCondTitle: '8D nav_cond 導航條件張量解剖（dim 0 .. 7）',
    zeroAtZeroBadge: 'Strict Zero-at-Zero 嚴格歸零',
    antiBlurTitle: '反模糊因果實證（正舵 +a vs 反舵 -a）',
    hsvWheelTitle: 'HSV 光流色環',
    flowRight: '紅/黃=右移',
    flowLeft: '青/藍=左移',
    flowDown: '綠=下/近',
    flowUp: '紫=上移',
    flowZero: '黑=靜止/FOE',
    liveFlowVideo: '實機流場影片',
    flowSamplesBtn: (n) => `${n} 組光流驗收樣本`,
    qteWallTab: (n) => `自動循環 QTE 牆 (${n} 段)`,
    fullVideosTab: '完整雙片檢視',
    antiBlurTab: (n) => `反模糊特寫 (${n})`,
    matrixTab: '5×5 交叉矩陣',
  },
  en: {
    backToPaper: 'Back to Paper',
    projector: 'Projector',
    cinema: 'Cinema',
    switchToProjector: 'Switch to Light Projector Mode',
    switchToCinema: 'Switch to Dark Cinema Mode',
    grid: 'Grid',
    gridTip: (n) => `${n}-Slide Overview (G)`,
    notes: 'Notes',
    notesTip: (mmss) => `Presenter Notes & ${mmss} Timer (N)`,
    print: 'Print',
    printTip: 'Print / Save PDF',
    fullscreen: 'Fullscreen',
    fullscreenTip: 'Fullscreen (F)',
    prev: 'Prev',
    next: 'Next',
    play: 'Play',
    pause: 'Pause',
    syncPlayBoth: 'Sync Play / Pause Both',
    startKeynote: (m) => `Start ${m}-Minute Masterclass`,
    keynoteBadge: (m) => `${m}:00 Masterclass`,
    timerTitle: (mmss) => `${mmss} PACING TIMER`,
    readyPace: (mmss) => `Ready ${mmss}`,
    aheadPace: 'Ahead of Pace',
    behindPace: 'Behind Pace',
    onPace: 'On Pace',
    startTimer: 'Start',
    resetTimer: 'Reset',
    target: 'Target',
    navHint: 'Nav',
    gridHint: 'Grid',
    notesHint: 'Notes',
    fullHint: 'Full',
    overviewTitle: (n, m) => `${n}-Slide · ${m}-Minute Masterclass Overview (Click to jump)`,
    overviewSub: (a, mmss) => `${a} Acts · Exact ${mmss}`,
    close: 'Close',
    closeEsc: 'Close (Esc)',
    loop: 'Loop',
    mute: 'Mute',
    unmute: 'Unmute',
    fullscreenVideo: 'Fullscreen video',
    videoTimeline: 'Video timeline',
    keyPivot: 'Key Pivot',
    beforeLabel: 'Before',
    afterLabel: 'After',
    simulatorLabel: 'Simulator',
    ps5Label: 'Black-Box PS5',
    storyFrom: 'Recap',
    storyFocus: 'Core Takeaway',
    storyNext: 'Next Up',
    tableVer: 'Ver',
    tableParams: 'Params',
    tablePedal: 'Dual-Pedal',
    tableSteer: 'Neural Steer',
    inspectVal50: 'Inspect Val-50 Human Audit (85vh)',
    quadWinner: '🏆 SINGLE-M4 EDGE WINNER',
    quadPartial: '⚡ PARTIAL ADAPT',
    quadBlocked: '⛔ BLOCKED ON BLACK-BOX PS5',
    quadZone: '60Hz EDGE BLACK-BOX ZONE',
    closingThanks: 'Thank You · Floor Open for Live Q&A!',
    col5: [
      '1. REAL +kf Ground Truth',
      '2. 1-Step Teacher-Forced',
      '3. Pure AR World Model',
      '4. Pure Drift (2.63x)',
      '5. Opp-Act Counterfactual ~12x',
    ],
    widgetEnNotice: '',
    liveDemo: 'LIVE DEMO',
    soundboardTitle: '48 kHz Live Audio Soundboard (Audition Real Events vs Radio FP)',
    playSound: 'Play clip',
    stopSound: 'Stop',
    realEventBadge: 'Real Event',
    radioFpBadge: 'Radio FP',
    expandClip: 'Expand clip',
    telemetryTitle: 'FSM v213 Pre-Impact Throttle Cut Telemetry (R2 vs Distance)',
    navCondTitle: '8D nav_cond Tensor Anatomy (dim 0 .. 7)',
    zeroAtZeroBadge: 'Strict Zero-at-Zero',
    antiBlurTitle: 'Anti-Blur Causal Proof (+a vs Counterfactual -a)',
    hsvWheelTitle: 'HSV Flow Wheel',
    flowRight: 'Red/Yel=Right',
    flowLeft: 'Cyan/Blu=Left',
    flowDown: 'Green=Down',
    flowUp: 'Purple=Up',
    flowZero: 'Black=0/FOE',
    liveFlowVideo: 'Live Flow Video',
    flowSamplesBtn: (n) => `${n} Flow Samples`,
    qteWallTab: (n) => `Auto-Loop QTE Wall (${n})`,
    fullVideosTab: 'Full Dual Videos',
    antiBlurTab: (n) => `Anti-Blur Crops (${n})`,
    matrixTab: '5x5 Cross Matrix',
  },
  kr: {
    backToPaper: '전체 논문으로',
    projector: '프로젝터',
    cinema: '시네마',
    switchToProjector: '밝은 프로젝터 모드로 전환',
    switchToCinema: '어두운 시네마 모드로 전환',
    grid: '전체',
    gridTip: (n) => `${n}장 슬라이드 전체 보기 (G)`,
    notes: '대본',
    notesTip: (mmss) => `발표자 노트 및 ${mmss} 타이머 (N)`,
    print: '인쇄',
    printTip: '인쇄 / PDF 저장',
    fullscreen: '전체화면',
    fullscreenTip: '전체화면 (F)',
    prev: '이전',
    next: '다음',
    play: '재생',
    pause: '일시정지',
    syncPlayBoth: '양쪽 영상 동시 재생 / 일시정지',
    startKeynote: (m) => `${m}분 마스터클래스 시작`,
    keynoteBadge: (m) => `${m}:00 마스터클래스`,
    timerTitle: (mmss) => `${mmss} 발표 페이싱 타이머`,
    readyPace: (mmss) => `대기 ${mmss}`,
    aheadPace: '빠름 Ahead',
    behindPace: '지연 Behind',
    onPace: '정속 On Pace',
    startTimer: '시작',
    resetTimer: '초기화',
    target: '목표 구간',
    navHint: '이동',
    gridHint: '전체',
    notesHint: '대본',
    fullHint: '전체화면',
    overviewTitle: (n, m) => `${n}슬라이드 · ${m}분 마스터클래스 개요 (클릭하여 이동)`,
    overviewSub: (a, mmss) => `${a}개 막 · 정확히 ${mmss}`,
    close: '닫기',
    closeEsc: '닫기 (Esc)',
    loop: '반복',
    mute: '음소거',
    unmute: '음소거 해제',
    fullscreenVideo: '전체화면 영상',
    videoTimeline: '영상 타임라인',
    keyPivot: '핵심 전환점',
    beforeLabel: 'Before',
    afterLabel: 'After',
    simulatorLabel: '시뮬레이터',
    ps5Label: '블랙박스 PS5',
    storyFrom: '이전 연결',
    storyFocus: '핵심 메시지',
    storyNext: '다음 전개',
    tableVer: '세대',
    tableParams: '파라미터',
    tablePedal: '이중 페달 충돌',
    tableSteer: '실기 신경 조향',
    inspectVal50: 'Val-50 인간 주행 감사 확대 (85vh)',
    quadWinner: '🏆 단일 M4 엣지 우승',
    quadPartial: '⚡ 부분 적용 참고',
    quadBlocked: '⛔ 블랙박스 PS5 불가',
    quadZone: '60Hz 엣지 블랙박스 실전 구역',
    closingThanks: '경청해 주셔서 감사합니다 · 현장 Q&A 진행!',
    col5: [
      '1. REAL +kf 실제 화면',
      '2. 1-Step TF 단일 교사',
      '3. Pure AR 월드 모델 자가추론',
      '4. Pure Drift 2.63× 드리프트',
      '5. Opp-Act 반대조향 반사실 ~12×',
    ],
    widgetEnNotice: '인터랙티브 실험실은 EN UI (슬라이드·발표대본 한국어)',
    liveDemo: 'LIVE DEMO',
    soundboardTitle: '48 kHz 실녹음 사운드보드 (실제 이벤트 vs 라디오 오탐 청취)',
    playSound: '재생',
    stopSound: '정지',
    realEventBadge: '실제 이벤트',
    radioFpBadge: '라디오 오탐',
    expandClip: '확대 보기',
    telemetryTitle: 'FSM v213 충돌 전 스로틀 차단 텔레메트리 (R2 vs 거리)',
    navCondTitle: '8D nav_cond 내비게이션 텐서 해부 (dim 0 .. 7)',
    zeroAtZeroBadge: 'Strict Zero-at-Zero 엄격 영점',
    antiBlurTitle: '비블러 인과 실증 (+a vs 반대조향 -a)',
    hsvWheelTitle: 'HSV 광류 색상환',
    flowRight: '적/황=우측',
    flowLeft: '청/남=좌측',
    flowDown: '녹=하/접근',
    flowUp: '보라=상측',
    flowZero: '흑=정지/FOE',
    liveFlowVideo: '실기 광류 영상',
    flowSamplesBtn: (n) => `광류 검증 샘플 ${n}종`,
    qteWallTab: (n) => `자동 반복 QTE 월 (${n}개)`,
    fullVideosTab: '전체 듀얼 영상',
    antiBlurTab: (n) => `비블러 클로즈업 (${n})`,
    matrixTab: '5×5 교차 행렬',
  },
  jp: {
    backToPaper: '論文へ戻る',
    projector: 'プロジェクター',
    cinema: 'シネマ',
    switchToProjector: 'ライト投影モードに切替',
    switchToCinema: 'ダークシアターに切替',
    grid: '一覧',
    gridTip: (n) => `${n}枚スライド一覧 (G)`,
    notes: 'ノート',
    notesTip: (mmss) => `発表者ノート＆${mmss}タイマー (N)`,
    print: '印刷',
    printTip: '印刷 / PDF保存',
    fullscreen: '全画面',
    fullscreenTip: '全画面表示 (F)',
    prev: '前へ',
    next: '次へ',
    play: '再生',
    pause: '一時停止',
    syncPlayBoth: '2動画を同期再生 / 一時停止',
    startKeynote: (m) => `${m}分マスタークラス開始`,
    keynoteBadge: (m) => `${m}:00 マスタークラス`,
    timerTitle: (mmss) => `${mmss} ペースタイマー`,
    readyPace: (mmss) => `待機 ${mmss}`,
    aheadPace: '先行 Ahead',
    behindPace: '遅延 Behind',
    onPace: '定刻 On Pace',
    startTimer: '開始',
    resetTimer: 'リセット',
    target: '目標枠',
    navHint: '移動',
    gridHint: '一覧',
    notesHint: 'ノート',
    fullHint: '全画面',
    overviewTitle: (n, m) => `全${n}スライド・${m}分マスタークラス一覧（クリックで移動）`,
    overviewSub: (a, mmss) => `全${a}幕 · 正確に ${mmss}`,
    close: '閉じる',
    closeEsc: '閉じる (Esc)',
    loop: 'ループ',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    fullscreenVideo: '動画全画面',
    videoTimeline: '動画シークバー',
    keyPivot: '重要な転換点',
    beforeLabel: 'Before',
    afterLabel: 'After',
    simulatorLabel: 'シミュレータ',
    ps5Label: '実機ブラックボックスPS5',
    storyFrom: '前章から',
    storyFocus: '本ページの核心',
    storyNext: '次への伏線',
    tableVer: '世代',
    tableParams: 'パラメータ',
    tablePedal: '両ペダル干渉',
    tableSteer: '実機ニューラル操舵',
    inspectVal50: 'Val-50 人間走行監査を拡大 (85vh)',
    quadWinner: '🏆 単体M4エッジ実戦勝者',
    quadPartial: '⚡ 部分適応の参考',
    quadBlocked: '⛔ 実機PS5では不可',
    quadZone: '60Hz エッジ実機ブラックボックス領域',
    closingThanks: 'ご清聴ありがとうございました · 質疑応答 Q&A！',
    col5: [
      '1. REAL +kf 実機映像',
      '2. 1-Step TF 教師あり1歩',
      '3. Pure AR 世界モデル自走',
      '4. Pure Drift 2.63× 誤差',
      '5. Opp-Act 逆操舵反事実 ~12×',
    ],
    widgetEnNotice: 'インタラクティブ実験はEN表示（スライド・ノート日本語）',
    liveDemo: 'LIVE DEMO',
    soundboardTitle: '48 kHz 実録音サウンドボード（実イベント vs ラジオ誤報を聴き比べ）',
    playSound: '再生',
    stopSound: '停止',
    realEventBadge: '実イベント',
    radioFpBadge: 'ラジオ誤報',
    expandClip: '拡大表示',
    telemetryTitle: 'FSM v213 衝突前スロットル遮断テレメトリ（R2 vs 距離）',
    navCondTitle: '8D nav_cond ナビ条件テンソル解剖（dim 0 .. 7）',
    zeroAtZeroBadge: 'Strict Zero-at-Zero 厳格ゼロ化',
    antiBlurTitle: '非ブラー因果実証（正操舵 +a vs 逆操舵 -a）',
    hsvWheelTitle: 'HSV 光流カラー環',
    flowRight: '赤/黄=右移動',
    flowLeft: '青/水=左移動',
    flowDown: '緑=下/接近',
    flowUp: '紫=上移動',
    flowZero: '黒=静止/FOE',
    liveFlowVideo: '実機フロー動画',
    flowSamplesBtn: (n) => `光流検証サンプル ${n}種`,
    qteWallTab: (n) => `自動ループ QTE ウォール (${n}本)`,
    fullVideosTab: 'フル2画面動画',
    antiBlurTab: (n) => `非ブラー拡大 (${n})`,
    matrixTab: '5×5 クロス行列',
  },
};

// =========================================================================
// Metric / Unit Localization (eliminates stray Trad-Chinese in EN/KR/JP!)
// =========================================================================
const METRIC_MAPS: Record<'en' | 'kr' | 'jp', [RegExp, string][]> = {
  en: [
    [/13 天 · 247 輪/g, '13d · 247 ep'],
    [/14 天 · 273 輪/g, '14d · 273 ep'],
    [/11\/11 賣車/g, '11/11 Sells'],
    [/6\/6 賣車/g, '6/6 Sells'],
    [/57\.9 天/g, '57.9 days'],
    [/0\.1 秒/g, '0.1 sec'],
    [/5 大階段/g, '5 Stages'],
    [/12 次轉折/g, '12 Pivots'],
    [/404K 幀/g, '404K Frames'],
    [/2,693 ms → 停損/g, '2,693 ms -> Halt'],
    [/4\.42 ms · 24 節點/g, '4.42 ms · 24 Nodes'],
    [/49\.27% 神經 · 6\/6 賣車/g, '49.27% Neural · 6/6 Sells'],
    [/6 步驟/g, '6 Steps'],
    [/24 節點/g, '24 Nodes'],
    [/0 秒重編/g, '0s Recompile'],
    [/42,692 幀/g, '42,692 Frames'],
    [/34 支/g, '34 Clips'],
    [/5× 暴擊/g, '5x Boost'],
    [/0 洩漏/g, '0 Leaks'],
    [/353 檔/g, '353 Files'],
    [/357,452 幀/g, '357,452 Frames'],
    [/雙踏板常互踩/g, 'Frequent R2+L2'],
    [/Shadow 輔佐/g, 'Shadow Assist'],
    [/10–13% 幽靈 L2/g, '10-13% Ghost L2'],
    [/6–12% \(E222 賣車\)/g, '6-12% (E222 Sells)'],
    [/連 23 輪 0\.0000%/g, '23 Rds 0.0000%'],
    [/連 48 輪 0\.0000%/g, '48 Rds 0.0000%'],
    [/49\.27% \(中彎 78\.1%\)/g, '49.27% (78.1% Turns)'],
    [/15\.4× 相關/g, '15.4x Corr r'],
    [/1\.54× 誤差 · 1\.94× 大/g, '1.54x MAE · 1.94x Params'],
    [/50 幀 · 5 類/g, '50 Frames · 5 Cats'],
    [/35 篇/g, '35 Papers'],
    [/0 開箱解/g, '0 Plug-and-Play'],
    [/8 條捷徑/g, '8 Shortcuts'],
    [/7 類音效/g, '7 Audio Classes'],
    [/17 技能/g, '17 Skills'],
    [/天/g, 'd'],
    [/輪/g, 'ep'],
    [/幀/g, 'f'],
    [/秒/g, 's'],
    [/節點/g, 'Nodes'],
    [/步驟/g, 'Steps'],
    [/賣車/g, 'Sells'],
    [/篇/g, 'Papers'],
  ],
  kr: [
    [/13 天 · 247 輪/g, '13일 · 247라운드'],
    [/14 天 · 273 輪/g, '14일 · 273라운드'],
    [/11\/11 賣車/g, '11/11 매각'],
    [/6\/6 賣車/g, '6/6 매각'],
    [/57\.9 天/g, '57.9일'],
    [/0\.1 秒/g, '0.1초'],
    [/5 大階段/g, '5단계'],
    [/12 次轉折/g, '12회 전환'],
    [/404K 幀/g, '404K 프레임'],
    [/2,693 ms → 停損/g, '2,693 ms → 중단'],
    [/4\.42 ms · 24 節點/g, '4.42 ms · 24노드'],
    [/49\.27% 神經 · 6\/6 賣車/g, '49.27% 신경 · 6/6 매각'],
    [/6 步驟/g, '6단계'],
    [/24 節點/g, '24노드'],
    [/0 秒重編/g, '0초 리컴파일'],
    [/42,692 幀/g, '42,692프레임'],
    [/34 支/g, '34개'],
    [/5× 暴擊/g, '5× 강화'],
    [/0 洩漏/g, '0 누출'],
    [/353 檔/g, '353파일'],
    [/357,452 幀/g, '357,452프레임'],
    [/雙踏板常互踩/g, '양 페달 충돌'],
    [/Shadow 輔佐/g, 'Shadow 보조'],
    [/10–13% 幽靈 L2/g, '10–13% 유령 L2'],
    [/6–12% \(E222 賣車\)/g, '6–12% (E222 매각)'],
    [/連 23 輪 0\.0000%/g, '연속 23R 0.0000%'],
    [/連 48 輪 0\.0000%/g, '연속 48R 0.0000%'],
    [/49\.27% \(中彎 78\.1%\)/g, '49.27% (중커브 78.1%)'],
    [/15\.4× 相關/g, '15.4× 상관 r'],
    [/1\.54× 誤差 · 1\.94× 大/g, '1.54× 오차 · 1.94× 크기'],
    [/50 幀 · 5 類/g, '50프레임 · 5분류'],
    [/35 篇/g, '35편'],
    [/0 開箱解/g, '0 즉시해법'],
    [/8 條捷徑/g, '8개 단축로'],
    [/7 類音效/g, '7종 음향'],
    [/17 技能/g, '17스킬'],
    [/天/g, '일'],
    [/輪/g, 'R'],
    [/幀/g, 'f'],
    [/秒/g, '초'],
    [/節點/g, '노드'],
    [/賣車/g, '매각'],
  ],
  jp: [
    [/13 天 · 247 輪/g, '13日 · 247周'],
    [/14 天 · 273 輪/g, '14日 · 273周'],
    [/11\/11 賣車/g, '11/11 売却'],
    [/6\/6 賣車/g, '6/6 売却'],
    [/57\.9 天/g, '57.9日'],
    [/0\.1 秒/g, '0.1秒'],
    [/5 大階段/g, '5段階'],
    [/12 次轉折/g, '12回転換'],
    [/404K 幀/g, '404Kフレーム'],
    [/2,693 ms → 停損/g, '2,693 ms → 損切り'],
    [/4\.42 ms · 24 節點/g, '4.42 ms · 24ノード'],
    [/49\.27% 神經 · 6\/6 賣車/g, '49.27% 操舵 · 6/6売却'],
    [/6 步驟/g, '6ステップ'],
    [/24 節點/g, '24ノード'],
    [/0 秒重編/g, '0秒再ビルド'],
    [/42,692 幀/g, '42,692フレーム'],
    [/34 支/g, '34本'],
    [/5× 暴擊/g, '5× 増幅'],
    [/0 洩漏/g, '0 漏洩'],
    [/353 檔/g, '353件'],
    [/357,452 幀/g, '357,452フレーム'],
    [/雙踏板常互踩/g, '両ペダル同時'],
    [/Shadow 輔佐/g, 'Shadow 補助'],
    [/10–13% 幽靈 L2/g, '10–13% 誤ブレーキ'],
    [/6–12% \(E222 賣車\)/g, '6–12% (E222 売却)'],
    [/連 23 輪 0\.0000%/g, '連続23周 0.0000%'],
    [/連 48 輪 0\.0000%/g, '連続48周 0.0000%'],
    [/49\.27% \(中彎 78\.1%\)/g, '49.27% (中カーブ78.1%)'],
    [/15\.4× 相關/g, '15.4× 相関r'],
    [/1\.54× 誤差 · 1\.94× 大/g, '1.54× 誤差 · 1.94× 規模'],
    [/50 幀 · 5 類/g, '50枚 · 5分類'],
    [/35 篇/g, '35本'],
    [/0 開箱解/g, '0 即導入解'],
    [/8 條捷徑/g, '8つの近道'],
    [/7 類音效/g, '7種音響'],
    [/17 技能/g, '17スキル'],
    [/天/g, '日'],
    [/輪/g, '周'],
    [/幀/g, 'f'],
    [/秒/g, '秒'],
    [/節點/g, 'ノード'],
    [/賣車/g, '売却'],
  ],
};

export function localizeMetric(raw: string | Record<string, any> | undefined | null, lang: SlideLang): string {
  if (!raw) return '';
  if (typeof raw === 'object') {
    return pickText(raw, lang);
  }
  if (lang === 'zh') return raw;
  // Already native Korean (Hangul) or Japanese (Kana) — never mutate with ZH-unit regexes!
  if ((lang === 'kr' && /[\uac00-\ud7af]/.test(raw)) || (lang === 'jp' && /[\u3040-\u30ff]/.test(raw))) {
    return raw.trim();
  }
  let out = raw;
  for (const [re, rep] of METRIC_MAPS[lang]) {
    out = out.replace(re, rep);
  }
  if (lang === 'en') {
    return out.replace(/[\u4e00-\u9fff]+/g, '').replace(/\s{2,}/g, ' ').trim();
  }
  if (lang === 'kr') {
    return out.replace(/[\u4e00-\u9fff]+/g, '').replace(/\s{2,}/g, ' ').trim();
  }
  return out.trim();
}

function langAliases(lang: SlideLang): string[] {
  if (lang === 'kr') return ['kr', 'ko', 'en', 'zh'];
  if (lang === 'jp') return ['jp', 'ja', 'en', 'zh'];
  if (lang === 'en') return ['en', 'zh'];
  return ['zh', 'en'];
}

export function pickText(val: any, lang: SlideLang): string {
  if (!val) return '';
  if (typeof val === 'string') return localizeMetric(val, lang);
  if (typeof val === 'object' && !Array.isArray(val)) {
    for (const key of langAliases(lang)) {
      if (typeof val[key] === 'string' && val[key].trim().length > 0) {
        return val[key];
      }
    }
  }
  return '';
}

export function pickList(val: any, lang: SlideLang): string[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((item) => (typeof item === 'string' ? item : pickText(item, lang))).filter(Boolean);
  }
  if (typeof val === 'object') {
    for (const key of langAliases(lang)) {
      if (Array.isArray(val[key]) && val[key].length > 0) {
        return val[key].map((item: any) => (typeof item === 'string' ? item : pickText(item, lang))).filter(Boolean);
      }
    }
  }
  return [];
}

// =========================================================================
// Schema-Resilient Overlay Merger for `slides_translations_kr_jp.json`
// Supports:
//  (1) { kr: { deck?, acts?, slides: { "slide-01": {...} } | [...] }, jp: {...} }
//  (2) { acts: { "act-1": { kr, jp } } | [...], slides: { "slide-01": { kr: {...}, jp: {...} } | { title: { kr, jp }, ... } } }
//  (3) Inline { zh, en, kr, jp } already embedded in `slides_deck.json`
// =========================================================================
function isLangMap(obj: any): boolean {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const keys = Object.keys(obj);
  if (keys.length === 0) return false;
  return keys.every((k) => k === 'zh' || k === 'en' || k === 'kr' || k === 'ko' || k === 'jp' || k === 'ja');
}

function deepMergeForLang(base: any, patch: any, lang: SlideLang): any {
  if (patch === undefined || patch === null) return base;
  if (typeof patch === 'string') {
    if (isLangMap(base)) return { ...base, [lang]: patch };
    if (base === undefined || base === null) return { [lang]: patch };
    return patch;
  }
  if (Array.isArray(patch)) {
    // Array of strings patching a bilingual string-array map `{ zh: [...], en: [...] }`
    if (patch.every((x) => typeof x === 'string') && isLangMap(base)) {
      return { ...base, [lang]: patch };
    }
    if (!Array.isArray(base)) return patch;
    return base.map((item, idx) => {
      const pItem = patch[idx];
      return pItem !== undefined ? deepMergeForLang(item, pItem, lang) : item;
    });
  }
  if (typeof patch === 'object') {
    // Patch itself is `{ kr, jp }` leaf map
    if (isLangMap(patch)) {
      const alias = lang === 'kr' ? (patch.kr ?? patch.ko) : lang === 'jp' ? (patch.jp ?? patch.ja) : patch[lang];
      if (alias !== undefined) {
        if (isLangMap(base)) return { ...base, [lang]: alias };
        if (typeof base === 'string' && typeof alias === 'string') return alias;
        return { ...(typeof base === 'object' && base ? base : {}), [lang]: alias };
      }
      return base;
    }
    if (!base || typeof base !== 'object') return patch;
    const out: any = { ...base };
    for (const [k, v] of Object.entries(patch)) {
      if (k === 'slug' || k === 'slideNo' || k === 'id' || k === 'actNo') continue;
      out[k] = deepMergeForLang(base[k], v, lang);
    }
    return out;
  }
  return base;
}

function lookupByIdOrSlug(collection: any, idOrSlug: string, index: number, numKey?: number): any {
  if (!collection) return null;
  if (Array.isArray(collection)) {
    return (
      collection.find(
        (x: any) =>
          (idOrSlug && (x?.slug === idOrSlug || x?.id === idOrSlug)) ||
          (typeof numKey === 'number' && (x?.slideNo === numKey || x?.actNo === numKey))
      ) ?? collection[index] ?? null
    );
  }
  if (typeof collection === 'object') {
    return (
      collection[idOrSlug] ??
      (typeof numKey === 'number' ? collection[String(numKey)] ?? collection[`slide-${String(numKey).padStart(2, '0')}`] : null) ??
      null
    );
  }
  return null;
}

export function loadLocalizedDeck(baseDeck: any, lang: SlideLang): any {
  if (lang === 'zh' || lang === 'en') return baseDeck;
  const overlay = getSlideTranslationsOverlay();
  if (!overlay) return baseDeck;

  const langKey = lang === 'kr' ? (overlay.kr ? 'kr' : overlay.ko ? 'ko' : null) : overlay.jp ? 'jp' : overlay.ja ? 'ja' : null;
  const bucket = langKey ? overlay[langKey] : overlay;

  const deckPatch = bucket?.deck ?? (langKey ? bucket : null);
  const actsSource = bucket?.acts ?? overlay.acts;
  const slidesSource = bucket?.slides ?? overlay.slides;

  const mergedActs = (baseDeck.acts || []).map((act: any, idx: number) => {
    const rawPatch = lookupByIdOrSlug(actsSource, act.id, idx, act.actNo);
    const patch = rawPatch && (rawPatch[lang] || rawPatch[lang === 'kr' ? 'ko' : 'ja']) && !isLangMap(rawPatch)
      ? rawPatch[lang] ?? rawPatch[lang === 'kr' ? 'ko' : 'ja']
      : rawPatch;
    return patch ? deepMergeForLang(act, patch, lang) : act;
  });

  const mergedSlides = (baseDeck.slides || []).map((s: any, idx: number) => {
    const rawPatch = lookupByIdOrSlug(slidesSource, s.slug, idx, s.slideNo);
    const patch =
      rawPatch &&
      typeof rawPatch === 'object' &&
      (rawPatch[lang] || rawPatch[lang === 'kr' ? 'ko' : 'ja']) &&
      !isLangMap(rawPatch)
        ? rawPatch[lang] ?? rawPatch[lang === 'kr' ? 'ko' : 'ja']
        : rawPatch;
    return patch ? deepMergeForLang(s, patch, lang) : s;
  });

  return {
    ...baseDeck,
    coAuthor: deckPatch?.coAuthor ? deepMergeForLang(baseDeck.coAuthor, deckPatch.coAuthor, lang) : baseDeck.coAuthor,
    title: deckPatch?.title ? deepMergeForLang(baseDeck.title, deckPatch.title, lang) : baseDeck.title,
    subtitle: deckPatch?.subtitle ? deepMergeForLang(baseDeck.subtitle, deckPatch.subtitle, lang) : baseDeck.subtitle,
    acts: mergedActs,
    slides: mergedSlides,
  };
}
