# English Vocab Filter · 英语词库多维筛选器

纯静态、零后端的多词库英语词汇筛选与导出工作台，首屏秒开。目前已内置 **6 大分组词库**——**义务教育英语新课标（2022年版 · 1,806 词）**、**大学英语四、六级（CET-4/6 · 8,006 词）**、**牛津官方 Oxford 3000 & 5000（英式/美式各 4,952 词）**、**CEFR-J Wordlist Ver1.6（7,027 词）** 与 **英语不规则动词专项（201 词）**，采用插件化词库架构方便随时扩展。筛选结果支持一键复制、下载 `.txt` 或导出 Excel 兼容 `.csv`，适用于单词复习、制作打印词表、编写练习题、导入记忆卡片工具（如 Anki / Notion），或作为打字练习网站的自定义练习文本。

- **在线使用（GitHub Pages）**：https://zengtai.github.io/english-vocab-filter/
- **配套 Chrome 扩展（Typing Voice & Vocab）**：[在 Chrome 应用商店免费安装](https://chromewebstore.google.com/detail/typing-voice-vocab/caeficghjmlajplnpcfabagpfdefheaj?utm_source=english_vocab_filter)（在 Monkeytype / keybr 练习复制出的词表时自动播报离线美/英发音、练后弹出中英释义与生词本）
- **项目仓库**：https://github.com/zengtai/english-vocab-filter
- **词条纠错 / 问题反馈**：[提交 GitHub Issue](https://github.com/zengtai/english-vocab-filter/issues/new)

---

## 核心功能

- **双栏工作台与 12 套 VS Code 热门主题（v2.3）**：默认采用 **GitHub Primer Light / GitHub Dark Dimmed** 配色，顶栏内置可拖动/最小化的「配色」面板（含 6 套浅色 + 6 套深色 VS Code 热门主题，明暗偏好独立记忆、首屏零闪烁）；桌面端侧栏采用固定槽位极细滚动条与丝滑手风琴动画，记忆各折叠面板展开状态。
- **零位移直出胶囊筛选与精准分级**：级别、词性、日常使用频次、首字母、词条形态、特殊符号与英美拼写均采用固定列网格胶囊直出（默认 0 选中块，再次点击取消，计数变化零跳动）；支持 6 大分组词库自由切换。
- **不规则动词专项与多形态导出**：独立收录 201 个不规则动词，按 `AAA / ABB / ABA / ABC` 四大规律分级，支持按所属大纲（2022 新课标 / CET-4/6 / Oxford 5000 / CEFR-J）交叉筛选、独立「过去式 / 过去分词」双列查看，并在「复制预览」中支持原形/过去式/过去分词多选组合、自动省略重复的对照排版与美式/英式/全部变体偏好。
- **词元聚合频次与语言学筛选**：基于 `wordfreq` 词元聚合 Zipf 词频划分 **高频 / 中频 / 低频**（自动合并复数/时态/分词，避免误判）；提供拼音排序的 15 个场景主题、支持常用/A–Z 切换的词缀快捷标签、正则匹配、以及独立的 **打字练习专项**。
- **三视图首屏自适应与高效交互**：提供 `词汇详情`、`词卡浏览` 与右置 `复制预览` 三视图，自动贴合主流 PC 屏幕首屏可视高度；支持点击词条直接复制、点击表格列头（长度/标注）切换排序、右下角页码跳转及键盘快捷键（`← / →` 翻页、`/` 快速搜索）。
- **灵活导出与方案管理**：支持全部命中 / 固定分组 / 随机抽样（带可复现随机种子分享链接）、自定义方案本地保存与 JSON 备份、一键复制词表、防重名 `.txt` 下载及带 UTF-8 BOM 的结构化 `.csv` 导出；支持 4 档全局字号缩放与 4 页可视化数据概览。

---

## 常见使用场景

1. **按条件整理学习/打印词表**：组合筛选级别、词性、场景主题或首字母，切换换行分隔并下载 `.txt`，方便排版打印或导入表格/背词软件。
2. **教学与出题组卷**：利用「英美拼写与语法分层」筛选 `practice/practise`、`check/cheque` 等易混词，或按词缀批量提取同构词用于出题。
3. **打字练习自定义文本**：选择「按组分页（每组 100 词）」或「随机抽样」，按需过滤/剥离特殊符号并勾选「全部转小写」，点击「复制文本」粘贴到支持自定义文本的打字练习网站即可边练打字边复习。

---

## 内置词库清单（`vocab/manifest.json`）

| 词库名称 | ID / URL 参数 | 词数 | 分级与说明 |
| :--- | :--- | :---: | :--- |
| **大学英语四、六级 (CET-4 / CET-6)** | `?deck=cet46` | **8,006** | `CET-4` (6,290) + `CET-6 增量` (1,716)，支持仅看主词头 |
| **Oxford 3000 & 5000 (英式 BrE)** | `?deck=oxford5000_uk` | **4,952** | `A1` (899) / `A2` (793) / `B1` (690) / `B2` (1,296) / `C1` (1,274)，支持一键切仅 Oxford 3000 (2,980 词) |
| **American Oxford 3000 & 5000 (美式 AmE)** | `?deck=oxford5000_us` | **4,952** | `A1` (898) / `A2` (793) / `B1` (691) / `B2` (1,296) / `C1` (1,274)，支持一键切仅 American Oxford 3000 (2,979 词) |
| **CEFR-J Wordlist Ver1.6 (A1–B2)** | `?deck=cefr_j` | **7,027** | `A1` (1,082) / `A2` (1,270) / `B1` (2,178) / `B2` (2,497)，源自 `ALL_sep` 表并保留官方词性 |
| **义务教育英语新课标 (2022年版)** | `?deck=compulsory2022` | **1,806** | `二级（小学）` (520) / `三级（初中）` (1,125) / `附表拓展` (161)，含数词、月份星期、地理、缩写与节日文化 |
| **英语不规则动词专项 (AAA–ABC)** | `?deck=irregular_verbs` | **201** | `AAA` (30) / `ABB` (88) / `ABA` (4) / `ABC` (79)，标注跨词库收录情况并支持三态对照 / 展开全形态导出 |

---

## 目录结构

```text
english-vocab-filter/
├── index.html                  # 纯静态多词库筛选与导出工作台（按需加载 vocab/manifest.json）
├── styles/app.css              # Notion 风格设计系统样式表（浅色/深色双主题 + 首屏自适应）
├── js/
│   ├── core.js                 # 纯函数筛选、排序、抽样、三形态序列化与 URL 编解码引擎
│   ├── themes.js               # 12 套 VS Code 热门明暗主题注册表与悬浮切换面板
│   └── app.js                  # 状态管理、DOM 渲染、自定义下拉、CSV/TXT 导出与快捷键交互
├── vocab/
│   ├── manifest.json           # 分组词库插件注册清单（新增词库只需注册此处，零改前端）
│   ├── compulsory2022.json     # 义务教育英语新课标 2022 版（1,806 词）
│   ├── cet46.json              # CET-4/6 增强词库（8,006 词）
│   ├── oxford5000_uk.json      # Oxford 3000 & 5000 英式版（4,952 词）
│   ├── oxford5000_us.json      # American Oxford 3000 & 5000 美式版（4,952 词）
│   ├── cefr_j.json             # CEFR-J Wordlist Ver1.6（7,027 词）
│   └── irregular_verbs.json    # 英语不规则动词专项（201 词）
├── pipeline/
│   ├── enricher.py             # 词库无关的通用增强引擎（WordNet、词元聚合 Zipf、英美分层）
│   ├── irregular_verbs.py      # 201 词权威不规则动词表与 AAA/ABB/ABA/ABC 规律分型引擎
│   ├── build_compulsory2022.py # 2022 义务教育新课标 Excel 解析与教学词性收口管线
│   ├── build_irregular_deck.py # 不规则动词专项词库与跨词库归属标注构建管线
│   ├── build_oxford.py         # Oxford 3000/5000 源 PDF 专用解析管线
│   ├── build_cefrj.py          # CEFR-J Ver1.6 源 Excel 专用解析管线
│   └── build_from_list.py      # 通用新词库一键构建脚本（支持 CSV / TSV / TXT）
├── build_cet46_pipeline.py     # CET-4/6 源 PDF 专用解析管线
├── data/                       # 辅助导出产物（一行一词 txt / full json / csv）
├── DATA_AUDIT_REPORT.md        # 全 6 套内置词库清洗与数据审计报告
├── robots.txt / sitemap.xml / llms.txt  # SEO & GEO 配套文件
├── requirements.txt            # Python 依赖（pymupdf<2, nltk, wordfreq）
├── README.md                   # 项目说明与扩展指南
└── PROJECT_DOCS.md             # 完整工程架构与 ADR
```

> 注：原始 PDF 文件已在 `.gitignore` 中排除，不会上传至公开仓库。

---

## 本地运行与构建

### 1. 本地预览网页

```bash
python3 -m http.server 8000
```

浏览器打开 `http://localhost:8000/` 即可自动加载 `./vocab/manifest.json` 与内置词库。

### 2. 重新构建词库（如需调整提取或标注规则）

将解锁版源 PDF `vocabulary_cet46_unlocked.pdf` 放入项目根目录后执行：

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python3 build_cet46_pipeline.py
```

### 3. 扩展接入新词库（如 TEM-4/8、IELTS、TOEFL）

只需准备一份 `CSV` / `TSV` / `TXT` 词表（表头含 `word`、`level`），运行一条命令即可自动完成词频、词性、场景主题与英美拼写增强，并自动注册到 `vocab/manifest.json`（无需修改前端代码）：

```bash
.venv/bin/python3 pipeline/build_from_list.py \
  --id ielts \
  --name "IELTS 核心词汇" \
  --short-name "IELTS" \
  --badge "雅思核心" \
  --source "IELTS Wordlist" \
  --input raw_ielts.csv \
  --levels Core,Band7,Band8
```

访问时支持通过 URL 参数直达指定词库，例如 `?deck=ielts`。

---

## 部署到 GitHub Pages

1. 将项目推送至 GitHub 仓库 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "feat: deploy English Vocab Filter"
   git branch -M main
   git remote add origin https://github.com/zengtai/english-vocab-filter.git
   git push -u origin main
   ```
2. 进入 GitHub 仓库的 **Settings → Pages**，在 **Build and deployment** 下选择 **Deploy from a branch** → `main` 分支 `/ (root)` → 保存。
3. 等待约 1 分钟即可通过 `https://zengtai.github.io/english-vocab-filter/` 访问。

---

## 词库质量与免责声明

- **数据来源**：涵盖《义务教育英语课程标准（2022年版）》附录 3（1,806 词）、《全国大学英语四、六级考试大纲（2016年修订版）》（8,006 词）、牛津官方 Oxford 3000 & 5000 英美双版（各 4,952 词）、东京外国语大学 CEFR-J Wordlist Ver1.6（7,027 词）及英语不规则动词专项（201 词），全量清洗与核查记录详见 [DATA_AUDIT_REPORT.md](./DATA_AUDIT_REPORT.md)。
- **词性与主题**：Oxford 与 CEFR-J 保留原表官方词性；2022 义务教育新课标与 CET-4/6 原表未列词性，已优先按 Oxford 5000 / CEFR-J 官方学习者词性收口（未覆盖词回退 NLTK WordNet）；15 场景主题基于 WordNet SemCor 主义项门禁聚类，仅供参考。
- **纠错反馈**：如发现任何词条拼写、分级或标注问题，欢迎点击页面右上角 **「🐛 反馈/报错」** 或直接提交 [GitHub Issue](https://github.com/zengtai/english-vocab-filter/issues/new)。
