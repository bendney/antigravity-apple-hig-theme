/**
 * Apple HIG Theme & Interaction Runtime (injected via CDP into Antigravity)
 * Safe under Trusted Types (uses createElement + textContent only).
 */
(function () {
  if (typeof window === 'undefined' || window.top !== window) return;

  const STATE = (window.__agAppleHigState = window.__agAppleHigState || {
    boot: null,
    observer: null,
    mediaQuery: null,
    mediaListenerBound: false,
    hostVerified: false,
    hostCheckTimer: null,
    rafPending: false,
    origHtmlClasses: null,
    origBodyClasses: null,
    metricsById: Object.create(null),
    lastRequestedCid: '',
    ctxCloseTimer: 0,
    ctxCardPinned: false,
    ctxCardVisible: false,
    ctxGlobalBound: false,
  });

  if (!STATE.metricsById) STATE.metricsById = Object.create(null);

  const THEME_CLASSES = ['dark', 'dark-theme', 'theme-dark', 'theme-light'];

  const PRESET_OPTIONS = [
    { id: 'native', labelZh: '原版', labelEn: 'Native' },
    { id: 'auto', labelZh: '跟随系统', labelEn: 'Auto' },
    { id: 'apple-light', labelZh: 'Mint 薄荷', labelEn: 'Mint' },
    { id: 'apple-sand', labelZh: 'Peach 蜜桃', labelEn: 'Peach' },
    { id: 'apple-graphite', labelZh: 'Lavender 冰紫', labelEn: 'Lavender' },
    { id: 'apple-dark', labelZh: 'Aurora 极光', labelEn: 'Aurora' },
    { id: 'apple-midnight', labelZh: 'Midnight 星空', labelEn: 'Midnight' },
  ];

  const LIGHT_PRESETS = new Set(['apple-light', 'apple-sand', 'apple-graphite']);
  const DARK_PRESETS = new Set(['apple-dark', 'apple-midnight']);

  function isAppleZh() {
    if (typeof window.__ag_is_zh_ui === 'function') {
      try { return Boolean(window.__ag_is_zh_ui()); } catch (_) {}
    }
    if (STATE.boot && typeof STATE.boot.i18n === 'boolean') {
      return STATE.boot.i18n;
    }
    return false;
  }

  function getPresetLabel(optOrId) {
    const opt = typeof optOrId === 'string' ? PRESET_OPTIONS.find((o) => o.id === optOrId) : optOrId;
    if (!opt) return String(optOrId || '');
    return isAppleZh() ? opt.labelZh : opt.labelEn;
  }

  function getAppleStrings() {
    if (isAppleZh()) {
      return {
        lang: 'zh',
        secAppearance: 'Apple 主题外观',
        subNative: '官方原版',
        subAutoPrefix: '跟随系统 · ',
        subFixedPrefix: '固定 · ',
        mutexTitle: '原生外观接管说明',
        mutexBody: '当前由 Apple HIG 主题接管界面外观，原生「Appearance」页中的 Theme / Light Theme / Dark Theme 选项已自动隐藏；切回「原版」即可恢复编辑。',
        appearanceBannerText: (name) => `主题与配色当前由 Apple HIG（${name}）接管。如需编辑原生主题，请在 Apple HIG 设置中切回「原版」。`,
        appearanceBannerBtn: '前往 Apple HIG 设置',
        secEffects: 'Apple 视觉增强',
        secEffectsHint: '2 项开关',
        swLiquidGlass: '液态玻璃',
        swLiquidGlassDesc: '设置窗、弹出菜单、输入框与顶栏启用通透毛玻璃材质；关闭切回纯色极简',
        swXcodeSyntax: 'Xcode 语法配色',
        swXcodeSyntaxDesc: '全 5 套浅/深色预设的代码块、行内代码与 Diff 应用 Xcode 语法高亮',
        fxSubTitle: '更多状态指示选项',
        swContextPill: 'Apple 上下文轻量胶囊',
        swContextPillDesc: '关闭下方 Codex Token 统计后可启用轻量化上下文胶囊',
        ctxReplacedNote: '当前已启用下方「实时会话状态与用量统计」，轻量胶囊已自动退让。',
        ctxReady: '上下文就绪',
        ctxCardTitleEmpty: '当前会话指标',
        ctxCardWaiting: '等待首轮响应',
        ctxCardEmptyDesc: '发送一条消息并收到响应后，这里将展示速度、耗时、净增输入、输出比例与上下文水位线。',
        ctxTurnTitle: '当前轮次',
        ctxTurnMeta: (turn, steps, dur) => `第${turn}轮  总${steps}步  共耗时${dur}`,
        ctxSpeedLbl: '生成速度',
        ctxSpeedStream: (s, e) => `流式 ${s} tok/s  |  端到端 ${e} tok/s`,
        ctxSpeedE2e: (e) => `端到端 ${e} tok/s`,
        ctxLatLbl: '响应耗时',
        ctxLatStream: (t, s, tot) => `TTFT ${t}s  |  流式 ${s}s  |  总计 ${tot}s`,
        ctxLatHold: (t, s, tot) => `等待 ${t}s  |  刷出 ${s}s  |  总计 ${tot}s`,
        ctxNetLbl: '本轮净增',
        ctxCacheRate: (r) => `缓存率 ${r}%`,
        ctxSplitLbl: '输出比例',
        ctxSplitUnreported: (tok) => `${tok} (含思考链)`,
        ctxThinkRatio: (p) => `思考链 ${p}%`,
        ctxRespRatio: (p) => `正文/工具 ${p}%`,
        ctxSessionTitle: '会话总计',
        ctxSessionMeta: (turns, calls) => `${turns} 轮提问 / ${calls} 次调用`,
        ctxAvgCache: '全轮次平均缓存 ',
        confirmQuestion: '待你选择 · 请在弹窗作答',
        confirmCommand: '等待确认 · 命令 / 权限审批',
        confirmApproval: '等待确认 · 权限 / 命令审批',
        confirmSubagent: '等待确认 · 子智能体审批',
        confirmPlan: '等待确认 · 执行计划',
        confirmPillSuffix: ' · 点击居中弹窗',
        confirmMinimizeBottom: '收起到底部',
        confirmLocate: '定位原文',
        confirmCollapse: '收起',
        confirmFallbackBody: '请确认是否继续当前操作',
      };
    }
    return {
      lang: 'en',
      secAppearance: 'Apple Theme Appearance',
      subNative: 'Official Native',
      subAutoPrefix: 'Auto · ',
      subFixedPrefix: 'Fixed · ',
      mutexTitle: 'Native Appearance Takeover',
      mutexBody: 'Apple HIG currently manages app appearance, so native Theme / Light Theme / Dark Theme controls in the Appearance tab are hidden. Switch back to Native to edit them.',
      appearanceBannerText: (name) => `Theme and color palettes are managed by Apple HIG (${name}). Switch to Native in Apple HIG settings to edit native themes.`,
      appearanceBannerBtn: 'Open Apple HIG Settings',
      secEffects: 'Apple Visual Effects',
      secEffectsHint: '2 toggles',
      swLiquidGlass: 'Liquid Glass',
      swLiquidGlassDesc: 'Enable frosted translucent glass on settings modal, popovers, composer, and titlebar; disable for solid surfaces',
      swXcodeSyntax: 'Xcode Syntax Highlighting',
      swXcodeSyntaxDesc: 'Apply Xcode Light & Dark syntax palettes to code blocks, inline code, and diffs across all 5 presets',
      fxSubTitle: 'More Status Options',
      swContextPill: 'Apple Compact Context Pill',
      swContextPillDesc: 'Lightweight context capsule available when Live Session Status & Telemetry below is disabled',
      ctxReplacedNote: 'Live Session Status & Telemetry below is active, so the compact context pill yields automatically.',
      ctxReady: 'Context ready',
      ctxCardTitleEmpty: 'Session Metrics',
      ctxCardWaiting: 'Waiting for first turn',
      ctxCardEmptyDesc: 'After your first response arrives, speed, latency, net input, output split, and context usage appear here.',
      ctxTurnTitle: 'Current Turn',
      ctxTurnMeta: (turn, steps, dur) => `Turn ${turn}  ·  ${steps} steps  ·  ${dur}`,
      ctxSpeedLbl: 'Speed',
      ctxSpeedStream: (s, e) => `Stream ${s} tok/s  |  E2E ${e} tok/s`,
      ctxSpeedE2e: (e) => `E2E ${e} tok/s`,
      ctxLatLbl: 'Latency',
      ctxLatStream: (t, s, tot) => `TTFT ${t}s  |  Stream ${s}s  |  Total ${tot}s`,
      ctxLatHold: (t, s, tot) => `Wait ${t}s  |  Flush ${s}s  |  Total ${tot}s`,
      ctxNetLbl: 'Net Input',
      ctxCacheRate: (r) => `Cache ${r}%`,
      ctxSplitLbl: 'Output Split',
      ctxSplitUnreported: (tok) => `${tok} (incl. thinking)`,
      ctxThinkRatio: (p) => `Thinking ${p}%`,
      ctxRespRatio: (p) => `Reply/Tools ${p}%`,
      ctxSessionTitle: 'Session Total',
      ctxSessionMeta: (turns, calls) => `${turns} turns / ${calls} calls`,
      ctxAvgCache: 'Avg cache ',
      confirmQuestion: 'Input needed · Respond in dialog',
      confirmCommand: 'Approval needed · Command / Permission',
      confirmApproval: 'Approval needed · Permission / Command',
      confirmSubagent: 'Approval needed · Subagent',
      confirmPlan: 'Confirmation needed · Plan',
      confirmPillSuffix: ' · Click to center',
      confirmMinimizeBottom: 'Minimize',
      confirmLocate: 'Locate',
      confirmCollapse: 'Collapse',
      confirmFallbackBody: 'Confirm whether to proceed with this action',
    };
  }

  const SF_SVG_NS = 'http://www.w3.org/2000/svg';
  const SF_ICON_REV = '7';

  const FINDER_FOLDER_NODES = [
    {
      tag: 'path',
      attrs: {
        d: 'M3.2 7.2A2.2 2.2 0 0 1 5.4 5h3.15c.62 0 1.21.26 1.63.72l.92 1.03h7.5a2.2 2.2 0 0 1 2.2 2.2v2.1H3.2V7.2Z',
        fill: 'var(--apple-folder-tab, color-mix(in srgb, var(--primary, #0D9488) 36%, transparent))',
        stroke: 'var(--apple-folder-stroke, color-mix(in srgb, var(--primary, #0D9488) 54%, transparent))',
        'stroke-width': '0.9',
        'stroke-linejoin': 'round',
      },
    },
    {
      tag: 'rect',
      attrs: {
        x: '2.6',
        y: '8.5',
        width: '18.8',
        height: '10.6',
        rx: '2.5',
        fill: 'var(--apple-folder-body, color-mix(in srgb, var(--primary, #0D9488) 18%, var(--card, #FFFFFF)))',
        stroke: 'var(--apple-folder-stroke, color-mix(in srgb, var(--primary, #0D9488) 58%, transparent))',
        'stroke-width': '1.05',
      },
    },
    {
      tag: 'path',
      attrs: {
        d: 'M4.9 9.7h14.2',
        fill: 'none',
        stroke: 'var(--apple-folder-specular, rgba(255, 255, 255, 0.78))',
        'stroke-width': '0.95',
        'stroke-linecap': 'round',
      },
    },
  ];

  const SF_GLYPHS = {
    eye: [
      { tag: 'path', attrs: { d: 'M2.6 12s3.5-5.6 9.4-5.6 9.4 5.6 9.4 5.6-3.5 5.6-9.4 5.6-9.4-5.6-9.4-5.6Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '2.75', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '0.95', fill: 'currentColor' } },
    ],
    lock: [
      { tag: 'rect', attrs: { x: '5.3', y: '10.4', width: '13.4', height: '9.4', rx: '2.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
      { tag: 'path', attrs: { d: 'M8.4 10.4V7.8a3.6 3.6 0 0 1 7.2 0v2.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
      { tag: 'circle', attrs: { cx: '12', cy: '15.1', r: '1.15', fill: 'currentColor' } },
    ],
    shieldCheck: [
      { tag: 'path', attrs: { d: 'M12 3.3l7 2.55v5.35c0 4.55-3.05 8.05-7 9.45-3.95-1.4-7-4.9-7-9.45V5.85l7-2.55Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linejoin': 'round' } },
      { tag: 'path', attrs: { d: 'M9.1 12.1l2.1 2.1 3.9-4.15', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    shieldAlert: [
      { tag: 'path', attrs: { d: 'M12 3.3l7 2.55v5.35c0 4.55-3.05 8.05-7 9.45-3.95-1.4-7-4.9-7-9.45V5.85l7-2.55Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linejoin': 'round' } },
      { tag: 'path', attrs: { d: 'M12 8.2v4.3', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' } },
      { tag: 'circle', attrs: { cx: '12', cy: '15.55', r: '1.05', fill: 'currentColor' } },
    ],
    infoCircle: [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '8.7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
      { tag: 'path', attrs: { d: 'M12 11.2v4.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round' } },
      { tag: 'circle', attrs: { cx: '12', cy: '8.15', r: '1', fill: 'currentColor' } },
    ],
    checkmark: [
      { tag: 'path', attrs: { d: 'M5.6 12.6l4.1 4.1 8.8-9.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.95', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    chevronRight: [
      { tag: 'path', attrs: { d: 'M9.2 6.2L15 12l-5.8 5.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    chevronDown: [
      { tag: 'path', attrs: { d: 'M6.2 9.2L12 15l5.8-5.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    reviewDoc: [
      { tag: 'path', attrs: { d: 'M7.5 4.2h6.2l3.8 3.8v11.3a1.5 1.5 0 0 1-1.5 1.5H7.5A1.5 1.5 0 0 1 6 19.3V5.7a1.5 1.5 0 0 1 1.5-1.5Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linejoin': 'round' } },
      { tag: 'path', attrs: { d: 'M13.5 4.4v3.8h3.8M9.5 13h5M12 10.5v5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' } },
    ],
    arrowDown: [
      { tag: 'path', attrs: { d: 'M12 5.2v13.6M6.8 13.6L12 18.8l5.2-5.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    plus: [
      { tag: 'path', attrs: { d: 'M12 5.5v13M5.5 12h13', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round' } },
    ],
    xmark: [
      { tag: 'path', attrs: { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.85', 'stroke-linecap': 'round' } },
    ],
    search: [
      { tag: 'circle', attrs: { cx: '10.8', cy: '10.8', r: '5.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.85' } },
      { tag: 'line', attrs: { x1: '15.2', y1: '15.2', x2: '19.6', y2: '19.6', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' } },
    ],
    ellipsis: [
      { tag: 'circle', attrs: { cx: '6', cy: '12', r: '1.45', fill: 'currentColor' } },
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1.45', fill: 'currentColor' } },
      { tag: 'circle', attrs: { cx: '18', cy: '12', r: '1.45', fill: 'currentColor' } },
    ],
    docText: [
      { tag: 'rect', attrs: { x: '5.5', y: '4.2', width: '13', height: '15.6', rx: '2.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
      { tag: 'path', attrs: { d: 'M8.8 9.2h6.4M8.8 12.4h6.4M8.8 15.6h4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' } },
    ],
    historyClock: [
      { tag: 'path', attrs: { d: 'M5.2 9.4a7.4 7.4 0 1 1-.6 4.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round' } },
      { tag: 'path', attrs: { d: 'M4.4 5.4v4h4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      { tag: 'path', attrs: { d: 'M12 8.4v3.8l2.5 1.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    viewUsage: [
      { tag: 'path', attrs: { d: 'M5.5 16.5a7.5 7.5 0 1 1 13 0', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round' } },
      { tag: 'path', attrs: { d: 'M12 13.2l3.8-3.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' } },
      { tag: 'circle', attrs: { cx: '12', cy: '13.5', r: '1.4', fill: 'currentColor' } },
    ],
    filterLines: [
      { tag: 'path', attrs: { d: 'M4.5 7h15M7.2 12h9.6M10 17h4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round' } },
    ],
    chatBubble: [
      { tag: 'path', attrs: { d: 'M5.2 7.2a2.4 2.4 0 0 1 2.4-2.4h8.8a2.4 2.4 0 0 1 2.4 2.4v6.6a2.4 2.4 0 0 1-2.4 2.4h-5.8l-3.4 2.8v-2.8h-.6A2.4 2.4 0 0 1 5.2 13.8V7.2Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linejoin': 'round' } },
    ],
    pencil: [
      { tag: 'path', attrs: { d: 'M15.4 5.2l3.4 3.4-9.8 9.8-4.2.8.8-4.2 9.8-9.8Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linejoin': 'round' } },
      { tag: 'path', attrs: { d: 'M13.5 7.1l3.4 3.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' } },
    ],
    pin: [
      { tag: 'path', attrs: { d: 'M9 4.8h6l-1 4.6 2.5 2.4v1.4H12.8v5.6l-.8 1.2-.8-1.2v-5.6H7.5v-1.4L10 9.4 9 4.8Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.55', 'stroke-linejoin': 'round' } },
    ],
    archive: [
      { tag: 'rect', attrs: { x: '4.2', y: '5.2', width: '15.6', height: '3.6', rx: '1', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
      { tag: 'path', attrs: { d: 'M5.6 8.8v8.4a1.6 1.6 0 0 0 1.6 1.6h9.6a1.6 1.6 0 0 0 1.6-1.6V8.8M10 12.6h4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
    ],
    splitPane: [
      { tag: 'rect', attrs: { x: '3.5', y: '4.5', width: '17', height: '15', rx: '2.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
      { tag: 'line', attrs: { x1: '12', y1: '4.8', x2: '12', y2: '19.2', stroke: 'currentColor', 'stroke-width': '1.55' } },
    ],
    copyDoc: [
      { tag: 'rect', attrs: { x: '8.5', y: '8.5', width: '10.5', height: '11.5', rx: '2.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' } },
      { tag: 'path', attrs: { d: 'M15.5 8.2V6.3A2 2 0 0 0 13.5 4.3H7A2 2 0 0 0 5 6.3v9.2a2 2 0 0 0 2 2h1.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round' } },
    ],
    puzzlePiece: [
      { tag: 'path', attrs: { d: 'M6.5 8.2h2.8a1.9 1.9 0 1 1 3.6 0h3.6a1.5 1.5 0 0 1 1.5 1.5v2.9a1.9 1.9 0 1 1 0 3.6v2.1a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 18.3V9.7a1.5 1.5 0 0 1 1.5-1.5Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linejoin': 'round' } },
    ],
    quoteBubble: [
      { tag: 'path', attrs: { d: 'M6 10.2A2.4 2.4 0 0 1 8.4 7.8h1a1.2 1.2 0 0 1 1.2 1.2v2.4c0 2-.9 3.5-2.6 4.4M13.6 10.2A2.4 2.4 0 0 1 16 7.8h1a1.2 1.2 0 0 1 1.2 1.2v2.4c0 2-.9 3.5-2.6 4.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
    ],
    subagentNode: [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '8.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.55', opacity: '0.85' } },
      { tag: 'circle', attrs: { cx: '12', cy: '9.4', r: '2.1', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.55' } },
      { tag: 'path', attrs: { d: 'M8.1 16.2a4.3 4.3 0 0 1 7.8 0', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.55', 'stroke-linecap': 'round' } },
    ],
  };

  const MATERIAL_GLYPH_PREFIXES = [
    { prefix: 'M517.85-480', key: 'chevronRight', mirror: true },
    { prefix: 'M480-357.85', key: 'chevronDown', mirror: true },
    { prefix: 'M502.92-344.77', key: 'shieldAlert', mirror: false },
    { prefix: 'M450-290h60', key: 'infoCircle', mirror: false },
    { prefix: 'M382-339.38', key: 'checkmark', mirror: false },
    { prefix: 'M510-530h60', key: 'reviewDoc', mirror: false },
    { prefix: 'M450-780v485', key: 'arrowDown', mirror: false },
    { prefix: 'M450-450H250', key: 'plus', mirror: false },
    { prefix: 'M480-437.85', key: 'xmark', mirror: false },
    { prefix: 'M781.69-136.92', key: 'search', mirror: false },
    { prefix: 'M480-189.23', key: 'ellipsis', mirror: false },
    { prefix: 'M330-250H630', key: 'docText', mirror: false },
    { prefix: 'M557.69-570.15', key: 'historyClock', mirror: false },
    { prefix: 'M479.04-325.92', key: 'viewUsage', mirror: false },
    { prefix: 'M411.15-260', key: 'filterLines', mirror: false },
    { prefix: 'M100-118.46', key: 'chatBubble', mirror: false },
    { prefix: 'M172.31-180', key: 'finderFolder', nodes: FINDER_FOLDER_NODES, mirror: false },
    { prefix: 'M170-180', key: 'finderFolder', nodes: FINDER_FOLDER_NODES, mirror: false },
    { prefix: 'M200-200h50.46', key: 'pencil', mirror: false },
    { prefix: 'M620-471.54', key: 'pin', mirror: false },
    { prefix: 'M480-256.16', key: 'archive', mirror: false },
    { prefix: 'M760-760h-0.62', key: 'splitPane', mirror: false },
    { prefix: 'M362.31-260', key: 'copyDoc', mirror: false },
    { prefix: 'M208.85-197.69', key: 'puzzlePiece', mirror: false },
    { prefix: 'M13.16 4.832', key: 'quoteBubble', mirror: false },
    { prefix: 'M331.86-129.92', key: 'subagentNode', mirror: false },
  ];

  const SF_ICON_SPECS = [
    {
      selector: '[data-testid="sidebar-toggle"]',
      size: 16,
      nodes: [
        { tag: 'rect', attrs: { x: '2.5', y: '4', width: '19', height: '16', rx: '3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' } },
        { tag: 'line', attrs: { x1: '8.5', y1: '4.5', x2: '8.5', y2: '19.5', stroke: 'currentColor', 'stroke-width': '1.6' } },
        { tag: 'line', attrs: { x1: '4.8', y1: '8.2', x2: '6.6', y2: '8.2', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' } },
        { tag: 'line', attrs: { x1: '4.8', y1: '11.4', x2: '6.6', y2: '11.4', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' } },
        { tag: 'line', attrs: { x1: '4.8', y1: '14.6', x2: '6.6', y2: '14.6', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Go Back"], [data-ag-orig-aria-label="Go Back"], [aria-label="后退"])',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M14.8 5.2L8.2 12l6.6 6.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Go Forward"], [data-ag-orig-aria-label="Go Forward"], [aria-label="前进"])',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M9.2 5.2L15.8 12l-6.6 6.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="sidebar-search-button"]',
      size: 15,
      nodes: [
        { tag: 'circle', attrs: { cx: '10.8', cy: '10.8', r: '5.8', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.85' } },
        { tag: 'line', attrs: { x1: '15.2', y1: '15.2', x2: '19.6', y2: '19.6', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="new-conversation-button"]',
      size: 18,
      nodes: [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9.5', fill: 'currentColor' } },
        { tag: 'path', attrs: { d: 'M12 8.2v7.6M8.2 12h7.6', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '2', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="automations-button"]',
      size: 19,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.14' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75' } },
        { tag: 'path', attrs: { d: 'M12 8.7v3.5l2.4 1.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="sidebar-navigation-items"] a[href="/customizations"]',
      size: 19,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.13' } },
        { tag: 'path', attrs: { d: 'M10.8 5.6l1.2 3.3 3.3 1.2-3.3 1.2-1.2 3.3-1.2-3.3-3.3-1.2 3.3-1.2 1.2-3.3z', fill: 'currentColor' } },
        { tag: 'path', attrs: { d: 'M16.2 13.4l.65 1.85 1.85.65-1.85.65-.65 1.85-.65-1.85-1.85-.65 1.85-.65.65-1.85z', fill: 'currentColor', opacity: '0.85' } },
      ],
    },
    {
      selector: '[data-testid="settings-button"]',
      size: 19,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.13' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '2.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' } },
        { tag: 'path', attrs: { d: 'M12 5.4v1.6M12 17v1.6M5.4 12H7M17 12h1.6M7.3 7.3l1.1 1.1M15.6 15.6l1.1 1.1M16.7 7.3l-1.1 1.1M8.4 15.6l-1.1 1.1', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.45', opacity: '0.9' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Display Options"], [data-ag-orig-aria-label="Display Options"])',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M4 7h16M4 12h16M4 17h16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
        { tag: 'circle', attrs: { cx: '9', cy: '7', r: '1.7', fill: 'var(--sidebar, #EFF1F7)', stroke: 'currentColor', 'stroke-width': '1.65' } },
        { tag: 'circle', attrs: { cx: '15.5', cy: '12', r: '1.7', fill: 'var(--sidebar, #EFF1F7)', stroke: 'currentColor', 'stroke-width': '1.65' } },
        { tag: 'circle', attrs: { cx: '10.5', cy: '17', r: '1.7', fill: 'var(--sidebar, #EFF1F7)', stroke: 'currentColor', 'stroke-width': '1.65' } },
      ],
    },
    {
      selector: '[data-testid="sidebar-add-project-button"]',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M3 7.5A2 2 0 0 1 5 5.5h3.2c.55 0 1.08.23 1.45.64l.95 1.06H19a2 2 0 0 1 2 2v7.3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linejoin': 'round' } },
        { tag: 'path', attrs: { d: 'M12 10.7v4.6M9.7 13h4.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="project-header-icon"]',
      size: 17,
      nodes: FINDER_FOLDER_NODES,
    },
    {
      selector: '[data-testid="titlebar-more-actions"]',
      size: 16,
      nodes: [
        { tag: 'circle', attrs: { cx: '6', cy: '12', r: '1.5', fill: 'currentColor' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1.5', fill: 'currentColor' } },
        { tag: 'circle', attrs: { cx: '18', cy: '12', r: '1.5', fill: 'currentColor' } },
      ],
    },
    {
      selector: '[data-testid="toggle-overview-panel"]',
      size: 16,
      nodes: [
        { tag: 'rect', attrs: { x: '3', y: '4.2', width: '18', height: '15.6', rx: '3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' } },
        { tag: 'circle', attrs: { cx: '7.5', cy: '9', r: '1', fill: 'currentColor' } },
        { tag: 'line', attrs: { x1: '10.5', y1: '9', x2: '16.8', y2: '9', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' } },
        { tag: 'circle', attrs: { cx: '7.5', cy: '12.5', r: '1', fill: 'currentColor' } },
        { tag: 'line', attrs: { x1: '10.5', y1: '12.5', x2: '16.8', y2: '12.5', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' } },
        { tag: 'circle', attrs: { cx: '7.5', cy: '16', r: '1', fill: 'currentColor' } },
        { tag: 'line', attrs: { x1: '10.5', y1: '16', x2: '14.5', y2: '16', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="toggle-aux-sidebar"]',
      size: 16,
      nodes: [
        { tag: 'rect', attrs: { x: '2.5', y: '4', width: '19', height: '16', rx: '3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' } },
        { tag: 'line', attrs: { x1: '15.5', y1: '4.5', x2: '15.5', y2: '19.5', stroke: 'currentColor', 'stroke-width': '1.6' } },
        { tag: 'line', attrs: { x1: '17.4', y1: '8.5', x2: '19.1', y2: '8.5', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' } },
        { tag: 'line', attrs: { x1: '17.4', y1: '12', x2: '19.1', y2: '12', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Add context"], [data-ag-orig-aria-label="Add context"])',
      size: 16,
      nodes: [
        { tag: 'path', attrs: { d: 'M12 5.5v13M5.5 12h13', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Record voice memo"], [data-ag-orig-aria-label="Record voice memo"])',
      size: 16,
      nodes: [
        { tag: 'rect', attrs: { x: '9', y: '3.8', width: '6', height: '10.2', rx: '3', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75' } },
        { tag: 'path', attrs: { d: 'M6.2 11.4a5.8 5.8 0 0 0 11.6 0M12 17.2v3M9.2 20.2h5.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="input-cancel-button"]',
      size: 13,
      nodes: [
        { tag: 'rect', attrs: { x: '5.2', y: '5.2', width: '13.6', height: '13.6', rx: '3.2', fill: 'currentColor' } },
      ],
    },
    {
      selector: '[data-testid="overview-panel-row-review"]',
      size: 19,
      firstOnly: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.13' } },
        { tag: 'rect', attrs: { x: '6.2', y: '5.5', width: '11.6', height: '13', rx: '2.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
        { tag: 'path', attrs: { d: 'M9 10h6M9 13.4h4.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="overview-panel-row-files"]',
      size: 19,
      firstOnly: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.14' } },
        { tag: 'path', attrs: { d: 'M5.5 8.5A1.6 1.6 0 0 1 7.1 6.9h2.6c.48 0 .93.2 1.24.56l.66.74h5.3a1.6 1.6 0 0 1 1.6 1.6v5.8a1.6 1.6 0 0 1-1.6 1.6H7.1a1.6 1.6 0 0 1-1.6-1.6V8.5Z', fill: 'currentColor', opacity: '0.92' } },
      ],
    },
    {
      selector: '[data-testid="overview-panel-row-terminal"]',
      size: 19,
      firstOnly: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.14' } },
        { tag: 'path', attrs: { d: 'M6.8 9l3.3 3-3.3 3M11.8 15h5.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="overview-panel-row-plugins"]',
      size: 19,
      firstOnly: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: 'currentColor', opacity: '0.13' } },
        { tag: 'path', attrs: { d: 'M12 5.6l5.4 3v6.8l-5.4 3-5.4-3V8.6l5.4-3Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linejoin': 'round' } },
        { tag: 'path', attrs: { d: 'M6.8 8.8L12 11.7l5.2-2.9M12 11.7v6.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="cascade-system-message-toolbar"] button:is([aria-label="Copy"], [data-ag-orig-aria-label="Copy"]), [data-testid="user-message-actions"] button:is([aria-label="Copy"], [data-ag-orig-aria-label="Copy"])',
      size: 15,
      nodes: [
        { tag: 'rect', attrs: { x: '8.5', y: '8.5', width: '10.5', height: '11.5', rx: '2.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' } },
        { tag: 'path', attrs: { d: 'M15.5 8.2V6.3A2 2 0 0 0 13.5 4.3H7A2 2 0 0 0 5 6.3v9.2a2 2 0 0 0 2 2h1.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="user-message-actions"] [data-testid="revert-button"]',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M8.5 7.5L4.5 11l4 3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
        { tag: 'path', attrs: { d: 'M5 11h8.8a4.7 4.7 0 0 1 0 9.4H11', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Good response"], [data-ag-orig-aria-label="Good response"])',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M7 10.6v8.2M4.5 10.6h2.5v8.2H4.5a1 1 0 0 1-1-1v-6.2a1 1 0 0 1 1-1Zm2.5 0l3.2-6a1.7 1.7 0 0 1 3 .9v3.6h4.2a1.7 1.7 0 0 1 1.67 2l-1 5.6a2 2 0 0 1-1.97 1.65H7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Bad response"], [data-ag-orig-aria-label="Bad response"])',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M7 13.4V5.2M4.5 13.4h2.5V5.2H4.5a1 1 0 0 0-1 1v6.2a1 1 0 0 0 1 1Zm2.5 0l3.2 6a1.7 1.7 0 0 0 3-.9v-3.6h4.2a1.7 1.7 0 0 0 1.67-2l-1-5.6A2 2 0 0 0 16.1 6.5H7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-General"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#8E8E93' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '2.3', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.6' } },
        { tag: 'path', attrs: { d: 'M12 5.6v1.6M12 16.8v1.6M5.6 12h1.6M16.8 12h1.6M7.5 7.5l1.1 1.1M15.4 15.4l1.1 1.1M16.5 7.5l-1.1 1.1M8.6 15.4l-1.1 1.1', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.55', 'stroke-linecap': 'round' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '4.8', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.35', opacity: '0.92' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-App"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#007AFF' } },
        { tag: 'rect', attrs: { x: '5.8', y: '6.5', width: '12.4', height: '11', rx: '2.2', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.65' } },
        { tag: 'line', attrs: { x1: '6.2', y1: '9.8', x2: '17.8', y2: '9.8', stroke: '#FFFFFF', 'stroke-width': '1.45' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Appearance"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#5856D6' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '5.5', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.65' } },
        { tag: 'path', attrs: { d: 'M12 6.5a5.5 5.5 0 0 1 0 11V6.5Z', fill: '#FFFFFF' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Shortcuts"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#636366' } },
        { tag: 'path', attrs: { d: 'M9 9V7.3A1.8 1.8 0 1 0 7.2 9H9Zm6 0h1.8A1.8 1.8 0 1 0 15 7.3V9Zm-6 6H7.2A1.8 1.8 0 1 0 9 16.7V15Zm6 0v1.7a1.8 1.8 0 1 0 1.8-1.7H15ZM9 9h6v6H9V9Z', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.55', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Notifications"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#FF3B30' } },
        { tag: 'path', attrs: { d: 'M12 6a3.8 3.8 0 0 0-3.8 3.8v2.4l-1.1 2h9.8l-1.1-2V9.8A3.8 3.8 0 0 0 12 6Zm-1.5 9.8a1.5 1.5 0 0 0 3 0', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.65', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Models"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#AF52DE' } },
        { tag: 'path', attrs: { d: 'M10.8 5.8l1.15 3.1 3.1 1.15-3.1 1.15-1.15 3.1-1.15-3.1-3.1-1.15 3.1-1.15 1.15-3.1z', fill: '#FFFFFF' } },
        { tag: 'path', attrs: { d: 'M16 13.5l.6 1.65 1.65.6-1.65.6-.6 1.65-.6-1.65-1.65-.6 1.65-.6.6-1.65z', fill: '#FFFFFF', opacity: '0.9' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Browser"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#0A84FF' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '5.5', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.6' } },
        { tag: 'polygon', attrs: { points: '14.6,9.4 13,13 9.4,14.6 11,11', fill: '#FFFFFF' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Environment"], [data-testid="settings-nav-item-Credentials"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#00C7BE' } },
        { tag: 'path', attrs: { d: 'M7 9.2l2.8 2.8L7 14.8M11.6 15.2h5.2', fill: 'none', stroke: '#FFFFFF', 'stroke-width': '1.85', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Conversations"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#34C759' } },
        { tag: 'path', attrs: { d: 'M6.8 8.2a2 2 0 0 1 2-2h6.4a2 2 0 0 1 2 2v4.8a2 2 0 0 1-2 2h-3.6L8.4 17.6V15h-.6a2 2 0 0 1-1-1.8V8.2Z', fill: '#FFFFFF' } },
      ],
    },
    {
      selector: '[data-testid="settings-nav-item-Provide Feedback"]',
      size: 18,
      prependIfMissing: true,
      nodes: [
        { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#30B0C7' } },
        { tag: 'path', attrs: { d: 'M12 17.2s-5.2-3.2-5.2-6.7a3 3 0 0 1 5.2-2 3 3 0 0 1 5.2 2c0 3.5-5.2 6.7-5.2 6.7Z', fill: '#FFFFFF' } },
      ],
    },
    {
      selector: '[data-testid="sidebar-add-project-button"]',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M3.2 7.5A1.8 1.8 0 0 1 5 5.7h3.2c.55 0 1.07.24 1.43.65l.92 1.05H19a1.8 1.8 0 0 1 1.8 1.8v7.6a1.8 1.8 0 0 1-1.8 1.8H5a1.8 1.8 0 0 1-1.8-1.8V7.5Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linejoin': 'round' } },
        { tag: 'path', attrs: { d: 'M12 10.6v4.6M9.7 12.9h4.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Display Options"], [data-ag-orig-aria-label="Display Options"])',
      size: 15,
      nodes: [
        { tag: 'path', attrs: { d: 'M4.5 7.5h15M4.5 12h15M4.5 16.5h15', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
        { tag: 'circle', attrs: { cx: '9', cy: '7.5', r: '1.7', fill: 'var(--sidebar, #FFFFFF)', stroke: 'currentColor', 'stroke-width': '1.6' } },
        { tag: 'circle', attrs: { cx: '15', cy: '12', r: '1.7', fill: 'var(--sidebar, #FFFFFF)', stroke: 'currentColor', 'stroke-width': '1.6' } },
        { tag: 'circle', attrs: { cx: '10.5', cy: '16.5', r: '1.7', fill: 'var(--sidebar, #FFFFFF)', stroke: 'currentColor', 'stroke-width': '1.6' } },
      ],
    },
    {
      selector: 'button:is([aria-label="New Conversation in Project"], [data-ag-orig-aria-label="New Conversation in Project"])',
      size: 14,
      nodes: [
        { tag: 'path', attrs: { d: 'M12 5.5v13M5.5 12h13', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.85', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: 'button:is([aria-label="Project options"], [data-ag-orig-aria-label="Project options"]), [data-testid="conversation-kebab"]',
      size: 14,
      nodes: [
        { tag: 'circle', attrs: { cx: '6.2', cy: '12', r: '1.45', fill: 'currentColor' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1.45', fill: 'currentColor' } },
        { tag: 'circle', attrs: { cx: '17.8', cy: '12', r: '1.45', fill: 'currentColor' } },
      ],
    },
    {
      selector: '[data-testid="conversation-archive-button"]',
      size: 14,
      nodes: [
        { tag: 'rect', attrs: { x: '4.2', y: '5.2', width: '15.6', height: '3.6', rx: '1', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65' } },
        { tag: 'path', attrs: { d: 'M5.6 8.8v8.4a1.6 1.6 0 0 0 1.6 1.6h9.6a1.6 1.6 0 0 0 1.6-1.6V8.8M10 12.6h4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round' } },
      ],
    },
    {
      selector: '[data-testid="conversation-pin-button"]',
      size: 14,
      nodes: [
        { tag: 'path', attrs: { d: 'M9 4.8h6l-1 4.6 2.5 2.4v1.4H12.8v5.6l-.8 1.2-.8-1.2v-5.6H7.5v-1.4L10 9.4 9 4.8Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.55', 'stroke-linejoin': 'round' } },
      ],
    },
  ];

  function createSfSvg(size, nodes) {
    const svg = document.createElementNS(SF_SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('data-apple-sf-icon', '1');
    svg.setAttribute('data-apple-sf-rev', SF_ICON_REV);
    for (const n of nodes) {
      const child = document.createElementNS(SF_SVG_NS, n.tag);
      for (const [k, v] of Object.entries(n.attrs)) {
        child.setAttribute(k, v);
      }
      svg.appendChild(child);
    }
    return svg;
  }

  function swapSvgNode(container, origSvg, size, nodes, prependIfMissing) {
    if (!container) return;
    const oldWrapper = container.querySelector('.apple-set-ico');
    const targetAnchor = origSvg || oldWrapper;

    if (origSvg) {
      origSvg.setAttribute('data-apple-orig-icon', '1');
    }

    const existingCurrent = container.querySelectorAll(`svg[data-apple-sf-icon="1"][data-apple-sf-rev="${SF_ICON_REV}"]`);
    container.querySelectorAll(`svg[data-apple-sf-icon="1"]:not([data-apple-sf-rev="${SF_ICON_REV}"])`).forEach((stale) => stale.remove());
    if (existingCurrent.length > 1) {
      for (let i = 1; i < existingCurrent.length; i += 1) existingCurrent[i].remove();
    }
    if (existingCurrent.length >= 1) {
      if (oldWrapper && !oldWrapper.contains(existingCurrent[0])) oldWrapper.remove();
      return;
    }

    if (oldWrapper && oldWrapper.parentNode) {
      const sfSvg = createSfSvg(size, nodes);
      oldWrapper.parentNode.insertBefore(sfSvg, oldWrapper.nextSibling);
      oldWrapper.remove();
    } else if (targetAnchor && targetAnchor.parentNode) {
      const sfSvg = createSfSvg(size, nodes);
      targetAnchor.parentNode.insertBefore(sfSvg, targetAnchor.nextSibling);
    } else if (prependIfMissing) {
      const sfSvg = createSfSvg(size, nodes);
      container.insertBefore(sfSvg, container.firstChild || null);
    }
  }

  function resolveNativeSvgSizeFromMeta(origSvg) {
    if (!origSvg) return 15;
    const attrW = parseInt(origSvg.getAttribute('width') || '0', 10);
    if (attrW >= 10 && attrW <= 24) return attrW;
    const cls = String(origSvg.getAttribute('class') || '');
    if (/\b(?:w|size)-\[(\d+)px\]/.test(cls)) return Math.max(12, Math.min(20, parseInt(RegExp.$1, 10)));
    if (/\b(?:w|h|size)-3\.5\b/.test(cls)) return 14;
    if (/\b(?:w|h|size)-3\b/.test(cls)) return 12;
    if (/\b(?:w|h|size)-4\b/.test(cls)) return 16;
    if (/\b(?:w|h|size)-5\b/.test(cls)) return 18;
    if (/\b(?:w|h|size)-6\b/.test(cls)) return 20;
    return 0;
  }

  function resolveNativeSvgSize(origSvg) {
    const meta = resolveNativeSvgSizeFromMeta(origSvg);
    if (meta > 0) return meta;
    if (!origSvg) return 15;
    const rect = origSvg.getBoundingClientRect();
    if (rect.width >= 10 && rect.width <= 24) return Math.round(rect.width);
    return origSvg.getAttribute('viewBox') === '0 0 16 16' ? 16 : 15;
  }

  function extractMirroredIconClasses(origSvg) {
    if (!origSvg) return '';
    const raw = String(origSvg.getAttribute('class') || '');
    if (!raw) return '';
    return raw
      .split(/\s+/)
      .filter((c) => /^(?:absolute$|relative$|left-|right-|top-|bottom-|inset-|pointer-events-|translate-|[-]translate-|rotate-|[-]rotate-|origin-|transition-|duration-|ease-|opacity-|group-hover:|shrink-0$|text-|ml-|mr-|mx-|my-)/.test(c))
      .join(' ');
  }

  function replacePairedSvg(origSvg, size, nodes, key, mirrorClasses = false) {
    if (!origSvg || !origSvg.parentNode) return;
    origSvg.setAttribute('data-apple-orig-icon', '1');
    const rawOrigCls = String(origSvg.getAttribute('class') || '');
    const shouldMirror =
      mirrorClasses ||
      /\b(?:absolute|left-|right-|top-|bottom-|pointer-events-|text-muted-foreground|text-placeholder)\b/.test(rawOrigCls);
    const mirroredCls = shouldMirror ? extractMirroredIconClasses(origSvg) : '';
    const next = origSvg.nextElementSibling;
    if (
      next &&
      next.tagName &&
      next.tagName.toLowerCase() === 'svg' &&
      next.getAttribute('data-apple-sf-icon') === '1'
    ) {
      if (
        next.getAttribute('data-apple-sf-rev') === SF_ICON_REV &&
        (!key || next.getAttribute('data-apple-sf-key') === key)
      ) {
        if (shouldMirror && next.getAttribute('data-apple-mirrored') !== mirroredCls) {
          next.setAttribute('class', mirroredCls);
          next.setAttribute('data-apple-mirrored', mirroredCls);
        }
        return;
      }
      next.remove();
    }
    const sfSvg = createSfSvg(size, nodes);
    sfSvg.setAttribute('data-apple-sf-paired', '1');
    if (key) sfSvg.setAttribute('data-apple-sf-key', key);
    if (mirroredCls) {
      sfSvg.setAttribute('class', mirroredCls);
      sfSvg.setAttribute('data-apple-mirrored', mirroredCls);
    }
    origSvg.parentNode.insertBefore(sfSvg, origSvg.nextSibling);
  }

  function resolvePermissionKeyFromLabel(label) {
    const t = String(label || '').toLowerCase();
    if (t.includes('request review') || t.includes('every command requires approval')) return 'eye';
    if (t.includes('default') || t.includes('ask before sensitive')) return 'lock';
    if (t.includes('auto') || t.includes('automatically decide')) return 'shieldCheck';
    if (t.includes('turbo') || t.includes('run all commands')) return 'shieldAlert';
    return '';
  }

  function resolveGlyphForSvg(origSvg) {
    if (!origSvg) return null;
    const p = origSvg.querySelector('path');
    const d = p ? String(p.getAttribute('d') || '') : '';
    for (const rule of MATERIAL_GLYPH_PREFIXES) {
      if (d && d.startsWith(rule.prefix)) {
        return {
          key: rule.key,
          nodes: rule.nodes || SF_GLYPHS[rule.key],
          mirror: Boolean(rule.mirror),
        };
      }
    }
    // Check permission popup leading icons by row semantics when native SVG differs by option
    const permRow = origSvg.closest('[role="menuitem"], [role="option"], [role="menuitemradio"], button, [tabindex]');
    if (permRow && permRow.querySelector('svg:not([data-apple-sf-icon="1"])') === origSvg) {
      const pKey = resolvePermissionKeyFromLabel(permRow.textContent);
      if (pKey && SF_GLYPHS[pKey]) {
        return { key: 'perm-' + pKey, nodes: SF_GLYPHS[pKey], mirror: false };
      }
    }
    return null;
  }

  function syncAppleSfIcons() {
    if (!isAntigravityHost()) return;
    if (!isAppleHigActive()) {
      syncSettingsTrafficLights();
      syncMainSettingsAccountButton();
      syncSettingsModalAccountMode();
      return;
    }

    // Apply modal mode + footer + traffic lights early before heavy SVG pass
    syncSettingsModalAccountMode();
    syncSettingsTrafficLights();
    syncMainSettingsAccountButton();

    // Garbage-collect any paired SF icon whose original React <svg> was unmounted, replaced, or from an older rev
    document.querySelectorAll('svg[data-apple-sf-icon="1"][data-apple-sf-paired="1"]').forEach((sfSvg) => {
      const prev = sfSvg.previousElementSibling;
      if (sfSvg.getAttribute('data-apple-sf-rev') !== SF_ICON_REV) {
        if (prev && prev.tagName && prev.tagName.toLowerCase() === 'svg') {
          prev.removeAttribute('data-apple-orig-icon');
        }
        sfSvg.remove();
        return;
      }
      if (!prev || !prev.tagName || prev.tagName.toLowerCase() !== 'svg' || prev.getAttribute('data-apple-orig-icon') !== '1') {
        sfSvg.remove();
      }
    });

    for (const spec of SF_ICON_SPECS) {
      const matches = document.querySelectorAll(spec.selector);
      matches.forEach((el) => {
        const origSvgs = el.querySelectorAll('svg:not([data-apple-sf-icon="1"])');
        const anchor = origSvgs[0] || null;
        if (origSvgs.length > 0 && !spec.firstOnly) {
          origSvgs.forEach((s) => s.setAttribute('data-apple-orig-icon', '1'));
        }
        swapSvgNode(el, anchor, spec.size, spec.nodes, Boolean(spec.prependIfMissing));
      });
    }

    // Dynamic permission selector trigger icon (syncs across Request Review / Default / Auto / Turbo)
    document.querySelectorAll('[data-testid="permissions-selector-trigger"]').forEach((btn) => {
      const pKey = resolvePermissionKeyFromLabel(
        (btn.textContent || '') + ' ' + (btn.getAttribute('aria-label') || '')
      );
      const expectedKey = pKey ? 'trigger-' + pKey : '';
      const orig = btn.querySelector('svg:not([data-apple-sf-icon="1"])');
      btn.querySelectorAll('svg[data-apple-sf-icon="1"][data-apple-sf-key^="trigger-"]').forEach((stale) => {
        if (!expectedKey || !orig || stale !== orig.nextElementSibling || stale.getAttribute('data-apple-sf-key') !== expectedKey) {
          stale.remove();
        }
      });
      if (!pKey || !SF_GLYPHS[pKey]) return;
      if (orig) replacePairedSvg(orig, 14, SF_GLYPHS[pKey], expectedKey, false);
    });

    // Global pass for remaining native Material & 16px glyphs:
    // Batch all size/layout reads BEFORE DOM writes to avoid O(N^2) forced style+layout reflows.
    const allNativeSvgs = document.querySelectorAll(
      'svg[viewBox="0 -960 960 960"]:not([data-apple-sf-icon="1"]):not([data-apple-orig-icon="1"]), svg[viewBox="0 0 16 16"]:not([data-apple-sf-icon="1"]):not([data-apple-orig-icon="1"])'
    );
    const pendingSwaps = [];
    allNativeSvgs.forEach((origSvg) => {
      if (
        origSvg.closest(
          '#ag-settings-pane, #ag-quota, #ag-live-metrics-tooltip, .apple-settings-traffic-lights, .apple-sidebar-capsule'
        )
      ) {
        return;
      }
      // Leave live voice waveform animated <g> group untouched; only swap close button paths
      if (origSvg.closest('[data-testid="voice-live-pill"]') && origSvg.querySelector('g') && !origSvg.querySelector('path')) {
        return;
      }
      const match = resolveGlyphForSvg(origSvg);
      if (!match || !match.nodes) return;
      let size = resolveNativeSvgSizeFromMeta(origSvg);
      if (!size) {
        size = resolveNativeSvgSize(origSvg);
      }
      pendingSwaps.push({ origSvg, size, match });
    });

    // Sync mirrored classes for already-paired icons without forcing layout
    document.querySelectorAll('svg[data-apple-orig-icon="1"] + svg[data-apple-sf-icon="1"][data-apple-mirrored]').forEach((next) => {
      const origSvg = next.previousElementSibling;
      if (!origSvg) return;
      const cls = extractMirroredIconClasses(origSvg);
      if (next.getAttribute('data-apple-mirrored') !== cls) {
        next.setAttribute('class', cls);
        next.setAttribute('data-apple-mirrored', cls);
      }
    });

    for (let i = 0; i < pendingSwaps.length; i += 1) {
      const { origSvg, size, match } = pendingSwaps[i];
      replacePairedSvg(origSvg, size, match.nodes, match.key, match.mirror);
    }

    // Dedicated Apple HIG icon badge in Settings sidebar
    const appleNavBtn = document.getElementById('ag-settings-nav-btn');
    if (appleNavBtn) {
      appleNavBtn.querySelectorAll('svg[data-apple-sf-icon="1"]:not([data-apple-nav-ico="1"])').forEach((s) => s.remove());
      if (!appleNavBtn.querySelector('svg[data-apple-nav-ico="1"]')) {
        const anchor = appleNavBtn.querySelector('svg');
        const navSvg = createSfSvg(16, [
          { tag: 'rect', attrs: { x: '1.5', y: '1.5', width: '21', height: '21', rx: '6', fill: '#007AFF' } },
          { tag: 'path', attrs: { d: 'M12 6.2l1.45 3.6 3.85.3-2.95 2.5.9 3.75L12 14.35l-3.25 2 .9-3.75-2.95-2.5 3.85-.3L12 6.2Z', fill: '#FFFFFF' } },
        ]);
        navSvg.setAttribute('data-apple-nav-ico', '1');
        if (anchor && anchor.parentNode) {
          anchor.style.display = 'none';
          anchor.parentNode.insertBefore(navSvg, anchor.nextSibling);
        }
      }
    }

    // Dynamic project folder icons in Settings sidebar & conversation project sub-labels
    document.querySelectorAll('[data-testid="settings-sidebar"] [data-testid^="settings-nav-item-"]').forEach((el) => {
      const tid = el.getAttribute('data-testid') || '';
      if (tid === 'settings-nav-item-Account' || el.id === 'ag-settings-nav-btn' || el.closest('#ag-settings-nav-wrap') || el.querySelector('img')) return;
      if (el.querySelector(`svg[data-apple-sf-icon="1"][data-apple-sf-rev="${SF_ICON_REV}"]`)) return;
      const anchor = el.querySelector('svg:not([data-apple-sf-icon="1"])');
      swapSvgNode(el, anchor, 16, FINDER_FOLDER_NODES, true);
    });

    document.querySelectorAll('[data-testid="conversation-row-sidebar"] svg[viewBox="0 -960 960 960"]:not([data-apple-sf-icon="1"])').forEach((svg) => {
      const p = svg.querySelector('path');
      const d = p ? p.getAttribute('d') || '' : '';
      if (svg.getAttribute('data-project-glyph') !== 'folder' && !d.startsWith('M170-180') && !d.startsWith('M172')) return;
      const parent = svg.parentElement;
      if (parent) swapSvgNode(parent, svg, 13, FINDER_FOLDER_NODES);
    });
  }

  const ACCOUNT_CACHE_KEY = 'ag-apple-account-cache';

  function isSafeAvatarSrc(src) {
    const s = String(src || '').trim();
    return s.startsWith('data:image/') || s.startsWith('https://');
  }

  function readHostUserProfile() {
    const now = Date.now();
    if (STATE.userProfile && STATE.userProfileAt && now - STATE.userProfileAt < 8000) {
      return STATE.userProfile;
    }

    let resolved = null;
    let explicitlySignedOut = false;

    try {
      const rootEl = document.getElementById('root') || document.body?.firstElementChild;
      const fk = rootEl && Object.keys(rootEl).find((k) => k.startsWith('__reactContainer$') || k.startsWith('__reactFiber$'));
      if (fk && rootEl[fk]) {
        const q = [rootEl[fk].current || rootEl[fk]];
        let visited = 0;
        while (q.length > 0 && visited < 4000) {
          const f = q.shift();
          if (!f) continue;
          visited += 1;
          if (f.child) q.push(f.child);
          if (f.sibling) q.push(f.sibling);
          const v = f.memoizedProps && f.memoizedProps.value;
          if (!v || typeof v !== 'object') continue;
          if (v.authState && v.authState.state && v.authState.state !== 'signedIn' && !v.userStatus?.email && !v.userStatus?.name) {
            explicitlySignedOut = true;
            break;
          }
          if (v.userStatus && (v.userStatus.email || v.userStatus.name || v.userStatus.profilePictureUrl)) {
            resolved = {
              name: String(v.userStatus.name || '').trim(),
              email: String(v.userStatus.email || '').trim(),
              avatarUrl: isSafeAvatarSrc(v.userStatus.profilePictureUrl) ? String(v.userStatus.profilePictureUrl).trim() : '',
              tier: String(v.userStatus.userTier?.name || '').trim(),
            };
            break;
          }
        }
      }
    } catch (_) {}

    if (!resolved && !explicitlySignedOut) {
      const modalAcc = document.querySelector('[data-testid="settings-nav-item-Account"]');
      if (modalAcc) {
        const img = modalAcc.querySelector('img');
        const spans = modalAcc.querySelectorAll('div:last-of-type span');
        const name = spans[0] ? String(spans[0].textContent || '').trim() : '';
        const email = spans[1] ? String(spans[1].textContent || '').trim() : '';
        const src = img ? img.getAttribute('src') : '';
        if (name || email || isSafeAvatarSrc(src)) {
          resolved = {
            name,
            email,
            avatarUrl: isSafeAvatarSrc(src) ? src : '',
            tier: '',
          };
        }
      }
    }

    if (explicitlySignedOut) {
      STATE.userProfile = null;
      STATE.userProfileAt = now;
      try { localStorage.removeItem(ACCOUNT_CACHE_KEY); } catch (_) {}
      return null;
    }

    if (resolved) {
      STATE.userProfile = resolved;
      STATE.userProfileAt = now;
      try { localStorage.setItem(ACCOUNT_CACHE_KEY, JSON.stringify(resolved)); } catch (_) {}
      return resolved;
    }

    try {
      const raw = localStorage.getItem(ACCOUNT_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.name || parsed.email || parsed.avatarUrl)) {
          STATE.userProfile = {
            name: String(parsed.name || ''),
            email: String(parsed.email || ''),
            avatarUrl: isSafeAvatarSrc(parsed.avatarUrl) ? parsed.avatarUrl : '',
            tier: String(parsed.tier || ''),
          };
          STATE.userProfileAt = now - 6000;
          return STATE.userProfile;
        }
      }
    } catch (_) {}

    return STATE.userProfile || null;
  }

  function makeInitialAvatarSpan(name, email) {
    const ch = String(name || email || 'U').trim().charAt(0).toUpperCase() || 'U';
    const el = document.createElement('span');
    el.className = 'apple-main-acc-initial';
    el.textContent = ch;
    return el;
  }

  function openAccountModalFromAvatar() {
    const settingsBtn = document.querySelector('[data-testid="settings-button"]');
    if (!settingsBtn) return;
    STATE.pendingModalMode = 'account';
    STATE.openingAccountModal = true;
    try {
      if (!document.querySelector('.settings-modal-container') && window.location.search.includes('settingsOpen=true')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('settingsOpen');
        url.searchParams.delete('settingsScreen');
        window.history.replaceState(window.history.state, '', url.toString());
      }
      settingsBtn.click();
    } finally {
      setTimeout(() => { STATE.openingAccountModal = false; }, 0);
    }
    let tries = 0;
    const step = () => {
      tries += 1;
      syncSettingsModalAccountMode();
      const accNav = document.querySelector('[data-testid="settings-nav-item-Account"]');
      if (!accNav && tries < 24) {
        requestAnimationFrame(step);
      }
    };
    Promise.resolve().then(step);
    requestAnimationFrame(step);
  }

  function isAppleHigActive() {
    if (!isAntigravityHost()) return false;
    if (document.documentElement.getAttribute('data-apple-hig') !== '1') return false;
    if (STATE.boot && resolveActivePreset(STATE.boot.config || {}) === 'native') return false;
    return true;
  }

  function syncMainSettingsAccountButton() {
    const settingsBtn = document.querySelector('[data-testid="settings-button"]');
    const wrap = settingsBtn && settingsBtn.parentElement;
    if (!settingsBtn || !wrap) return;

    // Clean up any legacy embedded card attributes if upgrading live
    settingsBtn.removeAttribute('data-apple-account-card');
    settingsBtn.removeAttribute('data-apple-acc-sig');
    settingsBtn.querySelectorAll('.apple-main-acc-avatar, .apple-main-acc-meta').forEach((n) => n.remove());

    const existingBtn = document.getElementById('ag-apple-account-btn');
    if (!isAppleHigActive()) {
      wrap.removeAttribute('data-apple-footer-wrap');
      if (existingBtn) existingBtn.remove();
      return;
    }

    if (!STATE.settingsBtnClickBound) {
      STATE.settingsBtnClickBound = true;
      document.addEventListener(
        'click',
        (ev) => {
          if (STATE.openingAccountModal) return;
          if (!isAppleHigActive()) return;
          const targetBtn = ev.target && ev.target.closest && ev.target.closest('[data-testid="settings-button"]');
          if (targetBtn) {
            STATE.pendingModalMode = 'settings';
            setTimeout(() => syncSettingsModalAccountMode(), 30);
            setTimeout(() => syncSettingsModalAccountMode(), 140);
          }
        },
        true
      );
    }

    const profile = readHostUserProfile();
    if (!profile || (!profile.name && !profile.email && !profile.avatarUrl)) {
      wrap.removeAttribute('data-apple-footer-wrap');
      if (existingBtn) existingBtn.remove();
      return;
    }

    wrap.setAttribute('data-apple-footer-wrap', '1');
    if (!settingsBtn.getAttribute('aria-label')) settingsBtn.setAttribute('aria-label', 'Settings');
    if (!settingsBtn.getAttribute('title')) settingsBtn.setAttribute('title', 'Settings');
    let accBtn = existingBtn;
    if (!accBtn) {
      accBtn = document.createElement('button');
      accBtn.type = 'button';
      accBtn.id = 'ag-apple-account-btn';
      accBtn.className = 'apple-main-acc-btn';
      accBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openAccountModalFromAvatar();
      });
    }
    if (accBtn.parentElement !== wrap || accBtn.previousElementSibling !== settingsBtn) {
      wrap.insertBefore(accBtn, settingsBtn.nextSibling || null);
    }

    const labelHint = profile.name
      ? profile.email
        ? `${profile.name} (${profile.email})`
        : profile.name
      : profile.email || 'Account';
    accBtn.setAttribute('aria-label', labelHint);
    accBtn.setAttribute('title', labelHint);

    const sig = `${profile.name}|${profile.email}|${profile.avatarUrl ? profile.avatarUrl.slice(0, 48) + ':' + profile.avatarUrl.length : ''}`;
    if (accBtn.getAttribute('data-apple-acc-sig') !== sig) {
      accBtn.setAttribute('data-apple-acc-sig', sig);
      while (accBtn.firstChild) accBtn.removeChild(accBtn.firstChild);
      if (profile.avatarUrl) {
        const img = document.createElement('img');
        img.className = 'apple-main-acc-img';
        img.alt = profile.name || profile.email || 'Account';
        img.setAttribute('draggable', 'false');
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.src = profile.avatarUrl;
        img.addEventListener('error', () => {
          if (img.parentNode === accBtn) {
            accBtn.replaceChild(makeInitialAvatarSpan(profile.name, profile.email), img);
          }
        });
        accBtn.appendChild(img);
      } else {
        accBtn.appendChild(makeInitialAvatarSpan(profile.name, profile.email));
      }
    }
  }

  function ensureAccountModalTrafficLights(modal) {
    if (!modal || modal.querySelector('[data-apple-account-controls="1"]')) return;
    const bar = document.createElement('div');
    bar.className = 'apple-settings-traffic-lights apple-account-traffic-lights';
    bar.setAttribute('data-apple-account-controls', '1');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'apple-tl-dot apple-tl-close';
    closeBtn.setAttribute('aria-label', 'Close Account');
    closeBtn.setAttribute('title', 'Close');

    const glyph = document.createElementNS(SF_SVG_NS, 'svg');
    glyph.setAttribute('viewBox', '0 0 12 12');
    glyph.setAttribute('width', '8');
    glyph.setAttribute('height', '8');
    glyph.setAttribute('aria-hidden', 'true');
    glyph.setAttribute('class', 'apple-tl-glyph');
    const path = document.createElementNS(SF_SVG_NS, 'path');
    path.setAttribute('d', 'M3.2 3.2L8.8 8.8M8.8 3.2L3.2 8.8');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'rgba(77, 0, 0, 0.78)');
    path.setAttribute('stroke-width', '2.1');
    path.setAttribute('stroke-linecap', 'round');
    glyph.appendChild(path);
    closeBtn.appendChild(glyph);

    closeBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const origClose = document.querySelector('.settings-modal-container > button:is([aria-label="Close"], [data-ag-orig-aria-label="Close"], [aria-label="关闭"])');
      if (origClose) {
        origClose.click();
      } else {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      }
    });

    bar.appendChild(closeBtn);
    for (let i = 0; i < 2; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'apple-tl-dot apple-tl-disabled';
      dot.setAttribute('aria-hidden', 'true');
      bar.appendChild(dot);
    }
    modal.appendChild(bar);
  }

  function syncSettingsModalAccountMode() {
    const modal = document.querySelector('.settings-modal-container');
    if (!isAppleHigActive()) {
      STATE.pendingModalMode = '';
      if (modal) {
        modal.removeAttribute('data-apple-account-modal');
        modal.querySelectorAll('[data-apple-account-controls="1"]').forEach((n) => n.remove());
      }
      return;
    }
    if (!modal) {
      if (!STATE.openingAccountModal && STATE.pendingModalMode) {
        STATE.pendingModalMode = '';
      }
      return;
    }

    const accNav = modal.querySelector('[data-testid="settings-nav-item-Account"]');
    const genNav = modal.querySelector('[data-testid="settings-nav-item-General"]');

    if (STATE.pendingModalMode === 'account') {
      modal.setAttribute('data-apple-account-modal', '1');
      ensureAccountModalTrafficLights(modal);
      if (accNav && !String(accNav.className || '').includes('bg-sidebar-secondary')) {
        accNav.click();
      }
    } else {
      modal.removeAttribute('data-apple-account-modal');
      if (accNav && String(accNav.className || '').includes('bg-sidebar-secondary') && genNav) {
        genNav.click();
      }
    }
  }

  function syncSettingsTrafficLights() {
    if (!isAppleHigActive()) {
      document.querySelectorAll('[data-apple-settings-controls="1"]').forEach((n) => n.remove());
      return;
    }
    const sidebar = document.querySelector('[data-testid="settings-sidebar"]');
    if (!sidebar) return;
    if (sidebar.querySelector('[data-apple-settings-controls="1"]')) return;

    const bar = document.createElement('div');
    bar.className = 'apple-settings-traffic-lights';
    bar.setAttribute('data-apple-settings-controls', '1');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'apple-tl-dot apple-tl-close';
    closeBtn.setAttribute('aria-label', 'Close Settings');
    closeBtn.setAttribute('title', 'Close');

    const glyph = document.createElementNS(SF_SVG_NS, 'svg');
    glyph.setAttribute('viewBox', '0 0 12 12');
    glyph.setAttribute('width', '8');
    glyph.setAttribute('height', '8');
    glyph.setAttribute('aria-hidden', 'true');
    glyph.setAttribute('class', 'apple-tl-glyph');
    const path = document.createElementNS(SF_SVG_NS, 'path');
    path.setAttribute('d', 'M3.2 3.2L8.8 8.8M8.8 3.2L3.2 8.8');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'rgba(77, 0, 0, 0.78)');
    path.setAttribute('stroke-width', '2.1');
    path.setAttribute('stroke-linecap', 'round');
    glyph.appendChild(path);
    closeBtn.appendChild(glyph);

    closeBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const origClose = document.querySelector('.settings-modal-container > button:is([aria-label="Close"], [data-ag-orig-aria-label="Close"], [aria-label="关闭"])');
      if (origClose) {
        origClose.click();
      } else {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      }
    });

    bar.appendChild(closeBtn);
    for (let i = 0; i < 2; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'apple-tl-dot apple-tl-disabled';
      dot.setAttribute('aria-hidden', 'true');
      bar.appendChild(dot);
    }

    sidebar.insertBefore(bar, sidebar.firstChild || null);
  }

  function isAntigravityHost() {
    if (STATE.hostVerified) return true;
    const isLocalHub =
      window.location &&
      (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost');
    const productName = window.__APP_CONFIG__ && window.__APP_CONFIG__.productName;
    const ok =
      productName === 'antigravity' ||
      productName === 'antigravity-insiders' ||
      Boolean(
        document.querySelector(
          'link[href*="/jetbox.css"], body[data-agy-theme], body[data-newux-theme], [id="antigravity.agentSidePanelInputBox"]'
        )
      ) ||
      (isLocalHub && Boolean(document.querySelector('#root, link[href*="tailwind"], link[href*="jetbox"]')));
    if (ok) STATE.hostVerified = true;
    return ok;
  }

  function snapshotThemeClasses(el) {
    if (!el) return null;
    const snap = {};
    for (const cls of THEME_CLASSES) {
      snap[cls] = el.classList.contains(cls);
    }
    return snap;
  }

  function restoreThemeClasses(el, snap) {
    if (!el || !snap) return;
    for (const cls of THEME_CLASSES) {
      if (Object.prototype.hasOwnProperty.call(snap, cls)) {
        el.classList.toggle(cls, Boolean(snap[cls]));
      }
    }
  }

  function syncThemeClasses(el, isDark) {
    if (!el) return;
    el.classList.toggle('dark', isDark);
    el.classList.toggle('dark-theme', isDark);
    el.classList.toggle('theme-dark', isDark);
    el.classList.toggle('theme-light', !isDark);
  }

  function resolveActivePreset(cfg) {
    if (!cfg || cfg.enabled === false || cfg.preset === 'native') return 'native';
    if (cfg.followSystem || cfg.preset === 'auto') {
      const osDark = STATE.mediaQuery ? STATE.mediaQuery.matches : false;
      if (osDark) {
        return DARK_PRESETS.has(cfg.darkPreset) ? cfg.darkPreset : 'apple-midnight';
      }
      if (LIGHT_PRESETS.has(cfg.lightPreset)) return cfg.lightPreset;
      return LIGHT_PRESETS.has(cfg.preset) ? cfg.preset : 'apple-light';
    }
    if (LIGHT_PRESETS.has(cfg.preset) || DARK_PRESETS.has(cfg.preset)) {
      return cfg.preset;
    }
    return 'apple-light';
  }

  function ensureStyleEl(id, cssText) {
    const head = document.head || document.documentElement;
    if (!head) return;
    let el = document.getElementById(id);
    if (!cssText) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      head.appendChild(el);
    } else if (el.parentNode !== head) {
      head.appendChild(el);
    }
    if (el.textContent !== cssText) {
      el.textContent = cssText;
    }
  }

  function applyThemeState() {
    const boot = STATE.boot;
    if (!boot || !isAntigravityHost()) return;
    const cfg = boot.config || {};
    const active = resolveActivePreset(cfg);
    const html = document.documentElement;

    if (active === 'native') {
      html.removeAttribute('data-apple-hig');
      html.removeAttribute('data-apple-preset');
      html.removeAttribute('data-apple-glass');
      html.removeAttribute('data-apple-motion');
      html.removeAttribute('data-apple-syntax');
      html.removeAttribute('data-apple-ctx-pill');
      const nativeScheme = html.style ? html.style.colorScheme : '';
      if (STATE.origHtmlClasses) {
        restoreThemeClasses(html, STATE.origHtmlClasses);
        if (nativeScheme === 'dark' || nativeScheme === 'light') {
          html.classList.toggle('dark', nativeScheme === 'dark');
        }
        STATE.origHtmlClasses = null;
      } else if (nativeScheme === 'dark' || nativeScheme === 'light') {
        const isNativeDark = nativeScheme === 'dark';
        html.classList.toggle('dark', isNativeDark);
        html.classList.remove('dark-theme', 'theme-dark', 'theme-light');
      }
      if (document.body) {
        if (nativeScheme === 'dark' || nativeScheme === 'light') {
          const isNativeDark = nativeScheme === 'dark';
          document.body.classList.toggle('dark', isNativeDark);
          document.body.classList.toggle('theme-dark', isNativeDark);
          document.body.classList.toggle('theme-light', !isNativeDark);
          document.body.classList.remove('dark-theme');
          STATE.origBodyClasses = null;
        } else if (STATE.origBodyClasses) {
          restoreThemeClasses(document.body, STATE.origBodyClasses);
          STATE.origBodyClasses = null;
        }
      }
      ensureStyleEl('apple-hig-user-style', '');
      // Keep core style if Appearance panel is open so the switcher card remains styled
      ensureStyleEl('apple-hig-core-style', boot.css || '');
    } else {
      const wasActive = html.getAttribute('data-apple-hig') === '1';
      if (!wasActive && !STATE.origHtmlClasses && html) {
        STATE.origHtmlClasses = snapshotThemeClasses(html);
      }
      if (!wasActive && !STATE.origBodyClasses && document.body) {
        STATE.origBodyClasses = snapshotThemeClasses(document.body);
      }
      ensureStyleEl('apple-hig-core-style', boot.css || '');
      ensureStyleEl('apple-hig-user-style', boot.customCss || '');
      html.setAttribute('data-apple-hig', '1');
      html.setAttribute('data-apple-preset', active);
      html.setAttribute('data-apple-glass', cfg.liquidGlass === false ? 'off' : 'on');
      html.setAttribute('data-apple-motion', cfg.springMotion === false ? 'off' : 'on');
      html.setAttribute('data-apple-syntax', cfg.xcodeSyntax === false ? 'off' : 'on');
      html.setAttribute('data-apple-ctx-pill', cfg.contextPill === false ? 'off' : 'on');

      const isDark = DARK_PRESETS.has(active);
      syncThemeClasses(html, isDark);
      if (document.body) {
        syncThemeClasses(document.body, isDark);
      }
    }

    if (typeof window.__ag_sync_preset_fn === 'function') {
      try { window.__ag_sync_preset_fn(); } catch (_) {}
    }

    syncAppleSfIcons();
    syncSettingsCardUI();
    syncContextCapsule();
  }

  function persistConfig(nextCfg) {
    if (!STATE.boot) return;
    STATE.boot.config = nextCfg;
    applyThemeState();
    try {
      if (typeof window.__agAppleThemeSave === 'function') {
        window.__agAppleThemeSave(JSON.stringify(nextCfg));
      }
    } catch (_) {}
  }

  function readCollapseMap() {
    try {
      return JSON.parse(localStorage.getItem('ag-apple-settings-collapse') || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function writeCollapseKey(key, collapsed) {
    try {
      const m = readCollapseMap();
      m[key] = Boolean(collapsed);
      localStorage.setItem('ag-apple-settings-collapse', JSON.stringify(m));
    } catch (_) {}
  }

  function createChevronSvg() {
    const svg = document.createElementNS(SF_SVG_NS, 'svg');
    svg.setAttribute('class', 'ag-s-collapse-chevron');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '12');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SF_SVG_NS, 'path');
    path.setAttribute('d', 'M4 6l4 4 4-4');
    svg.appendChild(path);
    return svg;
  }

  function createMacThumbPreview(opt) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'apple-thumb-btn';
    btn.setAttribute('data-apple-preset-btn', opt.id);

    const frame = document.createElement('span');
    frame.className = 'apple-thumb-frame';
    const win = document.createElement('span');
    win.className = 'apple-thumb-win';

    const side = document.createElement('span');
    side.className = 'apple-thumb-side';
    const dots = document.createElement('span');
    dots.className = 'apple-thumb-dots';
    dots.appendChild(document.createElement('i'));
    dots.appendChild(document.createElement('i'));
    dots.appendChild(document.createElement('i'));
    const nav1 = document.createElement('span');
    nav1.className = 'apple-thumb-nav';
    const nav2 = document.createElement('span');
    nav2.className = 'apple-thumb-nav dim';
    side.appendChild(dots);
    side.appendChild(nav1);
    side.appendChild(nav2);

    const main = document.createElement('span');
    main.className = 'apple-thumb-main';
    const bUser = document.createElement('span');
    bUser.className = 'apple-thumb-b-user';
    const bAi = document.createElement('span');
    bAi.className = 'apple-thumb-b-ai';
    const bar = document.createElement('span');
    bar.className = 'apple-thumb-bar';
    main.appendChild(bUser);
    main.appendChild(bAi);
    main.appendChild(bar);

    win.appendChild(side);
    win.appendChild(main);
    frame.appendChild(win);

    const lbl = document.createElement('span');
    lbl.className = 'apple-thumb-label';
    lbl.textContent = getPresetLabel(opt);

    btn.appendChild(frame);
    btn.appendChild(lbl);
    return btn;
  }

  function syncSettingsCardUI() {
    const panel = document.getElementById('apple-hig-settings-panel');
    if (!panel || !STATE.boot) return;
    const cfg = STATE.boot.config || {};
    const s = getAppleStrings();
    const active = resolveActivePreset(cfg);
    const activeMode = active === 'native' ? 'native' : (cfg.followSystem || cfg.preset === 'auto') ? 'auto' : active;
    const activeOpt = PRESET_OPTIONS.find((o) => o.id === active) || PRESET_OPTIONS.find((o) => o.id === activeMode);

    panel.querySelectorAll('[data-apple-preset-btn]').forEach((btn) => {
      const id = btn.getAttribute('data-apple-preset-btn');
      const on = id === activeMode;
      btn.setAttribute('data-active', on ? 'true' : 'false');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const effectsSec = panel.querySelector('[data-ag-sec="effects"]');
    if (effectsSec) {
      effectsSec.style.display = active === 'native' ? 'none' : '';
    }

    const mutexWrap = panel.querySelector('[data-ag-subsec="appearanceMutex"]');
    if (mutexWrap) {
      mutexWrap.style.display = active === 'native' ? 'none' : '';
    }

    const toggleMap = {
      liquidGlass: cfg.liquidGlass !== false,
      springMotion: cfg.springMotion !== false,
      xcodeSyntax: cfg.xcodeSyntax !== false,
      confirmHud: cfg.confirmHud !== false,
      contextPill: cfg.contextPill !== false,
    };
    panel.querySelectorAll('input.ag-s-switch[data-apple-switch]').forEach((sw) => {
      const key = sw.getAttribute('data-apple-switch');
      sw.checked = Boolean(toggleMap[key]);
      if (key === 'contextPill') {
        const row = sw.closest('.ag-s-row');
        const codexMetricsSw = document.getElementById('ag-s-sw-metrics');
        const codexActive = codexMetricsSw ? Boolean(codexMetricsSw.checked) : Boolean(document.getElementById('ag-live-metrics-pill'));
        if (row) row.style.display = codexActive ? 'none' : '';
        const ctxNote = panel.querySelector('[data-apple-ctx-replaced="1"]');
        if (ctxNote) ctxNote.style.display = codexActive ? '' : 'none';
      }
    });

    const sub = panel.querySelector('[data-apple-sub]');
    if (sub) {
      const modeName = activeOpt ? getPresetLabel(activeOpt) : active;
      sub.textContent =
        active === 'native'
          ? s.subNative
          : (cfg.followSystem || cfg.preset === 'auto')
            ? `${s.subAutoPrefix}${modeName}`
            : `${s.subFixedPrefix}${modeName}`;
    }

    syncAppearanceMutualExclusion(active);
  }

  function syncAppearanceMutualExclusion(active) {
    document.querySelectorAll('[data-apple-mutex="1"]').forEach((el) => {
      el.removeAttribute('data-apple-mutex');
    });

    const s = getAppleStrings();
    const note = document.querySelector('[data-apple-mutex-note="1"]');
    const isNative = active === 'native';
    if (note) {
      note.style.display = isNative ? 'none' : 'block';
      note.textContent = isNative ? '' : s.mutexBody;
    }

    const existingBanner = document.getElementById('ag-apple-appearance-banner');
    if (isNative) {
      if (existingBanner) existingBanner.remove();
      return;
    }

    const themeSec = document.getElementById('theme');
    if (themeSec) {
      const card = themeSec.querySelector('.agy-card');
      if (card && card.children.length > 0) {
        const firstRow = card.children[0];
        if (/^(?:Theme\b|主题模式|主题)/i.test((firstRow.textContent || '').trim())) {
          firstRow.setAttribute('data-apple-mutex', '1');
        }
      }
      const presetName = getPresetLabel(active);
      const bannerSig = `${s.lang}|${presetName}`;
      let banner = existingBanner;
      if (!banner || banner.parentElement !== themeSec) {
        if (banner) banner.remove();
        banner = document.createElement('div');
        banner.id = 'ag-apple-appearance-banner';
        banner.className = 'apple-hig-appearance-banner';
        const anchor = card || themeSec.firstChild;
        themeSec.insertBefore(banner, anchor || null);
      }
      if (banner.getAttribute('data-banner-sig') !== bannerSig) {
        banner.setAttribute('data-banner-sig', bannerSig);
        while (banner.firstChild) banner.removeChild(banner.firstChild);
        const txt = document.createElement('span');
        txt.className = 'apple-hig-appearance-banner-text';
        txt.textContent = s.appearanceBannerText(presetName);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'apple-hig-appearance-banner-btn';
        btn.textContent = s.appearanceBannerBtn;
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const navBtn = document.getElementById('ag-settings-nav-btn');
          if (navBtn) navBtn.click();
        });
        banner.appendChild(txt);
        banner.appendChild(btn);
      }
    } else if (existingBanner) {
      existingBanner.remove();
    }

    const modal = document.querySelector('.settings-modal-container');
    if (modal) {
      modal.querySelectorAll('h3').forEach((h3) => {
        const txt = (h3.textContent || '').trim();
        if (txt === 'Light Theme' || txt === 'Dark Theme' || txt === '浅色主题' || txt === '深色主题') {
          const sec = h3.closest('.space-y-2');
          if (sec) sec.setAttribute('data-apple-mutex', '1');
        }
      });
    }
  }

  function buildCollapsibleSection(secKey, titleText, hintEl, defaultCollapsed) {
    const map = readCollapseMap();
    const collapsed = typeof map[secKey] === 'boolean' ? map[secKey] : Boolean(defaultCollapsed);
    const sec = document.createElement('section');
    sec.className = 'ag-s-sec';
    sec.setAttribute('data-ag-sec', secKey);
    sec.setAttribute('data-collapsed', collapsed ? '1' : '0');

    const headBtn = document.createElement('button');
    headBtn.type = 'button';
    headBtn.className = 'ag-s-section-head ag-s-collapse-head';
    headBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');

    const title = document.createElement('span');
    title.className = 'ag-s-section-title';
    title.textContent = titleText;

    const right = document.createElement('span');
    right.className = 'ag-s-section-right';
    if (hintEl) right.appendChild(hintEl);
    right.appendChild(createChevronSvg());

    headBtn.appendChild(title);
    headBtn.appendChild(right);
    headBtn.addEventListener('click', () => {
      const next = sec.getAttribute('data-collapsed') !== '1';
      sec.setAttribute('data-collapsed', next ? '1' : '0');
      headBtn.setAttribute('aria-expanded', next ? 'false' : 'true');
      writeCollapseKey(secKey, next);
    });

    const card = document.createElement('div');
    card.className = 'ag-s-card';
    sec.appendChild(headBtn);
    sec.appendChild(card);
    return { sec, card };
  }

  function buildStandardSwitchRow(item) {
    const row = document.createElement('div');
    row.className = 'ag-s-row';

    const main = document.createElement('div');
    main.className = 'ag-s-row-main';

    const info = document.createElement('div');
    info.className = 'ag-s-row-info';

    const swId = `ag-apple-sw-${item.key}`;
    const lbl = document.createElement('label');
    lbl.className = 'ag-s-row-label';
    lbl.setAttribute('for', swId);
    lbl.textContent = item.label;

    const desc = document.createElement('div');
    desc.className = 'ag-s-row-desc';
    desc.textContent = item.desc;

    info.appendChild(lbl);
    info.appendChild(desc);

    const sw = document.createElement('input');
    sw.id = swId;
    sw.type = 'checkbox';
    sw.setAttribute('switch', '');
    sw.setAttribute('role', 'switch');
    sw.className = 'ag-s-switch';
    sw.setAttribute('data-apple-switch', item.key);
    sw.setAttribute('aria-label', item.label);
    sw.addEventListener('change', () => {
      const prev = Object.assign({}, STATE.boot?.config || {});
      prev[item.key] = Boolean(sw.checked);
      persistConfig(prev);
    });

    main.appendChild(info);
    main.appendChild(sw);
    row.appendChild(main);
    return row;
  }

  function buildSubCollapse(subKey, labelText, defaultCollapsed) {
    const map = readCollapseMap();
    const collapsed = typeof map[subKey] === 'boolean' ? map[subKey] : Boolean(defaultCollapsed);
    const wrap = document.createElement('div');
    wrap.className = 'ag-s-subrow ag-s-subcollapse';
    wrap.setAttribute('data-ag-subsec', subKey);
    wrap.setAttribute('data-sub-collapsed', collapsed ? '1' : '0');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ag-s-subcollapse-btn';
    btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    const lbl = document.createElement('span');
    lbl.textContent = labelText;
    btn.appendChild(lbl);
    btn.appendChild(createChevronSvg());
    btn.addEventListener('click', () => {
      const next = wrap.getAttribute('data-sub-collapsed') !== '1';
      wrap.setAttribute('data-sub-collapsed', next ? '1' : '0');
      btn.setAttribute('aria-expanded', next ? 'false' : 'true');
      writeCollapseKey(subKey, next);
    });

    const body = document.createElement('div');
    body.className = 'ag-s-subcollapse-body';
    wrap.appendChild(btn);
    wrap.appendChild(body);
    return { wrap, body };
  }

  function buildSettingsCard() {
    const s = getAppleStrings();
    const panel = document.createElement('div');
    panel.id = 'apple-hig-settings-panel';
    panel.setAttribute('data-apple-lang', s.lang);

    // Tier 1 Section A: macOS Appearance Thumbnails
    const subHint = document.createElement('span');
    subHint.className = 'ag-s-section-hint';
    subHint.setAttribute('data-apple-sub', '1');
    const secA = buildCollapsibleSection('appearance', s.secAppearance, subHint, false);

    const thumbRow = document.createElement('div');
    thumbRow.className = 'ag-s-row';

    const grid = document.createElement('div');
    grid.className = 'apple-hig-thumb-grid';
    for (const opt of PRESET_OPTIONS) {
      const btn = createMacThumbPreview(opt);
      btn.addEventListener('click', () => {
        const prev = Object.assign({}, STATE.boot?.config || {});
        if (opt.id === 'native') {
          prev.enabled = false;
          prev.preset = 'native';
          prev.followSystem = false;
        } else if (opt.id === 'auto') {
          prev.enabled = true;
          prev.followSystem = true;
          if (!LIGHT_PRESETS.has(prev.lightPreset)) {
            prev.lightPreset = LIGHT_PRESETS.has(prev.preset) ? prev.preset : 'apple-light';
          }
          if (!DARK_PRESETS.has(prev.darkPreset)) {
            prev.darkPreset = DARK_PRESETS.has(prev.preset) ? prev.preset : 'apple-midnight';
          }
          prev.preset = 'auto';
        } else {
          prev.enabled = true;
          prev.followSystem = false;
          prev.preset = opt.id;
          if (LIGHT_PRESETS.has(opt.id)) {
            prev.lightPreset = opt.id;
          }
          if (DARK_PRESETS.has(opt.id)) {
            prev.darkPreset = opt.id;
          }
        }
        persistConfig(prev);
      });
      grid.appendChild(btn);
    }
    thumbRow.appendChild(grid);

    const mutexSub = buildSubCollapse('appearanceMutex', s.mutexTitle, true);
    const mutexNote = document.createElement('div');
    mutexNote.className = 'apple-hig-mutex-note';
    mutexNote.setAttribute('data-apple-mutex-note', '1');
    mutexSub.body.appendChild(mutexNote);
    thumbRow.appendChild(mutexSub.wrap);
    secA.card.appendChild(thumbRow);
    panel.appendChild(secA.sec);

    // Tier 1 Section B: Unified macOS Standard Switch Rows (Effects & Interaction)
    const fxHint = document.createElement('span');
    fxHint.className = 'ag-s-section-hint';
    fxHint.textContent = s.secEffectsHint;
    const secB = buildCollapsibleSection('effects', s.secEffects, fxHint, false);

    const primarySwitches = [
      { key: 'liquidGlass', label: s.swLiquidGlass, desc: s.swLiquidGlassDesc },
      { key: 'xcodeSyntax', label: s.swXcodeSyntax, desc: s.swXcodeSyntaxDesc },
    ];
    for (const item of primarySwitches) {
      secB.card.appendChild(buildStandardSwitchRow(item));
    }

    // Tier 2 Collapsible Sub-option inside Effects
    const advRow = document.createElement('div');
    advRow.className = 'ag-s-row';
    const fxSub = buildSubCollapse('effectsAdv', s.fxSubTitle, true);
    const ctxRow = buildStandardSwitchRow({
      key: 'contextPill',
      label: s.swContextPill,
      desc: s.swContextPillDesc,
    });
    const ctxReplaced = document.createElement('div');
    ctxReplaced.className = 'apple-hig-mutex-note';
    ctxReplaced.setAttribute('data-apple-ctx-replaced', '1');
    ctxReplaced.textContent = s.ctxReplacedNote;
    fxSub.body.appendChild(ctxRow);
    fxSub.body.appendChild(ctxReplaced);
    advRow.appendChild(fxSub.wrap);
    secB.card.appendChild(advRow);
    panel.appendChild(secB.sec);

    return panel;
  }

  function tryMountSettingsCard() {
    if (!isAntigravityHost()) return;
    const active = resolveActivePreset(STATE.boot?.config || {});
    syncAppearanceMutualExclusion(active);

    const slot = document.getElementById('ag-apple-hig-pane-slot');
    if (!slot) {
      const stray = document.getElementById('apple-hig-settings-panel');
      if (stray && stray.closest('#theme')) stray.remove();
      return;
    }

    const curLang = isAppleZh() ? 'zh' : 'en';
    const existing = document.getElementById('apple-hig-settings-panel');
    if (existing) {
      if (
        existing.parentElement === slot &&
        existing.getAttribute('data-apple-lang') === curLang &&
        existing.querySelector('[data-apple-preset-btn="auto"]') &&
        existing.querySelector('input.ag-s-switch[data-apple-switch="liquidGlass"]') &&
        !existing.querySelector('input.ag-s-switch[data-apple-switch="confirmHud"]')
      ) {
        syncSettingsCardUI();
        return;
      }
      existing.remove();
    }
    const panel = buildSettingsCard();
    slot.appendChild(panel);
    syncAppleSfIcons();
    syncSettingsCardUI();
  }

  const CTX_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function fmtTokShort(n) {
    if (!n || n <= 0) return '0';
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
    if (n >= 10000) return `${Math.round(n / 1000)}k`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  function fmtCeilShort(tokens) {
    if (!tokens || tokens <= 0) return '256k';
    if (tokens >= 1000000) return `${Number((tokens / 1000000).toFixed(1))}M`;
    return `${Math.round(tokens / 1000)}k`;
  }

  function extractActiveCascadeId() {
    try {
      const m = decodeURIComponent(String(window.location.pathname || '')).match(/\/c\/([^/?#]+)/i);
      if (m) {
        const part = String(m[1].split(/\+|%2b/i)[0] || '').trim().toLowerCase();
        if (CTX_UUID_RE.test(part)) return part;
      }
      const sp = new URLSearchParams(window.location.search || '');
      for (const k of ['focused', 'cascadeId']) {
        const v = String(sp.get(k) || '').trim().toLowerCase();
        if (CTX_UUID_RE.test(v)) return v;
      }
      const selected = document.querySelector('[data-testid="conversation-row-sidebar"][data-selected="true"]');
      if (selected) {
        const cid = String(selected.getAttribute('data-cascade-id') || '').trim().toLowerCase();
        if (CTX_UUID_RE.test(cid)) return cid;
      }
    } catch (_) {}
    return '';
  }

  function requestMetricsForConversation(cid, force = false) {
    if (!cid || !CTX_UUID_RE.test(cid)) return;
    if (!force && STATE.lastRequestedCid === cid && STATE.metricsById[cid]) return;
    STATE.lastRequestedCid = cid;
    try {
      if (typeof window.__agAppleMetricsReq === 'function') {
        window.__agAppleMetricsReq(cid);
      }
    } catch (_) {}
  }

  window.__agAppleMetricsPush = function (payload) {
    if (!payload || typeof payload !== 'object' || !payload.cascadeId) return;
    STATE.metricsById[String(payload.cascadeId).toLowerCase()] = payload;
    syncContextCapsule();
  };

  function mkCtxEl(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createCtxRingSvg(pct, tier) {
    const svg = document.createElementNS(SF_SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', `apple-ctx-ring apple-ctx-tier-${tier || 'ok'}`);

    const track = document.createElementNS(SF_SVG_NS, 'circle');
    track.setAttribute('class', 'apple-ctx-ring-track');
    track.setAttribute('cx', '8');
    track.setAttribute('cy', '8');
    track.setAttribute('r', '5.8');
    track.setAttribute('fill', 'none');
    track.setAttribute('stroke-width', '2.1');

    const fill = document.createElementNS(SF_SVG_NS, 'circle');
    fill.setAttribute('class', 'apple-ctx-ring-fill');
    fill.setAttribute('cx', '8');
    fill.setAttribute('cy', '8');
    fill.setAttribute('r', '5.8');
    fill.setAttribute('fill', 'none');
    fill.setAttribute('stroke-width', '2.1');
    fill.setAttribute('stroke-linecap', 'round');
    const circ = 36.44;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const vis = clamped > 0 && clamped < 5 ? 5 : clamped;
    fill.setAttribute('stroke-dasharray', String(circ));
    fill.setAttribute('stroke-dashoffset', (circ * (1 - vis / 100)).toFixed(2));
    fill.setAttribute('transform', 'rotate(-90 8 8)');

    svg.appendChild(track);
    svg.appendChild(fill);
    return svg;
  }

  function positionContextCard(card, pill) {
    if (!card || !pill) return;
    const pr = pill.getBoundingClientRect();
    const vw = window.innerWidth || 1200;
    const vh = window.innerHeight || 800;
    const cardW = card.offsetWidth || 368;
    const left = Math.max(12, Math.min(pr.left, vw - cardW - 12));
    const bottom = Math.max(12, vh - pr.top + 8);
    card.style.left = `${Math.round(left)}px`;
    card.style.bottom = `${Math.round(bottom)}px`;
  }

  function renderContextCard(card, data) {
    const s = getAppleStrings();
    while (card.firstChild) card.removeChild(card.firstChild);
    if (!data || !data.hasData) {
      const hdr = mkCtxEl('div', 'apple-ctx-card-hdr');
      hdr.appendChild(mkCtxEl('span', 'apple-ctx-card-title', s.ctxCardTitleEmpty));
      hdr.appendChild(mkCtxEl('span', 'apple-ctx-card-meta', s.ctxCardWaiting));
      card.appendChild(hdr);
      card.appendChild(mkCtxEl('div', 'apple-ctx-empty', s.ctxCardEmptyDesc));
      return;
    }

    const durStr = data.turnDurSec >= 10 ? `${Math.round(data.turnDurSec)}s` : `${Number(data.turnDurSec || 0).toFixed(1)}s`;
    const hdr1 = mkCtxEl('div', 'apple-ctx-card-hdr');
    hdr1.appendChild(mkCtxEl('span', 'apple-ctx-card-title', s.ctxTurnTitle));
    hdr1.appendChild(mkCtxEl('span', 'apple-ctx-card-meta', s.ctxTurnMeta(data.turnNum, data.turnSteps, durStr)));
    card.appendChild(hdr1);

    const rowSpeed = mkCtxEl('div', 'apple-ctx-row');
    rowSpeed.appendChild(mkCtxEl('span', 'apple-ctx-lbl', s.ctxSpeedLbl));
    const speedStr = data.useStream
      ? s.ctxSpeedStream(Number(data.streamTps).toFixed(1), Number(data.e2eTps).toFixed(1))
      : s.ctxSpeedE2e(Number(data.e2eTps).toFixed(1));
    rowSpeed.appendChild(mkCtxEl('span', 'apple-ctx-val', speedStr));
    card.appendChild(rowSpeed);

    const rowLat = mkCtxEl('div', 'apple-ctx-row');
    rowLat.appendChild(mkCtxEl('span', 'apple-ctx-lbl', s.ctxLatLbl));
    const latStr = data.useStream
      ? s.ctxLatStream(Number(data.ttftSec).toFixed(2), Number(data.streamSec).toFixed(2), Number(data.totalSec).toFixed(2))
      : s.ctxLatHold(Number(data.ttftSec).toFixed(2), Number(data.streamSec).toFixed(2), Number(data.totalSec).toFixed(2));
    rowLat.appendChild(mkCtxEl('span', 'apple-ctx-val', latStr));
    card.appendChild(rowLat);

    const rowNet = mkCtxEl('div', 'apple-ctx-row');
    rowNet.appendChild(mkCtxEl('span', 'apple-ctx-lbl', s.ctxNetLbl));
    const netRight = mkCtxEl('span', 'apple-ctx-val-group');
    netRight.appendChild(mkCtxEl('span', 'apple-ctx-val apple-ctx-strong', `+${fmtTokShort(data.turnNetIn)}`));
    netRight.appendChild(mkCtxEl('span', `apple-ctx-badge apple-ctx-tier-${data.lastCacheTier}`, s.ctxCacheRate(Number(data.lastCacheRate).toFixed(1))));
    rowNet.appendChild(netRight);
    card.appendChild(rowNet);

    const rowSplit = mkCtxEl('div', 'apple-ctx-row');
    rowSplit.appendChild(mkCtxEl('span', 'apple-ctx-lbl', s.ctxSplitLbl));
    if (data.thinkUnreported) {
      rowSplit.appendChild(mkCtxEl('span', 'apple-ctx-val', s.ctxSplitUnreported(fmtTokShort(data.turnOut))));
    } else {
      const splitGrp = mkCtxEl('span', 'apple-ctx-split-group');
      splitGrp.appendChild(mkCtxEl('span', 'apple-ctx-think-lbl', s.ctxThinkRatio(data.thinkRatioPct)));
      const track = mkCtxEl('span', 'apple-ctx-split-track');
      const fillThink = mkCtxEl('span', 'apple-ctx-split-think');
      fillThink.style.width = `${data.thinkRatioPct}%`;
      const fillResp = mkCtxEl('span', 'apple-ctx-split-resp');
      fillResp.style.width = `${data.respRatioPct}%`;
      track.appendChild(fillThink);
      track.appendChild(fillResp);
      splitGrp.appendChild(track);
      splitGrp.appendChild(mkCtxEl('span', 'apple-ctx-resp-lbl', s.ctxRespRatio(data.respRatioPct)));
      rowSplit.appendChild(splitGrp);
    }
    card.appendChild(rowSplit);

    const hdr2 = mkCtxEl('div', 'apple-ctx-card-hdr apple-ctx-card-sec');
    hdr2.appendChild(mkCtxEl('span', 'apple-ctx-card-title', s.ctxSessionTitle));
    hdr2.appendChild(mkCtxEl('span', 'apple-ctx-card-meta', s.ctxSessionMeta(data.totalTurns, data.totalCalls)));
    card.appendChild(hdr2);

    const barRow = mkCtxEl('div', 'apple-ctx-bar-row');
    const barTrack = mkCtxEl('span', 'apple-ctx-bar-track');
    const barFill = mkCtxEl('span', `apple-ctx-bar-fill apple-ctx-tier-${data.ctxTier}`);
    const clampedCtx = Math.max(0, Math.min(100, Number(data.ctxPct) || 0));
    barFill.style.width = `${clampedCtx}%`;
    barTrack.appendChild(barFill);
    barRow.appendChild(barTrack);
    barRow.appendChild(
      mkCtxEl(
        'span',
        `apple-ctx-bar-txt apple-ctx-num-${data.ctxVolTier}`,
        `${fmtTokShort(data.ctxTokens)}/${fmtCeilShort(data.maxCtxTokens)} (${data.ctxPct}%)`
      )
    );
    const avgWrap = mkCtxEl('span', 'apple-ctx-avg-wrap');
    avgWrap.appendChild(mkCtxEl('span', 'apple-ctx-lbl', s.ctxAvgCache));
    avgWrap.appendChild(mkCtxEl('span', `apple-ctx-num-${data.sessionCacheTier}`, `${Number(data.sessionCacheRate).toFixed(1)}%`));
    barRow.appendChild(avgWrap);
    card.appendChild(barRow);
  }

  function showContextCard(pill, data) {
    if (!pill || !document.body) return;
    clearTimeout(STATE.ctxCloseTimer);
    let card = document.getElementById('ag-apple-ctx-card');
    if (!card) {
      card = mkCtxEl('div', 'apple-ctx-card');
      card.id = 'ag-apple-ctx-card';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'Context metrics details');
      card.addEventListener('mouseenter', () => {
        clearTimeout(STATE.ctxCloseTimer);
      });
      card.addEventListener('mouseleave', () => {
        if (!STATE.ctxCardPinned) scheduleHideContextCard();
      });
      document.body.appendChild(card);
    }
    renderContextCard(card, data);
    card.setAttribute('data-visible', '1');
    STATE.ctxCardVisible = true;
    positionContextCard(card, pill);
  }

  function hideContextCard() {
    clearTimeout(STATE.ctxCloseTimer);
    STATE.ctxCardPinned = false;
    STATE.ctxCardVisible = false;
    const card = document.getElementById('ag-apple-ctx-card');
    if (card) card.removeAttribute('data-visible');
  }

  function scheduleHideContextCard() {
    clearTimeout(STATE.ctxCloseTimer);
    STATE.ctxCloseTimer = setTimeout(() => {
      if (!STATE.ctxCardPinned) hideContextCard();
    }, 180);
  }

  function bindGlobalContextDismiss() {
    if (STATE.ctxGlobalBound) return;
    STATE.ctxGlobalBound = true;
    document.addEventListener('pointerdown', (ev) => {
      if (!STATE.ctxCardVisible) return;
      const t = ev.target;
      if (t && t.closest && (t.closest('#ag-apple-ctx-pill') || t.closest('#ag-apple-ctx-card'))) return;
      hideContextCard();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && STATE.ctxCardVisible) hideContextCard();
    });
  }

  function syncContextCapsule() {
    const codexPill = document.getElementById('ag-live-metrics-pill');
    const codexMetricsOn = Boolean(codexPill && codexPill.isConnected && getComputedStyle(codexPill).display !== 'none');
    const pillOff =
      codexMetricsOn ||
      !isAntigravityHost() ||
      !STATE.boot ||
      resolveActivePreset(STATE.boot.config || {}) === 'native' ||
      STATE.boot.config?.contextPill === false;
    const existingPill = document.getElementById('ag-apple-ctx-pill');
    if (pillOff) {
      if (existingPill) existingPill.style.display = 'none';
      hideContextCard();
      return;
    }

    const modelTrigger = document.querySelector('[data-testid="model-selector-trigger"]');
    if (!modelTrigger || !modelTrigger.parentNode) return;
    const mountAnchor = modelTrigger.closest('.no-focus-agent-input') || modelTrigger;
    const mountRow = mountAnchor.parentNode;
    if (!mountRow) return;

    const cid = extractActiveCascadeId();
    if (cid) requestMetricsForConversation(cid, false);
    const data = cid ? STATE.metricsById[cid] : null;

    let pill = existingPill;
    if (!pill || pill.parentNode !== mountRow) {
      if (pill) pill.remove();
      pill = mkCtxEl('button', 'apple-ctx-pill');
      pill.type = 'button';
      pill.id = 'ag-apple-ctx-pill';
      pill.setAttribute('data-apple-ctx-pill', '1');
      pill.setAttribute('aria-label', 'Context metrics details');

      pill.addEventListener('mouseenter', () => {
        const curCid = extractActiveCascadeId();
        if (curCid) requestMetricsForConversation(curCid, true);
        showContextCard(pill, curCid ? STATE.metricsById[curCid] : null);
      });
      pill.addEventListener('mouseleave', () => {
        if (!STATE.ctxCardPinned) scheduleHideContextCard();
      });
      pill.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const curCid = extractActiveCascadeId();
        if (curCid) requestMetricsForConversation(curCid, true);
        if (STATE.ctxCardVisible && STATE.ctxCardPinned) {
          hideContextCard();
        } else {
          STATE.ctxCardPinned = true;
          showContextCard(pill, curCid ? STATE.metricsById[curCid] : null);
        }
      });

      mountRow.insertBefore(pill, mountAnchor.nextSibling);
      bindGlobalContextDismiss();
    }

    const s = getAppleStrings();
    const sig = data && data.hasData
      ? (data.displayTps > 0
        ? `tps:${s.lang}:${data.ctxPct}:${data.ctxTier}:${Math.round(data.displayTps)}:${data.useStream ? 1 : 0}:${Number(data.ttftSec).toFixed(1)}`
        : `tok:${s.lang}:${data.ctxPct}:${data.ctxTier}:${fmtTokShort(data.ctxTokens)}:${fmtCeilShort(data.maxCtxTokens)}`)
      : `ready:${s.lang}`;
    if (pill.style.display !== '') pill.style.display = '';
    if (pill.getAttribute('data-apple-ctx-sig') !== sig) {
      pill.setAttribute('data-apple-ctx-sig', sig);
      while (pill.firstChild) pill.removeChild(pill.firstChild);

      if (data && data.hasData) {
        pill.appendChild(createCtxRingSvg(data.ctxPct, data.ctxTier));
        const summaryText =
          data.displayTps > 0
            ? `${Math.round(data.displayTps)} tok/s · ${data.useStream ? 'TTFT' : 'Hold'} ${Number(data.ttftSec).toFixed(1)}s`
            : `${fmtTokShort(data.ctxTokens)}/${fmtCeilShort(data.maxCtxTokens)} (${data.ctxPct}%)`;
        pill.appendChild(mkCtxEl('span', 'apple-ctx-text', summaryText));
      } else {
        pill.appendChild(createCtxRingSvg(8, 'ok'));
        pill.appendChild(mkCtxEl('span', 'apple-ctx-text apple-ctx-muted', s.ctxReady));
      }
    }

    if (STATE.ctxCardVisible) {
      const card = document.getElementById('ag-apple-ctx-card');
      if (card) {
        renderContextCard(card, data);
        positionContextCard(card, pill);
      }
    }
  }

  if (!STATE.dismissedConfirmNodes) STATE.dismissedConfirmNodes = new WeakSet();

  function isActionConfirmBtnText(txt) {
    const t = String(txt || '').trim();
    return /^(submit|skip|allow|always allow|run|approve|proceed|accept|confirm|continue|deny|reject|cancel|允许|始终允许|运行|执行|继续|确认|提交|跳过|拒绝)$/i.test(t);
  }

  function findActiveConfirmTarget() {
    const scope = document.querySelector('[data-testid="conversation-view"]') || document.body;
    if (!scope) return null;
    const s = getAppleStrings();

    // 0. Live dock container above composer ([data-testid="agent-input-box"] > div.hidden-if-empty)
    //    Hosts ask_question cards (Skip/Submit + numbered options + Other input) AND docked permission prompts.
    const inputBox = document.querySelector('[data-testid="agent-input-box"]');
    const dock = inputBox ? inputBox.firstElementChild : null;
    if (dock && dock.children && dock.children.length > 0 && !dock.closest('[role="dialog"]')) {
      for (let i = dock.children.length - 1; i >= 0; i -= 1) {
        const card = dock.children[i];
        if (!card || card.nodeType !== 1) continue;
        const r = card.getBoundingClientRect();
        if (r.height < 12 && card.getAttribute('data-apple-popup-modal') !== '1') continue;
        const hasActionBtn = [...card.querySelectorAll('button')].some(
          (b) => isActionConfirmBtnText(b.textContent || '') || isActionConfirmBtnText(b.getAttribute('aria-label') || '')
        );
        const hasInteractiveSignals =
          hasActionBtn ||
          Boolean(card.querySelector('[data-testid="decision-card-blocking-ring"], [data-testid*="ask-question"], [data-testid="inline-permission-card"], input, textarea'));
        if (hasInteractiveSignals) {
          const isQuestion = Boolean(card.querySelector('input, textarea, [data-testid*="ask-question"]')) ||
            [...card.querySelectorAll('button')].some((b) => /^(submit|skip|提交|跳过)$/i.test((b.textContent || '').trim()));
          return {
            mode: 'elevate-live',
            kind: isQuestion ? s.confirmQuestion : s.confirmCommand,
            root: card,
          };
        }
      }
    }

    // 1. Active blocking decision / permission cards in chat stream
    const rings = scope.querySelectorAll('[data-testid="decision-card-blocking-ring"]');
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const card = rings[i].closest('[data-testid="inline-permission-card"]') || rings[i].parentElement;
      if (!card || card.closest('[role="dialog"]')) continue;
      const btns = [...card.querySelectorAll('button')].filter(
        (b) => !b.disabled && b.offsetParent !== null && (b.textContent || '').trim().length > 0 && !/copy|expand|collapse|dismiss/i.test(b.getAttribute('aria-label') || '')
      );
      if (btns.length > 0) {
        return { mode: 'hud-proxy', kind: s.confirmApproval, root: card, buttons: btns };
      }
    }

    // 2. Subagent approval prompt
    const subApprove = scope.querySelector('[data-testid="subagent-approve"]:not(:disabled)');
    if (subApprove && subApprove.offsetParent !== null && !subApprove.closest('[role="dialog"]')) {
      const card = subApprove.closest('[data-testid="agent-inline-card-slot"], .rounded-lg, .border') || subApprove.parentElement?.parentElement || subApprove.parentElement;
      const btns = card ? [...card.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null && (b.textContent || '').trim().length > 0) : [subApprove];
      if (btns.length > 0) {
        return { mode: 'hud-proxy', kind: s.confirmSubagent, root: card || subApprove, buttons: btns };
      }
    }

    // 3. Fallback: active interactive ask_question card rendered anywhere in chat stream
    const qHeaders = scope.querySelectorAll('[data-testid="ask-question-header-text"]');
    for (let i = qHeaders.length - 1; i >= 0; i -= 1) {
      const h = qHeaders[i];
      if (h.closest('[data-testid="ask-question-entry-readonly"]') || h.closest('[role="dialog"]')) continue;
      const card = h.closest('.rounded-lg, .rounded-xl, .border, [data-testid="agent-inline-card-slot"]') || h.parentElement?.parentElement;
      if (!card) continue;
      const hasInteractive = Boolean(card.querySelector('input, textarea')) ||
        [...card.querySelectorAll('button')].some((b) => isActionConfirmBtnText(b.textContent || ''));
      if (hasInteractive) {
        return { mode: 'elevate-live', kind: s.confirmQuestion, root: card };
      }
    }

    // 4. Executable plan / artifact Proceed action in active stream
    const proceedBtns = [...scope.querySelectorAll('[data-testid="artifact-card"] button:not(:disabled)')].filter(
      (b) => b.offsetParent !== null && /^Proceed$/i.test((b.textContent || '').trim())
    );
    if (proceedBtns.length > 0) {
      const btn = proceedBtns[proceedBtns.length - 1];
      const card = btn.closest('[data-testid="artifact-card"]');
      if (card) {
        return { mode: 'hud-proxy', kind: s.confirmPlan, root: card, buttons: [btn] };
      }
    }
    return null;
  }

  function classifyConfirmTone(label) {
    const t = String(label || '').trim();
    if (/^(reject|deny|cancel|abort|stop|dismiss|skip|拒绝|取消|跳过|拒绝执行)$/i.test(t) || /deny|reject|拒绝/i.test(t)) return 'danger';
    if (/^(allow|always allow|run|approve|proceed|accept|submit|confirm|continue|允许|始终允许|运行|执行|继续|确认|提交)$/i.test(t) || /allow|approve|proceed|run|confirm|submit|允许|执行|提交/i.test(t)) return 'primary';
    return 'secondary';
  }

  function clearElevatedPopupState() {
    document.querySelectorAll('[data-apple-popup-modal="1"]').forEach((el) => {
      el.removeAttribute('data-apple-popup-modal');
    });
    const topbar = document.getElementById('ag-apple-modal-topbar');
    if (topbar) topbar.removeAttribute('data-visible');
    const backdrop = document.getElementById('ag-apple-modal-backdrop');
    if (backdrop) backdrop.removeAttribute('data-visible');
    STATE.activePopupRoot = null;
  }

  function ensureModalBackdrop(vRect, onDismiss) {
    let backdrop = document.getElementById('ag-apple-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'ag-apple-modal-backdrop';
      document.body.appendChild(backdrop);
    }
    backdrop.style.left = `${Math.round(vRect.left)}px`;
    backdrop.style.top = `${Math.round(vRect.top)}px`;
    backdrop.style.width = `${Math.round(vRect.width)}px`;
    backdrop.style.height = `${Math.round(vRect.height)}px`;
    backdrop.onclick = onDismiss;
    backdrop.setAttribute('data-visible', '1');
    return backdrop;
  }

  function syncConfirmationHud() {
    let hud = document.getElementById('ag-apple-confirm-hud');
    let pill = document.getElementById('ag-apple-confirm-pill');
    // Unstable confirmation modal hijacking disabled; always keep native inline prompts intact
    clearElevatedPopupState();
    if (hud) hud.removeAttribute('data-visible');
    if (pill) pill.removeAttribute('data-visible');
    return;

    const composer = document.querySelector('.surface-composer');
    const mainBody = document.querySelector('[data-main-content-body]') || document.querySelector('[data-testid="conversation-view"]');
    const cRect = composer ? composer.getBoundingClientRect() : null;
    const vRect = mainBody && mainBody.getBoundingClientRect().width > 0
      ? mainBody.getBoundingClientRect()
      : { left: 0, top: 0, width: window.innerWidth || 1200, height: window.innerHeight || 800 };
    const bottomPx = cRect && cRect.height > 0 ? Math.max(16, Math.round(window.innerHeight - cRect.top + 12)) : 112;
    const centerX = Math.round(vRect.left + vRect.width / 2);
    const centerY = Math.round(vRect.top + Math.max(180, Math.min(vRect.height * 0.46, vRect.height - 150)));
    document.documentElement.style.setProperty('--ag-modal-x', `${centerX}px`);
    document.documentElement.style.setProperty('--ag-modal-y', `${centerY}px`);

    const s = getAppleStrings();
    const isMinimized = STATE.dismissedConfirmNodes.has(target.root);
    if (isMinimized) {
      clearElevatedPopupState();
      if (hud) hud.removeAttribute('data-visible');
      if (!pill) {
        pill = document.createElement('button');
        pill.type = 'button';
        pill.id = 'ag-apple-confirm-pill';
        document.body.appendChild(pill);
      }
      pill.style.bottom = `${bottomPx}px`;
      pill.style.left = `${centerX}px`;
      while (pill.firstChild) pill.removeChild(pill.firstChild);
      const dot = document.createElement('span');
      dot.className = 'ag-confirm-dot';
      const txt = document.createElement('span');
      txt.textContent = `${target.kind}${s.confirmPillSuffix}`;
      pill.appendChild(dot);
      pill.appendChild(txt);
      pill.onclick = () => {
        STATE.dismissedConfirmNodes.delete(target.root);
        syncConfirmationHud();
      };
      pill.setAttribute('data-visible', '1');
      return;
    }

    if (pill) pill.removeAttribute('data-visible');
    const dismissFn = () => {
      STATE.dismissedConfirmNodes.add(target.root);
      syncConfirmationHud();
    };
    ensureModalBackdrop(vRect, dismissFn);

    if (target.mode === 'elevate-live') {
      if (hud) hud.removeAttribute('data-visible');
      document.querySelectorAll('[data-apple-popup-modal="1"]').forEach((el) => {
        if (el !== target.root) el.removeAttribute('data-apple-popup-modal');
      });
      target.root.setAttribute('data-apple-popup-modal', '1');
      STATE.activePopupRoot = target.root;

      let topbar = document.getElementById('ag-apple-modal-topbar');
      if (!topbar) {
        topbar = document.createElement('div');
        topbar.id = 'ag-apple-modal-topbar';
        document.body.appendChild(topbar);
      }
      const kindSig = `${s.lang}|${target.kind}`;
      if (topbar.getAttribute('data-kind') !== kindSig) {
        topbar.setAttribute('data-kind', kindSig);
        while (topbar.firstChild) topbar.removeChild(topbar.firstChild);
        const badge = document.createElement('div');
        badge.className = 'ag-confirm-badge';
        const dot = document.createElement('span');
        dot.className = 'ag-confirm-dot';
        const lbl = document.createElement('span');
        lbl.textContent = target.kind;
        badge.appendChild(dot);
        badge.appendChild(lbl);
        const minBtn = document.createElement('button');
        minBtn.type = 'button';
        minBtn.className = 'ag-confirm-tool-btn';
        minBtn.textContent = s.confirmMinimizeBottom;
        minBtn.onclick = dismissFn;
        topbar.appendChild(badge);
        topbar.appendChild(minBtn);
      }
      topbar.style.left = `${centerX}px`;
      const mRect = target.root.getBoundingClientRect();
      topbar.style.top = `${Math.max(12, Math.round((mRect.height > 20 ? mRect.top : centerY - 110) - 36))}px`;
      topbar.setAttribute('data-visible', '1');
      return;
    }

    // Fallback: hud-proxy centered modal inside conversation viewport
    document.querySelectorAll('[data-apple-popup-modal="1"]').forEach((el) => el.removeAttribute('data-apple-popup-modal'));
    const topbar = document.getElementById('ag-apple-modal-topbar');
    if (topbar) topbar.removeAttribute('data-visible');

    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'ag-apple-confirm-hud';
      hud.setAttribute('role', 'dialog');
      hud.setAttribute('aria-label', target.kind);
      document.body.appendChild(hud);
    }
    while (hud.firstChild) hud.removeChild(hud.firstChild);

    const hdr = document.createElement('div');
    hdr.className = 'ag-confirm-hdr';
    const badge = document.createElement('div');
    badge.className = 'ag-confirm-badge';
    const dot = document.createElement('span');
    dot.className = 'ag-confirm-dot';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = target.kind;
    badge.appendChild(dot);
    badge.appendChild(titleSpan);

    const tools = document.createElement('div');
    tools.className = 'ag-confirm-tools';
    const locBtn = document.createElement('button');
    locBtn.type = 'button';
    locBtn.className = 'ag-confirm-tool-btn';
    locBtn.textContent = s.confirmLocate;
    locBtn.onclick = () => {
      try {
        target.root.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.root.classList.add('ag-apple-locate-pulse');
        setTimeout(() => target.root.classList.remove('ag-apple-locate-pulse'), 1400);
      } catch (_) {}
    };
    const minBtn = document.createElement('button');
    minBtn.type = 'button';
    minBtn.className = 'ag-confirm-tool-btn';
    minBtn.textContent = s.confirmCollapse;
    minBtn.onclick = dismissFn;
    tools.appendChild(locBtn);
    tools.appendChild(minBtn);
    hdr.appendChild(badge);
    hdr.appendChild(tools);
    hud.appendChild(hdr);

    const previewClone = target.root.cloneNode(true);
    previewClone.querySelectorAll('button').forEach((b) => b.remove());
    const rawText = (previewClone.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
    const preview = document.createElement('div');
    preview.className = 'ag-confirm-body';
    preview.textContent = rawText.length > 180 ? `${rawText.slice(0, 177)}…` : rawText || s.confirmFallbackBody;
    hud.appendChild(preview);

    const actRow = document.createElement('div');
    actRow.className = 'ag-confirm-actions';
    for (const origBtn of (target.buttons || []).slice(0, 5)) {
      const label = (origBtn.textContent || origBtn.getAttribute('aria-label') || '').trim();
      if (!label) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ag-confirm-act-btn';
      b.setAttribute('data-tone', classifyConfirmTone(label));
      b.textContent = label.length > 26 ? `${label.slice(0, 24)}…` : label;
      b.onclick = () => {
        try {
          origBtn.click();
          setTimeout(syncConfirmationHud, 120);
        } catch (_) {}
      };
      actRow.appendChild(b);
    }
    hud.appendChild(actRow);
    hud.setAttribute('data-visible', '1');
  }

  function ensureObservers() {
    STATE.applyTheme = applyThemeState;
    STATE.tryMountSettings = tryMountSettingsCard;
    STATE.syncIcons = syncAppleSfIcons;
    STATE.syncContext = syncContextCapsule;
    STATE.syncConfirm = syncConfirmationHud;

    if (!STATE.mediaQuery && typeof window.matchMedia === 'function') {
      STATE.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    }
    if (STATE.mediaQuery && !STATE.mediaListenerBound) {
      STATE.mediaListenerBound = true;
      STATE.mediaQuery.addEventListener('change', () => {
        if (STATE.applyTheme) STATE.applyTheme();
      });
    }
    if (STATE.observer) {
      try { STATE.observer.disconnect(); } catch (_) {}
      STATE.observer = null;
    }
    if (typeof MutationObserver === 'function' && document.documentElement) {
      STATE.observer = new MutationObserver(() => {
        if (STATE.rafPending) return;
        STATE.rafPending = true;
        requestAnimationFrame(() => {
          STATE.rafPending = false;
          if (!STATE.hostVerified && isAntigravityHost()) {
            if (STATE.applyTheme) STATE.applyTheme();
          } else if (
            STATE.boot &&
            document.body &&
            !STATE.origBodyClasses &&
            resolveActivePreset(STATE.boot.config || {}) !== 'native'
          ) {
            if (STATE.applyTheme) STATE.applyTheme();
          }
          if (STATE.tryMountSettings) STATE.tryMountSettings();
          if (STATE.syncIcons) STATE.syncIcons();
          if (STATE.syncContext) STATE.syncContext();
          if (STATE.syncConfirm) STATE.syncConfirm();
        });
      });
      STATE.observer.observe(document.documentElement, { childList: true, subtree: true });
    }
    if (!STATE.clickIconBound) {
      STATE.clickIconBound = true;
      document.addEventListener(
        'click',
        () => {
          if (typeof requestAnimationFrame === 'function' && STATE.syncIcons) {
            requestAnimationFrame(() => STATE.syncIcons());
          }
        },
        true
      );
    }
    if (STATE.syncTimer) { try { clearInterval(STATE.syncTimer); } catch (_) {} }
    STATE.syncTimer = setInterval(() => {
      try {
        if (!STATE.boot || !isAntigravityHost()) return;
        if (document.documentElement.getAttribute('data-apple-hig') !== '1') return;
        if (STATE.syncIcons) STATE.syncIcons();
        if (STATE.syncContext) STATE.syncContext();
        if (STATE.syncConfirm) STATE.syncConfirm();
        if (STATE.tryMountSettings) STATE.tryMountSettings();
      } catch (_) {}
    }, 1200);
  }

  window.__agAppleHigSyncConfig = function (nextCfg) {
    if (!STATE.boot || !nextCfg || typeof nextCfg !== 'object') return;
    STATE.boot.config = Object.assign({}, STATE.boot.config || {}, nextCfg);
    try { localStorage.setItem('ag-apple-hig-config', JSON.stringify(STATE.boot.config)); } catch (_) {}
    applyThemeState();
    tryMountSettingsCard();
  };

  window.__agAppleHigApply = function (boot) {
    if (!boot || typeof boot !== 'object') return { ok: false };
    STATE.boot = boot;
    ensureObservers();

    const run = () => {
      if (isAntigravityHost()) {
        applyThemeState();
        tryMountSettingsCard();
      } else if (!STATE.hostCheckTimer) {
        let tries = 0;
        STATE.hostCheckTimer = setInterval(() => {
          tries += 1;
          if (isAntigravityHost()) {
            clearInterval(STATE.hostCheckTimer);
            STATE.hostCheckTimer = null;
            applyThemeState();
            tryMountSettingsCard();
          } else if (tries > 20) {
            clearInterval(STATE.hostCheckTimer);
            STATE.hostCheckTimer = null;
          }
        }, 200);
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
    return {
      ok: true,
      hostVerified: STATE.hostVerified,
      activePreset: resolveActivePreset(boot.config || {}),
      rev: boot.rev || null,
    };
  };
})();

// Auto-boot Apple HIG inside codex-theme
(function () {
  window.__agAppleHigCodexBooted = true;
  const STORAGE_KEY = 'ag-apple-hig-config';
  const defaultCfg = {
    enabled: true,
    preset: 'apple-light',
    lightPreset: 'apple-light',
    darkPreset: 'apple-midnight',
    followSystem: false,
    liquidGlass: true,
    springMotion: true,
    xcodeSyntax: true,
    confirmHud: false,
    contextPill: false,
  };
  let cfg = defaultCfg;
  let diskCfg = null;
  try {
    const bootApple = typeof boot === 'object' && boot && (boot.appleHig || (boot.userConfig && boot.userConfig.appleHig));
    if (bootApple && typeof bootApple === 'object') {
      diskCfg = bootApple;
    }
  } catch (_) {}

  let localCfg = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) localCfg = JSON.parse(raw);
  } catch (_) {}

  if (diskCfg) {
    cfg = { ...defaultCfg, ...diskCfg };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
  } else if (localCfg && typeof localCfg === 'object') {
    cfg = { ...defaultCfg, ...localCfg };
  }

  let saveTimer = 0;
  let migrationTimer = 0;
  function pushAppleHigToDisk(obj) {
    try {
      if (typeof window.__agUpdateSettings !== 'function' || !obj || typeof obj !== 'object') return;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        saveTimer = 0;
        try {
          if (typeof window.__agUpdateSettings === 'function') {
            window.__agUpdateSettings(
              JSON.stringify({ reqId: 'apple-hig-' + Date.now(), patch: { appleHig: obj } })
            );
          }
        } catch (_) {}
      }, 120);
    } catch (_) {}
  }

  window.__agAppleThemeSave = function (jsonStr) {
    if (migrationTimer) {
      clearTimeout(migrationTimer);
      migrationTimer = 0;
    }
    try { localStorage.setItem(STORAGE_KEY, jsonStr); } catch (_) {}
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed && typeof parsed === 'object') {
        pushAppleHigToDisk(parsed);
      }
    } catch (_) {}
  };

  // One-time migration: if localStorage had user selection but user/config.json did not yet, persist it to disk
  if (!diskCfg && localCfg && typeof localCfg === 'object') {
    migrationTimer = setTimeout(() => {
      migrationTimer = 0;
      pushAppleHigToDisk(cfg);
    }, 600);
  }

  if (typeof window.__agAppleHigApply === 'function') {
    const i18nEnabled = Boolean(typeof MODULES === 'object' && MODULES && MODULES.i18n);
    window.__agAppleHigApply({ config: cfg, css: '', customCss: '', i18n: i18nEnabled });
  }
})();
