# English Vocab Filter（英语词库多维筛选器）— 项目工程文档

> **文档状态：** 线上发布定稿（`v2.3.1`）  
> **项目仓库：** https://github.com/zengtai/english-vocab-filter  
> **线上地址（GitHub Pages）：** https://zengtai.github.io/english-vocab-filter/  
> **全量数据审计报告（单一权威数据源）：** [DATA_AUDIT_REPORT.md](./DATA_AUDIT_REPORT.md)  
> **内置 6 大分组词库清单（`vocab/manifest.json`）：**
> - **中国大陆教育大纲**
>   - `vocab/compulsory2022.json`：义务教育英语新课标（2022 年版，**1,806** 词：`二级` 520 + `三级` 1,125 + `附表拓展` 161）
>   - `vocab/cet46.json`：大学英语四、六级（2016 修订版，**8,006** 词：`CET-4` 6,290 + `CET-6` 增量 1,716）
> - **国际通用分级词表**
>   - `vocab/oxford5000_uk.json`：Oxford 3000 & 5000 英式 BrE（**4,952** 词：CEFR `A1–C1`）
>   - `vocab/oxford5000_us.json`：American Oxford 3000 & 5000 美式 AmE（**4,952** 词：CEFR `A1–C1`）
>   - `vocab/cefr_j.json`：CEFR-J Wordlist Ver1.6（**7,027** 词：CEFR `A1–B2`）
> - **语法专题词库**
>   - `vocab/irregular_verbs.json`：英语不规则动词专项（**201** 词：`AAA` 30 / `ABB` 88 / `ABA` 4 / `ABC` 79）

---

## 1. 项目说明（Project Overview）

### 1.1 项目背景与定位

为英语学习者、教学出题以及键盘盲打训练（如 Monkeytype 自定义词库导入）提供一个**高准确度、多词库覆盖、支持多维交叉筛选与灵活导出**的纯静态在线英语词汇工作台。

项目以官方公开考试大纲与权威分级词表 PDF/Excel 为可信数据源，通过自动化数据清洗与通用语义增强管线（`pipeline/enricher.py`、`pipeline/irregular_verbs.py`）生成结构化词库 JSON（`vocab/*.json`）与分组词库清单（`vocab/manifest.json`），最终以纯静态 HTML/CSS/ES Modules 形态部署上线，零后端依赖、按需加载、首屏秒开。

### 1.2 核心功能特性

- **6 大分组词库按需切换**：通过 `vocab/manifest.json` 插件化注册与 `?deck=` URL 路由支持在 6 套词库间无缝切换，前端自动按词库特性适配专属筛选项与快捷方案。
- **零位移直出胶囊与分级筛选**：
  - 基础筛选：级别、词性（`n.` / `v.` / `adj.` / `adv.` / `other`）、日常使用频次（`wordfreq` 词元聚合 Zipf：`高频 / 中频 / 低频`）、关键词匹配、单词长度范围、不规则动词按所属大纲交叉筛选；
  - 进阶筛选：首字母（`A–Z`）、15 个拼音排序场景主题、词缀快捷标签（支持 `常用 / A–Z` 排序切换）；
  - 专业筛选与打字练习专项：词条形态、特殊符号策略（`保留原词 / 过滤含符号词 / 剥离符号`）、英美拼写 4 层语法分化与美/英体系偏好、正则匹配、以及独立提级的打字练习专项（左手/右手/基准行/交替敲击等）。
- **不规则动词专项三态导出**：独立收录 201 词并标注跨词库归属（2022 新课标 / CET-4/6 / Oxford 5000 / CEFR-J）；表格独立展示「过去式 / 过去分词」双列；复制预览支持原形 / 过去式 / 过去分词多选组合、自动省略重复的对照排版与美式/英式/全部变体偏好。
- **三视图首屏自适应与多格式导出**：提供 `词汇详情`、`词卡浏览` 与右置 `复制预览` 三视图，自动适配主流 PC 首屏可视高度；支持点击词条即复制、表格列头排序、右下角页码跳转、快捷键（`← / →`、` / `）、一键复制、防重名 `.txt` 下载、Excel 兼容 UTF-8 BOM `.csv` 导出及带随机种子的分享链接。
- **12 套 VS Code 热门主题**：默认采用 **GitHub Primer Light / GitHub Dark Dimmed**，内置可拖动/最小化的配色悬浮面板（6 浅 + 6 深，明暗独立记忆、首屏防闪烁）。

### 1.3 与官方大纲/词表的口径说明（面向用户公示）

1. **CET-4/6 派生词展开与六级增量去重**：
   官方 2016 大纲正文实录 **5,377** 行主词头（四级 4,114 / 六级 1,263）；本工具展开同行派生词与括号/斜杠英美变体并纠偏 7 处原表错拼与 7 处空格粘连，净得 **8,006 词**（`CET-4` **6,290** + `CET-6` 增量 **1,716**）。凡四级已收录词条在六级中严格去重，同时支持一键切换「仅看主词头」。
2. **学习者教学词性收口**：
   Oxford 5000 与 CEFR-J 完整保留官方词性；2022 义务教育新课标与 CET-4/6 原表未列词性，管线已优先采用 **Oxford 5000 / CEFR-J** 官方学习者词性收口（未覆盖词回退 WordNet），清除 WordNet 成人词典引入的极罕见/冷门动词义项（如把 `dog`、`father`、`school`、`table` 标为 `v.`）。
3. **词元聚合 Zipf 词频**：
   采用 `wordfreq` 词元聚合 Zipf（按词性合并原形、英美变体及复数/时态/分词/比较级线性概率后再换算 Zipf），避免 `firework/fireworks` 等词因单复数拆分被误判为低频。
4. **特殊符号与重音词条保留**：
   各词库忠实保留原表合法连字符、撇号、空格短语及重音词（如 `ice-cream`、`ice cream`、`o'clock`、`coup d'état`、`résumé`、`a.m.`、`p.m.`），由前端提供「保留 / 过滤 / 剥离」三档开关按需处理。

---

## 2. 数据处理管线架构（Data Pipeline）

```text
[官方源表: 2022新课标 Excel / CET-4/6 PDF / Oxford 4份PDF / CEFR-J Excel / 不规则动词权威表]
        │
        ▼ (1. 专用解析与源表纠偏)
        │    - build_cet46_pipeline.py : 坐标聚类重组、'G'->'-'与私有区编码修复、7处错拼纠偏、7处空格粘连还原
        │    - build_oxford.py         : 折行词性合并、同形序号剥离、最早 CEFR 级别去重
        │    - build_cefrj.py          : ALL_sep 拆分表解析、称谓与 a.m./p.m. 规范化、仅剔除 4 条非词/含数字项
        │    - build_compulsory2022.py : 主表+附表解析、OCR笔误修复、斜杠/括号展开
        │    - build_irregular_deck.py : 201 词 AAA/ABB/ABA/ABC 规律分型 + 跨词库归属交叉标注
        ▼
[通用增强引擎: pipeline/enricher.py + pipeline/irregular_verbs.py]
        │    - 词性收口（官方词性 / 学习者词性优先 + WordNet 回退）
        │    - 词元聚合 Zipf 日常词频（core / common / medium / rare）
        │    - SemCor 主义项门禁 15 场景主题分类
        │    - 英美拼写 4 层分类（spelling / style / semantic / grammar）
        │    - 严格动词词性门禁不规则动词三态标注
        ▼
[vocab/*.json (6 套词库)] ──► [vocab/manifest.json] ──► [纯静态前端工作台 (index.html + js/ + styles/)]
```

---

## 3. 变更与架构决策记录（Changelog & ADR）

| 版本 / 阶段 | 变更内容 | 核心决策（ADR） |
| :--- | :--- | :--- |
| **v0.1 – v0.4** | 完成 CET-4/6 解锁 PDF 坐标聚类解析、WordNet 语义增强、字体 `'G'` 与私有区编码修复、括号/斜杠统一展开。 | 回归源 PDF 建立端到端可追溯管线；将特殊符号处理下放为前端「保留 / 过滤 / 剥离」三档可选开关。 |
| **v1.2 – v1.3** | 纠偏 7 处原表错拼与 7 处空格粘连（定格 **8,006 词**）；建立 329 词英美 4 层语法分类；重构 15 高精度场景主题并引入 `wordfreq` Zipf 频次。 | 引入 `EXACT_TOKEN_OVERRIDES` 精确纠偏；采用纯离线 `wordfreq` + SemCor 主义项门禁兼顾实用性与零后端架构。 |
| **v1.4** | 抽离通用增强引擎 `pipeline/enricher.py` 与 `vocab/manifest.json` 插件化架构；接入 Oxford 3000 & 5000 英/美双版；项目更名为 `english-vocab-filter`。 | 采用 `manifest.json` + 独立词库 JSON 按需加载 + `?deck=` 路由，新增词库零改前端代码。 |
| **v2.0 – v2.1** | 按 Figma 设计稿重构双栏工作台与 ES Modules（`core.js` / `app.js`）；接入 CEFR-J Ver1.6；升级三视图首屏自适应、零位移胶囊与词元聚合 Zipf。 | 合并形态变化概率计算词元级 Zipf，并将频次标签中性化为「高频 / 中频 / 低频」；采用方案 A 干净默认态（未选即全部，复点取消）。 |
| **v2.2** | 默认配色切换为 **GitHub Primer Light / GitHub Dark Dimmed**，新增 `js/themes.js` 内置 **12 套 VS Code 热门主题**可拖动悬浮面板；优化固定槽位滚动条与 WAAPI 手风琴动效。 | 长期阅读以高对比度、低疲劳编辑器配色为基准；`<head>` 同步恢复缓存 Token 消除首屏闪烁。 |
| **v2.3** | 接入 **2022 义务教育新课标（1,806 词）**与 **英语不规则动词专项（201 词）**；词库下拉升级为 3 大分组；重整基础/进阶/专业筛选层级与移动端单行顶栏；新增 UTF-8 BOM `.csv` 导出与统一只读 KPI 条。 | 将不规则动词拆为独立语法专题词库并在其余词库施加严格动词词性门禁，兼顾普通词库清爽度与专项三态练习导出需求。 |
| **v2.3.1** | CET-4/6 全面应用 Oxford 5000 / CEFR-J 学习者词性收口（清除 1,084 个冷门动词标注）；CEFR-J 保留独立 `a.m.` / `p.m.`（`7,027` 词）；完善全 6 词库审计报告严谨表述。 | 以学习者词典词性为高优先级收敛无词性原表，同时保留时间副词 `a.m.` / `p.m.` 以区分动词 `am`。 |

---

## 4. 数据审计与质量校验

全 6 套词库的分级统计、错拼纠偏明细、CEFR-J 4 条过滤清单、2022 新课标与 CET-4/6 词性收口统计、以及不规则动词 25 组双形态英美分类规则均统一维护在 **[DATA_AUDIT_REPORT.md](./DATA_AUDIT_REPORT.md)**，避免文档间数据重复与口径漂移。

---

## 5. 线上发布验收标准（Release Acceptance Criteria）

### 5.1 数据层验收（Data Quality）
- [x] **全 6 套词库源头可追溯**：`compulsory2022.json`（1,806）、`cet46.json`（8,006）、`oxford5000_uk.json`（4,952）、`oxford5000_us.json`（4,952）、`cefr_j.json`（7,027）、`irregular_verbs.json`（201）均由管线脚本生成，`vocab/manifest.json` 分组完整。
- [x] **零重复与零乱码**：各词库大小写不敏感重复词条 `0` 条、孤立 `'G'` / 私有区字符残留 `0` 条。
- [x] **跨词库一致性**：`irregular_verbs.json` 内 `in_decks` 计数与各词库 `is_irregular`（2022 新课标 108 / CET-4/6 179 / Oxford 152 / CEFR-J 163）100% 对齐。

### 5.2 前端功能与交互验收（Functional & UX）
- [x] **按需加载与缓存控制**：通过 `./vocab/manifest.json` 按需加载词库 JSON（带 `DATA_VERSION` 版本参数破缓存、内存缓存与 `?deck=` 路由）。
- [x] **三视图首屏自适应与零位移**：`词汇详情` / `词卡浏览` / 右置 `复制预览` 切换高度一致、列宽稳定；侧栏胶囊选中与计数更新零布局跳动。
- [x] **导出与分享兼容**：支持一键复制、防重名 `.txt` 下载、UTF-8 BOM `.csv` 导出、不规则动词三态对照/全形态展开导出及可复现随机种子链接。
- [x] **主题与响应式**：12 套 VS Code 浅/深主题对比度达标，移动端单行图标顶栏与双视图切换无横向溢出。

### 5.3 合规、反馈与 SEO / GEO 验收（Documentation & Discoverability）
- [x] **用户侧差异公示**：页面内嵌 4 页可视化数据概览，实时展示词量、词频、符号与词性分布及词性来源说明。
- [x] **反馈与纠错闭环**：顶栏接入 GitHub Issues 入口，自动附带版本号与当前筛选上下文预填 Issue。
- [x] **SEO & GEO 优化**：配置 `canonical`、Open Graph、Twitter Card、内联 SVG Favicon 与 `JSON-LD`（`WebApplication` + `Dataset` + `FAQPage`），并配套根目录 `robots.txt`、`sitemap.xml` 与 `llms.txt`。
