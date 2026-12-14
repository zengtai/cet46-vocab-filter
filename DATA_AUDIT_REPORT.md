# English Vocab Filter — 词库数据清洗与全量审计报告

> **文档版本**：`v2.3.1`（全 6 套内置词库均已升级为 **词元聚合 Zipf 词频**、**教学词性收口** 与 **严格动词词性门禁不规则动词标注**）  
> **中国大陆教育大纲**：`vocab/compulsory2022.json`（1,806 词）、`vocab/cet46.json`（8,006 词）  
> **国际通用分级词表**：`vocab/oxford5000_uk.json`（4,952 词）、`vocab/oxford5000_us.json`（4,952 词）、`vocab/cefr_j.json`（7,027 词）  
> **语法专题词库**：`vocab/irregular_verbs.json`（201 词）

---

## 一、全量数据统计总览

### 1.1 提取漏斗与分级统计

| 阶段 / 统计项 | 总计 | CET-4 | CET-6（增量） | 说明 |
| :--- | :---: | :---: | :---: | :--- |
| PDF 正文实录主词头行 | **5,377** | 4,114 | 1,263 | 第 1 页为《说明》，正文 129 页零漏行、零页眉页脚误裁 |
| PDF 原始单元格（含同行派生词） | **7,888** | 6,194 | 1,694 | `data/cet46_vocab_full.json` / `.csv` 保留原始单元格溯源 |
| **最终清洗展开有效词库** | **8,006** | **6,290** | **1,716** | 四级优先去重；`data/cet46_all.txt` 一行一词严格对齐 |
| 最终展开后主词头词形 | **5,403** | 4127 | 1276 | `data/cet46_headwords.txt`（含主词头括号/斜杠展开变体） |

### 1.2 日常使用频次分布（`wordfreq` 词元聚合 Zipf）

> 说明：自 `v2.1.4` 起，`pipeline/enricher.py` 升级为 **词元聚合 Zipf（Lemma-level Zipf）**，按词性合并原形、英美变体及复数/时态/分词/比较级的线性出现概率后再换算回 Zipf，避免 `firework/fireworks`、`congratulation/congratulations` 等被误判为低频。

| 频次档位 | Zipf 区间 | 词数 | 占比 |
| :--- | :---: | :---: | :---: |
| 核心高频 (`core`) | `≥ 5.0` | **1,097** | 13.7% |
| 日常常用 (`common`) | `4.0 – 5.0` | **3,616** | 45.2% |
| 中频 (`medium`) | `3.0 – 4.0` | **3,003** | 37.5% |
| 相对低频 (`rare`) | `< 3.0` | **290** | 3.6% |

### 1.3 词性与场景主题分布

- **学习者词性收口（一词可含多词性）**：`n.` (4979) · `v.` (2139) · `adj.` (1893) · `adv.` (362) · `other` (159)
  - 因 2016 版四六级大纲原表未标注词性，为避免纯 WordNet 成人词典引入极罕见/冷门动词义项（如把 `dog` / `father` / `school` / `table` / `milk` 标为 `v.`），已优先采用 **Oxford 5000（4,625 词）+ CEFR-J（+1,238 词）** 官方学习者词性收口（合计覆盖 **5,863 / 8,006 = 73.2%**，并定向修正 CEFR-J 中 `weep` 仅标 `n.` 的孤例为 `v.`），其余 2,143 词回退 WordNet；较纯 WordNet 原始标注清除 **1,084 个** 冷门动词标注（`v.` 从 3,223 收敛至 2,139），同时保留 `water` / `book` / `chair` / `hand` 等高阶学习者常用兼类动词。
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
> 注：`ice-cream`、`cell-phone` 忠实还原 2016 版四六级大纲 PDF 原表连字符写法；在 2022 义务教育新课标、Oxford 5000 与 CEFR-J 词库中则各自忠实保留现代主流开放式空格写法 `ice cream`、`cell phone`。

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
| `jewel(l)ery` | `jewelery` | `jewelry` + `jewellery` | 原表印作 `jewel(l)ery` 属印刷错误（机械展开仅得错词 `jewelery` 与 `jewellery`，永远无法得到 `jewelry`）；英式、美式/加拿大主流拼写分别对应 `jewellery` 与 `jewelry`，已双双纠偏入库 |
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

### 2.7 含特殊符号与空格词条全量清单（去重共 32 词）
> 注：`coup d'état` 同时含空格、重音字母与撇号（跨三类重叠 2 次），故分项合计 34、去重净值 32 词。
- **连字符复合词（22 词）**：`air-conditioner`, `air-conditioning`, `best-seller`, `best-selling`, `brand-new`, `cell-phone`, `clear-cut`, `easy-going`, `high-tech`, `ice-cream`, `know-how`, `living-room`, `middle-class`, `old-fashioned`, `second-hand`, `semi-colon`, `so-called`, `up-to-date`, `well-being`, `well-known`, `well-off`, `x-ray`
- **含空格短语（7 词）**：`according to`, `baby boom`, `baby boomer`, `coup d'état`, `jet lag`, `ought to`, `owing to`
- **含重音字母（3 词）**：`cliché`, `coup d'état`, `résumé`
- **含撇号（2 词）**：`coup d'état`, `o'clock`

### 2.8 英美拼写与语法分层清单（共 329 词）
- **纯拼写变体 (`spelling`)**：269 词
- **风格/习惯变体 (`style`)**：42 词
- **语义/语境分化 (`semantic`)**：14 词（6 对双边词 `check/cheque`, `story/storey`, `meter/metre`, `program/programme`, `tire/tyre`, `disk/disc` + 2 个单边词 `curb`, `draft`，四六级大纲未收录其英式对应词 `kerb`、`draught`）
- **词性/语法区分 (`grammar`)**：4 词（`practice/practise`, `license/licence`）

---

## 三、全量兜底扫雷质检结果（PASS）

| 质检项 | 实测结果 | 状态 |
| :--- | :--- | :---: |
| 大小写不敏感重复词条 | 0 条 | **PASS** |
| 残留数字 / 孤立 `'G'` / 私有区字符 | 0 / 0 / 0 条 | **PASS** |
| 词内异常驼峰（如 `aB`） | 0 条 | **PASS** |
| `data/cet46_all.txt` 残留 `/ ( ) [ ] ★` 或数字 | 0 条 | **PASS** |
| 超短词（≤2 字母，共 30 词：单字母词 2 词 + 双字母词/缩写 28 词） | 单字母：`I`, `a`；双字母：`TV`, `ad`, `am`, `an`, `as`, `at`, `ax`, `be`, `by`, `do`, `go`, `he`, `hi`, `if`, `in`, `it`, `me`, `my`, `no`, `of`, `on`, `or`, `ox`, `so`, `to`, `up`, `us`, `we` | **PASS（均为合法词/缩写）** |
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

1. **特殊字符规范化（处理 3 词，丢弃数降为 0）**：
   - `o’clock`（弯撇号）→ `o'clock`
   - `Wi-Fi™`（商标符号）→ `Wi-Fi`
   - `per\u202fcent`（窄不换行空格）→ `per cent`（仅存在于英式 Oxford 5000 PDF；美式 American Oxford 5000 原表为单词 `percent`，未混入英式空格拼写）
2. **词元聚合 Zipf 分布备注**：
   - 英式版 `rare = 0`（`高频 4,360` / `中频 592`）；美式版仅 1 词 `résumé`（B2，`Zipf = 2.90`）因带法语重音未与高频动词 `resume` 粗暴合并，属正常边界保留。
3. **牛津原表排版处理**：
   - 兼容美式 PDF 中 1 处漏句点词性 `exit v`；
   - 合并折行词性延续行（如 `light (from the sun/a lamp) n.,` 换行后的 `v.`）；
   - 去除括号释义说明（如 `bank (money)`、`last1 (final)`）与同形序号（`can1`、`close2`、`minute2`），拆分 `a, an`；
   - 同形跨级别词按 `A1 → A2 → B1 → B2 → C1` 最早级别去重，并保留牛津官方合并词性。

---

## 五、CEFR-J Wordlist Ver1.6（A1–B2）全量审计报告

> **数据基准**：`CEFR-J Wordlist Ver1.6.xlsx`（东京外国语大学投野由纪夫研究室，取 `ALL_sep` 单词头拆分表）  
> **构建脚本**：`pipeline/build_cefrj.py`（纯 Python 标准库解析，零第三方 Excel 依赖）  
> **最终产物**：`vocab/cefr_j.json`（7,027 词）、`data/cefr_j_all.txt`（7,027 行，一行一词/短语）

### 5.1 词数与 CEFR 分级统计

| 统计项 | 数值 | 说明 |
| :--- | :---: | :--- |
| `ALL_sep` 原始行数 | **7,988** | 原表已按一行一词头拆分，含多词性复现 |
| **最终去重有效词数** | **7,027** | 按 `A1 → A2 → B1 → B2` 最早出现级别去重，保留官方合并词性 |
| 分级分布 | `A1: 1,082` / `A2: 1,270` / `B1: 2,178` / `B2: 2,497` | — |
| 日常词频分布（词元聚合 Zipf） | `core: 1,154` / `common: 3,428` / `medium: 2,051` / `rare: 394` | 高频合集（`core+common`）共 4,582 词 |
| 含空格短语 / 连字符词 | `144 词` / `61 词` | 均为原表收录的常用短语与复合词（如 `climate change`, `bank account`, `brother-in-law`） |
| 重复词条 / 异常符号 | **0** / **0** | **PASS** |

### 5.2 特殊处理与过滤明细

1. **称谓与时间缩写规范化**：
   - `Dr.` / `Mr.` / `Mrs.` / `Ms.` 去除尾部句点归并入库；
   - `A.M.` / `P.M.` 规范化合并为带点小写 `a.m.` / `p.m.` 独立保留（`adv.`，A1），避免与 `be` 动词第一人称现在时 `am` 混同而丢失时间副词词性与语义独立性；
   - 在 `VOWEL_WHITELIST` 中补充 `cv`、`mrs`、`ph`、`pm`、`p.m.` 以完整保留 `CV`、`Mrs`、`pH`、`pm`、`p.m.`。
2. **明确剔除项（4 条，零合法缩写或正词误杀；已在 `build_cefrj.py` 内显式锁定）**：
   - 缩略词缀残片（3 条，语言学碎片）：`'m`、`'re`、`'s`；
   - 按纯字母打字练习业务规则剔除（1 条，含数字合法生活复合词）：`MP3 player`。

---

## 六、义务教育英语新课标（2022年版）全量审计报告

> **数据基准**：`附录3 分级词汇表（2022年版）.xlsx`（《义务教育英语课程标准（2022年版）》附录 3）  
> **构建脚本**：`pipeline/build_compulsory2022.py`（零第三方 Excel 依赖）  
> **最终产物**：`vocab/compulsory2022.json`（1,806 词）、`data/compulsory2022_all.txt`（1,806 行）

### 6.1 词数与分级统计

| 统计项 | 数值 | 说明 |
| :--- | :---: | :--- |
| 主词表标称 / 展开有效词数 | `二级 505 → 520` / `三级增量 1,095 → 1,125` | 按主词表优先去重，展开斜杠词、缩写全称与英美拼写变体 |
| 附表拓展有效词数 | **161** | 数词基/序数、月份星期、地理名称与派生词、机构缩写、节日文化专有名词 |
| **总去重有效词数** | **1,806** | 重复词条 **0** / 丢弃正词 **0**（**PASS**） |
| 日常词频分布（词元聚合 Zipf） | `core: 879` / `common: 771` / `medium: 134` / `rare: 22` | 高频合集占比 **91.4%**（1,650 / 1,806） |

### 6.2 特殊清洗与词性收口明细

1. **源表瑕疵与特殊格式修复**：
   - 修复 2 处源表折行/OCR 笔误：`policeman / policewoman (pl` + `policemen / policewomen)` 合并还原为 `policeman` / `policewoman`；`postman (pi. postmen)` 还原为 `postman`。
   - 展开 77 条含 `/`、括号全称、亲属别名与英美拼写的词条（如 `a/an`、`ad (=advertisement)`、`maths (=mathematics, AmE math)`、`mother (mum AmE mom)`、`centre (AmE center)`）。
   - 保留课标明确收录的 `a.m.`（因 2022 课标未单独收录无点时间缩写 `am`，保留 `a.m.` 以区分动词 `be (am, is, are)`），以及 `CPC` / `PRC` / `TCM`、`Teachers' Day`、`The United States of America` 等附表词条。
2. **义务教育教学词性收口**：
   - 2022 课标附录 3 原表未标注词性；为避免 WordNet 成人词典引入超纲动词词性（如把 `dog` / `father` / `school` / `table` / `chair` 标为 `v.`），管线优先采用 **CEFR-J（亚洲中小学教材语料）+ Oxford 5000** 官方学习者词性（覆盖 92.0%）并规范附表专有名词（`n.`）与数词（`other`），清除了 **352 个** 过宽动词标注（`v.` 从 859 收敛至 507）。

---

## 七、英语不规则动词专项（AAA–ABC）全量审计报告

> **数据基准**：`pipeline/irregular_verbs.py`（完整覆盖 2022 新课标 106 词 + CET-4/6 / Oxford 5000 / CEFR-J 进阶不规则动词）  
> **构建脚本**：`pipeline/build_irregular_deck.py`  
> **最终产物**：`vocab/irregular_verbs.json`（201 词）、`data/irregular_verbs_all.txt`（201 行三态对照）

### 7.1 四大教学规律分型与跨词库覆盖

| 变形规律 | 词数 | 代表例词 | 跨词库收录情况（严格动词词性门禁） |
| :--- | :---: | :--- | :--- |
| **AAA（三形同）** | **30** | `cut`, `put`, `cost`, `set` | 2022 新课标 **108 词** · CET-4/6 **179 词** · Oxford 5000 **152 词** · CEFR-J **163 词** |
| **ABB（后两同）** | **88** | `buy`, `bring`, `keep`, `make` | 已剔除各词库中非动词同形词误标（如五月 `May`、春天 `spring`、潮湿 `wet`） |
| **ABA（首尾同）** | **4** | `become`, `come`, `overcome`, `run` | — |
| **ABC（三形异）** | **79** | `be`, `go`, `write`, `speak` | — |

### 7.2 25 个双形态动词的英美 / 常用形分类规则

- **语法主语区分（1 词，始终保留）**：`be`（`was / were`）
- **明确英美高频偏好（12 词）**：9 个 `-t / -ed` 动词（`burn`, `dream`, `kneel`, `lean`, `leap`, `learn`, `smell`, `spell`, `spoil`）+ `get` (`gotten/got`)、`dive` (`dove/dived`)、`prove` (`proven/proved`)
- **现代主形 vs 书面/语境次形（12 词）**：`bear`, `clothe`, `dwell`, `knit`, `light`, `mow`, `saw`, `sew`, `sow`, `speed`, `swell`, `wet`（在「美式 / 英式」导出模式下自动输出最常用单形，切「全部」保留完整双形态）
