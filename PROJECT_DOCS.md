# English Vocab Filter（英语词库多维筛选器）— 项目工程文档

> **文档状态：** 线上发布定稿（v1.3.0）  
> **项目仓库：** https://github.com/zengtai/english-vocab-filter  
> **线上地址（GitHub Pages）：** https://zengtai.github.io/english-vocab-filter/  
> **内置词库清单（`vocab/manifest.json`）：**
> - `vocab/cet46.json`：CET-4/6（2016修订版，**8,006** 词：CET-4 **6,290** + CET-6 增量 **1,716**）
> - `vocab/oxford5000_uk.json`：Oxford 3000 & 5000 英式 BrE（**4,952** 词：CEFR `A1–C1`）
> - `vocab/oxford5000_us.json`：American Oxford 3000 & 5000 美式 AmE（**4,952** 词：CEFR `A1–C1`）

---

## 1. 项目说明（Project Overview）

### 1.1 项目背景与定位

为英语学习者及键盘盲打训练（如 Monkeytype 自定义词库导入）提供一个**高准确度、全量覆盖、支持多维交叉筛选与自定义符号处理**的大学英语四六级在线词汇筛选工具。

项目以官方公开考试大纲与权威分级词表 PDF 为唯一可信数据源，通过自动化数据清洗与通用语义增强管线（`pipeline/enricher.py`）生成结构化词库 JSON（`vocab/*.json`）与词库注册清单（`vocab/manifest.json`），最终以纯静态 Web 应用形态部署上线，零后端依赖、按需加载、首屏秒开。

### 1.2 核心功能特性

- **级别精准切换：** 支持 `CET-4`（6,294 词）、`CET-6`（1,718 个六级增量词）及全量词库（8,012 词）筛选。
- **多维实时交叉过滤：**
  - 首字母索引（`A–Z` 快捷定位）
  - 词长筛选（按字母数量范围精确筛选）
  - 词性筛选（`n.` / `v.` / `adj.` / `adv.` / `other`，选项内动态显示匹配词数）
  - 主题筛选（基于 WordNet 语义域聚类，选项内动态显示匹配词数）
  - 词缀筛选（常用前缀/后缀分组检索）
- **特殊符号与重音词条自定义策略（前端可配置）：**
  - `保留原词`：完整保留连字符复合词（如 `air-conditioning`）、撇号词（如 `o'clock`）、外来借词短语（`coup d'état`）及重音词（`cliché`、`résumé`）。
  - `过滤含符号词`：剔除所有包含 `-`、`'`、空格或非 ASCII 重音字符的词条，输出纯英文字母词表。
  - `剥离符号`：去除词中连字符/撇号并还原重音字母为 ASCII，自动与现有词表去重合并，专为纯字母高速盲打设计。
- **多格式导出与复习辅助：** 支持一键复制空格/换行分隔文本（直连 Monkeytype Custom 词库格式）、下载 `.txt` 文件、按组分页复习（如每组 100 词）、随机定量抽样以及“全部转小写（免按 Shift）”开关。

### 1.3 与官方纸质/PDF大纲的差异说明（面向最终用户公示）

1. **词条统计口径差异（包含派生词与英美变体）：**  
   官方大纲按核心词头（Headwords，共提取出 **5,377** 个独立主词头，其中四级 4,114 个、六级 1,263 个）统计；本工具已将大纲词条中括号、斜杠附带的常见派生词与英美拼写变体（例如 `act(or)` 展开为 `act` 与 `actor`、`colo(u)r` 展开为 `color` 与 `colour`）拆分为独立词条，总词量扩展至 **7,930 词**，更贴合真实阅读与拼写练习场景。
2. **六级词汇去重口径：**  
   凡在四级大纲中已收录的词汇（含派生词），在六级词表中均已去重剔除；本工具中的 `CET-6`（1,708 词）严格代表**六级新增增量词汇**，而非四六级合集。
3. **特殊符号与外来借词兼容：**  
   原表中的连字符复合词、撇号词、借词短语及重音外来词均已完整保留，用户可通过筛选器按需选择“保留原词 / 过滤含符号词 / 剥离符号”。
4. **词性与主题标签来源：**  
   原始大纲仅包含拼写与分级，不含语义主题分类；页面内的词性（POS）与主题（Topic）标签由 NLTK WordNet 词典自动映射生成，部分一词多义词可能仅覆盖其主要义项，仅供参考。

---

## 2. 数据处理管线架构（Data Pipeline）

```text
[词汇表－cet46_unlocked.pdf]
       │
       ▼ (1. 坐标聚类与 PDF 字体编码修复: extract_page_rows & to_halfwidth)
       │    - 重组第 101–130 页右侧派生词列的竖排单字母堆叠
       │    - 归并孤立成行的六级标记 '★' 至对应主词头行
       │    - 修复私有区编码 \U001001b3 -> ' (o'clock, coup d'état)
       │    - 修复小写字母间误映射的 'G' -> '-' (21 个连字符复合词)
       ▼
[原始结构化词条流: 7,888 条 / 5,377 主词头]
       │
       ▼ (2. 大纲特殊排版展开: expand_cell_variants)
       │    - 借词短语保护: coup(d'état) -> coup d'état
       │    - 统一括号缀合展开 (79 组): colo(u)r -> color, colour; exam(ination) -> exam, examination
       │    - 多词/斜杠变体拆分 (130 组): airplane/aeroplane -> airplane, aeroplane
       │    - 拦截后缀残片 (15 类): Ger, Gyse, Gise, Gsation, sing 等
       ▼
[标准化独立候选词]
       │
       ▼ (3. 合法性校验与跨级去重: is_valid_word)
       │    - 字符集校验（含拉丁重音字母）+ 缩写白名单（BBQ/TV 等）+ 长度上限（<=22）
       │    - 跨级去重（CET-4 优先级高于 CET-6）
       ▼
[WordNet 语义增强: lookup_pos_and_topics]
       │    - 原词 / 词形还原 / 复合词下划线拆分回退查询词性与 Top-3 主题
       │    - 写入 has_symbol 与 is_headword 布尔标记
       ▼
[vocab/cet46.json (8,006 词) + vocab/oxford5000_*.json] ──► [vocab/manifest.json] ──► [纯静态前端多词库筛选页 (index.html)]
```

---

## 3. 变更与架构决策记录（Changelog & ADR）

| 版本 / 阶段                       | 变更内容                                                                                                              | 变更原因与发现的问题                                                                                                                                                                                                                                                                     | 最终决策（ADR）                                                                                                                                                                                                                                              |
| :-------------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v0.1 (初始提取)**               | 编写 `parse_cet46_final.py` 按坐标解析解锁版 PDF 文本。                                                               | 原始 PDF 存在排版特殊性：第 101–130 页右侧派生词存在竖排单字母堆叠，部分六级 `★` 标记孤立成行。                                                                                                                                                                                          | 采用坐标聚类重组竖排单字母，并将孤立 `★` 向下归并；提取出 5,377 主词头与 7,888 全量词条，确立原始基准。                                                                                                                                                      |
| **v0.2 (语义增强)**               | 引入 NLTK WordNet 编写 `enrich_for_monkeytype.py`，生成首版 `cet46_enriched.json`（7,760 词）。                       | 前端需要类似 EVP 的词性与主题多维筛选；Windows 代理环境下 NLTK 下载触发 `pathsec` 拦截。                                                                                                                                                                                                 | 在脚本头部注入 `NLTK_ALLOW_PROXIED_URLOPEN=1`；结合词形还原（Lemmatization）与复合词拆分回退提升 WordNet 命中率。                                                                                                                                            |
| **v0.3 (前端交互升级)**           | 增加浅色模式、动态计数下拉框、扩充词缀分组筛选及 `.alpha-btn` 字体优化。                                              | 深色模式长时间练习易视觉疲劳；用户在筛选前无法预知各分类下的可用词量。                                                                                                                                                                                                                   | 新增浅色主题切换；在下拉菜单选项中动态渲染实时匹配词数；优化首字母按钮字体对比度。                                                                                                                                                                           |
| **v0.4 (特殊字符审计与溯源重构)** | 重构 `build_cet46_pipeline.py`，直接从解锁 PDF 溯源提取并修复字体映射与括号展开逻辑；将特殊符号处理下放为前端可选项。 | 审计旧版产物时发现 3 类数据缺陷：<br>1. PDF 字体将 `-` 误映为 `G`（如 `airGconditioning`），私有区编码 `\U001001b3` 未还原；<br>2. 同单元格空格/斜杠多词未拆分导致 38 条记录被整体丢弃；<br>3. 词中括号（如 `colo(u)r`）及缩略词括号（如 `exam(ination)`）展开规则不统一导致漏词或碎片。 | **核心决策：**<br>1. 回归源 PDF 重建端到端管线，修复 `'G'` 与私有区编码，统一所有括号为 `[无括号形, 含括号形]` 展开；<br>2. 完整保留合法含符号/重音词条（25 词），由前端提供“保留/过滤/剥离”三档开关；<br>3. 最终词库扩充至 **7,930 词**并通过全量回归质检。 |
| **v1.2 (拼写纠偏与语法分层升级)** | 修正 7 处原表括号/斜杠机械展开产生的错拼（`jewel(l)ery`→`jewelry/jewellery`、剔除 `honourary`/`humourous`/`glamourous`/`instalation`/`sobre`/`Celcius`）；补齐 13 组/词漏标英美差异；前端新增 4 类语言学分层筛选、美/英体系偏好、4 页图表说明与 4 档字号缩放。 | 逐条人工复核英美差异词时发现：原 PDF 部分括号/斜杠印刷本身不规范，机械展开会生成非标准错词；且 `practice/practise`（n./v. 语法区分）与 `check/cheque`（语义分化）不应与普通纯拼写变体混为一谈。 | **核心决策：**<br>1. 引入 `EXACT_TOKEN_OVERRIDES` 纠偏 7 处错拼，最终词库定格为 **8,006 词**；<br>2. 为 329 个英美差异词建立 `spelling / grammar / semantic / style` 四层分类与 `US / UK / BOTH / SINGLE` 体系标记，前端支持偏好美式/英式一键过滤与卡片级语法提示。 |
| **v1.3 (场景主题重构、多选组合与日常词频分层)** | 重构 WordNet 主题分类（SemCor 主义项门禁 + 上位词树拆分为 15 个高精度具体场景）；引入 `wordfreq` Zipf 日常词频四档筛选（核心 840 / 常用 3,106 / 中频 3,531 / 生僻 529）与排序；修复 7 处 PDF 空格粘连词；新增首字母/词性/词缀多选组合与已启用筛选重置条；将定位通用化为多场景英语词汇筛选工具。 | 实际使用发现：原始 WordNet `lexname` 分类过宽且受冷门义项污染；实用向用户希望区分日常高频词与生僻词；多条件筛选时需直观查看和重置条件。 | **核心决策：**<br>1. 采用纯离线零成本 `wordfreq` Zipf 词频与 SemCor 主义项门禁，兼顾实用性与零后端架构；<br>2. 保持同维度多选 `OR`、跨维度 `AND` 的一致交互；<br>3. 前端视觉聚焦通用词汇筛选与导出，SEO/GEO 覆盖复习、打印、出题与打字练习等多场景。 |
| **v1.4 (插件化多词库架构、接入 Oxford 3000/5000 与更名)** | 抽离通用增强引擎 `pipeline/enricher.py` 与通用构建脚手架 `pipeline/build_from_list.py`；新增 `vocab/manifest.json` 插件化按需加载架构，并将 `cet46_enriched.json` 规范迁移为 `vocab/cet46.json`；编写 `pipeline/build_oxford.py` 接入牛津官方 Oxford 3000 & 5000 英式/美式双版（各 4,952 词，CEFR `A1–C1`）；项目正式更名为 `english-vocab-filter`。 | 为支持后续持续扩展 TEM-4/8、IELTS、TOEFL 等更多词库，需解耦前端与单一词表，并保持牛津官方英/美两版独立原貌。 | **核心决策：**<br>1. 采用方案 A（`vocab/manifest.json` + 独立词库 JSON 按需加载 + `?deck=` 路由），新增词库零改前端；<br>2. 英美两版 Oxford 词库独立建库，保留牛津官方词性与 CEFR 分级，支持一键切仅 Oxford 3000 核心词；<br>3. 全项目统一更名为 `english-vocab-filter`，并完善全量数据审计报告 `DATA_AUDIT_REPORT.md`。 |

---

## 4. 测试与数据审计记录（Test & Audit Log）

### 4.1 最终构建定稿数据统计（`build_cet46_pipeline.py` 实测输出）

| 统计项                               | 实测结果                                                 | 校验状态                         |
| :----------------------------------- | :------------------------------------------------------- | :------------------------------- |
| **阶段一：原始主词头（不含派生词）** | **5,377 词**（CET-4: `4,114` / CET-6: `1,263`）          | PASS（与大纲原表结构 100% 对齐） |
| **阶段一：原始全量词条（含派生词）** | **7,888 条**（CET-4: `6,194` / CET-6: `1,694`）          | PASS                             |
| **阶段二：最终有效增强词库总词数**   | **8,006 词**（在 8,012 基础上纠偏 7 处原表错拼并补回标准 `jewelry`） | PASS                             |
| **阶段二：CET-4 有效词数**           | **6,290 词**                                             | PASS                             |
| **阶段二：CET-6 新增增量有效词数**   | **1,716 词**                                             | PASS                             |
| **阶段二：英美拼写与语法分层词数**   | **329 词**（纯拼写 269 / 风格 42 / 语义 14 / 语法 4）    | PASS                             |
| **自动化回归质检：孤立 `'G'` 乱码**  | **0 条**                                                 | PASS                             |
| **自动化回归质检：私有区字符残留**   | **0 条**                                                 | PASS                             |

### 4.2 特殊处理词条完整审计清单（归档备查）

1. **修复 PDF 字体 `'G'` 错位连字符（21 词）：**  
   `air-conditioning`, `air-conditioner`, `best-seller`, `best-selling`, `brand-new`, `cell-phone`, `clear-cut`, `semi-colon`, `easy-going`, `high-tech`, `ice-cream`, `living-room`, `middle-class`, `old-fashioned`, `second-hand`, `so-called`, `up-to-date`, `well-being`, `well-known`, `well-off`, `x-ray`
2. **修复 PDF 私有区编码 `\U001001b3`（2 词）：**  
   `★coup(d\U001001b3état)` $\rightarrow$ `coup d'état`；`o\U001001b3clock` $\rightarrow$ `o'clock`
3. **整体借词短语保护（1 词）：**  
   `coup(d'état)` $\rightarrow$ `coup d'état`（避免按空格拆分为半截 `d'état`）
4. **括号缀合展开（79 组，含英美拼写与缩略词全拼）：**  
   涵盖 `afterward(s)`、`ag(e)ing`、`alumin(i)um`、`armo(u)r`、`auto(mobile)`、`ax(e)`、`behavio(u)r`、`colo(u)r`、`dad(dy)`、`encyclop(a)edia`、`exam(ination)`、`favo(u)r`、`fulfil(l)`、`gym(nasium)`、`hono(u)r`、`humo(u)r`、`jewel(l)ery`、`judg(e)ment`、`labo(u)r`、`math(ematics)`、`mom(my)`、`neighbo(u)r`、`photo(graph)`、`program(me)`、`skil(l)ful`、`stor(e)y`、`toward(s)`、`wag(g)on`、`wool(l)en` 等全部 79 组变体。
5. **同单元格多词/斜杠拆分（130 组）：**  
   涵盖 `a/an`、`administer/administrate`、`airplane/aeroplane`、`barbecue/BBQ`、`bicycle/bike`、`check 2/cheque`、`disk/disc`、`esthetic/aesthetic`、`gasoline/petrol`、`gray/grey`、`inquire/enquire`、`maneuver/manoeuvre`、`plough/plow`、`skeptical/sceptical`、`sulfur/sulphur`、`television/TV`、`tyre/tire` 等全部 130 组并行词条。
6. **最终保留含连字符 / 撇号 / 空格 / 重音字母词条（25 词）：**  
   `air-conditioning`, `air-conditioner`, `best-seller`, `best-selling`, `brand-new`, `cell-phone`, `clear-cut`, `cliché`, `semi-colon`, `coup d'état`, `easy-going`, `high-tech`, `ice-cream`, `living-room`, `middle-class`, `o'clock`, `old-fashioned`, `résumé`, `second-hand`, `so-called`, `up-to-date`, `well-being`, `well-known`, `well-off`, `x-ray`（其中重音词 3 词：`cliché`、`coup d'état`、`résumé`）。
7. **拦截噪声/排版残片去重列表（15 类，零正词误杀）：**  
   `Ger`, `Gyse`, `Gise`, `Gsation`, `Gcius`, `Gtre`, `Gxion`, `Gsy`, `Gce`, `Giser`, `Gbre`, `Gsational`, `Gice`, `sing`, `Gre`（均为大纲括号内英式拼写后缀提示残片或语法标注）。

---

## 5. 线上发布验收标准（Release Acceptance Criteria）

部署至生产环境前，需逐项确认以下全部条目已打勾通过：

### 5.1 数据层验收（Data Quality）

- [x] **源头可追溯：** `vocab/cet46.json`、`vocab/oxford5000_uk.json`、`vocab/oxford5000_us.json` 均由管线脚本直接从官方源 PDF 生成，全量审计明细已归档至 `DATA_AUDIT_REPORT.md`。
- [x] **数量与结构准确：** 总词数 `8,012` 词（CET-4 `6,294` 词 + CET-6 增量 `1,718` 词），原始主词头 `5,377` 词与 PDF 源表逐行对齐（零漏行、零截断）。
- [x] **零乱码与零误删：** 孤立 `'G'` 乱码 `0` 条、私有区字符残留 `0` 条、噪声丢弃 `0` 条、`sing` / `practice` 等核心词均完整入库。

### 5.2 前端功能与交互验收（Functional & UX）

- [x] **路径与加载：** 通过相对路径 `./vocab/manifest.json` 按需加载各词库 JSON（含内存缓存与 `?deck=` 路由），自动加载失败时在提示条内提供兜底手动选择按钮。
- [x] **符号处理模式联动：** 切换“保留原词 / 过滤含符号词 / 剥离符号”及“全部转小写”时，可用词库总数、命中数、导出数与各筛选下拉框计数同步更新，且“剥离符号”模式下无重复词条。
- [x] **导出格式兼容：** 支持全部导出、按组分页复习与随机定量抽样，复制或下载 `.txt` 后输出纯空格/换行分隔文本，可直接粘贴至 Monkeytype Custom 输入框开始盲打训练。
- [x] **主题与响应式：** 深色与浅色模式下文本、下拉框计数与 `.alpha-btn` 字母按钮对比度清晰；桌面端与移动端窄屏无横向溢出。

### 5.3 合规、反馈与 SEO / GEO 验收（Documentation & Discoverability）

- [x] **用户侧差异公示：** 网页顶部已通过 4 页可视化图表 + 精简文案展示“与考试大纲词表的差异说明”（词量与口径、英美拼写与语法分层、25 词特殊符号明细、WordNet 实时词性分布）。
- [x] **反馈与纠错闭环：** 页面右上角与页脚均接入 GitHub Issues 反馈入口（`https://github.com/zengtai/english-vocab-filter/issues`），支持自动附带版本号与当前筛选上下文预填 Issue。
- [x] **SEO & GEO 优化：** 页面已配置 `canonical`、Open Graph、Twitter Card、内联 SVG Favicon 及 `JSON-LD`（`WebApplication` + `Dataset` + `FAQPage`），并配套根目录 `robots.txt`、`sitemap.xml` 与 `llms.txt`。
