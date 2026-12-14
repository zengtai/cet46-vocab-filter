/**
 * English Vocab Filter — Pure State, Filtering, Sampling & Serialization Engine (v2.0)
 * Framework-agnostic pure functions for deterministic filtering, seeded sampling,
 * URL sharing, and localStorage persistence.
 */

export const SCHEMA_VERSION = 2;
export const MAX_REGEX_LENGTH = 200;
export const PAGE_SIZE = 50;

export const TOPIC_LABELS = {
  clothing_appearance: "服装与穿戴",
  home_building: "建筑与居家",
  transport_geo: "交通、出行与地理",
  education_academic: "教育、语言与学术",
  business_finance: "经济、金融与商业",
  science_tech: "科技、数理与器械",
  emotion_mind: "情感与心理",
  society_people: "人物、家庭与社会",
  time_quantity: "时间与度量",
  health: "医疗与身体",
  arts_media: "艺术、文学与传媒",
  food_dining: "饮食与烹饪",
  sports_leisure: "运动与竞赛",
  politics_law: "政治、法律与军事",
  nature_bio: "自然与生物",
  general: "通用高频 / 抽象词",
};

// Strictly ordered by Chinese Pinyin (A–Z)
export const TOPIC_ORDER = [
  "clothing_appearance",
  "home_building",
  "transport_geo",
  "education_academic",
  "business_finance",
  "science_tech",
  "emotion_mind",
  "society_people",
  "time_quantity",
  "health",
  "arts_media",
  "food_dining",
  "sports_leisure",
  "politics_law",
  "nature_bio",
];

export const AFFIX_GROUPS = [
  {
    title: "高频前缀",
    collapsed: false,
    items: [
      { label: "un-", hint: "否定", pattern: "^un.{2,}" },
      { label: "re-", hint: "再/回", pattern: "^re.{3,}" },
      { label: "in-/im-", hint: "否定/向内", pattern: "^(in|im).{3,}" },
      { label: "dis-", hint: "否定/分离", pattern: "^dis.{2,}" },
      { label: "con-/com-", hint: "共同", pattern: "^(con|com).{2,}" },
      { label: "pre-", hint: "预先", pattern: "^pre.{2,}" },
      { label: "pro-", hint: "向前/支持", pattern: "^pro.{2,}" },
      { label: "ex-", hint: "向外", pattern: "^ex.{2,}" },
      { label: "de-", hint: "向下/去除", pattern: "^de.{3,}" },
      { label: "inter-", hint: "相互", pattern: "^inter" },
      { label: "over-", hint: "过度", pattern: "^over.{2,}" },
      { label: "sub-", hint: "在下方", pattern: "^sub.{2,}" },
      { label: "trans-", hint: "跨越/转换", pattern: "^trans" },
      { label: "mis-", hint: "错误", pattern: "^mis.{2,}" },
    ],
  },
  {
    title: "高频后缀",
    collapsed: false,
    items: [
      { label: "-tion/-sion", hint: "名词", pattern: "(tion|sion)$" },
      { label: "-ment", hint: "名词", pattern: ".{2,}ment$" },
      { label: "-ity/-ty", hint: "名词", pattern: ".{2,}(ity|ty)$" },
      { label: "-ness", hint: "名词", pattern: ".{2,}ness$" },
      { label: "-ance/-ence", hint: "名词", pattern: ".{2,}(ance|ence)$" },
      { label: "-able/-ible", hint: "形容词", pattern: ".{2,}(able|ible)$" },
      { label: "-ive", hint: "形容词", pattern: ".{2,}ive$" },
      { label: "-al", hint: "形容词", pattern: ".{3,}al$" },
      { label: "-ous", hint: "形容词", pattern: ".{2,}ous$" },
      { label: "-ful/-less", hint: "形容词", pattern: ".{2,}(ful|less)$" },
      { label: "-ly", hint: "副词", pattern: ".{3,}ly$" },
      { label: "-ize/-ise/-ate", hint: "动词", pattern: ".{2,}(ize|ise|ate)$" },
      { label: "-ing", hint: "动/形", pattern: ".{3,}ing$" },
      { label: "-ed", hint: "动/形", pattern: ".{3,}ed$" },
    ],
  },
  {
    title: "进阶词缀",
    collapsed: true,
    items: [
      { label: "auto-", hint: "自动", pattern: "^auto" },
      { label: "bio-/multi-", hint: "生物/多", pattern: "^(bio|multi)" },
      { label: "super-", hint: "超级", pattern: "^super" },
      { label: "counter-", hint: "对抗", pattern: "^counter.{2,}" },
      { label: "micro-/macro-", hint: "微/宏", pattern: "^(micro|macro)" },
      { label: "under-", hint: "不足/在下", pattern: "^under.{2,}" },
      { label: "out-", hint: "向外/超过", pattern: "^out.{2,}" },
      { label: "-er/-or", hint: "人/物", pattern: ".{3,}(er|or)$" },
      { label: "-ist/-ism", hint: "主义/者", pattern: ".{2,}(ist|ism)$" },
      { label: "-ship/-hood", hint: "状态/关系", pattern: ".{2,}(ship|hood)$" },
      { label: "-ology", hint: "学科", pattern: "ology$" },
      { label: "-ward(s)", hint: "方向", pattern: ".{2,}wards?$" },
    ],
  },
  {
    title: "打字练习专项",
    collapsed: true,
    items: [
      { label: "双写字母", hint: "连击训练", pattern: "([a-z])\\1" },
      { label: "纯左手词", hint: "左手强化", pattern: "^[qwertasdfgzxcvb]+$" },
      { label: "纯右手词", hint: "右手强化", pattern: "^[yuiophjklnm]+$" },
      { label: "小指高频", hint: "q/z/p/x 弱指", pattern: "[qzpx]" },
      { label: "三连元音", hint: "元音连打", pattern: "[aeiou]{3,}" },
      { label: "含连字符/符号", hint: "符号键位", pattern: "[^a-zA-Z]" },
    ],
  },
];

export const AFFIX_LABEL_MAP = new Map();
AFFIX_GROUPS.forEach((g) => g.items.forEach((it) => AFFIX_LABEL_MAP.set(it.pattern, it.label)));

export function getTopicLabel(key) {
  return TOPIC_LABELS[key] || key;
}

export function createDefaultFilter() {
  return {
    letters: [],        // string[] uppercase A-Z
    levels: [],         // string[]
    pos: [],            // string[]
    freq: "ALL",        // ALL | PRACTICAL | core | common | medium | rare
    topic: "ALL",       // ALL | topic key
    minLen: "",         // "" (unbounded) or integer string
    maxLen: "",         // "" (unbounded) or integer string
    headword: "ALL",    // ALL | HEAD
    phrase: "ALL",      // ALL | WORD_ONLY | PHRASE_ONLY
    symbol: "keep",     // keep | only | exclude | strip
    spelling: "ALL",    // ALL | ONLY_US | ONLY_UK | US_UK | US_UK_SPELLING | US_UK_GRAMMAR | US_UK_SEMANTIC | US_UK_STYLE | NORMAL
    irregular: [],      // string[] subset of ["AAA", "ABB", "ABA", "ABC"]
    inDecks: [],        // string[] deck ids for irregular_verbs deck cross-filtering
    keyword: "",        // string
    regexMode: false,   // boolean: false = literal match, true = RegExp
    affixes: [],        // string[] patterns from AFFIX_GROUPS
  };
}

export function createDefaultSample() {
  return {
    mode: "all",        // all | batch | sample
    count: 100,         // positive integer
    groupIndex: 1,      // 1-indexed for batch
    seed: 20261214,     // deterministic integer seed for reproducible random sampling
    shuffleSeed: 0,     // 0 = no extra display shuffle; >0 = display-only order shuffle
  };
}

export function createDefaultFormat() {
  return {
    sort: "default",        // default | freq_desc | freq_asc | len_asc | len_desc
    lowercase: false,
    separator: "space",     // space | newline
    irrParts: ["base"],     // non-empty subset of ["base", "past", "pp"]
    irrStyle: "expand",     // expand | table
    irrVariant: "us",       // us | uk | all
  };
}

export function normalizeWordRecord(item, idx = 0) {
  const word = String(item.word || "").trim();
  const hasSymbol = typeof item.has_symbol === "boolean"
    ? item.has_symbol
    : /[^a-zA-Z]/.test(word);
  return {
    id: `${word.toLowerCase()}::${idx}`,
    key: word.toLowerCase(),
    word,
    level: String(item.level || "Default"),
    is_headword: item.is_headword !== false,
    pos: Array.isArray(item.pos) ? item.pos : [],
    topics: Array.isArray(item.topics) ? item.topics : [],
    has_symbol: hasSymbol,
    is_phrase: word.includes(" "),
    is_us_uk: Boolean(item.is_us_uk),
    us_uk_type: item.us_uk_type || "",
    us_uk_region: item.us_uk_region || "",
    us_uk_pair: item.us_uk_pair || "",
    us_uk_note: item.us_uk_note || "",
    is_irregular: Boolean(item.is_irregular),
    irr_past: item.irr_past || "",
    irr_pp: item.irr_pp || "",
    irr_pattern: item.irr_pattern || "",
    in_decks: Array.isArray(item.in_decks) ? item.in_decks : [],
    zipf: typeof item.zipf === "number" ? item.zipf : null,
    freq_tier: item.freq_tier || "",
    first: (item.first || word.charAt(0) || "").toUpperCase(),
    length: typeof item.length === "number" ? item.length : word.length,
  };
}

export function stripWordSymbols(word) {
  return word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "");
}

/**
 * Validate user filter inputs. Returns { valid, errors: { length?, keyword?, count? } }.
 */
export function validateInputs(filter, sample) {
  const errors = {};
  const minStr = String(filter.minLen ?? "").trim();
  const maxStr = String(filter.maxLen ?? "").trim();

  let minVal = null;
  let maxVal = null;
  if (minStr !== "") {
    if (!/^\d+$/.test(minStr) || parseInt(minStr, 10) < 1) {
      errors.length = "最小长度需为正整数";
    } else {
      minVal = parseInt(minStr, 10);
    }
  }
  if (maxStr !== "" && !errors.length) {
    if (!/^\d+$/.test(maxStr) || parseInt(maxStr, 10) < 1) {
      errors.length = "最大长度需为正整数";
    } else {
      maxVal = parseInt(maxStr, 10);
    }
  }
  if (!errors.length && minVal !== null && maxVal !== null && minVal > maxVal) {
    errors.length = `最小长度 (${minVal}) 不得大于最大长度 (${maxVal})`;
  }

  const kw = String(filter.keyword || "").trim();
  if (kw && filter.regexMode) {
    if (kw.length > MAX_REGEX_LENGTH) {
      errors.keyword = `正则表达式长度不得超过 ${MAX_REGEX_LENGTH} 字符`;
    } else {
      try {
        new RegExp(kw, "i");
      } catch (e) {
        errors.keyword = `正则表达式无效：${e.message}`;
      }
    }
  }

  if (sample && sample.mode !== "all") {
    const c = Number(sample.count);
    if (!Number.isInteger(c) || c < 1 || c > 10000) {
      errors.count = "数量需为 1–10000 的正整数";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getSymbolProcessedPool(records, symbolMode) {
  if (symbolMode === "keep") return records;
  if (symbolMode === "only") return records.filter((item) => item.has_symbol);
  if (symbolMode === "exclude") return records.filter((item) => !item.has_symbol);
  if (symbolMode === "strip") {
    const seen = new Set();
    const out = [];
    for (const item of records) {
      const cleanWord = item.has_symbol ? stripWordSymbols(item.word) : item.word;
      if (!cleanWord) continue;
      const key = cleanWord.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        ...item,
        key,
        word: cleanWord,
        first: cleanWord.charAt(0).toUpperCase(),
        length: cleanWord.length,
        has_symbol: false,
        is_phrase: false,
      });
    }
    return out;
  }
  return records;
}

export function matchesSpellingRule(item, rule) {
  if (rule === "ALL") return true;
  if (rule === "ONLY_US") return item.us_uk_region !== "UK";
  if (rule === "ONLY_UK") return item.us_uk_region !== "US";
  if (rule === "US_UK") return item.is_us_uk;
  if (rule === "US_UK_SPELLING") return item.is_us_uk && item.us_uk_type === "spelling";
  if (rule === "US_UK_GRAMMAR") return item.is_us_uk && item.us_uk_type === "grammar";
  if (rule === "US_UK_SEMANTIC") return item.is_us_uk && item.us_uk_type === "semantic";
  if (rule === "US_UK_STYLE") return item.is_us_uk && item.us_uk_type === "style";
  if (rule === "NORMAL") return !item.is_us_uk;
  return true;
}

export function matchesFreqRule(item, rule) {
  if (rule === "ALL") return true;
  if (!item.freq_tier) return false;
  if (rule === "PRACTICAL") return item.freq_tier === "core" || item.freq_tier === "common";
  return item.freq_tier === rule;
}

export function compileAffixRegexes(affixes) {
  return (affixes || []).map((pat) => {
    try {
      return new RegExp(pat, "i");
    } catch {
      return null;
    }
  }).filter(Boolean);
}

export function matchWord(item, filter, ignoreKey = "", compiledCache = null) {
  if (filter.letters.length > 0 && !filter.letters.includes(item.first)) return false;
  if (ignoreKey !== "level" && filter.levels.length > 0 && !filter.levels.includes(item.level)) return false;
  if (filter.headword === "HEAD" && !item.is_headword) return false;
  if (ignoreKey !== "phrase") {
    if (filter.phrase === "WORD_ONLY" && item.is_phrase) return false;
    if (filter.phrase === "PHRASE_ONLY" && !item.is_phrase) return false;
  }
  if (ignoreKey !== "spelling" && !matchesSpellingRule(item, filter.spelling)) return false;
  if (ignoreKey !== "irregular" && Array.isArray(filter.irregular) && filter.irregular.length > 0) {
    if (!item.is_irregular || !filter.irregular.includes(item.irr_pattern)) return false;
  }
  if (ignoreKey !== "inDecks" && Array.isArray(filter.inDecks) && filter.inDecks.length > 0) {
    const ids = (item.in_decks || []).map((d) => d.id);
    if (!filter.inDecks.some((id) => ids.includes(id))) return false;
  }
  if (ignoreKey !== "freq" && !matchesFreqRule(item, filter.freq)) return false;
  if (ignoreKey !== "pos" && filter.pos.length > 0 && !item.pos.some((p) => filter.pos.includes(p))) return false;
  if (ignoreKey !== "topic" && filter.topic !== "ALL" && !item.topics.includes(filter.topic)) return false;

  const minL = filter.minLen !== "" ? parseInt(filter.minLen, 10) : null;
  const maxL = filter.maxLen !== "" ? parseInt(filter.maxLen, 10) : null;
  if (minL !== null && !Number.isNaN(minL) && item.length < minL) return false;
  if (maxL !== null && !Number.isNaN(maxL) && item.length > maxL) return false;

  if (filter.affixes.length > 0) {
    const rxs = compiledCache?.affixRegexes || compileAffixRegexes(filter.affixes);
    let hit = false;
    for (const rx of rxs) {
      if (rx.test(item.word)) {
        hit = true;
        break;
      }
    }
    if (!hit) return false;
  }

  const kw = String(filter.keyword || "").trim();
  if (kw) {
    if (filter.regexMode) {
      const rx = compiledCache?.kwRegex || new RegExp(kw, "i");
      if (!rx.test(item.word)) return false;
    } else {
      if (!item.word.toLowerCase().includes(kw.toLowerCase())) return false;
    }
  }

  return true;
}

export function applyFilterPipeline(records, filter) {
  const pool = getSymbolProcessedPool(records, filter.symbol);
  const kw = String(filter.keyword || "").trim();
  const compiledCache = {
    affixRegexes: compileAffixRegexes(filter.affixes),
    kwRegex: kw && filter.regexMode ? new RegExp(kw, "i") : null,
  };
  const matched = pool.filter((item) => matchWord(item, filter, "", compiledCache));
  return { pool, matched, compiledCache };
}

/** Deterministic PRNG (Mulberry32) for reproducible random sampling (SAV-02) */
export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle(arr, seed) {
  const copy = arr.slice();
  const rng = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Select the export subset from matched words (EXP-01/02/03).
 * Does NOT depend on format (sort/lowercase/separator) so changing format never re-samples (QA-05)!
 */
export function selectExportSlice(matched, sample) {
  const mode = sample.mode || "all";
  const count = Math.max(1, parseInt(sample.count, 10) || 100);

  if (mode === "all") {
    return {
      items: matched.slice(),
      totalGroups: 1,
      groupIndex: 1,
      clampedNotice: "",
    };
  }

  if (mode === "batch") {
    const totalGroups = Math.max(1, Math.ceil(matched.length / count));
    const groupIndex = Math.max(1, Math.min(totalGroups, parseInt(sample.groupIndex, 10) || 1));
    const start = (groupIndex - 1) * count;
    const items = matched.slice(start, start + count);
    const clampedNotice = count > matched.length && matched.length > 0
      ? `命中仅 ${matched.length} 词，已按实际词数导出`
      : "";
    return { items, totalGroups, groupIndex, clampedNotice };
  }

  // mode === "sample" (seeded without replacement)
  const shuffled = seededShuffle(matched, sample.seed || 20261214);
  const actualCount = Math.min(count, shuffled.length);
  const items = shuffled.slice(0, actualCount);
  const clampedNotice = count > matched.length && matched.length > 0
    ? `请求抽取 ${count} 词，当前命中仅 ${matched.length} 词，实际导出 ${actualCount} 词`
    : "";
  return { items, totalGroups: 1, groupIndex: 1, clampedNotice };
}

/**
 * Order & format the selected export subset (EXP-04 / QA-05).
 */
export function orderAndFormatWords(selectedItems, format, shuffleSeed = 0) {
  let list = selectedItems.slice();
  if (shuffleSeed > 0) {
    list = seededShuffle(list, shuffleSeed);
  } else if (format.sort === "freq_desc") {
    list.sort((a, b) => (b.zipf ?? -1) - (a.zipf ?? -1) || a.key.localeCompare(b.key));
  } else if (format.sort === "freq_asc") {
    list.sort((a, b) => (a.zipf ?? 99) - (b.zipf ?? 99) || a.key.localeCompare(b.key));
  } else if (format.sort === "len_asc") {
    list.sort((a, b) => a.length - b.length || (b.zipf ?? -1) - (a.zipf ?? -1));
  } else if (format.sort === "len_desc") {
    list.sort((a, b) => b.length - a.length || (b.zipf ?? -1) - (a.zipf ?? -1));
  }

  if (format.lowercase) {
    return list.map((w) => ({ ...w, word: w.word.toLowerCase() }));
  }
  return list;
}

const IRR_VARIANT_PREFS = {
  burn:   { us: ["burned", "burned"],   uk: ["burnt", "burnt"] },
  dream:  { us: ["dreamed", "dreamed"], uk: ["dreamt", "dreamt"] },
  kneel:  { us: ["kneeled", "kneeled"], uk: ["knelt", "knelt"] },
  lean:   { us: ["leaned", "leaned"],   uk: ["leant", "leant"] },
  leap:   { us: ["leaped", "leaped"],   uk: ["leapt", "leapt"] },
  learn:  { us: ["learned", "learned"], uk: ["learnt", "learnt"] },
  smell:  { us: ["smelled", "smelled"], uk: ["smelt", "smelt"] },
  spell:  { us: ["spelled", "spelled"], uk: ["spelt", "spelt"] },
  spoil:  { us: ["spoiled", "spoiled"], uk: ["spoilt", "spoilt"] },
  get:    { us: ["got", "gotten"],      uk: ["got", "got"] },
  dive:   { us: ["dove", "dived"],      uk: ["dived", "dived"] },
  prove:  { us: ["proved", "proven"],   uk: ["proved", "proved"] },
  bear:   { us: ["bore", "born"],       uk: ["bore", "born"] },
  clothe: { us: ["clothed", "clothed"], uk: ["clothed", "clothed"] },
  dwell:  { us: ["dwelt", "dwelt"],     uk: ["dwelt", "dwelt"] },
  knit:   { us: ["knitted", "knitted"], uk: ["knitted", "knitted"] },
  light:  { us: ["lit", "lit"],         uk: ["lit", "lit"] },
  mow:    { us: ["mowed", "mowed"],     uk: ["mowed", "mowed"] },
  saw:    { us: ["sawed", "sawed"],     uk: ["sawed", "sawn"] },
  sew:    { us: ["sewed", "sewn"],      uk: ["sewed", "sewn"] },
  sow:    { us: ["sowed", "sown"],      uk: ["sowed", "sown"] },
  speed:  { us: ["sped", "sped"],       uk: ["sped", "sped"] },
  swell:  { us: ["swelled", "swollen"], uk: ["swelled", "swollen"] },
  wet:    { us: ["wet", "wet"],         uk: ["wet", "wet"] },
};

function splitIrrVariants(str) {
  if (!str || str === "—") return [];
  return str.split("/").map((s) => s.trim()).filter((s) => s && s !== "—");
}

function resolveIrrForms(w, variant = "us") {
  const key = (w.key || w.word || "").toLowerCase();
  if (variant !== "all" && IRR_VARIANT_PREFS[key]) {
    const [past, pp] = IRR_VARIANT_PREFS[key][variant] || IRR_VARIANT_PREFS[key].us;
    return { past, pp };
  }
  return { past: w.irr_past || "", pp: w.irr_pp || "" };
}

/** Single serialization function for plain-text preview, copy, and TXT download (EXP-04) */
export function serializeWords(orderedItems, separator, irrOpts = null) {
  const sep = separator === "newline" ? "\n" : " ";
  const parts = Array.isArray(irrOpts?.irrParts) && irrOpts.irrParts.length ? irrOpts.irrParts : ["base"];
  const style = irrOpts?.irrStyle || "expand";
  const variant = irrOpts?.irrVariant || "us";

  if (parts.length === 1 && parts[0] === "base") {
    return orderedItems.map((w) => w.word).join(sep);
  }

  const out = [];
  for (const w of orderedItems) {
    if (!w.is_irregular) {
      out.push(w.word);
      continue;
    }
    const { past, pp } = resolveIrrForms(w, variant);
    if (style === "table" && parts.length > 1) {
      const slots = [];
      const seen = new Set();
      const pushSlot = (txt) => {
        if (!txt || txt === "—") return;
        const k = txt.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          slots.push(txt);
        }
      };
      if (parts.includes("base")) pushSlot(w.word);
      if (parts.includes("past")) pushSlot(past);
      if (parts.includes("pp")) pushSlot(pp);
      if (slots.length) out.push(slots.join(" - "));
    } else {
      const seen = new Set();
      const pushForms = (arr) => {
        arr.forEach((f) => {
          const k = f.toLowerCase();
          if (!seen.has(k)) {
            seen.add(k);
            out.push(f);
          }
        });
      };
      if (parts.includes("base")) pushForms([w.word]);
      if (parts.includes("past")) pushForms(splitIrrVariants(past));
      if (parts.includes("pp")) pushForms(splitIrrVariants(pp));
    }
  }
  return out.join(sep);
}

/**
 * When switching decks, keep compatible filters and prune invalid ones (FLT-01).
 */
export function migrateFiltersForDeck(filter, deckMeta, records) {
  const next = {
    ...filter,
    letters: [...filter.letters],
    levels: [...filter.levels],
    pos: [...filter.pos],
    affixes: [...filter.affixes],
    irregular: Array.isArray(filter.irregular) ? [...filter.irregular] : [],
    inDecks: Array.isArray(filter.inDecks) ? [...filter.inDecks] : [],
  };
  const removed = [];

  const validLevels = new Set((deckMeta?.levels || []).map((l) => l.value));
  if (validLevels.size === 0) records.forEach((r) => validLevels.add(r.level));
  if (next.levels.length > 0) {
    const kept = next.levels.filter((lv) => validLevels.has(lv));
    const dropped = next.levels.filter((lv) => !validLevels.has(lv));
    if (dropped.length) {
      next.levels = kept;
      removed.push(`级别 (${dropped.join("/")})`);
    }
  }

  const hasHwFlag = deckMeta ? Boolean(deckMeta.hasHeadwordFlag) : records.some((r) => r.is_headword === false);
  if (!hasHwFlag && next.headword !== "ALL") {
    next.headword = "ALL";
    removed.push("词条类型");
  }

  const validTopics = new Set();
  records.forEach((r) => r.topics.forEach((t) => validTopics.add(t)));
  if (next.topic !== "ALL" && !validTopics.has(next.topic)) {
    removed.push(`主题 (${getTopicLabel(next.topic)})`);
    next.topic = "ALL";
  }

  const hasFreq = records.some((r) => Boolean(r.freq_tier));
  if (!hasFreq && next.freq !== "ALL") {
    next.freq = "ALL";
    removed.push("日常词频");
  }

  return { filter: next, removed };
}

/** Encode active configuration into shareable URL query string (SAV-02) */
export function encodeShareParams(deckId, filter, sample, format, deckVersion = "1.3") {
  const p = new URLSearchParams();
  p.set("v", String(SCHEMA_VERSION));
  p.set("deck", deckId);
  if (deckVersion) p.set("dv", deckVersion);

  if (filter.letters.length) p.set("letters", filter.letters.join(","));
  if (filter.levels.length) p.set("levels", filter.levels.join(","));
  if (filter.pos.length) p.set("pos", filter.pos.join(","));
  if (filter.freq !== "ALL") p.set("freq", filter.freq);
  if (filter.topic !== "ALL") p.set("topic", filter.topic);
  if (filter.minLen !== "") p.set("min", String(filter.minLen));
  if (filter.maxLen !== "") p.set("max", String(filter.maxLen));
  if (filter.headword !== "ALL") p.set("hw", filter.headword);
  if (filter.phrase !== "ALL") p.set("phrase", filter.phrase);
  if (filter.symbol !== "keep") p.set("sym", filter.symbol);
  if (filter.spelling !== "ALL") p.set("sp", filter.spelling);
  if (Array.isArray(filter.irregular) && filter.irregular.length) p.set("irr", filter.irregular.join(","));
  if (Array.isArray(filter.inDecks) && filter.inDecks.length) p.set("decks", filter.inDecks.join(","));
  if (filter.keyword) p.set("kw", filter.keyword);
  if (filter.regexMode) p.set("rx", "1");
  if (filter.affixes.length) p.set("affix", filter.affixes.join(";;"));

  if (sample.mode !== "all") {
    p.set("mode", sample.mode);
    p.set("count", String(sample.count));
    if (sample.mode === "batch") p.set("grp", String(sample.groupIndex));
    if (sample.mode === "sample") p.set("seed", String(sample.seed));
  }

  if (format.sort !== "default") p.set("sort", format.sort);
  if (format.lowercase) p.set("lc", "1");
  if (format.separator !== "space") p.set("sep", format.separator);
  if (Array.isArray(format.irrParts) && (format.irrParts.length !== 1 || format.irrParts[0] !== "base")) {
    p.set("irrp", format.irrParts.join(","));
  }
  if (format.irrStyle && format.irrStyle !== "expand") p.set("irrs", format.irrStyle);
  if (format.irrVariant && format.irrVariant !== "us") p.set("irrv", format.irrVariant);

  return p.toString();
}

const VALID_FREQ = new Set(["ALL", "PRACTICAL", "core", "common", "medium", "rare"]);
const VALID_SYM = new Set(["keep", "only", "exclude", "strip"]);
const VALID_SP = new Set(["ALL", "ONLY_US", "ONLY_UK", "US_UK", "US_UK_SPELLING", "US_UK_GRAMMAR", "US_UK_SEMANTIC", "US_UK_STYLE", "NORMAL"]);
const VALID_IRR = new Set(["AAA", "ABB", "ABA", "ABC"]);
const VALID_IRR_PART = new Set(["base", "past", "pp"]);
const VALID_IRR_STYLE = new Set(["expand", "table"]);
const VALID_IRR_VAR = new Set(["us", "uk", "all"]);
const VALID_PHRASE = new Set(["ALL", "WORD_ONLY", "PHRASE_ONLY"]);
const VALID_MODE = new Set(["all", "batch", "sample"]);
const VALID_SORT = new Set(["default", "freq_desc", "freq_asc", "len_asc", "len_desc"]);
const VALID_POS = new Set(["n.", "v.", "adj.", "adv.", "other"]);
const KNOWN_PARAMS = new Set(["v", "deck", "dv", "letters", "levels", "pos", "freq", "topic", "min", "max", "hw", "phrase", "sym", "sp", "irr", "decks", "kw", "rx", "affix", "mode", "count", "grp", "seed", "sort", "lc", "sep", "irrp", "irrs", "irrv"]);

/** Decode & strictly validate URL query params (SAV-02 / QA-09) */
export function decodeShareParams(searchStr) {
  const p = new URLSearchParams(searchStr);
  const warnings = [];
  let hasConfig = false;

  for (const key of p.keys()) {
    if (!KNOWN_PARAMS.has(key)) warnings.push(`已忽略未知参数 "${key}"`);
  }

  const deck = p.get("deck") || "";
  const deckVersion = p.get("dv") || "";
  const filter = createDefaultFilter();
  const sample = createDefaultSample();
  const format = createDefaultFormat();

  const checkAny = ["letters", "levels", "pos", "freq", "topic", "min", "max", "hw", "phrase", "sym", "sp", "irr", "decks", "kw", "rx", "affix", "mode", "sort", "lc", "sep", "irrp", "irrs", "irrv"];
  if (checkAny.some((k) => p.has(k))) hasConfig = true;

  if (p.has("letters")) {
    filter.letters = p.get("letters").split(",").map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z]$/.test(s));
  }
  if (p.has("levels")) {
    filter.levels = p.get("levels").split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (p.has("pos")) {
    filter.pos = p.get("pos").split(",").map((s) => s.trim()).filter((s) => VALID_POS.has(s));
  }
  if (p.has("freq")) {
    const v = p.get("freq");
    if (VALID_FREQ.has(v)) filter.freq = v;
    else warnings.push("频次参数无效，已回退默认");
  }
  if (p.has("topic")) filter.topic = p.get("topic").trim() || "ALL";
  if (p.has("min")) {
    const v = p.get("min").trim();
    if (/^\d+$/.test(v) && parseInt(v, 10) >= 1) filter.minLen = v;
    else warnings.push("最小长度参数无效，已忽略");
  }
  if (p.has("max")) {
    const v = p.get("max").trim();
    if (/^\d+$/.test(v) && parseInt(v, 10) >= 1) filter.maxLen = v;
    else warnings.push("最大长度参数无效，已忽略");
  }
  if (p.has("hw") && (p.get("hw") === "ALL" || p.get("hw") === "HEAD")) filter.headword = p.get("hw");
  if (p.has("phrase") && VALID_PHRASE.has(p.get("phrase"))) filter.phrase = p.get("phrase");
  if (p.has("sym") && VALID_SYM.has(p.get("sym"))) filter.symbol = p.get("sym");
  if (p.has("sp") && VALID_SP.has(p.get("sp"))) filter.spelling = p.get("sp");
  if (p.has("irr")) {
    filter.irregular = p.get("irr").split(",").map((s) => s.trim().toUpperCase()).filter((s) => VALID_IRR.has(s));
  }
  if (p.has("decks")) {
    const validDecks = new Set(["compulsory2022", "cet46", "oxford5000_uk", "cefr_j"]);
    filter.inDecks = p.get("decks").split(",").map((s) => s.trim()).filter((s) => validDecks.has(s));
  }
  if (p.has("kw")) filter.keyword = p.get("kw").slice(0, MAX_REGEX_LENGTH);
  if (p.get("rx") === "1") filter.regexMode = true;
  if (p.has("affix")) {
    filter.affixes = p.get("affix").split(";;").filter((pat) => AFFIX_LABEL_MAP.has(pat));
  }

  if (p.has("mode") && VALID_MODE.has(p.get("mode"))) sample.mode = p.get("mode");
  if (p.has("count")) {
    const c = parseInt(p.get("count"), 10);
    if (Number.isInteger(c) && c >= 1 && c <= 10000) sample.count = c;
  }
  if (p.has("grp")) {
    const g = parseInt(p.get("grp"), 10);
    if (Number.isInteger(g) && g >= 1) sample.groupIndex = g;
  }
  if (p.has("seed")) {
    const s = parseInt(p.get("seed"), 10);
    if (Number.isInteger(s) && s >= 1) sample.seed = s;
  }

  if (p.has("sort") && VALID_SORT.has(p.get("sort"))) format.sort = p.get("sort");
  if (p.get("lc") === "1") format.lowercase = true;
  if (p.get("sep") === "newline" || p.get("sep") === "space") format.separator = p.get("sep");
  if (p.has("irrp")) {
    const arr = p.get("irrp").split(",").map((s) => s.trim()).filter((s) => VALID_IRR_PART.has(s));
    if (arr.length) format.irrParts = arr;
  }
  if (p.has("irrs") && VALID_IRR_STYLE.has(p.get("irrs"))) format.irrStyle = p.get("irrs");
  if (p.has("irrv") && VALID_IRR_VAR.has(p.get("irrv"))) format.irrVariant = p.get("irrv");

  return { deck, deckVersion, hasConfig, filter, sample, format, warnings };
}

/** Migrate legacy fontScale values (1.15 -> 1.125, 1.3 -> 1.25, 1.45 -> 1.5) */
export function normalizeFontScale(raw) {
  const s = String(raw || "1");
  if (["1", "1.125", "1.25", "1.5"].includes(s)) return s;
  if (s === "1.15") return "1.125";
  if (s === "1.3") return "1.25";
  if (s === "1.45") return "1.5";
  return "1";
}
