/**
 * English Vocab Filter — V2.0 UI Controller (P0 + P1 + P2)
 */
import {
  AFFIX_GROUPS,
  AFFIX_LABEL_MAP,
  PAGE_SIZE,
  SCHEMA_VERSION,
  TOPIC_ORDER,
  applyFilterPipeline,
  createDefaultFilter,
  createDefaultFormat,
  createDefaultSample,
  decodeShareParams,
  encodeShareParams,
  getTopicLabel,
  matchWord,
  matchesFreqRule,
  matchesSpellingRule,
  migrateFiltersForDeck,
  normalizeFontScale,
  normalizeWordRecord,
  orderAndFormatWords,
  selectExportSlice,
  serializeWords,
  validateInputs,
} from "./core.js?v=2.3.23";
import { initThemeSwitcher } from "./themes.js?v=2.3.23";
import {
  applyStaticI18n,
  getDefaultDeckId,
  getLang,
  getOrderedDecks,
  isEn,
  setLang,
  t,
  tAffixGroup,
  tAffixHint,
  tAffixLabel,
  tDeckMeta,
  tTopic,
} from "./i18n.js?v=2.3.24";

const GITHUB_REPO_URL = "https://github.com/zengtai/english-vocab-filter";
const APP_VERSION = "v2.3.2";
const DATA_VERSION = "2.3.11";
const STORAGE_KEY = "evf_state_v2";
const SCHEMES_KEY = "evf_schemes_v2";
const SECTIONS_KEY = "evf_sections_v2";

// ===== Application State (PRD Page 8 State Domains) =====
const state = {
  library: {
    manifest: null,
    id: "",
    meta: null,
    status: "loading", // loading | ready | error
    records: [],
    cache: new Map(),
    loadSeq: 0,
  },
  filter: createDefaultFilter(),
  sample: createDefaultSample(),
  format: createDefaultFormat(),
  ui: {
    designStyle: "notion", // notion | linear | primer
    theme: "light",
    fontScale: "1",
    previewMode: "list", // list | grid | text
    previewPage: 1,
    mobileView: "filters", // filters | results
    mobileScroll: { filters: 0, results: 0 },
    activePreset: "", // "" | presetId | "custom"
    activePresetName: "",
  },
  derived: {
    pool: [],
    matched: [],
    selected: [],
    ordered: [],
    serialized: "",
    totalGroups: 1,
    clampedNotice: "",
    valid: true,
    errors: {},
  },
};

let statusTimer = null;
let kwDebounceTimer = null;

// ===== Safe LocalStorage Helpers (SAV-01 / QA-09) =====
function safeGetLS(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetLS(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Graceful degradation when localStorage is disabled
  }
}

const VALID_DESIGN_STYLES = ["notion", "linear", "primer"];
function normalizeDesignStyle(val) {
  return VALID_DESIGN_STYLES.includes(val) ? val : "notion";
}

function loadSavedState() {
  const warnings = [];
  const raw = safeGetLS(STORAGE_KEY);
  const legacyDesign = normalizeDesignStyle(safeGetLS("vocab_filter_design"));
  const legacyTheme = safeGetLS("vocab_filter_theme");
  const legacyScale = safeGetLS("vocab_filter_font_scale");

  if (!raw) {
    return {
      deckId: "",
      filter: createDefaultFilter(),
      sample: createDefaultSample(),
      format: createDefaultFormat(),
      ui: {
        designStyle: legacyDesign,
        theme: legacyTheme === "dark" ? "dark" : "light",
        fontScale: normalizeFontScale(legacyScale),
        previewMode: "list",
      },
      warnings,
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== SCHEMA_VERSION) {
      warnings.push("检测到旧版或不兼容的本地配置，已安全回退到默认设置。");
      return {
        deckId: "",
        filter: createDefaultFilter(),
        sample: createDefaultSample(),
        format: createDefaultFormat(),
        ui: {
          designStyle: legacyDesign,
          theme: legacyTheme === "dark" ? "dark" : "light",
          fontScale: normalizeFontScale(legacyScale),
          previewMode: "list",
        },
        warnings,
      };
    }

    const filter = { ...createDefaultFilter(), ...(parsed.filter || {}) };
    if (!Array.isArray(filter.letters)) filter.letters = [];
    if (!Array.isArray(filter.levels)) filter.levels = [];
    if (!Array.isArray(filter.pos)) filter.pos = [];
    if (!Array.isArray(filter.affixes)) filter.affixes = [];

    const sample = { ...createDefaultSample(), ...(parsed.sample || {}) };
    const format = { ...createDefaultFormat(), ...(parsed.format || {}) };
    const ui = {
      designStyle: normalizeDesignStyle(parsed.ui?.designStyle || legacyDesign),
      theme: parsed.ui?.theme === "dark" ? "dark" : "light",
      fontScale: normalizeFontScale(parsed.ui?.fontScale),
      previewMode: ["list", "grid", "text"].includes(parsed.ui?.previewMode) ? parsed.ui.previewMode : "list",
    };

    return { deckId: String(parsed.deckId || ""), filter, sample, format, ui, warnings };
  } catch {
    warnings.push("本地保存的配置已损坏，已自动恢复默认设置。");
    return {
      deckId: "",
      filter: createDefaultFilter(),
      sample: createDefaultSample(),
      format: createDefaultFormat(),
      ui: {
        designStyle: legacyDesign,
        theme: legacyTheme === "dark" ? "dark" : "light",
        fontScale: normalizeFontScale(legacyScale),
        previewMode: "list",
      },
      warnings,
    };
  }
}

function persistState() {
  if (state.library.status !== "ready") return;
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    deckId: state.library.id,
    filter: state.filter,
    sample: {
      mode: state.sample.mode,
      count: state.sample.count,
      groupIndex: state.sample.groupIndex,
      seed: state.sample.seed,
    },
    format: state.format,
    ui: {
      designStyle: state.ui.designStyle,
      theme: state.ui.theme,
      fontScale: state.ui.fontScale,
      previewMode: state.ui.previewMode,
    },
  };
  safeSetLS(STORAGE_KEY, JSON.stringify(payload));
}

// ===== Status Banner (Floating Toast · Zero Layout Shift) =====
const statusBanner = document.getElementById("statusBanner");
const statusText = document.getElementById("statusText");
const retryLoadBtn = document.getElementById("retryLoadBtn");
const fallbackUploadBtn = document.getElementById("fallbackUploadBtn");
const statusCloseBtn = document.getElementById("statusCloseBtn");

function showStatus(msg, type = "info", opts = {}) {
  clearTimeout(statusTimer);
  if (!msg) {
    statusBanner.className = "status-banner";
    statusText.textContent = "";
    retryLoadBtn.hidden = true;
    fallbackUploadBtn.hidden = true;
    return;
  }
  statusText.textContent = msg;
  statusBanner.className = `status-banner visible ${type === "info" ? "" : type}`.trim();
  retryLoadBtn.hidden = !opts.showRetry;
  fallbackUploadBtn.hidden = !opts.showUpload;
  if (opts.autoHideMs) {
    statusTimer = setTimeout(() => showStatus(""), opts.autoHideMs);
  }
}

if (statusCloseBtn) {
  statusCloseBtn.onclick = () => showStatus("");
}

// ===== Theme & Font Scale =====
const fontBtns = Array.from(document.querySelectorAll(".font-btn"));
const themeSegBtns = Array.from(document.querySelectorAll("#themeSegGroup .seg-btn"));
const mobileThemeToggleBtn = document.getElementById("mobileThemeToggleBtn");

const MOON_PATHS = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
const SUN_PATHS = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';

let themeSwitcherCtrl = null;

function applyTheme(theme) {
  state.ui.theme = theme === "dark" ? "dark" : "light";
  const isDark = state.ui.theme === "dark";
  if (isDark) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  themeSegBtns.forEach((b) => {
    const on = b.dataset.themeOpt === state.ui.theme;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  if (mobileThemeToggleBtn) {
    const svg = mobileThemeToggleBtn.querySelector("svg");
    const sp = mobileThemeToggleBtn.querySelector("span");
    if (svg) svg.innerHTML = isDark ? MOON_PATHS : SUN_PATHS;
    if (sp) sp.textContent = isDark ? t("mobileThemeShort") : t("mobileThemeLightShort");
  }
  safeSetLS("vocab_filter_theme", state.ui.theme);
  if (themeSwitcherCtrl) themeSwitcherCtrl.syncMode(state.ui.theme);
}

function applyFontScale(scale) {
  const val = normalizeFontScale(scale);
  state.ui.fontScale = val;
  document.documentElement.style.setProperty("--font-scale", val);
  fontBtns.forEach((b) => b.classList.toggle("active", b.dataset.scale === val));
  safeSetLS("vocab_filter_font_scale", val);
  if (state.library.status === "ready") {
    requestAnimationFrame(() => renderPreview());
  }
}

fontBtns.forEach((btn) => {
  btn.onclick = () => {
    applyFontScale(btn.dataset.scale);
    persistState();
  };
});

function toggleTheme() {
  applyTheme(state.ui.theme === "dark" ? "light" : "dark");
  persistState();
}

themeSegBtns.forEach((btn) => {
  btn.onclick = () => {
    const target = btn.dataset.themeOpt === "dark" ? "dark" : "light";
    if (state.ui.theme !== target) {
      applyTheme(target);
      persistState();
    }
  };
});
if (mobileThemeToggleBtn) mobileThemeToggleBtn.onclick = toggleTheme;

// ===== Mobile Dual-View Switcher (LAY-02) =====
function setMobileView(view) {
  const prev = state.ui.mobileView;
  if (prev === view) return;
  state.ui.mobileScroll[prev] = window.scrollY;
  state.ui.mobileView = view;
  document.body.setAttribute("data-mobile-view", view);
  document.getElementById("mobileTabFilters").setAttribute("aria-selected", view === "filters" ? "true" : "false");
  document.getElementById("mobileTabResults").setAttribute("aria-selected", view === "results" ? "true" : "false");
  window.scrollTo(0, state.ui.mobileScroll[view] || 0);
}

document.getElementById("mobileTabFilters").onclick = () => setMobileView("filters");
document.getElementById("mobileTabResults").onclick = () => setMobileView("results");
document.getElementById("mobileGoResultsBtn").onclick = () => setMobileView("results");
document.getElementById("mobileBackFiltersBtn").onclick = () => setMobileView("filters");

// ===== Initialize Static Controls (Alpha, POS, Affix) =====
const alphaBar = document.getElementById("alphaBar");
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((ch) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.letter = ch;
  btn.className = "pill-btn alpha-btn";
  btn.setAttribute("aria-pressed", "false");
  btn.textContent = ch;
  btn.onclick = () => {
    if (state.filter.letters.includes(ch)) state.filter.letters = state.filter.letters.filter((x) => x !== ch);
    else state.filter.letters = [...state.filter.letters, ch].sort();
    markPresetCustomized();
    onFilterChanged();
  };
  alphaBar.appendChild(btn);
});

const POS_DEFS = [
  { value: "n.", label: "n." },
  { value: "v.", label: "v." },
  { value: "adj.", label: "adj." },
  { value: "adv.", label: "adv." },
  { value: "other", label: "other" },
];
const posFilterGroup = document.getElementById("posFilterGroup");
POS_DEFS.forEach((opt) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.pos = opt.value;
  btn.className = "pill-btn pos-pill";
  btn.setAttribute("aria-pressed", "false");
  btn.appendChild(document.createTextNode(opt.label));
  const cnt = document.createElement("span");
  cnt.className = "cnt";
  cnt.textContent = "—";
  btn.appendChild(cnt);
  btn.onclick = () => {
    if (state.filter.pos.includes(opt.value)) state.filter.pos = state.filter.pos.filter((x) => x !== opt.value);
    else state.filter.pos = [...state.filter.pos, opt.value];
    markPresetCustomized();
    onFilterChanged();
  };
  posFilterGroup.appendChild(btn);
});

const affixTabsEl = document.getElementById("affixTabs");
const affixGroupsContainer = document.getElementById("affixGroupsContainer");
const typingDrillsContainer = document.getElementById("typingDrillsContainer");

const affixTabGroups = AFFIX_GROUPS.filter((g) => g.title !== "打字练习专项");
const typingGroup = AFFIX_GROUPS.find((g) => g.title === "打字练习专项");
const affixOnlyPatterns = new Set(affixTabGroups.flatMap((g) => g.items.map((it) => it.pattern)));
const typingOnlyPatterns = new Set((typingGroup?.items || []).map((it) => it.pattern));
let affixSortMode = "freq"; // freq | alpha
let activeAffixTabIdx = 0;

function createAffixChip(item) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "pill-btn affix-chip";
  chip.dataset.pattern = item.pattern;
  const on = state.filter.affixes.includes(item.pattern);
  chip.classList.toggle("active", on);
  chip.setAttribute("aria-pressed", on ? "true" : "false");
  chip.appendChild(document.createTextNode(tAffixLabel(item.label)));
  const hint = document.createElement("span");
  hint.className = "hint";
  hint.textContent = tAffixHint(item.hint);
  chip.appendChild(hint);
  chip.onclick = () => {
    if (state.filter.affixes.includes(item.pattern)) {
      state.filter.affixes = state.filter.affixes.filter((p) => p !== item.pattern);
    } else {
      state.filter.affixes = [...state.filter.affixes, item.pattern];
    }
    markPresetCustomized();
    onFilterChanged();
  };
  return chip;
}

function setActiveAffixTab(idx) {
  activeAffixTabIdx = idx;
  affixTabsEl.querySelectorAll(".affix-tab-btn").forEach((b, i) => {
    b.setAttribute("aria-selected", i === idx ? "true" : "false");
  });
  affixGroupsContainer.querySelectorAll(".affix-tab-panel").forEach((p, i) => {
    p.hidden = i !== idx;
  });
}

function renderAffixTabPanels() {
  const frag = document.createDocumentFragment();
  affixTabGroups.forEach((group, idx) => {
    const panel = document.createElement("div");
    panel.className = "affix-tab-panel pill-group";
    panel.setAttribute("role", "tabpanel");
    panel.hidden = idx !== activeAffixTabIdx;
    const list = affixSortMode === "alpha"
      ? [...group.items].sort((a, b) => a.label.replace(/^-+/, "").localeCompare(b.label.replace(/^-+/, ""), "en"))
      : group.items;
    list.forEach((item) => panel.appendChild(createAffixChip(item)));
    frag.appendChild(panel);
  });
  affixGroupsContainer.replaceChildren(frag);
}

function renderAffixTabs() {
  const frag = document.createDocumentFragment();
  affixTabGroups.forEach((group, idx) => {
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.className = "affix-tab-btn";
    tabBtn.setAttribute("role", "tab");
    tabBtn.setAttribute("aria-selected", idx === activeAffixTabIdx ? "true" : "false");
    tabBtn.dataset.tabIdx = String(idx);
    tabBtn.appendChild(document.createTextNode(tAffixGroup(group.title)));
    const cnt = document.createElement("span");
    cnt.className = "affix-tab-cnt";
    cnt.hidden = true;
    tabBtn.appendChild(cnt);
    tabBtn.onclick = () => setActiveAffixTab(idx);
    frag.appendChild(tabBtn);
  });
  affixTabsEl.replaceChildren(frag);
}

function renderTypingDrills() {
  if (!typingGroup || !typingDrillsContainer) return;
  const frag = document.createDocumentFragment();
  typingGroup.items.forEach((item) => frag.appendChild(createAffixChip(item)));
  typingDrillsContainer.replaceChildren(frag);
}

renderAffixTabs();
renderAffixTabPanels();

document.getElementById("affixSortToggleBtn").onclick = (e) => {
  affixSortMode = affixSortMode === "freq" ? "alpha" : "freq";
  e.currentTarget.setAttribute("aria-pressed", affixSortMode === "alpha" ? "true" : "false");
  renderAffixTabPanels();
};

renderTypingDrills();

document.getElementById("clearAffixBtn").onclick = () => {
  state.filter.affixes = state.filter.affixes.filter((p) => !affixOnlyPatterns.has(p));
  markPresetCustomized();
  onFilterChanged();
};

document.getElementById("clearTypingBtn").onclick = () => {
  state.filter.affixes = state.filter.affixes.filter((p) => !typingOnlyPatterns.has(p));
  markPresetCustomized();
  onFilterChanged();
};

// ===== Sync Controls From State =====
function populateLevelsForDeck(rawDeckMeta) {
  const deckMeta = tDeckMeta(rawDeckMeta);
  const group = document.getElementById("levelFilterGroup");
  const levelField = document.getElementById("levelField");
  const headwordField = document.getElementById("headwordField");

  const discovered = Array.from(new Set(state.library.records.map((w) => w.level))).sort();
  const levels = (deckMeta?.levels && deckMeta.levels.length)
    ? deckMeta.levels
    : discovered.map((v) => ({ value: v, label: v }));

  const frag = document.createDocumentFragment();
  const defs = levels.map((l) => ({ value: l.value, short: l.value, title: l.label }));

  defs.forEach((def) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.level = def.value;
    btn.className = "pill-btn level-pill";
    btn.title = def.title;
    btn.appendChild(document.createTextNode(def.short));
    const cnt = document.createElement("span");
    cnt.className = "cnt";
    cnt.textContent = "—";
    btn.appendChild(cnt);
    btn.onclick = () => {
      if (def.value === "ALL") state.filter.levels = [];
      else if (state.filter.levels.includes(def.value)) state.filter.levels = state.filter.levels.filter((x) => x !== def.value);
      else state.filter.levels = [...state.filter.levels, def.value];
      markPresetCustomized();
      onFilterChanged();
    };
    frag.appendChild(btn);
  });
  group.replaceChildren(frag);
  levelField.hidden = levels.length <= 1;

  const showHw = deckMeta ? Boolean(deckMeta.hasHeadwordFlag) : state.library.records.some((w) => !w.is_headword);
  headwordField.hidden = !showHw;
  const hwOnlyBtn = document.querySelector('#headwordFilterGroup button[data-headword="HEAD"]');
  if (hwOnlyBtn) hwOnlyBtn.title = deckMeta?.headwordOnlyLabel || t("headwordOnlyShort");

  const hasFreq = state.library.records.some((r) => Boolean(r.freq_tier));
  document.getElementById("freqField").hidden = !hasFreq;
  const examPresetBtn = document.querySelector('.preset-btn[data-preset="exam_high"]');
  if (examPresetBtn) examPresetBtn.disabled = !hasFreq;
}

function populateTopics(filterQuery = "") {
  const topicSet = new Set();
  state.library.records.forEach((w) => w.topics.forEach((tp) => topicSet.add(tp)));
  const sel = document.getElementById("topicFilter");
  const q = filterQuery.trim().toLowerCase();

  sel.innerHTML = `<option value="ALL">${t("topicAll")}</option>`;
  const sceneKeys = TOPIC_ORDER.filter((k) => topicSet.has(k));
  const extraKeys = Array.from(topicSet).filter((k) => k !== "general" && !TOPIC_ORDER.includes(k)).sort();
  let matchedScenes = [...sceneKeys, ...extraKeys].filter((k) => !q || tTopic(k, getTopicLabel(k)).toLowerCase().includes(q) || k.includes(q));
  if (isEn()) {
    matchedScenes = [...matchedScenes].sort((a, b) => tTopic(a, getTopicLabel(a)).localeCompare(tTopic(b, getTopicLabel(b)), "en"));
  }

  if (matchedScenes.length) {
    const grp = document.createElement("optgroup");
    grp.label = isEn() ? "Scene Topics (High Precision)" : "具体场景主题（高精度）";
    matchedScenes.forEach((tp) => {
      const opt = document.createElement("option");
      opt.value = tp;
      opt.textContent = tTopic(tp, getTopicLabel(tp));
      grp.appendChild(opt);
    });
    sel.appendChild(grp);
  }

  if (topicSet.has("general") && (!q || tTopic("general", getTopicLabel("general")).toLowerCase().includes(q) || "general".includes(q))) {
    const grp = document.createElement("optgroup");
    grp.label = isEn() ? "General" : "通用词条";
    const opt = document.createElement("option");
    opt.value = "general";
    opt.textContent = tTopic("general", getTopicLabel("general"));
    grp.appendChild(opt);
    sel.appendChild(grp);
  }

  sel.value = Array.from(sel.options).some((o) => o.value === state.filter.topic) ? state.filter.topic : "ALL";
}

function syncControlsFromState() {
  document.querySelectorAll("#alphaBar .alpha-btn").forEach((btn) => {
    const ch = btn.dataset.letter;
    const on = ch === "ALL" ? state.filter.letters.length === 0 : state.filter.letters.includes(ch);
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll("#levelFilterGroup .level-pill").forEach((btn) => {
    const val = btn.dataset.level;
    const on = val === "ALL" ? state.filter.levels.length === 0 : state.filter.levels.includes(val);
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll("#posFilterGroup .pos-pill").forEach((btn) => {
    const val = btn.dataset.pos;
    const on = val === "ALL" ? state.filter.pos.length === 0 : state.filter.pos.includes(val);
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll(".affix-chip").forEach((chip) => {
    const on = state.filter.affixes.includes(chip.dataset.pattern);
    chip.classList.toggle("active", on);
    chip.setAttribute("aria-pressed", on ? "true" : "false");
  });

  affixTabGroups.forEach((group, idx) => {
    const tabBtn = affixTabsEl.querySelector(`.affix-tab-btn[data-tab-idx="${idx}"]`);
    const cntEl = tabBtn?.querySelector(".affix-tab-cnt");
    if (!cntEl) return;
    const count = group.items.filter((it) => state.filter.affixes.includes(it.pattern)).length;
    cntEl.textContent = String(count);
    cntEl.hidden = count === 0;
  });

  document.querySelectorAll("#freqFilterGroup .freq-pill").forEach((btn) => {
    const val = btn.dataset.freq;
    const on = val === state.filter.freq || (val === "PRACTICAL" && (state.filter.freq === "core" || state.filter.freq === "common"));
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll("#headwordFilterGroup button").forEach((btn) => {
    const on = btn.dataset.headword === state.filter.headword;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll("#phraseFilterGroup button").forEach((btn) => {
    const on = btn.dataset.phrase === state.filter.phrase;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll("#symbolFilterGroup button").forEach((btn) => {
    const on = btn.dataset.symbol === state.filter.symbol;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.querySelectorAll("#spellingFilterGroup .spelling-pill").forEach((btn) => {
    const val = btn.dataset.spelling;
    const on = val === state.filter.spelling || (val === "US_UK" && state.filter.spelling.startsWith("US_UK_"));
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  const inDecksSel = Array.isArray(state.filter.inDecks) ? state.filter.inDecks : [];
  document.querySelectorAll("#inDeckFilterGroup .indeck-pill").forEach((btn) => {
    const on = inDecksSel.includes(btn.dataset.indeck);
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });

  document.getElementById("topicFilter").value = state.filter.topic;
  document.getElementById("minLen").value = state.filter.minLen;
  document.getElementById("maxLen").value = state.filter.maxLen;
  document.getElementById("searchFilter").value = state.filter.keyword;
  document.getElementById("searchFilter").placeholder = state.filter.regexMode
    ? t("keywordRegexPlaceholder")
    : t("keywordPlaceholder");

  document.getElementById("modeLiteralBtn").setAttribute("aria-pressed", state.filter.regexMode ? "false" : "true");
  document.getElementById("modeRegexBtn").setAttribute("aria-pressed", state.filter.regexMode ? "true" : "false");

  document.getElementById("exportMode").value = state.sample.mode;
  document.getElementById("batchSize").value = state.sample.count;
  document.getElementById("sortOrder").value = state.format.sort;
  document.getElementById("sepSpaceBtn").setAttribute("aria-pressed", state.format.separator === "space" ? "true" : "false");
  document.getElementById("sepNewlineBtn").setAttribute("aria-pressed", state.format.separator === "newline" ? "true" : "false");
  document.getElementById("lowercaseToggle").checked = state.format.lowercase;
  const irrParts = Array.isArray(state.format.irrParts) && state.format.irrParts.length ? state.format.irrParts : ["base"];
  document.querySelectorAll("#irrFormControl button[data-irr-part]").forEach((btn) => {
    btn.setAttribute("aria-pressed", irrParts.includes(btn.dataset.irrPart) ? "true" : "false");
  });
  const irrTableWrap = document.getElementById("irrTableWrap");
  const irrTableToggle = document.getElementById("irrTableToggle");
  if (irrTableWrap) irrTableWrap.hidden = irrParts.length <= 1;
  if (irrTableToggle) irrTableToggle.checked = state.format.irrStyle === "table";
  const irrVarWrap = document.getElementById("irrVariantWrap");
  if (irrVarWrap) irrVarWrap.hidden = !(irrParts.includes("past") || irrParts.includes("pp"));
  const irrVar = state.format.irrVariant || "us";
  document.querySelectorAll("#irrFormControl button[data-irr-variant]").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.irrVariant === irrVar ? "true" : "false");
  });
  const plainBar = document.getElementById("plainFormatBar");
  if (plainBar) plainBar.hidden = state.ui.previewMode !== "text";
  syncAllNotionSelects();

  document.querySelectorAll(".view-btn").forEach((b) => {
    b.setAttribute("aria-selected", b.dataset.preview === state.ui.previewMode ? "true" : "false");
  });

  updateSectionBadges();
}

function updateSectionBadges() {
  const isIrrDeck = Boolean(state.library.meta?.isIrregularDeck);
  let basic = 0;
  if (state.filter.keyword.trim()) basic++;
  if (state.filter.levels.length) basic++;
  if (Array.isArray(state.filter.inDecks) && state.filter.inDecks.length) basic++;
  if (state.filter.pos.length) basic++;
  if (state.filter.freq !== "ALL") basic++;
  if (state.filter.minLen !== "" || state.filter.maxLen !== "") basic++;
  if (isIrrDeck && state.filter.letters.length) basic++;

  let adv = 0;
  if (!isIrrDeck && state.filter.letters.length) adv++;
  if (state.filter.topic !== "ALL") adv++;
  if (state.filter.headword !== "ALL") adv++;
  if (state.filter.phrase !== "ALL") adv++;
  if (state.filter.symbol !== "keep") adv++;
  if (state.filter.spelling !== "ALL") adv++;

  let pro = 0;
  if (state.filter.affixes.some((p) => affixOnlyPatterns.has(p))) pro++;

  let typing = 0;
  if (state.filter.affixes.some((p) => typingOnlyPatterns.has(p))) typing++;

  const setBadge = (id, n) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(n);
    el.hidden = n === 0;
  };
  setBadge("basicActiveBadge", basic);
  setBadge("advancedActiveBadge", adv);
  setBadge("proActiveBadge", pro);
  setBadge("typingActiveBadge", typing);
  const typingExtTip = document.getElementById("typingExtTip");
  if (typingExtTip) typingExtTip.hidden = typing === 0;
}

// ===== Core Recomputation Pipeline =====
function recomputeFilter() {
  const validation = validateInputs(state.filter, state.sample);
  state.derived.valid = validation.valid;
  state.derived.errors = validation.errors;
  renderValidationErrors();

  if (state.library.status !== "ready" || !validation.valid) {
    renderExportControls();
    return;
  }

  const { pool, matched, compiledCache } = applyFilterPipeline(state.library.records, state.filter);
  state.derived.pool = pool;
  state.derived.matched = matched;
  state.sample.groupIndex = 1;
  state.sample.shuffleSeed = 0;

  updateOptionCounts(pool, compiledCache);
  recomputeSampleAndFormat();
}

function recomputeSampleAndFormat() {
  const validation = validateInputs(state.filter, state.sample);
  state.derived.valid = validation.valid;
  state.derived.errors = validation.errors;
  renderValidationErrors();
  if (state.library.status !== "ready" || !validation.valid) {
    renderExportControls();
    return;
  }

  const slice = selectExportSlice(state.derived.matched, state.sample);
  state.derived.selected = slice.items;
  state.derived.totalGroups = slice.totalGroups;
  state.sample.groupIndex = slice.groupIndex;
  state.derived.clampedNotice = slice.clampedNotice;
  state.ui.previewPage = 1;

  recomputeFormatOnly();
}

/** Format-only recompute: changing sort / lowercase / separator NEVER re-samples (QA-05) */
function recomputeFormatOnly() {
  state.derived.ordered = orderAndFormatWords(state.derived.selected, state.format, state.sample.shuffleSeed);
  state.derived.serialized = serializeWords(
    state.derived.ordered,
    state.format.separator,
    state.library.meta?.isIrregularDeck
      ? {
          irrParts: state.format.irrParts,
          irrStyle: state.format.irrStyle,
          irrVariant: state.format.irrVariant,
        }
      : null
  );

  syncControlsFromState();
  renderKpis();
  renderActiveFilters();
  renderExportControls();
  renderPreview();
  persistState();
}

function onFilterChanged() {
  recomputeFilter();
}

function renderValidationErrors() {
  const { errors } = state.derived;
  const lenErr = document.getElementById("lengthError");
  const kwErr = document.getElementById("keywordError");

  lenErr.textContent = errors.length || "";
  lenErr.hidden = !errors.length;
  document.getElementById("minLen").setAttribute("aria-invalid", errors.length ? "true" : "false");
  document.getElementById("maxLen").setAttribute("aria-invalid", errors.length ? "true" : "false");

  kwErr.textContent = errors.keyword || "";
  kwErr.hidden = !errors.keyword;
  document.getElementById("searchFilter").setAttribute("aria-invalid", errors.keyword ? "true" : "false");

  document.getElementById("batchSize").setAttribute("aria-invalid", errors.count ? "true" : "false");

  if (!state.derived.valid) {
    const firstMsg = errors.length || errors.keyword || errors.count;
    showStatus(`输入无效（结果未更新，已禁止导出）：${firstMsg}`, "error");
  } else if (statusBanner.classList.contains("error") && state.library.status === "ready") {
    showStatus("");
  }
}

function updateOptionCounts(pool, compiledCache) {
  // Levels
  const lvlBase = pool.filter((w) => matchWord(w, state.filter, "level", compiledCache));
  const lvlCounts = { ALL: lvlBase.length };
  lvlBase.forEach((w) => { lvlCounts[w.level] = (lvlCounts[w.level] || 0) + 1; });
  document.querySelectorAll("#levelFilterGroup .level-pill").forEach((btn) => {
    const c = btn.querySelector(".cnt");
    if (c) c.textContent = (lvlCounts[btn.dataset.level] ?? 0).toLocaleString();
  });

  // POS
  const posBase = pool.filter((w) => matchWord(w, state.filter, "pos", compiledCache));
  const posCounts = { ALL: posBase.length, "n.": 0, "v.": 0, "adj.": 0, "adv.": 0, other: 0 };
  posBase.forEach((w) => w.pos.forEach((p) => { if (posCounts[p] !== undefined) posCounts[p]++; }));
  document.querySelectorAll("#posFilterGroup .pos-pill").forEach((btn) => {
    const c = btn.querySelector(".cnt");
    if (c) c.textContent = (posCounts[btn.dataset.pos] ?? 0).toLocaleString();
  });

  // Freq pills
  const freqBase = pool.filter((w) => matchWord(w, state.filter, "freq", compiledCache));
  document.querySelectorAll("#freqFilterGroup .freq-pill").forEach((btn) => {
    const cnt = freqBase.filter((w) => matchesFreqRule(w, btn.dataset.freq)).length;
    const c = btn.querySelector(".cnt");
    if (c) c.textContent = cnt.toLocaleString();
  });

  // Spelling pills
  const spBase = pool.filter((w) => matchWord(w, state.filter, "spelling", compiledCache));
  document.querySelectorAll("#spellingFilterGroup .spelling-pill").forEach((btn) => {
    const cnt = spBase.filter((w) => matchesSpellingRule(w, btn.dataset.spelling)).length;
    const c = btn.querySelector(".cnt");
    if (c) c.textContent = cnt.toLocaleString();
  });

  // In-deck scope pills (only for irregular verbs deck)
  if (state.library.meta?.isIrregularDeck) {
    const dkBase = pool.filter((w) => matchWord(w, state.filter, "inDecks", compiledCache));
    const dkCounts = {};
    dkBase.forEach((w) => {
      (w.in_decks || []).forEach((d) => { dkCounts[d.id] = (dkCounts[d.id] || 0) + 1; });
    });
    document.querySelectorAll("#inDeckFilterGroup .indeck-pill").forEach((btn) => {
      const c = btn.querySelector(".cnt");
      if (c) c.textContent = (dkCounts[btn.dataset.indeck] ?? 0).toLocaleString();
    });
  }

  // Topic
  const topicBase = pool.filter((w) => matchWord(w, state.filter, "topic", compiledCache));
  const tCounts = {};
  topicBase.forEach((w) => w.topics.forEach((t) => { tCounts[t] = (tCounts[t] || 0) + 1; }));
  Array.from(document.getElementById("topicFilter").options).forEach((opt) => {
    if (opt.value === "ALL") opt.textContent = `${t("topicAll")} (${topicBase.length.toLocaleString()})`;
    else opt.textContent = `${tTopic(opt.value, getTopicLabel(opt.value))} (${(tCounts[opt.value] || 0).toLocaleString()})`;
  });
}

// ===== Render KPIs, Active Pills, Export Controls, Preview =====
function renderKpis() {
  const isReady = state.library.status === "ready";
  const N = state.derived.pool.length;
  const M = state.derived.matched.length;
  const E = state.derived.ordered.length;

  document.getElementById("kpiTotal").textContent = isReady ? N.toLocaleString() : "—";
  document.getElementById("kpiMatched").textContent = isReady ? M.toLocaleString() : "—";
  document.getElementById("kpiExported").textContent = isReady ? E.toLocaleString() : "—";

  const cov = isReady && N > 0 ? `${((M / N) * 100).toFixed(1)}%` : "—";
  document.getElementById("kpiCoverage").textContent = `${t("kpiCoveragePrefix")} ${cov}`;
  const localizedMeta = tDeckMeta(state.library.meta);
  document.getElementById("kpiDeckSub").textContent = isReady ? (localizedMeta?.shortName || t("deckLabel")) : t("kpiWaiting");

  const expSubMap = {
    all: t("exportAll"),
    batch: isEn() ? `Batch ${state.sample.groupIndex} / ${state.derived.totalGroups}` : `第 ${state.sample.groupIndex} / ${state.derived.totalGroups} 组`,
    sample: isEn() ? `Random · Seed #${state.sample.seed}` : `随机抽样 · 种子 #${state.sample.seed}`,
  };
  const expSubEl = document.getElementById("kpiExportSub");
  if (isReady && state.derived.clampedNotice) {
    expSubEl.textContent = isEn() ? `Exporting all ${E.toLocaleString()} matched` : `命中不足，按全部 ${E.toLocaleString()} 词导出`;
    expSubEl.classList.add("is-warn");
  } else {
    expSubEl.textContent = isReady ? expSubMap[state.sample.mode] : "—";
    expSubEl.classList.remove("is-warn");
  }
  document.getElementById("mobileTabCount").textContent = isReady ? M.toLocaleString() : "—";
  document.getElementById("mobileHitNum").textContent = isReady ? M.toLocaleString() : "—";
}

function renderExportControls() {
  const mode = state.sample.mode;
  document.getElementById("batchSizeWrap").hidden = mode === "all";
  document.getElementById("batchPager").hidden = mode !== "batch";
  document.getElementById("resampleWrap").hidden = mode !== "sample";

  if (mode === "batch") {
    document.getElementById("batchIndicator").textContent = isEn() ? `Batch ${state.sample.groupIndex} / ${state.derived.totalGroups}` : `第 ${state.sample.groupIndex} / ${state.derived.totalGroups} 组`;
    document.getElementById("prevBatchBtn").disabled = state.sample.groupIndex <= 1;
    document.getElementById("nextBatchBtn").disabled = state.sample.groupIndex >= state.derived.totalGroups;
  }
  if (mode === "sample") {
    document.getElementById("seedDisplay").textContent = isEn() ? `Seed #${state.sample.seed}` : `种子 #${state.sample.seed}`;
  }

  const canExport = state.library.status === "ready" && state.derived.valid && state.derived.ordered.length > 0;
  document.getElementById("copyBtn").disabled = !canExport;
  const copyLbl = document.getElementById("copyBtnLabel");
  if (copyLbl) {
    copyLbl.textContent = canExport ? `${t("copyBtn")} (${state.derived.ordered.length.toLocaleString()})` : t("copyBtn");
  }
  document.getElementById("downloadBtn").disabled = !canExport;
  const csvBtn = document.getElementById("downloadCsvBtn");
  if (csvBtn) csvBtn.disabled = !canExport;
  document.getElementById("mobileCopyBtn").disabled = !canExport;
  document.getElementById("mobileDownloadBtn").disabled = !canExport;
  document.getElementById("shuffleBtn").disabled = !canExport;

  const irrCtrl = document.getElementById("irrFormControl");
  if (irrCtrl) {
    irrCtrl.hidden = !Boolean(state.library.meta?.isIrregularDeck);
  }

  const hintEl = document.getElementById("plainFormatHint");
  if (hintEl) {
    const phraseCnt = state.format.separator === "space"
      ? state.derived.ordered.filter((w) => w.word.includes(" ")).length
      : 0;
    if (phraseCnt > 0) {
      const frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode(isEn()
        ? `${phraseCnt} phrases split by space — use `
        : `含 ${phraseCnt} 个短语 — 建议 `));

      const newlineBtn = document.createElement("button");
      newlineBtn.type = "button";
      newlineBtn.className = "notice-action-link";
      newlineBtn.textContent = t("sepNewline");
      newlineBtn.onclick = () => {
        state.format.separator = "newline";
        recomputeFormatOnly();
      };
      frag.appendChild(newlineBtn);

      frag.appendChild(document.createTextNode(isEn() ? " or " : " 或 "));

      const wordOnlyBtn = document.createElement("button");
      wordOnlyBtn.type = "button";
      wordOnlyBtn.className = "notice-action-link";
      wordOnlyBtn.textContent = t("phraseWord");
      wordOnlyBtn.onclick = () => {
        state.filter.phrase = "WORD_ONLY";
        markPresetCustomized();
        onFilterChanged();
      };
      frag.appendChild(wordOnlyBtn);

      hintEl.classList.add("is-warn");
      hintEl.replaceChildren(frag);
    } else {
      hintEl.classList.remove("is-warn");
      hintEl.textContent = t("plainHintDefault");
    }
  }
}

function hasNonDefaultFilters() {
  const f = state.filter;
  return Boolean(
    f.letters.length || f.levels.length || f.pos.length || f.affixes.length ||
    f.freq !== "ALL" || f.topic !== "ALL" || f.minLen !== "" || f.maxLen !== "" ||
    f.headword !== "ALL" || f.phrase !== "ALL" || f.symbol !== "keep" ||
    f.spelling !== "ALL" || (Array.isArray(f.irregular) && f.irregular.length > 0) ||
    (Array.isArray(f.inDecks) && f.inDecks.length > 0) ||
    f.keyword.trim() || state.sample.mode !== "all" ||
    state.format.sort !== "default" || state.format.lowercase ||
    (Array.isArray(state.format.irrParts) && (state.format.irrParts.length !== 1 || state.format.irrParts[0] !== "base"))
  );
}

const FREQ_CHIP_LABELS = {
  PRACTICAL: "高频",
  core: "核心高频",
  common: "日常常用",
  medium: "中频",
  rare: "低频",
};

const SYMBOL_CHIP_LABELS = {
  only: "仅含符号词",
  exclude: "仅纯字母",
  strip: "剥离符号",
};

const SPELLING_CHIP_LABELS = {
  ONLY_US: "偏好美式",
  ONLY_UK: "偏好英式",
  US_UK: "全部英美差异",
  US_UK_SPELLING: "纯拼写变体",
  US_UK_GRAMMAR: "词性语法区分",
  US_UK_SEMANTIC: "语义语境分化",
  US_UK_STYLE: "风格习惯变体",
  NORMAL: "排除英美差异",
};

const IN_DECK_LABELS = {
  compulsory2022: "2022新课标",
  cet46: "CET-4/6",
  oxford5000_uk: "Oxford 5000",
  cefr_j: "CEFR-J",
};

const SORT_CHIP_LABELS = {
  freq_desc: "高频优先",
  freq_asc: "低频优先",
  len_asc: "短词优先",
  len_desc: "长词优先",
};

function renderActiveFilters() {
  const listEl = document.getElementById("activeFiltersList");
  const items = [];
  const f = state.filter;

  const en = isEn();
  if (f.levels.length) items.push({ label: `${state.library.meta?.isIrregularDeck ? (en ? "Pattern" : "规律") : (en ? "Level" : "级别")}: ${f.levels.join(" / ")}`, clear: () => { f.levels = []; onFilterChanged(); } });
  if (Array.isArray(f.inDecks) && f.inDecks.length) {
    const dkLbl = f.inDecks.map((id) => IN_DECK_LABELS[id] || id).join(" / ");
    items.push({ label: `${en ? "Decks" : "词库范围"}: ${dkLbl}`, clear: () => { f.inDecks = []; onFilterChanged(); } });
  }
  if (f.pos.length) items.push({ label: `${en ? "POS" : "词性"}: ${f.pos.join(" / ")}`, clear: () => { f.pos = []; onFilterChanged(); } });
  if (f.freq !== "ALL") items.push({ label: `${en ? "Freq" : "频次"}: ${en ? ({ PRACTICAL: "High", medium: "Mid", rare: "Low" }[f.freq] || f.freq) : (FREQ_CHIP_LABELS[f.freq] || f.freq)}`, clear: () => { f.freq = "ALL"; onFilterChanged(); } });
  if (f.topic !== "ALL") items.push({ label: `${en ? "Topic" : "主题"}: ${tTopic(f.topic, getTopicLabel(f.topic))}`, clear: () => { f.topic = "ALL"; onFilterChanged(); } });
  if (f.minLen !== "" || f.maxLen !== "") items.push({ label: `${en ? "Len" : "词长"}: ${f.minLen || (en ? "Any" : "不限")} ~ ${f.maxLen || (en ? "Any" : "不限")}`, clear: () => { f.minLen = ""; f.maxLen = ""; onFilterChanged(); } });
  if (f.letters.length) items.push({ label: `${en ? "A–Z" : "首字母"}: ${f.letters.join(", ")}`, clear: () => { f.letters = []; onFilterChanged(); } });
  if (f.headword !== "ALL") items.push({ label: `${en ? "Scope" : "词条"}: ${tDeckMeta(state.library.meta)?.headwordOnlyLabel || t("headwordOnlyShort")}`, clear: () => { f.headword = "ALL"; onFilterChanged(); } });
  if (f.phrase !== "ALL") items.push({ label: `${en ? "Form" : "形态"}: ${f.phrase === "PHRASE_ONLY" ? t("phraseOnly") : t("phraseWord")}`, clear: () => { f.phrase = "ALL"; onFilterChanged(); } });
  if (f.symbol !== "keep") items.push({ label: `${en ? "Symbol" : "符号"}: ${en ? ({ only: "Symbols Only", exclude: "Letters Only", strip: "Strip Symbols" }[f.symbol] || f.symbol) : (SYMBOL_CHIP_LABELS[f.symbol] || f.symbol)}`, clear: () => { f.symbol = "keep"; onFilterChanged(); } });
  if (f.spelling !== "ALL") items.push({ label: `${en ? "US/UK" : "英美"}: ${en ? ({ ONLY_US: "Prefer US", ONLY_UK: "Prefer UK", US_UK: "US/UK Diff" }[f.spelling] || f.spelling) : (SPELLING_CHIP_LABELS[f.spelling] || f.spelling)}`, clear: () => { f.spelling = "ALL"; onFilterChanged(); } });
  if (Array.isArray(f.irregular) && f.irregular.length) {
    const irrLbl = f.irregular.length === 4 ? (en ? "All Irregular" : "全部不规则动词") : f.irregular.join(" / ");
    items.push({ label: `${en ? "Irregular" : "不规则"}: ${irrLbl}`, clear: () => { f.irregular = []; onFilterChanged(); } });
  }
  if (f.keyword.trim()) items.push({ label: `${f.regexMode ? (en ? "Regex" : "正则") : (en ? "Query" : "关键词")}: ${f.keyword.trim()}`, clear: () => { f.keyword = ""; onFilterChanged(); } });
  if (f.affixes.length) {
    const affixSel = f.affixes.filter((p) => affixOnlyPatterns.has(p));
    const typingSel = f.affixes.filter((p) => typingOnlyPatterns.has(p));
    const otherSel = f.affixes.filter((p) => !affixOnlyPatterns.has(p) && !typingOnlyPatterns.has(p));
    if (affixSel.length || otherSel.length) {
      const merged = [...affixSel, ...otherSel];
      const lbls = merged.map((p) => tAffixLabel(AFFIX_LABEL_MAP.get(p) || p));
      items.push({ label: `${en ? "Affix" : "词缀"}: ${lbls.join(" / ")}`, clear: () => { f.affixes = f.affixes.filter((p) => !merged.includes(p)); onFilterChanged(); } });
    }
    if (typingSel.length) {
      const lbls = typingSel.map((p) => tAffixLabel(AFFIX_LABEL_MAP.get(p) || p));
      items.push({ label: `${en ? "Drill" : "指法"}: ${lbls.join(" / ")}`, clear: () => { f.affixes = f.affixes.filter((p) => !typingOnlyPatterns.has(p)); onFilterChanged(); } });
    }
  }
  if (state.sample.mode !== "all") {
    items.push({
      label: state.sample.mode === "batch"
        ? (en ? `Batch (${state.sample.count})` : `固定分组 (${state.sample.count}词)`)
        : (en ? `Sample (${state.sample.count})` : `随机抽样 (${state.sample.count}词)`),
      clear: () => { state.sample.mode = "all"; recomputeSampleAndFormat(); },
    });
  }
  if (state.format.sort !== "default") items.push({ label: `${en ? "Sort" : "排序"}: ${en ? ({ freq_desc: "High Freq", freq_asc: "Low Freq", len_asc: "Shortest", len_desc: "Longest" }[state.format.sort] || state.format.sort) : (SORT_CHIP_LABELS[state.format.sort] || state.format.sort)}`, clear: () => { state.format.sort = "default"; recomputeFormatOnly(); } });
  if (state.format.lowercase) items.push({ label: t("lowercaseLabel"), clear: () => { state.format.lowercase = false; recomputeFormatOnly(); } });
  const ip = Array.isArray(state.format.irrParts) ? state.format.irrParts : ["base"];
  if (ip.length !== 1 || ip[0] !== "base") {
    const partNames = { base: t("irrBase"), past: t("irrPast"), pp: t("irrPp") };
    const varNames = { us: t("irrUs"), uk: t("irrUk"), all: t("irrAll") };
    const desc = ip.map((k) => partNames[k] || k).join("+")
      + (state.format.irrStyle === "table" && ip.length > 1 ? ` · ${t("irrTableLabel")}` : "")
      + ` (${varNames[state.format.irrVariant || "us"]})`;
    items.push({
      label: `${t("irrFormLabel")}: ${desc}`,
      clear: () => {
        state.format.irrParts = ["base"];
        state.format.irrStyle = "expand";
        state.format.irrVariant = "us";
        recomputeFormatOnly();
      },
    });
  }

  const frag = document.createDocumentFragment();
  const lbl = document.createElement("span");
  lbl.className = "active-filters-label";
  lbl.textContent = items.length ? (en ? `Active (${items.length}):` : `已启用 ${items.length} 项：`) : (en ? "Filters:" : "当前筛选：");
  frag.appendChild(lbl);

  if (!items.length) {
    const empty = document.createElement("span");
    empty.className = "kpi-sub";
    empty.textContent = t("activeFiltersNone");
    frag.appendChild(empty);
  } else {
    items.forEach((it) => {
      const pill = document.createElement("span");
      pill.className = "filter-pill";
      pill.appendChild(document.createTextNode(it.label));
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "filter-pill-remove";
      rm.setAttribute("aria-label", `移除 ${it.label}`);
      rm.textContent = "×";
      rm.onclick = () => {
        markPresetCustomized();
        it.clear();
      };
      pill.appendChild(rm);
      frag.appendChild(pill);
    });
  }

  listEl.replaceChildren(frag);
  const disabled = items.length === 0;
  document.getElementById("resetFiltersBtn").disabled = disabled;
  document.getElementById("sidebarResetBtn").disabled = disabled;
}

let lastComputedStageH = 380;

function syncPreviewStageMetrics() {
  const dbSection = document.querySelector(".database-section");
  if (!dbSection) return lastComputedStageH;

  if (window.innerWidth < 960) {
    dbSection.style.removeProperty("--preview-stage-h");
    dbSection.style.removeProperty("--plain-bar-h");
    lastComputedStageH = 380;
    return lastComputedStageH;
  }

  const previewHeader = dbSection.querySelector(".preview-header");
  const mainEl = document.querySelector(".workspace-main");
  const overviewSummary = document.querySelector("#overviewBox > summary");
  const footerEl = document.querySelector(".site-footer");
  const plainBar = document.getElementById("plainFormatBar");

  const headerBottom = previewHeader
    ? Math.ceil(previewHeader.getBoundingClientRect().bottom + window.scrollY)
    : 420;
  const mainStyle = mainEl ? getComputedStyle(mainEl) : null;
  const mainGap = mainStyle ? (parseFloat(mainStyle.rowGap) || 16) : 16;
  const mainPadBottom = mainStyle ? (parseFloat(mainStyle.paddingBottom) || 20) : 20;
  const overviewH = overviewSummary ? Math.ceil(overviewSummary.getBoundingClientRect().height + 2) : 44;
  const footerStyle = footerEl ? getComputedStyle(footerEl) : null;
  const footerMarginTop = footerStyle ? (parseFloat(footerStyle.marginTop) || 0) : 0;
  const footerH = footerEl ? Math.ceil(footerEl.getBoundingClientRect().height + footerMarginTop) : 40;

  // Two flex gaps below .database-section: before #overviewBox and before .site-footer
  const belowChromeH = overviewH + footerH + mainGap * 2 + mainPadBottom + 4;
  const rawAvailable = window.innerHeight - headerBottom - belowChromeH;
  const stageH = Math.max(220, Math.min(1100, Math.floor(rawAvailable)));

  dbSection.style.setProperty("--preview-stage-h", `${stageH}px`);
  if (plainBar && !plainBar.hidden) {
    const barStyle = getComputedStyle(plainBar);
    const barMt = parseFloat(barStyle.marginTop) || 12;
    const barH = Math.ceil(plainBar.getBoundingClientRect().height + barMt);
    if (barH > 0) dbSection.style.setProperty("--plain-bar-h", `${barH}px`);
  }

  lastComputedStageH = stageH;
  return stageH;
}

function getGridLayoutMetrics(stageH) {
  const fontScale = parseFloat(state.ui.fontScale) || 1;
  const isMobile = window.innerWidth < 960;
  const cardH = Math.ceil((window.innerHeight <= 780 ? 38 : 42) * fontScale);
  const gap = 10;
  const padTop = 14;
  if (isMobile) {
    return { cols: 2, rows: 15, cardH, pageSize: 30 };
  }
  const container = document.getElementById("previewContent");
  const containerW = (container && container.clientWidth) ? container.clientWidth : 860;
  const minCardW = Math.round(235 * fontScale);
  const cols = Math.max(2, Math.floor((containerW + gap) / (minCardW + gap)));
  const pagerReserve = 40;
  const effectiveH = Math.max(180, (stageH || lastComputedStageH) - pagerReserve);
  const rows = Math.max(2, Math.floor((effectiveH - padTop + gap) / (cardH + gap)));
  return { cols, rows, cardH, pageSize: cols * rows };
}

function getPreviewPageSize(mode, stageH) {
  if (window.innerWidth < 960) return mode === "list" ? 15 : 30;
  const fontScale = parseFloat(state.ui.fontScale) || 1;
  const isCompactH = window.innerHeight <= 780;
  const pagerReserve = 40;
  const effectiveH = Math.max(180, (stageH || lastComputedStageH) - pagerReserve);

  if (mode === "list") {
    const theadH = Math.ceil((isCompactH ? 33 : 36) * fontScale);
    const rowH = Math.ceil((isCompactH ? 40 : 46) * fontScale);
    return Math.max(4, Math.floor((effectiveH - theadH - 2) / rowH));
  }

  return getGridLayoutMetrics(stageH).pageSize;
}

function renderPreview() {
  const container = document.getElementById("previewContent");
  const pager = document.getElementById("previewPager");
  const dbSection = container.closest(".database-section");
  if (dbSection) dbSection.setAttribute("data-active-view", state.ui.previewMode);
  const stageH = syncPreviewStageMetrics();
  const words = state.derived.ordered;

  if (state.library.status === "loading") {
    pager.hidden = true;
    if (dbSection) dbSection.style.setProperty("--preview-footer-h", "0px");
    const div = document.createElement("div");
    div.className = "empty-state";
    div.innerHTML = "<strong>正在读取词库…</strong><span>加载完成后将立即显示词表</span>";
    container.replaceChildren(div);
    return;
  }

  if (!words.length) {
    pager.hidden = true;
    if (dbSection) dbSection.style.setProperty("--preview-footer-h", "0px");
    const div = document.createElement("div");
    div.className = "empty-state";
    const strong = document.createElement("strong");
    strong.textContent = t("emptyTitle");
    const span = document.createElement("span");
    span.textContent = t("emptyDesc");
    div.appendChild(strong);
    div.appendChild(span);
    container.replaceChildren(div);
    return;
  }

  if (state.ui.previewMode === "text") {
    pager.hidden = true;
    if (dbSection) dbSection.style.setProperty("--preview-footer-h", "0px");
    const ta = document.createElement("textarea");
    ta.id = "plainExportTextarea";
    ta.className = "plain-textarea";
    ta.readOnly = true;
    ta.setAttribute("aria-label", "纯文本导出预览");
    ta.value = state.derived.serialized;
    container.replaceChildren(ta);
    return;
  }

  // Paginated List / Grid (auto-sized to match viewport stage height with zero scrollbar)
  const pageSize = getPreviewPageSize(state.ui.previewMode, stageH);
  const totalPages = Math.max(1, Math.ceil(words.length / pageSize));
  if (state.ui.previewPage > totalPages) state.ui.previewPage = totalPages;
  if (state.ui.previewPage < 1) state.ui.previewPage = 1;
  const start = (state.ui.previewPage - 1) * pageSize;
  const pageItems = words.slice(start, start + pageSize);

  pager.hidden = totalPages <= 1;
  if (dbSection) {
    const footerH = pager.hidden ? 0 : (pager.offsetHeight || 40);
    dbSection.style.setProperty("--preview-footer-h", `${footerH}px`);
  }
  document.getElementById("pageIndicator").textContent = isEn()
    ? `Page ${state.ui.previewPage} / ${totalPages} (${words.length.toLocaleString()} words)`
    : `第 ${state.ui.previewPage} / ${totalPages} 页（共 ${words.length.toLocaleString()} 词）`;
  document.getElementById("prevPageBtn").disabled = state.ui.previewPage <= 1;
  document.getElementById("nextPageBtn").disabled = state.ui.previewPage >= totalPages;
  const jumpInput = document.getElementById("pageJumpInput");
  if (jumpInput) {
    jumpInput.max = String(totalPages);
    jumpInput.placeholder = String(state.ui.previewPage);
    if (document.activeElement !== jumpInput) jumpInput.value = "";
  }

  if (state.ui.previewMode === "list") {
    const isIrrDeck = Boolean(state.library.meta?.isIrregularDeck);
    const wrap = document.createElement("div");
    wrap.className = "word-list-wrap";
    const table = document.createElement("table");
    table.className = "word-table";
    const colgroup = document.createElement("colgroup");
    colgroup.innerHTML = isIrrDeck
      ? '<col style="width:48px"><col style="width:16%"><col style="width:19%"><col style="width:19%"><col style="width:74px"><col>'
      : '<col style="width:58px"><col style="width:30%"><col style="width:18%"><col style="width:76px"><col style="width:94px"><col>';
    table.appendChild(colgroup);
    const thead = document.createElement("thead");
    const lenSort = state.format.sort === "len_asc" ? "↑" : (state.format.sort === "len_desc" ? "↓" : "↕");
    const lenActive = state.format.sort === "len_asc" || state.format.sort === "len_desc" ? " is-active" : "";
    const freqSort = state.format.sort === "freq_desc" ? "↓" : (state.format.sort === "freq_asc" ? "↑" : "↕");
    const freqActive = state.format.sort === "freq_desc" || state.format.sort === "freq_asc" ? " is-active" : "";
    if (isIrrDeck) {
      thead.innerHTML = `<tr><th>#</th><th>${t("irrBase")}</th><th>${t("colPast")}</th><th>${t("colPp")}</th><th>${t("colPattern")}</th><th><button type="button" class="th-sort-btn${freqActive}" data-sort-col="freq">${t("colInDecks")} <span class="th-sort-arrow">${freqSort}</span></button></th></tr>`;
    } else {
      thead.innerHTML = `<tr><th>#</th><th>${t("colWord")}</th><th>${t("colPos")}</th><th><button type="button" class="th-sort-btn${lenActive}" data-sort-col="len">${t("colLen")} <span class="th-sort-arrow">${lenSort}</span></button></th><th>${t("colLevel")}</th><th><button type="button" class="th-sort-btn${freqActive}" data-sort-col="freq">${t("colMeta")} <span class="th-sort-arrow">${freqSort}</span></button></th></tr>`;
    }
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    pageItems.forEach((w, i) => {
      const tr = document.createElement("tr");
      const tdIdx = document.createElement("td");
      tdIdx.textContent = String(start + i + 1);
      tdIdx.style.color = "var(--muted)";

      const tdWord = document.createElement("td");
      tdWord.className = "word-cell";
      tdWord.dataset.copyWord = w.word;
      tdWord.title = w.is_irregular
        ? (isEn()
          ? `Click to copy · Irregular (${w.irr_pattern}: ${w.word} → ${w.irr_past} → ${w.irr_pp})`
          : `点击复制 · 不规则动词 (${w.irr_pattern} 型：${w.word} → ${w.irr_past} → ${w.irr_pp})`)
        : (isEn() ? "Click to copy word" : "点击复制该词条");
      tdWord.textContent = w.word;

      const tdCol3 = document.createElement("td");
      const tdCol4 = document.createElement("td");
      if (isIrrDeck) {
        const spPast = document.createElement("span");
        spPast.className = "irr-forms-cell";
        spPast.textContent = w.irr_past || "—";
        spPast.title = `${isEn() ? "Past Simple: " : "过去式："}${w.irr_past || "—"}`;
        tdCol3.appendChild(spPast);

        const spPp = document.createElement("span");
        spPp.className = "irr-forms-cell";
        spPp.textContent = w.irr_pp || "—";
        spPp.title = `${isEn() ? "Past Participle: " : "过去分词："}${w.irr_pp || "—"}`;
        tdCol4.appendChild(spPp);
      } else {
        w.pos.forEach((p) => {
          const t = document.createElement("span");
          t.className = "tag tag-pos";
          t.textContent = p;
          t.style.marginRight = "4px";
          tdCol3.appendChild(t);
        });
        tdCol4.textContent = String(w.length);
      }

      const tdLvl = document.createElement("td");
      const lvlTag = document.createElement("span");
      lvlTag.className = "tag tag-lvl";
      lvlTag.textContent = w.level;
      tdLvl.appendChild(lvlTag);

      const tdMeta = document.createElement("td");
      const metaWrap = document.createElement("div");
      metaWrap.className = "cell-tags";
      if (isIrrDeck && Array.isArray(w.in_decks) && w.in_decks.length) {
        w.in_decks.forEach((dk) => {
          const dt = document.createElement("span");
          dt.className = "tag tag-deck";
          const dkLabel = isEn() && dk.id === "compulsory2022" ? "2022 K–9" : dk.label;
          dt.textContent = dkLabel;
          dt.title = isEn()
            ? `Included in ${dkLabel}${dk.level ? " (" + dk.level + ")" : ""}`
            : `已收录于「${dk.label}」词库${dk.level ? "（" + dk.level + "）" : ""}`;
          metaWrap.appendChild(dt);
        });
      }
      appendMetaTags(metaWrap, w);
      const tagTexts = Array.from(metaWrap.children).map((el) => el.title || el.textContent).filter(Boolean);
      if (tagTexts.length) metaWrap.title = tagTexts.join(" · ");
      tdMeta.appendChild(metaWrap);

      tr.append(tdIdx, tdWord, tdCol3, tdCol4, tdLvl, tdMeta);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    container.replaceChildren(wrap);
    return;
  }

  // Grid View (fixed rows & columns matching stageH so vertical overflow never happens)
  const isIrrDeck = Boolean(state.library.meta?.isIrregularDeck);
  const gridMetrics = getGridLayoutMetrics(stageH);
  const grid = document.createElement("div");
  grid.className = "word-grid";
  grid.style.setProperty("--grid-card-h", `${gridMetrics.cardH}px`);
  if (window.innerWidth >= 960) {
    grid.style.gridTemplateColumns = `repeat(${gridMetrics.cols}, minmax(0, 1fr))`;
  }
  pageItems.forEach((w) => {
    const chip = document.createElement("div");
    chip.className = "word-chip";
    chip.dataset.copyWord = w.word;
    chip.title = w.is_irregular
      ? (isEn() ? `${w.word} → ${w.irr_past} → ${w.irr_pp} (click to copy)` : `${w.word} → ${w.irr_past} → ${w.irr_pp}（点击复制）`)
      : (isEn() ? `${w.word} (click to copy)` : `${w.word}（点击复制）`);
    const wt = document.createElement("span");
    wt.className = "word-text";
    wt.textContent = w.word;
    chip.appendChild(wt);

    const tagsWrap = document.createElement("span");
    tagsWrap.className = "word-chip-tags";

    if (isIrrDeck) {
      const formTag = document.createElement("span");
      formTag.className = "tag tag-irr";
      formTag.textContent = w.irr_past === w.irr_pp ? w.irr_past : `${w.irr_past} / ${w.irr_pp}`;
      tagsWrap.appendChild(formTag);
    } else {
      const posTag = document.createElement("span");
      posTag.className = "tag tag-pos";
      posTag.textContent = w.pos.join("/");
      tagsWrap.appendChild(posTag);
    }

    appendMetaTags(tagsWrap, w);

    const lvlTag = document.createElement("span");
    lvlTag.className = "tag tag-lvl";
    lvlTag.textContent = w.level;
    tagsWrap.appendChild(lvlTag);

    chip.appendChild(tagsWrap);
    grid.appendChild(chip);
  });
  container.replaceChildren(grid);
}

function appendMetaTags(parent, w) {
  const en = isEn();
  if (w.freq_tier === "core" || w.freq_tier === "rare") {
    const f = document.createElement("span");
    f.className = `tag tag-${w.freq_tier}`;
    f.title = `${en ? "Lemma Zipf Freq" : "日常词频 Zipf"}: ${w.zipf !== null ? w.zipf.toFixed(2) : "—"}`;
    f.textContent = w.freq_tier === "core" ? (en ? "High" : "高频") : (en ? "Low" : "低频");
    parent.appendChild(f);
  }
  if (w.is_us_uk) {
    const tag = document.createElement("span");
    tag.className = w.us_uk_type === "grammar" ? "tag tag-grammar" : "tag tag-variant";
    const isInspect = state.filter.spelling.startsWith("US_UK");
    tag.title = [w.us_uk_pair, w.us_uk_note].filter(Boolean).join(" · ");
    tag.textContent = isInspect && w.us_uk_pair
      ? `${w.us_uk_pair}${w.us_uk_note ? " · " + w.us_uk_note : ""}`
      : (w.us_uk_type === "grammar" ? (en ? "Grammar" : "语法") : (en ? "US/UK" : "英美"));
    parent.appendChild(tag);
  }
  if (w.has_symbol) {
    const s = document.createElement("span");
    s.className = "tag tag-sym";
    s.textContent = w.is_phrase ? (en ? "Phrase" : "短语") : (en ? "Symbol" : "符号");
    parent.appendChild(s);
  }
}

// ===== Overview Charts (RES-05) =====
function makeBarRow(label, numText, widthPct, cls = "") {
  const row = document.createElement("div");
  row.className = "bar-row";
  const lbl = document.createElement("div");
  lbl.className = "bar-label";
  const s1 = document.createElement("span");
  s1.textContent = label;
  const s2 = document.createElement("span");
  s2.className = "num";
  s2.textContent = numText;
  lbl.append(s1, s2);
  const track = document.createElement("div");
  track.className = "bar-track";
  const fill = document.createElement("div");
  fill.className = "bar-fill" + (cls ? " " + cls : "");
  fill.style.width = `${Math.max(1.5, Math.min(100, widthPct)).toFixed(1)}%`;
  track.appendChild(fill);
  row.append(lbl, track);
  return row;
}

function renderOverviewCharts() {
  const recs = state.library.records;
  if (!recs.length) return;
  const en = isEn();
  const deck = tDeckMeta(state.library.meta) || { name: en ? "Custom Deck" : "自定义词库", source: en ? "Local Import" : "本地导入", levels: [] };

  // Tab 1: Volume & Levels
  const tab1 = document.getElementById("overviewTab1");
  const frag1 = document.createDocumentFragment();
  const cLeft = document.createElement("div");
  cLeft.className = "viz-card";
  cLeft.innerHTML = `<div class="viz-title">${en ? "Deck Composition" : "词库构成"} <span class="sub">${deck.shortName || deck.name}</span></div>`;
  if (deck.meta?.rawHeadwords) {
    cLeft.appendChild(makeBarRow(en ? `Raw Headwords (Print ${deck.meta.paperHeadwords || ""})` : `原始主词头（纸面标称 ${deck.meta.paperHeadwords || ""}）`, deck.meta.rawHeadwords.toLocaleString(), (deck.meta.rawHeadwords / recs.length) * 100, "muted"));
    if (deck.meta.rawCells) cLeft.appendChild(makeBarRow(en ? "Raw Cells (incl. derivatives)" : "含同行派生词（原始单元格）", deck.meta.rawCells.toLocaleString(), (deck.meta.rawCells / recs.length) * 100));
  }
  cLeft.appendChild(makeBarRow(en ? "Filterable Words" : "当前可筛选词数", recs.length.toLocaleString(), 100));
  const srcNote = document.createElement("div");
  srcNote.className = "notice-takeaway";
  srcNote.textContent = `${en ? "Source: " : "来源："}${deck.source || deck.name}${deck.description ? " · " + deck.description : ""}`;
  cLeft.appendChild(srcNote);
  frag1.appendChild(cLeft);

  const cRight = document.createElement("div");
  cRight.className = "viz-card";
  cRight.innerHTML = `<div class="viz-title">${en ? "Level Distribution" : "分级分布"} <span class="sub">${en ? `${recs.length.toLocaleString()} words` : `共 ${recs.length.toLocaleString()} 词`}</span></div>`;
  const lvlCnt = {};
  recs.forEach((r) => { lvlCnt[r.level] = (lvlCnt[r.level] || 0) + 1; });
  const lvls = deck.levels?.length ? deck.levels : Object.keys(lvlCnt).sort().map((v) => ({ value: v, label: v }));
  const maxL = Math.max(1, ...lvls.map((l) => lvlCnt[l.value] || 0));
  lvls.forEach((l) => {
    const v = lvlCnt[l.value] || 0;
    cRight.appendChild(makeBarRow(l.label, `${v.toLocaleString()} (${((v / recs.length) * 100).toFixed(1)}%)`, (v / maxL) * 100));
  });
  frag1.appendChild(cRight);
  tab1.replaceChildren(frag1);

  // Tab 2: US/UK
  const tab2 = document.getElementById("overviewTab2");
  const usUk = recs.filter((r) => r.is_us_uk);
  const tc = { spelling: 0, style: 0, semantic: 0, grammar: 0 };
  usUk.forEach((r) => { if (tc[r.us_uk_type] !== undefined) tc[r.us_uk_type]++; });
  const base = Math.max(1, usUk.length);
  const frag2 = document.createDocumentFragment();
  const t2 = document.createElement("div");
  t2.className = "viz-title";
  t2.innerHTML = `${en ? "US / UK Spelling & Grammar Layers" : "英美拼写与语法分层"} <span class="sub">${en ? `${usUk.length} words` : `共 ${usUk.length} 词`}</span>`;
  frag2.appendChild(t2);
  const wUnit = en ? "" : " 词";
  frag2.appendChild(makeBarRow(en ? "Pure Spelling (color / colour)" : "纯拼写变体（同义同词性）", `${tc.spelling}${wUnit}`, (tc.spelling / base) * 100));
  frag2.appendChild(makeBarRow(en ? "Style / Usage (toward / towards)" : "风格 / 习惯变体", `${tc.style}${wUnit}`, (tc.style / base) * 100));
  frag2.appendChild(makeBarRow(en ? "Semantic Split (check / cheque)" : "语义语境分化", `${tc.semantic}${wUnit}`, (tc.semantic / base) * 100));
  frag2.appendChild(makeBarRow(en ? "Grammar Split (practice / practise)" : "词性语法区分（n. / v.）", `${tc.grammar}${wUnit}`, (tc.grammar / base) * 100, "muted"));
  tab2.replaceChildren(frag2);

  // Tab 3: Symbols
  const tab3 = document.getElementById("overviewTab3");
  const syms = recs.filter((r) => r.has_symbol).map((r) => r.word);
  const hyphens = syms.filter((w) => w.includes("-"));
  const accents = syms.filter((w) => /[^\x00-\x7F]/.test(w));
  const apos = syms.filter((w) => w.includes("'"));
  const spaces = syms.filter((w) => w.includes(" "));
  const grid3 = document.createElement("div");
  grid3.className = "mini-kpi-grid";
  const sep = en ? ", " : "、";
  const noneTxt = en ? "None" : "无";
  [
    { n: `${hyphens.length}${wUnit}`, t: en ? "Hyphenated (-)" : "连字符 (-)", e: hyphens.slice(0, 5).join(sep) || noneTxt },
    { n: `${accents.length}${wUnit}`, t: en ? "Accented Letters" : "重音字母", e: accents.slice(0, 5).join(sep) || noneTxt },
    { n: `${apos.length}${wUnit}`, t: en ? "Apostrophe (')" : "撇号 (')", e: apos.slice(0, 5).join(sep) || noneTxt },
    { n: `${spaces.length}${wUnit}`, t: en ? "Space Phrases" : "空格短语", e: spaces.slice(0, 6).join(sep) || noneTxt },
  ].forEach((k) => {
    const b = document.createElement("div");
    b.className = "mini-kpi";
    b.innerHTML = `<div class="kpi-num">${k.n}</div><div class="kpi-name">${k.t}</div>`;
    const ex = document.createElement("div");
    ex.className = "kpi-ex";
    ex.textContent = k.e;
    b.appendChild(ex);
    grid3.appendChild(b);
  });
  tab3.replaceChildren(grid3);

  // Tab 4: POS (explicitly noting multi-label > 100%, RES-05)
  const posBox = document.getElementById("posChartContainer");
  const pc = { "n.": 0, "v.": 0, "adj.": 0, "adv.": 0, other: 0 };
  recs.forEach((r) => r.pos.forEach((p) => { if (pc[p] !== undefined) pc[p]++; }));
  const maxP = Math.max(1, ...Object.values(pc));
  const frag4 = document.createDocumentFragment();
  [
    ["n.", "名词 (n.)"], ["v.", "动词 (v.)"], ["adj.", "形容词 (adj.)"],
    ["adv.", "副词 (adv.)"], ["other", "其他 / 虚词 (other)"],
  ].forEach(([k, label]) => {
    frag4.appendChild(makeBarRow(label, `${pc[k].toLocaleString()} (${((pc[k] / recs.length) * 100).toFixed(1)}%)`, (pc[k] / maxP) * 100, k === "other" ? "muted" : ""));
  });
  posBox.replaceChildren(frag4);
}

// Overview tab switching
document.querySelectorAll(".overview-tab").forEach((tab) => {
  tab.onclick = () => {
    const idx = tab.dataset.ovPage;
    document.querySelectorAll(".overview-tab").forEach((t) => t.setAttribute("aria-selected", t.dataset.ovPage === idx ? "true" : "false"));
    document.querySelectorAll("[data-ov-panel]").forEach((p) => { p.hidden = p.dataset.ovPanel !== idx; });
  };
});

// ===== Presets (PRE-01 · Standard Decks vs Irregular Verbs Deck) =====
const STANDARD_PRESET_LIST = [
  { id: "exam_high", name: "考试高频词", sub: "高频实用核心词" },
  { id: "daily_50", name: "每日 50 词", sub: "随机抽样 50 词" },
  { id: "typing_drill", name: "短词拼写", sub: "4–8 字符 · 100 词" },
  { id: "affix_study", name: "词缀记忆", sub: "un-/re-/dis- · 可增删" },
];

const IRREGULAR_PRESET_LIST = [
  { id: "irr_c22", name: "新课标必背", sub: "2022 课标 108 词" },
  { id: "irr_abc", name: "易错 ABC 型", sub: "三形各异 · 高频优先" },
  { id: "irr_daily20", name: "每日 20 词", sub: "随机抽测 20 动词" },
  { id: "irr_table", name: "三态默写表", sub: "对照排版 · 直接复制" },
];

const PRESETS = {
  exam_high: {
    name: "考试高频词",
    apply() {
      const f = createDefaultFilter();
      if (state.library.id === "cet46") f.levels = ["CET-4"];
      f.freq = "PRACTICAL";
      state.filter = f;
      state.sample = createDefaultSample();
      state.format.sort = "freq_desc";
    },
  },
  daily_50: {
    name: "每日 50 词",
    apply() {
      state.filter = createDefaultFilter();
      state.sample = { ...createDefaultSample(), mode: "sample", count: 50, seed: Math.floor(Date.now() % 100000000) || 20261214 };
    },
  },
  typing_drill: {
    name: "短词拼写",
    apply() {
      const f = createDefaultFilter();
      f.minLen = "4";
      f.maxLen = "8";
      f.phrase = "WORD_ONLY";
      f.symbol = "exclude";
      state.filter = f;
      state.sample = { ...createDefaultSample(), mode: "sample", count: 100, seed: Math.floor(Date.now() % 100000000) || 20261214 };
      state.format.lowercase = true;
      state.format.separator = "space";
    },
  },
  affix_study: {
    name: "词缀记忆",
    apply() {
      const f = createDefaultFilter();
      f.affixes = ["^un.{2,}", "^re.{3,}", "^dis.{2,}"];
      state.filter = f;
      state.sample = createDefaultSample();
      state.format.sort = "freq_desc";
      const proSec = document.getElementById("proSection");
      if (proSec) {
        proSec.open = true;
        requestAnimationFrame(() => {
          proSec.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    },
  },
  irr_c22: {
    name: "新课标必背",
    apply() {
      const f = createDefaultFilter();
      f.inDecks = ["compulsory2022"];
      state.filter = f;
      state.sample = createDefaultSample();
      state.format.sort = "default";
    },
  },
  irr_abc: {
    name: "易错 ABC 型",
    apply() {
      const f = createDefaultFilter();
      f.levels = ["ABC"];
      state.filter = f;
      state.sample = createDefaultSample();
      state.format.sort = "freq_desc";
    },
  },
  irr_daily20: {
    name: "每日 20 词",
    apply() {
      state.filter = createDefaultFilter();
      state.sample = { ...createDefaultSample(), mode: "sample", count: 20, seed: Math.floor(Date.now() % 100000000) || 20261214 };
    },
  },
  irr_table: {
    name: "三态默写表",
    apply() {
      state.filter = createDefaultFilter();
      state.sample = createDefaultSample();
      state.format.irrParts = ["base", "past", "pp"];
      state.format.irrStyle = "table";
      state.format.separator = "newline";
      state.ui.previewMode = "text";
    },
  },
};

function renderPresetCardsForDeck(isIrrDeck) {
  const grid = document.querySelector(".preset-grid");
  if (!grid) return;
  const list = isIrrDeck ? IRREGULAR_PRESET_LIST : STANDARD_PRESET_LIST;
  grid.innerHTML = list.map((p) => {
    const nm = t(`preset_${p.id}_name`) || p.name;
    const sb = t(`preset_${p.id}_sub`) || p.sub;
    return `<button type="button" class="preset-btn" data-preset="${p.id}"><strong>${nm}</strong><span>${sb}</span></button>`;
  }).join("");
  bindPresetButtonHandlers();
  updatePresetStatusUI();
}

function updatePresetStatusUI() {
  const el = document.getElementById("presetStatus");
  document.querySelectorAll(".preset-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.preset === state.ui.activePreset);
  });
  if (el) el.hidden = true;
}

function markPresetCustomized() {
  if (state.ui.activePreset) {
    state.ui.activePreset = "";
    state.ui.activePresetName = "";
    updatePresetStatusUI();
  }
}

const confirmDialog = document.getElementById("confirmDialog");
let confirmResolver = null;

function resolveConfirm(val) {
  if (confirmDialog.open) confirmDialog.close();
  if (confirmResolver) {
    const fn = confirmResolver;
    confirmResolver = null;
    fn(val);
  }
}

function showConfirmDialog({ title = "确认操作", message = "", confirmText = "确认" }) {
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmMessage").textContent = message;
  document.getElementById("confirmOkBtn").textContent = confirmText;
  confirmDialog.showModal();
  document.getElementById("confirmOkBtn").focus();
  return new Promise((resolve) => {
    confirmResolver = resolve;
  });
}

document.getElementById("confirmOkBtn").onclick = () => resolveConfirm(true);
document.getElementById("confirmCancelBtn").onclick = () => resolveConfirm(false);
document.getElementById("confirmCloseBtn").onclick = () => resolveConfirm(false);
confirmDialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  resolveConfirm(false);
});
confirmDialog.addEventListener("click", (e) => {
  if (e.target === confirmDialog) resolveConfirm(false);
});

function bindPresetButtonHandlers() {
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.preset;
      const preset = PRESETS[id];
      if (!preset) return;

      // Clicking the already-active unmodified preset toggles it OFF cleanly (no dialog!)
      if (state.ui.activePreset === id) {
        resetAllFilters(true);
        const pName = t(`preset_${id}_name`) || preset.name;
        showStatus(isEn() ? `Cleared preset "${pName}"` : `已取消方案「${pName}」，恢复默认全量`, "info", { autoHideMs: 1800 });
        return;
      }

      // Only prompt confirmation when the user has manually configured/tweaked filters (not switching between pure presets)
      const pName = t(`preset_${id}_name`) || preset.name;
      if (hasNonDefaultFilters() && !state.ui.activePreset) {
        const ok = await showConfirmDialog({
          title: isEn() ? `Apply "${pName}"?` : `应用快捷方案「${pName}」`,
          message: t("presetOverwriteMsg", { name: pName }),
          confirmText: t("confirmOk"),
        });
        if (!ok) return;
      }

      preset.apply();
      state.ui.activePreset = id;
      state.ui.activePresetName = pName;
      updatePresetStatusUI();
      recomputeFilter();
      showStatus(t("presetAppliedMsg", { name: pName }), "success", { autoHideMs: 2200 });
    };
  });
}

bindPresetButtonHandlers();

// ===== Reset All Filters (FLT-07) =====
function resetAllFilters(silent = false) {
  state.filter = createDefaultFilter();
  state.sample = createDefaultSample();
  state.format = { ...state.format, sort: "default", lowercase: false, irrParts: ["base"], irrStyle: "expand" };
  state.ui.activePreset = "";
  state.ui.activePresetName = "";
  populateTopics("");
  updatePresetStatusUI();
  recomputeFilter();
  if (!silent) showStatus(t("resetDoneMsg"), "success", { autoHideMs: 2500 });
}

document.getElementById("resetFiltersBtn").onclick = () => resetAllFilters(false);
document.getElementById("sidebarResetBtn").onclick = () => resetAllFilters(false);

// ===== Deck Loading (Async Race Guard + Filter Migration, FLT-01 / QA-03) =====
function updateHeaderMeta(rawDeckMeta) {
  const deckMeta = tDeckMeta(rawDeckMeta);
  const shortName = deckMeta?.shortName || (isEn() ? "English Vocab" : "英语词库");
  const badgePrefix = deckMeta?.badge ? `${deckMeta.badge} · ` : "";
  document.getElementById("siteTitleText").textContent = isEn() ? `${shortName} · Vocab Filter` : `${shortName} 词汇筛选工作台`;
  const groupCrumb = document.getElementById("deckGroupCrumb");
  if (groupCrumb) groupCrumb.textContent = deckMeta?.group || (isEn() ? "Custom Deck" : "自定义词库");
  document.getElementById("deckBadge").textContent = isEn()
    ? `${badgePrefix}${state.library.records.length.toLocaleString()} words`
    : `${badgePrefix}${state.library.records.length.toLocaleString()} 词`;
  const mobTag = document.getElementById("mobileDeckTag");
  if (mobTag) mobTag.textContent = shortName;
  document.getElementById("footerSourceText").textContent = isEn()
    ? `English Vocab Filter ${APP_VERSION} · Source: ${deckMeta?.source || deckMeta?.name || "Custom"}`
    : `English Vocab Filter ${APP_VERSION} · 数据来源：${deckMeta?.source || deckMeta?.name || "自定义"} · 仅供学习与教学参考`;
}

function mountDeckData(rawData, deckMeta, isInitial = false) {
  if (!Array.isArray(rawData) || rawData.length === 0) {
    state.library.status = "error";
    showStatus("词库 JSON 格式无效或为空。", "error", { showUpload: true });
    renderKpis();
    renderExportControls();
    return;
  }

  state.library.meta = deckMeta;
  state.library.id = deckMeta.id;
  state.library.records = rawData.map((item, i) => normalizeWordRecord(item, i)).filter((w) => w.word);
  state.library.status = "ready";

  const isIrrDeck = Boolean(deckMeta.isIrregularDeck);
  if (!isIrrDeck) {
    state.format.irrParts = ["base"];
    state.format.irrStyle = "expand";
    state.filter.inDecks = [];
  } else {
    state.filter.pos = [];
    state.filter.topic = "ALL";
    state.filter.phrase = "ALL";
    state.filter.symbol = "keep";
    state.filter.spelling = "ALL";
    state.filter.affixes = [];
  }
  state.filter.irregular = [];

  const basicTitle = document.getElementById("basicSectionTitle");
  if (basicTitle) basicTitle.textContent = isIrrDeck ? t("filtersMergedTitle") : t("basicSection");
  const levelLbl = document.getElementById("levelFieldLabel");
  if (levelLbl) levelLbl.textContent = isIrrDeck ? t("irrPatternLabel") : t("levelLabel");
  const inDeckField = document.getElementById("inDeckField");
  if (inDeckField) inDeckField.hidden = !isIrrDeck;
  [
    "posField", "topicField", "phraseField", "symbolField", "spellingField",
    "advancedSection", "proSection", "typingSection",
    "advDivider", "proDivider", "typingDivider",
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.hidden = isIrrDeck;
  });

  state.ui.activePreset = "";
  state.ui.activePresetName = "";
  renderPresetCardsForDeck(isIrrDeck);

  // Relocate A–Z index into basicSection for the compact irregular verbs deck, or back to advancedSection
  const alphaField = document.getElementById("alphaField");
  const basicBody = document.querySelector("#basicSection > .section-body");
  const advBody = document.querySelector("#advancedSection > .section-body");
  if (alphaField && basicBody && advBody) {
    if (isIrrDeck) basicBody.appendChild(alphaField);
    else advBody.prepend(alphaField);
  }

  updateHeaderMeta(deckMeta);
  populateLevelsForDeck(deckMeta);
  populateTopics("");

  // Migrate compatible filters, drop invalid ones & notify (FLT-01)
  const migrated = migrateFiltersForDeck(state.filter, deckMeta, state.library.records);
  state.filter = migrated.filter;

  renderOverviewCharts();
  recomputeFilter();

  const localizedDeck = tDeckMeta(deckMeta);
  if (!isInitial && migrated.removed.length) {
    showStatus(
      isEn()
        ? `Switched to "${localizedDeck.name}" (cleared incompatible filters)`
        : `已切换至「${localizedDeck.name}」，自动移除不兼容条件：${migrated.removed.join("、")}`,
      "warn",
      { autoHideMs: 4500 }
    );
  } else if (!isInitial) {
    showStatus(
      isEn()
        ? `Switched to "${localizedDeck.name}" (${state.library.records.length.toLocaleString()} words)`
        : `已切换至「${localizedDeck.name}」（共 ${state.library.records.length.toLocaleString()} 词）`,
      "success",
      { autoHideMs: 2200 }
    );
  }
}

async function selectDeckById(deckId, isInitial = false) {
  const decks = state.library.manifest?.decks || [];
  const deckMeta = decks.find((d) => d.id === deckId) || decks[0];
  if (!deckMeta) return;

  const mySeq = ++state.library.loadSeq;
  document.getElementById("deckSelector").value = deckMeta.id;
  syncAllNotionSelects();

  try {
    const url = new URL(window.location.href);
    url.searchParams.set("deck", deckMeta.id);
    window.history.replaceState(null, "", url.toString());
  } catch {}

  if (state.library.cache.has(deckMeta.id)) {
    mountDeckData(state.library.cache.get(deckMeta.id), deckMeta, isInitial);
    return;
  }

  state.library.status = "loading";
  renderKpis();
  renderExportControls();
  renderPreview();
  showStatus(`正在读取词库「${deckMeta.name}」…`, "info");

  try {
    const sep = deckMeta.file.includes("?") ? "&" : "?";
    const res = await fetch(`${deckMeta.file}${sep}v=${DATA_VERSION}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Stale async response guard (QA-03)
    if (mySeq !== state.library.loadSeq) return;
    state.library.cache.set(deckMeta.id, data);
    showStatus("");
    mountDeckData(data, deckMeta, isInitial);
  } catch (err) {
    if (mySeq !== state.library.loadSeq) return;
    state.library.status = "error";
    renderKpis();
    renderExportControls();
    showStatus(`无法加载词库「${deckMeta.name}」（${err.message}），已保留当前筛选条件。`, "error", { showRetry: true, showUpload: true });
  }
}

retryLoadBtn.onclick = () => {
  if (state.library.manifest) selectDeckById(document.getElementById("deckSelector").value);
  else initApp();
};

document.getElementById("deckSelector").addEventListener("change", (e) => {
  selectDeckById(e.target.value, false);
});

document.getElementById("fileInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      mountDeckData(parsed, {
        id: "custom",
        name: file.name,
        shortName: "本地词库",
        badge: "本地导入",
        source: file.name,
        hasHeadwordFlag: false,
        levels: [],
      }, false);
    } catch (err) {
      showStatus(`解析 JSON 失败：${err.message}`, "error", { showUpload: true });
    }
  };
  reader.readAsText(file);
});

// ===== Wire Filter & Export Inputs =====
document.getElementById("topicFilter").addEventListener("change", (e) => {
  state.filter.topic = e.target.value;
  markPresetCustomized();
  onFilterChanged();
});

[
  ["#freqFilterGroup .freq-pill", "freq", "freq", "ALL"],
  ["#headwordFilterGroup button", "headword", "headword", "ALL"],
  ["#phraseFilterGroup button", "phrase", "phrase", "ALL"],
  ["#symbolFilterGroup button", "symbol", "symbol", "keep"],
  ["#spellingFilterGroup .spelling-pill", "spelling", "spelling", "ALL"],
].forEach(([sel, dataKey, stateKey, defaultVal]) => {
  document.querySelectorAll(sel).forEach((btn) => {
    btn.onclick = () => {
      const clicked = btn.dataset[dataKey];
      const isCurrentlyActive = state.filter[stateKey] === clicked
        || (stateKey === "freq" && clicked === "PRACTICAL" && (state.filter.freq === "core" || state.filter.freq === "common"))
        || (stateKey === "spelling" && clicked === "US_UK" && state.filter.spelling.startsWith("US_UK_"));
      state.filter[stateKey] = isCurrentlyActive ? defaultVal : clicked;
      markPresetCustomized();
      onFilterChanged();
    };
  });
});

document.querySelectorAll("#inDeckFilterGroup .indeck-pill").forEach((btn) => {
  btn.onclick = () => {
    const id = btn.dataset.indeck;
    if (!Array.isArray(state.filter.inDecks)) state.filter.inDecks = [];
    const idx = state.filter.inDecks.indexOf(id);
    if (idx >= 0) state.filter.inDecks.splice(idx, 1);
    else state.filter.inDecks.push(id);
    markPresetCustomized();
    onFilterChanged();
  };
});

document.querySelectorAll("#irrFormControl button[data-irr-part]").forEach((btn) => {
  btn.onclick = () => {
    const part = btn.dataset.irrPart;
    const cur = Array.isArray(state.format.irrParts) && state.format.irrParts.length ? [...state.format.irrParts] : ["base"];
    const idx = cur.indexOf(part);
    if (idx >= 0) {
      if (cur.length === 1) return; // keep at least 1 form selected
      cur.splice(idx, 1);
    } else {
      cur.push(part);
    }
    const order = ["base", "past", "pp"];
    cur.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    state.format.irrParts = cur;
    if (cur.length <= 1) state.format.irrStyle = "expand";
    recomputeFormatOnly();
  };
});

document.getElementById("irrTableToggle").addEventListener("change", (e) => {
  state.format.irrStyle = e.target.checked ? "table" : "expand";
  if (e.target.checked && state.format.separator === "space") {
    state.format.separator = "newline";
  }
  recomputeFormatOnly();
});

document.querySelectorAll("#irrFormControl button[data-irr-variant]").forEach((btn) => {
  btn.onclick = () => {
    state.format.irrVariant = btn.dataset.irrVariant;
    recomputeFormatOnly();
  };
});

["minLen", "maxLen"].forEach((id) => {
  document.getElementById(id).addEventListener("input", (e) => {
    state.filter[id] = e.target.value.trim();
    markPresetCustomized();
    onFilterChanged();
  });
});

// Keyword with 150ms debounce + explicit literal/regex toggle (FLT-05)
document.getElementById("searchFilter").addEventListener("input", (e) => {
  const val = e.target.value;
  clearTimeout(kwDebounceTimer);
  kwDebounceTimer = setTimeout(() => {
    state.filter.keyword = val;
    markPresetCustomized();
    onFilterChanged();
  }, 150);
});

document.getElementById("modeLiteralBtn").onclick = () => {
  if (!state.filter.regexMode) return;
  state.filter.regexMode = false;
  markPresetCustomized();
  onFilterChanged();
};

document.getElementById("modeRegexBtn").onclick = () => {
  if (state.filter.regexMode) return;
  state.filter.regexMode = true;
  markPresetCustomized();
  onFilterChanged();
};

// Export mode, count, group pagination, resample, display shuffle
document.getElementById("exportMode").addEventListener("change", (e) => {
  state.sample.mode = e.target.value;
  state.sample.groupIndex = 1;
  state.sample.shuffleSeed = 0;
  markPresetCustomized();
  recomputeSampleAndFormat();
});

document.getElementById("batchSize").addEventListener("input", (e) => {
  state.sample.count = parseInt(e.target.value, 10);
  state.sample.groupIndex = 1;
  state.sample.shuffleSeed = 0;
  markPresetCustomized();
  recomputeSampleAndFormat();
});

document.getElementById("prevBatchBtn").onclick = () => {
  if (state.sample.groupIndex > 1) {
    state.sample.groupIndex--;
    state.sample.shuffleSeed = 0;
    recomputeSampleAndFormat();
  }
};

document.getElementById("nextBatchBtn").onclick = () => {
  if (state.sample.groupIndex < state.derived.totalGroups) {
    state.sample.groupIndex++;
    state.sample.shuffleSeed = 0;
    recomputeSampleAndFormat();
  }
};

document.getElementById("resampleBtn").onclick = () => {
  state.sample.seed = Math.floor(Math.random() * 89999999 + 10000000);
  state.sample.shuffleSeed = 0;
  recomputeSampleAndFormat();
};

document.getElementById("shuffleBtn").onclick = () => {
  state.sample.shuffleSeed = Math.floor(Math.random() * 89999999 + 10000000);
  recomputeFormatOnly();
};

// Format controls NEVER re-sample (EXP-04 / QA-05)
document.getElementById("sortOrder").addEventListener("change", (e) => {
  state.format.sort = e.target.value;
  state.sample.shuffleSeed = 0;
  recomputeFormatOnly();
});

document.getElementById("sepSpaceBtn").onclick = () => {
  if (state.format.separator === "space") return;
  state.format.separator = "space";
  recomputeFormatOnly();
};

document.getElementById("sepNewlineBtn").onclick = () => {
  if (state.format.separator === "newline") return;
  state.format.separator = "newline";
  recomputeFormatOnly();
};

document.getElementById("lowercaseToggle").addEventListener("change", (e) => {
  state.format.lowercase = e.target.checked;
  recomputeFormatOnly();
});

// Preview view tabs & pagination
document.querySelectorAll(".view-btn").forEach((btn) => {
  btn.onclick = () => {
    state.ui.previewMode = btn.dataset.preview;
    syncControlsFromState();
    renderPreview();
    persistState();
  };
});

document.getElementById("prevPageBtn").onclick = () => {
  if (state.ui.previewPage > 1) {
    state.ui.previewPage--;
    renderPreview();
  }
};

document.getElementById("nextPageBtn").onclick = () => {
  state.ui.previewPage++;
  renderPreview();
};

// Page jump input & keyboard shortcuts (← / → page turn, / quick search)
const pageJumpInput = document.getElementById("pageJumpInput");
if (pageJumpInput) {
  const commitPageJump = () => {
    const raw = parseInt(pageJumpInput.value, 10);
    if (!Number.isFinite(raw)) {
      pageJumpInput.value = "";
      return;
    }
    const maxP = parseInt(pageJumpInput.max, 10) || 1;
    const clamped = Math.max(1, Math.min(maxP, raw));
    pageJumpInput.value = "";
    if (clamped !== state.ui.previewPage) {
      state.ui.previewPage = clamped;
      renderPreview();
    }
  };
  pageJumpInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitPageJump();
      pageJumpInput.blur();
    }
  });
  pageJumpInput.addEventListener("change", commitPageJump);
}

document.getElementById("previewContent").addEventListener("click", async (e) => {
  const sortBtn = e.target.closest(".th-sort-btn");
  if (sortBtn) {
    const col = sortBtn.dataset.sortCol;
    if (col === "len") {
      state.format.sort = state.format.sort === "len_asc"
        ? "len_desc"
        : (state.format.sort === "len_desc" ? "default" : "len_asc");
    } else if (col === "freq") {
      state.format.sort = state.format.sort === "freq_desc"
        ? "freq_asc"
        : (state.format.sort === "freq_asc" ? "default" : "freq_desc");
    }
    markPresetCustomized();
    syncControlsFromState();
    onSampleOrFormatChanged();
    return;
  }

  const copyTarget = e.target.closest("[data-copy-word]");
  if (copyTarget) {
    const word = copyTarget.dataset.copyWord;
    if (!word || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(word);
      copyTarget.classList.add("is-copied");
      setTimeout(() => copyTarget.classList.remove("is-copied"), 1100);
      showStatus(t("copiedSingleMsg", { word }), "success", { autoHideMs: 1400 });
    } catch {
      showStatus("复制失败（浏览器限制剪贴板权限）", "error", { autoHideMs: 2400 });
    }
  }
});

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector("dialog[open]")) return;
  const tag = (document.activeElement?.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable) return;

  if (e.key === "/") {
    e.preventDefault();
    const basicSec = document.getElementById("basicSection");
    if (basicSec && !basicSec.open) basicSec.open = true;
    const sf = document.getElementById("searchFilter");
    if (sf) {
      sf.focus();
      sf.select();
    }
    return;
  }

  if (state.ui.previewMode !== "text" && state.library.status === "ready") {
    const pager = document.getElementById("previewPager");
    if (pager && !pager.hidden) {
      if (e.key === "ArrowLeft" && !document.getElementById("prevPageBtn").disabled) {
        e.preventDefault();
        state.ui.previewPage--;
        renderPreview();
      } else if (e.key === "ArrowRight" && !document.getElementById("nextPageBtn").disabled) {
        e.preventDefault();
        state.ui.previewPage++;
        renderPreview();
      }
    }
  }
});

// ===== Copy & Download (EXP-05 / QA-10) =====
const COPIED_CHECK_PATHS = '<polyline points="20 6 9 17 4 12"/>';
const buttonFlashTimers = new WeakMap();

function flashButtonCopied(btn, copiedText = t("copiedBtn"), durationMs = 1800) {
  if (!btn) return;
  const prevTimer = buttonFlashTimers.get(btn);
  if (prevTimer) clearTimeout(prevTimer);

  const svg = btn.querySelector("svg");
  const span = btn.querySelector("span");
  if (!btn.dataset.origIcon && svg) btn.dataset.origIcon = svg.innerHTML;
  if (!btn.dataset.origLabel && span) btn.dataset.origLabel = span.textContent;

  const origWidth = btn.getBoundingClientRect().width;
  if (origWidth > 0) btn.style.minWidth = `${Math.ceil(origWidth)}px`;
  btn.classList.add("is-copied");
  if (svg) svg.innerHTML = COPIED_CHECK_PATHS;
  if (span) span.textContent = copiedText;

  const timer = setTimeout(() => {
    btn.classList.remove("is-copied");
    btn.style.minWidth = "";
    if (svg && btn.dataset.origIcon) svg.innerHTML = btn.dataset.origIcon;
    if (span) {
      if (btn.id === "copyBtn") {
        const cnt = state.derived.ordered.length;
        span.textContent = cnt > 0 ? `${t("copyBtn")} (${cnt.toLocaleString()})` : t("copyBtn");
      } else if (btn.dataset.origLabel) {
        span.textContent = btn.dataset.origLabel;
      }
    }
    delete btn.dataset.origIcon;
    delete btn.dataset.origLabel;
    buttonFlashTimers.delete(btn);
  }, durationMs);
  buttonFlashTimers.set(btn, timer);
}

async function handleCopy(e) {
  if (!state.derived.valid || !state.derived.serialized) return;
  const triggerBtn = e?.currentTarget || document.getElementById("copyBtn");
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      throw new Error("当前环境不支持剪贴板 API");
    }
    await navigator.clipboard.writeText(state.derived.serialized);
    flashButtonCopied(triggerBtn, "已复制", 1800);
    const phraseCnt = state.format.separator === "space"
      ? state.derived.ordered.filter((w) => w.word.includes(" ")).length
      : 0;
    if (phraseCnt > 0) {
      showStatus(`已复制（含 ${phraseCnt} 个空格短语，如需避免拆词可在「复制预览」切换行）`, "warn", { autoHideMs: 3600 });
    }
  } catch {
    // Strictly do NOT claim success on failure; switch to plain-text view for manual copy (QA-10)
    state.ui.previewMode = "text";
    syncControlsFromState();
    renderPreview();
    const ta = document.getElementById("plainExportTextarea");
    if (ta) {
      ta.focus();
      ta.select();
    }
    showStatus("复制失败（浏览器拒绝剪贴板权限），已切换至纯文本并选中，请按 Ctrl+C / Cmd+C 手动复制。", "error");
  }
}

function buildExportFilename(ext) {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const deckSlug = state.library.id || "vocab";
  const count = state.derived.ordered.length;
  return `vocab-${deckSlug}-${count}w-${ymd}.${ext}`;
}

function handleDownload() {
  if (!state.derived.valid || !state.derived.serialized) return;
  const filename = buildExportFilename("txt");
  const blob = new Blob([state.derived.serialized], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus(t("downloadedTxtMsg", { name: filename, n: state.derived.ordered.length.toLocaleString() }), "success", { autoHideMs: 2500 });
}

function csvCell(val) {
  const s = String(val ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const FREQ_CSV_LABELS = { core: "核心高频", common: "日常常用", medium: "中频", rare: "相对低频" };

function handleDownloadCsv() {
  if (!state.derived.valid || !state.derived.ordered.length) return;
  const words = state.derived.ordered;
  const header = ["序号", "词条", "词性", "长度", "级别", "日常频次", "Zipf", "短语", "特殊符号", "英美标注", "不规则变形", "变形规律"];
  const lines = [header.map(csvCell).join(",")];
  words.forEach((w, idx) => {
    const wordText = state.format.lowercase ? w.word.toLowerCase() : w.word;
    const usUkNote = w.is_us_uk
      ? ([w.us_uk_pair, w.us_uk_note].filter(Boolean).join(" · ") || (w.us_uk_type === "grammar" ? "语法差异" : "英美拼写"))
      : "";
    const irrForms = w.is_irregular ? `${w.irr_past} / ${w.irr_pp}` : "";
    lines.push([
      idx + 1,
      wordText,
      (w.pos || []).join("/"),
      w.length,
      w.level || "",
      FREQ_CSV_LABELS[w.freq_tier] || "",
      w.zipf !== null && w.zipf !== undefined ? w.zipf.toFixed(2) : "",
      w.is_phrase ? "是" : "",
      w.has_symbol ? "是" : "",
      usUkNote,
      irrForms,
      w.is_irregular ? w.irr_pattern : "",
    ].map(csvCell).join(","));
  });
  const filename = buildExportFilename("csv");
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus(t("downloadedCsvMsg", { name: filename, n: words.length.toLocaleString() }), "success", { autoHideMs: 2600 });
}

document.getElementById("copyBtn").onclick = handleCopy;
document.getElementById("mobileCopyBtn").onclick = handleCopy;
document.getElementById("downloadBtn").onclick = handleDownload;
const downloadCsvBtn = document.getElementById("downloadCsvBtn");
if (downloadCsvBtn) downloadCsvBtn.onclick = handleDownloadCsv;
document.getElementById("mobileDownloadBtn").onclick = handleDownload;

// ===== Share Link & Custom Schemes Manager (P2 SAV-02) =====
document.getElementById("shareLinkBtn").onclick = async (e) => {
  const btn = e.currentTarget;
  const qs = encodeShareParams(state.library.id, state.filter, state.sample, state.format, APP_VERSION);
  const shareUrl = `${window.location.origin}${window.location.pathname}?${qs}`;
  try {
    await navigator.clipboard.writeText(shareUrl);
    flashButtonCopied(btn, isEn() ? "Link Copied" : "已复制链接", 1800);
  } catch {
    window.prompt(isEn() ? "Copy shareable link:" : "请复制下方分享链接：", shareUrl);
  }
};

function loadSavedSchemes() {
  try {
    const arr = JSON.parse(safeGetLS(SCHEMES_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveSchemesList(arr) {
  safeSetLS(SCHEMES_KEY, JSON.stringify(arr));
}

const schemesDialog = document.getElementById("schemesDialog");
let confirmingDeleteIdx = -1;
const TRASH_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';

function renderSavedSchemes() {
  const en = isEn();
  const box = document.getElementById("savedSchemesList");
  const list = loadSavedSchemes();
  if (!list.length) {
    confirmingDeleteIdx = -1;
    box.innerHTML = `<div class="kpi-sub">${en ? "No saved schemes yet. Name and save your current setup above." : "暂无已保存方案，可在上方输入名称保存当前配置。"}</div>`;
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach((sc, idx) => {
    const row = document.createElement("div");
    row.className = "scheme-item";
    const meta = document.createElement("div");
    meta.className = "scheme-item-meta";
    const title = document.createElement("strong");
    title.textContent = sc.name;
    const sub = document.createElement("span");
    sub.textContent = en
      ? `Deck: ${sc.deckId || "current"} · Saved ${sc.savedAt || ""}`
      : `词库: ${sc.deckId || "当前"} · 保存于 ${sc.savedAt || ""}`;
    meta.append(title, sub);

    const actions = document.createElement("div");
    actions.className = "scheme-item-actions";

    if (confirmingDeleteIdx === idx) {
      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-sm btn-danger-solid";
      confirmBtn.textContent = en ? "Confirm" : "确认删除";
      confirmBtn.onclick = () => {
        const next = loadSavedSchemes().filter((_, i) => i !== idx);
        confirmingDeleteIdx = -1;
        saveSchemesList(next);
        renderSavedSchemes();
      };

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-sm";
      cancelBtn.textContent = en ? "Cancel" : "取消";
      cancelBtn.onclick = () => {
        confirmingDeleteIdx = -1;
        renderSavedSchemes();
      };
      actions.append(confirmBtn, cancelBtn);
    } else {
      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "btn btn-sm";
      applyBtn.textContent = en ? "Load" : "加载";
      applyBtn.onclick = async () => {
        confirmingDeleteIdx = -1;
        state.filter = { ...createDefaultFilter(), ...(sc.filter || {}) };
        state.sample = { ...createDefaultSample(), ...(sc.sample || {}) };
        state.format = { ...createDefaultFormat(), ...(sc.format || {}) };
        schemesDialog.close();
        if (sc.deckId && sc.deckId !== state.library.id) {
          await selectDeckById(sc.deckId, false);
        } else {
          recomputeFilter();
        }
        showStatus(en ? `Loaded scheme "${sc.name}"` : `已加载方案「${sc.name}」`, "success", { autoHideMs: 2500 });
      };

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger-borderless";
      delBtn.innerHTML = `${TRASH_SVG}<span>${en ? "Delete" : "删除"}</span>`;
      delBtn.onclick = () => {
        confirmingDeleteIdx = idx;
        renderSavedSchemes();
      };
      actions.append(applyBtn, delBtn);
    }

    row.append(meta, actions);
    frag.appendChild(row);
  });
  box.replaceChildren(frag);
}

document.getElementById("schemesOpenBtn").onclick = () => {
  confirmingDeleteIdx = -1;
  renderSavedSchemes();
  schemesDialog.showModal();
};
document.getElementById("schemesCloseBtn").onclick = () => schemesDialog.close();
schemesDialog.addEventListener("click", (e) => { if (e.target === schemesDialog) schemesDialog.close(); });

document.getElementById("newSchemeName").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("saveSchemeBtn").click();
  }
});

const overviewBoxEl = document.getElementById("overviewBox");
if (overviewBoxEl) {
  overviewBoxEl.addEventListener("toggle", () => {
    if (overviewBoxEl.open) {
      requestAnimationFrame(() => {
        overviewBoxEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  });
}

document.getElementById("saveSchemeBtn").onclick = () => {
  const input = document.getElementById("newSchemeName");
  const name = input.value.trim();
  if (!name) {
    input.focus();
    return;
  }
  const list = loadSavedSchemes().filter((s) => s.name !== name);
  list.unshift({
    schemaVersion: SCHEMA_VERSION,
    name,
    deckId: state.library.id,
    filter: state.filter,
    sample: state.sample,
    format: state.format,
    savedAt: new Date().toLocaleDateString("zh-CN"),
  });
  saveSchemesList(list.slice(0, 30));
  input.value = "";
  renderSavedSchemes();
};

document.getElementById("exportSchemeJsonBtn").onclick = () => {
  const data = {
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION,
    deckId: state.library.id,
    filter: state.filter,
    sample: state.sample,
    format: state.format,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vocab-scheme-${state.library.id || "config"}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

document.getElementById("schemeImportInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!parsed || typeof parsed !== "object" || !parsed.filter) {
        throw new Error("缺少有效配置字段");
      }
      state.filter = { ...createDefaultFilter(), ...parsed.filter };
      state.sample = { ...createDefaultSample(), ...(parsed.sample || {}) };
      state.format = { ...createDefaultFormat(), ...(parsed.format || {}) };
      schemesDialog.close();
      if (parsed.deckId && parsed.deckId !== state.library.id) {
        await selectDeckById(parsed.deckId, false);
      } else {
        recomputeFilter();
      }
      showStatus("已导入配置 JSON", "success", { autoHideMs: 2500 });
    } catch (err) {
      showStatus(`导入配置失败：${err.message}`, "error");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// ===== Help & Feedback Dialogs =====
const helpDialog = document.getElementById("helpDialog");
document.getElementById("helpOpenBtn").onclick = () => helpDialog.showModal();
const mobileHelpBtn = document.getElementById("mobileHelpBtn");
if (mobileHelpBtn) mobileHelpBtn.onclick = () => helpDialog.showModal();
document.getElementById("helpCloseBtn").onclick = () => helpDialog.close();
document.getElementById("helpCloseFootBtn").onclick = () => helpDialog.close();
helpDialog.addEventListener("click", (e) => { if (e.target === helpDialog) helpDialog.close(); });

const feedbackDialog = document.getElementById("feedbackDialog");
function buildFeedbackPayload() {
  const en = isEn();
  const catSel = document.getElementById("fbCategory");
  const cat = en ? (catSel.options[catSel.selectedIndex]?.textContent || catSel.value) : catSel.value;
  const word = document.getElementById("fbWord").value.trim();
  const detail = document.getElementById("fbDetail").value.trim();
  const deckName = tDeckMeta(state.library.meta)?.name || (en ? "Custom" : "自定义");
  const title = `[${cat}] ${word ? word + " - " : ""}${(detail || (en ? "Feedback" : "问题反馈")).slice(0, 40)}`;
  const ctx = en
    ? [
        `- Version: ${APP_VERSION} (Deck: ${deckName} / N=${state.derived.pool.length})`,
        `- Level / POS: ${state.filter.levels.join(",") || "ALL"} / ${state.filter.pos.join(",") || "ALL"}`,
        `- Freq / Topic: ${state.filter.freq} / ${state.filter.topic}`,
        `- Form / Symbol / US-UK: ${state.filter.phrase} / ${state.filter.symbol} / ${state.filter.spelling}`,
        `- Matched M / Exported E: ${state.derived.matched.length} / ${state.derived.ordered.length}`,
      ].join("\n")
    : [
        `- 版本：${APP_VERSION}（词库：${deckName} / N=${state.derived.pool.length}）`,
        `- 级别 / 词性：${state.filter.levels.join(",") || "ALL"} / ${state.filter.pos.join(",") || "ALL"}`,
        `- 频次 / 主题：${state.filter.freq} / ${state.filter.topic}`,
        `- 形态 / 符号 / 英美：${state.filter.phrase} / ${state.filter.symbol} / ${state.filter.spelling}`,
        `- 命中 M / 导出 E：${state.derived.matched.length} / ${state.derived.ordered.length}`,
      ].join("\n");
  const body = en
    ? [
        `### Category\n${cat}`,
        word ? `### Related Word\n\`${word}\`` : "",
        `### Details\n${detail || "(Please add details)"}`,
        `### Filter Context\n${ctx}`,
      ].filter(Boolean).join("\n\n")
    : [
        `### 反馈类型\n${cat}`,
        word ? `### 相关单词\n\`${word}\`` : "",
        `### 详细说明\n${detail || "（请补充具体描述）"}`,
        `### 自动附带的筛选上下文\n${ctx}`,
      ].filter(Boolean).join("\n\n");
  return { title, body, ctx };
}

document.getElementById("feedbackOpenBtn").onclick = () => {
  const { ctx } = buildFeedbackPayload();
  document.getElementById("fbContextPreview").textContent = isEn()
    ? `Context included automatically:\n${ctx}`
    : `提交时将附带以下上下文：\n${ctx}`;
  feedbackDialog.showModal();
};
document.getElementById("feedbackCloseBtn").onclick = () => feedbackDialog.close();
feedbackDialog.addEventListener("click", (e) => { if (e.target === feedbackDialog) feedbackDialog.close(); });

document.getElementById("fbCopyBtn").onclick = async (e) => {
  const btn = e.currentTarget;
  const { title, body } = buildFeedbackPayload();
  try {
    await navigator.clipboard.writeText(`${title}\n\n${body}`);
    flashButtonCopied(btn, "已复制", 1800);
  } catch {
    showStatus("复制失败，请手动复制", "error");
  }
};

document.getElementById("fbSubmitGithubBtn").onclick = () => {
  const { title, body } = buildFeedbackPayload();
  const url = `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  window.open(url, "_blank", "noopener,noreferrer");
  feedbackDialog.close();
};

// ===== Notion Custom Select Dropdown Enhancer =====
const CHEVRON_SVG = '<svg class="icon notion-select-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK_SVG = '<svg class="icon notion-select-check" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const notionSelectRegistry = [];
let activeNotionMenu = null;

function closeActiveNotionMenu(returnFocus = false) {
  if (!activeNotionMenu) return;
  const { trigger, menu } = activeNotionMenu;
  menu.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  activeNotionMenu = null;
  if (returnFocus) trigger.focus();
}

function positionNotionMenu(trigger, menu) {
  const rect = trigger.getBoundingClientRect();
  const minW = Math.max(rect.width, 180);
  const maxW = Math.min(Math.max(minW, 300), window.innerWidth - 24);
  menu.style.minWidth = `${minW}px`;
  menu.style.maxWidth = `${maxW}px`;
  menu.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - minW - 12))}px`;

  const spaceBelow = window.innerHeight - rect.bottom - 14;
  const spaceAbove = rect.top - 14;
  const naturalH = menu.scrollHeight || 260;
  const openBelow = spaceBelow >= naturalH || spaceBelow >= spaceAbove;
  const availH = Math.max(180, Math.min(480, Math.floor(openBelow ? spaceBelow : spaceAbove)));
  menu.style.maxHeight = `${availH}px`;

  if (openBelow) {
    menu.style.top = `${rect.bottom + 4}px`;
    menu.style.bottom = "auto";
  } else {
    menu.style.top = "auto";
    menu.style.bottom = `${window.innerHeight - rect.top + 4}px`;
  }
}

function parseNotionOptionText(rawText) {
  const trimmed = String(rawText || "").trim();
  const isSub = trimmed.startsWith("↳");
  const clean = isSub ? trimmed.replace(/^↳\s*/, "") : trimmed;
  const m = clean.match(/^(.+?)（([^（）]+)）$/);
  if (m) {
    return { isSub, clean, label: m[1].trim(), meta: m[2].trim() };
  }
  return { isSub, clean, label: clean, meta: "" };
}

function syncNotionSelect(entry) {
  const { select, valueEl, menu } = entry;
  const opt = select.options[select.selectedIndex];
  valueEl.textContent = opt ? parseNotionOptionText(opt.textContent).clean : "";
  if (!menu.hidden) {
    renderNotionMenuOptions(entry);
  }
}

function syncAllNotionSelects() {
  for (const entry of notionSelectRegistry) syncNotionSelect(entry);
}

function renderNotionMenuOptions(entry) {
  const { select, menu } = entry;
  const frag = document.createDocumentFragment();
  let lastGroup = null;
  Array.from(select.options).forEach((opt, idx) => {
    const parentGroup = opt.parentElement && opt.parentElement.tagName === "OPTGROUP"
      ? opt.parentElement.label
      : null;
    if (parentGroup && parentGroup !== lastGroup) {
      lastGroup = parentGroup;
      const gEl = document.createElement("div");
      gEl.className = "notion-select-group-label";
      gEl.textContent = parentGroup;
      frag.appendChild(gEl);
    }
    const parsed = parseNotionOptionText(opt.textContent);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "notion-select-option"
      + (parsed.isSub ? " is-sub-option" : "")
      + (idx === select.selectedIndex ? " is-selected" : "");
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", idx === select.selectedIndex ? "true" : "false");
    btn.dataset.optIndex = String(idx);

    const left = document.createElement("span");
    left.className = "notion-option-left";
    if (parsed.isSub) {
      const guide = document.createElement("span");
      guide.className = "notion-tree-guide";
      guide.setAttribute("aria-hidden", "true");
      left.appendChild(guide);
    }

    const span = document.createElement("span");
    span.className = "notion-select-option-text";
    span.textContent = parsed.label;
    left.appendChild(span);

    if (parsed.meta) {
      const meta = document.createElement("span");
      meta.className = "notion-option-meta";
      meta.textContent = parsed.meta;
      left.appendChild(meta);
    }

    btn.appendChild(left);
    if (idx === select.selectedIndex) {
      btn.insertAdjacentHTML("beforeend", CHECK_SVG);
    }

    btn.onclick = (e) => {
      e.stopPropagation();
      if (select.selectedIndex !== idx) {
        select.selectedIndex = idx;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      syncNotionSelect(entry);
      closeActiveNotionMenu(true);
    };
    frag.appendChild(btn);
  });
  menu.replaceChildren(frag);
}

function enhanceNotionSelect(select) {
  if (!select || select.dataset.notionEnhanced === "1") return;
  select.dataset.notionEnhanced = "1";

  const wrap = document.createElement("div");
  wrap.className = "notion-select-wrap";
  select.parentNode.insertBefore(wrap, select);
  wrap.appendChild(select);
  select.classList.add("notion-native-select");
  select.tabIndex = -1;

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "notion-select-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  if (select.getAttribute("aria-label")) {
    trigger.setAttribute("aria-label", select.getAttribute("aria-label"));
  }

  const valueEl = document.createElement("span");
  valueEl.className = "notion-select-value";
  trigger.appendChild(valueEl);
  trigger.insertAdjacentHTML("beforeend", CHEVRON_SVG);
  wrap.appendChild(trigger);

  const menuHost = select.closest("dialog") || document.body;
  const menu = document.createElement("div");
  menu.className = "notion-select-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;
  menuHost.appendChild(menu);

  const entry = { select, trigger, valueEl, menu };
  notionSelectRegistry.push(entry);

  trigger.onclick = (e) => {
    e.stopPropagation();
    if (activeNotionMenu === entry) {
      closeActiveNotionMenu(false);
      return;
    }
    closeActiveNotionMenu(false);
    renderNotionMenuOptions(entry);
    menu.hidden = false;
    positionNotionMenu(trigger, menu);
    trigger.setAttribute("aria-expanded", "true");
    activeNotionMenu = entry;
    const selOpt = menu.querySelector(".is-selected");
    if (selOpt) selOpt.scrollIntoView({ block: "nearest" });
  };

  trigger.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      trigger.click();
      const first = menu.querySelector(".is-selected") || menu.querySelector(".notion-select-option");
      if (first) first.focus();
    }
  };

  menu.onkeydown = (e) => {
    const opts = Array.from(menu.querySelectorAll(".notion-select-option"));
    const cur = opts.indexOf(document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      closeActiveNotionMenu(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      opts[(cur + 1) % opts.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      opts[(cur - 1 + opts.length) % opts.length]?.focus();
    }
  };

  select.addEventListener("change", () => syncNotionSelect(entry));
  const mo = new MutationObserver(() => syncNotionSelect(entry));
  mo.observe(select, { childList: true, subtree: true, characterData: true });
  syncNotionSelect(entry);
}

function initNotionSelects() {
  document.querySelectorAll("select").forEach(enhanceNotionSelect);
  document.addEventListener("click", (e) => {
    if (activeNotionMenu && !activeNotionMenu.menu.contains(e.target) && !activeNotionMenu.trigger.contains(e.target)) {
      closeActiveNotionMenu(false);
    }
  });
  let previewResizeTimer = null;
  window.addEventListener("resize", () => {
    closeActiveNotionMenu(false);
    clearTimeout(previewResizeTimer);
    previewResizeTimer = setTimeout(() => {
      const prevH = lastComputedStageH;
      const nextH = syncPreviewStageMetrics();
      if (state.library.status === "ready" && (Math.abs(nextH - prevH) >= 4 || state.ui.previewMode === "grid")) {
        renderPreview();
      }
    }, 100);
  });
  window.addEventListener("scroll", (e) => {
    if (activeNotionMenu && e.target !== activeNotionMenu.menu) {
      closeActiveNotionMenu(false);
    }
  }, true);
}

function initSidebarSectionPersistence() {
  const ids = ["presetSection", "basicSection", "advancedSection", "proSection", "typingSection"];
  let savedMap = {};
  try {
    savedMap = JSON.parse(safeGetLS(SECTIONS_KEY) || "{}") || {};
  } catch {
    savedMap = {};
  }
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (typeof savedMap[id] === "boolean") {
      el.open = savedMap[id];
    }
    el.addEventListener("toggle", () => {
      savedMap[id] = el.open;
      safeSetLS(SECTIONS_KEY, JSON.stringify(savedMap));
    });
  });
}

function initSmoothDetailsAccordions() {
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || typeof Element.prototype.animate !== "function") return;

  const animMap = new WeakMap();
  document.querySelectorAll("details.filter-section, details.overview-box").forEach((details) => {
    const summary = details.querySelector(":scope > summary");
    const body = details.querySelector(":scope > .section-body, :scope > .overview-body");
    if (!summary || !body) return;

    summary.addEventListener("click", (e) => {
      e.preventDefault();
      const prev = animMap.get(details);
      if (prev) {
        prev.cancel();
        animMap.delete(details);
      }

      const isClosing = details.open && !details.classList.contains("is-closing");
      if (isClosing) {
        const startH = details.offsetHeight;
        const endH = summary.offsetHeight;
        details.classList.add("is-closing");
        details.style.overflow = "hidden";
        const anim = details.animate(
          [{ height: `${startH}px` }, { height: `${endH}px` }],
          { duration: 210, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out" });
        animMap.set(details, anim);
        anim.onfinish = () => {
          details.open = false;
          details.classList.remove("is-closing");
          details.style.height = "";
          details.style.overflow = "";
          animMap.delete(details);
        };
        anim.oncancel = () => {
          details.classList.remove("is-closing");
          details.style.height = "";
          details.style.overflow = "";
        };
      } else {
        details.classList.remove("is-closing");
        const startH = details.offsetHeight;
        details.open = true;
        const endH = details.offsetHeight;
        details.style.overflow = "hidden";
        const anim = details.animate(
          [{ height: `${startH}px` }, { height: `${endH}px` }],
          { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        body.animate(
          [{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 210, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        animMap.set(details, anim);
        anim.onfinish = () => {
          details.style.height = "";
          details.style.overflow = "";
          animMap.delete(details);
        };
        anim.oncancel = () => {
          details.style.height = "";
          details.style.overflow = "";
        };
      }
    });
  });
}

// ===== App Bootstrap (Priority: Valid URL > LocalStorage > Default, SAV-02) =====
async function initApp() {
  initNotionSelects();
  initSidebarSectionPersistence();
  initSmoothDetailsAccordions();
  const saved = loadSavedState();
  applyTheme(saved.ui.theme);
  themeSwitcherCtrl = initThemeSwitcher({
    onSelectMode(mode) {
      if (state.ui.theme !== mode) {
        applyTheme(mode);
        persistState();
      }
    },
  });
  applyFontScale(saved.ui.fontScale);
  state.ui.previewMode = saved.ui.previewMode;

  const urlCfg = decodeShareParams(window.location.search);
  const allWarnings = [...saved.warnings, ...urlCfg.warnings];
  if (urlCfg.deckVersion && urlCfg.deckVersion !== APP_VERSION) {
    allWarnings.push(`分享链接来自 ${urlCfg.deckVersion}（当前为 ${APP_VERSION}），若词库已更新，随机抽样结果可能存在差异。`);
  }

  if (urlCfg.hasConfig) {
    state.filter = urlCfg.filter;
    state.sample = urlCfg.sample;
    state.format = urlCfg.format;
  } else {
    state.filter = saved.filter;
    state.sample = saved.sample;
    state.format = saved.format;
  }

function populateDeckSelector() {
  const selector = document.getElementById("deckSelector");
  if (!selector || !state.library.manifest) return;
  const currentVal = state.library.id || selector.value;
  selector.innerHTML = "";
  const ordered = getOrderedDecks(state.library.manifest.decks || []).map((d) => tDeckMeta(d));
  const grouped = new Map();
  ordered.forEach((d) => {
    const g = d.group || "";
    if (!grouped.has(g)) grouped.set(g, []);
    grouped.get(g).push(d);
  });
  grouped.forEach((list, groupName) => {
    const host = groupName ? document.createElement("optgroup") : selector;
    if (groupName) {
      host.label = groupName;
      selector.appendChild(host);
    }
    list.forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d.id;
      opt.textContent = d.name;
      host.appendChild(opt);
    });
  });
  if (currentVal && Array.from(selector.options).some((o) => o.value === currentVal)) {
    selector.value = currentVal;
  }
}

function syncLangSegUI() {
  const cur = getLang();
  document.querySelectorAll("#langSegGroup .seg-btn").forEach((b) => {
    const on = b.dataset.lang === cur;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function applyLanguage(lang) {
  setLang(lang);
  applyStaticI18n();
  syncLangSegUI();
  applyTheme(state.ui.theme);
  if (themeSwitcherCtrl && themeSwitcherCtrl.refresh) themeSwitcherCtrl.refresh();
  renderAffixTabs();
  renderAffixTabPanels();
  renderTypingDrills();
  if (state.library.manifest) {
    populateDeckSelector();
  }
  if (state.library.status === "ready") {
    const isIrr = Boolean(state.library.meta?.isIrregularDeck);
    const basicTitle = document.getElementById("basicSectionTitle");
    if (basicTitle) basicTitle.textContent = isIrr ? t("filtersMergedTitle") : t("basicSection");
    const levelLbl = document.getElementById("levelFieldLabel");
    if (levelLbl) levelLbl.textContent = isIrr ? t("irrPatternLabel") : t("levelLabel");
    populateLevelsForDeck(state.library.meta);
    populateTopics("");
    renderPresetCardsForDeck(isIrr);
    updateHeaderMeta(state.library.meta);
    recomputeFilter();
    renderOverviewCharts();
  }
  syncAllNotionSelects();
}

document.querySelectorAll("#langSegGroup .seg-btn").forEach((btn) => {
  btn.onclick = () => {
    const target = btn.dataset.lang === "en" ? "en" : "zh";
    if (getLang() !== target) applyLanguage(target);
  };
});
const mobileLangToggleBtn = document.getElementById("mobileLangToggleBtn");
if (mobileLangToggleBtn) {
  mobileLangToggleBtn.onclick = () => applyLanguage(getLang() === "en" ? "zh" : "en");
}

  applyStaticI18n();
  syncLangSegUI();
  showStatus(t("loadingManifest"), "info");
  try {
    const res = await fetch(`./vocab/manifest.json?v=${DATA_VERSION}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.library.manifest = await res.json();

    populateDeckSelector();

    const targetDeck = urlCfg.deck || saved.deckId || getDefaultDeckId(state.library.manifest);
    await selectDeckById(targetDeck, true);
    applyStaticI18n();
    applyTheme(state.ui.theme);
    syncAllNotionSelects();

    if (allWarnings.length) {
      showStatus(allWarnings.join(" · "), "warn", { autoHideMs: 6000 });
    }
  } catch (err) {
    state.library.status = "error";
    const isFile = window.location.protocol === "file:";
    showStatus(
      isFile
        ? "当前为 file:// 直接打开，浏览器限制自动加载模块与 JSON。请用本地 HTTP 服务打开（python3 -m http.server 8000）。"
        : `加载词库清单失败（${err.message}），可重试或手动选择词库 JSON。`,
      "error",
      { showRetry: true, showUpload: true }
    );
    try { renderKpis(); } catch {}
    try { renderExportControls(); } catch {}
  }
}

window.addEventListener("DOMContentLoaded", initApp);
