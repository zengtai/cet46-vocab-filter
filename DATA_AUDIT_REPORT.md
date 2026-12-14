# English Vocab Filter — 词库数据清洗与全量审计报告

> **CET-4/6 数据基准**：`vocabulary_cet46_unlocked.pdf`（《全国大学英语四、六级考试大纲（2016年修订版）》词汇表，共 130 页）  
> **CET-4/6 最终产物**：`vocab/cet46.json`（8,006 词）、`data/cet46_all.txt`（8,006 行，一行一词/短语）、`data/cet46_headwords.txt`（5,403 行）  
> **Oxford 3000/5000 最终产物**：`vocab/oxford5000_uk.json`（4,952 词）、`vocab/oxford5000_us.json`（4,952 词）及对应 `data/oxford5000_*_all.txt` / `*_3000.txt`

---

## 一、全量数据统计总览

### 1.1 提取漏斗与分级统计

| 阶段 / 统计项 | 总计 | CET-4 | CET-6（增量） | 说明 |
| :--- | :---: | :---: | :---: | :--- |
| PDF 正文实录主词头行 | **5,377** | 4,114 | 1,263 | 第 1 页为《说明》，正文 129 页零漏行、零页眉页脚误裁 |
| PDF 原始单元格（含同行派生词） | **7,888** | 6,194 | 1,694 | `data/cet46_vocab_full.json` / `.csv` 保留原始单元格溯源 |
| **最终清洗展开有效词库** | **8,006** | **6,290** | **1,716** | 四级优先去重；`data/cet46_all.txt` 一行一词严格对齐 |
| 最终展开后主词头词形 | **5,403** | 4127 | 1276 | `data/cet46_headwords.txt`（含主词头括号/斜杠展开变体） |

### 1.2 日常使用频次分布（`wordfreq` Zipf）

| 频次档位 | Zipf 区间 | 词数 | 占比 |
| :--- | :---: | :---: | :---: |
| 核心超高频 (`core`) | `≥ 5.0` | 840 | 10.5% |
| 日常常用词 (`common`) | `4.0 – 5.0` | 3106 | 38.8% |
| 中频进阶词 (`medium`) | `3.0 – 4.0` | 3531 | 44.1% |
| 低频 / 生僻词 (`rare`) | `< 3.0` | 529 | 6.6% |

### 1.3 词性与场景主题分布

- **WordNet 词性（一词可含多词性）**：`n.` (5593) · `v.` (3223) · `adj.` (2182) · `adv.` (442) · `other` (99)
- **高精度场景主题（15 个具体场景 + 通用词）**：
  - `general`：6376 词
  - `nature_bio`：183 词
  - `emotion_mind`：179 词
  - `politics_law`：155 词
  - `time_quantity`：146 词
  - `health`：146 词
  - `transport_geo`：119 词
  - `science_tech`：118 词
  - `food_dining`：115 词
  - `business_finance`：100 词
  - `home_building`：82 词
  - `education_academic`：75 词
  - `arts_media`：66 词
  - `society_people`：61 词
  - `sports_leisure`：43 词
  - `clothing_appearance`：42 词

---

## 二、问题词条排查与处理明细（全量归档）

### 2.1 PDF 字体编码错误：连字符 `-` 误映为 `G`（21 词，已全部修复）
`air-conditioning`, `air-conditioner`, `best-seller`, `best-selling`, `brand-new`, `cell-phone`, `clear-cut`, `easy-going`, `high-tech`, `ice-cream`, `living-room`, `middle-class`, `old-fashioned`, `second-hand`, `semi-colon`, `so-called`, `up-to-date`, `well-being`, `well-known`, `well-off`, `x-ray`

### 2.2 PDF 私有区编码 `\U001001b3`（2 词，已全部修复）
- `★coup(d\U001001b3état)` → `coup d'état`（整体借词短语保护，避免拆出残片 `d'état`）
- `o\U001001b3clock` → `o'clock`

### 2.3 PDF 排版过紧导致的词间空格/连字符粘连（7 词，已全部修复）
| PDF 原文 | 所在页 | 修复后词条 | 处理说明 |
| :--- | :---: | :--- | :--- |
| `accordingto` | p.2 | `according to` | 还原短语空格 |
| `babyboom` | p.10 | `baby boom` | 还原短语空格 |
| `babyboomer` | p.10 | `baby boomer` | 还原短语空格 |
| `jetlag` | p.65 | `jet lag` | 还原短语空格 |
| `knowhow` | p.67 | `know-how` | 还原标准连字符复合词 |
| `oughtto` | p.82 | `ought to` | 还原短语空格 |
| `owingto` | p.83 | `owing to` | 还原短语空格 |

### 2.4 原表印刷瑕疵 / 机械括号展开导致的 7 处错拼（已全部纠偏）
| PDF 原文 | 机械展开错词 | 纠偏后入库词条 | 原因说明 |
| :--- | :--- | :--- | :--- |
| `jewel(l)ery` | `jewelery` | `jewelry` + `jewellery` | 美式正确拼写为 `jewelry`，原展开漏收 `jewelry` 并误造 `jewelery` |
| `hono(u)rary` | `honourary` | `honorary` | 英美标准拼写均为 `honorary` |
| `humo(u)rous` | `humourous` | `humorous` | 英美标准拼写均为 `humorous` |
| `glamo(u)rous` | `glamourous` | `glamorous` | 英美标准拼写均为 `glamorous` |
| `instal(l)ation` | `instalation` | `installation` | 英美标准拼写均为 `installation`（仅 `instal`/`instalment` 有单 `l`） |
| `★sober/Gre` | `sobre` | `sober` | 疑为大纲与 `somber/sombre` 混淆，标准均为 `sober` |
| `Celsius/Gcius` | `Celcius` | `Celsius` | 专有名词标准拼写恒为 `Celsius` |

### 2.5 语法标注误删正词修复（1 词）
- 旧版正则 `\b(?:...|sing|...)\b\.?` 误删了四级核心词 **`sing`**；已收紧为仅剔除带句点的语法标注（如 `sing.`、`pl.`），成功救回 `sing`。

### 2.6 大纲括号与斜杠变体展开（零噪声丢弃）
- **括号缀合展开**：74 组（如 `act(or)` → `act`, `actor`；`colo(u)r` → `color`, `colour`；`exam(ination)` → `exam`, `examination`）
- **斜杠英美后缀展开**：79 组（如 `practise/Gice` → `practise`, `practice`；`center/Gtre` → `center`, `centre`；`realize/Gise` → `realize`, `realise`）
- **同单元格多词 / 斜杠并行拆分**：203 组（如 `a/an` → `a`, `an`；`airplane/aeroplane` → `airplane`, `aeroplane`；`barbecue/BBQ` → `barbecue`, `BBQ`）
- **噪声残片丢弃数**：**0 条**

### 2.7 含特殊符号与空格词条全量清单（共 32 词）
- **连字符复合词（22 词）**：`air-conditioner`, `air-conditioning`, `best-seller`, `best-selling`, `brand-new`, `cell-phone`, `clear-cut`, `easy-going`, `high-tech`, `ice-cream`, `know-how`, `living-room`, `middle-class`, `old-fashioned`, `second-hand`, `semi-colon`, `so-called`, `up-to-date`, `well-being`, `well-known`, `well-off`, `x-ray`
- **含空格短语（7 词）**：`according to`, `baby boom`, `baby boomer`, `coup d'état`, `jet lag`, `ought to`, `owing to`
- **含重音字母（3 词）**：`cliché`, `coup d'état`, `résumé`
- **含撇号（2 词）**：`coup d'état`, `o'clock`

### 2.8 英美拼写与语法分层清单（共 329 词）
- **纯拼写变体 (`spelling`)**：269 词
- **风格/习惯变体 (`style`)**：42 词
- **语义/语境分化 (`semantic`)**：14 词（`check/cheque`, `story/storey`, `meter/metre`, `program/programme`, `tire/tyre`, `disk/disc`, `curb`, `draft`）
- **词性/语法区分 (`grammar`)**：4 词（`practice/practise`, `license/licence`）

---

## 三、全量兜底扫雷质检结果（PASS）

| 质检项 | 实测结果 | 状态 |
| :--- | :--- | :---: |
| 大小写不敏感重复词条 | 0 条 | **PASS** |
| 残留数字 / 孤立 `'G'` / 私有区字符 | 0 / 0 / 0 条 | **PASS** |
| 词内异常驼峰（如 `aB`） | 0 条 | **PASS** |
| `data/cet46_all.txt` 残留 `/ ( ) [ ] ★` 或数字 | 0 条 | **PASS** |
| 超短词（≤2 字母，共 30 词） | `I`, `TV`, `a`, `ad`, `am`, `an`, `as`, `at`, `ax`, `be`, `by`, `do`, `go`, `he`, `hi`, `if`, `in`, `it`, `me`, `my`, `no`, `of`, `on`, `or`, `ox`, `so`, `to`, `up`, `us`, `we` | **PASS（均为合法词/缩写）** |
| 含大写字母词条（共 44 词） | `AIDS`, `April`, `August`, `BBQ`, `Bible`, `Biblical`, `Buddhism`, `Buddhist`, `Catholic`, `Celsius`, `Christ`, `Christian`, `Christianity`, `Christmas`, `Confucian`, `Confucianism`, `December`, `Easter`, `February`, `Friday`, `I`, `Internet`, `January`, `July`, `June`, `March`, `Marxism`, `Marxist`, `May`, `Medicare`, `Monday`, `November`, `October`, `Olympiad`, `Olympic`, `Olympics`, `Saturday`, `September`, `Sunday`, `TV`, `Thanksgiving`, `Thursday`, `Tuesday`, `Wednesday` | **PASS（专有名词/缩写）** |
| 超长词（≥17 字母，共 1 词） | `telecommunications`(18) | **PASS（均为合法长词）** |
| 非 WordNet 且低频（Zipf < 3.0）词条 | `compensatory`(2.89), `coup d'état`(2.57), `microwavable`(1.84), `reconciliatory`(1.53), `résumé`(2.83), `webcast`(2.97) | **PASS（均为合法正词）** |

---

## 四、Oxford 3000 & 5000（英式 BrE / 美式 AmE）全量审计报告

> **数据基准**：牛津官方 4 份按 CEFR 分级 PDF（`The_Oxford_3000/5000_by_CEFR_level.pdf`、`American_Oxford_3000/5000_by_CEFR_level.pdf`）  
> **构建脚本**：`pipeline/build_oxford.py`

### 4.1 词数与 CEFR 分级统计

| 词库 | 总去重词数 | Oxford 3000 核心 | Oxford 5000 拓展 | A1 | A2 | B1 | B2 | C1 | 丢弃词数 | 异常字符 | Zipf < 2.2 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Oxford 3000 & 5000 (英式 BrE)** | **4,952** | 2,980 | 1,972 | 899 | 793 | 690 | 1,296 | 1,274 | **0** | **0** | **0** |
| **American Oxford 3000 & 5000 (美式 AmE)** | **4,952** | 2,979 | 1,973 | 898 | 793 | 691 | 1,296 | 1,274 | **0** | **0** | **0** |

### 4.2 特殊排版与边界处理明细

1. **特殊字符规范化（救回 2 词，丢弃数降为 0）**：
   - `o’clock`（弯撇号）→ `o'clock`
   - `Wi-Fi™`（商标符号）→ `Wi-Fi`
   - `per\u202fcent`（窄不换行空格）→ `per cent`
2. **牛津原表排版处理**：
   - 兼容美式 PDF 中 1 处漏句点词性 `exit v`；
   - 合并折行词性延续行（如 `light (from the sun/a lamp) n.,` 换行后的 `v.`）；
   - 去除括号释义说明（如 `bank (money)`、`last1 (final)`）与同形序号（`can1`、`close2`、`minute2`），拆分 `a, an`；
   - 同形跨级别词按 `A1 → A2 → B1 → B2 → C1` 最早级别去重，并保留牛津官方合并词性。

---

## 五、CEFR-J Wordlist Ver1.6（A1–B2）全量审计报告

> **数据基准**：`CEFR-J Wordlist Ver1.6.xlsx`（东京外国语大学投野由纪夫研究室，取 `ALL_sep` 单词头拆分表）  
> **构建脚本**：`pipeline/build_cefrj.py`（纯 Python 标准库解析，零第三方 Excel 依赖）  
> **最终产物**：`vocab/cefr_j.json`（7,025 词）、`data/cefr_j_all.txt`（7,025 行，一行一词/短语）

### 5.1 词数与 CEFR 分级统计

| 统计项 | 数值 | 说明 |
| :--- | :---: | :--- |
| `ALL_sep` 原始行数 | **7,988** | 原表已按一行一词头拆分，含多词性复现 |
| **最终去重有效词数** | **7,025** | 按 `A1 → A2 → B1 → B2` 最早出现级别去重，保留官方合并词性 |
| 分级分布 | `A1: 1,080` / `A2: 1,270` / `B1: 2,178` / `B2: 2,497` | — |
| 日常词频分布 (`wordfreq` Zipf) | `core: 906` / `common: 3,100` / `medium: 2,471` / `rare: 548` | 实用高频合集（`core+common`）共 4,006 词 |
| 含空格短语 / 连字符词 | `144 词` / `61 词` | 均为原表收录的常用短语与复合词（如 `climate change`, `bank account`, `brother-in-law`） |
| 重复词条 / 异常符号 | **0** / **0** | **PASS** |

### 5.2 特殊处理与过滤明细

1. **称谓缩写规范化（4 词）**：`Dr.` / `Mr.` / `Mrs.` / `Ms.` 去除尾部句点归并入库；同时在 `VOWEL_WHITELIST` 中补充 `cv`、`mrs`、`ph`、`pm` 以完整保留 `CV`、`Mrs`、`pH`、`PM`。
2. **明确过滤项（8 条，零正词误杀）**：
   - 带点重复缩写（4 条）：`a.m.`、`A.M.`、`p.m.`、`P.M.`（无点形 `am` / `pm` 已收录）；
   - 缩略词缀残片（3 条）：`'m`、`'re`、`'s`；
   - 含数字词组（1 条）：`MP3 player`。
