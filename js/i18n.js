/**
 * English Vocab Filter — Lightweight Bilingual i18n Engine (zh / en)
 * Auto-detects ?lang= param, localStorage preference, or navigator.language.
 */

export const LANG_STORAGE_KEY = "evf_lang_v1";

function safeGetLangLS() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function safeSetLangLS(val) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, val);
  } catch {
    // Ignore storage errors
  }
}

export function detectInitialLang() {
  const params = new URLSearchParams(window.location.search);
  const urlLang = (params.get("lang") || "").toLowerCase();
  if (urlLang === "en" || urlLang === "zh") return urlLang;
  const saved = safeGetLangLS();
  if (saved === "en" || saved === "zh") return saved;
  const nav = (navigator.language || "zh").toLowerCase();
  return nav.startsWith("zh") ? "zh" : "en";
}

let currentLang = detectInitialLang();

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === "en";
}

export function setLang(lang) {
  const next = lang === "en" ? "en" : "zh";
  currentLang = next;
  safeSetLangLS(next);
  document.documentElement.lang = next === "en" ? "en" : "zh-CN";
  return next;
}

export const TOPIC_LABELS_EN = {
  clothing_appearance: "Clothing & Appearance",
  home_building: "Home & Architecture",
  transport_geo: "Transport & Geography",
  education_academic: "Education & Academic",
  business_finance: "Business & Finance",
  science_tech: "Science & Technology",
  emotion_mind: "Emotion & Mind",
  society_people: "People & Society",
  time_quantity: "Time & Quantity",
  health: "Health & Body",
  arts_media: "Arts & Media",
  food_dining: "Food & Dining",
  sports_leisure: "Sports & Leisure",
  politics_law: "Politics & Law",
  nature_bio: "Nature & Biology",
  general: "General / Abstract",
};

export const AFFIX_GROUP_EN = {
  "高频前缀": "Prefixes",
  "高频后缀": "Suffixes",
  "进阶词缀": "Advanced",
  "打字练习专项": "Typing Drills",
};

export const AFFIX_LABEL_EN = {
  "双写字母": "Double Letters",
  "纯左手词": "Left-Hand Only",
  "纯右手词": "Right-Hand Only",
  "小指高频": "Pinky Keys (q/z/p/x)",
  "三连元音": "3+ Vowels",
  "含连字符/符号": "Hyphens / Symbols",
};

export const AFFIX_HINT_EN = {
  "否定": "not",
  "再/回": "again/back",
  "否定/向内": "not/in",
  "否定/分离": "apart/not",
  "共同": "together",
  "预先": "before",
  "向前/支持": "forward",
  "向外": "out",
  "向下/去除": "down/off",
  "相互": "between",
  "过度": "excess",
  "在下方": "under",
  "跨越/转换": "across",
  "错误": "wrong",
  "名词": "noun",
  "形容词": "adj.",
  "副词": "adv.",
  "动词": "verb",
  "动/形": "v./adj.",
  "自动": "self",
  "生物/多": "life/many",
  "超级": "above",
  "对抗": "against",
  "微/宏": "micro/macro",
  "不足/在下": "below",
  "向外/超过": "out/beyond",
  "人/物": "agent",
  "主义/者": "-ist/-ism",
  "状态/关系": "state",
  "学科": "study of",
  "方向": "direction",
  "连击训练": "consecutive",
  "左手强化": "QWERTY left",
  "右手强化": "QWERTY right",
  "q/z/p/x 弱指": "weak finger",
  "元音连打": "vowel cluster",
  "符号键位": "symbols",
};

const DECK_GROUP_EN = {
  "中国大陆教育大纲": "China Curricula",
  "国际通用分级词表": "International CEFR",
  "语法专题词库": "Grammar Focus",
};

const DECK_EN_OVERRIDES = {
  compulsory2022: {
    name: "China 2022 Compulsory Curriculum (Grades 1–9)",
    shortName: "2022 Curriculum",
    badge: "K–9 2022",
    description: "1,806 words from China's 2022 Compulsory Education English Curriculum (Elementary 520, Junior High +1,125, Appendix 161) with CEFR-J/Oxford learner POS.",
    levels: {
      "二级": "Level 2 (Elementary)",
      "三级": "Level 3 (Junior High)",
      "附表拓展": "Appendix Extensions",
    },
  },
  cet46: {
    name: "CET-4 & CET-6 Syllabus (2016 China)",
    shortName: "CET-4/6",
    badge: "2016 Syllabus",
    description: "8,006 words expanded from 5,377 syllabus headwords with typo/glued-phrase audit, CET-4-first deduplication, and Oxford/CEFR-J learner POS tightening.",
    headwordAllLabel: "All words (incl. derivatives)",
    headwordOnlyLabel: "Headwords only",
    levels: {
      "CET-4": "CET-4 Only",
      "CET-6": "CET-6 Incremental (★)",
    },
  },
  oxford5000_uk: {
    name: "Oxford 3000 & 5000 (British BrE)",
    shortName: "Oxford 5000 (UK)",
    badge: "CEFR A1–C1",
    description: "4,952 words merging official British Oxford 3000 core (2,980) and 5000 extra (+1,972), deduplicated by earliest CEFR level with official POS.",
    headwordAllLabel: "All (Oxford 5000)",
    headwordOnlyLabel: "Oxford 3000 Core Only",
    levels: {
      A1: "A1 (Beginner)",
      A2: "A2 (Elementary)",
      B1: "B1 (Intermediate)",
      B2: "B2 (Upper-Int)",
      C1: "C1 (Advanced)",
    },
  },
  oxford5000_us: {
    name: "American Oxford 3000 & 5000 (American AmE)",
    shortName: "Oxford 5000 (US)",
    badge: "CEFR A1–C1",
    description: "4,952 words merging official American Oxford 3000 core (2,979) and 5000 extra (+1,973), deduplicated by earliest CEFR level with official POS.",
    headwordAllLabel: "All (American Oxford 5000)",
    headwordOnlyLabel: "American Oxford 3000 Core Only",
    levels: {
      A1: "A1 (Beginner)",
      A2: "A2 (Elementary)",
      B1: "B1 (Intermediate)",
      B2: "B2 (Upper-Int)",
      C1: "C1 (Advanced)",
    },
  },
  cefr_j: {
    name: "CEFR-J Wordlist Ver1.6 (A1–B2)",
    shortName: "CEFR-J",
    badge: "CEFR A1–B2",
    description: "7,027 words & phrases from Tokyo University of Foreign Studies CEFR-J Ver1.6 (ALL_sep), deduplicated by earliest CEFR level with official POS.",
    levels: {
      A1: "A1 (Beginner)",
      A2: "A2 (Elementary)",
      B1: "B1 (Intermediate)",
      B2: "B2 (Upper-Int)",
    },
  },
  irregular_verbs: {
    name: "English Irregular Verbs (AAA–ABC)",
    shortName: "Irregular Verbs",
    badge: "Grammar",
    description: "201 essential & advanced irregular verbs grouped by pattern AAA (30) / ABB (88) / ABA (4) / ABC (79), cross-tagged by deck with multi-form US/UK/All export.",
    levels: {
      AAA: "AAA (all 3 same)",
      ABB: "ABB (past = pp)",
      ABA: "ABA (base = pp)",
      ABC: "ABC (all 3 diff)",
    },
  },
};

export function tDeckMeta(deck) {
  if (!deck || !isEn()) return deck;
  const ov = DECK_EN_OVERRIDES[deck.id] || {};
  return {
    ...deck,
    group: DECK_GROUP_EN[deck.group] || deck.group,
    name: ov.name || deck.name,
    shortName: ov.shortName || deck.shortName,
    badge: ov.badge || deck.badge,
    description: ov.description || deck.description,
    headwordAllLabel: ov.headwordAllLabel || deck.headwordAllLabel,
    headwordOnlyLabel: ov.headwordOnlyLabel || deck.headwordOnlyLabel,
    levels: (deck.levels || []).map((lv) => ({
      ...lv,
      label: (ov.levels && ov.levels[lv.value]) || lv.label,
    })),
  };
}

export function getOrderedDecks(decks) {
  if (!Array.isArray(decks)) return [];
  if (!isEn()) return decks;
  const enOrder = ["oxford5000_us", "oxford5000_uk", "cefr_j", "irregular_verbs", "cet46", "compulsory2022"];
  return [...decks].sort((a, b) => {
    const ia = enOrder.indexOf(a.id);
    const ib = enOrder.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

export function getDefaultDeckId(manifest) {
  if (isEn()) {
    const hasUs = (manifest?.decks || []).some((d) => d.id === "oxford5000_us");
    if (hasUs) return "oxford5000_us";
  }
  return manifest?.defaultDeck || manifest?.decks?.[0]?.id || "cet46";
}

export function tTopic(key, fallbackZh) {
  if (isEn()) return TOPIC_LABELS_EN[key] || fallbackZh || key;
  return fallbackZh || key;
}

export function tAffixGroup(title) {
  return isEn() ? (AFFIX_GROUP_EN[title] || title) : title;
}

export function tAffixLabel(label) {
  return isEn() ? (AFFIX_LABEL_EN[label] || label) : label;
}

export function tAffixHint(hint) {
  return isEn() ? (AFFIX_HINT_EN[hint] || hint) : hint;
}

const MESSAGES = {
  zh: {
    mobileBrandTitle: "英语词库筛选器",
    mobileThemeShort: "深色",
    mobileThemeLightShort: "浅色",
    modeLiteral: "普通",
    advancedSectionFull: "进阶筛选（首字母 / 主题 / 形态 / 英美）",
    proSectionFull: "词缀筛选（前缀 / 后缀）",
    headwordOnlyShort: "仅主词头（核心词）",
    symbolExcludeShort: "仅纯字母",
    spellingPreferUs: "偏好美式",
    spellingPreferUk: "偏好英式",
    spellingDiffOnly: "仅看差异",
    inDeckC22: "2022 新课标",
    filtersMergedTitle: "筛选条件",
    pageTitle: "英语词库筛选器 (English Vocab Filter) · 新课标、CET-4/6、Oxford 3000/5000、CEFR-J 与不规则动词",
    brandSub: "多词库词汇工作台",
    mobileFilterTab: "筛选条件",
    mobileResultTab: "结果预览",
    deckLabel: "当前词库",
    deckLoading: "正在加载词库清单…",
    presetsLabel: "快捷方案",
    schemesManageBtn: "方案管理",
    shareBtn: "分享链接",
    basicSection: "基础筛选",
    advancedSection: "进阶筛选",
    proSection: "专业筛选",
    typingSection: "打字练习专项",
    levelLabel: "级别（可多选）",
    irrPatternLabel: "变形规律（可多选）",
    inDecksLabel: "收录词库范围（可多选）",
    posLabel: "词性（可多选）",
    freqLabel: "日常使用频次",
    freqPractical: "高频",
    freqMedium: "中频",
    freqRare: "低频",
    keywordLabel: "关键词匹配",
    regexToggle: "正则",
    regexToggleTitle: "开启正则表达式匹配（如 ^un.*ing$）",
    keywordPlaceholder: "输入词条或字母片段（快捷键 /）",
    keywordRegexPlaceholder: "输入正则表达式（如 ^un.*ing$）",
    lenLabel: "单词长度（字母数）",
    minLenPlaceholder: "最小",
    maxLenPlaceholder: "最大",
    clearBtn: "清空",
    alphaLabel: "首字母（可多选）",
    topicLabel: "场景主题（按拼音首字母）",
    topicAll: "全部主题",
    irrFilterLabel: "不规则动词筛选（可多选）",
    headwordLabel: "词条范围",
    headwordAll: "全部词条",
    headwordOnly: "仅主词头",
    phraseLabel: "词条形态",
    phraseWord: "仅单词",
    phraseOnly: "仅短语",
    symbolLabel: "特殊符号",
    symbolExclude: "滤除符号",
    symbolStrip: "剥离符号",
    symbolOnly: "仅含符号",
    spellingLabel: "英美拼写与语法",
    spellingAll: "不限（全部词汇）",
    spellingOnlyUs: "偏好美式（排除纯英式拼写）",
    spellingOnlyUk: "偏好英式（排除纯美式拼写）",
    spellingUsUk: "全部英美差异词",
    spellingPure: "仅纯拼写变体（color/colour）",
    spellingGrammar: "仅词性语法区分（practice/practise）",
    spellingSemantic: "仅语义分化（check/cheque）",
    spellingStyle: "仅风格习惯（toward/towards）",
    spellingNormal: "无英美差异普通词",
    affixLabel: "词缀快捷标签（可多选）",
    typingDrillLabel: "键位与指法训练（可多选）",
    extCardTitle: "配合 Monkeytype / keybr 练习",
    extCardDesc: "搭配免费扩展 <strong>Typing Voice &amp; Vocab</strong>，边盲打边听离线美/英发音，练后弹出中英释义并一键收生词。",
    resetAllBtn: "重置全部筛选条件",
    breadcrumbRoot: "英语词库工作台",
    fontLabel: "字号",
    fontStd: "标准",
    fontLg: "大",
    fontXl: "超大",
    fontXxl: "特大",
    paletteBtn: "配色",
    darkModeBtn: "深色模式",
    lightModeBtn: "浅色模式",
    helpBtn: "帮助",
    feedbackBtn: "反馈",
    langToggleLabel: "中文",
    langToggleTitle: "Switch to English UI",
    siteTitle: "英语词库筛选工作台",
    siteSubtitle: "按级别、词性、日常使用频次与语言学特征快速筛选词表，一键复制或导出 UTF-8 纯文本。",
    retryLoadBtn: "重试加载",
    fallbackUploadBtn: "手动选择词库 JSON",
    kpiTotalLabel: "当前词库总数",
    kpiMatchedLabel: "筛选命中词数",
    kpiExportedLabel: "即将导出词数",
    kpiWaiting: "等待加载",
    kpiCoveragePrefix: "覆盖比例",
    activeFiltersLabel: "当前筛选",
    activeFiltersNone: "未启用筛选（展示当前词库全部词条）",
    clearAllBtn: "清空全部",
    exportAll: "全部命中",
    exportBatch: "固定分组",
    exportSample: "随机抽样",
    wordUnit: "词",
    prevBatch: "上一组",
    nextBatch: "下一组",
    sortDefault: "排序 · 默认基准",
    sortFreqDesc: "排序 · 高频优先 ↓",
    sortFreqAsc: "排序 · 低频优先 ↑",
    sortLenAsc: "排序 · 短词优先 ↑",
    sortLenDesc: "排序 · 长词优先 ↓",
    resampleBtn: "换一批",
    shuffleBtn: "打乱顺序",
    downloadTxtBtn: "下载 .txt",
    downloadCsvBtn: "导出 .csv",
    copyBtn: "复制词表",
    copiedBtn: "已复制",
    tabList: "词汇详情",
    tabGrid: "词卡浏览",
    tabText: "复制预览",
    sepLabel: "分隔方式",
    sepSpace: "空格",
    sepNewline: "换行",
    lowercaseLabel: "全部转小写",
    irrFormLabel: "导出形态",
    irrBase: "原形",
    irrPast: "过去式",
    irrPp: "过去分词",
    irrTableLabel: "对照排版",
    irrVariantLabel: "变体",
    irrUs: "美式",
    irrUk: "英式",
    irrAll: "全部",
    plainHintDefault: "与「复制词表」及「下载 .txt」内容完全一致",
    plainHintSpaceWarn: "当前含 {n} 个带空格短语，空格分隔会被拆词，建议改用「换行」",
    extInlinePill: "配 Monkeytype 发音插件 ↗",
    prevPage: "上一页",
    nextPage: "下一页",
    jumpTo: "跳至",
    pageUnit: "页",
    pageIndicator: "第 {cur} / {total} 页",
    overviewSummary: "当前词库统计概览与来源说明（4 页图表）",
    ovTab0: "1. 词量与分级",
    ovTab1: "2. 英美拼写",
    ovTab2: "3. 特殊符号",
    ovTab3: "4. 词性分布",
    posChartTitle: "词性标签分布",
    posChartSub: "一词可含多标签，比例合计可能超过 100%",
    posSourceNote: "注：Oxford 与 CEFR-J 保留原表官方词性；2022 义务教育新课标与 CET-4/6 原表未列词性，已优先采用 Oxford 5000 / CEFR-J 官方学习者词性收口（未覆盖词回退 WordNet）。部分虚词/数词归入 other，仅供参考。",
    footerExt: "Typing Voice & Vocab 扩展",
    footerRepo: "GitHub 仓库",
    footerAudit: "数据审计报告",
    footerIssues: "反馈与纠错 (Issues)",
    mobileHitPrefix: "命中",
    mobileGoResults: "查看结果与导出 →",
    mobileBackFilters: "← 调条件",
    mobileDownload: "下载",
    // Table & Cards
    colWord: "词条",
    colLevel: "级别",
    colPattern: "规律",
    colPast: "过去式",
    colPp: "过去分词",
    colPos: "词性",
    colLen: "长度",
    colMeta: "标注",
    colInDecks: "所属词库",
    emptyTitle: "当前筛选条件下没有匹配词条",
    emptyDesc: "建议放宽长度范围、切换词性或点击「清空全部」恢复全量词库。",
    // Status & Toast
    loadingManifest: "正在加载词库清单 ./vocab/manifest.json …",
    loadingDeck: "正在加载词库：{name} …",
    copiedWordsMsg: "已复制 {n} 个词条到剪贴板。",
    copiedSingleMsg: "已复制：{word}",
    downloadedTxtMsg: "已导出 {name}（{n} 词）。",
    downloadedCsvMsg: "已导出结构化表格 {name}（{n} 词，Excel 直接打开不乱码）。",
    shareCopiedMsg: "分享链接已复制！他人打开即可精确复现当前词库与筛选结果。",
    presetAppliedMsg: "已应用快捷方案「{name}」。",
    resetDoneMsg: "已重置全部筛选条件。",
    shuffledMsg: "已随机打乱当前导出顺序。",
    resampledMsg: "已换一批随机抽样（种子 #{seed}）。",
    // Presets
    preset_exam_high_name: "考试高频词",
    preset_exam_high_sub: "高频 · 频次降序",
    preset_daily_50_name: "每日 50 词",
    preset_daily_50_sub: "随机抽样 50 词",
    preset_typing_drill_name: "短词拼写",
    preset_typing_drill_sub: "4–8 字母 · 纯小写",
    preset_affix_study_name: "词缀记忆",
    preset_affix_study_sub: "un- / re- / dis-",
    preset_irr_c22_name: "新课标必背",
    preset_irr_c22_sub: "2022 课标 108 词",
    preset_irr_abc_name: "易错 ABC 型",
    preset_irr_abc_sub: "三形各异 · 高频优先",
    preset_irr_daily20_name: "每日 20 词",
    preset_irr_daily20_sub: "随机抽测 20 动词",
    preset_irr_table_name: "三态默写表",
    preset_irr_table_sub: "对照排版 · 直接复制",
    // Theme panel
    tpTitle: "VS Code 热门配色",
    tpSub: "浅色 6 套 · 深色 6 套 · 自动记忆",
    tpReset: "重置默认",
    tpLightGroup: "浅色主题 (Light)",
    tpDarkGroup: "深色主题 (Dark)",
    // Dialogs
    schemesTitle: "自定义筛选方案管理",
    schemesSaveLabel: "保存当前筛选与导出配置为方案",
    schemesNamePlaceholder: "输入新方案名称，如：六级考前冲刺…",
    schemesSaveBtn: "保存当前",
    schemesSavedListLabel: "已保存方案",
    schemesJsonHint: "支持导出配置为 JSON 文件备份，或从 JSON 导入（导入时严格校验类型与范围，绝不执行输入内容）。",
    schemesImportBtn: "导入 JSON",
    schemesExportBtn: "导出配置 JSON",
    helpTitle: "使用说明与匹配规则",
    helpItem1: "<strong>1. 筛选逻辑：</strong>同一多选类别内部为 <strong>或 (OR)</strong>（如同时选 <code>n.</code> 和 <code>v.</code>）；不同筛选维度之间为 <strong>且 (AND)</strong>；未选中任何胶囊表示不限，再次点击已选中项即可取消。",
    helpItem2: "<strong>2. 计数口径：</strong><code>N</code> = 当前词库经符号规则归一化后的可筛选总量；<code>M</code> = 满足全部有效筛选条件的命中数；<code>E</code> = 当前分组/抽样实际导出的词数（恒满足 <code>0 ≤ E ≤ M ≤ N</code>）。",
    helpItem3: "<strong>3. 导出与格式：</strong>随机抽样后修改排序、全小写或分隔符<strong>不会重新抽样</strong>；「复制预览」、剪贴板复制与 <code>.txt</code> 下载共用同一纯文本输出，另支持 <code>.csv</code> 结构化表格导出（Excel 兼容）。",
    helpItem4: "<strong>4. 分享复现：</strong>点击「分享链接」会附带词库版本与随机种子，他人打开可精确复现同一批筛选和抽样结果。",
    helpItem5: "<strong>5. 快捷操作：</strong>非输入状态下按 <code>←</code> / <code>→</code> 翻页、按 <code>/</code> 快速聚焦关键词搜索；在「词汇详情」或「词卡浏览」中单击任意词条可直接复制该词；点击表格「长度 / 标注」列头可切换排序。",
    helpItem6: "<strong>6. 配套打字背词扩展：</strong>将复制的词表粘贴到 <strong>Monkeytype</strong> 或 <strong>keybr</strong> 练习时，可搭配免费开源理念的 Chrome 扩展 <a href=\"https://chromewebstore.google.com/detail/typing-voice-vocab/caeficghjmlajplnpcfabagpfdefheaj?utm_source=english_vocab_filter\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>Typing Voice &amp; Vocab ↗</strong></a>，享受本地缓存零延迟美/英发音、练后中英释义面板与一键生词本（无账号、无广告）。",
    helpCloseBtn: "知道了",
    feedbackTitle: "反馈 / 报错",
    fbCatLabel: "反馈类型",
    fbCatTypo: "词条错拼 / 漏词",
    fbCatUsUk: "英美拼写 / 语法标注纠偏",
    fbCatBug: "筛选 / 导出功能 Bug",
    fbCatFeat: "功能建议",
    fbWordLabel: "相关单词（可选）",
    fbWordPlaceholder: "例如：practice / jewelry / sing",
    fbDetailLabel: "问题描述或建议",
    fbDetailPlaceholder: "请简述遇到的问题、期望结果或改进建议…",
    fbCancelBtn: "取消",
    fbCopyBtn: "复制反馈内容",
    fbSubmitBtn: "前往 GitHub 提交 Issue ↗",
    confirmTitle: "确认覆盖当前筛选？",
    confirmCancel: "取消",
    confirmOk: "覆盖应用",
    presetOverwriteMsg: "应用方案「{name}」将替换您当前已设置的筛选条件，确定继续吗？",
  },
  en: {
    mobileBrandTitle: "Vocab Filter",
    mobileThemeShort: "Dark",
    mobileThemeLightShort: "Light",
    modeLiteral: "Text",
    advancedSectionFull: "Advanced (A–Z / Topic / Form / US-UK)",
    proSectionFull: "Affix Filters (Prefix / Suffix)",
    headwordOnlyShort: "Headwords Only",
    symbolExcludeShort: "Letters Only",
    spellingPreferUs: "Prefer US",
    spellingPreferUk: "Prefer UK",
    spellingDiffOnly: "US/UK Diff",
    inDeckC22: "2022 K–9",
    filtersMergedTitle: "Filters",
    pageTitle: "English Vocab Filter · Oxford 5000, CEFR-J, CET-4/6 & Irregular Verbs Workbench",
    brandSub: "Multi-Deck Vocab Workbench",
    mobileFilterTab: "Filters",
    mobileResultTab: "Results",
    deckLabel: "Active Deck",
    deckLoading: "Loading decks…",
    presetsLabel: "Quick Presets",
    schemesManageBtn: "Saved",
    shareBtn: "Share",
    basicSection: "Basic Filters",
    advancedSection: "Advanced Filters",
    proSection: "Pro Filters",
    typingSection: "Typing Drills",
    levelLabel: "Level (multi-select)",
    irrPatternLabel: "Pattern (multi-select)",
    inDecksLabel: "Included in Decks (multi-select)",
    posLabel: "Part of Speech (multi-select)",
    freqLabel: "Usage Frequency",
    freqPractical: "High",
    freqMedium: "Mid",
    freqRare: "Low",
    keywordLabel: "Keyword Search",
    regexToggle: "Regex",
    regexToggleTitle: "Enable RegExp matching (e.g. ^un.*ing$)",
    keywordPlaceholder: "Search word or substring (press /)",
    keywordRegexPlaceholder: "Enter RegExp (e.g. ^un.*ing$)",
    lenLabel: "Word Length (letters)",
    minLenPlaceholder: "Min",
    maxLenPlaceholder: "Max",
    clearBtn: "Clear",
    alphaLabel: "Starting Letter (multi-select)",
    topicLabel: "Scene Topic (A–Z)",
    topicAll: "All Topics",
    irrFilterLabel: "Irregular Verbs (multi-select)",
    headwordLabel: "Scope",
    headwordAll: "All Words",
    headwordOnly: "Headwords Only",
    phraseLabel: "Form",
    phraseWord: "Single Words",
    phraseOnly: "Phrases Only",
    symbolLabel: "Symbols",
    symbolExclude: "Exclude Symbols",
    symbolStrip: "Strip Symbols",
    symbolOnly: "Symbols Only",
    spellingLabel: "US / UK Spelling & Grammar",
    spellingAll: "All Words (No Filter)",
    spellingOnlyUs: "Prefer US (exclude UK-only)",
    spellingOnlyUk: "Prefer UK (exclude US-only)",
    spellingUsUk: "All US/UK Variants",
    spellingPure: "Pure Spelling (color/colour)",
    spellingGrammar: "Grammar Split (practice/practise)",
    spellingSemantic: "Semantic Split (check/cheque)",
    spellingStyle: "Style Variant (toward/towards)",
    spellingNormal: "Standard (No US/UK Diff)",
    affixLabel: "Affixes (multi-select)",
    typingDrillLabel: "Keyboard & Finger Drills (multi-select)",
    extCardTitle: "Practice on Monkeytype / keybr",
    extCardDesc: "Pair with free extension <strong>Typing Voice &amp; Vocab</strong> for instant offline US/UK audio, post-test definitions &amp; 1-click vocab list.",
    resetAllBtn: "Reset All Filters",
    breadcrumbRoot: "English Vocab Filter",
    fontLabel: "Size",
    fontStd: "100%",
    fontLg: "112%",
    fontXl: "125%",
    fontXxl: "150%",
    paletteBtn: "Themes",
    darkModeBtn: "Dark",
    lightModeBtn: "Light",
    helpBtn: "Help",
    feedbackBtn: "Feedback",
    langToggleLabel: "EN",
    langToggleTitle: "切换到中文界面",
    siteTitle: "English Vocab Filter",
    siteSubtitle: "Filter graded English wordlists by CEFR level, POS, frequency, affixes & typing drills. One-click copy or export UTF-8 .txt / .csv.",
    retryLoadBtn: "Retry",
    fallbackUploadBtn: "Load Local JSON",
    kpiTotalLabel: "Deck Total",
    kpiMatchedLabel: "Matched Words",
    kpiExportedLabel: "Ready to Export",
    kpiWaiting: "Loading…",
    kpiCoveragePrefix: "Coverage",
    activeFiltersLabel: "Active Filters",
    activeFiltersNone: "No active filters (showing entire deck)",
    clearAllBtn: "Clear All",
    exportAll: "All Matched",
    exportBatch: "Fixed Batch",
    exportSample: "Random Sample",
    wordUnit: "words",
    prevBatch: "Prev",
    nextBatch: "Next",
    sortDefault: "Sort · Default",
    sortFreqDesc: "Sort · High Freq ↓",
    sortFreqAsc: "Sort · Low Freq ↑",
    sortLenAsc: "Sort · Shortest ↑",
    sortLenDesc: "Sort · Longest ↓",
    resampleBtn: "Resample",
    shuffleBtn: "Shuffle",
    downloadTxtBtn: "Download .txt",
    downloadCsvBtn: "Export .csv",
    copyBtn: "Copy List",
    copiedBtn: "Copied",
    tabList: "Table View",
    tabGrid: "Card View",
    tabText: "Copy Preview",
    sepLabel: "Separator",
    sepSpace: "Space",
    sepNewline: "Newline",
    lowercaseLabel: "Lowercase",
    irrFormLabel: "Forms",
    irrBase: "Base",
    irrPast: "Past",
    irrPp: "Past Part.",
    irrTableLabel: "Contrast Table",
    irrVariantLabel: "Variant",
    irrUs: "US",
    irrUk: "UK",
    irrAll: "All",
    plainHintDefault: "Exact output used by Copy List & Download .txt",
    plainHintSpaceWarn: "{n} space phrases included — space separator splits them; consider Newline",
    extInlinePill: "Monkeytype Audio Ext ↗",
    prevPage: "Prev",
    nextPage: "Next",
    jumpTo: "Go to",
    pageUnit: "",
    pageIndicator: "Page {cur} / {total}",
    overviewSummary: "Deck Statistics & Data Sources (4 Charts)",
    ovTab0: "1. Levels & Freq",
    ovTab1: "2. US / UK",
    ovTab2: "3. Symbols",
    ovTab3: "4. POS",
    posChartTitle: "Part-of-Speech Distribution",
    posChartSub: "Words may carry multiple POS tags; percentages can exceed 100%",
    posSourceNote: "Note: Oxford 5000 & CEFR-J preserve official POS; China 2022 Curriculum & CET-4/6 are tightened with Oxford/CEFR-J learner POS (fallback WordNet). Function words/numerals map to other.",
    footerExt: "Typing Voice & Vocab Ext",
    footerRepo: "GitHub Repo",
    footerAudit: "Data Audit Report",
    footerIssues: "Issues & Feedback",
    mobileHitPrefix: "Matched",
    mobileGoResults: "View Results →",
    mobileBackFilters: "← Filters",
    mobileDownload: "Save",
    // Table & Cards
    colWord: "Word",
    colLevel: "Level",
    colPattern: "Pattern",
    colPast: "Past Simple",
    colPp: "Past Participle",
    colPos: "POS",
    colLen: "Len",
    colMeta: "Tags",
    colInDecks: "In Decks",
    emptyTitle: "No matching words found",
    emptyDesc: "Try relaxing length/POS filters or click Clear All to reset.",
    // Status & Toast
    loadingManifest: "Loading deck manifest ./vocab/manifest.json …",
    loadingDeck: "Loading deck: {name} …",
    copiedWordsMsg: "Copied {n} words to clipboard.",
    copiedSingleMsg: "Copied: {word}",
    downloadedTxtMsg: "Exported {name} ({n} words).",
    downloadedCsvMsg: "Exported structured table {name} ({n} words, Excel-ready UTF-8 CSV).",
    shareCopiedMsg: "Share link copied! Anyone opening it gets the exact same filter & sample.",
    presetAppliedMsg: "Applied preset \"{name}\".",
    resetDoneMsg: "All filters reset.",
    shuffledMsg: "Shuffled current export order.",
    resampledMsg: "Generated new random sample (seed #{seed}).",
    // Presets
    preset_exam_high_name: "High-Freq Core",
    preset_exam_high_sub: "High freq · freq desc",
    preset_daily_50_name: "Daily 50",
    preset_daily_50_sub: "Random 50 words",
    preset_typing_drill_name: "Typing 4–8",
    preset_typing_drill_sub: "4–8 letters · lowercase",
    preset_affix_study_name: "Affix Study",
    preset_affix_study_sub: "un- / re- / dis-",
    preset_irr_c22_name: "Core 108",
    preset_irr_c22_sub: "Essential 108 verbs",
    preset_irr_abc_name: "Tricky ABC",
    preset_irr_abc_sub: "3 diff forms · high freq",
    preset_irr_daily20_name: "Daily 20",
    preset_irr_daily20_sub: "Random 20 verbs",
    preset_irr_table_name: "3-Form Sheet",
    preset_irr_table_sub: "Contrast view · copy",
    // Theme panel
    tpTitle: "VS Code Themes",
    tpSub: "6 Light · 6 Dark · Auto-saved",
    tpReset: "Reset",
    tpLightGroup: "Light Themes",
    tpDarkGroup: "Dark Themes",
    // Dialogs
    schemesTitle: "Saved Filter Schemes",
    schemesSaveLabel: "Save current filter & export settings as a scheme",
    schemesNamePlaceholder: "Scheme name, e.g. B2 Verbs Sprint…",
    schemesSaveBtn: "Save Current",
    schemesSavedListLabel: "Saved Schemes",
    schemesJsonHint: "Export your saved schemes as a JSON backup or import from JSON (strictly validated; never executes input).",
    schemesImportBtn: "Import JSON",
    schemesExportBtn: "Export JSON",
    helpTitle: "Guide & Matching Rules",
    helpItem1: "<strong>1. Filter Logic:</strong> Multi-select pills within the same group use <strong>OR</strong> (e.g. <code>n.</code> or <code>v.</code>); different filter groups combine with <strong>AND</strong>. Leaving a group unselected means no limit; click an active pill again to clear it.",
    helpItem2: "<strong>2. Counts:</strong> <code>N</code> = total filterable words in the active deck; <code>M</code> = words matching all active filters; <code>E</code> = words selected for export in the current batch/sample (<code>0 ≤ E ≤ M ≤ N</code>).",
    helpItem3: "<strong>3. Export & Format:</strong> Changing sort order, lowercase, or separator after random sampling <strong>does not resample</strong>. Copy Preview, clipboard copy, and <code>.txt</code> download share the exact same plain-text output; structured <code>.csv</code> export (Excel-ready UTF-8) is also supported.",
    helpItem4: "<strong>4. Reproducible Sharing:</strong> Click <strong>Share</strong> to copy a link containing the deck, filters, and random seed so anyone can reproduce the exact same list.",
    helpItem5: "<strong>5. Shortcuts:</strong> Press <code>←</code> / <code>→</code> to flip pages and <code>/</code> to focus keyword search. Click any word in Table or Card View to copy it; click Length / Tags column headers to sort.",
    helpItem6: "<strong>6. Typing Companion Extension:</strong> Pasting your list into <strong>Monkeytype</strong> or <strong>keybr</strong>? Pair with our free Chrome extension <a href=\"https://chromewebstore.google.com/detail/typing-voice-vocab/caeficghjmlajplnpcfabagpfdefheaj?utm_source=english_vocab_filter\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>Typing Voice &amp; Vocab ↗</strong></a> for instant offline US/UK audio, post-test definitions, and a 1-click vocab list (no account, no ads).",
    helpCloseBtn: "Got it",
    feedbackTitle: "Feedback / Report Issue",
    fbCatLabel: "Category",
    fbCatTypo: "Word typo / missing entry",
    fbCatUsUk: "US/UK spelling or grammar tag",
    fbCatBug: "Filter or export bug",
    fbCatFeat: "Feature request",
    fbWordLabel: "Related Word (optional)",
    fbWordPlaceholder: "e.g. practice / jewelry / sing",
    fbDetailLabel: "Details or Suggestion",
    fbDetailPlaceholder: "Describe the issue, expected result, or suggestion…",
    fbCancelBtn: "Cancel",
    fbCopyBtn: "Copy Feedback",
    fbSubmitBtn: "Open GitHub Issue ↗",
    confirmTitle: "Replace current filters?",
    confirmCancel: "Cancel",
    confirmOk: "Apply Preset",
    presetOverwriteMsg: "Applying \"{name}\" will replace your current active filters. Continue?",
  },
};

export function t(key, vars = null) {
  const dict = MESSAGES[currentLang] || MESSAGES.zh;
  let str = dict[key] ?? MESSAGES.zh[key] ?? key;
  if (vars && typeof str === "string") {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

const TITLE_EN = {
  "切换配色主题": "Switch color theme",
  "切换浅色/深色模式": "Toggle light / dark mode",
  "使用帮助": "Help & guide",
  "复制包含筛选与随机种子的可复现链接": "Copy shareable link with filters & random seed",
  "管理自定义方案及 JSON 导入导出": "Manage saved schemes & JSON import/export",
  "按字母片段字面匹配": "Literal substring match",
  "仅显示 2022 义务教育新课标收录的不规则动词": "Show irregular verbs in China 2022 K–9 Curriculum",
  "仅显示 CET-4/6 收录的不规则动词": "Show irregular verbs in CET-4/6",
  "仅显示 Oxford 5000 收录的不规则动词": "Show irregular verbs in Oxford 5000",
  "仅显示 CEFR-J 收录的不规则动词": "Show irregular verbs in CEFR-J",
  "基于英文语料 wordfreq 词元聚合频次（已合并复数/时态/分词）": "Lemma-level wordfreq Zipf frequency (merges inflections)",
  "基于英文语料词元聚合频次：日常高频词（Zipf ≥ 4.0）": "High-frequency words (lemma Zipf ≥ 4.0)",
  "基于英文语料词元聚合频次：中频进阶词（Zipf 3.0–4.0）": "Mid-frequency words (lemma Zipf 3.0–4.0)",
  "基于英文语料词元聚合频次：相对低频词（Zipf < 3.0）": "Low-frequency words (lemma Zipf < 3.0)",
  "过滤纯英式变体": "Exclude UK-only spelling variants",
  "过滤纯美式变体": "Exclude US-only spelling variants",
  "仅看全部英美拼写与语法差异词": "Show all US/UK spelling & grammar variants",
  "切换按常用序或字母 A–Z 排列": "Toggle frequency vs. alphabetical A–Z order",
  "标准 (100%)": "Standard (100%)",
  "偏大 (112.5%)": "Large (112.5%)",
  "大号 · 适合 2K 屏 (125%)": "XL · great for 2K displays (125%)",
  "特大 (150%)": "XXL (150%)",
  "打开配色方案面板（12 套 VS Code 热门主题）": "Open theme switcher (12 popular VS Code themes)",
  "使用帮助与统计口径说明": "Guide & matching rules",
  "反馈词条错误或功能建议": "Report an issue or suggest a feature",
  "使用新随机种子重新抽样": "Resample with a new random seed",
  "固定种子用于分享链接复现同一批随机词": "Seed used by Share link to reproduce this sample",
  "仅打乱当前导出词表的排列顺序，不重选成员": "Shuffle current export order without resampling",
  "导出纯文本词表（UTF-8 .txt）": "Download plain-text list (UTF-8 .txt)",
  "导出含词性、级别、词频与标注的结构化表格（Excel 兼容 UTF-8 CSV）": "Export structured table with POS, level & tags (Excel-ready UTF-8 .csv)",
  "将大写词条转为纯小写": "Convert all words to lowercase",
  "包含动词原形": "Include base form",
  "包含过去式": "Include past simple",
  "包含过去分词": "Include past participle",
  "每词按「原形 - 过去式 - 过去分词」对照排版，自动省略重复项（如 cut 仅输出 cut）": "Format each verb as base - past - pp, omitting identical forms (e.g. cut)",
  "优先美式常用形（如 burned / learned / gotten / dove）": "Prefer common US forms (e.g. burned / learned / gotten / dove)",
  "优先英式常用形（如 burnt / learnt / got / dived）": "Prefer common UK forms (e.g. burnt / learnt / got / dived)",
  "保留全部双形态（如 burnt / burned）": "Keep all dual forms (e.g. burnt / burned)",
  "粘贴到 Monkeytype / keybr 练习？免费安装 Typing Voice & Vocab 扩展，自动播报离线美/英发音并弹出中英释义": "Pasting into Monkeytype / keybr? Pair with free Typing Voice & Vocab Chrome extension for instant offline US/UK audio & definitions",
  "上一页（快捷键 ←）": "Previous page (shortcut ←)",
  "下一页（快捷键 →）": "Next page (shortcut →)",
  "输入页码按回车跳转": "Enter page number and press Enter",
  "关闭": "Close",
  "按住此处拖动面板位置": "Drag to move panel",
  "最小化": "Minimize",
};

export function applyStaticI18n() {
  document.documentElement.lang = currentLang === "en" ? "en" : "zh-CN";
  document.title = t("pageTitle");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const key = el.dataset.i18nHtml;
    if (key) el.innerHTML = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.setAttribute("placeholder", t(key));
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.dataset.i18nTitle;
    if (key) el.setAttribute("title", t(key));
  });
  document.querySelectorAll("[title]").forEach((el) => {
    if (el.dataset.i18nTitle) return;
    if (!el.dataset.zhTitle) el.dataset.zhTitle = el.getAttribute("title") || "";
    const zh = el.dataset.zhTitle;
    if (currentLang === "en" && TITLE_EN[zh]) {
      el.setAttribute("title", TITLE_EN[zh]);
    } else if (currentLang === "zh" && zh) {
      el.setAttribute("title", zh);
    }
  });
}
