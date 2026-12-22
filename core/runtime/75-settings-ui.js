/**
 * Part 75: Embedded Native Codex Settings Panel (inside Antigravity Settings Modal)
 * Mounts a native-style "Codex 主题" tab into [data-testid="settings-sidebar"],
 * persists changes to user/config.json via CDP bindings with ~200ms hot-reload,
 * and provides a 2-level popover cascading model picker populated from `agy models`.
 */
  const AG_SETTINGS_FALLBACK_FAMILIES = [
    {
      key: 'gemini-3.8-flash',
      name: 'Gemini 3.8 Flash',
      recommended: true,
      defaultEffort: 'Low',
      efforts: [
        { label: 'Low', id: 'gemini-3.8-flash-low' },
        { label: 'Medium', id: 'gemini-3.8-flash-medium' },
        { label: 'High', id: 'gemini-3.8-flash-high' }
      ]
    },
    {
      key: 'gemini-4-neon',
      name: 'Gemini 4 Neon',
      recommended: false,
      defaultEffort: 'Medium',
      efforts: [
        { label: 'Low', id: 'gemini-4-neon-low' },
        { label: 'Medium', id: 'gemini-4-neon-medium' },
        { label: 'High', id: 'gemini-4-neon-high' },
        { label: 'Extra High', id: 'gemini-4-neon-xhigh' }
      ]
    },
    {
      key: 'gemini-4-carbon',
      name: 'Gemini 4 Carbon',
      recommended: false,
      defaultEffort: 'Medium',
      efforts: [
        { label: 'Low', id: 'gemini-4-carbon-low' },
        { label: 'Medium', id: 'gemini-4-carbon-medium' },
        { label: 'High', id: 'gemini-4-carbon-high' }
      ]
    },
    {
      key: 'gemini-4-argon',
      name: 'Gemini 4 Argon',
      recommended: false,
      defaultEffort: 'Medium',
      efforts: [
        { label: 'Low', id: 'gemini-4-argon-low' },
        { label: 'Medium', id: 'gemini-4-argon-medium' },
        { label: 'High', id: 'gemini-4-argon-high' }
      ]
    },
    {
      key: 'gemini-4-hydrogen',
      name: 'Gemini 4 Hydrogen',
      recommended: false,
      defaultEffort: 'Medium',
      efforts: [
        { label: 'Low', id: 'gemini-4-hydrogen-low' },
        { label: 'Medium', id: 'gemini-4-hydrogen-medium' },
        { label: 'High', id: 'gemini-4-hydrogen-high' },
        { label: 'Extra High', id: 'gemini-4-hydrogen-xhigh' }
      ]
    },
    {
      key: 'claude-opus-5-5',
      name: 'Claude Opus 5.5',
      recommended: false,
      defaultEffort: 'Medium',
      efforts: [
        { label: 'Low', id: 'claude-opus-5-5-low' },
        { label: 'Medium', id: 'claude-opus-5-5-medium' },
        { label: 'High', id: 'claude-opus-5-5-high' }
      ]
    },
    {
      key: 'claude-sonnet-5-5',
      name: 'Claude Sonnet 5.5',
      recommended: false,
      defaultEffort: 'Medium',
      efforts: [
        { label: 'Low', id: 'claude-sonnet-5-5-low' },
        { label: 'Medium', id: 'claude-sonnet-5-5-medium' },
        { label: 'High', id: 'claude-sonnet-5-5-high' }
      ]
    },
    {
      key: 'gpt-oss-120b',
      name: 'GPT-OSS 120B (Medium)',
      recommended: false,
      singleId: 'gpt-oss-120b-medium',
      efforts: []
    }
  ];

  function cleanupCodexSettingsDom() {
    try {
      for (const id of [
        'ag-settings-nav-divider',
        'ag-settings-nav-wrap',
        'ag-settings-pane',
        'ag-settings-model-menu',
        'ag-settings-effort-menu',
        'ag-settings-font-menu'
      ]) {
        const el = document.getElementById(id);
        if (el) el.remove();
      }
      document.querySelectorAll('[data-ag-codex-settings-open]').forEach((el) => {
        el.removeAttribute('data-ag-codex-settings-open');
      });
      document.querySelectorAll('[data-ag-settings-right-pane]').forEach((el) => {
        el.removeAttribute('data-ag-settings-right-pane');
      });
    } catch {}
  }

  function mountCodexSettingsUi() {
    if (IS_SWARM_PLUGIN_FRAME || !ENABLED) {
      cleanupCodexSettingsDom();
      return;
    }
    if (typeof document === 'undefined' || !document.body) return;

    (function initCodexSettingsUi() {
      const VALID_HOST_RE = /^[a-zA-Z0-9_@][a-zA-Z0-9._:@-]{0,127}$/;
      const SUPPORTS_POPOVER =
        typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
      const SUPPORTS_FOCUSGROUP =
        typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;
      const SUPPORTS_IMPLICIT_ANCHOR =
        SUPPORTS_POPOVER &&
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('position-area: block-end') &&
        typeof ToggleEvent !== 'undefined' &&
        'source' in ToggleEvent.prototype;

      let disposed = false;
      let reqSeq = 0;
      const pendingReqs = new Map();
      let scanTimer = null;
      let statusPollTimer = null;
      let saveBadgeTimer = null;
      let hoverSwitchTimer = null;
      let lastSubAnchorBtn = null;
      let hoveredFamilyKey = '';
      let addingHost = false;
      let invalidHost = false;
      let refreshingModels = false;
      let refreshingAll = false;
      let activeDlg = null;
      let activeSidebar = null;
      let boundSidebarClick = null;

      const bootUserCfg = boot.userConfig && typeof boot.userConfig === 'object' ? boot.userConfig : {};
      const normalizeLocalFonts = (raw) => {
        const src = raw && typeof raw === 'object' ? raw : {};
        return {
          mode: src.mode === 'split' ? 'split' : 'global',
          global: typeof src.global === 'string' ? src.global : '',
          ui: typeof src.ui === 'string' ? src.ui : '',
          chat: typeof src.chat === 'string' ? src.chat : '',
          code: typeof src.code === 'string' ? src.code : ''
        };
      };
      const uiState = {
        config: {
          telemetryLayout: bootUserCfg.telemetryLayout || boot.telemetryLayout || 'compact',
          telemetryCacheMode: bootUserCfg.telemetryCacheMode || boot.telemetryCacheMode || 'session',
          quotaStyle: bootUserCfg.quotaStyle || boot.quotaStyle || 'segments',
          quotaOtherStyle: bootUserCfg.quotaOtherStyle || boot.quotaOtherStyle || 'lines',
          fonts: normalizeLocalFonts(bootUserCfg.fonts || boot.fonts),
          promptSuggestionModel: bootUserCfg.promptSuggestionModel || 'gemini-3.8-flash-low',
          sshHosts: Array.isArray(bootUserCfg.sshHosts) ? bootUserCfg.sshHosts.slice() : [],
          modules: Object.assign({}, MODULES, bootUserCfg.modules || {})
        },
        agyStatus: (window.__ag_settings_agy_cache && Object.assign({}, window.__ag_settings_agy_cache)) || {
          available: true,
          running: false,
          starting: false,
          ready: false,
          warmed: false,
          activeModel: ''
        },
        families:
          Array.isArray(window.__ag_settings_models_cache) && window.__ag_settings_models_cache.length > 0
            ? window.__ag_settings_models_cache
            : AG_SETTINGS_FALLBACK_FAMILIES,
        installedFonts:
          window.__ag_settings_fonts_cache && typeof window.__ag_settings_fonts_cache === 'object'
            ? window.__ag_settings_fonts_cache
            : { sans: [], mono: [] },
        update: (window.__ag_settings_update_cache && Object.assign({}, window.__ag_settings_update_cache)) || {
          phase: 'idle',
          status: 'idle',
          currentVersion: '',
          latestVersion: '',
          updateAvailable: false,
          canSyncMain: false,
          changedCount: 0,
          targetRef: 'main',
          error: ''
        }
      };

      function getShortVersionTag() {
        const m = String(PATCH_VERSION || '').match(/^(\d+\.\d+(?:\.\d+)?)/);
        return m ? 'v' + m[1] : 'v1.2';
      }

      function getUiLocale() {
        const htmlLang =
          typeof document !== 'undefined' && document.documentElement
            ? String(document.documentElement.lang || '').trim().toLowerCase()
            : '';
        if (htmlLang) {
          if (/^zh(?:-(?:tw|hk|mo|hant))/.test(htmlLang)) return 'zh-TW';
          if (htmlLang.startsWith('zh')) return 'zh-CN';
          return 'en';
        }
        return uiState.config.modules.i18n ? 'zh-CN' : 'en';
      }

      function isZhUi() {
        return getUiLocale() !== 'en';
      }
      window.__ag_ui_locale = getUiLocale;
      window.__ag_is_zh_ui = isZhUi;

      function getStrings() {
        const loc = getUiLocale();
        if (loc === 'zh-TW') {
          return {
            navTitle: 'Apple HIG',
            pageTitle: 'Apple HIG',
            manualRefreshLabel: '手動重新整理設定',
            savedBadge: '已同步',
            refreshedBadge: '已重新整理',
            subtitlePrefix: 'macOS 視覺主題預設與模型 / Token 即時監控（',
            subtitleSuffix: '）。',
            secCore: '用量顯示',
            secCoreHint: '3 項開關',
            quotaStylesSubTitle: '側邊欄額度視覺樣式（目前 / 其他模型池）',
            cacheSessionShort: '工作階段',
            cacheStepShort: '單步',
            modTheme: 'Codex 晝夜主題',
            modThemeDesc: '淺色純白與中性炭灰深色配色，隨 IDE 外觀自動切換',
            modMetrics: '即時工作階段狀態與用量統計',
            modMetricsDesc: '底部四態狀態指示、一/二級明細面板與每輪對話尾部統計',
            modQuota: '模型額度',
            modQuotaDesc: '在工作階段統計面板底部顯示目前模型池的 5h / 7d 剩餘額度',
            quotaSidebarLbl: '側邊欄模型額度',
            quotaSidebarDesc: '在「設定」上方常駐顯示目前與其他模型池額度；側邊欄收合時自動隱藏',
            quotaStyleLbl: '目前模型池',
            quotaStyleHint: '正在使用的模型池，顯示具體數值與重置時間',
            quotaOtherLbl: '其他模型池',
            quotaOtherHint: '可與目前池樣式自由組合，也可不顯示',
            qOtherLines: '標籤細線',
            qOtherText: '純文字',
            qOtherSegments: '迷你分段',
            qOtherRings: '迷你環',
            qOtherRows: '兩行',
            qOtherHidden: '不顯示',
            qStyleSegments: '分段格',
            qStyleBar: '細線',
            qStyleRings: '雙環',
            qStyleGauge: '儀表',
            qStyleDots: '點陣',
            qStyleCompact: '精簡',
            secOptional: '選用增強',
            secOptionalHint: '預設關閉，按需開啟',
            modSuggest: '輸入框下一句預測',
            modSuggestDescPre: '回覆結束後預測下一句指令，按 ',
            modSuggestDescMid: ' 或 ',
            modSuggestDescPost: ' 補全（開啟後背景常駐 ',
            modSuggestDescEnd: ' 程序）',
            agyIdle: '未啟動',
            agyWarming: '預熱中…',
            agyReady: 'agy 就緒',
            agyMissing: '未偵測到 agy',
            suggestModelLbl: '預測模型',
            suggestModelDescPre: '由 ',
            suggestModelDescPost: ' 自動依模型與檔位分組，推薦 Gemini 3.8 Flash Low',
            refreshModelsTitle: '重新拉取 agy models',
            menuModelsHdr: '模型',
            recommendedBadge: '推薦',
            modSsh: 'SSH Remote 遠端唯讀統計',
            modSshDesc: '透過遠端唯讀 Python 提取去識別化數值中繼資料，不在本機拷貝 .db 檔案',
            sshHostsLbl: '允許探測的主機（sshHosts）',
            addHostBtn: '+ 新增主機',
            addHostPlaceholder: '如 node032',
            addHostOk: '新增',
            secTelemetry: '狀態列偏好',
            layoutLbl: '底部狀態列密度',
            layoutDesc: '精簡模式顯示速度、上下文與快取；詳細模式補充 TTFT 與本步輸出，皆依寬度動態嵌入工具列或換至底部行',
            layoutCompact: '精簡',
            layoutDetailed: '詳細',
            cacheLbl: '快取命中率口徑',
            cacheDesc: '選擇狀態列顯示整個工作階段的累計命中率，或最近單步命中率',
            cacheSession: '工作階段累計',
            cacheStep: '單步',
            secFonts: '字體設定',
            fontsResetBtn: '恢復預設',
            fontsModeLbl: '自訂字體範圍',
            fontsModeDesc: '依全域或分別指定 UI 介面、對話訊息與程式碼字體',
            fontsModeGlobal: '全域',
            fontsModeSplit: '分區（UI / 訊息 / 程式碼）',
            fontGlobalLbl: '全域內文字體',
            fontGlobalDesc: '套用於介面控制項與對話內文，保留程式碼等寬字體',
            fontUiLbl: 'UI 介面字體',
            fontUiDesc: '側邊欄、按鈕、選單與設定面板',
            fontChatLbl: '對話訊息字體',
            fontChatDesc: 'AI 回覆內文、使用者氣泡與輸入框',
            fontCodeLbl: '程式碼與等寬字體',
            fontCodeDesc: '程式碼區塊、行內程式碼、程式碼審查、編輯器與等寬數值',
            fontCodexDefault: '跟隨 Codex 主題',
            secUpdate: '版本與更新',
            updTitle: '外掛版本',
            updDescIdle: '從 GitHub 儲存庫檢查新版本並直接更新，保留 user/ 個人設定',
            updDescChecking: '正在連線 GitHub 檢查最新版本與檔案清單…',
            updDescUpToDate: '目前已與遠端最新版本保持一致',
            updDescAhead: '目前本機版本高於遠端發佈版本',
            updDescAvailable: '發現新版本，點擊直接更新並熱重載生效，無需重啟 Antigravity',
            updDescMainDiff: '遠端 main 分支有檔案差異（含熱修復或本機未推送改動），可一鍵同步最新 main',
            updDescUpdating: '正在下載並校驗更新檔案，同時備份舊版本，請稍候…',
            updDescApplied: '已更新完成，背景服務正在重啟並熱重載至目前視窗…',
            updPillChecking: '檢查中…',
            updPillLatest: '已是最新',
            updPillAhead: '本機領先',
            updPillAvailablePrefix: '新版本 ',
            updPillMainDiff: 'main 有差異',
            updPillUpdating: '更新中…',
            updPillApplied: '更新完成',
            updPillErr: '檢查失敗',
            updBtnCheck: '檢查更新',
            updBtnChecking: '檢查中…',
            updBtnApply: '立即更新',
            updBtnSyncMain: '同步 main',
            updBtnUpdating: '更新中…'
          };
        }
        if (loc === 'zh-CN') {
          return {
            navTitle: 'Apple HIG',
            pageTitle: 'Apple HIG',
            manualRefreshLabel: '手动刷新配置',
            savedBadge: '已同步',
            refreshedBadge: '已刷新',
            subtitlePrefix: 'macOS 视觉主题预设与模型 / Token 实时监控（',
            subtitleSuffix: '）。',
            secCore: '用量显示',
            secCoreHint: '3 项开关',
            quotaStylesSubTitle: '侧栏额度视觉样式（当前 / 其他模型池）',
            cacheSessionShort: '会话',
            cacheStepShort: '单步',
            modTheme: 'Codex 昼夜主题',
            modThemeDesc: '浅色纯白与中性炭灰深色配色，随 IDE 外观自动切换',
            modMetrics: '实时会话状态与用量统计',
            modMetricsDesc: '底部四态状态指示、一/二级明细面板与每轮对话尾部统计',
            modQuota: '模型额度',
            modQuotaDesc: '在会话统计面板底部显示当前模型池的 5h / 7d 剩余额度',
            quotaSidebarLbl: '侧栏模型额度',
            quotaSidebarDesc: '在「系统设置」上方常驻显示当前与其他模型池额度；侧栏折叠时自动隐藏',
            quotaStyleLbl: '当前模型池',
            quotaStyleHint: '正在使用的池子，显示具体数值与重置时间',
            quotaOtherLbl: '其他模型池',
            quotaOtherHint: '可与当前池样式自由组合，也可不显示',
            qOtherLines: '标签细线',
            qOtherText: '纯文字',
            qOtherSegments: '迷你分段',
            qOtherRings: '迷你环',
            qOtherRows: '两行',
            qOtherHidden: '不显示',
            qStyleSegments: '分段格',
            qStyleBar: '细线',
            qStyleRings: '双环',
            qStyleGauge: '仪表',
            qStyleDots: '点阵',
            qStyleCompact: '紧凑',
            secOptional: '可选增强',
            secOptionalHint: '默认关闭，按需开启',
            modSuggest: '输入框下一句预测',
            modSuggestDescPre: '回复结束后预测下一句指令，按 ',
            modSuggestDescMid: ' 或 ',
            modSuggestDescPost: ' 补全（开启后后台常驻 ',
            modSuggestDescEnd: ' 进程）',
            agyIdle: '未启动',
            agyWarming: '预热中…',
            agyReady: 'agy 就绪',
            agyMissing: '未检测到 agy',
            suggestModelLbl: '预测模型',
            suggestModelDescPre: '由 ',
            suggestModelDescPost: ' 自动按模型与档位分组，推荐 Gemini 3.8 Flash Low',
            refreshModelsTitle: '重新拉取 agy models',
            menuModelsHdr: '模型',
            recommendedBadge: '推荐',
            modSsh: 'SSH Remote 远端只读统计',
            modSshDesc: '通过远端只读 Python 提取脱敏数值元数据，不在本地拷贝 .db 文件',
            sshHostsLbl: '允许探测的主机（sshHosts）',
            addHostBtn: '+ 添加主机',
            addHostPlaceholder: '如 node032',
            addHostOk: '添加',
            secTelemetry: '状态栏偏好',
            layoutLbl: '底部状态栏密度',
            layoutDesc: '紧凑模式展示速度、上下文与缓存；详细模式补充 TTFT 与本步输出，均按宽度动态嵌入工具栏或换至底部行',
            layoutCompact: '紧凑',
            layoutDetailed: '详细',
            cacheLbl: '缓存命中率口径',
            cacheDesc: '选择状态栏展示整个会话的累计命中率，或最近单步命中率',
            cacheSession: '会话累计',
            cacheStep: '单步',
            secFonts: '字体设置',
            fontsResetBtn: '恢复默认',
            fontsModeLbl: '自定义字体范围',
            fontsModeDesc: '按全局或分别指定 UI 界面、对话信息与代码字体',
            fontsModeGlobal: '全局',
            fontsModeSplit: '分区（UI / 信息 / 代码）',
            fontGlobalLbl: '全局正文字体',
            fontGlobalDesc: '作用于界面控件与对话正文，保留代码等宽字体',
            fontUiLbl: 'UI 界面字体',
            fontUiDesc: '侧边栏、按钮、菜单与设置面板',
            fontChatLbl: '对话信息字体',
            fontChatDesc: 'AI 回复正文、用户气泡与输入框',
            fontCodeLbl: '代码与等宽字体',
            fontCodeDesc: '代码块、行内代码、代码审查、编辑器与等宽数值',
            fontCodexDefault: '跟随 Codex 主题',
            secUpdate: '版本与更新',
            updTitle: '插件版本',
            updDescIdle: '从 GitHub 仓库检查新版本并直接更新，保留 user/ 个人配置',
            updDescChecking: '正在连接 GitHub 检查最新版本与文件清单…',
            updDescUpToDate: '当前已与远端最新版本保持一致',
            updDescAhead: '当前本地版本高于远端发布版本',
            updDescAvailable: '发现新版本，点击直接更新并热重载生效，无需重启 Antigravity',
            updDescMainDiff: '远端 main 分支有文件差异（含热修复或本地未推送改动），可一键同步最新 main',
            updDescUpdating: '正在下载并校验更新文件，同时备份旧版本，请稍候…',
            updDescApplied: '已更新完成，后台服务正在重启并热重载到当前窗口…',
            updPillChecking: '检查中…',
            updPillLatest: '已是最新',
            updPillAhead: '本地领先',
            updPillAvailablePrefix: '新版本 ',
            updPillMainDiff: 'main 有差异',
            updPillUpdating: '更新中…',
            updPillApplied: '更新完成',
            updPillErr: '检查失败',
            updBtnCheck: '检查更新',
            updBtnChecking: '检查中…',
            updBtnApply: '立即更新',
            updBtnSyncMain: '同步 main',
            updBtnUpdating: '更新中…'
          };
        }
        return {
          navTitle: 'Apple HIG',
          pageTitle: 'Apple HIG',
          manualRefreshLabel: 'Reload config',
          savedBadge: 'Synced',
          refreshedBadge: 'Refreshed',
          subtitlePrefix: 'macOS visual presets & live model/token telemetry (',
          subtitleSuffix: ').',
          secCore: 'Telemetry & Quota',
          secCoreHint: '3 toggles',
          quotaStylesSubTitle: 'Sidebar Quota Visual Styles (Active / Other Pools)',
          cacheSessionShort: 'Session',
          cacheStepShort: 'Step',
          modTheme: 'Codex Light & Dark Theme',
          modThemeDesc: 'Pure white light and charcoal dark palettes that follow IDE appearance automatically',
          modMetrics: 'Live Session Status & Telemetry',
          modMetricsDesc: 'Bottom 4-state status indicator, expandable L1/L2 panels, and per-turn footer stats',
          modQuota: 'Model Quota (Panel)',
          modQuotaDesc: 'Shows 5h / 7d remaining quota of the active pool at the bottom of the session stats panel',
          quotaSidebarLbl: 'Model Quota (Sidebar)',
          quotaSidebarDesc: 'Pins a quota block above Settings showing active and other pools; hidden when the sidebar collapses',
          quotaStyleLbl: 'Active Pool',
          quotaStyleHint: 'The pool in use, with exact values and reset time',
          quotaOtherLbl: 'Other Pools',
          quotaOtherHint: 'Mix freely with the active style, or hide',
          qOtherLines: 'Lines',
          qOtherText: 'Text',
          qOtherSegments: 'Mini Segments',
          qOtherRings: 'Mini Rings',
          qOtherRows: 'Rows',
          qOtherHidden: 'Hidden',
          qStyleSegments: 'Segments',
          qStyleBar: 'Bar',
          qStyleRings: 'Rings',
          qStyleGauge: 'Gauge',
          qStyleDots: 'Dots',
          qStyleCompact: 'Compact',
          secOptional: 'Optional Enhancements',
          secOptionalHint: 'Off by default, opt-in',
          modSuggest: 'Prompt Suggestions',
          modSuggestDescPre: 'Predicts the next prompt after each turn; press ',
          modSuggestDescMid: ' or ',
          modSuggestDescPost: ' to accept (runs a background ',
          modSuggestDescEnd: ' worker when enabled)',
          agyIdle: 'Stopped',
          agyWarming: 'Warming up…',
          agyReady: 'agy Ready',
          agyMissing: 'agy not found',
          suggestModelLbl: 'Suggestion Model',
          suggestModelDescPre: 'Grouped automatically from ',
          suggestModelDescPost: '; Gemini 3.8 Flash Low recommended',
          refreshModelsTitle: 'Refresh agy models',
          menuModelsHdr: 'Models',
          recommendedBadge: 'Rec',
          modSsh: 'SSH Remote Read-Only Telemetry',
          modSshDesc: 'Extracts sanitized numeric metadata via remote read-only Python with zero local .db copy',
          sshHostsLbl: 'Allowed SSH Hosts (sshHosts)',
          addHostBtn: '+ Add host',
          addHostPlaceholder: 'e.g. node032',
          addHostOk: 'Add',
          secTelemetry: 'Status Bar Preferences',
          layoutLbl: 'Status Bar Density',
          layoutDesc: 'Compact shows speed, context & cache; Detailed adds TTFT and step output. Both wrap dynamically based on width',
          layoutCompact: 'Compact',
          layoutDetailed: 'Detailed',
          cacheLbl: 'Cache Hit Rate Scope',
          cacheDesc: 'Display cumulative session cache hit rate or last-step hit rate',
          cacheSession: 'Session',
          cacheStep: 'Step',
          secFonts: 'Typography',
          fontsResetBtn: 'Reset defaults',
          fontsModeLbl: 'Custom Font Scope',
          fontsModeDesc: 'Apply one font globally or customize UI, Chat, and Code separately',
          fontsModeGlobal: 'Global',
          fontsModeSplit: 'Split (UI / Chat / Code)',
          fontGlobalLbl: 'Global Font',
          fontGlobalDesc: 'Applies to UI chrome and chat messages while keeping code monospace',
          fontUiLbl: 'UI Font',
          fontUiDesc: 'Sidebar, buttons, menus, and settings panel',
          fontChatLbl: 'Chat Message Font',
          fontChatDesc: 'Assistant replies, user bubbles, and composer',
          fontCodeLbl: 'Code & Monospace Font',
          fontCodeDesc: 'Code blocks, inline code, code review, editors, and monospace metrics',
          fontCodexDefault: 'Follow Codex Theme',
          secUpdate: 'Updates',
          updTitle: 'Plugin Version',
          updDescIdle: 'Check GitHub for updates and apply directly; user/ config is preserved',
          updDescChecking: 'Checking GitHub for the latest release and manifest…',
          updDescUpToDate: 'You are running the latest version',
          updDescAhead: 'Local build is ahead of remote release',
          updDescAvailable: 'A newer release is available; updates apply live without restarting Antigravity',
          updDescMainDiff: 'Remote main branch differs (hotfix or local changes); click Sync main to pull latest',
          updDescUpdating: 'Downloading and verifying update files while backing up previous version…',
          updDescApplied: 'Update applied; restarting background daemon to hot-reload this window…',
          updPillChecking: 'Checking…',
          updPillLatest: 'Up to date',
          updPillAhead: 'Local ahead',
          updPillAvailablePrefix: 'New ',
          updPillMainDiff: 'main differs',
          updPillUpdating: 'Updating…',
          updPillApplied: 'Updated',
          updPillErr: 'Failed',
          updBtnCheck: 'Check for Updates',
          updBtnChecking: 'Checking…',
          updBtnApply: 'Update Now',
          updBtnSyncMain: 'Sync main',
          updBtnUpdating: 'Updating…'
        };
      }

      function escHtml(s) {
        return String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function findSelectedModelInfo(modelId) {
        const families = uiState.families || AG_SETTINGS_FALLBACK_FAMILIES;
        for (let i = 0; i < families.length; i++) {
          const fam = families[i];
          if (fam.singleId === modelId) {
            return { family: fam, effortLabel: '' };
          }
          if (Array.isArray(fam.efforts)) {
            for (let j = 0; j < fam.efforts.length; j++) {
              if (fam.efforts[j].id === modelId) {
                return { family: fam, effortLabel: fam.efforts[j].label };
              }
            }
          }
        }
        return {
          family: { key: '', name: modelId || 'Gemini 3.8 Flash', efforts: [] },
          effortLabel: ''
        };
      }

      function callDaemonBinding(bindingName, payloadObj, timeoutMs = 15000) {
        return new Promise((resolve) => {
          const fn = window[bindingName];
          if (typeof fn !== 'function') return resolve(null);
          reqSeq += 1;
          const reqId = `cfg-${Date.now()}-${reqSeq}`;
          const timer = setTimeout(() => {
            pendingReqs.delete(reqId);
            resolve(null);
          }, timeoutMs);
          pendingReqs.set(reqId, (res) => {
            clearTimeout(timer);
            resolve(res);
          });
          try {
            fn(JSON.stringify(Object.assign({ reqId }, payloadObj || {})));
          } catch {
            clearTimeout(timer);
            pendingReqs.delete(reqId);
            resolve(null);
          }
        });
      }

      window.__ag_on_settings_state = (reqId, payload) => {
        if (disposed) return;
        const cb = pendingReqs.get(reqId);
        if (cb) {
          pendingReqs.delete(reqId);
          cb(payload);
        }
      };

      function applyRemoteState(res, flashSaved) {
        if (!res || !res.ok) return;
        if (res.config) {
          uiState.config = {
            telemetryLayout: res.config.telemetryLayout || uiState.config.telemetryLayout,
            telemetryCacheMode: res.config.telemetryCacheMode || uiState.config.telemetryCacheMode,
            quotaStyle: res.config.quotaStyle || uiState.config.quotaStyle,
            quotaOtherStyle: res.config.quotaOtherStyle || uiState.config.quotaOtherStyle,
            fonts: res.config.fonts ? normalizeLocalFonts(res.config.fonts) : uiState.config.fonts,
            promptSuggestionModel: res.config.promptSuggestionModel || uiState.config.promptSuggestionModel,
            sshHosts: Array.isArray(res.config.sshHosts) ? res.config.sshHosts.slice() : uiState.config.sshHosts,
            modules: Object.assign({}, uiState.config.modules, res.config.modules || {})
          };
        }
        if (res.agyStatus) {
          uiState.agyStatus = Object.assign({}, res.agyStatus);
          window.__ag_settings_agy_cache = Object.assign({}, res.agyStatus);
        }
        if (res.modelsInfo && Array.isArray(res.modelsInfo.families) && res.modelsInfo.families.length > 0) {
          uiState.families = res.modelsInfo.families;
          window.__ag_settings_models_cache = res.modelsInfo.families;
        }
        if (res.installedFonts && typeof res.installedFonts === 'object') {
          uiState.installedFonts = {
            sans: Array.isArray(res.installedFonts.sans) ? res.installedFonts.sans.slice() : [],
            mono: Array.isArray(res.installedFonts.mono) ? res.installedFonts.mono.slice() : []
          };
          window.__ag_settings_fonts_cache = uiState.installedFonts;
        }
        if (flashSaved) {
          window.__ag_settings_saved_label = flashSaved === 'refreshed' ? 'refreshed' : 'saved';
          window.__ag_settings_saved_until = Date.now() + 1800;
        }
        renderPane();
        syncStatusPoller();
      }

      async function fetchSettingsState({ includeModels = false, refreshModels = false, forceReload = false } = {}) {
        if (forceReload) {
          refreshingAll = true;
          window.__ag_settings_saved_label = 'refreshed';
          window.__ag_settings_saved_until = Date.now() + 2400;
          const paneEl = document.getElementById('ag-settings-pane');
          if (paneEl) window.__ag_settings_scroll_top = paneEl.scrollTop;
          updateRefreshSpin();
        }
        if (refreshModels) {
          refreshingModels = true;
          updateRefreshSpin();
        }
        const res = await callDaemonBinding('__agGetSettingsState', { includeModels, refreshModels, forceReload });
        if (forceReload) {
          refreshingAll = false;
          updateRefreshSpin();
        }
        if (refreshModels) {
          refreshingModels = false;
          updateRefreshSpin();
        }
        if (!disposed && res) {
          applyRemoteState(res, forceReload ? 'refreshed' : false);
        }
      }

      async function checkPluginUpdate() {
        if (uiState.update.phase === 'checking' || uiState.update.phase === 'updating') return;
        uiState.update = Object.assign({}, uiState.update, { phase: 'checking', error: '' });
        window.__ag_settings_update_cache = Object.assign({}, uiState.update);
        renderPane();

        const res = await callDaemonBinding('__agCheckPluginUpdate', {}, 20000);
        if (disposed) return;
        if (!res || !res.ok) {
          uiState.update = Object.assign({}, uiState.update, {
            phase: 'done',
            status: 'error',
            updateAvailable: false,
            canSyncMain: false,
            error: (res && res.error) || 'Network error'
          });
        } else {
          uiState.update = {
            phase: 'done',
            status: res.status || 'up_to_date',
            currentVersion: res.currentVersion || '',
            latestVersion: res.latestVersion || '',
            updateAvailable: Boolean(res.updateAvailable),
            canSyncMain: Boolean(res.canSyncMain),
            changedCount: Number(res.changedCount || 0),
            targetRef: res.targetRef || 'main',
            error: ''
          };
        }
        window.__ag_settings_update_cache = Object.assign({}, uiState.update);
        renderPane();
      }

      async function applyPluginUpdateAction() {
        if (uiState.update.phase === 'updating' || uiState.update.phase === 'checking') return;
        const ref = uiState.update.targetRef || 'main';
        uiState.update = Object.assign({}, uiState.update, { phase: 'updating', error: '' });
        window.__ag_settings_update_cache = Object.assign({}, uiState.update);
        const paneEl = document.getElementById('ag-settings-pane');
        if (paneEl) window.__ag_settings_scroll_top = paneEl.scrollTop;
        renderPane();

        const res = await callDaemonBinding('__agApplyPluginUpdate', { ref }, 60000);
        if (disposed) return;
        if (!res || !res.ok) {
          uiState.update = Object.assign({}, uiState.update, {
            phase: 'done',
            status: 'error',
            error: (res && res.error) || 'Update failed'
          });
        } else {
          uiState.update = {
            phase: 'applied',
            status: 'applied',
            currentVersion: res.version || uiState.update.latestVersion,
            latestVersion: res.version || uiState.update.latestVersion,
            updateAvailable: false,
            canSyncMain: false,
            changedCount: 0,
            targetRef: 'main',
            error: ''
          };
          window.__ag_settings_saved_label = 'refreshed';
          window.__ag_settings_saved_until = Date.now() + 3000;
        }
        window.__ag_settings_update_cache = Object.assign({}, uiState.update);
        renderPane();
      }

      async function commitPatch(patch) {
        // Optimistic local state update for snappy UX
        if (patch.modules) {
          Object.assign(uiState.config.modules, patch.modules);
          if (patch.modules.promptSuggestions === false) {
            uiState.agyStatus = Object.assign({}, uiState.agyStatus, { running: false, ready: false, warmed: false });
          } else if (patch.modules.promptSuggestions === true && uiState.agyStatus.available) {
            uiState.agyStatus = Object.assign({}, uiState.agyStatus, { running: true, warmed: false });
          }
        }
        if (patch.telemetryLayout) uiState.config.telemetryLayout = patch.telemetryLayout;
        if (patch.telemetryCacheMode) uiState.config.telemetryCacheMode = patch.telemetryCacheMode;
        if (patch.quotaStyle) {
          uiState.config.quotaStyle = patch.quotaStyle;
          if (typeof window.__ag_set_quota_style === 'function') {
            try { window.__ag_set_quota_style(patch.quotaStyle); } catch {}
          }
        }
        if (patch.quotaOtherStyle) {
          uiState.config.quotaOtherStyle = patch.quotaOtherStyle;
          if (typeof window.__ag_set_quota_other_style === 'function') {
            try { window.__ag_set_quota_other_style(patch.quotaOtherStyle); } catch {}
          }
        }
        if (patch.fonts && typeof patch.fonts === 'object') {
          uiState.config.fonts = normalizeLocalFonts(Object.assign({}, uiState.config.fonts, patch.fonts));
          if (typeof window.__ag_apply_user_fonts === 'function') {
            try { window.__ag_apply_user_fonts(uiState.config.fonts); } catch {}
          }
        }
        if (patch.promptSuggestionModel) {
          uiState.config.promptSuggestionModel = patch.promptSuggestionModel;
          if (uiState.config.modules.promptSuggestions && uiState.agyStatus.available) {
            uiState.agyStatus = Object.assign({}, uiState.agyStatus, { warmed: false, running: true });
          }
        }
        if (Array.isArray(patch.sshHosts)) {
          uiState.config.sshHosts = patch.sshHosts.slice();
        }
        window.__ag_settings_saved_label = 'saved';
        window.__ag_settings_saved_until = Date.now() + 1800;
        const paneEl = document.getElementById('ag-settings-pane');
        if (paneEl) window.__ag_settings_scroll_top = paneEl.scrollTop;
        renderPane();
        syncStatusPoller();

        const res = await callDaemonBinding('__agUpdateSettings', { patch });
        if (!disposed && res) {
          applyRemoteState(res, true);
        }
      }

      function syncStatusPoller() {
        if (statusPollTimer) {
          clearInterval(statusPollTimer);
          statusPollTimer = null;
        }
        const needPoll =
          Boolean(window.__ag_settings_tab_open) &&
          Boolean(activeDlg && activeDlg.isConnected) &&
          Boolean(uiState.config.modules.promptSuggestions) &&
          uiState.agyStatus.available !== false &&
          !uiState.agyStatus.warmed;
        if (!needPoll) return;
        statusPollTimer = setInterval(() => {
          if (disposed || !window.__ag_settings_tab_open || !activeDlg || !activeDlg.isConnected) {
            syncStatusPoller();
            return;
          }
          fetchSettingsState({ includeModels: false, refreshModels: false });
        }, 1500);
      }

      function updateRefreshSpin() {
        const icon = document.getElementById('ag-s-refresh-icon');
        if (icon) icon.classList.toggle('ag-s-spin', Boolean(refreshingModels));
        const hdrIcon = document.getElementById('ag-s-manual-refresh-icon');
        if (hdrIcon) hdrIcon.classList.toggle('ag-s-spin', Boolean(refreshingAll));
      }

      function hideModelMenus({ restoreFocus = false, fromPointer = false } = {}) {
        // Reset cached submenu anchor whenever menus hide
        lastSubAnchorBtn = null;
        if (hoverSwitchTimer) {
          clearTimeout(hoverSwitchTimer);
          hoverSwitchTimer = null;
        }
        const sub = document.getElementById('ag-settings-effort-menu');
        const root = document.getElementById('ag-settings-model-menu');
        const trigger = document.getElementById('ag-s-model-trigger');
        if (sub) {
          if (SUPPORTS_POPOVER) {
            try {
              if (sub.matches(':popover-open')) sub.hidePopover();
            } catch {}
          } else {
            sub.hidden = true;
          }
        }
        if (root) {
          if (SUPPORTS_POPOVER) {
            try {
              if (root.matches(':popover-open')) root.hidePopover();
            } catch {}
          } else {
            root.hidden = true;
          }
        }
        if (trigger) {
          trigger.setAttribute('aria-expanded', 'false');
          if (restoreFocus) {
            try {
              trigger.focus({ focusVisible: !fromPointer });
            } catch {
              try { trigger.focus(); } catch {}
            }
          }
        }
      }

      function isPopoverOpen(el) {
        if (!el) return false;
        if (SUPPORTS_POPOVER) {
          try {
            return el.matches(':popover-open');
          } catch {
            return false;
          }
        }
        return !el.hidden;
      }

      function positionFixedOverlay(overlayEl, anchorEl, placement) {
        if (!overlayEl || !anchorEl) return;
        overlayEl.setAttribute('data-js-pos', '1');
        const ar = anchorEl.getBoundingClientRect();
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 800;
        const ow = overlayEl.offsetWidth || (placement === 'submenu' ? 172 : 272);
        const oh = overlayEl.offsetHeight || 220;
        let left;
        let top;
        if (placement === 'submenu') {
          const parentBox = (anchorEl.closest && anchorEl.closest('#ag-settings-model-menu')) || anchorEl;
          const pr = parentBox.getBoundingClientRect();
          left = pr.right + 6;
          if (left + ow > vw - 12) {
            left = pr.left - ow - 6;
          }
          if (left < 12) {
            left = Math.max(12, vw - ow - 12);
          }
          top = ar.top - 6;
          if (top + oh > vh - 12) top = vh - oh - 12;
          if (top < 12) top = 12;
        } else {
          left = ar.right - ow;
          if (left < 12) left = Math.max(12, ar.left);
          if (left + ow > vw - 12) left = Math.max(12, vw - ow - 12);
          top = ar.bottom + 6;
          if (top + oh > vh - 12 && ar.top - oh - 6 >= 12) {
            top = ar.top - oh - 6;
          } else if (top + oh > vh - 12) {
            top = Math.max(12, vh - oh - 12);
          }
        }
        overlayEl.style.left = Math.round(left) + 'px';
        overlayEl.style.top = Math.round(top) + 'px';
      }

      function openEffortSubmenu(fam, anchorBtn, { focusFirst = false } = {}) {
        const sub = document.getElementById('ag-settings-effort-menu');
        if (!sub) return;
        if (!fam || !Array.isArray(fam.efforts) || fam.efforts.length === 0) {
          lastSubAnchorBtn = null;
          if (isPopoverOpen(sub)) {
            if (SUPPORTS_POPOVER) {
              try { sub.hidePopover(); } catch {}
            } else {
              sub.hidden = true;
            }
          }
          return;
        }

        const listEl = sub.querySelector('.ag-s-menu-list');
        if (listEl) {
          const curId = uiState.config.promptSuggestionModel;
          listEl.innerHTML = fam.efforts
            .map((ef) => {
              const isSel = ef.id === curId;
              return (
                '<button type="button" class="ag-s-menu-row" role="menuitemradio" aria-checked="' +
                (isSel ? 'true' : 'false') +
                '" data-pick-effort="' +
                escHtml(ef.id) +
                '">' +
                '<span>' +
                escHtml(ef.label) +
                '</span>' +
                (isSel
                  ? '<svg class="ag-s-menu-row-check" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>'
                  : '') +
                '</button>'
              );
            })
            .join('');
        }

        if (SUPPORTS_POPOVER) {
          try {
            if (SUPPORTS_IMPLICIT_ANCHOR) {
              const alreadyOpen = isPopoverOpen(sub);
              if (!alreadyOpen || lastSubAnchorBtn !== anchorBtn) {
                if (alreadyOpen) {
                  try { sub.hidePopover(); } catch {}
                }
                sub.removeAttribute('data-js-pos');
                sub.style.left = '';
                sub.style.top = '';
                sub.showPopover({ source: anchorBtn });
                lastSubAnchorBtn = anchorBtn;
              }
            } else {
              if (!isPopoverOpen(sub)) sub.showPopover();
              positionFixedOverlay(sub, anchorBtn, 'submenu');
              lastSubAnchorBtn = anchorBtn;
            }
          } catch {
            try {
              if (!isPopoverOpen(sub)) sub.showPopover();
              positionFixedOverlay(sub, anchorBtn, 'submenu');
              lastSubAnchorBtn = anchorBtn;
            } catch {}
          }
        } else {
          sub.hidden = false;
          positionFixedOverlay(sub, anchorBtn, 'submenu');
          lastSubAnchorBtn = anchorBtn;
        }

        if (focusFirst && listEl) {
          const firstBtn = listEl.querySelector('button[aria-checked="true"]') || listEl.querySelector('button');
          if (firstBtn) firstBtn.focus();
        }
      }

      function renderModelMenuItems() {
        const root = document.getElementById('ag-settings-model-menu');
        if (!root) return;
        const s = getStrings();
        const hdr = root.querySelector('.ag-s-menu-hdr');
        if (hdr) hdr.textContent = s.menuModelsHdr;

        const listEl = root.querySelector('.ag-s-menu-list');
        if (!listEl) return;
        const selInfo = findSelectedModelInfo(uiState.config.promptSuggestionModel);
        const families = uiState.families || AG_SETTINGS_FALLBACK_FAMILIES;

        listEl.innerHTML = families
          .map((fam) => {
            const isSelectedFam = selInfo.family.key === fam.key;
            const isHovered = hoveredFamilyKey === fam.key;
            const hasSub = Array.isArray(fam.efforts) && fam.efforts.length > 0;
            const displayEffort = isSelectedFam ? selInfo.effortLabel : fam.defaultEffort || '';
            const roleAttr = hasSub
              ? SUPPORTS_FOCUSGROUP
                ? ''
                : ' role="menuitem"'
              : ' role="menuitemradio" aria-checked="' + (isSelectedFam ? 'true' : 'false') + '"';

            return (
              '<button type="button" class="ag-s-menu-row"' +
              roleAttr +
              (hasSub ? ' aria-haspopup="menu" aria-expanded="' + (isHovered ? 'true' : 'false') + '"' : '') +
              ' data-fam-key="' +
              escHtml(fam.key) +
              '" data-selected="' +
              (isSelectedFam ? 'true' : 'false') +
              '" data-hovered="' +
              (isHovered ? 'true' : 'false') +
              '">' +
              '<span class="ag-s-menu-row-left">' +
              '<span class="ag-s-menu-row-name">' +
              escHtml(fam.name) +
              '</span>' +
              (displayEffort ? '<span class="ag-s-menu-row-effort">' + escHtml(displayEffort) + '</span>' : '') +
              (fam.recommended ? '<span class="ag-s-menu-badge">' + escHtml(s.recommendedBadge) + '</span>' : '') +
              '</span>' +
              '<span class="ag-s-menu-row-right" aria-hidden="true">' +
              (hasSub
                ? '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l4 4-4 4"/></svg>'
                : isSelectedFam
                ? '<svg class="ag-s-menu-row-check" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>'
                : '') +
              '</span>' +
              '</button>'
            );
          })
          .join('');
      }

      function ensureModelPopovers() {
        let root = document.getElementById('ag-settings-model-menu');
        if (root) return root;

        root = document.createElement('div');
        root.id = 'ag-settings-model-menu';
        if (SUPPORTS_POPOVER) {
          root.setAttribute('popover', 'auto');
        } else {
          root.hidden = true;
        }

        const fg = document.createElement('div');
        fg.setAttribute('focusgroup', 'menu nomemory');
        if (!SUPPORTS_FOCUSGROUP) fg.setAttribute('role', 'menu');
        fg.setAttribute('aria-labelledby', 'ag-s-model-trigger');

        const hdr = document.createElement('div');
        hdr.className = 'ag-s-menu-hdr';
        const list = document.createElement('div');
        list.className = 'ag-s-menu-list';

        const sub = document.createElement('div');
        sub.id = 'ag-settings-effort-menu';
        if (SUPPORTS_POPOVER) {
          sub.setAttribute('popover', 'auto');
        } else {
          sub.hidden = true;
        }
        const subFg = document.createElement('div');
        subFg.setAttribute('focusgroup', 'menu nomemory');
        if (!SUPPORTS_FOCUSGROUP) subFg.setAttribute('role', 'menu');
        subFg.setAttribute('aria-label', 'Thinking effort');
        subFg.innerHTML =
          '<div class="ag-s-menu-hdr">' +
          '<span>Thinking effort</span>' +
          '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">' +
          '<circle cx="8" cy="8" r="6"/><path d="M8 7v4M8 4.8h.01" stroke-linecap="round"/>' +
          '</svg>' +
          '</div>' +
          '<div class="ag-s-menu-list"></div>';
        sub.appendChild(subFg);

        fg.appendChild(hdr);
        fg.appendChild(list);
        fg.appendChild(sub);
        root.appendChild(fg);
        document.body.appendChild(root);

        root.addEventListener('toggle', (ev) => {
          const trigger = document.getElementById('ag-s-model-trigger');
          const open = ev.newState === 'open';
          if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (!open && isPopoverOpen(sub)) {
            try { sub.hidePopover(); } catch {}
          }
        });

        // Hover Level 1 row -> preview Level 2 effort submenu (short grace delay when submenu is open to aid diagonal travel)
        sub.addEventListener('mouseenter', () => {
          if (hoverSwitchTimer) {
            clearTimeout(hoverSwitchTimer);
            hoverSwitchTimer = null;
          }
        });
        list.addEventListener('mouseover', (ev) => {
          const row = ev.target && ev.target.closest ? ev.target.closest('[data-fam-key]') : null;
          if (!row) return;
          const key = row.getAttribute('data-fam-key');
          if (!key) return;
          if (hoverSwitchTimer) {
            clearTimeout(hoverSwitchTimer);
            hoverSwitchTimer = null;
          }
          const applyHoverRow = () => {
            if (disposed || !isPopoverOpen(root)) return;
            if (key !== hoveredFamilyKey) {
              hoveredFamilyKey = key;
              list.querySelectorAll('[data-fam-key]').forEach((b) => {
                const isH = b.getAttribute('data-fam-key') === key;
                b.setAttribute('data-hovered', isH ? 'true' : 'false');
                if (b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', isH ? 'true' : 'false');
              });
            }
            if (document.activeElement && document.activeElement !== row && list.contains(document.activeElement)) {
              try {
                row.focus({ focusVisible: false });
              } catch {
                try { row.focus(); } catch {}
              }
            }
            const fam = (uiState.families || AG_SETTINGS_FALLBACK_FAMILIES).find((f) => f.key === key);
            openEffortSubmenu(fam, row, { focusFirst: false });
          };
          if (key !== hoveredFamilyKey && isPopoverOpen(sub) && ev.isTrusted) {
            hoverSwitchTimer = setTimeout(() => {
              hoverSwitchTimer = null;
              applyHoverRow();
            }, 60);
          } else {
            applyHoverRow();
          }
        });

        // Click Level 1 row
        list.addEventListener('click', (ev) => {
          const row = ev.target && ev.target.closest ? ev.target.closest('[data-fam-key]') : null;
          if (!row) return;
          const key = row.getAttribute('data-fam-key');
          const fam = (uiState.families || AG_SETTINGS_FALLBACK_FAMILIES).find((f) => f.key === key);
          if (!fam) return;
          if (fam.singleId) {
            hideModelMenus({ restoreFocus: true, fromPointer: ev.detail !== 0 });
            commitPatch({ promptSuggestionModel: fam.singleId });
          } else {
            hoveredFamilyKey = key;
            openEffortSubmenu(fam, row, { focusFirst: ev.detail === 0 });
          }
        });

        // Click Level 2 effort item
        sub.addEventListener('click', (ev) => {
          const btn = ev.target && ev.target.closest ? ev.target.closest('[data-pick-effort]') : null;
          if (!btn) return;
          const id = btn.getAttribute('data-pick-effort');
          if (!id) return;
          hideModelMenus({ restoreFocus: true, fromPointer: ev.detail !== 0 });
          commitPatch({ promptSuggestionModel: id });
        });

        // Keyboard navigation across Level 1 & Level 2
        const handleMenuKeydown = (menuEl, isSub) => (ev) => {
          const items = Array.from(menuEl.querySelectorAll('.ag-s-menu-list > button'));
          if (items.length === 0) return;
          const idx = items.indexOf(document.activeElement);
          if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp' || ev.key === 'Home' || ev.key === 'End') {
            ev.preventDefault();
            ev.stopPropagation();
            const nextIdx =
              ev.key === 'Home'
                ? 0
                : ev.key === 'End'
                ? items.length - 1
                : idx < 0
                ? 0
                : (idx + (ev.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
            const nextBtn = items[nextIdx];
            nextBtn.focus();
            if (!isSub) {
              const key = nextBtn.getAttribute('data-fam-key');
              hoveredFamilyKey = key || '';
              const fam = (uiState.families || AG_SETTINGS_FALLBACK_FAMILIES).find((f) => f.key === key);
              openEffortSubmenu(fam, nextBtn, { focusFirst: false });
            }
          } else if (!isSub && ev.key === 'ArrowRight' && idx >= 0) {
            const key = items[idx].getAttribute('data-fam-key');
            const fam = (uiState.families || AG_SETTINGS_FALLBACK_FAMILIES).find((f) => f.key === key);
            if (fam && fam.efforts && fam.efforts.length > 0) {
              ev.preventDefault();
              ev.stopPropagation();
              openEffortSubmenu(fam, items[idx], { focusFirst: true });
            }
          } else if (isSub && (ev.key === 'ArrowLeft' || ev.key === 'Escape')) {
            ev.preventDefault();
            ev.stopPropagation();
            if (SUPPORTS_POPOVER) {
              try { sub.hidePopover(); } catch {}
            } else {
              sub.hidden = true;
            }
            const parentRow = list.querySelector('[data-fam-key="' + hoveredFamilyKey + '"]');
            if (parentRow) parentRow.focus();
          } else if (!isSub && ev.key === 'Escape') {
            ev.preventDefault();
            ev.stopPropagation();
            hideModelMenus({ restoreFocus: true, fromPointer: false });
          } else if (ev.key === 'Tab') {
            hideModelMenus({ restoreFocus: false });
          }
        };

        list.addEventListener('keydown', handleMenuKeydown(root, false));
        sub.addEventListener('keydown', handleMenuKeydown(sub, true));

        return root;
      }

      function toggleModelMenu(triggerBtn, fromKeyboard) {
        const root = ensureModelPopovers();
        if (isPopoverOpen(root)) {
          hideModelMenus({ restoreFocus: fromKeyboard, fromPointer: !fromKeyboard });
          return;
        }
        const selInfo = findSelectedModelInfo(uiState.config.promptSuggestionModel);
        hoveredFamilyKey = selInfo.family.key || (uiState.families[0] && uiState.families[0].key) || '';
        renderModelMenuItems();

        if (SUPPORTS_POPOVER) {
          try {
            if (SUPPORTS_IMPLICIT_ANCHOR) {
              root.removeAttribute('data-js-pos');
              root.style.left = '';
              root.style.top = '';
              root.showPopover({ source: triggerBtn });
            } else {
              root.showPopover();
              positionFixedOverlay(root, triggerBtn, 'root');
            }
          } catch {
            try {
              root.showPopover();
              positionFixedOverlay(root, triggerBtn, 'root');
            } catch {}
          }
        } else {
          root.hidden = false;
          positionFixedOverlay(root, triggerBtn, 'root');
        }
        triggerBtn.setAttribute('aria-expanded', 'true');

        // Preview submenu for currently selected family on open
        const selectedRow = root.querySelector('[data-fam-key="' + hoveredFamilyKey + '"]');
        const selectedFam = (uiState.families || AG_SETTINGS_FALLBACK_FAMILIES).find((f) => f.key === hoveredFamilyKey);
        if (selectedRow && selectedFam && selectedFam.efforts && selectedFam.efforts.length > 0) {
          openEffortSubmenu(selectedFam, selectedRow, { focusFirst: false });
        }
        if (fromKeyboard) {
          const focusTarget = selectedRow || root.querySelector('.ag-s-menu-list > button');
          if (focusTarget) focusTarget.focus();
        }
      }

      let activeFontSlot = '';
      let activeFontTrigger = null;
      let cachedDetectedFonts = null;

      function detectAvailableFonts() {
        if (cachedDetectedFonts) return cachedDetectedFonts;
        const bundled = new Set();
        try {
          if (document.fonts && typeof document.fonts[Symbol.iterator] === 'function') {
            for (const f of document.fonts) {
              if (f && f.family) bundled.add(String(f.family).replace(/^["']|["']$/g, '').trim());
            }
          }
        } catch {}

        let hasFont = () => false;
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
          if (ctx) {
            const sample = 'mmmmmmmmmmlli中文测试12345';
            const measure = (font) => {
              ctx.font = '72px ' + font;
              return ctx.measureText(sample).width;
            };
            const baseMono = measure('monospace');
            const baseSans = measure('sans-serif');
            const baseSerif = measure('serif');
            hasFont = (name) => {
              if (bundled.has(name)) return true;
              const q = JSON.stringify(name);
              return (
                measure(q + ',monospace') !== baseMono ||
                measure(q + ',sans-serif') !== baseSans ||
                measure(q + ',serif') !== baseSerif
              );
            };
          }
        } catch {}

        const sansCandidates = [
          'Inter',
          'Google Sans',
          'PingFang SC',
          'Hiragino Sans GB',
          'Microsoft YaHei UI',
          'Microsoft YaHei',
          'Segoe UI',
          'LXGW WenKai',
          'LXGW WenKai Screen',
          'HarmonyOS Sans SC',
          'MiSans',
          'OPPO Sans',
          'Alibaba PuHuiTi 3.0',
          'Noto Sans SC',
          'Noto Sans CJK SC',
          'Source Han Sans SC',
          'Sarasa Gothic SC',
          'Songti SC',
          'Noto Serif SC',
          'Kaiti SC',
          'Heiti SC',
          'Helvetica Neue',
          'Georgia'
        ];
        const monoCandidates = [
          'Google Sans Code',
          'SF Mono',
          'JetBrains Mono',
          'Fira Code',
          'Maple Mono',
          'Maple Mono NF CN',
          'Monaspace Neon',
          'Cascadia Code',
          'Cascadia Mono',
          'Iosevka',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'Source Code Pro',
          'IBM Plex Mono',
          'Roboto Mono',
          'Sarasa Mono SC',
          'Ubuntu Mono',
          'Hack',
          'MesloLGS NF',
          'DejaVu Sans Mono'
        ];

        const sans = sansCandidates.filter(hasFont);
        const mono = monoCandidates.filter(hasFont);
        cachedDetectedFonts = {
          sans: sans.length > 0 ? sans : ['Inter', 'Google Sans'],
          mono: mono.length > 0 ? mono : ['Google Sans Code', 'Menlo', 'Consolas']
        };
        return cachedDetectedFonts;
      }

      function positionFontMenuInModal(menu, anchorEl) {
        if (!menu || !anchorEl) return;
        menu.setAttribute('data-js-pos', '1');
        const ar = anchorEl.getBoundingClientRect();
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 800;
        const boundsEl =
          activeDlg ||
          (anchorEl.closest && anchorEl.closest('.settings-modal-container, [role="dialog"]')) ||
          document.getElementById('ag-settings-pane');
        const br = boundsEl ? boundsEl.getBoundingClientRect() : { top: 0, bottom: vh, left: 0, right: vw };
        const pad = 10;
        const minTop = Math.max(12, br.top + pad);
        const maxBottom = Math.min(vh - 12, br.bottom - pad);
        const minLeft = Math.max(12, br.left + pad);
        const maxRight = Math.min(vw - 12, br.right - pad);

        menu.style.maxHeight = '';
        const ow = menu.offsetWidth || 228;
        const naturalH = Math.max(44, Math.min(248, (menu.scrollHeight || 180) + 4));
        const spaceBelow = Math.max(0, maxBottom - (ar.bottom + 6));
        const spaceAbove = Math.max(0, ar.top - 6 - minTop);

        const openAbove = spaceBelow < naturalH && spaceAbove > spaceBelow;
        const availH = openAbove ? spaceAbove : spaceBelow;
        const maxH = Math.max(88, Math.min(248, availH));
        menu.style.maxHeight = Math.floor(maxH) + 'px';

        const actualH = Math.min(menu.offsetHeight || naturalH, maxH);
        let top = openAbove ? ar.top - actualH - 6 : ar.bottom + 6;
        if (top + actualH > maxBottom) top = maxBottom - actualH;
        if (top < minTop) top = minTop;

        let left = ar.right - ow;
        if (left + ow > maxRight) left = maxRight - ow;
        if (left < minLeft) left = minLeft;

        menu.style.left = Math.round(left) + 'px';
        menu.style.top = Math.round(top) + 'px';
      }

      function hideFontMenu({ restoreFocus = false, fromPointer = false } = {}) {
        const menu = document.getElementById('ag-settings-font-menu');
        if (menu) {
          if (SUPPORTS_POPOVER) {
            try {
              if (menu.matches(':popover-open')) menu.hidePopover();
            } catch {}
          } else {
            menu.hidden = true;
          }
        }
        if (activeFontTrigger) {
          activeFontTrigger.setAttribute('aria-expanded', 'false');
          if (restoreFocus) {
            try {
              activeFontTrigger.focus({ focusVisible: !fromPointer });
            } catch {
              try { activeFontTrigger.focus(); } catch {}
            }
          }
        }
        activeFontSlot = '';
        activeFontTrigger = null;
      }

      function ensureFontMenu() {
        let menu = document.getElementById('ag-settings-font-menu');
        if (menu) return menu;

        menu = document.createElement('div');
        menu.id = 'ag-settings-font-menu';
        menu.setAttribute('data-js-pos', '1');
        if (SUPPORTS_POPOVER) {
          menu.setAttribute('popover', 'auto');
        } else {
          menu.hidden = true;
        }
        menu.innerHTML = '<div class="ag-s-menu-list" role="menu"></div>';
        document.body.appendChild(menu);

        menu.addEventListener('toggle', (ev) => {
          if (ev.newState !== 'open') {
            if (activeFontTrigger) activeFontTrigger.setAttribute('aria-expanded', 'false');
            activeFontSlot = '';
            activeFontTrigger = null;
          }
        });

        menu.addEventListener('click', (ev) => {
          const row = ev.target && ev.target.closest ? ev.target.closest('[data-pick-font]') : null;
          if (!row || !activeFontSlot) return;
          const slot = activeFontSlot;
          const val = row.getAttribute('data-pick-font') || '';
          hideFontMenu({ restoreFocus: true, fromPointer: ev.detail !== 0 });
          if ((uiState.config.fonts[slot] || '') !== val) {
            commitPatch({ fonts: { [slot]: val } });
          }
        });

        return menu;
      }

      function toggleFontMenu(slot, triggerBtn, fromKeyboard) {
        const menu = ensureFontMenu();
        if (isPopoverOpen(menu) && activeFontSlot === slot) {
          hideFontMenu({ restoreFocus: fromKeyboard, fromPointer: !fromKeyboard });
          return;
        }
        hideModelMenus({ restoreFocus: false });
        if (activeFontTrigger && activeFontTrigger !== triggerBtn) {
          activeFontTrigger.setAttribute('aria-expanded', 'false');
        }

        activeFontSlot = slot;
        activeFontTrigger = triggerBtn;

        const s = getStrings();
        const curVal = (uiState.config.fonts && uiState.config.fonts[slot]) || '';
        const detected = detectAvailableFonts();
        const scanned = uiState.installedFonts || { sans: [], mono: [] };
        const isMono = slot === 'code';
        const items = [{ value: '', label: s.fontCodexDefault, preview: '' }];
        const seen = new Set(['']);

        const mergedList = (isMono ? detected.mono : detected.sans).concat(
          isMono ? scanned.mono || [] : scanned.sans || []
        );
        for (let i = 0; i < mergedList.length; i++) {
          const name = mergedList[i];
          if (!name) continue;
          const key = name.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          items.push({ value: name, label: name, preview: name });
        }
        if (curVal && !seen.has(curVal.toLowerCase())) {
          items.splice(1, 0, { value: curVal, label: curVal, preview: curVal });
        }

        const listEl = menu.querySelector('.ag-s-menu-list');
        if (listEl) {
          listEl.innerHTML = items
            .map((it) => {
              const isSel = curVal.toLowerCase() === it.value.toLowerCase();
              const prevStack =
                it.preview && typeof buildFontStack === 'function'
                  ? buildFontStack(it.preview, isMono ? 'mono' : 'sans')
                  : '';
              return (
                '<button type="button" class="ag-s-menu-row" role="menuitemradio" aria-checked="' +
                (isSel ? 'true' : 'false') +
                '" data-selected="' +
                (isSel ? 'true' : 'false') +
                '" data-pick-font="' +
                escHtml(it.value) +
                '">' +
                '<span class="ag-s-menu-row-name"' +
                (prevStack ? ' style="font-family:' + escHtml(prevStack) + ' !important"' : '') +
                '>' +
                escHtml(it.label) +
                '</span>' +
                '<span class="ag-s-menu-row-right" aria-hidden="true">' +
                (isSel
                  ? '<svg class="ag-s-menu-row-check" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>'
                  : '') +
                '</span>' +
                '</button>'
              );
            })
            .join('');
        }

        if (SUPPORTS_POPOVER) {
          try {
            menu.showPopover();
          } catch {}
        } else {
          menu.hidden = false;
        }
        positionFontMenuInModal(menu, triggerBtn);
        triggerBtn.setAttribute('aria-expanded', 'true');

        if (fromKeyboard && listEl) {
          const target = listEl.querySelector('button[aria-checked="true"]') || listEl.querySelector('button');
          if (target) target.focus();
        }
      }

      function renderPane() {
        const navBtn = document.getElementById('ag-settings-nav-btn');
        const s = getStrings();
        if (navBtn) {
          const lbl = navBtn.querySelector('.ag-s-nav-label');
          if (lbl) lbl.textContent = s.navTitle;
          const ver = navBtn.querySelector('.ag-s-nav-ver');
          if (ver) ver.textContent = '';
        }

        const pane = document.getElementById('ag-settings-pane');
        if (!pane) return;

        const cfg = uiState.config;
        const mods = cfg.modules || {};
        const quotaOn = mods.quota !== false;
        const curQuotaStyle = ['segments', 'bar', 'rings', 'gauge', 'dots', 'compact'].includes(cfg.quotaStyle)
          ? cfg.quotaStyle
          : 'segments';
        const psOn = Boolean(mods.promptSuggestions);
        const sshOn = Boolean(mods.sshRemote);

        const quotaStyleCardsHtml = [
          {
            id: 'segments',
            label: s.qStyleSegments,
            svg:
              '<svg width="42" height="16" viewBox="0 0 42 16" fill="none" aria-hidden="true">' +
              '<rect x="1" y="3" width="6.5" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="9.3" y="3" width="6.5" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="17.6" y="3" width="6.5" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="25.9" y="3" width="6.5" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="34.2" y="3" width="6.5" height="2.6" rx="1.3" fill="currentColor" opacity="0.22"/>' +
              '<rect x="1" y="10" width="6.5" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="9.3" y="10" width="6.5" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="17.6" y="10" width="6.5" height="2.6" rx="1.3" fill="currentColor" opacity="0.22"/>' +
              '<rect x="25.9" y="10" width="6.5" height="2.6" rx="1.3" fill="currentColor" opacity="0.22"/>' +
              '<rect x="34.2" y="10" width="6.5" height="2.6" rx="1.3" fill="currentColor" opacity="0.22"/>' +
              '</svg>'
          },
          {
            id: 'bar',
            label: s.qStyleBar,
            svg:
              '<svg width="42" height="16" viewBox="0 0 42 16" fill="none" aria-hidden="true">' +
              '<rect x="1" y="3" width="40" height="2.6" rx="1.3" fill="currentColor" opacity="0.2"/>' +
              '<rect x="1" y="3" width="32" height="2.6" rx="1.3" fill="currentColor"/>' +
              '<rect x="1" y="10" width="40" height="2.6" rx="1.3" fill="currentColor" opacity="0.2"/>' +
              '<rect x="1" y="10" width="18" height="2.6" rx="1.3" fill="currentColor"/>' +
              '</svg>'
          },
          {
            id: 'rings',
            label: s.qStyleRings,
            svg:
              '<svg width="42" height="18" viewBox="0 0 42 18" fill="none" aria-hidden="true">' +
              '<circle cx="12" cy="9" r="6" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.2"/>' +
              '<circle cx="12" cy="9" r="6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="29 38" transform="rotate(-90 12 9)"/>' +
              '<circle cx="30" cy="9" r="6" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.2"/>' +
              '<circle cx="30" cy="9" r="6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="18 38" transform="rotate(-90 30 9)"/>' +
              '</svg>'
          },
          {
            id: 'gauge',
            label: s.qStyleGauge,
            svg:
              '<svg width="42" height="18" viewBox="0 0 42 18" fill="none" aria-hidden="true">' +
              '<path d="M3 14 A7.5 7.5 0 0 1 18 14" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.3" stroke-linecap="round"/>' +
              '<path d="M3 14 A7.5 7.5 0 0 1 18 14" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="19 24"/>' +
              '<path d="M24 14 A7.5 7.5 0 0 1 39 14" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.3" stroke-linecap="round"/>' +
              '<path d="M24 14 A7.5 7.5 0 0 1 39 14" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="11 24"/>' +
              '</svg>'
          },
          {
            id: 'dots',
            label: s.qStyleDots,
            svg:
              '<svg width="42" height="16" viewBox="0 0 42 16" fill="none" aria-hidden="true">' +
              '<circle cx="4" cy="4.5" r="2" fill="currentColor"/><circle cx="11" cy="4.5" r="2" fill="currentColor"/><circle cx="18" cy="4.5" r="2" fill="currentColor"/><circle cx="25" cy="4.5" r="2" fill="currentColor"/><circle cx="32" cy="4.5" r="2" fill="currentColor" opacity="0.45"/><circle cx="39" cy="4.5" r="2" fill="currentColor" opacity="0.2"/>' +
              '<circle cx="4" cy="11.5" r="2" fill="currentColor"/><circle cx="11" cy="11.5" r="2" fill="currentColor"/><circle cx="18" cy="11.5" r="2" fill="currentColor"/><circle cx="25" cy="11.5" r="2" fill="currentColor" opacity="0.2"/><circle cx="32" cy="11.5" r="2" fill="currentColor" opacity="0.2"/><circle cx="39" cy="11.5" r="2" fill="currentColor" opacity="0.2"/>' +
              '</svg>'
          },
          {
            id: 'compact',
            label: s.qStyleCompact,
            svg:
              '<svg width="42" height="16" viewBox="0 0 42 16" fill="none" aria-hidden="true">' +
              '<rect x="2" y="4" width="2.4" height="8" rx="0.8" fill="currentColor"/>' +
              '<rect x="5.8" y="4" width="2.4" height="8" rx="0.8" fill="currentColor"/>' +
              '<rect x="9.6" y="4" width="2.4" height="8" rx="0.8" fill="currentColor"/>' +
              '<rect x="13.4" y="4" width="2.4" height="8" rx="0.8" fill="currentColor" opacity="0.22"/>' +
              '<rect x="20.5" y="3.5" width="1" height="9" fill="currentColor" opacity="0.22"/>' +
              '<rect x="26" y="4" width="2.4" height="8" rx="0.8" fill="currentColor"/>' +
              '<rect x="29.8" y="4" width="2.4" height="8" rx="0.8" fill="currentColor"/>' +
              '<rect x="33.6" y="4" width="2.4" height="8" rx="0.8" fill="currentColor" opacity="0.22"/>' +
              '<rect x="37.4" y="4" width="2.4" height="8" rx="0.8" fill="currentColor" opacity="0.22"/>' +
              '</svg>'
          }
        ]
          .map(
            (opt) =>
              '<button type="button" class="ag-s-qstyle-card" data-quota-style="' +
              opt.id +
              '" aria-pressed="' +
              (curQuotaStyle === opt.id ? 'true' : 'false') +
              '">' +
              '<span class="ag-s-qstyle-prev">' +
              opt.svg +
              '</span>' +
              '<span>' +
              escHtml(opt.label) +
              '</span>' +
              '</button>'
          )
          .join('');
        const quotaSidebarOn = mods.quotaSidebar !== false;
        const curQuotaOther = ['lines', 'text', 'segments', 'rings', 'rows', 'hidden'].includes(cfg.quotaOtherStyle)
          ? cfg.quotaOtherStyle
          : 'lines';
        const qWl = (x, t) =>
          '<rect x="' + x + '" y="' + (t - 3.5) + '" width="9" height="7" rx="1.6" fill="currentColor" opacity="0.18"/>';
        const quotaOtherCardsHtml = [
          {
            id: 'lines',
            label: s.qOtherLines,
            svg:
              '<svg width="44" height="16" viewBox="0 0 44 16" fill="none" aria-hidden="true">' + qWl(1, 8) +
              '<rect x="12" y="7.2" width="9" height="1.6" rx="0.8" fill="currentColor"/>' + qWl(24, 8) +
              '<rect x="35" y="7.2" width="8" height="1.6" rx="0.8" fill="currentColor" opacity="0.2"/>' +
              '<rect x="35" y="7.2" width="5" height="1.6" rx="0.8" fill="currentColor"/></svg>'
          },
          {
            id: 'text',
            label: s.qOtherText,
            svg:
              '<svg width="44" height="16" viewBox="0 0 44 16" fill="none" aria-hidden="true">' + qWl(1, 8) +
              '<rect x="12" y="6" width="9" height="4" rx="1" fill="currentColor"/>' + qWl(24, 8) +
              '<rect x="35" y="6" width="8" height="4" rx="1" fill="currentColor"/></svg>'
          },
          {
            id: 'segments',
            label: s.qOtherSegments,
            svg:
              '<svg width="44" height="16" viewBox="0 0 44 16" fill="none" aria-hidden="true">' + qWl(1, 8) +
              [12, 15, 18].map((x) => '<rect x="' + x + '" y="5.5" width="2.2" height="5" rx="0.6" fill="currentColor"/>').join('') +
              qWl(24, 8) +
              [35, 38].map((x) => '<rect x="' + x + '" y="5.5" width="2.2" height="5" rx="0.6" fill="currentColor"/>').join('') +
              '<rect x="41" y="5.5" width="2.2" height="5" rx="0.6" fill="currentColor" opacity="0.2"/></svg>'
          },
          {
            id: 'rings',
            label: s.qOtherRings,
            svg:
              '<svg width="44" height="16" viewBox="0 0 44 16" fill="none" aria-hidden="true">' +
              '<circle cx="7" cy="8" r="4.5" stroke="currentColor" stroke-width="1.8"/>' + qWl(13, 8) +
              '<circle cx="29" cy="8" r="4.5" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.8"/>' +
              '<circle cx="29" cy="8" r="4.5" stroke="currentColor" stroke-width="1.8" stroke-dasharray="20 29" transform="rotate(-90 29 8)"/>' +
              qWl(35, 8) + '</svg>'
          },
          {
            id: 'rows',
            label: s.qOtherRows,
            svg:
              '<svg width="44" height="18" viewBox="0 0 44 18" fill="none" aria-hidden="true">' + qWl(1, 5) +
              '<rect x="13" y="4.2" width="30" height="1.6" rx="0.8" fill="currentColor"/>' + qWl(1, 13) +
              '<rect x="13" y="12.2" width="30" height="1.6" rx="0.8" fill="currentColor" opacity="0.2"/>' +
              '<rect x="13" y="12.2" width="22" height="1.6" rx="0.8" fill="currentColor"/></svg>'
          },
          {
            id: 'hidden',
            label: s.qOtherHidden,
            svg:
              '<svg width="44" height="16" viewBox="0 0 44 16" fill="none" aria-hidden="true">' +
              '<rect x="6" y="5" width="32" height="6" rx="3" stroke="currentColor" stroke-opacity="0.35" stroke-dasharray="2.5 2.5"/>' +
              '<path d="M18 13 L26 3" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.4" stroke-linecap="round"/></svg>'
          }
        ]
          .map(
            (opt) =>
              '<button type="button" class="ag-s-qstyle-card" data-quota-other-style="' +
              opt.id +
              '" aria-pressed="' +
              (curQuotaOther === opt.id ? 'true' : 'false') +
              '">' +
              '<span class="ag-s-qstyle-prev">' +
              opt.svg +
              '</span>' +
              '<span>' +
              escHtml(opt.label) +
              '</span>' +
              '</button>'
          )
          .join('');
        const selInfo = findSelectedModelInfo(cfg.promptSuggestionModel);
        const savedActive = Boolean(window.__ag_settings_saved_until && Date.now() < window.__ag_settings_saved_until);

        let workerStatus = 'idle';
        let workerLabel = s.agyIdle;
        if (psOn) {
          if (uiState.agyStatus.available === false) {
            workerStatus = 'missing';
            workerLabel = s.agyMissing;
          } else if (uiState.agyStatus.warmed) {
            workerStatus = 'ready';
            workerLabel = s.agyReady;
          } else {
            workerStatus = 'warming';
            workerLabel = s.agyWarming;
          }
        }

        const prevScroll = pane.scrollTop || window.__ag_settings_scroll_top || 0;

        const chipsHtml =
          (cfg.sshHosts || [])
            .map(
              (h, idx) =>
                '<span class="ag-s-chip">' +
                '<span>' +
                escHtml(h) +
                '</span>' +
                '<button type="button" class="ag-s-chip-rm" data-rm-host="' +
                idx +
                '" aria-label="Remove ' +
                escHtml(h) +
                '">×</button>' +
                '</span>'
            )
            .join('') +
          (addingHost
            ? '<span class="ag-s-host-form">' +
              '<input type="text" id="ag-s-host-input" class="ag-s-host-input" placeholder="' +
              escHtml(s.addHostPlaceholder) +
              '" data-invalid="' +
              (invalidHost ? '1' : '0') +
              '" autocomplete="off" spellcheck="false" />' +
              '<button type="button" id="ag-s-host-ok" class="ag-s-host-ok">' +
              escHtml(s.addHostOk) +
              '</button>' +
              '</span>'
            : '<button type="button" id="ag-s-add-host" class="ag-s-add-chip-btn">' +
              escHtml(s.addHostBtn) +
              '</button>');

        const savedLabel = window.__ag_settings_saved_label === 'refreshed' ? s.refreshedBadge : s.savedBadge;

        let collapseMap = {};
        try {
          collapseMap = JSON.parse(localStorage.getItem('ag-apple-settings-collapse') || '{}') || {};
        } catch (_) {
          collapseMap = {};
        }
        const isSecCollapsed = (k, defCollapsed = false) =>
          typeof collapseMap[k] === 'boolean' ? collapseMap[k] : defCollapsed;
        const chevSvg =
          '<svg class="ag-s-collapse-chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';

        pane.innerHTML =
          '<div class="ag-s-header">' +
          '<div class="ag-s-title-row">' +
          '<div class="ag-s-title-left">' +
          '<h2 class="ag-s-title">' +
          escHtml(s.pageTitle) +
          '</h2>' +
          '<button type="button" id="ag-s-manual-refresh" class="ag-s-hdr-refresh" aria-label="' +
          escHtml(s.manualRefreshLabel) +
          '">' +
          '<svg id="ag-s-manual-refresh-icon" class="' +
          (refreshingAll ? 'ag-s-spin' : '') +
          '" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.67M13.5 2.5v2.8h-2.8"/></svg>' +
          '</button>' +
          '<span id="ag-s-hot-badge" class="ag-s-hot-badge"' +
          (savedActive ? '' : ' hidden') +
          '>' +
          escHtml(savedLabel) +
          '</span>' +
          '</div>' +
          '</div>' +
          '<p class="ag-s-subtitle">' +
          escHtml(s.subtitlePrefix) +
          '<span class="ag-s-mono">user/config.json</span>' +
          escHtml(s.subtitleSuffix) +
          '</p>' +
          '</div>' +
          '<div class="ag-s-sections">' +
          '<div id="ag-apple-hig-pane-slot"></div>' +
          // Group 1: Model & Token Display (Tiered Collapsible)
          '<section class="ag-s-sec" data-ag-sec="secCore" data-collapsed="' +
          (isSecCollapsed('secCore', false) ? '1' : '0') +
          '">' +
          '<button type="button" class="ag-s-section-head ag-s-collapse-head" data-ag-sec-toggle="secCore" aria-expanded="' +
          (isSecCollapsed('secCore', false) ? 'false' : 'true') +
          '"><span class="ag-s-section-title">' +
          escHtml(s.secCore) +
          '</span><span class="ag-s-section-right"><span class="ag-s-section-hint">' +
          escHtml(s.secCoreHint) +
          '</span>' +
          chevSvg +
          '</span></button>' +
          '<div class="ag-s-card">' +
          '<div class="ag-s-row"><div class="ag-s-row-main">' +
          '<div class="ag-s-row-info"><label class="ag-s-row-label" for="ag-s-sw-metrics">' +
          escHtml(s.modMetrics) +
          '</label><div class="ag-s-row-desc">' +
          escHtml(s.modMetricsDesc) +
          '</div></div>' +
          '<input id="ag-s-sw-metrics" type="checkbox" switch role="switch" class="ag-s-switch" data-bind-mod="metrics" aria-label="' +
          escHtml(s.modMetrics) +
          '" ' +
          (mods.metrics !== false ? 'checked' : '') +
          ' />' +
          '</div></div>' +
          '<div class="ag-s-row"><div class="ag-s-row-main">' +
          '<div class="ag-s-row-info"><label class="ag-s-row-label" for="ag-s-sw-quota">' +
          escHtml(s.modQuota) +
          '</label><div class="ag-s-row-desc">' +
          escHtml(s.modQuotaDesc) +
          '</div></div>' +
          '<input id="ag-s-sw-quota" type="checkbox" switch role="switch" class="ag-s-switch" data-bind-mod="quota" aria-label="' +
          escHtml(s.modQuota) +
          '" ' +
          (quotaOn ? 'checked' : '') +
          ' />' +
          '</div></div>' +
          '<div class="ag-s-row"><div class="ag-s-row-main">' +
          '<div class="ag-s-row-info"><label class="ag-s-row-label" for="ag-s-sw-quota-sidebar">' +
          escHtml(s.quotaSidebarLbl) +
          '</label><div class="ag-s-row-desc">' +
          escHtml(s.quotaSidebarDesc) +
          '</div></div>' +
          '<input id="ag-s-sw-quota-sidebar" type="checkbox" switch role="switch" class="ag-s-switch" data-bind-mod="quotaSidebar" aria-label="' +
          escHtml(s.quotaSidebarLbl) +
          '" ' +
          (quotaSidebarOn ? 'checked' : '') +
          ' />' +
          '</div>' +
          '<div class="ag-s-subrow ag-s-qstyle-subrow ag-s-subcollapse" data-ag-subsec="quotaStyles" data-sub-collapsed="' +
          (isSecCollapsed('quotaStyles', true) ? '1' : '0') +
          '"' +
          (quotaSidebarOn ? '' : ' hidden') +
          '>' +
          '<button type="button" class="ag-s-subcollapse-btn" data-ag-sub-toggle="quotaStyles" aria-expanded="' +
          (isSecCollapsed('quotaStyles', true) ? 'false' : 'true') +
          '"><span>' +
          escHtml(s.quotaStylesSubTitle) +
          '</span>' +
          chevSvg +
          '</button>' +
          '<div class="ag-s-subcollapse-body">' +
          '<div class="ag-s-qstyle-hdr">' +
          '<span class="ag-s-sub-label">' +
          escHtml(s.quotaStyleLbl) +
          '</span>' +
          '<span class="ag-s-qstyle-hint">' +
          escHtml(s.quotaStyleHint) +
          '</span>' +
          '</div>' +
          '<div class="ag-s-qstyle-grid" role="group" aria-label="' +
          escHtml(s.quotaStyleLbl) +
          '">' +
          quotaStyleCardsHtml +
          '</div>' +
          '<div class="ag-s-qstyle-hdr" style="margin-top:6px">' +
          '<span class="ag-s-sub-label">' +
          escHtml(s.quotaOtherLbl) +
          '</span>' +
          '<span class="ag-s-qstyle-hint">' +
          escHtml(s.quotaOtherHint) +
          '</span>' +
          '</div>' +
          '<div class="ag-s-qstyle-grid" role="group" aria-label="' +
          escHtml(s.quotaOtherLbl) +
          '">' +
          quotaOtherCardsHtml +
          '</div>' +
          '</div>' +
          '</div>' +
          '</div>' +
          '</div>' +
          '</section>' +
          // Group 2: Telemetry Preferences (Tiered Collapsible - defaults compact sub-level)
          '<section class="ag-s-sec" data-ag-sec="secTelemetry" data-collapsed="' +
          (isSecCollapsed('secTelemetry', true) ? '1' : '0') +
          '">' +
          '<button type="button" class="ag-s-section-head ag-s-collapse-head" data-ag-sec-toggle="secTelemetry" aria-expanded="' +
          (isSecCollapsed('secTelemetry', true) ? 'false' : 'true') +
          '"><span class="ag-s-section-title">' +
          escHtml(s.secTelemetry) +
          '</span><span class="ag-s-section-right"><span class="ag-s-section-hint">' +
          escHtml(cfg.telemetryLayout === 'detailed' ? s.layoutDetailed : s.layoutCompact) +
          ' · ' +
          escHtml(cfg.telemetryCacheMode === 'step' ? s.cacheStepShort : s.cacheSessionShort) +
          '</span>' +
          chevSvg +
          '</span></button>' +
          '<div class="ag-s-card">' +
          '<div class="ag-s-row"><div class="ag-s-row-main">' +
          '<div class="ag-s-row-info"><div class="ag-s-row-label">' +
          escHtml(s.layoutLbl) +
          '</div><div class="ag-s-row-desc">' +
          escHtml(s.layoutDesc) +
          '</div></div>' +
          '<div class="ag-s-seg" role="group" aria-label="' +
          escHtml(s.layoutLbl) +
          '">' +
          '<button type="button" class="ag-s-seg-btn" data-seg="telemetryLayout" data-val="compact" aria-pressed="' +
          (cfg.telemetryLayout !== 'detailed' ? 'true' : 'false') +
          '">' +
          escHtml(s.layoutCompact) +
          '</button>' +
          '<button type="button" class="ag-s-seg-btn" data-seg="telemetryLayout" data-val="detailed" aria-pressed="' +
          (cfg.telemetryLayout === 'detailed' ? 'true' : 'false') +
          '">' +
          escHtml(s.layoutDetailed) +
          '</button>' +
          '</div>' +
          '</div></div>' +
          '<div class="ag-s-row"><div class="ag-s-row-main">' +
          '<div class="ag-s-row-info"><div class="ag-s-row-label">' +
          escHtml(s.cacheLbl) +
          '</div><div class="ag-s-row-desc">' +
          escHtml(s.cacheDesc) +
          '</div></div>' +
          '<div class="ag-s-seg" role="group" aria-label="' +
          escHtml(s.cacheLbl) +
          '">' +
          '<button type="button" class="ag-s-seg-btn" data-seg="telemetryCacheMode" data-val="session" aria-pressed="' +
          (cfg.telemetryCacheMode !== 'step' ? 'true' : 'false') +
          '">' +
          escHtml(s.cacheSession) +
          '</button>' +
          '<button type="button" class="ag-s-seg-btn" data-seg="telemetryCacheMode" data-val="step" aria-pressed="' +
          (cfg.telemetryCacheMode === 'step' ? 'true' : 'false') +
          '">' +
          escHtml(s.cacheStep) +
          '</button>' +
          '</div>' +
          '</div></div>' +
          '</div>' +
          '</section>' +
          '</div>';

        try {
          if (window.__agAppleHigState && typeof window.__agAppleHigState.tryMountSettings === 'function') {
            window.__agAppleHigState.tryMountSettings();
          }
        } catch (_) {}

        if (prevScroll > 0) pane.scrollTop = prevScroll;

        if (addingHost) {
          const inp = document.getElementById('ag-s-host-input');
          if (inp) {
            inp.focus();
            inp.addEventListener('keydown', (ev) => {
              if (ev.key === 'Enter') {
                ev.preventDefault();
                submitNewHost(inp.value);
              } else if (ev.key === 'Escape') {
                ev.preventDefault();
                ev.stopPropagation();
                addingHost = false;
                invalidHost = false;
                renderPane();
              }
            });
          }
        }

        if (savedActive) {
          if (saveBadgeTimer) clearTimeout(saveBadgeTimer);
          const remain = Math.max(100, window.__ag_settings_saved_until - Date.now());
          saveBadgeTimer = setTimeout(() => {
            const b = document.getElementById('ag-s-hot-badge');
            if (b) {
              b.hidden = true;
            }
          }, remain);
        }

        if (isPopoverOpen(document.getElementById('ag-settings-model-menu'))) {
          renderModelMenuItems();
        }
      }

      function submitNewHost(rawVal) {
        const host = String(rawVal || '').trim();
        if (!host) {
          addingHost = false;
          invalidHost = false;
          renderPane();
          return;
        }
        if (host.startsWith('-') || !VALID_HOST_RE.test(host)) {
          invalidHost = true;
          const inp = document.getElementById('ag-s-host-input');
          if (inp) {
            inp.setAttribute('data-invalid', '1');
            inp.focus();
          }
          return;
        }
        addingHost = false;
        invalidHost = false;
        const nextHosts = (uiState.config.sshHosts || []).slice();
        if (!nextHosts.includes(host)) nextHosts.push(host);
        commitPatch({ sshHosts: nextHosts });
      }

      function setCodexTabOpen(open) {
        window.__ag_settings_tab_open = Boolean(open);
        if (activeDlg) {
          if (open) {
            activeDlg.setAttribute('data-ag-codex-settings-open', '1');
          } else {
            activeDlg.removeAttribute('data-ag-codex-settings-open');
          }
        }
        if (open) {
          renderPane();
          fetchSettingsState({
            includeModels: !window.__ag_settings_models_cache,
            refreshModels: false
          });
          syncStatusPoller();
        } else {
          hideModelMenus({ restoreFocus: false });
          hideFontMenu({ restoreFocus: false });
          syncStatusPoller();
        }
      }

      function bindPaneEvents(pane) {
        pane.addEventListener(
          'scroll',
          () => {
            if (activeFontSlot) hideFontMenu({ restoreFocus: false });
          },
          { passive: true }
        );

        pane.addEventListener('change', (ev) => {
          const sw = ev.target && ev.target.closest ? ev.target.closest('input.ag-s-switch[data-bind-mod]') : null;
          if (!sw) return;
          const mod = sw.getAttribute('data-bind-mod');
          if (!mod) return;
          const checked = Boolean(sw.checked);
          if (mod === 'promptSuggestions' && !checked) {
            hideModelMenus({ restoreFocus: false });
          }
          commitPatch({ modules: { [mod]: checked } });
        });

        pane.addEventListener('click', (ev) => {
          const secBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ag-sec-toggle]') : null;
          if (secBtn) {
            const key = secBtn.getAttribute('data-ag-sec-toggle');
            const sec = secBtn.closest('.ag-s-sec');
            if (key && sec) {
              const nextCollapsed = sec.getAttribute('data-collapsed') !== '1';
              sec.setAttribute('data-collapsed', nextCollapsed ? '1' : '0');
              secBtn.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
              try {
                const m = JSON.parse(localStorage.getItem('ag-apple-settings-collapse') || '{}') || {};
                m[key] = nextCollapsed;
                localStorage.setItem('ag-apple-settings-collapse', JSON.stringify(m));
              } catch (_) {}
            }
            return;
          }

          const subBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ag-sub-toggle]') : null;
          if (subBtn) {
            const key = subBtn.getAttribute('data-ag-sub-toggle');
            const sub = subBtn.closest('.ag-s-subcollapse');
            if (key && sub) {
              const nextCollapsed = sub.getAttribute('data-sub-collapsed') !== '1';
              sub.setAttribute('data-sub-collapsed', nextCollapsed ? '1' : '0');
              subBtn.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
              try {
                const m = JSON.parse(localStorage.getItem('ag-apple-settings-collapse') || '{}') || {};
                m[key] = nextCollapsed;
                localStorage.setItem('ag-apple-settings-collapse', JSON.stringify(m));
              } catch (_) {}
            }
            return;
          }

          const manualRef = ev.target && ev.target.closest ? ev.target.closest('#ag-s-manual-refresh') : null;
          if (manualRef) {
            ev.preventDefault();
            ev.stopPropagation();
            fetchSettingsState({ includeModels: true, refreshModels: true, forceReload: true });
            return;
          }

          const checkUpd = ev.target && ev.target.closest ? ev.target.closest('#ag-s-check-update') : null;
          if (checkUpd) {
            ev.preventDefault();
            ev.stopPropagation();
            checkPluginUpdate();
            return;
          }

          const applyUpd = ev.target && ev.target.closest ? ev.target.closest('#ag-s-apply-update') : null;
          if (applyUpd) {
            ev.preventDefault();
            ev.stopPropagation();
            applyPluginUpdateAction();
            return;
          }

          const extLink = ev.target && ev.target.closest ? ev.target.closest('a[data-ext-link]') : null;
          if (extLink) {
            const key = extLink.getAttribute('data-ext-link');
            if (key && typeof window.__agOpenExternalUrl === 'function') {
              ev.preventDefault();
              ev.stopPropagation();
              try {
                window.__agOpenExternalUrl(JSON.stringify({ key }));
              } catch {}
            }
            return;
          }

          const trigger = ev.target && ev.target.closest ? ev.target.closest('#ag-s-model-trigger') : null;
          if (trigger) {
            ev.preventDefault();
            ev.stopPropagation();
            toggleModelMenu(trigger, ev.detail === 0);
            return;
          }

          const refBtn = ev.target && ev.target.closest ? ev.target.closest('#ag-s-refresh-models') : null;
          if (refBtn) {
            ev.preventDefault();
            ev.stopPropagation();
            fetchSettingsState({ includeModels: true, refreshModels: true });
            return;
          }

          const seg = ev.target && ev.target.closest ? ev.target.closest('.ag-s-seg-btn[data-seg]') : null;
          if (seg) {
            if (seg.disabled) return;
            const field = seg.getAttribute('data-seg');
            const val = seg.getAttribute('data-val');
            if (field && val && uiState.config[field] !== val) {
              commitPatch({ [field]: val });
            }
            return;
          }

          const qoCard = ev.target && ev.target.closest ? ev.target.closest('[data-quota-other-style]') : null;
          if (qoCard) {
            const val = qoCard.getAttribute('data-quota-other-style');
            if (val && uiState.config.quotaOtherStyle !== val) {
              commitPatch({ quotaOtherStyle: val });
            }
            return;
          }

          const qCard = ev.target && ev.target.closest ? ev.target.closest('[data-quota-style]') : null;
          if (qCard) {
            const val = qCard.getAttribute('data-quota-style');
            if (val && uiState.config.quotaStyle !== val) {
              commitPatch({ quotaStyle: val });
            }
            return;
          }

          const fMode = ev.target && ev.target.closest ? ev.target.closest('[data-font-mode]') : null;
          if (fMode) {
            const mode = fMode.getAttribute('data-font-mode');
            if ((mode === 'global' || mode === 'split') && uiState.config.fonts.mode !== mode) {
              hideFontMenu({ restoreFocus: false });
              commitPatch({ fonts: { mode } });
            }
            return;
          }

          const fTrig = ev.target && ev.target.closest ? ev.target.closest('[data-font-trigger]') : null;
          if (fTrig) {
            ev.preventDefault();
            ev.stopPropagation();
            const slot = fTrig.getAttribute('data-font-trigger');
            if (slot) toggleFontMenu(slot, fTrig, ev.detail === 0);
            return;
          }

          if (ev.target && ev.target.closest && ev.target.closest('#ag-s-fonts-reset')) {
            hideFontMenu({ restoreFocus: false });
            commitPatch({ fonts: { global: '', ui: '', chat: '', code: '' } });
            return;
          }

          const rmBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rm-host]') : null;
          if (rmBtn) {
            const idx = Number(rmBtn.getAttribute('data-rm-host'));
            const nextHosts = (uiState.config.sshHosts || []).slice();
            if (idx >= 0 && idx < nextHosts.length) {
              nextHosts.splice(idx, 1);
              commitPatch({ sshHosts: nextHosts });
            }
            return;
          }

          if (ev.target && ev.target.closest && ev.target.closest('#ag-s-add-host')) {
            addingHost = true;
            invalidHost = false;
            renderPane();
            return;
          }

          if (ev.target && ev.target.closest && ev.target.closest('#ag-s-host-ok')) {
            const inp = document.getElementById('ag-s-host-input');
            submitNewHost(inp ? inp.value : '');
          }
        });

        pane.addEventListener('keydown', (ev) => {
          const fTrig = ev.target && ev.target.closest ? ev.target.closest('[data-font-trigger]') : null;
          if (fTrig && ev.key === 'ArrowDown') {
            ev.preventDefault();
            ev.stopPropagation();
            const slot = fTrig.getAttribute('data-font-trigger');
            if (slot) toggleFontMenu(slot, fTrig, true);
            return;
          }

          const trigger = ev.target && ev.target.closest ? ev.target.closest('#ag-s-model-trigger') : null;
          if (trigger && ev.key === 'ArrowDown') {
            ev.preventDefault();
            ev.stopPropagation();
            const root = ensureModelPopovers();
            if (!isPopoverOpen(root)) {
              toggleModelMenu(trigger, true);
            } else {
              const first = root.querySelector('.ag-s-menu-list > button');
              if (first) first.focus();
            }
          }
        });
      }

      function tryMountInSettingsModal() {
        if (disposed) return;
        const sidebar = document.querySelector('[data-testid="settings-sidebar"]');
        const dlg = sidebar ? sidebar.closest('.settings-modal-container') || sidebar.closest('[role="dialog"]') : null;

        if (!dlg || !sidebar) {
          if (activeDlg) {
            activeDlg = null;
            if (activeSidebar && boundSidebarClick) {
              try { activeSidebar.removeEventListener('click', boundSidebarClick, true); } catch {}
            }
            activeSidebar = null;
            boundSidebarClick = null;
            window.__ag_settings_tab_open = false;
            window.__ag_settings_scroll_top = 0;
            hideModelMenus({ restoreFocus: false });
            hideFontMenu({ restoreFocus: false });
            syncStatusPoller();
          }
          return;
        }

        const listRoot =
          Array.from(sidebar.children).find(
            (el) =>
              !el.classList.contains('apple-settings-traffic-lights') &&
              el.querySelector &&
              el.querySelector('[data-testid^="settings-nav-item-"]')
          ) || sidebar.firstElementChild;
        const firstNavGroup =
          listRoot &&
          (Array.from(listRoot.children).find((el) => el.querySelector && el.querySelector('[data-testid^="settings-nav-item-"]')) ||
            listRoot.children[1]);
        const splitRow = sidebar.closest('.relative.flex.w-full.h-full') || (dlg.querySelector('.relative.flex.w-full.h-full'));
        const rightPane = splitRow && splitRow.children && splitRow.children[1];
        if (!firstNavGroup || !rightPane) return;

        let justMounted = activeDlg !== dlg;
        activeDlg = dlg;
        rightPane.setAttribute('data-ag-settings-right-pane', '1');

        if (activeSidebar !== sidebar) {
          if (activeSidebar && boundSidebarClick) {
            try { activeSidebar.removeEventListener('click', boundSidebarClick, true); } catch {}
          }
          activeSidebar = sidebar;
          boundSidebarClick = (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
            if (btn && btn.id !== 'ag-settings-nav-btn' && window.__ag_settings_tab_open) {
              setCodexTabOpen(false);
            }
          };
          sidebar.addEventListener('click', boundSidebarClick, true);
        }

        let divider = document.getElementById('ag-settings-nav-divider');
        if (!divider) {
          divider = document.createElement('div');
          divider.id = 'ag-settings-nav-divider';
        }
        if (divider.parentElement !== firstNavGroup) {
          firstNavGroup.appendChild(divider);
          justMounted = true;
        }

        let navWrap = document.getElementById('ag-settings-nav-wrap');
        if (!navWrap) {
          navWrap = document.createElement('div');
          navWrap.id = 'ag-settings-nav-wrap';
          navWrap.className = 'relative group/nav-item';
          const btn = document.createElement('button');
          btn.id = 'ag-settings-nav-btn';
          btn.type = 'button';
          btn.setAttribute('data-testid', 'settings-nav-item-CodexTheme');
          btn.innerHTML =
            '<span class="ag-s-nav-left">' +
            '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.85;flex-shrink:0" aria-hidden="true">' +
            '<circle cx="8" cy="8" r="5.5"></circle>' +
            '<path d="M8 2.5a5.5 5.5 0 0 0 0 11Z" fill="currentColor" stroke="none"></path>' +
            '</svg>' +
            '<span class="ag-s-nav-label"></span>' +
            '</span>' +
            '<span class="ag-s-nav-ver"></span>';
          btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            setCodexTabOpen(true);
          });
          navWrap.appendChild(btn);
          justMounted = true;
        }
        if (navWrap.parentElement !== firstNavGroup) {
          firstNavGroup.appendChild(navWrap);
          justMounted = true;
        }

        let pane = document.getElementById('ag-settings-pane');
        if (!pane) {
          pane = document.createElement('div');
          pane.id = 'ag-settings-pane';
          bindPaneEvents(pane);
          justMounted = true;
        }
        if (pane.parentElement !== rightPane) {
          rightPane.appendChild(pane);
          justMounted = true;
        }

        if (justMounted) {
          renderPane();
          if (window.__ag_settings_tab_open) {
            activeDlg.setAttribute('data-ag-codex-settings-open', '1');
            fetchSettingsState({
              includeModels: !window.__ag_settings_models_cache,
              refreshModels: false
            });
            syncStatusPoller();
          }
        }
      }

      function scheduleScan(delayMs) {
        if (disposed || scanTimer) return;
        scanTimer = setTimeout(() => {
          scanTimer = null;
          tryMountInSettingsModal();
        }, delayMs);
      }

      const onDocClick = (ev) => {
        if (disposed) return;
        if (!SUPPORTS_POPOVER) {
          const root = document.getElementById('ag-settings-model-menu');
          if (
            root &&
            !root.hidden &&
            ev.target &&
            ev.target.closest &&
            !ev.target.closest('#ag-settings-model-menu') &&
            !ev.target.closest('#ag-s-model-trigger')
          ) {
            hideModelMenus({ restoreFocus: false });
          }
          const fontMenu = document.getElementById('ag-settings-font-menu');
          if (
            fontMenu &&
            !fontMenu.hidden &&
            ev.target &&
            ev.target.closest &&
            !ev.target.closest('#ag-settings-font-menu') &&
            !ev.target.closest('[data-font-trigger]')
          ) {
            hideFontMenu({ restoreFocus: false });
          }
        }
        if (ev.target && ev.target.closest && ev.target.closest('[data-testid="settings-button"]')) {
          scheduleScan(40);
          setTimeout(() => { if (!disposed) tryMountInSettingsModal(); }, 160);
        }
      };

      const observer =
        typeof MutationObserver !== 'undefined'
          ? new MutationObserver(() => {
              if (activeDlg) {
                const navOk = document.getElementById('ag-settings-nav-wrap');
                const paneOk = document.getElementById('ag-settings-pane');
                if (!activeDlg.isConnected || !navOk || !navOk.isConnected || !paneOk || !paneOk.isConnected) {
                  scheduleScan(60);
                }
                return;
              }
              if (
                window.location.search.includes('settingsOpen=true') ||
                document.querySelector('[data-testid="settings-sidebar"]')
              ) {
                scheduleScan(80);
              }
            })
          : null;
      if (observer && document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }
      const langObserver =
        typeof MutationObserver !== 'undefined' && document.documentElement
          ? new MutationObserver(() => {
              if (disposed) return;
              if (document.getElementById('ag-settings-pane')) {
                renderPane();
              }
            })
          : null;
      if (langObserver && document.documentElement) {
        langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      }
      document.addEventListener('click', onDocClick, true);

      tryMountInSettingsModal();

      if (Array.isArray(window.__ag_cleanup_fns)) {
        window.__ag_cleanup_fns.push(() => {
          disposed = true;
          if (scanTimer) clearTimeout(scanTimer);
          if (statusPollTimer) clearInterval(statusPollTimer);
          if (saveBadgeTimer) clearTimeout(saveBadgeTimer);
          if (hoverSwitchTimer) clearTimeout(hoverSwitchTimer);
          if (observer) observer.disconnect();
          if (langObserver) langObserver.disconnect();
          document.removeEventListener('click', onDocClick, true);
          if (activeSidebar && boundSidebarClick) {
            try { activeSidebar.removeEventListener('click', boundSidebarClick, true); } catch {}
          }
          hideModelMenus({ restoreFocus: false });
          hideFontMenu({ restoreFocus: false });
          const oldPopovers = [
            document.getElementById('ag-settings-model-menu'),
            document.getElementById('ag-settings-effort-menu'),
            document.getElementById('ag-settings-font-menu')
          ];
          oldPopovers.forEach((el) => { if (el) el.remove(); });
          // Preserve nav & pane nodes across hot-reloads only if modal is closed? Remove cleanly so new bundle re-mounts fresh with preserved __ag_settings_tab_open!
          cleanupCodexSettingsDom();
          try { delete window.__ag_on_settings_state; } catch { window.__ag_on_settings_state = null; }
          try { delete window.__ag_ui_locale; } catch { window.__ag_ui_locale = null; }
          try { delete window.__ag_is_zh_ui; } catch { window.__ag_is_zh_ui = null; }
        });
      }
    })();
  }
